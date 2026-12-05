"""Perception Module: Extracts and validates structured trip parameters and user intent."""

import re
from typing import Any, Dict, List, Optional, Tuple

from config import SUPPORTED_INTERESTS
from utils.validators import normalize_destination, validate_trip_inputs


INTEREST_SYNONYMS: Dict[str, str] = {
    "nature": "Nature",
    "scenic": "Nature",
    "waterfall": "Nature",
    "waterfalls": "Nature",
    "hills": "Nature",
    "garden": "Nature",
    "gardens": "Nature",
    "lake": "Nature",
    "tea": "Nature",
    "coffee": "Nature",
    "adventure": "Adventure",
    "trek": "Adventure",
    "trekking": "Adventure",
    "hiking": "Adventure",
    "active": "Adventure",
    "history": "History",
    "historical": "History",
    "heritage": "History",
    "palace": "History",
    "fort": "History",
    "museum": "History",
    "culture": "Culture",
    "cultural": "Culture",
    "art": "Culture",
    "tradition": "Culture",
    "food": "Food",
    "culinary": "Food",
    "cuisine": "Food",
    "dining": "Food",
    "street food": "Food",
    "restaurant": "Food",
    "beach": "Beaches",
    "beaches": "Beaches",
    "coast": "Beaches",
    "sea": "Beaches",
    "shopping": "Shopping",
    "market": "Shopping",
    "markets": "Shopping",
    "bazaar": "Shopping",
    "souvenir": "Shopping",
    "wildlife": "Wildlife",
    "safari": "Wildlife",
    "zoo": "Wildlife",
    "bird": "Wildlife",
    "birds": "Wildlife",
    "elephant": "Wildlife",
    "spirituality": "Spirituality",
    "spiritual": "Spirituality",
    "temple": "Spirituality",
    "monastery": "Spirituality",
    "church": "Spirituality",
    "photography": "Photography",
    "photo": "Photography",
    "photos": "Photography",
    "viewpoint": "Photography",
}


class PerceptionModule:
    """Interprets structured form inputs and free-text conversational requests."""

    def perceive_trip_request(self, raw_params: Dict[str, Any]) -> Tuple[Dict[str, Any], List[str]]:
        """Validate and normalize structured trip planning inputs."""
        return validate_trip_inputs(raw_params)

    def perceive_natural_language_trip(self, text: str) -> Optional[Dict[str, Any]]:
        """
        Attempt to extract a full trip request from a free-text prompt such as:
        'Plan a two-day Mysuru trip for two people with ₹8,000.'
        """
        lowered = text.lower()
        found_dest = None
        for token in re.findall(r"[a-zA-Z]+", lowered):
            candidate = normalize_destination(token)
            if candidate:
                found_dest = candidate
                break

        if not found_dest:
            return None

        days = self._extract_days(lowered) or 2
        travellers = self._extract_travellers(lowered) or 2
        budget = self._extract_budget(lowered) or 10000.0
        interests = self._extract_interests_from_text(lowered) or ["Nature", "History", "Culture"]

        pace = "Balanced"
        if any(word in lowered for word in ["relaxed", "slow", "calm", "easy", "less hectic"]):
            pace = "Relaxed"
        elif any(word in lowered for word in ["adventure", "packed", "fast", "hectic", "energetic"]):
            pace = "Adventure-focused"

        style = "Comfortable"
        if any(word in lowered for word in ["budget", "cheap", "cheapest", "affordable", "low cost"]):
            style = "Budget"
        elif any(word in lowered for word in ["luxury", "premium", "upscale"]):
            style = "Premium"

        return {
            "destination": found_dest,
            "days": days,
            "travellers": travellers,
            "budget_inr": budget,
            "interests": interests,
            "travel_style": style,
            "pace": pace,
        }

    def perceive_conversation_intent(self, message: str, current_state: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Extract structured user intent, parameter changes, and query type from a chat message.
        """
        text = (message or "").strip()
        lowered = text.lower()

        if not text:
            return {"intent": "empty", "changes": {}, "notes": "Empty message."}

        # Check unsupported live/booking actions honestly
        unsupported_keywords = [
            "book flight",
            "book hotel",
            "book ticket",
            "reserve room",
            "live price",
            "real-time price",
            "current weather forecast",
            "check live availability",
            "payment",
            "credit card",
        ]
        if any(kw in lowered for kw in unsupported_keywords):
            return {"intent": "unsupported_live_action", "changes": {}, "raw_message": text}

        # Check if user is starting a brand-new destination trip in chat
        if any(phrase in lowered for phrase in ["plan a ", "plan trip", "new trip to", "go to "]):
            new_req = self.perceive_natural_language_trip(text)
            if new_req and (not current_state or new_req["destination"] != current_state.get("destination")):
                return {"intent": "new_trip", "trip_params": new_req, "changes": {}}

        changes: Dict[str, Any] = {}

        # 1. Destination switch
        for token in re.findall(r"[a-zA-Z]+", lowered):
            dest = normalize_destination(token)
            if dest and current_state and dest != current_state.get("destination"):
                if any(cue in lowered for cue in ["switch to", "change destination", "instead of", "visit ", "trip to", "destinations"]):
                    # Careful: "suggest more nature destinations" shouldn't accidentally switch destination
                    if "suggest" not in lowered and "more" not in lowered:
                        changes["destination"] = dest
                        break

        # 2. Budget change
        budget_val = self._extract_budget(lowered)
        if budget_val is not None:
            changes["budget_inr"] = budget_val
        elif any(phrase in lowered for phrase in ["reduce my trip budget", "reduce budget", "cut budget", "lower budget", "cheaper"]):
            changes["optimize_budget"] = True

        # 3. Days change
        if current_state:
            current_days = int(current_state.get("days", 2))
            if any(p in lowered for p in ["add one more day", "add a day", "add 1 day", "one extra day", "extend by 1 day", "extend by a day"]):
                changes["days"] = min(14, current_days + 1)
            elif any(p in lowered for p in ["remove one day", "remove a day", "one day less", "shorten by 1 day"]):
                changes["days"] = max(1, current_days - 1)
            else:
                explicit_days = self._extract_days(lowered)
                if explicit_days is not None:
                    changes["days"] = explicit_days

        # 4. Travellers change
        explicit_travellers = self._extract_travellers(lowered)
        if explicit_travellers is not None:
            changes["travellers"] = explicit_travellers

        # 5. Pace / hecticness change
        if any(p in lowered for p in ["relaxed", "less hectic", "not hectic", "slower", "calm", "chill", "easy pace", "too packed"]):
            changes["pace"] = "Relaxed"
        elif any(p in lowered for p in ["balanced pace", "moderate pace"]):
            changes["pace"] = "Balanced"
        elif any(p in lowered for p in ["adventure-focused", "more packed", "busier", "faster pace", "maximize"]):
            changes["pace"] = "Adventure-focused"

        # 6. Travel style change
        if any(p in lowered for p in ["budget travel", "switch to budget", "cheapest way", "budget tier", "low cost"]):
            changes["travel_style"] = "Budget"
        elif any(p in lowered for p in ["comfortable travel", "mid-range", "moderate stay"]):
            changes["travel_style"] = "Comfortable"
        elif any(p in lowered for p in ["premium travel", "luxury", "upgrade stay"]):
            changes["travel_style"] = "Premium"

        # 7. Interest additions and removals
        add_interests: List[str] = []
        remove_interests: List[str] = []

        # Detect removals first ("remove shopping", "no beaches", "drop wildlife", "without temples")
        removal_matches = re.findall(
            r"(?:remove|drop|exclude|skip|no|without|avoid)\s+([a-zA-Z\s]+?)(?:\s+from|\s+in|\s+and|$|,|\.)",
            lowered,
        )
        for segment in removal_matches:
            for kw, canonical in INTEREST_SYNONYMS.items():
                if re.search(rf"\b{re.escape(kw)}\b", segment) and canonical not in remove_interests:
                    remove_interests.append(canonical)

        # Detect additions ("more nature", "add photography", "include food", "want wildlife")
        positive_cues = ["more", "add", "include", "prefer", "want", "focus on", "like"]
        if any(cue in lowered for cue in positive_cues) and "suggest" not in lowered:
            for kw, canonical in INTEREST_SYNONYMS.items():
                if re.search(rf"\b{re.escape(kw)}\b", lowered):
                    if canonical not in remove_interests and canonical not in add_interests:
                        add_interests.append(canonical)

        if add_interests:
            changes["add_interests"] = add_interests
        if remove_interests:
            changes["remove_interests"] = remove_interests

        # 8. Rain / indoor preference
        if any(p in lowered for p in ["rain", "rains", "rainy", "monsoon", "indoor"]):
            changes["prefer_indoor"] = True
            return {"intent": "rain_contingency", "changes": changes, "raw_message": text}

        # 9. Expensive attraction replacement
        if any(p in lowered for p in ["replace expensive", "remove expensive", "costly attractions", "free attractions", "cheaper attractions"]):
            changes["optimize_budget"] = True
            return {"intent": "replace_expensive", "changes": changes, "raw_message": text}

        # 10. Cheapest way query
        if any(p in lowered for p in ["cheapest way", "minimum budget", "save money", "lowest cost"]):
            return {"intent": "cheapest_strategy", "changes": changes, "raw_message": text}

        # 11. Explainability query
        if any(p in lowered for p in ["why did you select", "why these", "explain", "reasoning", "how did you choose", "why recommend"]):
            return {"intent": "explain_recommendations", "changes": changes, "raw_message": text}

        # 12. Suggest destinations by theme (e.g. "Suggest more nature destinations")
        if any(p in lowered for p in ["suggest", "recommend other", "which destination", "other destinations", "more nature destinations"]):
            requested_themes = self._extract_interests_from_text(lowered)
            return {
                "intent": "suggest_destinations",
                "themes": requested_themes or ["Nature"],
                "changes": {},
                "raw_message": text,
            }

        # 13. Route optimization request
        if any(p in lowered for p in ["reoptimize route", "optimize route", "shorter route", "nearest"]):
            changes["reoptimize_route"] = True

        if changes:
            return {"intent": "modify_trip", "changes": changes, "raw_message": text}

        # Check for greetings / general help
        if any(w in lowered for w in ["hello", "hi", "hey", "help", "what can you do"]):
            return {"intent": "help", "changes": {}, "raw_message": text}

        # Fallback: ambiguous request
        return {"intent": "ambiguous", "changes": {}, "raw_message": text}

    @staticmethod
    def _extract_budget(lowered: str) -> Optional[float]:
        # Match rupee amounts like "₹5,000", "rs 8000", "inr 12000", "budget to 5000", "budget is now 5000", "5k"
        patterns = [
            r"(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k)?",
            r"(?:budget|under|within|to|is now|with)\s*(?:₹|rs\.?|inr)?\s*([\d,]{3,7})\s*(k)?",
            r"\b(\d+(?:\.\d+)?)\s*k\b",
        ]
        for pattern in patterns:
            match = re.search(pattern, lowered)
            if match:
                raw_num = match.group(1).replace(",", "")
                try:
                    val = float(raw_num)
                except ValueError:
                    continue
                has_k = len(match.groups()) >= 2 and match.group(2) == "k"
                if has_k or pattern.endswith(r"\b"):
                    val *= 1000.0
                if val >= 100:
                    return val
        return None

    @staticmethod
    def _extract_days(lowered: str) -> Optional[int]:
        word_to_num = {
            "one": 1,
            "two": 2,
            "three": 3,
            "four": 4,
            "five": 5,
            "six": 6,
            "seven": 7,
            "eight": 8,
            "nine": 9,
            "ten": 10,
        }
        match = re.search(r"\b(\d{1,2})\s*[-\s]?(?:day|days|night|nights)\b", lowered)
        if match:
            val = int(match.group(1))
            if "night" in match.group(0):
                val += 1
            return max(1, min(14, val))

        for word, num in word_to_num.items():
            if re.search(rf"\b{word}[-\s]?(?:day|days)\b", lowered):
                return num
        return None

    @staticmethod
    def _extract_travellers(lowered: str) -> Optional[int]:
        word_to_num = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}
        if any(p in lowered for p in ["solo", "just me", "alone", "1 person"]):
            return 1
        if "couple" in lowered:
            return 2
        match = re.search(r"\b(\d{1,2})\s*(?:people|person|persons|travellers|travelers|guests|friends|adults)\b", lowered)
        if match:
            return max(1, min(20, int(match.group(1))))
        for word, num in word_to_num.items():
            if re.search(rf"\b{word}\s*(?:people|persons|travellers|travelers|friends)\b", lowered):
                return num
        return None

    @staticmethod
    def _extract_interests_from_text(lowered: str) -> List[str]:
        found: List[str] = []
        for kw, canonical in INTEREST_SYNONYMS.items():
            if re.search(rf"\b{re.escape(kw)}\b", lowered) and canonical not in found:
                found.append(canonical)
        return [item for item in found if item in SUPPORTED_INTERESTS]
