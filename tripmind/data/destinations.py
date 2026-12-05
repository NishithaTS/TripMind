"""Curated Indian destination profiles for TripMind's knowledge base."""

from typing import Dict, Any

DESTINATIONS: Dict[str, Dict[str, Any]] = {
    "Mysuru": {
        "id": "Mysuru",
        "name": "Mysuru",
        "state": "Karnataka",
        "region": "Southern Deccan Plateau",
        "tagline": "Royal palaces, temple hilltops, and tranquil lakeside gardens.",
        "overview": (
            "Known as the cultural capital of Karnataka, Mysuru blends Indo-Saracenic royal "
            "architecture, fragrant sandalwood markets, serene lakes, and accessible hill viewpoints."
        ),
        "best_season": "October to March",
        "recommended_days": "2 to 3 days",
        "center_lat": 12.2958,
        "center_lon": 76.6394,
        "highlights": ["Heritage", "Architecture", "Gardens", "Local Markets"],
        "suitable_interests": ["History", "Culture", "Nature", "Spirituality", "Photography", "Food", "Shopping"],
        "local_transport_note": "Auto-rickshaws, city buses, and app-based cabs connect most landmarks within 15–30 minutes.",
    },
    "Coorg": {
        "id": "Coorg",
        "name": "Coorg",
        "state": "Karnataka",
        "region": "Western Ghats",
        "tagline": "Misty coffee estates, cascading waterfalls, and Kodava heritage.",
        "overview": (
            "Officially Kodagu, Coorg sits in the lush Western Ghats with rolling shade-grown coffee "
            "plantations, river camps, bamboo islands, and panoramic mountain viewpoints."
        ),
        "best_season": "September to May",
        "recommended_days": "2 to 4 days",
        "center_lat": 12.4244,
        "center_lon": 75.7382,
        "highlights": ["Coffee Estates", "Waterfalls", "Wildlife", "Mountain Views"],
        "suitable_interests": ["Nature", "Adventure", "Wildlife", "Photography", "Culture", "Spirituality", "Food"],
        "local_transport_note": "Distances wind across hill roads; private cabs or hired vehicles work best between estates.",
    },
    "Ooty": {
        "id": "Ooty",
        "name": "Ooty",
        "state": "Tamil Nadu",
        "region": "Nilgiri Hills",
        "tagline": "Emerald tea slopes, botanical gardens, and heritage mountain rail.",
        "overview": (
            "Udhagamandalam (Ooty) is a classic Nilgiri hill station featuring terraced tea plantations, "
            "colonial-era botanical parks, misty peaks, and calm high-altitude lakes."
        ),
        "best_season": "March to June & September to November",
        "recommended_days": "2 to 3 days",
        "center_lat": 11.4102,
        "center_lon": 76.6950,
        "highlights": ["Tea Estates", "Botanical Parks", "Mountain Rail", "Lakes"],
        "suitable_interests": ["Nature", "Photography", "History", "Food", "Adventure", "Shopping"],
        "local_transport_note": "Town landmarks are close together; outer lakes and Avalanche require hill-capable taxis.",
    },
    "Goa": {
        "id": "Goa",
        "name": "Goa",
        "state": "Goa",
        "region": "Konkan Coast",
        "tagline": "Sunlit coastlines, Portuguese quarters, spice farms, and sea forts.",
        "overview": (
            "India's premier coastal state combines golden beaches and dramatic laterite forts with "
            "UNESCO-listed churches, vibrant Latin quarters, and lush inland spice plantations."
        ),
        "best_season": "November to February",
        "recommended_days": "3 to 5 days",
        "center_lat": 15.4909,
        "center_lon": 73.8278,
        "highlights": ["Coastlines", "Sea Forts", "Heritage Quarters", "Coastal Cuisine"],
        "suitable_interests": ["Beaches", "History", "Food", "Photography", "Nature", "Shopping", "Culture"],
        "local_transport_note": "North and South Goa span ~80 km; grouping sights geographically avoids long coastal transfers.",
    },
    "Bengaluru": {
        "id": "Bengaluru",
        "name": "Bengaluru",
        "state": "Karnataka",
        "region": "Deccan Plateau",
        "tagline": "Historic botanical gardens, royal mansions, and vibrant food streets.",
        "overview": (
            "India's Garden City pairs sprawling 19th-century parks and Tudor-inspired palaces with "
            "contemporary art galleries, iconic South Indian filter-coffee culture, and botanical reserves."
        ),
        "best_season": "Year-round (pleasantest October to February)",
        "recommended_days": "2 to 3 days",
        "center_lat": 12.9716,
        "center_lon": 77.5946,
        "highlights": ["Botanical Parks", "Heritage Palaces", "Art Galleries", "Street Food"],
        "suitable_interests": ["Nature", "Food", "Culture", "History", "Shopping", "Wildlife", "Spirituality", "Photography"],
        "local_transport_note": "Namma Metro covers central heritage and park corridors reliably during peak hours.",
    },
    "Kerala": {
        "id": "Kerala",
        "name": "Kerala",
        "state": "Kerala",
        "region": "Malabar Coast & Western Ghats",
        "tagline": "Mirror-like backwaters, Munnar tea hills, and Fort Kochi heritage.",
        "overview": (
            "Stretching from Arabian Sea ports to misty cardamom hills, Kerala offers calm houseboat "
            "canals, spice-trading heritage streets, wildlife reserves, and dramatic coastal cliffs."
        ),
        "best_season": "September to March",
        "recommended_days": "3 to 6 days",
        "center_lat": 9.9312,
        "center_lon": 76.2673,
        "highlights": ["Backwaters", "Tea Hills", "Wildlife Reserves", "Coastal Heritage"],
        "suitable_interests": ["Nature", "Culture", "Beaches", "Wildlife", "Food", "History", "Photography", "Spirituality"],
        "local_transport_note": "Kerala destinations span coastal and hill circuits; route ordering minimizes inter-town transit.",
    },
}

DESTINATION_ALIASES: Dict[str, str] = {
    "mysuru": "Mysuru",
    "mysore": "Mysuru",
    "coorg": "Coorg",
    "kodagu": "Coorg",
    "madikeri": "Coorg",
    "ooty": "Ooty",
    "udhagamandalam": "Ooty",
    "ootacamund": "Ooty",
    "nilgiris": "Ooty",
    "goa": "Goa",
    "panaji": "Goa",
    "bengaluru": "Bengaluru",
    "bangalore": "Bengaluru",
    "kerala": "Kerala",
    "kochi": "Kerala",
    "alleppey": "Kerala",
    "alappuzha": "Kerala",
    "munnar": "Kerala",
}
