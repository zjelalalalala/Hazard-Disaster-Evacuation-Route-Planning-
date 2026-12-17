
import tempfile
import unittest
from pathlib import Path

import database.db as db
from services.accessibility_service import (
    get_roads_for_scenario,
    set_road_status,
)


class AccessibilityServiceTests(unittest.TestCase):
    def setUp(self):
        self.original_db_path = db.DB_PATH
        self.temp_dir = tempfile.TemporaryDirectory()
        db.DB_PATH = Path(self.temp_dir.name) / "test.db"
        db.init_db()

        with db.get_connection() as conn:
            first = conn.execute(
                "INSERT INTO locations (name, type) VALUES (?, ?)",
                ("Start", "start"),
            )
            second = conn.execute(
                "INSERT INTO locations (name, type) VALUES (?, ?)",
                ("Junction", "intersection"),
            )
            third = conn.execute(
                "INSERT INTO locations (name, type) VALUES (?, ?)",
                ("Center", "center"),
            )
            self.road_with_status = conn.execute(
                """
                INSERT INTO roads (location_a, location_b, distance_m)
                VALUES (?, ?, ?)
                """,
                (first.lastrowid, second.lastrowid, 100.0),
            ).lastrowid
            self.road_without_status = conn.execute(
                """
                INSERT INTO roads (location_a, location_b, distance_m)
                VALUES (?, ?, ?)
                """,
                (second.lastrowid, third.lastrowid, 200.0),
            ).lastrowid

    def tearDown(self):
        db.DB_PATH = self.original_db_path
        self.temp_dir.cleanup()

    def test_lists_all_roads_with_status_and_unknown_default(self):
        set_road_status(self.road_with_status, "flooding", "blocked")

        roads = get_roads_for_scenario("flooding")

        self.assertEqual(len(roads), 2)
        self.assertEqual(roads[0]["status"], "blocked")
        self.assertEqual(roads[0]["location_a_name"], "Start")
        self.assertEqual(roads[0]["location_b_name"], "Junction")
        self.assertEqual(roads[1]["status"], "unknown")

    def test_status_insert_and_update(self):
        set_road_status(self.road_without_status, "typhoon", "passable")
        set_road_status(self.road_without_status, "typhoon", "blocked")

        roads = get_roads_for_scenario("typhoon")
        self.assertEqual(roads[1]["status"], "blocked")

        with db.get_connection() as conn:
            count = conn.execute(
                """
                SELECT COUNT(*)
                FROM road_accessibility
                WHERE road_id = ? AND disaster_type = ?
                """,
                (self.road_without_status, "typhoon"),
            ).fetchone()[0]
        self.assertEqual(count, 1)

    def test_accepts_all_supported_scenarios_and_statuses(self):
        scenarios = (
            "flooding",
            "typhoon",
            "earthquake",
            "landslide",
            "volcanic_eruption",
        )
        statuses = ("passable", "blocked", "unknown")

        for index, scenario in enumerate(scenarios):
            status = statuses[index % len(statuses)]
            with self.subTest(scenario=scenario, status=status):
                set_road_status(self.road_with_status, scenario, status)
                roads = get_roads_for_scenario(scenario)
                self.assertEqual(roads[0]["status"], status)

    def test_rejects_invalid_or_injection_shaped_values(self):
        invalid_values = (
            ("flooding' OR 1=1 --", "blocked"),
            ("flooding", "blocked' OR 1=1 --"),
        )
        for scenario, status in invalid_values:
            with self.subTest(scenario=scenario, status=status):
                with self.assertRaises(ValueError):
                    set_road_status(self.road_with_status, scenario, status)

        with self.assertRaises(ValueError):
            get_roads_for_scenario("flooding' OR 1=1 --")

    def test_rejects_invalid_road_ids(self):
        for road_id in (0, -1, True, "1"):
            with self.subTest(road_id=road_id):
                with self.assertRaises(ValueError):
                    set_road_status(road_id, "flooding", "passable")


if __name__ == "__main__":
    unittest.main()
