"""Intelligent Budget Planner component with Plotly breakdown and active optimization."""

import pandas as pd
import plotly.express as px
import streamlit as st

from agent.tripmind_agent import TripMindAgent
from database.db import TripDatabase


def render_budget_view(trip_plan: dict, agent: TripMindAgent, db: TripDatabase) -> None:
    """Display itemized INR estimates, utilization metrics, Plotly chart, and Optimize button."""
    budget = trip_plan["budget"]
    ts = trip_plan["trip_state"]

    st.subheader("Intelligent Budget Planner")
    st.info(budget["estimate_disclaimer"])

    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Total Estimated Cost", f"₹{budget['total_estimated_cost']:,.0f}")
    m2.metric("Cost per Traveller", f"₹{budget['cost_per_traveller']:,.0f}")
    m3.metric("Remaining Budget", f"₹{budget['remaining_budget']:,.0f}")
    m4.metric("Budget Utilization", f"{budget['utilization_pct']:.1f}%")

    if budget["is_over_budget"]:
        st.warning(
            f"Estimated cost exceeds your ₹{budget['user_budget_inr']:,.0f} target by "
            f"₹{budget['overrun_amount']:,.0f}. Click 'Optimize My Budget' to swap high-fee stops or step down the travel tier."
        )
    else:
        st.success(
            f"Plan fits within your ₹{budget['user_budget_inr']:,.0f} budget ({ts['travel_style']} tier)."
        )

    if st.button("Optimize My Budget", type="primary"):
        updated = agent.optimize_existing_budget(trip_plan)
        if db.available:
            db.save_trip(updated, trip_id=updated.get("saved_trip_id"))
        st.session_state["active_trip"] = updated
        st.rerun()

    if trip_plan.get("optimization_actions"):
        with st.expander("Recent Budget Optimization Actions", expanded=True):
            for act in trip_plan["optimization_actions"]:
                st.write(f"- {act}")

    breakdown_df = pd.DataFrame(
        [{"Category": k, "Estimated Cost (INR)": v} for k, v in budget["breakdown"].items()]
    )

    c1, c2 = st.columns([3, 2])
    with c1:
        fig = px.bar(
            breakdown_df,
            x="Category",
            y="Estimated Cost (INR)",
            title="Category-Wise Illustrative Expense Breakdown",
            color="Category",
            color_discrete_sequence=["#4F7CFF", "#172554", "#16A36A", "#101828", "#667085"],
        )
        fig.update_layout(showlegend=False, plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF")
        st.plotly_chart(fig, use_container_width=True)
    with c2:
        st.dataframe(breakdown_df, use_container_width=True, hide_index=True)
        if budget["expensive_attractions"]:
            st.markdown("**Highest-Fee Attractions Included**")
            for exp in budget["expensive_attractions"]:
                st.caption(
                    f"• {exp['name']}: ₹{exp['entry_fee_inr']}/person "
                    f"(₹{exp['group_cost_inr']:,.0f} group)"
                )
