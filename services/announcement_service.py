from datetime import datetime, timezone
from typing import Any

from database.db import get_connection
from services.accessibility_service import VALID_DISASTER_SCENARIOS


def get_announcements(scenario: str | None = None) -> list[dict[str, Any]]:
    """Return published announcements, optionally filtered by disaster scenario."""
    if scenario and scenario != "all":
        if scenario not in VALID_DISASTER_SCENARIOS:
            raise ValueError(f"Invalid disaster scenario: {scenario!r}")
        query = """
            SELECT announcement_id, title, scenario, message, published_at, status
            FROM announcements
            WHERE status = 'published' AND scenario = ?
            ORDER BY published_at DESC, announcement_id DESC
        """
        params: tuple[Any, ...] = (scenario,)
    else:
        query = """
            SELECT announcement_id, title, scenario, message, published_at, status
            FROM announcements
            WHERE status = 'published'
            ORDER BY published_at DESC, announcement_id DESC
        """
        params = ()

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()

    return [dict(row) for row in rows]


def create_announcement(title: str, scenario: str, message: str) -> dict[str, Any]:
    """Validate and insert a new published announcement."""
    if not isinstance(title, str) or not title.strip():
        raise ValueError("Announcement title is required.")
    if not isinstance(message, str) or not message.strip():
        raise ValueError("Announcement message is required.")
    if not isinstance(scenario, str) or scenario not in VALID_DISASTER_SCENARIOS:
        raise ValueError(f"Invalid disaster scenario: {scenario!r}")

    clean_title = title.strip()
    clean_message = message.strip()

    published_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO announcements (title, scenario, message, published_at, status)
            VALUES (?, ?, ?, ?, 'published')
            """,
            (clean_title, scenario, clean_message, published_at),
        )
        row = conn.execute(
            """
            SELECT announcement_id, title, scenario, message, published_at, status
            FROM announcements
            WHERE announcement_id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()

    return dict(row)
