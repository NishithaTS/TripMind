"""Data models and schema definitions for SQLite trip persistence."""

from dataclasses import dataclass
from typing import Any, Dict


TRIPS_TABLE_SCHEMA = """
CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    destination TEXT NOT NULL,
    days INTEGER NOT NULL,
    travellers INTEGER NOT NULL,
    budget_inr REAL NOT NULL,
    travel_style TEXT NOT NULL,
    pace TEXT NOT NULL,
    total_estimated_cost REAL NOT NULL,
    trip_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
"""


@dataclass
class SavedTripSummary:
    id: str
    title: str
    destination: str
    days: int
    travellers: int
    budget_inr: float
    travel_style: str
    pace: str
    total_estimated_cost: float
    created_at: str
    updated_at: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "destination": self.destination,
            "days": self.days,
            "travellers": self.travellers,
            "budget_inr": self.budget_inr,
            "travel_style": self.travel_style,
            "pace": self.pace,
            "total_estimated_cost": self.total_estimated_cost,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }
