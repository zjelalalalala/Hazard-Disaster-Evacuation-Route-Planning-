import unittest
from graph.dijkstra import find_best_evacuation_routes
from graph.graph import EvacuationGraph


class TestDijkstraPriorityAndEligibility(unittest.TestCase):
    def _build_sample_graph(self, p1_road_status="passable", p1_op_status="open"):
        locations = [
            {"location_id": 1, "name": "Sitio Start", "type": "start"},
            {"location_id": 2, "name": "Junction A", "type": "intersection"},
            {
                "location_id": 10,
                "name": "Overflow Chapel (Priority 2 - Closer)",
                "type": "center",
                "priority_level": 2,
                "operational_status": "open",
                "supported_hazards": ["flooding", "typhoon"],
                "verification_status": "manually_added_verified",
                "is_evacuation_center": 1,
            },
            {
                "location_id": 11,
                "name": "Barangay Covered Court (Priority 1 - Farther)",
                "type": "center",
                "priority_level": 1,
                "operational_status": p1_op_status,
                "supported_hazards": ["flooding", "typhoon", "earthquake"],
                "verification_status": "manually_added_verified",
                "is_evacuation_center": 1,
            },
        ]
        roads = [
            {"road_id": 101, "location_a": 1, "location_b": 2, "distance_m": 100, "status": "passable"},
            # Closer Priority 2 center (total 180 m)
            {"road_id": 102, "location_a": 2, "location_b": 10, "distance_m": 80, "status": "passable"},
            # Farther Priority 1 center (total 450 m)
            {"road_id": 103, "location_a": 2, "location_b": 11, "distance_m": 350, "status": p1_road_status},
        ]
        return EvacuationGraph.from_records(locations, roads)

    def test_prefers_priority_1_over_closer_priority_2(self):
        graph = self._build_sample_graph(p1_road_status="passable", p1_op_status="open")
        res = find_best_evacuation_routes(graph, start_id=1, scenario="flooding")

        self.assertEqual(res["status"], "ok")
        self.assertFalse(res["fallback_used"])
        self.assertEqual(res["recommended_center"]["location_id"], 11)
        self.assertEqual(res["recommended_center"]["total_distance_m"], 450.0)
        # Priority 2 remains visible in alternatives as overflow
        self.assertEqual(len(res["alternatives"]), 1)
        self.assertEqual(res["alternatives"][0]["location_id"], 10)

    def test_falls_back_to_priority_2_when_priority_1_road_blocked(self):
        graph = self._build_sample_graph(p1_road_status="blocked", p1_op_status="open")
        res = find_best_evacuation_routes(graph, start_id=1, scenario="flooding")

        self.assertEqual(res["status"], "ok")
        self.assertTrue(res["fallback_used"])
        self.assertEqual(res["recommended_center"]["location_id"], 10)
        self.assertTrue(res["recommended_center"]["fallback_overflow"])
        self.assertEqual(res["recommended_center"]["total_distance_m"], 180.0)

    def test_falls_back_to_priority_2_when_priority_1_is_full_or_closed(self):
        for status in ("full", "closed"):
            graph = self._build_sample_graph(p1_road_status="passable", p1_op_status=status)
            res = find_best_evacuation_routes(graph, start_id=1, scenario="flooding")
            self.assertEqual(res["status"], "ok")
            self.assertTrue(res["fallback_used"])
            self.assertEqual(res["recommended_center"]["location_id"], 10)

    def test_excludes_unsupported_hazard_and_unknown_roads(self):
        graph = self._build_sample_graph(p1_road_status="unknown", p1_op_status="open")
        # Under earthquake, center #10 only supports flooding & typhoon, and road to #11 is unknown
        res = find_best_evacuation_routes(graph, start_id=1, scenario="earthquake")
        self.assertEqual(res["status"], "no_route")
        self.assertIsNone(res["recommended_center"])

    def test_tie_breaking_prefers_lower_location_id(self):
        locations = [
            {"location_id": 1, "name": "Start", "type": "start"},
            {"location_id": 20, "name": "Center Twenty", "type": "center", "priority_level": 1, "operational_status": "open"},
            {"location_id": 15, "name": "Center Fifteen", "type": "center", "priority_level": 1, "operational_status": "open"},
        ]
        roads = [
            {"road_id": 1, "location_a": 1, "location_b": 20, "distance_m": 250, "status": "passable"},
            {"road_id": 2, "location_a": 1, "location_b": 15, "distance_m": 250, "status": "passable"},
        ]
        g = EvacuationGraph.from_records(locations, roads)
        res = find_best_evacuation_routes(g, start_id=1, scenario="flooding")
        self.assertEqual(res["recommended_center"]["location_id"], 15)
        self.assertTrue(res["recommended_center"]["tie_break_applied"])


if __name__ == "__main__":
    unittest.main()
