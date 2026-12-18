from datetime import datetime, timezone
from typing import Any

from database.db import get_connection
from services.accessibility_service import VALID_DISASTER_SCENARIOS, set_road_status

VALID_REVIEW_DECISIONS = ("approved", "rejected")


def get_all_reports() -> list[dict[str, Any]]:
    """Return all hazard reports ordered newest first."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT
                report_id,
                road_id,
                hazard_type,
                description,
                observed_at,
                status,
                submitted_by,
                reviewed_by
            FROM hazard_reports
            ORDER BY report_id DESC
            """
        ).fetchall()

    return [dict(row) for row in rows]


def create_report(
    road_id: int,
    hazard_type: str,
    description: str | None = None,
    observed_at: str | None = None,
    submitted_by: str | None = None,
) -> dict[str, Any]:
    """Validate and insert a resident hazard report."""
    if isinstance(road_id, bool) or not isinstance(road_id, int) or road_id <= 0:
        raise ValueError("road_id must be a positive integer.")

    if not isinstance(hazard_type, str) or not hazard_type.strip():
        raise ValueError("hazard_type is required.")
    if description is not None and not isinstance(description, str):
        raise ValueError("description must be a string.")
    if observed_at is not None and not isinstance(observed_at, str):
        raise ValueError("observed_at must be a string.")
    if submitted_by is not None and not isinstance(submitted_by, str):
        raise ValueError("submitted_by must be a string.")

    clean_hazard = hazard_type.strip()
    clean_description = (description or "").strip()
    clean_observed = (observed_at or "").strip() or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    clean_submitter = (submitted_by or "").strip() or "Anonymous Resident"

    with get_connection() as conn:
        road_exists = conn.execute(
            "SELECT 1 FROM roads WHERE road_id = ?",
            (road_id,),
        ).fetchone()
        if not road_exists:
            raise ValueError(f"Road {road_id} does not exist.")

        cursor = conn.execute(
            """
            INSERT INTO hazard_reports (
                road_id, hazard_type, description, observed_at, status, submitted_by, reviewed_by
            )
            VALUES (?, ?, ?, ?, 'pending', ?, NULL)
            """,
            (road_id, clean_hazard, clean_description, clean_observed, clean_submitter),
        )
        row = conn.execute(
            """
            SELECT
                report_id,
                road_id,
                hazard_type,
                description,
                observed_at,
                status,
                submitted_by,
                reviewed_by
            FROM hazard_reports
            WHERE report_id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()

    return dict(row)


def review_report(
    report_id: int,
    decision: str,
    reviewed_by: int | None = None,
) -> dict[str, Any]:
    """Approve or reject a hazard report and block the road on matching scenario approvals."""
    if isinstance(report_id, bool) or not isinstance(report_id, int) or report_id <= 0:
        raise ValueError("report_id must be a positive integer.")
    if not isinstance(decision, str) or decision not in VALID_REVIEW_DECISIONS:
        raise ValueError("Decision must be 'approved' or 'rejected'.")

    with get_connection() as conn:
        existing = conn.execute(
            "SELECT report_id FROM hazard_reports WHERE report_id = ?",
            (report_id,),
        ).fetchone()
        if not existing:
            raise LookupError("Hazard report not found.")

        conn.execute(
            """
            UPDATE hazard_reports
            SET status = ?, reviewed_by = ?
            WHERE report_id = ?
            """,
            (decision, reviewed_by, report_id),
        )
        row = conn.execute(
            """
            SELECT
                report_id,
                road_id,
                hazard_type,
                description,
                observed_at,
                status,
                submitted_by,
                reviewed_by
            FROM hazard_reports
            WHERE report_id = ?
            """,
            (report_id,),
        ).fetchone()

        updated = dict(row)

        if decision == "approved" and updated["hazard_type"] in VALID_DISASTER_SCENARIOS:
            verified_today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            set_road_status(
                road_id=int(updated["road_id"]),
                scenario=updated["hazard_type"],
                status="blocked",
                verified_on=verified_today,
                updated_by=reviewed_by,
                conn=conn,
            )

    return updated