"""Central configuration for the TripMind intelligent travel planning agent."""

from pathlib import Path
from typing import Dict, List

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "tripmind.db"
ASSETS_DIR = BASE_DIR / "assets"

APP_NAME = "TripMind"
APP_TAGLINE = "Think Less. Explore More."

SUPPORTED_INTERESTS: List[str] = [
    "Nature",
    "Adventure",
    "History",
    "Culture",
    "Food",
    "Beaches",
    "Shopping",
    "Wildlife",
    "Spirituality",
    "Photography",
]

TRAVEL_STYLES: Dict[str, Dict[str, float | str]] = {
    "Budget": {
        "label": "Budget Travel",
        "description": "Hostels or modest guesthouses, local transit, and casual eateries.",
        "accommodation_per_room_night": 1400.0,
        "food_per_person_day": 450.0,
        "transport_per_day": 400.0,
        "target_entry_fee_cap": 150.0,
    },
    "Comfortable": {
        "label": "Comfortable Travel",
        "description": "Well-rated 3-star hotels, private cabs or rentals, and balanced dining.",
        "accommodation_per_room_night": 3200.0,
        "food_per_person_day": 950.0,
        "transport_per_day": 1100.0,
        "target_entry_fee_cap": 500.0,
    },
    "Premium": {
        "label": "Premium Travel",
        "description": "Boutique resorts, dedicated chauffeur transport, and curated dining.",
        "accommodation_per_room_night": 7200.0,
        "food_per_person_day": 1900.0,
        "transport_per_day": 2400.0,
        "target_entry_fee_cap": 2000.0,
    },
}

SCHEDULE_PACES: Dict[str, Dict[str, float | int | str]] = {
    "Relaxed": {
        "label": "Relaxed",
        "description": "Unrushed mornings, longer breaks, up to 2–3 key stops per day.",
        "max_activities_per_day": 3,
        "max_hours_per_day": 5.5,
    },
    "Balanced": {
        "label": "Balanced",
        "description": "Steady exploration with time for meals and rest, 3–4 stops per day.",
        "max_activities_per_day": 4,
        "max_hours_per_day": 7.5,
    },
    "Adventure-focused": {
        "label": "Adventure-focused",
        "description": "Full-day discovery from sunrise to evening, up to 5 stops per day.",
        "max_activities_per_day": 5,
        "max_hours_per_day": 9.5,
    },
}

DEFAULT_SCORING_WEIGHTS: Dict[str, float] = {
    "interest_match": 0.42,
    "budget_suitability": 0.23,
    "duration_fit": 0.15,
    "variety": 0.12,
    "style_alignment": 0.08,
}

MIN_DAYS = 1
MAX_DAYS = 14
MIN_TRAVELLERS = 1
MAX_TRAVELLERS = 20
MIN_BUDGET_INR = 500.0
