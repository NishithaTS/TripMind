"""Intelligent Itinerary view with day-wise timeline, interactive controls, and explainability."""

import streamlit as st

from agent.itinerary import ItineraryGenerator
from agent.tripmind_agent import TripMindAgent
from components.budget_view import render_budget_view
from components.map_view import render_map_view
from config import SUPPORTED_INTERESTS
from database.db import TripDatabase


def render_itinerary_view(agent: TripMindAgent, db: TripDatabase) -> None:
    """Render My Itinerary page with Schedule, Budget, Map, and Explainability tabs."""
    trip_plan = st.session_state.get("active_trip")
    if not trip_plan:
        st.title("My Itinerary")
        st.info("No active itinerary yet. Plan a trip first or open one from Trip History.")
        if st.button("Go to Smart Trip Planner", type="primary"):
            st.session_state["nav_page"] = "Plan a Trip"
            st.rerun()
        return

    ts = trip_plan["trip_state"]
    st.title(f"{ts['destination']} · {ts['days']}-Day Intelligent Itinerary")
    st.caption(
        f"{ts['travellers']} traveller(s) · Target ₹{ts['budget_inr']:,.0f} · "
        f"{ts['travel_style']} tier · {ts['pace']} pace · "
        f"{trip_plan['total_attractions']} attractions"
    )

    for w in trip_plan.get("warnings", []):
        st.warning(w)

    # Action controls bar
    c1, c2, c3, c4 = st.columns(4)
    with c1:
        if st.button("Regenerate Itinerary", use_container_width=True):
            updated = agent.plan_trip(ts)
            if db.available:
                db.save_trip(updated, trip_id=trip_plan.get("saved_trip_id"))
            st.session_state["active_trip"] = updated
            st.rerun()
    with c2:
        if st.button("Reoptimize Route", use_container_width=True):
            updated = agent.rebuild_from_selected(
                trip_plan, trip_plan["selected_attractions"], reoptimize_route=True
            )
            if db.available:
                db.save_trip(updated, trip_id=trip_plan.get("saved_trip_id"))
            st.session_state["active_trip"] = updated
            st.rerun()
    with c3:
        if st.button("Optimize Budget", use_container_width=True):
            updated = agent.optimize_existing_budget(trip_plan)
            if db.available:
                db.save_trip(updated, trip_id=trip_plan.get("saved_trip_id"))
            st.session_state["active_trip"] = updated
            st.rerun()
    with c4:
        csv_data = ItineraryGenerator.export_to_csv(trip_plan)
        st.download_button(
            "Download CSV",
            data=csv_data,
            file_name=f"tripmind_{ts['destination'].lower()}_{ts['days']}d.csv",
            mime="text/csv",
            use_container_width=True,
        )

    with st.expander("Modify Interests or Add / Remove Attractions"):
        new_interests = st.multiselect(
            "Update Interests",
            options=SUPPORTED_INTERESTS,
            default=ts["interests"],
            key="itin_interest_edit",
        )
        if st.button("Apply Interest Changes"):
            updated_state = dict(ts)
            updated_state["interests"] = new_interests
            updated = agent.plan_trip(updated_state)
            if db.available:
                db.save_trip(updated, trip_id=trip_plan.get("saved_trip_id"))
            st.session_state["active_trip"] = updated
            st.rerun()

        available = trip_plan.get("available_to_add", [])
        if available:
            add_choice = st.selectbox(
                "Add an attraction from destination catalog",
                options=[a["id"] for a in available],
                format_func=lambda aid: next(
                    f"{a['name']} ({a['category']} · ₹{a['entry_fee_inr']})"
                    for a in available
                    if a["id"] == aid
                ),
            )
            if st.button("Add Selected Attraction"):
                updated = agent.add_attraction(trip_plan, add_choice)
                if db.available:
                    db.save_trip(updated, trip_id=trip_plan.get("saved_trip_id"))
                st.session_state["active_trip"] = updated
                st.rerun()

    tab_sched, tab_budget, tab_map, tab_why = st.tabs(
        ["Day-wise Schedule", "Budget Planner", "Interactive Map", "Why TripMind Recommended This"]
    )

    with tab_sched:
        for day_obj in trip_plan["itinerary"]:
            date_suffix = f" ({day_obj['date']})" if day_obj.get("date") else ""
            with st.container(border=True):
                st.markdown(f"### {day_obj['title']}{date_suffix}")
                st.caption(
                    f"{day_obj['total_activities']} stops · {day_obj['total_duration_hours']} hrs · "
                    f"Entry ₹{day_obj['total_entry_fee_per_person_inr']}/person · "
                    f"Approx straight-line travel {day_obj['approx_straight_line_km']} km"
                )
                for slot_name in ["Morning", "Afternoon", "Evening"]:
                    slot_items = day_obj["slots"].get(slot_name, [])
                    if not slot_items:
                        continue
                    st.markdown(f"**{slot_name}**")
                    for act in slot_items:
                        col_info, col_act = st.columns([5, 1])
                        with col_info:
                            leg_info = (
                                f" · ~{act['leg_straight_km']} km straight-line from previous (~{act['leg_approx_min']} min)"
                                if act.get("leg_straight_km", 0) > 0
                                else ""
                            )
                            st.markdown(f"**#{act['visit_order']} {act['name']}**")
                            st.caption(
                                f"{act['category']} · {act['duration_hours']} hrs · "
                                f"Entry ₹{act['entry_fee_inr']}{leg_info}"
                            )
                            st.write(act["description"])
                        with col_act:
                            if st.button("Remove", key=f"rem_{day_obj['day']}_{act['id']}"):
                                updated = agent.remove_attraction(trip_plan, act["id"])
                                if db.available:
                                    db.save_trip(updated, trip_id=trip_plan.get("saved_trip_id"))
                                st.session_state["active_trip"] = updated
                                st.rerun()

    with tab_budget:
        render_budget_view(trip_plan, agent, db)

    with tab_map:
        render_map_view(trip_plan)

    with tab_why:
        exp = trip_plan["explainability"]
        st.subheader("Why TripMind Recommended This")
        st.write(exp["summary"])
        st.markdown("**Budget Constraint Impact:** " + exp["budget_influence"])
        st.markdown("**Route Optimization Logic:** " + exp["route_logic"])
        st.markdown("**Per-Attraction Utility Decisions**")
        for item in exp["attraction_rationales"]:
            with st.container(border=True):
                st.markdown(
                    f"**#{item['visit_order']} {item['name']}** ({item['category']}) — Utility Score `{item['utility_score']:.2f}`"
                )
                for r in item["reasons"]:
                    st.caption(f"• {r}")
        if exp["trade_offs"]:
            st.markdown("**Trade-offs & Skipped Candidates**")
            for t in exp["trade_offs"]:
                st.caption(f"• {t}")
