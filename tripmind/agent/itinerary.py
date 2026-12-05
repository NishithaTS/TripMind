"""Itinerary Generator: Builds realistic day-wise Morning/Afternoon/Evening schedules."""

import csv
import io
from datetime import date, timedelta
from typing import Any, Dict, List

from config import SCHEDULE_PACES
from utils.calculations import estimate_approx_transit_minutes, haversine_distance_km


SLOTS = ["Morning", "Afternoon", "Evening"]


class ItineraryGenerator:
    """
    Distributes route-ordered attractions across days while respecting:
      - Maximum activities per day & hours per day for the chosen pace
      - Zero duplicate attractions
      - Morning / Afternoon / Evening time-slot balance
      - Day-level straight-line Haversine distance metrics
    """

    def generate_itinerary(
        self,
        ordered_attractions: List[Dict[str, Any]],
        trip_state: Dict[str, Any],
    ) -> List[Dict[str, Any]]:
        days = max(1, int(trip_state.get("days", 2)))
        pace = trip_state.get("pace", "Balanced")
        pace_cfg = SCHEDULE_PACES.get(pace, SCHEDULE_PACES["Balanced"])
        max_per_day = int(pace_cfg["max_activities_per_day"])
        max_hours = float(pace_cfg["max_hours_per_day"])

        start_date_str = trip_state.get("start_date")
        start_dt = date.fromisoformat(start_date_str) if start_date_str else None

        # Deduplicate defensively while preserving route order
        seen_ids = set()
        unique_attractions: List[Dict[str, Any]] = []
        for item in ordered_attractions:
            if item["id"] not in seen_ids:
                seen_ids.add(item["id"])
                unique_attractions.append(dict(item))

        # Initialize empty day buckets
        day_buckets: List[List[Dict[str, Any]]] = [[] for _ in range(days)]
        day_hours: List[float] = [0.0 for _ in range(days)]

        # Partition contiguous route segments across days to preserve geographic proximity!
        total_items = len(unique_attractions)
        if total_items > 0:
            # Target even distribution while respecting max_per_day and max_hours
            cursor = 0
            for d in range(days):
                remaining_days = days - d
                remaining_items = total_items - cursor
                if remaining_items <= 0:
                    break
                target_today = max(1, (remaining_items + remaining_days - 1) // remaining_days)
                target_today = min(target_today, max_per_day)

                while cursor < total_items and len(day_buckets[d]) < target_today:
                    cand = unique_attractions[cursor]
                    dur = float(cand.get("duration_hours", 2.0))
                    if day_buckets[d] and (day_hours[d] + dur > max_hours + 0.5):
                        break
                    day_buckets[d].append(cand)
                    day_hours[d] += dur
                    cursor += 1

            # Place any leftover attractions into days with remaining capacity
            while cursor < total_items:
                cand = unique_attractions[cursor]
                dur = float(cand.get("duration_hours", 2.0))
                placed = False
                for d in range(days):
                    if len(day_buckets[d]) < max_per_day and day_hours[d] + dur <= max_hours + 1.0:
                        day_buckets[d].append(cand)
                        day_hours[d] += dur
                        placed = True
                        break
                if not placed:
                    # Add to least-loaded day if all are near cap
                    least_idx = min(range(days), key=lambda idx: len(day_buckets[idx]))
                    if len(day_buckets[least_idx]) < max_per_day:
                        day_buckets[least_idx].append(cand)
                        day_hours[least_idx] += dur
                cursor += 1

        # Build structured day objects with Morning/Afternoon/Evening slots
        schedule: List[Dict[str, Any]] = []
        global_order = 1
        for d_idx in range(days):
            items = day_buckets[d_idx]
            # Sort within the day gently by preferred slot while keeping geographic flow readable
            slot_rank = {"Morning": 0, "Afternoon": 1, "Evening": 2}
            items_sorted = sorted(items, key=lambda a: slot_rank.get(a.get("best_time_slot", "Afternoon"), 1))

            slots: Dict[str, List[Dict[str, Any]]] = {
                "Morning": [],
                "Afternoon": [],
                "Evening": [],
            }

            day_distance_km = 0.0
            for idx_in_day, act in enumerate(items_sorted):
                act_copy = dict(act)
                act_copy["day_number"] = d_idx + 1
                act_copy["visit_order"] = global_order
                global_order += 1

                # Assign time slot cleanly
                preferred = act_copy.get("best_time_slot", "Afternoon")
                if idx_in_day == 0 and len(items_sorted) >= 2:
                    assigned_slot = "Morning"
                elif idx_in_day == len(items_sorted) - 1 and len(items_sorted) >= 3:
                    assigned_slot = "Evening"
                elif len(slots[preferred]) == 0:
                    assigned_slot = preferred
                else:
                    # Pick least populated slot in order
                    assigned_slot = min(SLOTS, key=lambda s: len(slots[s]))

                if idx_in_day == 0:
                    act_copy["leg_straight_km"] = 0.0
                    act_copy["leg_approx_min"] = 0
                else:
                    prev = items_sorted[idx_in_day - 1]
                    leg_km = haversine_distance_km(
                        float(prev["lat"]),
                        float(prev["lon"]),
                        float(act_copy["lat"]),
                        float(act_copy["lon"]),
                    )
                    act_copy["leg_straight_km"] = leg_km
                    act_copy["leg_approx_min"] = estimate_approx_transit_minutes(leg_km)
                    day_distance_km += leg_km

                act_copy["assigned_slot"] = assigned_slot
                slots[assigned_slot].append(act_copy)

            current_date = (start_dt + timedelta(days=d_idx)).isoformat() if start_dt else None
            day_total_hours = round(sum(float(a.get("duration_hours", 0)) for a in items_sorted), 1)
            day_entry_cost = sum(float(a.get("entry_fee_inr", 0)) for a in items_sorted)

            schedule.append(
                {
                    "day": d_idx + 1,
                    "date": current_date,
                    "title": self._build_day_theme(d_idx + 1, items_sorted),
                    "total_activities": len(items_sorted),
                    "total_duration_hours": day_total_hours,
                    "total_entry_fee_per_person_inr": day_entry_cost,
                    "approx_straight_line_km": round(day_distance_km, 2),
                    "slots": slots,
                    "activities": [a for slot in SLOTS for a in slots[slot]],
                }
            )

        return schedule

    @staticmethod
    def _build_day_theme(day_num: int, items: List[Dict[str, Any]]) -> str:
        if not items:
            return f"Day {day_num}: Open Rest & Local Exploration"
        cats: List[str] = []
        for item in items:
            c = item.get("category", "")
            if c and c not in cats:
                cats.append(c)
        return f"Day {day_num}: {' & '.join(cats[:2])}"

    @staticmethod
    def export_to_csv(trip_plan: Dict[str, Any]) -> str:
        """Export full day-wise itinerary as RFC-4180 CSV text."""
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(
            [
                "Day",
                "Date",
                "Visit Order",
                "Time Slot",
                "Attraction",
                "Category",
                "Duration (hrs)",
                "Entry Fee (INR/person)",
                "Approx Straight-Line Leg (km)",
                "Utility Score",
                "Selection Rationale",
            ]
        )
        for day_obj in trip_plan.get("itinerary", []):
            for act in day_obj.get("activities", []):
                writer.writerow(
                    [
                        day_obj["day"],
                        day_obj.get("date") or "",
                        act.get("visit_order", ""),
                        act.get("assigned_slot", ""),
                        act.get("name", ""),
                        act.get("category", ""),
                        act.get("duration_hours", ""),
                        act.get("entry_fee_inr", 0),
                        act.get("leg_straight_km", 0),
                        act.get("utility_score", ""),
                        "; ".join(act.get("selection_reasons", [])),
                    ]
                )
        return output.getvalue()
