"""Undirected weighted road network graph (adjacency list)."""

from dataclasses import dataclass
from typing import Dict, Iterable, List, Optional


@dataclass(frozen=True)
class RoadEdge:
    to: int
    weight: float
    road_id: int
    status: str = "unknown"


class EvacuationGraph:
    """Hand-written undirected weighted graph using an adjacency list."""

    def __init__(self) -> None:
        self.vertices: Dict[int, dict] = {}
        self.adjacency: Dict[int, List[RoadEdge]] = {}

    def add_vertex(self, location_id: int, metadata: Optional[dict] = None) -> None:
        vid = int(location_id)
        self.vertices[vid] = dict(metadata or {"location_id": vid})
        self.adjacency.setdefault(vid, [])

    def add_road(
        self,
        road_id: int,
        location_a: int,
        location_b: int,
        distance_m: float,
        status: str = "unknown",
    ) -> None:
        u = int(location_a)
        v = int(location_b)
        w = float(distance_m)
        if u == v or w <= 0:
            raise ValueError("Road must connect two distinct locations with positive distance_m.")
        if u not in self.adjacency:
            self.add_vertex(u)
        if v not in self.adjacency:
            self.add_vertex(v)

        normalized_status = status if status in ("passable", "blocked", "unknown") else "unknown"
        rid = int(road_id)
        self.adjacency[u].append(RoadEdge(to=v, weight=w, road_id=rid, status=normalized_status))
        self.adjacency[v].append(RoadEdge(to=u, weight=w, road_id=rid, status=normalized_status))

    def neighbors(self, location_id: int, passable_only: bool = False) -> List[RoadEdge]:
        edges = self.adjacency.get(int(location_id), [])
        if passable_only:
            return [e for e in edges if e.status == "passable"]
        return list(edges)

    @classmethod
    def from_records(
        cls,
        locations: Iterable[dict],
        roads: Iterable[dict],
        status_by_road_id: Optional[Dict[int, str]] = None,
    ) -> "EvacuationGraph":
        g = cls()
        for loc in locations:
            g.add_vertex(int(loc["location_id"]), loc)
        statuses = status_by_road_id or {}
        for road in roads:
            rid = int(road["road_id"])
            st = statuses.get(rid) or road.get("status") or "unknown"
            g.add_road(
                road_id=rid,
                location_a=int(road["location_a"]),
                location_b=int(road["location_b"]),
                distance_m=float(road["distance_m"]),
                status=st,
            )
        return g
