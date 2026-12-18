import sqlite3
from typing import Any

from database.db import get_connection


VALID_DISASTER_SCENARIOS = (
    "flooding",
    "typhoon",
    "earthquake",
    "landslide",
    "volcanic_eruption",
)

VALID_ROAD_STATUSES = ("passable", "blocked", "unknown")


def _validate_scenario(scenario: str) -> None:
    if not isinstance(scenario, str) or scenario not in VALID_DISASTER_SCENARIOS:
        raise ValueError(f"Invalid disaster scenario: {scenario!r}")


def get_roads_for_scenario(scenario: str) -> list[dict[str, Any]]:
    """Return all roads with their status for a validated disaster scenario."""
    _validate_scenario(scenario)

    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT
                roads.road_id,
                roads.location_a,
                location_a.name AS location_a_name,
                roads.location_b,
                location_b.name AS location_b_name,
                roads.distance_m,
                COALESCE(road_accessibility.status, 'unknown') AS status
            FROM roads
            JOIN locations AS location_a
                ON location_a.location_id = roads.location_a
            JOIN locations AS location_b
                ON location_b.location_id = roads.location_b
            LEFT JOIN road_accessibility
                ON road_accessibility.road_id = roads.road_id
                AND road_accessibility.disaster_type = ?
            ORDER BY roads.road_id
            """,
            (scenario,),
        ).fetchall()

    return [dict(row) for row in rows]


def set_road_status(
    road_id: int,
    scenario: str,
    status: str,
    verified_on: str | None = None,
    updated_by: int | None = None,
    conn: sqlite3.Connection | None = None,
) -> None:
    """Insert or update a road's status for a validated disaster scenario."""
    if isinstance(road_id, bool) or not isinstance(road_id, int) or road_id <= 0:
        raise ValueError("road_id must be a positive integer")
    _validate_scenario(scenario)
    if not isinstance(status, str) or status not in VALID_ROAD_STATUSES:
        raise ValueError(f"Invalid road status: {status!r}")

    def _apply(active_conn: sqlite3.Connection) -> None:
        road_exists = active_conn.execute(
            "SELECT 1 FROM roads WHERE road_id = ?",
            (road_id,),
        ).fetchone()
        if not road_exists:
            raise ValueError(f"Road {road_id} does not exist.")

        active_conn.execute(
            """
            INSERT INTO road_accessibility (road_id, disaster_type, status, verified_on, updated_by)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (road_id, disaster_type)
            DO UPDATE SET
                status = excluded.status,
                verified_on = COALESCE(excluded.verified_on, road_accessibility.verified_on),
                updated_by = COALESCE(excluded.updated_by, road_accessibility.updated_by),
                updated_at = CURRENT_TIMESTAMP
            """,
            (road_id, scenario, status, verified_on, updated_by),
        )

    if conn is not None:
        _apply(conn)
        return

    with get_connection() as active_conn:
        _apply(active_conn)