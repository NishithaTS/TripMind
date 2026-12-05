"""Decision Engine: Multi-attribute utility-based attraction evaluation and selection."""

from typing import Any, Dict, List, Optional, Tuple

from config import DEFAULT_SCORING_WEIGHTS, SCHEDULE_PACES, TRAVEL_STYLES


class DecisionEngine:
    """
    Utility-based deterministic decision engine.
    Evaluates each candidate attraction along five normalized dimensions:
      1. Interest match utility
      2. Budget suitability utility
      3. Duration & pace fit utility
      4. Category variety utility (diminishing marginal utility for repeated types)
      5. Travel style, rain-safety, and accessibility alignment
    """

    def __init__(self, weights: Optional[Dict[str, float]] = None) -> None:
        raw = dict(DEFAULT_SCORING_WEIGHTS)
        if weights:
            raw.update(weights)
        total = sum(raw.values()) or 1.0
        self.weights: Dict[str, float] = {k: v / total for k, v in raw.items()}

    def score_attraction(
        self,
        attraction: Dict[str, Any],
        trip_state: Dict[str, Any],
        category_counts: Dict[str, int],
        boost_interests: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """Compute normalized utility score (0.0 - 1.0) and human-readable reasons."""
        user_interests = [i.lower() for i in trip_state.get("interests", [])]
        boosts = [i.lower() for i in (boost_interests or [])]
        style = trip_state.get("travel_style", "Comfortable")
        pace = trip_state.get("pace", "Balanced")
        accessibility = bool(trip_state.get("accessibility_required", False))
        prefer_indoor = bool(trip_state.get("prefer_indoor", False))

        style_cfg = TRAVEL_STYLES.get(style, TRAVEL_STYLES["Comfortable"])
        fee_cap = float(style_cfg["target_entry_fee_cap"])
        # Also adjust fee expectation when total per-person budget is tight
        days = max(1, int(trip_state.get("days", 2)))
        travellers = max(1, int(trip_state.get("travellers", 2)))
        per_person_day_budget = float(trip_state.get("budget_inr", 10000)) / (days * travellers)
        if per_person_day_budget < 2000:
            fee_cap = min(fee_cap, 100.0)

        # 1. Interest match utility (0.0 to 1.0)
        suitable = [s.lower() for s in attraction.get("suitable_interests", [])]
        primary_cat = str(attraction.get("category", "")).lower()
        exact_matches = [s for s in suitable if s in user_interests]
        boost_matches = [s for s in suitable if s in boosts]

        if primary_cat in user_interests:
            interest_score = 0.72 + min(0.28, 0.14 * len(exact_matches))
        elif exact_matches:
            interest_score = min(0.85, 0.50 + 0.15 * len(exact_matches))
        else:
            interest_score = 0.18

        if boost_matches:
            interest_score = min(1.0, interest_score + 0.15)

        # 2. Budget suitability utility (0.0 to 1.0)
        fee = float(attraction.get("entry_fee_inr", 0))
        if fee == 0:
            budget_score = 1.0
        elif fee <= fee_cap * 0.4:
            budget_score = 0.90
        elif fee <= fee_cap:
            budget_score = 0.75
        elif fee <= fee_cap * 1.8:
            budget_score = 0.45
        else:
            budget_score = 0.18

        # 3. Duration & pace fit utility (0.0 to 1.0)
        dur = float(attraction.get("duration_hours", 2.0))
        if pace == "Relaxed":
            if 1.0 <= dur <= 2.0:
                duration_score = 0.95
            elif dur <= 2.5:
                duration_score = 0.75
            else:
                duration_score = 0.40
        elif pace == "Adventure-focused":
            if dur >= 2.0:
                duration_score = 0.92
            else:
                duration_score = 0.65
        else:  # Balanced
            duration_score = 0.92 if 1.5 <= dur <= 2.5 else 0.72

        # 4. Category variety utility (diminishing returns if category already chosen)
        cat_key = str(attraction.get("category", "General"))
        prior_count = category_counts.get(cat_key, 0)
        if prior_count == 0:
            variety_score = 1.0
        elif prior_count == 1:
            variety_score = 0.55
        elif prior_count == 2:
            variety_score = 0.25
        else:
            variety_score = 0.08

        # 5. Style, accessibility & rain-safety alignment
        tags = set(attraction.get("tags", []))
        style_score = 0.70
        if style == "Budget" and ("budget_friendly" in tags or fee <= 50):
            style_score += 0.20
        if "iconic" in tags:
            style_score += 0.10
        if accessibility:
            style_score = style_score + 0.18 if "accessible" in tags else style_score - 0.35
        if prefer_indoor:
            if "indoor" in tags or "rain_safe" in tags:
                style_score += 0.28
            elif "rain_safe_partial" in tags or "indoor_partial" in tags:
                style_score += 0.10
            else:
                style_score -= 0.30
        style_score = max(0.0, min(1.0, style_score))

        breakdown = {
            "interest_match": round(interest_score, 3),
            "budget_suitability": round(budget_score, 3),
            "duration_fit": round(duration_score, 3),
            "variety": round(variety_score, 3),
            "style_alignment": round(style_score, 3),
        }

        total_score = sum(breakdown[k] * self.weights[k] for k in self.weights)
        total_score = round(total_score, 4)

        reasons: List[str] = []
        if exact_matches:
            matched_labels = [m.title() for m in exact_matches[:3]]
            reasons.append(f"Matches your {', '.join(matched_labels)} interest(s)")
        else:
            reasons.append(f"Adds balanced {cat_key.lower()} variety to your trip")

        if fee == 0:
            reasons.append("Free entry keeps attraction costs down")
        elif fee <= fee_cap:
            reasons.append(f"Entry fee (₹{fee:,.0f}) fits your {style.lower()} budget tier")
        else:
            reasons.append(f"Higher entry fee (₹{fee:,.0f}) offset by strong thematic relevance")

        if prior_count == 0:
            reasons.append(f"Ensures category diversity ({cat_key})")
        if prefer_indoor and ("indoor" in tags or "rain_safe" in tags):
            reasons.append("Rain-safe / indoor-friendly option")
        if accessibility and "accessible" in tags:
            reasons.append("Accessible walking paths and layout")

        enriched = dict(attraction)
        enriched["utility_score"] = total_score
        enriched["score_breakdown"] = breakdown
        enriched["selection_reasons"] = reasons
        return enriched

    def select_attractions(
        self,
        candidates: List[Dict[str, Any]],
        trip_state: Dict[str, Any],
        boost_interests: Optional[List[str]] = None,
        excluded_ids: Optional[List[str]] = None,
        forced_ids: Optional[List[str]] = None,
    ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        """
        Greedily select attractions maximizing marginal utility while enforcing:
          - Total capacity based on days * pace max activities/day
          - Zero duplicate attractions
          - Category diversity via iterative rescoring
          - Respecting explicit user additions/removals
        Returns (selected_attractions, skipped_with_reasons).
        """
        days = max(1, int(trip_state.get("days", 2)))
        pace = trip_state.get("pace", "Balanced")
        pace_cfg = SCHEDULE_PACES.get(pace, SCHEDULE_PACES["Balanced"])
        target_count = min(len(candidates), days * int(pace_cfg["max_activities_per_day"]))

        excluded = set(excluded_ids or [])
        forced = set(forced_ids or [])
        pool = [dict(c) for c in candidates if c["id"] not in excluded]

        selected: List[Dict[str, Any]] = []
        selected_ids = set()
        category_counts: Dict[str, int] = {}

        # First place any user-pinned attractions
        for item in pool:
            if item["id"] in forced and item["id"] not in selected_ids:
                scored = self.score_attraction(item, trip_state, category_counts, boost_interests)
                scored["selection_reasons"].insert(0, "Explicitly kept or added by you")
                selected.append(scored)
                selected_ids.add(item["id"])
                cat = scored["category"]
                category_counts[cat] = category_counts.get(cat, 0) + 1

        # Greedy marginal utility selection
        while len(selected) < target_count:
            remaining = [c for c in pool if c["id"] not in selected_ids]
            if not remaining:
                break

            rescored = [
                self.score_attraction(c, trip_state, category_counts, boost_interests)
                for c in remaining
            ]
            rescored.sort(
                key=lambda x: (x["utility_score"], -float(x.get("entry_fee_inr", 0))),
                reverse=True,
            )
            best = rescored[0]
            selected.append(best)
            selected_ids.add(best["id"])
            cat = best["category"]
            category_counts[cat] = category_counts.get(cat, 0) + 1

        # Evaluate skipped candidates for explainability
        skipped: List[Dict[str, Any]] = []
        for c in candidates:
            if c["id"] in selected_ids:
                continue
            scored = self.score_attraction(c, trip_state, category_counts, boost_interests)
            if c["id"] in excluded:
                reason = "Excluded based on your request."
            elif category_counts.get(c["category"], 0) >= 2:
                reason = f"Skipped to avoid repeating too many {c['category']} stops."
            else:
                reason = (
                    f"Lower overall utility ({scored['utility_score']:.2f}) than top {target_count} "
                    f"selections for your {pace.lower()} {days}-day schedule."
                )
            scored["skip_reason"] = reason
            skipped.append(scored)

        skipped.sort(key=lambda x: x["utility_score"], reverse=True)
        return selected, skipped
