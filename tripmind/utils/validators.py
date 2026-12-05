"""Input validation and normalization for TripMind."""

from datetime import date
from typing import Any, Dict, List, Optional, Tuple

from config import (
    MAX_DAYS,
    MAX_TRAVELLERS,
    MIN_BUDGET_INR,
    MIN_DAYS,
    MIN_TRAVELLERS,
    SCHEDULE_PACES,
    SUPPORTED_INTERESTS,
    TRAVEL_STYLES,
)
from data.destinations import DESTINATION_ALIASES, DESTINATIONS


class ValidationError(ValueError):
    """Raised when trip parameters fail validation."""


def normalize_destination(raw_destination: str) -> Optional[str]:
    """Match user-supplied destination name or alias to canonical destination ID."""
    if not raw_destination or not isinstance(raw_destination, str):
        return None
    cleaned = raw_destination.strip().lower()
    if cleaned in DESTINATION_ALIASES:
        return DESTINATION_ALIASES[cleaned]
    for key, dest in DESTINATIONS.items():
        if key.lower() == cleaned or dest["name"].lower() == cleaned:
            return key
    return None


def validate_trip_inputs(params: Dict[str, Any]) -> Tuple[Dict[str, Any], List[str]]:
    """
    Validate and normalize trip planning parameters.
    Returns (normalized_params, warnings). Raises ValidationError for fatal errors.
    """
    warnings: List[str] = []

    raw_dest = str(params.get("destination", "")).strip()
    canonical_dest = normalize_destination(raw_dest)
    if not canonical_dest:
        supported = ", ".join(d["name"] for d in DESTINATIONS.values())
        raise ValidationError(
            f"Destination '{raw_dest or 'empty'}' is not yet in TripMind's curated knowledge base. "
            f"Supported destinations: {supported}."
        )

    try:
        days = int(params.get("days", 2))
    except (TypeError, ValueError) as exc:
        raise ValidationError("Number of days must be a valid whole number.") from exc
    if days < MIN_DAYS or days > MAX_DAYS:
        raise ValidationError(f"Trip duration must be between {MIN_DAYS} and {MAX_DAYS} days.")

    try:
        travellers = int(params.get("travellers", 2))
    except (TypeError, ValueError) as exc:
        raise ValidationError("Number of travellers must be a valid whole number.") from exc
    if travellers < MIN_TRAVELLERS or travellers > MAX_TRAVELLERS:
        raise ValidationError(
            f"Number of travellers must be between {MIN_TRAVELLERS} and {MAX_TRAVELLERS}."
        )

    try:
        budget_inr = float(params.get("budget_inr", 0))
    except (TypeError, ValueError) as exc:
        raise ValidationError("Total budget must be a valid numeric amount in INR.") from exc
    if budget_inr <= 0:
        raise ValidationError("Total budget must be greater than ₹0.")
    if budget_inr < MIN_BUDGET_INR:
        raise ValidationError(
            f"A total budget of ₹{budget_inr:,.0f} is below the minimum feasible ₹{MIN_BUDGET_INR:,.0f} "
            "needed for local travel and essentials."
        )

    raw_interests = params.get("interests") or []
    if isinstance(raw_interests, str):
        raw_interests = [item.strip() for item in raw_interests.split(",") if item.strip()]
    normalized_interests: List[str] = []
    valid_lookup = {item.lower(): item for item in SUPPORTED_INTERESTS}
    for interest in raw_interests:
        key = str(interest).strip().lower()
        if key in valid_lookup and valid_lookup[key] not in normalized_interests:
            normalized_interests.append(valid_lookup[key])

    if not normalized_interests:
        normalized_interests = ["Nature", "Culture", "Food"]
        warnings.append(
            "No specific interests were selected, so TripMind defaulted to Nature, Culture, and Food."
        )

    raw_style = str(params.get("travel_style", "Comfortable")).strip()
    style_lookup = {k.lower(): k for k in TRAVEL_STYLES}
    travel_style = style_lookup.get(raw_style.lower(), "Comfortable")
    if raw_style.lower() not in style_lookup and raw_style:
        warnings.append(f"Unrecognized travel style '{raw_style}'; defaulted to Comfortable.")

    raw_pace = str(params.get("pace", "Balanced")).strip()
    pace_lookup = {k.lower(): k for k in SCHEDULE_PACES}
    if raw_pace.lower() == "relaxed schedule":
        pace = "Relaxed"
    elif raw_pace.lower() in ("adventure-focused schedule", "adventure"):
        pace = "Adventure-focused"
    else:
        pace = pace_lookup.get(raw_pace.lower(), "Balanced")

    start_date_str: Optional[str] = params.get("start_date")
    if start_date_str:
        try:
            date.fromisoformat(str(start_date_str))
            start_date_str = str(start_date_str)
        except ValueError:
            warnings.append("Invalid start date format ignored; generating undated day-wise schedule.")
            start_date_str = None

    accessibility_required = bool(params.get("accessibility_required", False))
    notes = str(params.get("notes", "")).strip()
    prefer_indoor = bool(params.get("prefer_indoor", False))

    return (
        {
            "destination": canonical_dest,
            "days": days,
            "travellers": travellers,
            "budget_inr": round(budget_inr, 2),
            "interests": normalized_interests,
            "travel_style": travel_style,
            "pace": pace,
            "start_date": start_date_str,
            "accessibility_required": accessibility_required,
            "prefer_indoor": prefer_indoor,
            "notes": notes,
        },
        warnings,
    )
