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


class TestAnnouncementsAPI(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.test_db_path = Path(self.tmp_dir.name) / "test_announcements.db"
        self.db_patcher = patch.object(db_mod, "DB_PATH", self.test_db_path)
        self.db_patcher.start()

        db_mod.init_db()
        pw_hash = generate_password_hash("secret123", method="pbkdf2:sha256")
        with db_mod.get_connection() as conn:
            conn.execute(
                "INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, 'admin')",
                ("drrmo_officer", pw_hash),
            )
            conn.execute(
                """
                INSERT INTO announcements (title, scenario, message, published_at, status)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    "Draft Internal Note",
                    "flooding",
                    "Should not appear in public feed.",
                    "2026-11-27T09:00:00Z",
                    "draft",
                ),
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

    def test_requires_admin_auth_to_create_announcement(self):
        resp = self.client.post(
            "/api/admin/announcements",
            json={
                "title": "Unauthorized Advisory",
                "scenario": "flooding",
                "message": "Must not be published without admin session.",
            },
        )
        self.assertEqual(resp.status_code, 401)
        self.assertIn("error", resp.get_json())

    def test_create_and_list_announcements_with_scenario_filtering(self):
        initial_resp = self.client.get("/api/announcements")
        self.assertEqual(initial_resp.status_code, 200)
        self.assertEqual(initial_resp.get_json(), {"announcements": []})

        self._login()

        flood_resp = self.client.post(
            "/api/admin/announcements",
            json={
                "title": "  Marcos Hwy Creek Flood Advisory  ",
                "scenario": "flooding",
                "message": "  Use Ma. Corazon 2 Covered Half Court via Marcos Highway.  ",
            },
        )
        self.assertEqual(flood_resp.status_code, 201)
        flood_body = flood_resp.get_json()
        self.assertIn("announcement", flood_body)
        flood_item = flood_body["announcement"]
        self.assertEqual(flood_item["title"], "Marcos Hwy Creek Flood Advisory")
        self.assertEqual(flood_item["scenario"], "flooding")
        self.assertEqual(
            flood_item["message"],
            "Use Ma. Corazon 2 Covered Half Court via Marcos Highway.",
        )
        self.assertEqual(flood_item["status"], "published")
        self.assertTrue(flood_item["published_at"])
        self.assertIsInstance(flood_item["announcement_id"], int)

        typhoon_resp = self.client.post(
            "/api/admin/announcements",
            json={
                "title": "Typhoon Covered Court Directive",
                "scenario": "typhoon",
                "message": "Open spaces closed due to strong gusts.",
            },
        )
        self.assertEqual(typhoon_resp.status_code, 201)
        typhoon_item = typhoon_resp.get_json()["announcement"]

        all_resp = self.client.get("/api/announcements")
        self.assertEqual(all_resp.status_code, 200)
        all_items = all_resp.get_json()["announcements"]
        self.assertEqual(len(all_items), 2)
        self.assertEqual(all_items[0]["announcement_id"], typhoon_item["announcement_id"])
        self.assertEqual(all_items[1]["announcement_id"], flood_item["announcement_id"])

        all_param_resp = self.client.get("/api/announcements?scenario=all")
        self.assertEqual(all_param_resp.status_code, 200)
        self.assertEqual(len(all_param_resp.get_json()["announcements"]), 2)

        filtered_resp = self.client.get("/api/announcements?scenario=flooding")
        self.assertEqual(filtered_resp.status_code, 200)
        filtered_items = filtered_resp.get_json()["announcements"]
        self.assertEqual(len(filtered_items), 1)
        self.assertEqual(filtered_items[0]["announcement_id"], flood_item["announcement_id"])

        empty_resp = self.client.get("/api/announcements?scenario=earthquake")
        self.assertEqual(empty_resp.status_code, 200)
        self.assertEqual(empty_resp.get_json()["announcements"], [])

    def test_rejects_invalid_announcement_requests(self):
        bad_query = self.client.get("/api/announcements?scenario=tsunami")
        self.assertEqual(bad_query.status_code, 400)
        self.assertIn("error", bad_query.get_json())

        self._login()

        invalid_payloads = [
            {"title": "", "scenario": "flooding", "message": "Valid message"},
            {"title": "Valid title", "scenario": "flooding", "message": "   "},
            {"title": "Valid title", "scenario": "tsunami", "message": "Valid message"},
            {"title": 123, "scenario": "flooding", "message": "Valid message"},
            {"title": "Valid title", "scenario": "flooding", "message": ["not", "a", "string"]},
            ["not-a-json-object"],
        ]
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                resp = self.client.post("/api/admin/announcements", json=payload)
                self.assertEqual(resp.status_code, 400)
                self.assertIn("error", resp.get_json())


if __name__ == "__main__":
    unittest.main()
