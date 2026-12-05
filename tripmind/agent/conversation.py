"""Context-aware Conversation Module for TripMind's AI Travel Assistant."""

from typing import Any, Dict, List, Optional, Tuple

from agent.tripmind_agent import TripMindAgent
from data.attractions import get_attractions_for_destination
from data.destinations import DESTINATIONS


class ConversationHandler:
    """
    Processes natural-language queries and preference changes against the active trip context,
    invoking the real TripMindAgent when state changes require replanning.
    """

    def __init__(self, agent: Optional[TripMindAgent] = None) -> None:
        self.agent = agent or TripMindAgent()

    def handle_message(
        self,
        user_message: str,
        active_trip: Optional[Dict[str, Any]],
    ) -> Tuple[str, Optional[Dict[str, Any]], Dict[str, Any]]:
        """
        Interpret user message, update trip state if applicable, replan, and explain changes.
        Returns (assistant_reply, updated_trip_plan_or_none, action_metadata).
        """
        current_state = active_trip["trip_state"] if active_trip else None
        perceived = self.agent.perception.perceive_conversation_intent(user_message, current_state)
        intent = perceived["intent"]

        if intent == "empty":
            return (
                "Please enter a question or tell me how you'd like to adjust your trip (for example, 'Reduce budget to ₹5,000' or 'Make the trip relaxed').",
                active_trip,
                {"intent": intent, "trip_updated": False},
            )

        if intent == "unsupported_live_action":
            return (
                "I cannot check live ticket availability, real-time weather feeds, or book hotels and flights directly—TripMind operates on a curated attraction knowledge base and illustrative INR planning estimates. However, I can adjust your itinerary for rainy weather, lower your estimated budget, or reoptimize your route anytime.",
                active_trip,
                {"intent": intent, "trip_updated": False},
            )

        if intent == "help":
            return (
                "I'm your TripMind travel decision assistant. You can ask me to change your budget (e.g., 'My budget is now ₹5,000'), add or remove interests ('I want more nature attractions', 'Remove shopping'), adjust duration or pace ('Add one more day', 'Make the trip relaxed'), or explain why specific places were selected.",
                active_trip,
                {"intent": intent, "trip_updated": False},
            )

        if intent == "suggest_destinations":
            themes = perceived.get("themes", ["Nature"])
            matches: List[str] = []
            for dest_name, profile in DESTINATIONS.items():
                overlap = [t for t in themes if t in profile["suitable_interests"]]
                if overlap:
                    matches.append(
                        f"**{dest_name}** ({profile['state']}) — {profile['tagline']} (Matches: {', '.join(overlap)})"
                    )
            if not matches:
                matches = [f"**{d['name']}** — {d['tagline']}" for d in DESTINATIONS.values()]
            reply = (
                f"Based on your interest in {', '.join(themes)}, here are strong destinations in TripMind's knowledge base:\n\n"
                + "\n".join(f"- {m}" for m in matches)
                + "\n\nWould you like me to plan a trip to any of these?"
            )
            return reply, active_trip, {"intent": intent, "trip_updated": False}

        if intent == "new_trip":
            trip_params = perceived["trip_params"]
            new_plan = self.agent.plan_trip(trip_params)
            ts = new_plan["trip_state"]
            b = new_plan["budget"]
            reply = (
                f"I've planned a {ts['days']}-day trip to **{ts['destination']}** for {ts['travellers']} traveller(s) "
                f"with a target budget of ₹{ts['budget_inr']:,.0f} ({ts['travel_style']} tier, {ts['pace']} pace).\n\n"
                f"I selected {new_plan['total_attractions']} attractions across {new_plan['route']['total_straight_line_km']} km "
                f"straight-line route distance. Estimated total cost is ₹{b['total_estimated_cost']:,.0f}."
            )
            if b["is_over_budget"]:
                reply += (
                    f" Note: this exceeds your budget by ₹{b['overrun_amount']:,.0f}. "
                    "Say 'optimize my budget' if you'd like me to switch to lower-cost options."
                )
            return reply, new_plan, {"intent": intent, "trip_updated": True}

        # Remaining intents require an active trip context (or try natural-language trip extraction)
        if not active_trip:
            maybe_new = self.agent.perception.perceive_natural_language_trip(user_message)
            if maybe_new:
                new_plan = self.agent.plan_trip(maybe_new)
                ts = new_plan["trip_state"]
                return (
                    f"I've generated a {ts['days']}-day **{ts['destination']}** itinerary for ₹{ts['budget_inr']:,.0f} "
                    f"featuring {new_plan['total_attractions']} stops. Open My Itinerary to inspect the schedule, budget, and map.",
                    new_plan,
                    {"intent": "new_trip", "trip_updated": True},
                )
            return (
                "You don't have an active trip loaded yet. Tell me a destination to plan—for example, "
                "'Plan a 2-day Mysuru trip for 2 people with ₹8,000'—or use the Smart Trip Planner.",
                None,
                {"intent": "no_active_trip", "trip_updated": False},
            )

        # Active trip exists: handle analytical queries or state mutations
        if intent == "explain_recommendations":
            exp = active_trip["explainability"]
            top_reasons = [
                f"- **{r['name']}** (Utility {r['utility_score']:.2f}): {'; '.join(r['reasons'][:2])}"
                for r in exp["attraction_rationales"][:5]
            ]
            reply = (
                f"**Why TripMind Recommended This Itinerary:**\n\n"
                + "\n".join(top_reasons)
                + f"\n\n**Budget impact:** {exp['budget_influence']}\n"
                + f"**Route order:** {exp['route_logic']}"
            )
            return reply, active_trip, {"intent": intent, "trip_updated": False}

        if intent == "cheapest_strategy":
            sim_state = dict(active_trip["trip_state"])
            sim_state["travel_style"] = "Budget"
            cheap_plan = self.agent.plan_trip(sim_state, auto_optimize_budget=True)
            cb = cheap_plan["budget"]
            free_spots = [a["name"] for a in cheap_plan["selected_attractions"] if a["entry_fee_inr"] == 0]
            reply = (
                f"The most economical way to do this {sim_state['days']}-day **{sim_state['destination']}** trip "
                f"is switching to the **Budget** travel tier and prioritizing zero-entry-fee stops "
                f"({', '.join(free_spots[:4]) if free_spots else 'low-fee landmarks'}).\n\n"
                f"That brings the illustrative total estimate down to **₹{cb['total_estimated_cost']:,.0f}** "
                f"(₹{cb['cost_per_traveller']:,.0f}/traveller). I've updated your plan with these cost-saving choices—check the Budget Planner for the full breakdown."
            )
            return reply, cheap_plan, {"intent": intent, "trip_updated": True}

        if intent == "rain_contingency":
            rain_state = dict(active_trip["trip_state"])
            rain_state["prefer_indoor"] = True
            updated = self.agent.plan_trip(rain_state)
            indoor_names = [
                a["name"]
                for a in updated["selected_attractions"]
                if "indoor" in a.get("tags", []) or "rain_safe" in a.get("tags", []) or "indoor_partial" in a.get("tags", [])
            ]
            reply = (
                f"If it rains in **{rain_state['destination']}**, I've reprioritized covered, indoor, and rain-friendly "
                f"attractions in your itinerary: **{', '.join(indoor_names) if indoor_names else 'covered heritage stops'}**.\n\n"
                "Tip: Keep an umbrella and buffer 15–20 minutes for local transit during showers."
            )
            return reply, updated, {"intent": intent, "trip_updated": True}

        if intent == "replace_expensive":
            updated = self.agent.optimize_existing_budget(active_trip)
            actions = updated.get("optimization_actions", [])
            reply = (
                "I've reviewed attraction entry fees and optimized your itinerary for affordability:\n\n"
                + "\n".join(f"- {a}" for a in actions)
                + f"\n\nUpdated estimated total: **₹{updated['budget']['total_estimated_cost']:,.0f}**."
            )
            return reply, updated, {"intent": intent, "trip_updated": True}

        if intent == "modify_trip":
            changes = perceived["changes"]
            prev_state = dict(active_trip["trip_state"])
            prev_cost = active_trip["budget"]["total_estimated_cost"]
            prev_names = [a["name"] for a in active_trip["selected_attractions"]]

            new_state = dict(prev_state)
            change_notes: List[str] = []
            boost_interests: List[str] = []

            if "destination" in changes:
                new_state["destination"] = changes["destination"]
                change_notes.append(f"Changed destination from {prev_state['destination']} to {changes['destination']}")

            if "budget_inr" in changes:
                new_state["budget_inr"] = changes["budget_inr"]
                change_notes.append(f"Updated target budget from ₹{prev_state['budget_inr']:,.0f} to ₹{changes['budget_inr']:,.0f}")

            if "days" in changes:
                new_state["days"] = changes["days"]
                change_notes.append(f"Adjusted duration from {prev_state['days']} to {changes['days']} day(s)")

            if "travellers" in changes:
                new_state["travellers"] = changes["travellers"]
                change_notes.append(f"Updated group size to {changes['travellers']} traveller(s)")

            if "pace" in changes:
                new_state["pace"] = changes["pace"]
                change_notes.append(f"Changed schedule pace from {prev_state['pace']} to {changes['pace']}")

            if "travel_style" in changes:
                new_state["travel_style"] = changes["travel_style"]
                change_notes.append(f"Switched travel tier from {prev_state['travel_style']} to {changes['travel_style']}")

            interests = list(new_state.get("interests", []))
            for rem in changes.get("remove_interests", []):
                if rem in interests:
                    interests.remove(rem)
                    change_notes.append(f"Removed '{rem}' from your interests")
            for add in changes.get("add_interests", []):
                boost_interests.append(add)
                if add not in interests:
                    interests.append(add)
                    change_notes.append(f"Added '{add}' to your interests")
                else:
                    change_notes.append(f"Boosted priority for '{add}' attractions")

            if not interests:
                interests = ["Nature", "Culture"]
                change_notes.append("Kept Nature & Culture as baseline interests after removals")
            new_state["interests"] = interests

            # Exclude attractions whose primary category was explicitly removed
            removed_cats = set(changes.get("remove_interests", []))
            all_dest_attr = get_attractions_for_destination(new_state["destination"])
            excluded_ids = [a["id"] for a in all_dest_attr if a["category"] in removed_cats]

            should_auto_opt = bool(changes.get("optimize_budget")) or (
                "budget_inr" in changes and changes["budget_inr"] < prev_cost
            )

            updated_plan = self.agent.plan_trip(
                new_state,
                boost_interests=boost_interests,
                excluded_ids=excluded_ids,
                auto_optimize_budget=should_auto_opt,
            )

            new_names = [a["name"] for a in updated_plan["selected_attractions"]]
            added_stops = [n for n in new_names if n not in prev_names]
            removed_stops = [n for n in prev_names if n not in new_names]
            new_cost = updated_plan["budget"]["total_estimated_cost"]

            summary_lines = [f"- {note}" for note in change_notes]
            if added_stops:
                summary_lines.append(f"- Added to itinerary: {', '.join(added_stops)}")
            if removed_stops:
                summary_lines.append(f"- Removed from itinerary: {', '.join(removed_stops)}")
            for opt_note in updated_plan.get("optimization_actions", []):
                summary_lines.append(f"- Budget optimization: {opt_note}")

            summary_lines.append(
                f"- Estimated trip cost updated from ₹{prev_cost:,.0f} to ₹{new_cost:,.0f} "
                f"(target: ₹{updated_plan['trip_state']['budget_inr']:,.0f})."
            )

            reply = "I've updated your trip and replanned the itinerary:\n\n" + "\n".join(summary_lines)
            return reply, updated_plan, {"intent": intent, "trip_updated": True, "changes": change_notes}

        # Ambiguous request -> ask concise clarification
        return (
            f"I want to make sure I update your {current_state['destination']} trip accurately. "
            "Could you clarify what you'd like to change—such as your budget (e.g., 'Reduce budget to ₹6,000'), "
            "interests ('Add wildlife'), duration ('Add one more day'), or pace ('Make it relaxed')?",
            active_trip,
            {"intent": "ambiguous", "trip_updated": False},
        )
