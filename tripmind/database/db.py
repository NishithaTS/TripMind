"""SQLite persistence layer for saving, loading, and deleting TripMind itineraries."""

import json
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from config import DATABASE_PATH
from database.models import TRIPS_TABLE_SCHEMA


class TripDatabase:
    """Thread-safe lightweight SQLite wrapper with graceful error handling."""

    def __init__(self, db_path: Optional[Path | str] = None) -> None:
        self.db_path = Path(db_path) if db_path else DATABASE_PATH
        self.available = True
        self.last_error: Optional[str] = None
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        try:
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
            with self._connect() as conn:
                conn.execute(TRIPS_TABLE_SCHEMA)
                conn.commit()
            self.available = True
        except sqlite3.Error as exc:
            self.available = False
            self.last_error = f"SQLite initialization error: {exc}"

    def save_trip(self, trip_plan: Dict[str, Any], trip_id: Optional[str] = None, title: Optional[str] = None) -> Dict[str, Any]:
        """Insert or update a trip plan in SQLite and return the saved summary."""
        if not self.available:
            raise RuntimeError(self.last_error or "SQLite database is unavailable.")

        ts = trip_plan["trip_state"]
        budget = trip_plan["budget"]
        tid = trip_id or trip_plan.get("saved_trip_id") or str(uuid.uuid4())[:8]
        now = datetime.now(timezone.utc).isoformat()
        trip_title = title or f"{ts['destination']} · {ts['days']}D ({ts['travel_style']})"

        payload = dict(trip_plan)
        payload["saved_trip_id"] = tid
        serialized = json.dumps(payload)

        try:
            with self._connect() as conn:
                existing = conn.execute("SELECT created_at FROM trips WHERE id = ?", (tid,)).fetchone()
                created_at = existing["created_at"] if existing else now
                conn.execute(
                    """
                    INSERT INTO trips (
                        id, title, destination, days, travellers, budget_inr,
                        travel_style, pace, total_estimated_cost, trip_json,
                        created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        title = excluded.title,
                        destination = excluded.destination,
                        days = excluded.days,
                        travellers = excluded.travellers,
                        budget_inr = excluded.budget_inr,
                        travel_style = excluded.travel_style,
                        pace = excluded.pace,
                        total_estimated_cost = excluded.total_estimated_cost,
                        trip_json = excluded.trip_json,
                        updated_at = excluded.updated_at
                    """,
                    (
                        tid,
                        trip_title,
                        ts["destination"],
                        int(ts["days"]),
                        int(ts["travellers"]),
                        float(ts["budget_inr"]),
                        ts["travel_style"],
                        ts["pace"],
                        float(budget["total_estimated_cost"]),
                        serialized,
                        created_at,
                        now,
                    ),
                )
                conn.commit()
            return {
                "id": tid,
                "title": trip_title,
                "destination": ts["destination"],
                "days": int(ts["days"]),
                "travellers": int(ts["travellers"]),
                "budget_inr": float(ts["budget_inr"]),
                "travel_style": ts["travel_style"],
                "pace": ts["pace"],
                "total_estimated_cost": float(budget["total_estimated_cost"]),
                "created_at": created_at,
                "updated_at": now,
            }
        except sqlite3.Error as exc:
            raise RuntimeError(f"Failed to save trip to SQLite: {exc}") from exc

    def list_trips(self) -> List[Dict[str, Any]]:
        """Return all saved trips sorted by most recently updated."""
        if not self.available:
            return []
        try:
            with self._connect() as conn:
                rows = conn.execute(
                    """
                    SELECT id, title, destination, days, travellers, budget_inr,
                           travel_style, pace, total_estimated_cost, created_at, updated_at
                    FROM trips
                    ORDER BY updated_at DESC
                    """
                ).fetchall()
                return [dict(r) for r in rows]
        except sqlite3.Error as exc:
            self.last_error = str(exc)
            return []

    def get_trip(self, trip_id: str) -> Optional[Dict[str, Any]]:
        """Load a complete saved trip JSON by ID."""
        if not self.available:
            return None
        try:
            with self._connect() as conn:
                row = conn.execute("SELECT trip_json FROM trips WHERE id = ?", (trip_id,)).fetchone()
                if not row:
                    return None
                return json.loads(row["trip_json"])
        except (sqlite3.Error, json.JSONDecodeError) as exc:
            self.last_error = str(exc)
            return None

    def delete_trip(self, trip_id: str) -> bool:
        """Delete a saved trip by ID. Returns True if a row was deleted."""
        if not self.available:
            return False
        try:
            with self._connect() as conn:
                cur = conn.execute("DELETE FROM trips WHERE id = ?", (trip_id,))
                conn.commit()
                return cur.rowcount > 0
        except sqlite3.Error as exc:
            self.last_error = str(exc)
            return False
