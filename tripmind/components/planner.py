"""Smart Trip Planner form component for Streamlit."""

from datetime import date
import streamlit as st

from agent.tripmind_agent import TripMindAgent
from config import SCHEDULE_PACES, SUPPORTED_INTERESTS, TRAVEL_STYLES
from data.destinations import DESTINATIONS
from database.db import TripDatabase
from utils.validators import ValidationError


def render_planner(agent: TripMindAgent, db: TripDatabase) -> None:
    """Render interactive trip planner form and run the Python decision engine on submit."""
    st.title("Smart Trip Planner")
    st.caption(
        "Configure your destination, budget in INR, group size, and preferences. "
        "TripMind's utility engine will evaluate attractions and build an optimized plan."
    )

    prefill = st.session_state.get("prefill_destination", "Mysuru")
    dest_options = list(DESTINATIONS.keys())
    default_idx = dest_options.index(prefill) if prefill in dest_options else 0

    with st.form("smart_trip_planner_form"):
        c1, c2 = st.columns(2)
        with c1:
            destination = st.selectbox("Destination", options=dest_options, index=default_idx)
            days = st.number_input("Number of days", min_value=1, max_value=14, value=2, step=1)
            travellers = st.number_input("Number of travellers", min_value=1, max_value=20, value=2, step=1)
            start_date_val = st.date_input("Start date (optional)", value=date.today())

        with c2:
            budget_inr = st.number_input(
                "Total budget (INR)",
                min_value=500,
                max_value=1000000,
                value=10000,
                step=500,
                help="Total illustrative trip budget across accommodation, food, local travel, and entries.",
            )
            travel_style = st.selectbox(
                "Travel style",
                options=list(TRAVEL_STYLES.keys()),
                index=1,
                format_func=lambda k: f"{TRAVEL_STYLES[k]['label']} — {TRAVEL_STYLES[k]['description']}",
            )
            pace = st.selectbox(
                "Preferred schedule pace",
                options=list(SCHEDULE_PACES.keys()),
                index=1,
                format_func=lambda k: f"{SCHEDULE_PACES[k]['label']} — {SCHEDULE_PACES[k]['description']}",
            )
            accessibility = st.checkbox("Prioritize step-free / accessible layouts where available")

        interests = st.multiselect(
            "Travel interests",
            options=SUPPORTED_INTERESTS,
            default=["Nature", "History", "Culture", "Food"],
        )

        auto_optimize = st.checkbox(
            "Automatically optimize attraction choices and travel tier if estimated cost exceeds budget",
            value=False,
        )

        submitted = st.form_submit_button("Generate Intelligent Itinerary", type="primary", use_container_width=True)

    if submitted:
        with st.spinner("TripMind agent is evaluating attractions, optimizing route, and estimating budget..."):
            try:
                plan = agent.plan_trip(
                    {
                        "destination": destination,
                        "days": days,
                        "travellers": travellers,
                        "budget_inr": budget_inr,
                        "interests": interests,
                        "travel_style": travel_style,
                        "pace": pace,
                        "start_date": start_date_val.isoformat() if start_date_val else None,
                        "accessibility_required": accessibility,
                    },
                    auto_optimize_budget=auto_optimize,
                )
                if db.available:
                    summary = db.save_trip(plan)
                    plan["saved_trip_id"] = summary["id"]
                st.session_state["active_trip"] = plan
                st.session_state["nav_page"] = "My Itinerary"
                st.success(f"Generated {days}-day itinerary for {destination}!")
                st.rerun()
            except ValidationError as exc:
                st.error(str(exc))
