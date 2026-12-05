"""Home Dashboard view for TripMind Streamlit application."""

from typing import Any, Dict, List
import streamlit as st

from data.destinations import DESTINATIONS


def render_dashboard(recent_trips: List[Dict[str, Any]]) -> None:
    """Render welcome dashboard, destination search CTA, popular destinations, and recent trips."""
    st.markdown(
        """
        <div style="background:#101828; color:#FFFFFF; padding:32px; border-radius:16px; margin-bottom:24px;">
            <div style="font-size:13px; color:#93C5FD; font-weight:600; margin-bottom:8px;">
                TripMind · Personal Intelligent Travel Agent
            </div>
            <h1 style="margin:0; font-size:34px; line-height:1.2; color:#FFFFFF;">
                Where would you like to go next?
            </h1>
            <p style="margin:12px 0 0 0; font-size:15px; color:#D0D5DD; max-width:680px;">
                Think Less. Explore More. TripMind evaluates attractions with a transparent utility engine,
                balances your budget in INR, optimizes visiting order via Haversine distance, and explains every choice.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    col_cta1, col_cta2 = st.columns([2, 1])
    with col_cta1:
        quick_dest = st.selectbox(
            "Quick Destination Jump",
            options=list(DESTINATIONS.keys()),
            format_func=lambda d: f"{d} ({DESTINATIONS[d]['state']}) — {DESTINATIONS[d]['tagline']}",
        )
    with col_cta2:
        st.write("")
        st.write("")
        if st.button("Plan My Trip", type="primary", use_container_width=True):
            st.session_state["prefill_destination"] = quick_dest
            st.session_state["nav_page"] = "Plan a Trip"
            st.rerun()

    st.subheader("Popular Destinations")
    dest_list = list(DESTINATIONS.values())
    for row_start in range(0, len(dest_list), 3):
        cols = st.columns(3)
        for idx, dest in enumerate(dest_list[row_start : row_start + 3]):
            with cols[idx]:
                with st.container(border=True):
                    st.markdown(f"**{dest['name']}** · {dest['state']}")
                    st.caption(dest["tagline"])
                    st.write(dest["overview"])
                    st.caption(f"Best season: {dest['best_season']} · Suggested: {dest['recommended_days']}")
                    if st.button(f"Plan {dest['name']}", key=f"dash_plan_{dest['id']}", use_container_width=True):
                        st.session_state["prefill_destination"] = dest["id"]
                        st.session_state["nav_page"] = "Plan a Trip"
                        st.rerun()

    st.subheader("Intelligent Agent Capabilities")
    f1, f2, f3 = st.columns(3)
    with f1:
        with st.container(border=True):
            st.markdown("**Utility Decision Engine**")
            st.caption(
                "Scores every attraction on interest match, budget fit, duration, variety, and accessibility."
            )
    with f2:
        with st.container(border=True):
            st.markdown("**Budget & Route Optimization**")
            st.caption(
                "Flags cost overruns, swaps expensive stops for affordable alternatives, and orders visits using Haversine distance."
            )
    with f3:
        with st.container(border=True):
            st.markdown("**Conversational Replanning & Voice**")
            st.caption(
                "Update your budget, days, pace, or interests by text or voice and get instant replanning with clear explanations."
            )

    if recent_trips:
        st.subheader("Recently Planned Trips")
        for trip in recent_trips[:3]:
            with st.container(border=True):
                c1, c2 = st.columns([3, 1])
                with c1:
                    st.markdown(f"**{trip['title']}**")
                    st.caption(
                        f"{trip['days']} day(s) · {trip['travellers']} traveller(s) · "
                        f"Estimated ₹{trip['total_estimated_cost']:,.0f}"
                    )
                with c2:
                    if st.button("Open Trip", key=f"dash_open_{trip['id']}", use_container_width=True):
                        st.session_state["open_trip_id"] = trip["id"]
                        st.session_state["nav_page"] = "My Itinerary"
                        st.rerun()
