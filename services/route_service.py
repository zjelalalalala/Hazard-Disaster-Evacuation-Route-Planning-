"""Service layer for evac-center serialization, Haversine road-node snapping, and Dijkstra routing."""

import json
import math
from typing import Dict, List, Optional, Tuple
from database.db import get_connection
from graph.dijkstra import find_best_evacuation_routes, normalize_hazard_list
from graph.graph import EvacuationGraph

VALID_SCENARIOS = [
    "flooding",
    "typhoon",
    "earthquake",
    "landslide",
    "volcanic_eruption",
]

FACILITY_TYPES = {
    "covered_court",
    "school_building",
    "multi_purpose_hall",
    "barangay_facility",
    "chapel_center",
    "open_space",
    "other",
}

FACILITY_ALIASES = {
    "capel_center": "chapel_center",
}

OPERATIONAL_STATUSES = {"open", "standby", "full", "closed"}
VERIFICATION_STATUSES = {"manually_added_verified", "pending_review"}
SOURCE_TYPES = {"manual_pin_drop", "official_map", "osm_import"}


def haversine_distance_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Returns great-circle distance in meters between two WGS84 coordinates."""
    r_earth = 6371000.0
    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    dphi = math.radians(float(lat2) - float(lat1))
    dlambda = math.radians(float(lon2) - float(lon1))
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    return 2.0 * r_earth * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


def project_latlng_to_schematic(
    latitude: float,
    longitude: float,
    reference_locations: List[dict],
) -> Tuple[float, float]:
    """
    Projects [latitude, longitude] onto the Schematic SVG coordinate plane (x, y)
    using inverse-distance-weighted interpolation anchored on existing Barangay Sta. Cruz vertices.
    """
    refs = [
        loc
        for loc in reference_locations
        if loc.get("latitude") is not None
        and loc.get("longitude") is not None
        and loc.get("x") is not None
        and loc.get("y") is not None
    ]
    if len(refs) < 2:
        return (410.0, 260.0)

    lat = float(latitude)
    lng = float(longitude)

    min_lat = min(float(r["latitude"]) for r in refs)
    max_lat = max(float(r["latitude"]) for r in refs)
    min_lng = min(float(r["longitude"]) for r in refs)
    max_lng = max(float(r["longitude"]) for r in refs)
    min_x = min(float(r["x"]) for r in refs)
    max_x = max(float(r["x"]) for r in refs)
    min_y = min(float(r["y"]) for r in refs)
    max_y = max(float(r["y"]) for r in refs)

    lat_span = max(1e-6, max_lat - min_lat)
    lng_span = max(1e-6, max_lng - min_lng)

    # Linear geographic baseline (north = smaller SVG y, east = larger SVG x)
    lin_x = min_x + ((lng - min_lng) / lng_span) * (max_x - min_x)
    lin_y = max_y - ((lat - min_lat) / lat_span) * (max_y - min_y)

    # Blend local offset from nearest reference vertices so neighbors keep topological spacing
    total_w = 0.0
    off_x = 0.0
    off_y = 0.0
    for r in refs:
        rlat = float(r["latitude"])
        rlng = float(r["longitude"])
        d_m = haversine_distance_m(lat, lng, rlat, rlng)
        if d_m < 8.0:
            return (round(float(r["x"]) + 28.0, 1), round(float(r["y"]) + 22.0, 1))
        r_lin_x = min_x + ((rlng - min_lng) / lng_span) * (max_x - min_x)
        r_lin_y = max_y - ((rlat - min_lat) / lat_span) * (max_y - min_y)
        w = 1.0 / ((d_m + 120.0) ** 2)
        total_w += w
        off_x += w * (float(r["x"]) - r_lin_x)
        off_y += w * (float(r["y"]) - r_lin_y)

    proj_x = lin_x + (off_x / total_w if total_w > 0 else 0.0)
    proj_y = lin_y + (off_y / total_w if total_w > 0 else 0.0)
    proj_x = max(40.0, min(1280.0, proj_x))
    proj_y = max(40.0, min(720.0, proj_y))
    return (round(proj_x, 1), round(proj_y, 1))


def find_nearest_road_node(
    latitude: float,
    longitude: float,
    locations: List[dict],
    roads: Optional[List[dict]] = None,
    exclude_location_id: Optional[int] = None,
) -> Optional[dict]:
    """
    Finds the closest road-graph vertex to (latitude, longitude) using Haversine distance.
    Prefers intersections and starting landmarks (or vertices already connected to a road)
    so new buildings snap directly into the active road network.
    """
    connected_ids = set()
    for r in roads or []:
        connected_ids.add(int(r["location_a"]))
        connected_ids.add(int(r["location_b"]))

    candidates = []
    fallback_candidates = []
    for loc in locations:
        lid = int(loc["location_id"])
        if exclude_location_id is not None and lid == int(exclude_location_id):
            continue
        if loc.get("latitude") is None or loc.get("longitude") is None:
            continue
        d_m = haversine_distance_m(latitude, longitude, float(loc["latitude"]), float(loc["longitude"]))
        entry = {
            "nearest_road_node_id": lid,
            "nearest_road_node_name": loc.get("name"),
            "nearest_road_node_type": loc.get("type"),
            "distance_to_road_m": round(d_m, 1),
        }
        if loc.get("type") in ("intersection", "start") or lid in connected_ids:
            candidates.append(entry)
        else:
            fallback_candidates.append(entry)

    pool = candidates or fallback_candidates
    if not pool:
        return None
    pool.sort(key=lambda item: (item["distance_to_road_m"], item["nearest_road_node_id"]))
    return pool[0]


def serialize_location_with_center(row_dict: dict) -> dict:
    """Formats a joined locations + evacuation_centers SQLite row into clean API JSON."""
    is_center = row_dict.get("type") == "center"
    lat = row_dict.get("latitude")
    lng = row_dict.get("longitude")
    out = {
        "location_id": int(row_dict["location_id"]),
        "name": row_dict["name"],
        "type": row_dict["type"],
        "x": row_dict.get("x"),
        "y": row_dict.get("y"),
        "latitude": lat,
        "longitude": lng,
        "pin_location": [lng, lat] if lat is not None and lng is not None else None,
        "is_sample": int(row_dict.get("is_sample") or 0),
        "source_note": row_dict.get("source_note"),
    }
    if is_center:
        supported = normalize_hazard_list(row_dict.get("supported_hazards"))
        out.update(
            {
                "address_text": row_dict.get("address_text") or "",
                "facility_type": row_dict.get("facility_type") or "covered_court",
                "capacity_pax": row_dict.get("capacity_pax"),
                "capacity_families": row_dict.get("capacity_families"),
                "operational_status": row_dict.get("operational_status") or "open",
                "supported_hazards": supported,
                "priority_level": int(row_dict.get("priority_level") or 1),
                "has_restrooms": bool(row_dict.get("has_restrooms")),
                "has_water": bool(row_dict.get("has_water")),
                "has_generator": bool(row_dict.get("has_generator")),
                "has_medical_area": bool(row_dict.get("has_medical_area")),
                "wheelchair_accessible": bool(row_dict.get("wheelchair_accessible")),
                "is_evacuation_center": bool(
                    1 if row_dict.get("is_evacuation_center") is None else row_dict.get("is_evacuation_center")
                ),
                "verification_status": row_dict.get("verification_status") or "manually_added_verified",
                "source_type": row_dict.get("source_type") or "official_map",
                "nearest_road_node_id": row_dict.get("nearest_road_node_id"),
                "distance_to_road_m": row_dict.get("distance_to_road_m"),
                "connector_road_id": row_dict.get("connector_road_id"),
                "created_by_id": row_dict.get("created_by_id"),
                "created_by": row_dict.get("created_by"),
                "verified_by_id": row_dict.get("verified_by_id"),
                "verified_by": row_dict.get("verified_by"),
                "created_at": row_dict.get("created_at"),
                "updated_at": row_dict.get("updated_at"),
            }
        )
    return out


def fetch_locations_with_centers(conn) -> List[dict]:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS evacuation_centers (
            location_id INTEGER PRIMARY KEY,
            address_text TEXT,
            facility_type TEXT NOT NULL DEFAULT 'covered_court',
            capacity_pax INTEGER,
            capacity_families INTEGER,
            operational_status TEXT NOT NULL DEFAULT 'open',
            supported_hazards TEXT NOT NULL DEFAULT '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]',
            priority_level INTEGER NOT NULL DEFAULT 1,
            has_restrooms INTEGER NOT NULL DEFAULT 0,
            has_water INTEGER NOT NULL DEFAULT 0,
            has_generator INTEGER NOT NULL DEFAULT 0,
            has_medical_area INTEGER NOT NULL DEFAULT 0,
            wheelchair_accessible INTEGER NOT NULL DEFAULT 0,
            is_evacuation_center INTEGER NOT NULL DEFAULT 1,
            verification_status TEXT NOT NULL DEFAULT 'manually_added_verified',
            source_type TEXT NOT NULL DEFAULT 'manual_pin_drop',
            nearest_road_node_id INTEGER,
            distance_to_road_m REAL,
            connector_road_id INTEGER,
            created_by_id INTEGER,
            created_by TEXT,
            verified_by_id INTEGER,
            verified_by TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    rows = conn.execute(
        """
        SELECT
            l.*,
            ec.address_text,
            ec.facility_type,
            ec.capacity_pax,
            ec.capacity_families,
            ec.operational_status,
            ec.supported_hazards,
            ec.priority_level,
            ec.has_restrooms,
            ec.has_water,
            ec.has_generator,
            ec.has_medical_area,
            ec.wheelchair_accessible,
            ec.is_evacuation_center,
            ec.verification_status,
            ec.source_type,
            ec.nearest_road_node_id,
            ec.distance_to_road_m,
            ec.connector_road_id,
            ec.created_by_id,
            ec.created_by,
            ec.verified_by_id,
            ec.verified_by,
            ec.created_at,
            ec.updated_at
        FROM locations l
        LEFT JOIN evacuation_centers ec ON ec.location_id = l.location_id
        ORDER BY l.location_id ASC
        """
    ).fetchall()
    return [serialize_location_with_center(dict(r)) for r in rows]


def build_graph_payload(scenario: str) -> dict:
    with get_connection() as conn:
        locations = fetch_locations_with_centers(conn)
        road_rows = conn.execute(
            """
            SELECT
                r.road_id,
                r.location_a,
                r.location_b,
                r.distance_m,
                COALESCE(ra.status, 'unknown') AS status,
                ra.verified_on,
                ra.updated_at
            FROM roads r
            LEFT JOIN road_accessibility ra
                ON ra.road_id = r.road_id AND ra.disaster_type = ?
            ORDER BY r.road_id ASC
            """,
            (scenario,),
        ).fetchall()

    roads = [dict(r) for r in road_rows]
    return {
        "scenario": scenario,
        "locations": locations,
        "roads": roads,
    }


def calculate_evacuation_route(start_location_id: int, scenario: str) -> dict:
    payload = build_graph_payload(scenario)
    status_map: Dict[int, str] = {int(r["road_id"]): r.get("status") or "unknown" for r in payload["roads"]}
    graph = EvacuationGraph.from_records(payload["locations"], payload["roads"], status_map)
    return find_best_evacuation_routes(graph, int(start_location_id), scenario)
