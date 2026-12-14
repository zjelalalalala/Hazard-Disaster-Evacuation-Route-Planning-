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
    def coordinate_to_id(coordinate):
        lon, lat = coordinate

        return f"{lon:.7f},{lat:.7f}"

    def add_vertex(self, vertex, coordinate=None):
        if vertex not in self.adjacency_list:
            self.adjacency_list[vertex] = []

        if coordinate is not None:
            self.coordinates[vertex] = coordinate

    def add_edge(
        self,
        vertex_a,
        vertex_b,
        weight,
        road_id=None
    ):

        if (
            not isinstance(weight, (int, float))
            or not math.isfinite(weight)
            or weight <= 0
        ):
            raise ValueError(
                "Road distance must be a finite number "
                "greater than zero."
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
        """Return all neighboring vertices."""

        return self.adjacency_list.get(vertex, [])

    def get_vertices(self):
        """Return all vertices."""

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
        """Return the original attributes of a road."""

        return self.road_properties.get(road_id, {})

    def find_nearest_vertex(self, coordinate):
        best_vertex = None
        best_distance = None

        for vertex, vertex_coord in self.coordinates.items():
            distance = self.calculate_distance(coordinate, vertex_coord)

            if best_distance is None or distance < best_distance:
                best_vertex = vertex
                best_distance = distance

        return best_vertex, best_distance

    def has_vertex(self, vertex):
        return vertex in self.adjacency_list

    def has_edge(self, vertex_a, vertex_b):
        """Check whether two vertices are connected."""

        return any(
            neighbor == vertex_b
            for neighbor, weight, road_id
            in self.get_neighbors(vertex_a)
        )

    def get_connected_components(self):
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

    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    if data.get("type") != "FeatureCollection":
        raise ValueError("Invalid GeoJSON FeatureCollection.")

    if travel_mode not in (None, "walking", "driving"):
        raise ValueError(
            "Travel mode must be walking, driving, or None."
        )

    features = data.get("features", [])

    for feature in features:

        properties = feature.get("properties", {})
        geometry = feature.get("geometry", {})
        if geometry.get("type") != "LineString":
            continue

        coordinates = geometry.get("coordinates", [])

        if len(coordinates) < 2:
            continue

        # Exclude private roads by default.
        if (
            properties.get("access") == "private"
            and not include_private
        ):
            continue

        # Optional transportation mode filtering.
        if travel_mode == "walking":
            if not properties.get("walkable", False):
                continue

        elif travel_mode == "driving":
            if not properties.get("drivable", False):
                continue

        # Preserve the original OSM road identifier.
        road_id = feature.get("id") or (
            f"{properties.get('osm_type', 'way')}/"
            f"{properties.get('osm_id', 'unknown')}"
        )

        graph.road_properties[road_id] = properties

        # Convert coordinates into graph vertices.
        # An invalid coordinate ends the current run, so its two
        # neighbours are never joined by a road that does not exist.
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
        # Each connection becomes an undirected weighted edge.
        for points in runs:
            for i in range(len(points) - 1):

                vertex_a, coord_a = points[i]
                vertex_b, coord_b = points[i + 1]

                # Two nearby points can round to the same vertex ID.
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

    components = graph.get_connected_components()

    print("===== STA. CRUZ ROAD GRAPH =====")
    print("Total vertices:", graph.get_vertex_count())
    print("Total edges:", graph.get_edge_count())
    print("Connected components:", len(components))

    print("\nLargest connected components:")

    for index, component in enumerate(
        sorted(components, key=len, reverse=True)[:10],
        start=1
    ):
        print(f"Component {index}: {len(component)} vertices")

    print("\nSample adjacency list:")

    for vertex in graph.get_vertices()[:5]:
        print(vertex, "->", graph.get_neighbors(vertex))
