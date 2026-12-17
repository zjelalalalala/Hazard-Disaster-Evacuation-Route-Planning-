import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import werkzeug
from werkzeug.security import generate_password_hash

if not hasattr(werkzeug, "__version__"):
    werkzeug.__version__ = "3.0.0"

import app as flask_app
import database.db as db_mod
from database.sample_data import STACRUZ_ACCESSIBILITY, STACRUZ_CENTERS, STACRUZ_LOCATIONS, STACRUZ_ROADS


class TestAdminEvacuationCentersFlow(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.test_db_path = Path(self.tmp_dir.name) / "test_evacuation.db"
        self.db_patcher = patch.object(db_mod, "DB_PATH", self.test_db_path)
        self.db_patcher.start()

        db_mod.init_db()
        pw_hash = generate_password_hash("secret123", method="pbkdf2:sha256")
        with db_mod.get_connection() as conn:
            conn.execute(
                "INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, 'admin')",
                ("drrmo_officer", pw_hash),
            )
            for loc in STACRUZ_LOCATIONS:
                conn.execute(
                    "INSERT INTO locations (location_id, name, type, x, y, latitude, longitude, is_sample, source_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    loc,
                )
            for road in STACRUZ_ROADS:
                conn.execute(
                    "INSERT INTO roads (road_id, location_a, location_b, distance_m) VALUES (?, ?, ?, ?)",
                    road,
                )
            for center in STACRUZ_CENTERS:
                conn.execute(
                    """
                    INSERT INTO evacuation_centers (
                        location_id, address_text, facility_type, capacity_pax, capacity_families,
                        operational_status, supported_hazards, priority_level,
                        has_restrooms, has_water, has_generator, has_medical_area, wheelchair_accessible,
                        is_evacuation_center, verification_status, source_type,
                        nearest_road_node_id, distance_to_road_m, connector_road_id,
                        created_by, verified_by
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    center,
                )
            for sc, rmap in STACRUZ_ACCESSIBILITY.items():
                for rid, st in rmap.items():
                    conn.execute(
                        "INSERT INTO road_accessibility (road_id, disaster_type, status) VALUES (?, ?, ?)",
                        (rid, sc, st),
                    )
            conn.commit()

        flask_app.app.config["TESTING"] = True
        self.client = flask_app.app.test_client()

    def tearDown(self):
        self.db_patcher.stop()
        self.tmp_dir.cleanup()

    def _login(self):
        resp = self.client.post(
            "/admin/login",
            json={"username": "drrmo_officer", "password": "secret123"},
        )
        self.assertEqual(resp.status_code, 200)

    def test_requires_auth_to_add_or_delete_center(self):
        resp = self.client.post(
            "/api/admin/evacuation-centers",
            json={"name": "Unauthorized Shelter", "pin_location": [121.1636, 14.6229]},
        )
        self.assertEqual(resp.status_code, 401)

        del_resp = self.client.delete("/api/admin/evacuation-centers/15")
        self.assertEqual(del_resp.status_code, 401)

    def test_pin_drop_creates_live_center_snaps_to_road_and_routes_immediately(self):
        self._login()

        # Drop a pin right next toCogeo Gate 2 (#5: lat 14.620853, lng 121.170282)
        payload = {
            "name": "Brgy. Sta. Cruz Hall Annex",
            "pin_location": [121.17040, 14.62095],
            "address_text": "Cogeo Gate 2, Marcos Hwy",
            "facility_type": "capel_center",  # verifies alias normalization -> chapel_center
            "capacity_pax": 220,
            "capacity_families": 44,
            "operational_status": "open",
            "supported_hazards": ["typhoon", "flood", "earthquake"],
            "priority_level": 1,
            "has_restrooms": True,
            "has_water": True,
            "has_generator": True,
            "has_medical_area": False,
            "wheelchair_accessible": True,
        }
        create_resp = self.client.post("/api/admin/evacuation-centers", json=payload)
        self.assertEqual(create_resp.status_code, 201)
        body = create_resp.get_json()
        center = body["evacuation_center"]

        self.assertEqual(center["name"], "Brgy. Sta. Cruz Hall Annex")
        self.assertEqual(center["facility_type"], "chapel_center")
        self.assertEqual(center["verification_status"], "manually_added_verified")
        self.assertEqual(center["source_type"], "manual_pin_drop")
        self.assertTrue(center["is_evacuation_center"])
        self.assertEqual(center["nearest_road_node_id"], 5)
        self.assertLess(center["distance_to_road_m"], 30.0)
        self.assertIn("drrmo_officer", center["created_by"])
        self.assertIn("drrmo_officer", center["verified_by"])
        self.assertIn("flooding", center["supported_hazards"])

        # Route from Cogeo Gate 2 (#5) during flooding should immediately pick this new nearby Priority 1 center!
        route_resp = self.client.post(
            "/api/routes",
            json={"start_location_id": 5, "scenario": "flooding"},
        )
        self.assertEqual(route_resp.status_code, 200)
        route_data = route_resp.get_json()
        self.assertEqual(route_data["status"], "ok")
        self.assertEqual(route_data["recommended_center"]["location_id"], center["location_id"])

        # Under landslide (not in supported_hazards), it must NOT recommend this center
        landslide_resp = self.client.post(
            "/api/routes",
            json={"start_location_id": 5, "scenario": "landslide"},
        )
        ls_data = landslide_resp.get_json()
        self.assertNotEqual(ls_data["recommended_center"]["location_id"], center["location_id"])

        # Update operational_status to 'full' -> flooding route should move to the next nearest Priority 1 center
        upd_resp = self.client.put(
            f"/api/admin/evacuation-centers/{center['location_id']}",
            json={"operational_status": "full"},
        )
        self.assertEqual(upd_resp.status_code, 200)
        self.assertEqual(upd_resp.get_json()["evacuation_center"]["operational_status"], "full")

        route_after_full = self.client.post(
            "/api/routes",
            json={"start_location_id": 5, "scenario": "flooding"},
        ).get_json()
        self.assertNotEqual(route_after_full["recommended_center"]["location_id"], center["location_id"])

        # Delete the manually added evacuation center -> cleans up center and connector road cleanly
        del_resp = self.client.delete(f"/api/admin/evacuation-centers/{center['location_id']}")
        self.assertEqual(del_resp.status_code, 200)
        self.assertEqual(del_resp.get_json()["deleted_location"]["location_id"], center["location_id"])

        locs = self.client.get("/api/locations").get_json()["locations"]
        self.assertFalse(any(l["location_id"] == center["location_id"] for l in locs))


if __name__ == "__main__":
    unittest.main()
