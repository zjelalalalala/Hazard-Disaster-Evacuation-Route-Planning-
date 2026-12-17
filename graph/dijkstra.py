"""Hand-written Dijkstra's Shortest Path Algorithm with Priority 1 -> Priority 2 center fallback."""

import heapq
import json
from typing import Dict, List, Optional, Set, Tuple
from graph.graph import EvacuationGraph, RoadEdge

HAZARD_ALIASES = {
    "flood": "flooding",
    "flooding": "flooding",
    "typhoon": "typhoon",
    "earthquake": "earthquake",
    "landslide": "landslide",
    "volcanic_eruption": "volcanic_eruption",
}


def normalize_hazard_list(raw) -> List[str]:
    if raw is None:
        return ["flooding", "typhoon", "earthquake", "landslide", "volcanic_eruption"]
    if isinstance(raw, str):
        try:
            parsed = json.loads(raw)
        except Exception:
            parsed = [s.strip() for s in raw.split(",") if s.strip()]
    elif isinstance(raw, (list, tuple, set)):
        parsed = list(raw)
    else:
        parsed = []
    out: List[str] = []
    for item in parsed:
        canon = HAZARD_ALIASES.get(str(item).strip().lower())
        if canon and canon not in out:
            out.append(canon)
    return out


def is_center_eligible(center: dict, scenario: str) -> Tuple[bool, Optional[str]]:
    """Checks operational, verification, and supported-hazard eligibility for an evacuation center."""
    if center.get("type") != "center":
        return False, "not_center"
    if center.get("is_evacuation_center") in (0, False):
        return False, "inactive"

    verification = center.get("verification_status") or "manually_added_verified"
    if verification != "manually_added_verified":
        return False, "pending_review"

    op_status = center.get("operational_status") or "open"
    if op_status in ("full", "closed"):
        return False, op_status

    canon_scenario = HAZARD_ALIASES.get(str(scenario).strip().lower(), scenario)
    supported = normalize_hazard_list(center.get("supported_hazards"))
    if canon_scenario not in supported:
        return False, "unsupported_hazard"

    return True, None


def run_dijkstra(graph: EvacuationGraph, start_id: int) -> Tuple[Dict[int, float], Dict[int, int], Dict[int, RoadEdge]]:
    """Computes shortest paths from start_id traversing ONLY passable edges."""
    s_id = int(start_id)
    dist: Dict[int, float] = {vid: float("inf") for vid in graph.vertices}
    prev_node: Dict[int, int] = {}
    prev_road: Dict[int, RoadEdge] = {}

    if s_id not in dist:
        return dist, prev_node, prev_road

    dist[s_id] = 0.0
    heap: List[Tuple[float, int]] = [(0.0, s_id)]

    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for edge in graph.neighbors(u, passable_only=True):
            nd = d + edge.weight
            if nd < dist[edge.to]:
                dist[edge.to] = nd
                prev_node[edge.to] = u
                prev_road[edge.to] = edge
                heapq.heappush(heap, (nd, edge.to))

    return dist, prev_node, prev_road


def reconstruct_path(
    graph: EvacuationGraph,
    start_id: int,
    target_id: int,
    prev_node: Dict[int, int],
    prev_road: Dict[int, RoadEdge],
) -> Tuple[List[int], List[int], List[dict]]:
    s_id = int(start_id)
    cur: Optional[int] = int(target_id)
    node_ids: List[int] = []
    road_ids: List[int] = []
    steps: List[dict] = []

    while cur is not None:
        node_ids.append(cur)
        if cur == s_id:
            break
        edge = prev_road.get(cur)
        parent = prev_node.get(cur)
        if edge is not None and parent is not None:
            road_ids.append(edge.road_id)
            steps.append(
                {
                    "from_id": parent,
                    "to_id": cur,
                    "from_name": graph.vertices.get(parent, {}).get("name") or f"Vertex #{parent}",
                    "to_name": graph.vertices.get(cur, {}).get("name") or f"Vertex #{cur}",
                    "road_id": edge.road_id,
                    "distance_m": round(edge.weight, 1),
                }
            )
        cur = parent

    node_ids.reverse()
    road_ids.reverse()
    steps.reverse()
    return node_ids, road_ids, steps


def find_best_evacuation_routes(graph: EvacuationGraph, start_id: int, scenario: str) -> dict:
    """
    Finds the shortest reachable evacuation center with strict Priority 1 -> Priority 2 fallback:
    - Excludes centers that are 'full', 'closed', 'pending_review', or do not support `scenario`.
    - Recommends the nearest reachable Priority 1 ('open') center first (tie-break: lower location_id).
    - Falls back to Priority 2 / 'standby' centers ONLY when no Priority 1 ('open') center is reachable.
    """
    s_id = int(start_id)
    start_node = graph.vertices.get(s_id)
    if not start_node:
        return {
            "status": "no_route",
            "start_location_id": s_id,
            "scenario": scenario,
            "recommended_center": None,
            "alternatives": [],
            "fallback_used": False,
            "no_route_reason": "Selected starting location does not exist in the barangay network.",
        }

    dist, prev_node, prev_road = run_dijkstra(graph, s_id)

    all_centers = [v for v in graph.vertices.values() if v.get("type") == "center" and v.get("is_evacuation_center", 1) != 0]
    eligible_centers: List[dict] = []
    excluded_reachable_reasons: Set[str] = set()

    for c in all_centers:
        cid = int(c["location_id"])
        ok, reason = is_center_eligible(c, scenario)
        if ok:
            eligible_centers.append(c)
        elif dist.get(cid, float("inf")) < float("inf") and reason:
            excluded_reachable_reasons.add(reason)

    reachable = [c for c in eligible_centers if dist.get(int(c["location_id"]), float("inf")) < float("inf")]

    def sort_key(c: dict) -> Tuple[float, int]:
        cid = int(c["location_id"])
        return (round(dist[cid], 6), cid)

    tier_primary = sorted(
        [
            c
            for c in reachable
            if int(c.get("priority_level") or 1) == 1 and (c.get("operational_status") or "open") == "open"
        ],
        key=sort_key,
    )
    tier_fallback = sorted(
        [
            c
            for c in reachable
            if not (int(c.get("priority_level") or 1) == 1 and (c.get("operational_status") or "open") == "open")
        ],
        key=sort_key,
    )

    if not tier_primary and not tier_fallback:
        incident = graph.neighbors(s_id, passable_only=False)
        blocked_count = sum(1 for e in incident if e.status == "blocked")
        unknown_count = sum(1 for e in incident if e.status == "unknown")
        if incident and blocked_count + unknown_count == len(incident):
            reason = (
                f"All {len(incident)} connecting road{'s' if len(incident) != 1 else ''} from "
                f"{start_node.get('name')} are currently non-traversable "
                f"({blocked_count} Blocked, {unknown_count} Unknown/Unverified)."
            )
        elif excluded_reachable_reasons:
            labels = []
            if "full" in excluded_reachable_reasons:
                labels.append("at full capacity")
            if "closed" in excluded_reachable_reasons:
                labels.append("closed")
            if "unsupported_hazard" in excluded_reachable_reasons:
                labels.append(f"not designated for {scenario.replace('_', ' ')}")
            if "pending_review" in excluded_reachable_reasons:
                labels.append("pending verification")
            detail = ", ".join(labels) or "unavailable"
            reason = (
                f"Reachable shelter facilities from {start_node.get('name')} are currently {detail}, "
                f"and road closures block access to all remaining open evacuation centers."
            )
        else:
            reason = (
                f"Downstream road closures ({'Blocked' if blocked_count > 0 else 'Blocked or Unverified'} segments) "
                f"isolate {start_node.get('name')} from all {len(all_centers)} registered evacuation centers."
            )
        return {
            "status": "no_route",
            "start_location_id": s_id,
            "scenario": scenario,
            "recommended_center": None,
            "alternatives": [],
            "fallback_used": False,
            "no_route_reason": reason,
        }

    fallback_used = len(tier_primary) == 0
    ordered = tier_primary + tier_fallback
    active_tier = tier_fallback if fallback_used else tier_primary

    def format_candidate(center: dict, is_primary_choice: bool) -> dict:
        cid = int(center["location_id"])
        total = round(dist[cid], 1)
        node_ids, road_ids, steps = reconstruct_path(graph, s_id, cid, prev_node, prev_road)
        tied = (
            is_primary_choice
            and len(active_tier) > 1
            and abs(dist[cid] - dist[int(active_tier[1]["location_id"])]) < 1e-6
        )
        return {
            "location_id": cid,
            "name": center.get("name"),
            "total_distance_m": total,
            "path_location_ids": node_ids,
            "path_road_ids": road_ids,
            "steps": steps,
            "tie_break_applied": tied,
            "priority_level": int(center.get("priority_level") or 1),
            "operational_status": center.get("operational_status") or "open",
            "facility_type": center.get("facility_type") or "covered_court",
            "capacity_pax": center.get("capacity_pax"),
            "capacity_families": center.get("capacity_families"),
            "address_text": center.get("address_text"),
            "has_restrooms": bool(center.get("has_restrooms")),
            "has_water": bool(center.get("has_water")),
            "has_generator": bool(center.get("has_generator")),
            "has_medical_area": bool(center.get("has_medical_area")),
            "wheelchair_accessible": bool(center.get("wheelchair_accessible")),
            "fallback_overflow": fallback_used and is_primary_choice,
        }

    formatted = [format_candidate(c, idx == 0) for idx, c in enumerate(ordered)]
    return {
        "status": "ok",
        "start_location_id": s_id,
        "scenario": scenario,
        "recommended_center": formatted[0],
        "alternatives": formatted[1:],
        "fallback_used": fallback_used,
        "no_route_reason": None,
    }
