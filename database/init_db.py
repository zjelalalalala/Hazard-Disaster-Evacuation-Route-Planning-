import hashlib
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

try:
    from dotenv import load_dotenv
except ImportError:
    def load_dotenv():
        return False
from werkzeug.security import generate_password_hash
from database.db import get_connection, init_db
from database.sample_data import (
    STACRUZ_ACCESSIBILITY,
    STACRUZ_ANNOUNCEMENTS,
    STACRUZ_CENTERS,
    STACRUZ_LOCATIONS,
    STACRUZ_REPORTS,
    STACRUZ_ROADS,
)

load_dotenv()


def seed_admin():
    username = os.getenv("ADMIN_USERNAME", "admin")
    password = os.getenv("ADMIN_PASSWORD", "admin123")
    hash_method = "scrypt" if hasattr(hashlib, "scrypt") else "pbkdf2:sha256"
    password_hash = generate_password_hash(password, method=hash_method)

    with get_connection() as conn:
        existing = conn.execute(
            "SELECT admin_id FROM admin_users WHERE username = ?", (username,)
        ).fetchone()

        if not existing:
            conn.execute(
                "INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, ?)",
                (username, password_hash, "admin"),
            )
            conn.commit()
            print(f"Admin user '{username}' created.")
        else:
            print(f"Admin user '{username}' already exists.")


def seed_stacruz_network():
    with get_connection() as conn:
        for loc in STACRUZ_LOCATIONS:
            conn.execute(
                """
                INSERT INTO locations (location_id, name, type, x, y, latitude, longitude, is_sample, source_note)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(location_id) DO UPDATE SET
                    name = excluded.name,
                    type = excluded.type,
                    x = excluded.x,
                    y = excluded.y,
                    latitude = excluded.latitude,
                    longitude = excluded.longitude,
                    is_sample = excluded.is_sample,
                    source_note = excluded.source_note
                """,
                loc,
            )

        for road in STACRUZ_ROADS:
            conn.execute(
                """
                INSERT INTO roads (road_id, location_a, location_b, distance_m)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(road_id) DO UPDATE SET
                    location_a = excluded.location_a,
                    location_b = excluded.location_b,
                    distance_m = excluded.distance_m
                """,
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
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(location_id) DO UPDATE SET
                    address_text = excluded.address_text,
                    facility_type = excluded.facility_type,
                    capacity_pax = excluded.capacity_pax,
                    capacity_families = excluded.capacity_families,
                    operational_status = excluded.operational_status,
                    supported_hazards = excluded.supported_hazards,
                    priority_level = excluded.priority_level,
                    has_restrooms = excluded.has_restrooms,
                    has_water = excluded.has_water,
                    has_generator = excluded.has_generator,
                    has_medical_area = excluded.has_medical_area,
                    wheelchair_accessible = excluded.wheelchair_accessible,
                    is_evacuation_center = excluded.is_evacuation_center,
                    verification_status = excluded.verification_status,
                    source_type = excluded.source_type,
                    nearest_road_node_id = excluded.nearest_road_node_id,
                    distance_to_road_m = excluded.distance_to_road_m,
                    connector_road_id = excluded.connector_road_id,
                    created_by = COALESCE(evacuation_centers.created_by, excluded.created_by),
                    verified_by = COALESCE(evacuation_centers.verified_by, excluded.verified_by)
                """,
                center,
            )

        for disaster_type, road_map in STACRUZ_ACCESSIBILITY.items():
            for road_id, status in road_map.items():
                conn.execute(
                    """
                    INSERT INTO road_accessibility (road_id, disaster_type, status, verified_on)
                    VALUES (?, ?, ?, '2026-11-27')
                    ON CONFLICT(road_id, disaster_type) DO UPDATE SET
                        status = excluded.status,
                        verified_on = excluded.verified_on
                    """,
                    (road_id, disaster_type, status),
                )

        for ann in STACRUZ_ANNOUNCEMENTS:
            conn.execute(
                """
                INSERT INTO announcements (announcement_id, title, scenario, message, published_at, status)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(announcement_id) DO UPDATE SET
                    title = excluded.title,
                    scenario = excluded.scenario,
                    message = excluded.message,
                    published_at = excluded.published_at,
                    status = excluded.status
                """,
                ann,
            )

        for rep in STACRUZ_REPORTS:
            conn.execute(
                """
                INSERT INTO hazard_reports (report_id, road_id, hazard_type, description, observed_at, status, submitted_by, reviewed_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(report_id) DO UPDATE SET
                    road_id = excluded.road_id,
                    hazard_type = excluded.hazard_type,
                    description = excluded.description,
                    observed_at = excluded.observed_at,
                    status = excluded.status,
                    submitted_by = excluded.submitted_by,
                    reviewed_by = excluded.reviewed_by
                """,
                rep,
            )

        conn.commit()
        print(
            f"Seeded Barangay Sta. Cruz network: {len(STACRUZ_LOCATIONS)} locations, "
            f"{len(STACRUZ_CENTERS)} evacuation centers, {len(STACRUZ_ROADS)} roads, and 5 disaster scenarios."
        )


if __name__ == "__main__":
    init_db()
    seed_admin()
    seed_stacruz_network()
