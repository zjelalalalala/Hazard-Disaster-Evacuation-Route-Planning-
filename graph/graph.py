
import json
import math
from pathlib import Path


class Graph:
    def __init__(self):
        self.adjacency_list = {}
        self.coordinates = {}
        self.road_properties = {}

    @staticmethod
    def calculate_distance(coord_a, coord_b):
        lon1, lat1 = coord_a
        lon2, lat2 = coord_b

        earth_radius = 6371000

        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)

        lat1 = math.radians(lat1)
        lat2 = math.radians(lat2)

        a = (
            math.sin(delta_lat / 2) ** 2
            + math.cos(lat1)
            * math.cos(lat2)
            * math.sin(delta_lon / 2) ** 2
        )

        c = 2 * math.atan2(
            math.sqrt(a),
            math.sqrt(1 - a)
        )

        return earth_radius * c

    @staticmethod
    def coordinate_to_id(coordinate)
        lon, lat = coordinate
        return f"{lon:.7f},{lat:.7f}"

    def add_vertex(self, vertex, coordinate=None):
        """Add a vertex to the adjacency list."""

        if vertex not in self.adjacency_list:
            self.adjacency_list[vertex] = []

        if coordinate is not None:
            self.coordinates[vertex] = coordinate

    def add_edge(self, vertex_a, vertex_b, weight, road_id=None):
        """Add an undirected weighted edge."""

        if (
            not isinstance(weight, (int, float))
            or not math.isfinite(weight)
            or weight <= 0
        ):
            raise ValueError(
                "Road distance must be a finite number greater than zero."
            )

        if vertex_a == vertex_b:
            raise ValueError(
                "A road cannot connect a vertex to itself."
            )

        self.add_vertex(vertex_a)
        self.add_vertex(vertex_b)

        edge_a = (vertex_b, weight, road_id)
        edge_b = (vertex_a, weight, road_id)

        if edge_a not in self.adjacency_list[vertex_a]:
            self.adjacency_list[vertex_a].append(edge_a)

        if edge_b not in self.adjacency_list[vertex_b]:
            self.adjacency_list[vertex_b].append(edge_b)

    def get_neighbors(self, vertex):
        """Return neighboring vertices and their edge information."""

        return self.adjacency_list.get(vertex, [])

    def get_vertices(self):
        return list(self.adjacency_list.keys())

    def get_vertex_count(self):
        return len(self.adjacency_list)

    def get_edge_count(self):
        """Count unique undirected edges."""

        return sum(
            len(neighbors)
            for neighbors in self.adjacency_list.values()
        ) // 2

    def get_road_properties(self, road_id):
        return self.road_properties.get(road_id, {})

    def find_nearest_vertex(self, coordinate):
        """Find the nearest road vertex to a given coordinate."""

        if not self.coordinates:
            return None, None

        try:
            lon, lat = map(float, coordinate)
        except (TypeError, ValueError):
            raise ValueError("Invalid coordinate.")

        if not (
            math.isfinite(lon)
            and math.isfinite(lat)
            and -180 <= lon <= 180
            and -90 <= lat <= 90
        ):
            raise ValueError("Coordinates are out of range.")

        best_vertex = None
        best_distance = float("inf")

        for vertex, vertex_coord in self.coordinates.items():

            distance = self.calculate_distance(
                (lon, lat),
                vertex_coord
            )

            if distance < best_distance:
                best_vertex = vertex
                best_distance = distance

        return best_vertex, best_distance

    def has_vertex(self, vertex):
        return vertex in self.adjacency_list

    def has_edge(self, vertex_a, vertex_b):
        return any(
            neighbor == vertex_b
            for neighbor, weight, road_id
            in self.get_neighbors(vertex_a)
        )

    def get_connected_components(self):
        """Identify disconnected sections of the road network."""

        visited = set()
        components = []

        for vertex in self.adjacency_list:

            if vertex in visited:
                continue

            component = []
            stack = [vertex]
            visited.add(vertex)

            while stack:
                current = stack.pop()
                component.append(current)

                for neighbor, weight, road_id in self.get_neighbors(
                    current
                ):
                    if neighbor not in visited:
                        visited.add(neighbor)
                        stack.append(neighbor)

            components.append(component)

        return components

    def get_graph_summary(self):
        """Return basic graph statistics."""

        return {
            "total_vertices": self.get_vertex_count(),
            "total_edges": self.get_edge_count(),
            "connected_components": len(
                self.get_connected_components()
            )
        }

    def display(self):
        """Display the adjacency list."""

        for vertex, neighbors in self.adjacency_list.items():
            print(f"{vertex} -> {neighbors}")


def build_graph_from_geojson(
    file_path,
    include_private=False,
    travel_mode=None
):

    graph = Graph()

    if travel_mode not in (None, "walking", "driving"):
        raise ValueError(
            "Travel mode must be walking, driving, or None."
        )

    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    if not isinstance(data, dict) or data.get("type") != "FeatureCollection":
        raise ValueError("Invalid GeoJSON FeatureCollection.")

    features = data.get("features", [])

    if not isinstance(features, list):
        raise ValueError("GeoJSON features must be a list.")

    for feature in features:

        if not isinstance(feature, dict):
            continue

        properties = feature.get("properties") or {}
        geometry = feature.get("geometry") or {}

        if not isinstance(properties, dict):
            continue

        if not isinstance(geometry, dict):
            continue

        if geometry.get("type") != "LineString":
            continue

        coordinates = geometry.get("coordinates", [])

        if not isinstance(coordinates, list) or len(coordinates) < 2:
            continue

        # Check road access information.
        tags = properties.get("tags", {})

        if not isinstance(tags, dict):
            tags = {}

        access = properties.get("access", tags.get("access"))

        # Exclude private and prohibited roads by default.
        if access in ("private", "no") and not include_private:
            continue

        # Filter according to travel mode.
        if travel_mode == "walking":
            walkable = properties.get(
                "walkable",
                tags.get("foot") not in ("no", "private")
            )

            if not walkable:
                continue

        elif travel_mode == "driving":
            drivable = properties.get(
                "drivable",
                tags.get("motor_vehicle", tags.get("motorcar", "yes"))
                not in ("no", "private")
            )

            if not drivable:
                continue

        # Preserve original road identifier.
        road_id = feature.get("id") or (
            f"{properties.get('osm_type', 'way')}/"
            f"{properties.get('osm_id', 'unknown')}"
        )

        graph.road_properties[road_id] = properties

        # Separate valid coordinate sequences.
        runs = [[]]

        for coordinate in coordinates:

            try:
                lon = float(coordinate[0])
                lat = float(coordinate[1])
            except (TypeError, ValueError, IndexError):
                runs.append([])
                continue

            if not (
                math.isfinite(lon)
                and math.isfinite(lat)
                and -180 <= lon <= 180
                and -90 <= lat <= 90
            ):
                runs.append([])
                continue

            point = (lon, lat)
            vertex_id = graph.coordinate_to_id(point)

            graph.add_vertex(vertex_id, point)
            runs[-1].append((vertex_id, point))

        # Connect consecutive coordinates.
        for points in runs:

            for i in range(len(points) - 1):

                vertex_a, coord_a = points[i]
                vertex_b, coord_b = points[i + 1]

                if vertex_a == vertex_b:
                    continue

                distance = graph.calculate_distance(
                    coord_a,
                    coord_b
                )

                if distance > 0:
                    graph.add_edge(
                        vertex_a,
                        vertex_b,
                        distance,
                        road_id
                    )

    return graph


if __name__ == "__main__":

    geojson_path = (
        Path(__file__).resolve().parent.parent
        / "data"
        / "stacruz_roads_cleaned.geojson"
    )

    graph = build_graph_from_geojson(
        geojson_path,
        include_private=False
    )

    summary = graph.get_graph_summary()

    print("===== STA. CRUZ ROAD GRAPH =====")
    print("Total vertices:", summary["total_vertices"])
    print("Total edges:", summary["total_edges"])
    print("Connected components:", summary["connected_components"])

    print("\nLargest connected components:")

    components = sorted(
        graph.get_connected_components(),
        key=len,
        reverse=True
    )

    for index, component in enumerate(components[:10], start=1):
        print(f"Component {index}: {len(component)} vertices")

    print("\nSample adjacency list:")

    for vertex in graph.get_vertices()[:5]:
        print(vertex, "->", graph.get_neighbors(vertex))
