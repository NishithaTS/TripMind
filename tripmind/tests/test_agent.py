"""Unit tests for TripMind Perception, Decision Engine, Validation, and Conversation Context."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agent.conversation import ConversationHandler
from agent.decision_engine import DecisionEngine
from agent.tripmind_agent import TripMindAgent
from data.attractions import get_attractions_for_destination
from utils.validators import ValidationError, validate_trip_inputs


class TestTripMindAgent(unittest.TestCase):
    def setUp(self) -> None:
        self.agent = TripMindAgent()
        self.convo = ConversationHandler(self.agent)

    def test_destination_validation_and_aliases(self) -> None:
        norm, _ = validate_trip_inputs(
            {"destination": "bangalore", "days": 2, "travellers": 2, "budget_inr": 8000, "interests": ["Nature"]}
        )
        self.assertEqual(norm["destination"], "Bengaluru")

        with self.assertRaises(ValidationError):
            validate_trip_inputs({"destination": "Atlantis", "days": 2, "travellers": 2, "budget_inr": 8000})

    def test_zero_or_negative_budget_rejected(self) -> None:
        with self.assertRaises(ValidationError):
            validate_trip_inputs({"destination": "Mysuru", "days": 2, "travellers": 2, "budget_inr": 0})
        with self.assertRaises(ValidationError):
            validate_trip_inputs({"destination": "Mysuru", "days": 2, "travellers": 2, "budget_inr": -1500})

    def test_missing_interests_fall_back_gracefully(self) -> None:
        norm, warnings = validate_trip_inputs(
            {"destination": "Coorg", "days": 2, "travellers": 2, "budget_inr": 9000, "interests": []}
        )
        self.assertTrue(len(norm["interests"]) >= 2)
        self.assertTrue(len(warnings) >= 1)

    def test_attraction_scoring_favors_matching_interests(self) -> None:
        engine = DecisionEngine()
        attractions = get_attractions_for_destination("Goa")
        beach_stop = next(a for a in attractions if a["category"] == "Beaches")
        temple_stop = next(a for a in attractions if a["category"] == "Spirituality")
        state = {
            "destination": "Goa",
            "days": 2,
            "travellers": 2,
            "budget_inr": 12000,
            "interests": ["Beaches", "Photography"],
            "travel_style": "Comfortable",
            "pace": "Balanced",
        }
        s_beach = engine.score_attraction(beach_stop, state, {})
        s_temple = engine.score_attraction(temple_stop, state, {})
        self.assertGreater(s_beach["utility_score"], s_temple["utility_score"])

    def test_conversation_context_preservation_and_replanning(self) -> None:
        initial = self.agent.plan_trip(
            {
                "destination": "Mysuru",
                "days": 2,
                "travellers": 2,
                "budget_inr": 10000,
                "interests": ["History", "Shopping", "Culture"],
                "travel_style": "Comfortable",
                "pace": "Balanced",
            }
        )
        # Follow-up 1: Reduce budget
        reply1, updated1, meta1 = self.convo.handle_message("Reduce the budget to ₹5,000.", initial)
        self.assertTrue(meta1["trip_updated"])
        self.assertEqual(updated1["trip_state"]["budget_inr"], 5000.0)
        self.assertEqual(updated1["trip_state"]["destination"], "Mysuru")
        self.assertIn("5,000", reply1)

        # Follow-up 2: Remove shopping & add one more day
        reply2, updated2, meta2 = self.convo.handle_message("Remove shopping from my itinerary.", updated1)
        self.assertTrue(meta2["trip_updated"])
        self.assertNotIn("Shopping", updated2["trip_state"]["interests"])
        self.assertTrue(all(a["category"] != "Shopping" for a in updated2["selected_attractions"]))

        reply3, updated3, meta3 = self.convo.handle_message("Add one more day.", updated2)
        self.assertTrue(meta3["trip_updated"])
        self.assertEqual(updated3["trip_state"]["days"], 3)
        self.assertEqual(len(updated3["itinerary"]), 3)


if __name__ == "__main__":
    unittest.main()
