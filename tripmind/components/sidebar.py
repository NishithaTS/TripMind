"""Sidebar navigation component for TripMind Streamlit application."""

import streamlit as st
from config import APP_NAME, APP_TAGLINE


NAV_PAGES = [
    "Home",
    "Plan a Trip",
    "My Itinerary",
    "AI Travel Assistant",
    "Explore Destinations",
    "Trip History",
    "About TripMind",
]


def render_sidebar() -> str:
    """Render sidebar navigation and active trip summary."""
    with st.sidebar:
        st.markdown(
            f"""
            <div style="padding: 8px 0 16px 0; border-bottom: 1px solid #E4E7EC; margin-bottom: 16px;">
                <div style="font-size: 20px; font-weight: 700; color: #101828; letter-spacing: -0.02em;">
                    {APP_NAME}
                </div>
                <div style="font-size: 12px; color: #667085; margin-top: 2px;">
                    {APP_TAGLINE}
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )

        current_page = st.session_state.get("nav_page", "Home")
        if current_page not in NAV_PAGES:
            current_page = "Home"

        selected = st.radio(
            "Navigation",
            NAV_PAGES,
            index=NAV_PAGES.index(current_page),
            label_visibility="collapsed",
        )
        st.session_state["nav_page"] = selected

        active_trip = st.session_state.get("active_trip")
        if active_trip:
            ts = active_trip["trip_state"]
            b = active_trip["budget"]
            st.markdown("---")
            st.markdown("**Active Trip**")
            st.caption(
                f"{ts['destination']} · {ts['days']} day(s) · {ts['travellers']} traveller(s)"
            )
            st.caption(
                f"Estimated: ₹{b['total_estimated_cost']:,.0f} / ₹{ts['budget_inr']:,.0f}"
            )
            if b["is_over_budget"]:
                st.warning(f"Over target by ₹{b['overrun_amount']:,.0f}")

        return selected
