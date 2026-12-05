"""TripMind — Personal Intelligent Travel Agent (Streamlit Application Entry Point)."""

import streamlit as st

from agent.conversation import ConversationHandler
from agent.tripmind_agent import TripMindAgent
from components.chat_interface import render_chat_interface
from components.dashboard import render_dashboard
from components.itinerary_view import render_itinerary_view
from components.planner import render_planner
from components.sidebar import render_sidebar
from config import APP_NAME, APP_TAGLINE, DEFAULT_SCORING_WEIGHTS
from data.attractions import get_attractions_for_destination
from data.destinations import DESTINATIONS
from database.db import TripDatabase


st.set_page_config(
    page_title=f"{APP_NAME} — {APP_TAGLINE}",
    layout="wide",
    initial_sidebar_state="expanded",
)

st.markdown(
    """
    <style>
    @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap');
    html, body, [class*="css"] {
        font-family: 'Manrope', sans-serif;
        background-color: #F8F9FC;
        color: #101828;
    }
    .stButton > button[kind="primary"] {
        background-color: #4F7CFF;
        border-color: #4F7CFF;
        color: #FFFFFF;
        border-radius: 10px;
    }
    .stButton > button[kind="primary"]:hover {
        background-color: #172554;
        border-color: #172554;
    }
    </style>
    """,
    unsafe_allow_html=True,
)


def _get_services():
    agent = TripMindAgent()
    convo = ConversationHandler(agent)
    db = TripDatabase()
    return agent, convo, db


def _render_explore(agent: TripMindAgent) -> None:
    st.title("Explore Destinations")
    st.caption("Browse TripMind's curated knowledge base across six Indian destinations.")

    dest_choice = st.selectbox("Select Destination", options=list(DESTINATIONS.keys()))
    profile = DESTINATIONS[dest_choice]
    st.markdown(f"### {profile['name']}, {profile['state']}")
    st.write(profile["overview"])
    st.caption(
        f"Best Season: {profile['best_season']} · Recommended Stay: {profile['recommended_days']} · "
        f"Suitable Interests: {', '.join(profile['suitable_interests'])}"
    )

    attractions = get_attractions_for_destination(dest_choice)
    for attr in attractions:
        with st.container(border=True):
            st.markdown(f"**{attr['name']}** · {attr['category']}")
            st.write(attr["description"])
            st.caption(
                f"Estimated Entry Fee: ₹{attr['entry_fee_inr']} · Duration: {attr['duration_hours']} hrs · "
                f"Coordinates: ({attr['lat']}, {attr['lon']}) · Interests: {', '.join(attr['suitable_interests'])}"
            )

    if st.button(f"Plan a Trip to {dest_choice}", type="primary"):
        st.session_state["prefill_destination"] = dest_choice
        st.session_state["nav_page"] = "Plan a Trip"
        st.rerun()


def _render_history(db: TripDatabase) -> None:
    st.title("Trip History")
    if not db.available:
        st.error(
            f"SQLite persistence is currently unavailable ({db.last_error}). "
            "Your active session itinerary still works in memory."
        )
        return

    trips = db.list_trips()
    if not trips:
        st.info("No saved trips yet. Generate an itinerary in Smart Trip Planner to store it here.")
        return

    for t in trips:
        with st.container(border=True):
            c1, c2, c3, c4 = st.columns([4, 1, 1, 1])
            with c1:
                st.markdown(f"**{t['title']}**")
                st.caption(
                    f"{t['destination']} · {t['days']} day(s) · {t['travellers']} traveller(s) · "
                    f"Target ₹{t['budget_inr']:,.0f} · Est. ₹{t['total_estimated_cost']:,.0f}"
                )
            with c2:
                if st.button("Open", key=f"hist_open_{t['id']}", use_container_width=True):
                    loaded = db.get_trip(t["id"])
                    if loaded:
                        st.session_state["active_trip"] = loaded
                        st.session_state["nav_page"] = "My Itinerary"
                        st.rerun()
            with c3:
                if st.button("Reuse", key=f"hist_reuse_{t['id']}", use_container_width=True):
                    loaded = db.get_trip(t["id"])
                    if loaded:
                        st.session_state["prefill_destination"] = loaded["trip_state"]["destination"]
                        st.session_state["nav_page"] = "Plan a Trip"
                        st.rerun()
            with c4:
                if st.button("Delete", key=f"hist_del_{t['id']}", use_container_width=True):
                    db.delete_trip(t["id"])
                    st.rerun()


def _render_about() -> None:
    st.title("About TripMind")
    st.caption(f"{APP_NAME} — {APP_TAGLINE}")
    st.write(
        "TripMind is an explainable, goal-directed intelligent travel planning agent built for a B.Tech "
        "Artificial Intelligence project. It operates deterministically without relying on paid external LLMs."
    )
    st.subheader("Agent Architecture (Perception → Decision → Optimization → Feedback)")
    st.markdown(
        """
        1. **Perception Module (`agent/perception.py`)**: Parses and validates structured inputs and natural-language adjustments.
        2. **Knowledge Base (`data/destinations.py`, `data/attractions.py`)**: Curated repository of 60 attractions across 6 Indian destinations.
        3. **Utility Decision Engine (`agent/decision_engine.py`)**: Multi-attribute weighted scoring across interest match, budget fit, duration fit, category variety, and style alignment.
        4. **Budget Optimizer (`agent/budget_optimizer.py`)**: Itemized INR estimator that detects overruns and swaps costly stops or adjusts travel tiers.
        5. **Route Optimizer (`agent/route_optimizer.py`)**: Nearest-Neighbour ordering using the spherical Haversine formula on actual coordinates.
        6. **Itinerary Generator & Conversation (`agent/itinerary.py`, `agent/conversation.py`)**: Day-wise scheduling and stateful natural-language replanning.
        """
    )
    st.subheader("Configured Utility Weights")
    st.json(DEFAULT_SCORING_WEIGHTS)


def main() -> None:
    agent, convo, db = _get_services()

    # Handle quick open from dashboard
    if "open_trip_id" in st.session_state:
        tid = st.session_state.pop("open_trip_id")
        loaded = db.get_trip(tid)
        if loaded:
            st.session_state["active_trip"] = loaded

    page = render_sidebar()

    if page == "Home":
        recent = db.list_trips() if db.available else []
        render_dashboard(recent)
    elif page == "Plan a Trip":
        render_planner(agent, db)
    elif page == "My Itinerary":
        render_itinerary_view(agent, db)
    elif page == "AI Travel Assistant":
        render_chat_interface(convo, db)
    elif page == "Explore Destinations":
        _render_explore(agent)
    elif page == "Trip History":
        _render_history(db)
    elif page == "About TripMind":
        _render_about()


if __name__ == "__main__":
    main()
