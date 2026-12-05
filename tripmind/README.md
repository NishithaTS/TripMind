# TripMind — Personal Intelligent Travel Agent

> **Think Less. Explore More.**

TripMind is a modular, deterministic, explainable Artificial Intelligence travel planning agent built in Python. Rather than wrapping a generic chatbot or displaying static plans, TripMind implements a complete **Perception → State → Knowledge Base → Utility Decision Engine → Budget & Route Optimization → Itinerary Generation → Feedback & Replanning** loop.

---

## 1. Problem Statement & Objectives

Planning a multi-day trip involves balancing competing constraints: traveller interests, total budget, group size, schedule pace, category variety, and geographic proximity between attractions. Travellers frequently face overwhelming choices, hidden cost overruns, and poorly ordered routes.

**Objectives:**
1. Accept structured trip parameters and natural-language adjustments.
2. Evaluate curated tourist attractions using a transparent **multi-attribute utility scoring algorithm**.
3. Detect budget overruns using itemized illustrative INR expense estimates and actively recommend/apply lower-cost alternatives.
4. Minimize zig-zagging travel using a **Nearest-Neighbour Route Optimizer** powered by the **Haversine great-circle formula**.
5. Generate realistic day-wise schedules (`Morning`, `Afternoon`, `Evening`) respecting daily time and activity limits.
6. Provide human-readable **Explainability** (*"Why TripMind Recommended This"*) and stateful **Text + Voice Replanning**.
7. Persist saved trips locally via **SQLite** and verify correctness with automated unit tests.

---

## 2. Artificial Intelligence Concepts & PEAS Description

TripMind is designed as a **Goal-Directed, Utility-Based Intelligent Agent** (not a trained black-box machine-learning model or paid external LLM wrapper).

### PEAS Specification

| Component | Description in TripMind |
| :--- | :--- |
| **Performance Measure** | Utility score maximization across user interests, adherence to INR budget limits, category diversity, minimal Haversine route distance, and zero schedule violations. |
| **Environment** | Curated destination & attraction knowledge base (`Mysuru`, `Coorg`, `Ooty`, `Goa`, `Bengaluru`, `Kerala`), user budget/time constraints, and conversational preference updates. Partially observable (real-time traffic/tickets are outside scope and explicitly disclosed), deterministic, sequential, episodic per planning session. |
| **Actuators (Actions)** | Attraction selection/replacement, route sequence ordering, day-wise slot assignment, budget tier tuning, natural-language explanation, CSV export, and SQLite persistence. |
| **Sensors (Percepts)** | Trip planner form inputs, natural-language chat messages, browser SpeechRecognition transcripts, and interactive add/remove/reoptimize controls. |

### Agent Methodology
- **State Representation:** Normalized `trip_state` dictionary (`destination`, `days`, `travellers`, `budget_inr`, `interests`, `travel_style`, `pace`, `accessibility_required`, `prefer_indoor`).
- **Utility-Based Decision Engine:** Computes a normalized weighted sum $U(a) = \sum_{i} w_i \cdot u_i(a)$ across five attributes:
  - `interest_match` ($w = 0.42$)
  - `budget_suitability` ($w = 0.23$)
  - `duration_fit` ($w = 0.15$)
  - `variety` ($w = 0.12$, applying diminishing marginal utility for repeated categories)
  - `style_alignment` ($w = 0.08$, factoring travel tier, accessibility, and rain-safety)
- **Constraint-Driven Budget Optimization:** Compares illustrative itemized INR totals (Entry Fees, Accommodation, Food, Transportation, 5% Misc) against `budget_inr`. When over budget, swaps high-fee stops for interest-matched affordable alternatives and steps down travel tier (`Premium → Comfortable → Budget`) if needed.
- **Nearest-Neighbour Route Optimization:** Uses spherical **Haversine distance** on verified latitude/longitude coordinates to order attractions and explicitly notes that straight-line distance is distinct from road travel distance.
- **Feedback & Replanning:** Natural-language updates (e.g., *"My budget is now ₹5,000"*, *"Remove shopping"*, *"Add one more day"*) mutate the active state and re-run the decision pipeline, reporting exact itinerary and cost diffs.

---

## 3. Project Structure

```text
tripmind/
├── app.py                     # Streamlit entry point
├── requirements.txt           # Python dependencies
├── README.md                  # Academic & engineering documentation
├── config.py                  # Configurable utility weights, paces & cost baselines
├── agent/
│   ├── perception.py          # Input validation & natural-language intent parsing
│   ├── decision_engine.py     # Multi-attribute utility scoring & diversity control
│   ├── budget_optimizer.py    # Illustrative INR budgeting & active cost optimization
│   ├── route_optimizer.py     # Haversine Nearest-Neighbour route ordering
│   ├── itinerary.py           # Day-wise Morning/Afternoon/Evening scheduler & CSV export
│   ├── conversation.py        # Context-aware chat replanning & explainability replies
│   ├── tripmind_agent.py      # Master perception-decision-action-feedback orchestrator
│   └── bridge.py              # JSON stdin/stdout bridge for full-stack integration
├── data/
│   ├── destinations.py        # Curated profiles for 6 Indian destinations
│   └── attractions.py         # 60 curated attractions with coordinates & attributes
├── database/
│   ├── models.py              # SQLite schema & data models
│   └── db.py                  # CRUD operations for Trip History
├── components/
│   ├── sidebar.py             # Navigation & active trip summary
│   ├── dashboard.py           # Home welcome dashboard
│   ├── planner.py             # Smart Trip Planner form
│   ├── itinerary_view.py      # Schedule, actions, and explainability tabs
│   ├── budget_view.py         # Plotly charts & Optimize My Budget trigger
│   ├── map_view.py            # Folium interactive route map
│   ├── chat_interface.py      # Conversational AI Travel Assistant
│   └── voice_interface.py     # Browser SpeechRecognition & SpeechSynthesis widget
├── utils/
│   ├── calculations.py        # Spherical Haversine distance & transit approximation
│   └── validators.py          # Destination alias resolution & input bounds checks
├── tests/
│   ├── test_agent.py          # Validation, scoring & conversation context tests
│   ├── test_budget.py         # Budget calculation & optimization tests
│   ├── test_route.py          # Haversine & route ordering tests
│   └── test_itinerary.py      # Schedule pace, deduplication & CSV tests
└── assets/
    └── logo.png               # TripMind brand asset
```

---

## 4. Installation, Execution & Testing (Windows / macOS / Linux)

```bash
cd tripmind
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

The Streamlit application opens at `http://localhost:8501`.

### Running Automated Tests

```bash
cd tripmind
pytest -q
```
(Compatible with Python's built-in `python -m unittest discover -s tests` as well.)

---

## 5. Limitations & Future Enhancements

- **Limitations:** Costs are illustrative INR planning estimates rather than live hotel/ticket quotes; Haversine distances measure straight-line proximity rather than live road traffic; voice input depends on browser Web Speech API support (graceful text fallback is always provided).
- **Future Enhancements:** Integration of live transit routing APIs, multi-language Indian speech recognition (`hi-IN`, `kn-IN`, `ta-IN`, `ml-IN`), user-editable weight sliders, and multi-destination road-trip chaining.
