"""Master TripMind Agent orchestrating perception, decision-making, optimization, and explainability."""

from typing import Any, Dict, List, Optional

from agent.budget_optimizer import BudgetOptimizer
from agent.decision_engine import DecisionEngine
from agent.itinerary import ItineraryGenerator
from agent.perception import PerceptionModule
from agent.route_optimizer import RouteOptimizer
from data.attractions import get_attraction_by_id, get_attractions_for_destination
from data.destinations import DESTINATIONS


class TripMindAgent:
    """
    Goal-directed, utility-based travel planning agent implementing the
    Perception -> State -> Knowledge Base -> Decision Engine -> Optimization -> Action -> Feedback loop.
    """

    def __init__(self, weights: Optional[Dict[str, float]] = None) -> None:
        self.perception = PerceptionModule()
        self.decision_engine = DecisionEngine(weights=weights)
        self.budget_optimizer = BudgetOptimizer()
        self.route_optimizer = RouteOptimizer()
        self.itinerary_generator = ItineraryGenerator()

    def plan_trip(
        self,
        raw_params: Dict[str, Any],
        boost_interests: Optional[List[str]] = None,
        excluded_ids: Optional[List[str]] = None,
        forced_ids: Optional[List[str]] = None,
        auto_optimize_budget: bool = False,
    ) -> Dict[str, Any]:
        """Run the full TripMind planning pipeline and return a complete structured trip plan."""
        trip_state, warnings = self.perception.perceive_trip_request(raw_params)
        destination = trip_state["destination"]
        dest_profile = DESTINATIONS[destination]
        all_candidates = get_attractions_for_destination(destination)

        selected, skipped = self.decision_engine.select_attractions(
            candidates=all_candidates,
            trip_state=trip_state,
            boost_interests=boost_interests,
            excluded_ids=excluded_ids,
            forced_ids=forced_ids,
        )

        ordered_attractions, route_summary = self.route_optimizer.optimize_route(selected, destination)
        budget_report = self.budget_optimizer.calculate_trip_budget(
            ordered_attractions,
            trip_state,
            route_summary["total_straight_line_km"],
        )

        optimization_actions: List[str] = []
        if auto_optimize_budget:
            optimized_list, updated_state, new_budget, opt_actions = self.budget_optimizer.optimize_budget(
                ordered_attractions,
                all_candidates,
                trip_state,
                self.decision_engine,
                route_summary["total_straight_line_km"],
            )
            trip_state = updated_state
            ordered_attractions, route_summary = self.route_optimizer.optimize_route(
                optimized_list, destination
            )
            budget_report = self.budget_optimizer.calculate_trip_budget(
                ordered_attractions,
                trip_state,
                route_summary["total_straight_line_km"],
            )
            optimization_actions = opt_actions

        itinerary = self.itinerary_generator.generate_itinerary(ordered_attractions, trip_state)
        # Flatten ordered activities with day_number and visit_order from itinerary
        flat_ordered: List[Dict[str, Any]] = []
        for day_obj in itinerary:
            flat_ordered.extend(day_obj["activities"])

        explainability = self._build_explainability(
            trip_state=trip_state,
            selected=flat_ordered,
            skipped=skipped,
            budget_report=budget_report,
            route_summary=route_summary,
            optimization_actions=optimization_actions,
        )

        available_to_add = [
            a for a in all_candidates if a["id"] not in {s["id"] for s in flat_ordered}
        ]

        return {
            "trip_state": trip_state,
            "destination_profile": dest_profile,
            "warnings": warnings,
            "selected_attractions": flat_ordered,
            "available_to_add": available_to_add,
            "itinerary": itinerary,
            "total_attractions": len(flat_ordered),
            "budget": budget_report,
            "route": route_summary,
            "explainability": explainability,
            "optimization_actions": optimization_actions,
        }

    def rebuild_from_selected(
        self,
        trip_plan: Dict[str, Any],
        selected_attractions: List[Dict[str, Any]],
        reoptimize_route: bool = True,
    ) -> Dict[str, Any]:
        """Rebuild route, budget, itinerary, and explainability after manual add/remove/budget tweaks."""
        trip_state, warnings = self.perception.perceive_trip_request(trip_plan["trip_state"])
        destination = trip_state["destination"]
        all_candidates = get_attractions_for_destination(destination)

        if reoptimize_route:
            ordered, route_summary = self.route_optimizer.optimize_route(selected_attractions, destination)
        else:
            ordered = [dict(a) for a in selected_attractions]
            _, route_summary = self.route_optimizer.optimize_route(ordered, destination)
            # Keep user order if explicitly not reoptimizing, but preserve summary metrics cleanly
            ordered = [dict(a) for a in selected_attractions]

        budget_report = self.budget_optimizer.calculate_trip_budget(
            ordered,
            trip_state,
            route_summary["total_straight_line_km"],
        )
        itinerary = self.itinerary_generator.generate_itinerary(ordered, trip_state)
        flat_ordered = [act for day_obj in itinerary for act in day_obj["activities"]]
        selected_ids = {a["id"] for a in flat_ordered}
        skipped = [
            self.decision_engine.score_attraction(c, trip_state, {})
            for c in all_candidates
            if c["id"] not in selected_ids
        ]
        for s in skipped:
            s["skip_reason"] = "Not currently included in active itinerary."

        explainability = self._build_explainability(
            trip_state=trip_state,
            selected=flat_ordered,
            skipped=skipped,
            budget_report=budget_report,
            route_summary=route_summary,
            optimization_actions=[],
        )

        return {
            "trip_state": trip_state,
            "destination_profile": DESTINATIONS[destination],
            "warnings": warnings,
            "selected_attractions": flat_ordered,
            "available_to_add": [a for a in all_candidates if a["id"] not in selected_ids],
            "itinerary": itinerary,
            "total_attractions": len(flat_ordered),
            "budget": budget_report,
            "route": route_summary,
            "explainability": explainability,
            "optimization_actions": [],
        }

    def remove_attraction(self, trip_plan: Dict[str, Any], attraction_id: str) -> Dict[str, Any]:
        """Remove an attraction from the active trip and recompute budget, route, and schedule."""
        remaining = [a for a in trip_plan.get("selected_attractions", []) if a["id"] != attraction_id]
        return self.rebuild_from_selected(trip_plan, remaining, reoptimize_route=True)

    def add_attraction(self, trip_plan: Dict[str, Any], attraction_id: str) -> Dict[str, Any]:
        """Add an attraction from the destination catalog (without duplicates) and recompute."""
        current = [dict(a) for a in trip_plan.get("selected_attractions", [])]
        if any(a["id"] == attraction_id for a in current):
            return trip_plan
        cand = get_attraction_by_id(attraction_id)
        if not cand or cand["destination"] != trip_plan["trip_state"]["destination"]:
            return trip_plan
        scored = self.decision_engine.score_attraction(cand, trip_plan["trip_state"], {})
        scored["selection_reasons"].insert(0, "Added directly by you to the itinerary")
        current.append(scored)
        return self.rebuild_from_selected(trip_plan, current, reoptimize_route=True)

    def optimize_existing_budget(self, trip_plan: Dict[str, Any]) -> Dict[str, Any]:
        """Run active budget optimization on an existing trip plan."""
        state = dict(trip_plan["trip_state"])
        destination = state["destination"]
        all_candidates = get_attractions_for_destination(destination)
        route_km = float(trip_plan.get("route", {}).get("total_straight_line_km", 0.0))

        opt_selected, updated_state, _, opt_actions = self.budget_optimizer.optimize_budget(
            trip_plan.get("selected_attractions", []),
            all_candidates,
            state,
            self.decision_engine,
            route_km,
        )
        ordered, route_summary = self.route_optimizer.optimize_route(opt_selected, destination)
        budget_report = self.budget_optimizer.calculate_trip_budget(
            ordered,
            updated_state,
            route_summary["total_straight_line_km"],
        )
        itinerary = self.itinerary_generator.generate_itinerary(ordered, updated_state)
        flat_ordered = [act for day_obj in itinerary for act in day_obj["activities"]]
        selected_ids = {a["id"] for a in flat_ordered}
        skipped = [
            self.decision_engine.score_attraction(c, updated_state, {})
            for c in all_candidates
            if c["id"] not in selected_ids
        ]
        for s in skipped:
            s["skip_reason"] = "Not selected after budget optimization."

        explainability = self._build_explainability(
            trip_state=updated_state,
            selected=flat_ordered,
            skipped=skipped,
            budget_report=budget_report,
            route_summary=route_summary,
            optimization_actions=opt_actions,
        )
        return {
            "trip_state": updated_state,
            "destination_profile": DESTINATIONS[destination],
            "warnings": trip_plan.get("warnings", []),
            "selected_attractions": flat_ordered,
            "available_to_add": [a for a in all_candidates if a["id"] not in selected_ids],
            "itinerary": itinerary,
            "total_attractions": len(flat_ordered),
            "budget": budget_report,
            "route": route_summary,
            "explainability": explainability,
            "optimization_actions": opt_actions,
        }

    def _build_explainability(
        self,
        trip_state: Dict[str, Any],
        selected: List[Dict[str, Any]],
        skipped: List[Dict[str, Any]],
        budget_report: Dict[str, Any],
        route_summary: Dict[str, Any],
        optimization_actions: List[str],
    ) -> Dict[str, Any]:
        """Build structured 'Why TripMind Recommended This' explanation payload."""
        attraction_rationales = [
            {
                "id": a["id"],
                "name": a["name"],
                "category": a["category"],
                "visit_order": a.get("visit_order", 0),
                "utility_score": a.get("utility_score", 0.0),
                "score_breakdown": a.get("score_breakdown", {}),
                "reasons": a.get("selection_reasons", []),
            }
            for a in selected
        ]

        if budget_report["is_over_budget"]:
            budget_influence = (
                f"Estimated cost (₹{budget_report['total_estimated_cost']:,.0f}) currently exceeds your "
                f"₹{budget_report['user_budget_inr']:,.0f} target by ₹{budget_report['overrun_amount']:,.0f}. "
                "The agent prioritized low-fee sights and flagged higher-cost options for optional replacement."
            )
        else:
            budget_influence = (
                f"With a budget of ₹{budget_report['user_budget_inr']:,.0f} ({trip_state['travel_style']} tier), "
                f"the estimated total of ₹{budget_report['total_estimated_cost']:,.0f} leaves "
                f"₹{budget_report['remaining_budget']:,.0f} ({100 - budget_report['utilization_pct']:.1f}% headroom)."
            )

        route_logic = (
            f"Starting near {trip_state['destination']} centre, the Nearest-Neighbour Haversine heuristic "
            f"ordered {len(selected)} stops across {route_summary['total_straight_line_km']} km total straight-line "
            f"distance (saving ~{route_summary['distance_saved_km']} km compared to unoptimized selection order)."
        )

        trade_offs: List[str] = list(optimization_actions)
        for s in skipped[:3]:
            trade_offs.append(f"{s['name']} ({s['category']}): {s.get('skip_reason', 'Omitted due to schedule limits.')}")

        return {
            "summary": (
                f"Selected {len(selected)} diverse stops across {trip_state['days']} day(s) in "
                f"{trip_state['destination']} tailored to {', '.join(trip_state['interests'])} "
                f"at a {trip_state['pace'].lower()} pace."
            ),
            "weights_used": self.decision_engine.weights,
            "attraction_rationales": attraction_rationales,
            "budget_influence": budget_influence,
            "route_logic": route_logic,
            "trade_offs": trade_offs,
        }
