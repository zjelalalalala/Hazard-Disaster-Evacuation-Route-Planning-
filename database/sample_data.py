
from database.db import get_connection, init_db
from services.accessibility_service import (
    VALID_DISASTER_SCENARIOS,
    set_road_status,
)


SAMPLE_LOCATIONS = (
    ("Sample Start", "start"),
    ("Sample Junction", "intersection"),
    ("Sample Evacuation Center", "center"),
)

SAMPLE_ROADS = (
    ("Sample Start", "Sample Junction", 250.0),
    ("Sample Junction", "Sample Evacuation Center", 400.0),
)


def seed_sample_data() -> None:
    """Create a small, clearly marked demo network with unknown road statuses."""
    with get_connection() as conn:
        location_ids = {}
        for name, location_type in SAMPLE_LOCATIONS:
            row = conn.execute(
                """
                SELECT location_id
                FROM locations
                WHERE name = ? AND type = ? AND is_sample = 1
                """,
                (name, location_type),
            ).fetchone()
            if row is None:
                cursor = conn.execute(
                    """
                    INSERT INTO locations (name, type, is_sample, source_note)
                    VALUES (?, ?, 1, ?)
                    """,
                    (
                        name,
                        location_type,
                        "Synthetic demo data; not verified for real-world evacuation use.",
                    ),
                )
                location_ids[name] = cursor.lastrowid
            else:
                location_ids[name] = row["location_id"]

        road_ids = []
        for location_a, location_b, distance_m in SAMPLE_ROADS:
            location_a_id = location_ids[location_a]
            location_b_id = location_ids[location_b]
            row = conn.execute(
                """
                SELECT road_id
                FROM roads
                WHERE (location_a = ? AND location_b = ?)
                   OR (location_a = ? AND location_b = ?)
                """,
                (location_a_id, location_b_id, location_b_id, location_a_id),
            ).fetchone()
            if row is None:
                cursor = conn.execute(
                    """
                    INSERT INTO roads (location_a, location_b, distance_m)
                    VALUES (?, ?, ?)
                    """,
                    (location_a_id, location_b_id, distance_m),
                )
                road_ids.append(cursor.lastrowid)
            else:
                road_ids.append(row["road_id"])

    for road_id in road_ids:
        for scenario in VALID_DISASTER_SCENARIOS:
            set_road_status(road_id, scenario, "unknown")


if __name__ == "__main__":
    init_db()
    seed_sample_data()
