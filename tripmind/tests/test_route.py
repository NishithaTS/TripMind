"""Unit tests for Haversine calculations and Nearest-Neighbour Route Optimization."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agent.route_optimizer import RouteOptimizer
from data.attractions import get_attractions_for_destination
from utils.calculations import haversine_distance_km


class TestTripMindRoute(unittest.TestCase):
    def test_haversine_distance_accuracy(self) -> None:
        # Mysuru Palace (12.3052, 76.6552) to Bengaluru Lalbagh (12.9507, 77.5848) ~ 124 km
        dist = haversine_distance_km(12.3052, 76.6552, 12.9507, 77.5848)
        self.assertGreater(dist, 115.0)
        self.assertLess(dist, 135.0)
        self.assertEqual(haversine_distance_km(12.3, 76.6, 12.3, 76.6), 0.0)

    def test_nearest_neighbour_route_reduces_or_matches_baseline(self) -> None:
        optimizer = RouteOptimizer()
        # Intentionally scrambled order across Mysuru
        mys_all = get_attractions_for_destination("Mysuru")
        by_id = {a["id"]: a for a in mys_all}
        scrambled = [
            by_id["mys_brindavan"],
            by_id["mys_chamundi"],
            by_id["mys_ranganathittu"],
            by_id["mys_palace"],
            by_id["mys_karanji"],
        ]
        ordered, summary = optimizer.optimize_route(scrambled, "Mysuru")
        self.assertEqual(len(ordered), len(scrambled))
        self.assertLessEqual(summary["total_straight_line_km"], summary["baseline_unoptimized_km"])
        self.assertEqual([a["visit_order"] for a in ordered], [1, 2, 3, 4, 5])


if __name__ == "__main__":
    unittest.main()
