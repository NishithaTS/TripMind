"""Unit tests for Itinerary Generation, Deduplication, and Mutations."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agent.itinerary import ItineraryGenerator
from agent.tripmind_agent import TripMindAgent
from config import SCHEDULE_PACES


class TestTripMindItinerary(unittest.TestCase):
    def setUp(self) -> None:
        self.agent = TripMindAgent()

    def test_no_duplicate_attractions_and_respects_pace(self) -> None:
        for pace in ["Relaxed", "Balanced", "Adventure-focused"]:
            plan = self.agent.plan_trip(
                {
                    "destination": "Ooty",
                    "days": 3,
                    "travellers": 2,
                    "budget_inr": 15000,
                    "interests": ["Nature", "Photography", "History"],
                    "travel_style": "Comfortable",
                    "pace": pace,
                }
            )
            ids = [a["id"] for a in plan["selected_attractions"]]
            self.assertEqual(len(ids), len(set(ids)), "Duplicate attractions found!")
            max_per_day = SCHEDULE_PACES[pace]["max_activities_per_day"]
            self.assertEqual(len(plan["itinerary"]), 3)
            for day_obj in plan["itinerary"]:
                self.assertLessEqual(day_obj["total_activities"], max_per_day)

    def test_remove_and_add_attraction_updates_state(self) -> None:
        plan = self.agent.plan_trip(
            {
                "destination": "Coorg",
                "days": 2,
                "travellers": 2,
                "budget_inr": 12000,
                "interests": ["Nature", "Wildlife"],
                "travel_style": "Comfortable",
                "pace": "Balanced",
            }
        )
        first_id = plan["selected_attractions"][0]["id"]
        after_remove = self.agent.remove_attraction(plan, first_id)
        self.assertNotIn(first_id, [a["id"] for a in after_remove["selected_attractions"]])

        if after_remove["available_to_add"]:
            add_id = after_remove["available_to_add"][0]["id"]
            after_add = self.agent.add_attraction(after_remove, add_id)
            self.assertIn(add_id, [a["id"] for a in after_add["selected_attractions"]])

    def test_csv_export_contains_header_and_rows(self) -> None:
        plan = self.agent.plan_trip(
            {"destination": "Kerala", "days": 2, "travellers": 2, "budget_inr": 14000, "interests": ["Nature"]}
        )
        csv_text = ItineraryGenerator.export_to_csv(plan)
        lines = [line for line in csv_text.strip().splitlines() if line]
        self.assertGreater(len(lines), 2)
        self.assertIn("Attraction", lines[0])


if __name__ == "__main__":
    unittest.main()
