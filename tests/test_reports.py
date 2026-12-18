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
from database.sample_data import (
    STACRUZ_ACCESSIBILITY,
    STACRUZ_CENTERS,
    STACRUZ_LOCATIONS,
    STACRUZ_ROADS,
)


class TestHazardReportsAPI(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.test_db_path = Path(self.tmp_dir.name) / "test_reports.db"
        self.db_patcher = patch.object(db_mod, "DB_PATH", self.test_db_path)
        self.db_patcher.start()

        db_mod.init_db()
        pw_hash = generate_password_hash("secret123", method="pbkdf2:sha256")
        with db_mod.get_connection() as conn:
            cur = conn.execute(
                "INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, 'admin')",
                ("drrmo_officer", pw_hash),
            )
            self.admin_id = cur.lastrowid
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

    def test_admin_report_endpoints_require_auth(self):
        list_resp = self.client.get("/api/admin/reports")
        self.assertEqual(list_resp.status_code, 401)

        review_resp = self.client.post(
            "/api/admin/reports/1/review",
            json={"status": "approved"},
        )
        self.assertEqual(review_resp.status_code, 401)

    def test_public_submit_and_admin_list_reports(self):
        first_resp = self.client.post(
            "/api/reports",
            json={
                "road_id": 110,
                "hazard_type": "flooding",
                "description": "Waist-deep floodwater across Sitio Ma. Corazon approach.",
                "observed_at": "2026-12-18T09:15",
                "submitted_by": "R. Mendoza",
            },
        )
        self.assertEqual(first_resp.status_code, 201)
        first = first_resp.get_json()
        self.assertIsInstance(first["report_id"], int)
        self.assertEqual(first["road_id"], 110)
        self.assertEqual(first["hazard_type"], "flooding")
        self.assertEqual(first["status"], "pending")
        self.assertEqual(first["submitted_by"], "R. Mendoza")
        self.assertIsNone(first["reviewed_by"])

        second_resp = self.client.post(
            "/api/reports",
            json={
                "road_id": 112,
                "hazard_type": "typhoon",
                "description": "Downed power line near Gumamela 2 entrance.",
            },
        )
        self.assertEqual(second_resp.status_code, 201)
        second = second_resp.get_json()
        self.assertEqual(second["submitted_by"], "Anonymous Resident")
        self.assertTrue(second["observed_at"])

        self._login()
        list_resp = self.client.get("/api/admin/reports")
        self.assertEqual(list_resp.status_code, 200)
        reports = list_resp.get_json()["reports"]
        self.assertEqual(len(reports), 2)
        self.assertEqual(reports[0]["report_id"], second["report_id"])
        self.assertEqual(reports[1]["report_id"], first["report_id"])

    def test_rejects_invalid_report_and_accessibility_payloads(self):
        invalid_report_payloads = [
            {"hazard_type": "flooding", "description": "Missing road_id"},
            {"road_id": True, "hazard_type": "flooding"},
            {"road_id": 110.5, "hazard_type": "flooding"},
            {"road_id": 99999, "hazard_type": "flooding"},
            {"road_id": 110, "hazard_type": "   "},
            {"road_id": 110, "hazard_type": 123},
            {"road_id": 110, "hazard_type": "flooding", "description": 456},
            ["not-a-json-object"],
        ]
        for payload in invalid_report_payloads:
            with self.subTest(payload=payload):
                resp = self.client.post("/api/reports", json=payload)
                self.assertEqual(resp.status_code, 400)
                self.assertIn("error", resp.get_json())

        created = self.client.post(
            "/api/reports",
            json={"road_id": 110, "hazard_type": "flooding", "description": "Blocked lane"},
        ).get_json()

        self._login()

        missing_resp = self.client.post("/api/admin/reports/99999/review", json={"status": "approved"})
        self.assertEqual(missing_resp.status_code, 404)

        for bad_review in ({"status": "pending"}, {"status": ""}, {"status": 123}, ["bad"]):
            with self.subTest(bad_review=bad_review):
                resp = self.client.post(f"/api/admin/reports/{created['report_id']}/review", json=bad_review)
                self.assertEqual(resp.status_code, 400)

        for bad_acc in (
            {"road_id": 99999, "disaster_type": "flooding", "status": "blocked"},
            {"road_id": 110.5, "disaster_type": "flooding", "status": "blocked"},
            ["not-a-json-object"],
        ):
            with self.subTest(bad_acc=bad_acc):
                resp = self.client.post("/api/admin/accessibility", json=bad_acc)
                self.assertEqual(resp.status_code, 400)

    def test_rejecting_report_or_approving_non_scenario_hazard_keeps_road_unchanged(self):
        flood_rep = self.client.post(
            "/api/reports",
            json={"road_id": 110, "hazard_type": "flooding", "description": "False alarm"},
        ).get_json()
        other_rep = self.client.post(
            "/api/reports",
            json={"road_id": 110, "hazard_type": "fallen_tree", "description": "Tree branch on shoulder"},
        ).get_json()

        self._login()

        rej_resp = self.client.post(
            f"/api/admin/reports/{flood_rep['report_id']}/review",
            json={"status": "rejected"},
        )
        self.assertEqual(rej_resp.status_code, 200)
        rej_data = rej_resp.get_json()
        self.assertEqual(rej_data["status"], "rejected")
        self.assertEqual(rej_data["reviewed_by"], self.admin_id)

        other_resp = self.client.post(
            f"/api/admin/reports/{other_rep['report_id']}/review",
            json={"status": "approved"},
        )
        self.assertEqual(other_resp.status_code, 200)
        self.assertEqual(other_resp.get_json()["status"], "approved")

        with db_mod.get_connection() as conn:
            row = conn.execute(
                "SELECT status FROM road_accessibility WHERE road_id = ? AND disaster_type = ?",
                (110, "flooding"),
            ).fetchone()
        self.assertEqual(row["status"], "passable")

    def test_approving_scenario_matching_report_blocks_road_and_affects_route_calculation(self):
        # Baseline: from Sitio Ma. Corazon (#2) during flooding, road #110 (398m) leads directly to center #15
        before_resp = self.client.post(
            "/api/routes",
            json={"start_location_id": 2, "scenario": "flooding"},
        )
        self.assertEqual(before_resp.status_code, 200)
        before_route = before_resp.get_json()
        self.assertEqual(before_route["status"], "ok")
        self.assertEqual(before_route["recommended_center"]["location_id"], 15)
        self.assertEqual(before_route["recommended_center"]["path_location_ids"], [2, 15])
        self.assertEqual(before_route["recommended_center"]["path_road_ids"], [110])

        # Resident reports flooding on road #110 -> pending report must not alter road status or routing yet
        create_resp = self.client.post(
            "/api/reports",
            json={
                "road_id": 110,
                "hazard_type": "flooding",
                "description": "Flash flood submerged Sitio Ma. Corazon road approach.",
                "submitted_by": "Resident A",
            },
        )
        self.assertEqual(create_resp.status_code, 201)
        report = create_resp.get_json()

        pending_route = self.client.post(
            "/api/routes",
            json={"start_location_id": 2, "scenario": "flooding"},
        ).get_json()
        self.assertEqual(pending_route["recommended_center"]["location_id"], 15)

        # Admin approves the report -> automatically marks road #110 blocked for 'flooding' in SQLite
        self._login()
        approve_resp = self.client.post(
            f"/api/admin/reports/{report['report_id']}/review",
            json={"status": "approved"},
        )
        self.assertEqual(approve_resp.status_code, 200)
        approved = approve_resp.get_json()
        self.assertEqual(approved["status"], "approved")
        self.assertEqual(approved["road_id"], 110)
        self.assertEqual(approved["hazard_type"], "flooding")
        self.assertEqual(approved["reviewed_by"], self.admin_id)

        with db_mod.get_connection() as conn:
            flood_row = conn.execute(
                """
                SELECT status, verified_on, updated_by
                FROM road_accessibility
                WHERE road_id = ? AND disaster_type = ?
                """,
                (110, "flooding"),
            ).fetchone()
            typhoon_row = conn.execute(
                """
                SELECT status
                FROM road_accessibility
                WHERE road_id = ? AND disaster_type = ?
                """,
                (110, "typhoon"),
            ).fetchone()

        self.assertEqual(flood_row["status"], "blocked")
        self.assertTrue(flood_row["verified_on"])
        self.assertEqual(flood_row["updated_by"], self.admin_id)
        self.assertEqual(typhoon_row["status"], "passable")

        # Route calculation must now avoid blocked road #110 and reroute away from center #15
        after_resp = self.client.post(
            "/api/routes",
            json={"start_location_id": 2, "scenario": "flooding"},
        )
        self.assertEqual(after_resp.status_code, 200)
        after_route = after_resp.get_json()
        self.assertEqual(after_route["status"], "ok")
        self.assertNotEqual(after_route["recommended_center"]["location_id"], 15)
        self.assertEqual(after_route["recommended_center"]["location_id"], 14)
        self.assertEqual(after_route["recommended_center"]["path_location_ids"], [2, 9, 14])
        self.assertNotIn(110, after_route["recommended_center"]["path_road_ids"])


if __name__ == "__main__":
    unittest.main()
