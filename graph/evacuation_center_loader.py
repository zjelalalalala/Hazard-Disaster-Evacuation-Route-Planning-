
import json
from pathlib import Path


class EvacuationCenterLoader:
    def __init__(self, geojson_path):
        self.geojson_path = Path(geojson_path)
        self.evacuation_centers = []

    def load_geojson(self):
        """Read the essential buildings GeoJSON file."""

        if not self.geojson_path.exists():
            raise FileNotFoundError(
                f"GeoJSON file not found: {self.geojson_path}"
            )

        with open(self.geojson_path, "r", encoding="utf-8") as file:
            data = json.load(file)

        if data.get("type") != "FeatureCollection":
            raise ValueError("Invalid GeoJSON FeatureCollection.")

        features = data.get("features", [])

        if not isinstance(features, list):
            raise ValueError("GeoJSON features must be a list.")

        return features

    @staticmethod
    def is_evacuation_center(properties):
        keywords = (
            "evacuation center",
            "evacuation centre",
            "evacuation site",
        )

        values = [
            properties.get("name", ""),
            properties.get("official_name", ""),
            properties.get("description", ""),
            properties.get("amenity", ""),
            properties.get("building", ""),
            properties.get("type", ""),
        ]

        # Also check nested OSM tags, if available.
        tags = properties.get("tags", {})

        if isinstance(tags, dict):
            values.extend(tags.values())

        searchable_text = " ".join(
            str(value).lower() for value in values if value
        )

        return any(
            keyword in searchable_text
            for keyword in keywords
        )

    @staticmethod
    def get_location(geometry):
        if not geometry:
            return None

        geometry_type = geometry.get("type")
        coordinates = geometry.get("coordinates")

        if not coordinates:
            return None

        points = []

        def collect_points(data):
            if (
                isinstance(data, (list, tuple))
                and len(data) >= 2
                and isinstance(data[0], (int, float))
                and isinstance(data[1], (int, float))
            ):
                points.append((float(data[0]), float(data[1])))

            elif isinstance(data, (list, tuple)):
                for item in data:
                    collect_points(item)

        collect_points(coordinates)

        if not points:
            return None

        if geometry_type == "Point":
            return points[0]

        longitude = sum(p[0] for p in points) / len(points)
        latitude = sum(p[1] for p in points) / len(points)

        return longitude, latitude

    def extract_evacuation_centers(self):
        """Extract evacuation centers from the GeoJSON."""

        features = self.load_geojson()
        self.evacuation_centers = []

        for feature in features:

            if not isinstance(feature, dict):
                continue

            properties = feature.get("properties") or {}
            geometry = feature.get("geometry")

            if not isinstance(properties, dict):
                continue

            if not self.is_evacuation_center(properties):
                continue

            coordinate = self.get_location(geometry)

            if coordinate is None:
                continue

            longitude, latitude = coordinate

            if not (
                -180 <= longitude <= 180
                and -90 <= latitude <= 90
            ):
                continue

            center = {
                "id": (
                    feature.get("id")
                    or properties.get("osm_id")
                ),
                "name": (
                    properties.get("name")
                    or properties.get("official_name")
                    or "Unnamed Evacuation Center"
                ),
                "longitude": longitude,
                "latitude": latitude,
                "properties": properties,
            }

            self.evacuation_centers.append(center)

        return self.evacuation_centers

    def connect_to_road_graph(self, graph, max_distance=100):
        if not self.evacuation_centers:
            self.extract_evacuation_centers()

        connected_centers = []

        for center in self.evacuation_centers:

            coordinate = (
                center["longitude"],
                center["latitude"],
            )

            nearest_node, distance = graph.find_nearest_vertex(
                coordinate
            )

            if nearest_node is None:
                center["road_node"] = None
                center["connection_status"] = "no_road_nodes"

            elif distance > max_distance:
                center["road_node"] = None
                center["connection_status"] = "too_far"

            else:
                center["road_node"] = nearest_node
                center["distance_to_road_m"] = round(distance, 2)
                center["connection_status"] = "needs_verification"

            connected_centers.append(center)

        return connected_centers

    def get_evacuation_centers(self):
        return self.evacuation_centers

