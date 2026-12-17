"""Official Barangay Sta. Cruz, Antipolo City street-accurate evacuation network."""
STACRUZ_LOCATIONS = [
    (1, "Blue Mountain – Ambassador Neri Ave", "start", 105, 235, 14.62141, 121.152629, 0, "Barangay Sta. Cruz Evacuation Map p.2 — Blue Mountain / Ambrosio F. Neri St"),
    (2, "Sitio Ma. Corazon – Cogeo Ave", "start", 275, 110, 14.62364, 121.15751, 0, "Barangay Sta. Cruz Evacuation Map p.6 — Ma. Corazon / Marcos Hwy"),
    (3, "Sitio Tagalog Ph 3 – Villa Leyva Gate", "start", 455, 100, 14.62351, 121.16104, 0, "Barangay Sta. Cruz Evacuation Map p.10 — Sitio Tagalog Ph 3 (Marcos Hwy)"),
    (4, "Sitio Gumamela 2 Gate (Marcos Hwy)", "start", 635, 100, 14.62319, 121.16231, 0, "Barangay Sta. Cruz Evacuation Map p.4 — Sitio Gumamela 2 Gate"),
    (5, "Cogeo Gate 2 – Marcos Hwy", "start", 1185, 135, 14.620853, 121.170282, 0, "Barangay Sta. Cruz Evacuation Map p.5 — Cogeo Gate 2 / NHA Ave"),
    (6, "Antipolo Nat'l HS – Olalia Rd", "start", 960, 470, 14.61522, 121.17045, 0, "Barangay Sta. Cruz Evacuation Map p.7 — ANHS & Sta. Cruz Elementary (Olalia Rd)"),
    (7, "Victoria Ville Gate (Sumulong Hwy)", "start", 830, 620, 14.60488, 121.17268, 0, "Barangay Sta. Cruz Evacuation Map p.8 — Sumulong Hwy (Victoriaville Gate)"),
    (8, "Bankers Village – Magsaysay Ave (Sumulong)", "start", 430, 635, 14.598183, 121.172265, 0, "Barangay Sta. Cruz Evacuation Map p.1 — Sumulong Hwy & Magsaysay Ave"),
    (9, "Marcos Hwy – Blue Mountain Jct", "intersection", 120, 115, 14.62348, 121.15398, 0, "Marcos Hwy R-6 & Ambrosio F. Neri / Blue Mountain junction"),
    (10, "Marcos Hwy – Bentley Ave Jct", "intersection", 815, 105, 14.622885, 121.163511, 0, "Sto. Rosario Memorial Park / Saviour School / Bentley Ave junction"),
    (11, "Marcos Hwy – Carolina Village Jct", "intersection", 990, 115, 14.62198, 121.16648, 0, "Marcos Hwy R-6 entrance to Carolina Village"),
    (12, "Olalia Rd – Marcos Hwy Jct (Cogeo)", "intersection", 1125, 240, 14.62091, 121.16892, 0, "Marcos Hwy & Olalia Rd Cogeo junction"),
    (13, "Olalia Rd – Lower Sto. Niño Jct", "intersection", 1055, 360, 14.619121, 121.169606, 0, "Olalia Rd mid-corridor junction to Lower Sto. Niño"),
    (14, "Blue Mountain Open Space", "center", 210, 235, 14.622855, 121.153258, 0, "Evacuation Map p.2 — Blue Mountain Open Space"),
    (15, "Ma. Corazon 2 Covered Half Court", "center", 275, 255, 14.62175, 121.15758, 0, "Evacuation Map p.6 — Sitio Maria Corazon Phase 2"),
    (16, "Villa Leyva 2 Covered Court", "center", 455, 265, 14.618793, 121.162032, 0, "Evacuation Map p.10–11 — Villa Leyva 2 Covered Court"),
    (17, "Gumamela 2 Ph 4 Covered Court", "center", 635, 255, 14.620347, 121.16234, 0, "Evacuation Map p.4 & p.9 — Sitio Gumamela 2 Ph 4 Covered Court"),
    (18, "Bentley Park Open Space", "center", 815, 245, 14.62194, 121.163797, 0, "Evacuation Map p.12 — Bentley Park Open Space (Bentley Ave)"),
    (19, "Carolina Village Open Space", "center", 965, 235, 14.62115, 121.16638, 0, "Evacuation Map p.12 — Carolina Village Open Space"),
    (20, "Carolina Village Covered Court", "center", 905, 355, 14.61995, 121.16622, 0, "Evacuation Map p.3 — Carolina Village Covered Court"),
    (21, "Lower Sto. Niño Covered Court", "center", 1190, 365, 14.618592, 121.168713, 0, "Evacuation Map p.5 — Lower Sto. Niño Covered Court"),
    (22, "Upper Sto. Niño Covered Court", "center", 1145, 495, 14.61683, 121.169157, 0, "Evacuation Map p.7 — Upper Sto. Niño Covered Court"),
    (23, "Victoria Ville Covered Court", "center", 730, 535, 14.604636, 121.17135, 0, "Evacuation Map p.8 — Victoriaville Homes Evacuation Center"),
    (24, "Bankers Village Covered Court", "center", 535, 535, 14.600151, 121.169758, 0, "Evacuation Map p.1 — Bankers Village Covered Court"),
]

# Default metadata for the 11 official Barangay Sta. Cruz evacuation centers
# Columns: (
#   location_id, address_text, facility_type, capacity_pax, capacity_families,
#   operational_status, supported_hazards_json, priority_level,
#   has_restrooms, has_water, has_generator, has_medical_area, wheelchair_accessible,
#   is_evacuation_center, verification_status, source_type,
#   nearest_road_node_id, distance_to_road_m, connector_road_id, created_by, verified_by
# )
STACRUZ_CENTERS = [
    (14, "Sitio Blue Mountain, Marcos Hwy Corridor", "open_space", 220, 45, "open", '["flooding","earthquake","landslide"]', 1, 0, 1, 0, 0, 1, 1, "manually_added_verified", "official_map", 9, 303.0, 109, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (15, "Sitio Maria Corazon Ph 2", "covered_court", 180, 36, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 0, 1, 1, 1, "manually_added_verified", "official_map", 2, 398.0, 110, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (16, "Villa Leyva 2 Subdivision", "covered_court", 260, 52, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 1, 1, 1, 1, "manually_added_verified", "official_map", 3, 748.0, 111, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (17, "Sitio Gumamela 2 Ph 4", "covered_court", 280, 56, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 1, 1, 1, 1, "manually_added_verified", "official_map", 4, 627.0, 112, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (18, "Bentley Ave, Sto. Rosario Corridor", "open_space", 240, 48, "open", '["flooding","earthquake","landslide"]', 1, 0, 1, 0, 0, 1, 1, "manually_added_verified", "official_map", 10, 125.0, 113, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (19, "Carolina Village Entrance", "open_space", 200, 40, "open", '["flooding","earthquake","landslide"]', 1, 0, 1, 0, 0, 1, 1, "manually_added_verified", "official_map", 11, 340.0, 114, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (20, "Carolina Village Interior", "covered_court", 300, 60, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 1, 1, 1, 1, "manually_added_verified", "official_map", 19, 590.0, 115, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (21, "Sitio Lower Sto. Niño, Cogeo", "covered_court", 250, 50, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 0, 1, 1, 1, "manually_added_verified", "official_map", 13, 135.0, 117, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (22, "Sitio Upper Sto. Niño, Olalia Rd", "covered_court", 320, 64, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 1, 1, 1, 1, "manually_added_verified", "official_map", 6, 373.0, 119, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (23, "Victoriaville Homes, Sumulong Hwy", "covered_court", 300, 60, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 1, 1, 1, 1, "manually_added_verified", "official_map", 7, 158.0, 122, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
    (24, "Bankers Village, Sumulong Corridor", "covered_court", 280, 56, "open", '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]', 1, 1, 1, 1, 1, 1, 1, "manually_added_verified", "official_map", 8, 511.0, 124, "Barangay Sta. Cruz DRRMO", "Barangay Sta. Cruz DRRMO"),
]

STACRUZ_ROADS = [
    (101, 9, 2, 403),
    (102, 2, 3, 597),
    (103, 3, 4, 172),
    (104, 4, 10, 371),
    (105, 10, 11, 628),
    (106, 11, 12, 350),
    (107, 5, 12, 170),
    (108, 1, 14, 379),
    (109, 14, 9, 303),
    (110, 2, 15, 398),
    (111, 3, 16, 748),
    (112, 4, 17, 627),
    (113, 10, 18, 125),
    (114, 11, 19, 340),
    (115, 19, 20, 590),
    (116, 12, 13, 235),
    (117, 13, 21, 135),
    (118, 13, 6, 508),
    (119, 6, 22, 373),
    (120, 21, 22, 389),
    (121, 6, 7, 1494),
    (122, 7, 23, 158),
    (123, 7, 8, 1480),
    (124, 8, 24, 511),
    (125, 23, 24, 994),
]

STACRUZ_ACCESSIBILITY = {
    "flooding": {101: "passable", 102: "passable", 103: "passable", 104: "passable", 105: "passable", 106: "passable", 107: "passable", 108: "blocked", 109: "passable", 110: "passable", 111: "blocked", 112: "passable", 113: "passable", 114: "passable", 115: "passable", 116: "passable", 117: "blocked", 118: "passable", 119: "passable", 120: "blocked", 121: "passable", 122: "passable", 123: "passable", 124: "blocked", 125: "passable"},
    "typhoon": {101: "passable", 102: "passable", 103: "passable", 104: "passable", 105: "blocked", 106: "passable", 107: "passable", 108: "blocked", 109: "blocked", 110: "passable", 111: "passable", 112: "passable", 113: "blocked", 114: "blocked", 115: "unknown", 116: "passable", 117: "passable", 118: "passable", 119: "passable", 120: "passable", 121: "blocked", 122: "passable", 123: "passable", 124: "passable", 125: "passable"},
    "earthquake": {101: "passable", 102: "passable", 103: "passable", 104: "passable", 105: "passable", 106: "passable", 107: "passable", 108: "passable", 109: "passable", 110: "blocked", 111: "blocked", 112: "blocked", 113: "passable", 114: "passable", 115: "blocked", 116: "passable", 117: "blocked", 118: "passable", 119: "passable", 120: "unknown", 121: "passable", 122: "passable", 123: "passable", 124: "passable", 125: "passable"},
    "landslide": {101: "passable", 102: "passable", 103: "passable", 104: "passable", 105: "passable", 106: "passable", 107: "passable", 108: "blocked", 109: "blocked", 110: "passable", 111: "passable", 112: "passable", 113: "passable", 114: "passable", 115: "passable", 116: "passable", 117: "passable", 118: "passable", 119: "passable", 120: "passable", 121: "blocked", 122: "passable", 123: "passable", 124: "passable", 125: "blocked"},
    "volcanic_eruption": {101: "passable", 102: "passable", 103: "passable", 104: "passable", 105: "passable", 106: "passable", 107: "passable", 108: "blocked", 109: "blocked", 110: "passable", 111: "passable", 112: "passable", 113: "blocked", 114: "blocked", 115: "unknown", 116: "passable", 117: "passable", 118: "passable", 119: "passable", 120: "passable", 121: "passable", 122: "passable", 123: "passable", 124: "passable", 125: "unknown"},
}

STACRUZ_ANNOUNCEMENTS = [
    (
        1,
        "Floodwater Advisory Along Lower Sto. Niño, LCCDC Blue Mountain, and Magsaysay Ave",
        "flooding",
        "Barangay Sta. Cruz DRRMO has closed low-lying approaches to Blue Mountain Open Space, Lower Sto. Niño interior, Sitio Tagalog–Villa Leyva culvert, and lower Magsaysay Ave. Bankers Village evacuees may proceed via Sumulong Highway through Victoria Ville; northern residents should proceed along Marcos Highway to Ma. Corazon 2 or Gumamela 2 Ph 4 Covered Court.",
        "2026-11-27T08:30:00+08:00",
        "published",
    ),
    (
        2,
        "Typhoon Shelter Directive: Use Covered Courts Instead of Open Spaces",
        "typhoon",
        "Due to strong gusts along Marcos Highway and Sumulong ridge, open-air assembly areas (Blue Mountain Open Space, Bentley Park Open Space, and Carolina Village Open Space) are closed. Residents should route to the nearest roofed covered court in Villa Leyva 2, Gumamela 2 Ph 4, Upper Sto. Niño, Victoria Ville, or Bankers Village.",
        "2026-11-27T07:45:00+08:00",
        "published",
    ),
    (
        3,
        "Earthquake Assembly Protocol: Open Spaces Prioritized on Marcos Highway",
        "earthquake",
        "Following seismic shaking, narrow residential approaches into Ma. Corazon 2, Villa Leyva 2, Gumamela 2 Ph 4, and Lower Sto. Niño are held pending inspection. Residents near Marcos Highway should assemble at Blue Mountain Open Space, Bentley Park Open Space (beside Sto. Rosario), or Carolina Village Open Space.",
        "2026-11-27T06:20:00+08:00",
        "published",
    ),
    (
        4,
        "Slope Precaution on Ambassador Neri Ave and Olalia–Sumulong Connector",
        "landslide",
        "Saturated hillside cuts along Blue Mountain–Ambassador Neri Ave, the southern Olalia–Sumulong slope, and the Victoria Ville–Bankers ridge connector are closed. Use level arterial segments on Marcos Highway, Olalia Road, or Magsaysay Ave.",
        "2026-11-27T05:50:00+08:00",
        "published",
    ),
    (
        5,
        "Ashfall Advisory: Uncovered Open Spaces Closed; Covered Courts Active",
        "volcanic_eruption",
        "Open-air evacuation grounds at Blue Mountain, Bentley Park, and Carolina Village are closed during ashfall. Use verified main corridors along Marcos Highway, Olalia Road, and Sumulong Highway to reach roofed covered courts.",
        "2026-11-27T05:10:00+08:00",
        "published",
    ),
]

STACRUZ_REPORTS = [
    (
        201,
        111,
        "flooding",
        "Runoff overflowing the Sitio Tagalog Ph 3 drainage channel along the approach to Villa Leyva 2 Covered Court.",
        "2026-11-27T08:15:00",
        "pending",
        "R. Mendoza (Sitio Tagalog Ph 3)",
        None,
    ),
    (
        202,
        121,
        "landslide",
        "Loose soil and rock debris along the sloped bend connecting Olalia Road toward Sumulong Highway.",
        "2026-11-27T07:40:00",
        "pending",
        "M. Villanueva (Upper Sto. Niño)",
        None,
    ),
    (
        203,
        124,
        "flooding",
        "Standing floodwater across Magsaysay Ave turnoff from Sumulong Highway; tricycles rerouting via Victoria Ville.",
        "2026-11-27T06:55:00",
        "approved",
        "K. Bautista (Bankers Village)",
        1,
    ),
]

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