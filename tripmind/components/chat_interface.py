"""AI Travel Assistant chat interface component for Streamlit."""

import streamlit as st

from agent.conversation import ConversationHandler
from components.voice_interface import render_voice_controls
from database.db import TripDatabase


SUGGESTED_QUESTIONS = [
    "Why did you select these attractions?",
    "Can you reduce my trip budget?",
    "Suggest more nature destinations.",
    "What should I do if it rains?",
    "Can you make my itinerary less hectic?",
    "Replace expensive attractions.",
    "What is the cheapest way to plan this trip?",
]


def render_chat_interface(convo: ConversationHandler, db: TripDatabase) -> None:
    """Render stateful conversational assistant connected to the real TripMind agent."""
    st.title("AI Travel Assistant")
    st.caption(
        "Ask questions about your plan or request real changes such as 'My budget is now ₹5,000', "
        "'I want more nature attractions', 'Remove shopping', or 'Add one more day'."
    )

    if "chat_history" not in st.session_state:
        st.session_state["chat_history"] = [
            {
                "role": "assistant",
                "content": (
                    "Hello! I'm TripMind. Ask me why attractions were selected, or tell me to adjust your "
                    "budget, interests, pace, or trip length."
                ),
            }
        ]

    latest_assistant = ""
    for msg in reversed(st.session_state["chat_history"]):
        if msg["role"] == "assistant":
            latest_assistant = msg["content"]
            break

    render_voice_controls(latest_assistant)

    col_clear, _ = st.columns([1, 4])
    with col_clear:
        if st.button("Clear Chat"):
            st.session_state["chat_history"] = [
                {
                    "role": "assistant",
                    "content": "Chat cleared. How would you like to refine your trip?",
                }
            ]
            st.rerun()

    st.markdown("**Suggested Questions**")
    q_cols = st.columns(3)
    for idx, q in enumerate(SUGGESTED_QUESTIONS):
        with q_cols[idx % 3]:
            if st.button(q, key=f"sug_q_{idx}", use_container_width=True):
                _process_turn(q, convo, db)
                st.rerun()

    for msg in st.session_state["chat_history"]:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])

    user_input = st.chat_input("Type a trip adjustment or question...")
    if user_input:
        _process_turn(user_input, convo, db)
        st.rerun()


def _process_turn(text: str, convo: ConversationHandler, db: TripDatabase) -> None:
    st.session_state["chat_history"].append({"role": "user", "content": text})
    active_trip = st.session_state.get("active_trip")
    reply, updated_trip, meta = convo.handle_message(text, active_trip)
    if updated_trip is not None and meta.get("trip_updated"):
        if db.available:
            summary = db.save_trip(updated_trip, trip_id=updated_trip.get("saved_trip_id"))
            updated_trip["saved_trip_id"] = summary["id"]
        st.session_state["active_trip"] = updated_trip
    st.session_state["chat_history"].append({"role": "assistant", "content": reply})
