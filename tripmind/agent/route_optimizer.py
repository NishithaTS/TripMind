"""Route Optimization Module: Nearest-neighbour ordering using Haversine straight-line distance."""

from typing import Any, Dict, List, Tuple

from data.destinations import DESTINATIONS
from utils.calculations import estimate_approx_transit_minutes, haversine_distance_km


class RouteOptimizer:
    """
    Orders selected attractions using a Nearest-Neighbour heuristic based on
    spherical Haversine straight-line distance between coordinates.
    """

    def optimize_route(
        self,
        attractions: List[Dict[str, Any]],
        destination: str,
    ) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        """
        Return (ordered_attractions, route_summary).
        Starts from the attraction closest to the destination centre (or first morning stop)
        and iteratively visits the nearest unvisited attraction.
        """
        if not attractions:
            return [], {
                "total_straight_line_km": 0.0,
                "baseline_unoptimized_km": 0.0,
                "distance_saved_km": 0.0,
                "legs": [],
                "method": "Nearest-Neighbour Heuristic (Haversine Straight-Line Distance)",
                "distance_disclaimer": (
                    "Distances shown are straight-line Haversine calculations between coordinates, "
                    "not actual road driving distances."
                ),
            }

        dest_info = DESTINATIONS.get(destination, {})
        anchor_lat = float(dest_info.get("center_lat", attractions[0]["lat"]))
        anchor_lon = float(dest_info.get("center_lon", attractions[0]["lon"]))

        baseline_km = self._calculate_sequence_distance(attractions)

        remaining = [dict(a) for a in attractions]
        # Start near destination center, preferring Morning-friendly stop when close
        remaining.sort(
            key=lambda a: (
                haversine_distance_km(anchor_lat, anchor_lon, float(a["lat"]), float(a["lon"]))
                - (1.5 if a.get("best_time_slot") == "Morning" else 0.0)
            )
        )
        ordered: List[Dict[str, Any]] = [remaining.pop(0)]

        while remaining:
            last = ordered[-1]
            remaining.sort(
                key=lambda a: haversine_distance_km(
                    float(last["lat"]),
                    float(last["lon"]),
                    float(a["lat"]),
                    float(a["lon"]),
                )
            )
            ordered.append(remaining.pop(0))

        # Annotate visit order and leg distances
        legs: List[Dict[str, Any]] = []
        total_km = 0.0
        for idx, item in enumerate(ordered):
            item["visit_order"] = idx + 1
            if idx == 0:
                item["from_prev_straight_km"] = 0.0
                item["approx_transit_min"] = 0
            else:
                prev = ordered[idx - 1]
                dist_km = haversine_distance_km(
                    float(prev["lat"]),
                    float(prev["lon"]),
                    float(item["lat"]),
                    float(item["lon"]),
                )
                transit_min = estimate_approx_transit_minutes(dist_km)
                item["from_prev_straight_km"] = dist_km
                item["approx_transit_min"] = transit_min
                total_km += dist_km
                legs.append(
                    {
                        "from_id": prev["id"],
                        "from_name": prev["name"],
                        "to_id": item["id"],
                        "to_name": item["name"],
                        "straight_line_km": dist_km,
                        "approx_transit_min": transit_min,
                    }
                )

        total_km = round(total_km, 2)
        saved_km = round(max(0.0, baseline_km - total_km), 2)

        return ordered, {
            "total_straight_line_km": total_km,
            "baseline_unoptimized_km": round(baseline_km, 2),
            "distance_saved_km": saved_km,
            "legs": legs,
            "method": "Nearest-Neighbour Heuristic (Haversine Straight-Line Distance)",
            "distance_disclaimer": (
                "Distances shown are straight-line Haversine calculations between attraction coordinates, "
                "distinct from real road travel distance."
            ),
        }

    @staticmethod
    def _calculate_sequence_distance(attractions: List[Dict[str, Any]]) -> float:
        if len(attractions) < 2:
            return 0.0
        total = 0.0
        for i in range(1, len(attractions)):
            total += haversine_distance_km(
                float(attractions[i - 1]["lat"]),
                float(attractions[i - 1]["lon"]),
                float(attractions[i]["lat"]),
                float(attractions[i]["lon"]),
            )
        return round(total, 2)
