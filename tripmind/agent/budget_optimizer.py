"""Budget Optimization Module: Illustrative trip cost estimation and constraint-driven savings."""

import math
from typing import Any, Dict, List, Tuple

from config import TRAVEL_STYLES
from agent.decision_engine import DecisionEngine


class BudgetOptimizer:
    """Estimates itemized trip costs and optimizes selections when budget is exceeded."""

    def calculate_trip_budget(
        self,
        selected_attractions: List[Dict[str, Any]],
        trip_state: Dict[str, Any],
        route_straight_km: float = 0.0,
    ) -> Dict[str, Any]:
        """
        Calculate illustrative expense estimates in INR.
        All figures are deterministic planning estimates, not live booking quotes.
        """
        days = max(1, int(trip_state.get("days", 2)))
        travellers = max(1, int(trip_state.get("travellers", 2)))
        user_budget = float(trip_state.get("budget_inr", 10000.0))
        style = trip_state.get("travel_style", "Comfortable")
        style_cfg = TRAVEL_STYLES.get(style, TRAVEL_STYLES["Comfortable"])

        entry_fees = sum(float(a.get("entry_fee_inr", 0)) for a in selected_attractions) * travellers
        nights = max(0, days - 1) if days == 1 else days - 1
        # If single day trip, assume zero overnight hotel; 2+ days = (days - 1) nights
        rooms = math.ceil(travellers / 2.0)
        accommodation = float(style_cfg["accommodation_per_room_night"]) * nights * rooms
        food = float(style_cfg["food_per_person_day"]) * days * travellers

        base_transport = float(style_cfg["transport_per_day"]) * days
        distance_surcharge = round(route_straight_km * 14.0, 2) if route_straight_km > 0 else 0.0
        transportation = base_transport + distance_surcharge

        subtotal = entry_fees + accommodation + food + transportation
        other = round(subtotal * 0.05, 2)
        total_estimated = round(subtotal + other, 2)

        cost_per_traveller = round(total_estimated / travellers, 2)
        remaining_budget = round(user_budget - total_estimated, 2)
        utilization_pct = round((total_estimated / user_budget) * 100.0, 1) if user_budget > 0 else 0.0
        is_over_budget = total_estimated > user_budget
        overrun_amount = round(max(0.0, total_estimated - user_budget), 2)

        expensive_attractions = sorted(
            [a for a in selected_attractions if float(a.get("entry_fee_inr", 0)) >= 150],
            key=lambda x: float(x.get("entry_fee_inr", 0)),
            reverse=True,
        )

        return {
            "user_budget_inr": round(user_budget, 2),
            "travel_style": style,
            "nights_estimated": nights,
            "rooms_estimated": rooms if nights > 0 else 0,
            "breakdown": {
                "Entry Fees": round(entry_fees, 2),
                "Accommodation": round(accommodation, 2),
                "Food": round(food, 2),
                "Transportation": round(transportation, 2),
                "Miscellaneous (5%)": round(other, 2),
            },
            "total_estimated_cost": total_estimated,
            "cost_per_traveller": cost_per_traveller,
            "remaining_budget": remaining_budget,
            "utilization_pct": utilization_pct,
            "is_over_budget": is_over_budget,
            "overrun_amount": overrun_amount,
            "expensive_attractions": [
                {
                    "id": a["id"],
                    "name": a["name"],
                    "entry_fee_inr": a["entry_fee_inr"],
                    "group_cost_inr": a["entry_fee_inr"] * travellers,
                }
                for a in expensive_attractions
            ],
            "estimate_disclaimer": (
                "Illustrative planning estimates in INR based on typical local rates for your selected "
                "travel tier—not live ticket, hotel, or transport prices."
            ),
        }

    def optimize_budget(
        self,
        selected_attractions: List[Dict[str, Any]],
        all_destination_attractions: List[Dict[str, Any]],
        trip_state: Dict[str, Any],
        decision_engine: DecisionEngine,
        route_straight_km: float = 0.0,
    ) -> Tuple[List[Dict[str, Any]], Dict[str, Any], Dict[str, Any], List[str]]:
        """
        Actively optimize attraction choices and, if needed, travel tier to fit within budget.
        Returns (optimized_attractions, updated_trip_state, new_budget_report, actions_taken).
        """
        updated_state = dict(trip_state)
        current_selected = [dict(a) for a in selected_attractions]
        actions_taken: List[str] = []

        initial_budget = self.calculate_trip_budget(current_selected, updated_state, route_straight_km)
        user_budget = float(updated_state.get("budget_inr", 10000.0))

        # Step 1: Replace high-fee attractions with low-cost/free alternatives when over budget or explicitly optimizing
        selected_ids = {a["id"] for a in current_selected}
        alternatives = [
            a for a in all_destination_attractions
            if a["id"] not in selected_ids and float(a.get("entry_fee_inr", 0)) <= 50
        ]
        # Score affordable alternatives by user interest relevance
        scored_alts = [
            decision_engine.score_attraction(alt, updated_state, {})
            for alt in alternatives
        ]
        scored_alts.sort(
            key=lambda x: (x["score_breakdown"]["interest_match"], -float(x.get("entry_fee_inr", 0))),
            reverse=True,
        )

        expensive_sorted = sorted(
            [a for a in current_selected if float(a.get("entry_fee_inr", 0)) >= 100],
            key=lambda x: float(x.get("entry_fee_inr", 0)),
            reverse=True,
        )

        for exp in expensive_sorted:
            current_report = self.calculate_trip_budget(current_selected, updated_state, route_straight_km)
            if not current_report["is_over_budget"] and exp["entry_fee_inr"] < 200:
                break
            if not scored_alts:
                break
            replacement = scored_alts.pop(0)
            if float(replacement.get("entry_fee_inr", 0)) < float(exp.get("entry_fee_inr", 0)):
                idx = next(i for i, item in enumerate(current_selected) if item["id"] == exp["id"])
                replacement["selection_reasons"].insert(
                    0,
                    f"Selected as an affordable alternative to {exp['name']} (saves ₹{exp['entry_fee_inr'] - replacement['entry_fee_inr']:,.0f}/person in entry fees)",
                )
                current_selected[idx] = replacement
                actions_taken.append(
                    f"Replaced {exp['name']} (₹{exp['entry_fee_inr']}/person) with {replacement['name']} (₹{replacement['entry_fee_inr']}/person)."
                )

        # Step 2: Check if still over budget; step down travel tier (Premium -> Comfortable -> Budget)
        current_report = self.calculate_trip_budget(current_selected, updated_state, route_straight_km)
        tier_order = ["Premium", "Comfortable", "Budget"]
        while current_report["is_over_budget"]:
            curr_style = updated_state.get("travel_style", "Comfortable")
            if curr_style not in tier_order or curr_style == "Budget":
                break
            next_style = tier_order[tier_order.index(curr_style) + 1]
            updated_state["travel_style"] = next_style
            actions_taken.append(
                f"Adjusted travel tier from {curr_style} to {next_style} to reduce stay, dining, and local transport estimates."
            )
            current_report = self.calculate_trip_budget(current_selected, updated_state, route_straight_km)

        # Step 3: If still over budget even on Budget tier, recommend trimming stay/paid stops honestly
        if current_report["is_over_budget"]:
            actions_taken.append(
                f"Even on the Budget tier, estimated baseline costs (₹{current_report['total_estimated_cost']:,.0f}) "
                f"exceed ₹{user_budget:,.0f} by ₹{current_report['overrun_amount']:,.0f}. "
                "Consider reducing trip days, sharing accommodation, or increasing the budget."
            )
        elif not actions_taken:
            actions_taken.append(
                f"Your itinerary already fits within ₹{user_budget:,.0f} with ₹{current_report['remaining_budget']:,.0f} remaining."
            )

        savings = round(initial_budget["total_estimated_cost"] - current_report["total_estimated_cost"], 2)
        if savings > 0:
            actions_taken.append(f"Total estimated cost reduced by ₹{savings:,.0f}.")

        return current_selected, updated_state, current_report, actions_taken
