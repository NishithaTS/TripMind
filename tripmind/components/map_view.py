"""Interactive Map view using Folium and Streamlit-Folium."""

import folium
import streamlit as st
from streamlit_folium import st_folium


def render_map_view(trip_plan: dict) -> None:
    """Render Folium map with numbered attraction markers and straight-line route polyline."""
    selected = trip_plan.get("selected_attractions", [])
    route = trip_plan.get("route", {})
    dest_profile = trip_plan.get("destination_profile", {})

    st.subheader("Interactive Route Map")
    st.caption(route.get("distance_disclaimer", "Straight-line Haversine coordinate ordering."))

    if not selected:
        st.info("No attractions in the itinerary to display on the map.")
        return

    center_lat = dest_profile.get("center_lat", selected[0]["lat"])
    center_lon = dest_profile.get("center_lon", selected[0]["lon"])

    m = folium.Map(location=[center_lat, center_lon], zoom_start=11, tiles="OpenStreetMap")

    coords = []
    for idx, act in enumerate(selected, start=1):
        lat, lon = float(act["lat"]), float(act["lon"])
        coords.append([lat, lon])
        popup_html = (
            f"<b>#{idx}. {act['name']}</b><br/>"
            f"Day {act.get('day_number', 1)} · {act.get('assigned_slot', '')}<br/>"
            f"Category: {act['category']} · Fee: ₹{act['entry_fee_inr']}<br/>"
            f"<small>{act['description']}</small>"
        )
        folium.Marker(
            location=[lat, lon],
            popup=folium.Popup(popup_html, max_width=260),
            tooltip=f"#{idx} {act['name']}",
            icon=folium.DivIcon(
                html=(
                    f"<div style='background:#4F7CFF;color:#fff;border-radius:50%;"
                    f"width:26px;height:26px;display:flex;align-items:center;justify-content:center;"
                    f"font-weight:700;font-size:12px;border:2px solid #101828;'>{idx}</div>"
                )
            ),
        ).add_to(m)

    if len(coords) >= 2:
        folium.PolyLine(
            locations=coords,
            color="#4F7CFF",
            weight=3,
            opacity=0.8,
            dash_array="6, 6",
            tooltip="Approximate straight-line visiting sequence",
        ).add_to(m)

    st_folium(m, width=None, height=480, use_container_width=True)

    st.markdown(
        f"**Map Legend:** Numbered blue markers (`1` to `{len(selected)}`) show suggested visiting order. "
        f"Dashed line indicates straight-line Haversine sequence ({route.get('total_straight_line_km', 0)} km total, not road routing)."
    )
