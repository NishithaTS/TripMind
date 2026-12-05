"""Unit tests for TripMind Budget Estimation and Budget Optimization."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agent.budget_optimizer import BudgetOptimizer
from agent.decision_engine import DecisionEngine
from agent.tripmind_agent import TripMindAgent
from data.attractions import get_attractions_for_destination


class TestTripMindBudget(unittest.TestCase):
    def setUp(self) -> None:
        self.optimizer = BudgetOptimizer()
        self.engine = DecisionEngine()
        self.agent = TripMindAgent()

    def test_budget_calculation_and_overrun_detection(self) -> None:
        attractions = get_attractions_for_destination("Goa")[:4]
        state = {
            "destination": "Goa",
            "days": 3,
            "travellers": 2,
            "budget_inr": 4000.0,
            "interests": ["Beaches"],
            "travel_style": "Premium",
            "pace": "Balanced",
        }
        report = self.optimizer.calculate_trip_budget(attractions, state, route_straight_km=20.0)
        self.assertTrue(report["is_over_budget"])
        self.assertGreater(report["overrun_amount"], 0)
        self.assertGreater(report["utilization_pct"], 100.0)
        self.assertAlmostEqual(
            report["cost_per_traveller"], round(report["total_estimated_cost"] / 2.0, 2), places=2
        )

    def test_budget_optimization_reduces_cost(self) -> None:
        plan = self.agent.plan_trip(
            {
                "destination": "Goa",
                "days": 3,
                "travellers": 2,
                "budget_inr": 6500,
                "interests": ["Adventure", "Food", "Beaches"],
                "travel_style": "Premium",
                "pace": "Balanced",
            }
        )
        initial_cost = plan["budget"]["total_estimated_cost"]
        optimized = self.agent.optimize_existing_budget(plan)
        self.assertLess(optimized["budget"]["total_estimated_cost"], initial_cost)
        self.assertTrue(len(optimized["optimization_actions"]) > 0)


if __name__ == "__main__":
    unittest.main()
