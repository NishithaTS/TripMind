export interface DestinationProfile {
  id: string;
  name: string;
  state: string;
  region: string;
  tagline: string;
  overview: string;
  best_season: string;
  recommended_days: string;
  center_lat: number;
  center_lon: number;
  highlights: string[];
  suitable_interests: string[];
  local_transport_note: string;
}

export interface Attraction {
  id: string;
  name: string;
  destination: string;
  category: string;
  description: string;
  entry_fee_inr: number;
  duration_hours: number;
  lat: number;
  lon: number;
  suitable_interests: string[];
  best_time_slot: 'Morning' | 'Afternoon' | 'Evening';
  tags: string[];
  visit_order?: number;
  day_number?: number;
  assigned_slot?: 'Morning' | 'Afternoon' | 'Evening';
  leg_straight_km?: number;
  leg_approx_min?: number;
  utility_score?: number;
  score_breakdown?: Record<string, number>;
  selection_reasons?: string[];
}

export interface DaySchedule {
  day: number;
  date: string | null;
  title: string;
  total_activities: number;
  total_duration_hours: number;
  total_entry_fee_per_person_inr: number;
  approx_straight_line_km: number;
  slots: {
    Morning: Attraction[];
    Afternoon: Attraction[];
    Evening: Attraction[];
  };
  activities: Attraction[];
}

export interface BudgetReport {
  user_budget_inr: number;
  travel_style: string;
  nights_estimated: number;
  rooms_estimated: number;
  breakdown: Record<string, number>;
  total_estimated_cost: number;
  cost_per_traveller: number;
  remaining_budget: number;
  utilization_pct: number;
  is_over_budget: boolean;
  overrun_amount: number;
  expensive_attractions: Array<{
    id: string;
    name: string;
    entry_fee_inr: number;
    group_cost_inr: number;
  }>;
  estimate_disclaimer: string;
}

export interface RouteSummary {
  total_straight_line_km: number;
  baseline_unoptimized_km: number;
  distance_saved_km: number;
  legs: Array<{
    from_id: string;
    from_name: string;
    to_id: string;
    to_name: string;
    straight_line_km: number;
    approx_transit_min: number;
  }>;
  method: string;
  distance_disclaimer: string;
}

export interface ExplainabilityReport {
  summary: string;
  weights_used: Record<string, number>;
  attraction_rationales: Array<{
    id: string;
    name: string;
    category: string;
    visit_order: number;
    utility_score: number;
    score_breakdown: Record<string, number>;
    reasons: string[];
  }>;
  budget_influence: string;
  route_logic: string;
  trade_offs: string[];
}

export interface TripState {
  destination: string;
  days: number;
  travellers: number;
  budget_inr: number;
  interests: string[];
  travel_style: string;
  pace: string;
  start_date: string | null;
  accessibility_required: boolean;
  prefer_indoor?: boolean;
  notes?: string;
}

export interface TripPlan {
  saved_trip_id?: string;
  trip_state: TripState;
  destination_profile: DestinationProfile;
  warnings: string[];
  selected_attractions: Attraction[];
  available_to_add: Attraction[];
  itinerary: DaySchedule[];
  total_attractions: number;
  budget: BudgetReport;
  route: RouteSummary;
  explainability: ExplainabilityReport;
  optimization_actions: string[];
}

export interface SavedTripSummary {
  id: string;
  title: string;
  destination: string;
  days: number;
  travellers: number;
  budget_inr: number;
  travel_style: string;
  pace: string;
  total_estimated_cost: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tripUpdated?: boolean;
  timestamp: string;
}

export type NavSection =
  | 'home'
  | 'planner'
  | 'itinerary'
  | 'assistant'
  | 'explore'
  | 'history'
  | 'about';
