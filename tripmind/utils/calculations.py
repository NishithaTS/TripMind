"""Geographic and estimation calculations for TripMind."""

import math


EARTH_RADIUS_KM = 6371.0


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle (straight-line) distance in km between two WGS84 points."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(EARTH_RADIUS_KM * c, 2)


def estimate_approx_transit_minutes(straight_line_km: float) -> int:
    """
    Rough illustrative transit time estimate derived from straight-line distance.
    Assumes an urban/regional average effective speed of ~22 km/h relative to straight-line distance.
    """
    if straight_line_km <= 0:
        return 0
    return max(5, int(round((straight_line_km / 22.0) * 60.0)))
