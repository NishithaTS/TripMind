"""JSON stdin/stdout bridge allowing Express backend to invoke the real Python TripMind agent."""

import json
import sys
from typing import Any, Dict

from agent.conversation import ConversationHandler
from agent.itinerary import ItineraryGenerator
from agent.tripmind_agent import TripMindAgent
from config import SCHEDULE_PACES, SUPPORTED_INTERESTS, TRAVEL_STYLES
from data.attractions import ATTRACTIONS
from data.destinations import DESTINATIONS
from database.db import TripDatabase
from utils.validators import ValidationError


def dispatch(payload: Dict[str, Any]) -> Dict[str, Any]:
    action = payload.get("action")
    agent = TripMindAgent()
    convo = ConversationHandler(agent)
    db = TripDatabase()

    if action == "catalog":
        return {
            "ok": True,
            "data": {
                "destinations": list(DESTINATIONS.values()),
                "attractions": ATTRACTIONS,
                "interests": SUPPORTED_INTERESTS,
                "travel_styles": TRAVEL_STYLES,
                "schedule_paces": SCHEDULE_PACES,
            },
        }

    if action == "plan":
        plan = agent.plan_trip(
            payload.get("params", {}),
            auto_optimize_budget=bool(payload.get("auto_optimize_budget", False)),
        )
        return {"ok": True, "data": plan}

    if action == "optimize_budget":
        plan = agent.optimize_existing_budget(payload["trip_plan"])
        return {"ok": True, "data": plan}

    if action == "reoptimize_route":
        trip_plan = payload["trip_plan"]
        plan = agent.rebuild_from_selected(
            trip_plan,
            trip_plan.get("selected_attractions", []),
            reoptimize_route=True,
        )
        return {"ok": True, "data": plan}

    if action == "remove_attraction":
        plan = agent.remove_attraction(payload["trip_plan"], payload["attraction_id"])
        return {"ok": True, "data": plan}

    if action == "add_attraction":
        plan = agent.add_attraction(payload["trip_plan"], payload["attraction_id"])
        return {"ok": True, "data": plan}

    if action == "chat":
        reply, updated_plan, meta = convo.handle_message(
            payload.get("message", ""),
            payload.get("trip_plan"),
        )
        return {
            "ok": True,
            "data": {
                "reply": reply,
                "trip_plan": updated_plan,
                "meta": meta,
            },
        }

    if action == "export_csv":
        csv_text = ItineraryGenerator.export_to_csv(payload["trip_plan"])
        return {"ok": True, "data": {"csv": csv_text}}

    if action == "list_trips":
        return {"ok": True, "data": {"trips": db.list_trips(), "db_available": db.available}}

    if action == "save_trip":
        summary = db.save_trip(
            payload["trip_plan"],
            trip_id=payload.get("trip_id"),
            title=payload.get("title"),
        )
        return {"ok": True, "data": summary}

    if action == "get_trip":
        trip = db.get_trip(payload["trip_id"])
        if not trip:
            return {"ok": False, "error": "Trip not found in history."}
        return {"ok": True, "data": trip}

    if action == "delete_trip":
        deleted = db.delete_trip(payload["trip_id"])
        return {"ok": True, "data": {"deleted": deleted}}

    return {"ok": False, "error": f"Unknown bridge action: {action}"}


def main() -> None:
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
        result = dispatch(payload)
        print(json.dumps(result))
    except ValidationError as exc:
        print(json.dumps({"ok": False, "error": str(exc), "error_type": "validation"}))
    except Exception as exc:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(exc), "error_type": "internal"}))


if __name__ == "__main__":
    main()
