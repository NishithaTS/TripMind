import React, {useState} from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Calendar,
  Download,
  Loader2,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Route,
  Sliders,
  Trash2,
} from 'lucide-react';
import type {NavSection, TripPlan} from '../types';
import {BudgetPlannerView} from './BudgetPlannerView';
import {RouteMapView} from './RouteMapView';

interface ItineraryWorkspaceProps {
  tripPlan: TripPlan | null;
  supportedInterests: string[];
  isBusy: boolean;
  onNavigate: (section: NavSection) => void;
  onRegenerate: () => void;
  onReoptimizeRoute: () => void;
  onOptimizeBudget: () => void;
  onUpdateInterests: (interests: string[]) => void;
  onRemoveAttraction: (attractionId: string) => void;
  onAddAttraction: (attractionId: string) => void;
  onDownloadCsv: () => void;
  onSaveTrip: () => void;
}

type FocusMode = 'split' | 'budget' | 'map' | 'explainability';

export const ItineraryWorkspace: React.FC<ItineraryWorkspaceProps> = ({
  tripPlan,
  supportedInterests,
  isBusy,
  onNavigate,
  onRegenerate,
  onReoptimizeRoute,
  onOptimizeBudget,
  onUpdateInterests,
  onRemoveAttraction,
  onAddAttraction,
  onDownloadCsv,
  onSaveTrip,
}) => {
  const [focusMode, setFocusMode] = useState<FocusMode>('split');
  const [showEditor, setShowEditor] = useState(false);
  const [editedInterests, setEditedInterests] = useState<string[]>(
    tripPlan?.trip_state.interests || [],
  );
  const [selectedAddId, setSelectedAddId] = useState<string>('');

  if (!tripPlan) {
    return (
      <div className="rounded-2xl bg-white border border-[#E5DFD3] p-12 text-center max-w-2xl mx-auto space-y-4">
        <Calendar className="w-8 h-8 text-[#1D4ED8] mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-[#1C1917]">
          No Active Itinerary Yet
        </h1>
        <p className="text-sm text-[#57534E] max-w-md mx-auto leading-relaxed">
          Configure a new itinerary in the Planner Studio or reopen a previously saved journey from History.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="px-5 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Plan a Trip
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="px-5 py-2.5 rounded-xl bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-[#1C1917] text-sm font-semibold transition-colors cursor-pointer"
          >
            Open History
          </button>
        </div>
      </div>
    );
  }

  const {trip_state, itinerary, budget, route, explainability, available_to_add, warnings} =
    tripPlan;

  const toggleEditInterest = (interest: string) => {
    setEditedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest],
    );
  };

  const openEditorPanel = () => {
    setEditedInterests(trip_state.interests);
    if (available_to_add.length > 0) setSelectedAddId(available_to_add[0].id);
    setShowEditor((v) => !v);
  };

  return (
    <div className="space-y-6">
      {/* Editorial Monograph Header */}
      <div className="pb-5 border-b border-[#E5DFD3] flex flex-col xl:flex-row xl:items-end justify-between gap-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#78716C]">
            {trip_state.destination} · {trip_state.days} Day(s) · {trip_state.travellers}{' '}
            Traveller(s) · {trip_state.travel_style} · {trip_state.pace}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            {trip_state.destination} Travel Dossier
          </h1>
          <p className="text-xs text-[#57534E] font-mono-tabular">
            {tripPlan.total_attractions} stops · Est. ₹
            {budget.total_estimated_cost.toLocaleString('en-IN')} / Target ₹
            {trip_state.budget_inr.toLocaleString('en-IN')} · {route.total_straight_line_km} km straight-line
          </p>
        </div>

        {/* Compact Action Bar */}
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isBusy}
            className="px-3 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Regenerate</span>
          </button>
          <button
            type="button"
            onClick={onReoptimizeRoute}
            disabled={isBusy}
            className="px-3 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Route className="w-3.5 h-3.5" />
            <span>Reoptimize Route</span>
          </button>
          <button
            type="button"
            onClick={onOptimizeBudget}
            disabled={isBusy}
            className="px-3 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Optimize Budget</span>
          </button>
          <button
            type="button"
            onClick={openEditorPanel}
            className="px-3 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Edit Stops / Interests</span>
          </button>
          <button
            type="button"
            onClick={onSaveTrip}
            disabled={isBusy}
            className="px-3 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-[#15803D]" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={onDownloadCsv}
            className="px-3 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-lg bg-[#1C1917] hover:bg-[#1D4ED8] text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 space-y-1">
          {warnings.map((w, i) => (
            <div key={i} className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Inline Editor Drawer */}
      {showEditor && (
        <div className="no-print rounded-xl bg-white border border-[#E5DFD3] p-5 space-y-5">
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
              Change Interests & Rebuild
            </h3>
            <div className="flex flex-wrap gap-2">
              {supportedInterests.map((item) => {
                const active = editedInterests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleEditInterest(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FBF9F5] text-[#57534E] border-[#D6CFC2]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdateInterests(editedInterests);
                setShowEditor(false);
              }}
              disabled={isBusy}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Apply Interests & Regenerate
            </button>
          </div>

          {available_to_add.length > 0 && (
            <div className="pt-4 border-t border-[#E5DFD3] space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
                Add Attraction from {trip_state.destination} Catalog
              </h3>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  value={selectedAddId || available_to_add[0].id}
                  onChange={(e) => setSelectedAddId(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-lg border border-[#D6CFC2] bg-[#FBF9F5] text-xs text-[#1C1917]"
                >
                  {available_to_add.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.category} · {a.duration_hours} hrs · ₹{a.entry_fee_inr})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    onAddAttraction(selectedAddId || available_to_add[0].id);
                    setShowEditor(false);
                  }}
                  disabled={isBusy}
                  className="px-4 py-2 rounded-lg bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Add Stop
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Workspace Mode Selector */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#F3EFE7] border border-[#E5DFD3]">
          {(
            [
              {id: 'split', label: 'Split Itinerary & Map'},
              {id: 'budget', label: 'Budget Ledger'},
              {id: 'map', label: 'Full Route Map'},
              {id: 'explainability', label: 'Why TripMind Recommended This'},
            ] as Array<{id: FocusMode; label: string}>
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setFocusMode(mode.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                focusMode === mode.id
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('assistant')}
          className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1C1917] cursor-pointer"
        >
          Refine via AI Assistant / Voice →
        </button>
      </div>

      {/* SPLIT WORKSPACE: Left Schedule + Right Sticky Map & Budget Snapshot */}
      {focusMode === 'split' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left 7 Columns: Day-wise Timeline */}
          <div className="lg:col-span-7 space-y-6">
            {itinerary.map((dayObj) => (
              <section
                key={dayObj.day}
                className="rounded-xl bg-white border border-[#E5DFD3] overflow-hidden"
              >
                <div className="px-6 py-4 bg-[#F3EFE7]/60 border-b border-[#E5DFD3] flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-[#1C1917]">
                    {dayObj.title}
                    {dayObj.date ? ` · ${dayObj.date}` : ''}
                  </h2>
                  <span className="text-xs font-mono-tabular text-[#57534E]">
                    {dayObj.total_activities} stops · {dayObj.total_duration_hours} hrs · ₹
                    {dayObj.total_entry_fee_per_person_inr}/person
                  </span>
                </div>

                {dayObj.activities.length === 0 ? (
                  <div className="p-6 text-sm text-[#57534E]">
                    Open rest day. Use "Edit Stops / Interests" above to add an attraction.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5DFD3]">
                    {(['Morning', 'Afternoon', 'Evening'] as const).map((slotName) => {
                      const slotItems = dayObj.slots[slotName] || [];
                      if (slotItems.length === 0) return null;
                      return (
                        <div key={slotName} className="p-6 space-y-4">
                          <div className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                            {slotName}
                          </div>
                          <div className="space-y-5">
                            {slotItems.map((act) => (
                              <div
                                key={act.id}
                                className="flex items-start justify-between gap-4"
                              >
                                <div className="flex items-start gap-3.5">
                                  <span className="w-6 h-6 rounded-full bg-[#1C1917] text-white text-[11px] font-mono-tabular font-semibold flex items-center justify-center shrink-0 mt-0.5">
                                    {act.visit_order}
                                  </span>
                                  <div className="space-y-1">
                                    <h3 className="font-display text-lg font-semibold text-[#1C1917] leading-snug">
                                      {act.name}
                                    </h3>
                                    <p className="text-xs text-[#78716C] font-mono-tabular">
                                      {act.category} · {act.duration_hours}h · Entry ₹
                                      {act.entry_fee_inr}
                                      {act.leg_straight_km && act.leg_straight_km > 0
                                        ? ` · ~${act.leg_straight_km} km (~${act.leg_approx_min} min)`
                                        : ''}
                                    </p>
                                    <p className="text-sm text-[#57534E] leading-relaxed">
                                      {act.description}
                                    </p>
                                    {act.selection_reasons && act.selection_reasons.length > 0 && (
                                      <p className="text-xs text-[#1D4ED8]">
                                        Rationale: {act.selection_reasons[0]}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onRemoveAttraction(act.id)}
                                  disabled={isBusy}
                                  title="Remove stop"
                                  className="no-print p-2 rounded-lg border border-[#E5DFD3] hover:border-red-200 hover:bg-red-50 text-[#78716C] hover:text-red-700 shrink-0 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Right 5 Columns: Sticky Live Map & Budget Digest */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
            <RouteMapView tripPlan={tripPlan} compact />

            {/* Compact Budget Digest Card */}
            <div className="rounded-xl bg-white border border-[#E5DFD3] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                  Illustrative Budget Summary
                </h3>
                <button
                  type="button"
                  onClick={() => setFocusMode('budget')}
                  className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1C1917] cursor-pointer"
                >
                  Full Ledger →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#FBF9F5] border border-[#E5DFD3]">
                  <div className="text-[#78716C]">Total Estimate</div>
                  <div className="font-mono-tabular text-base font-bold text-[#1C1917] mt-0.5">
                    ₹{budget.total_estimated_cost.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FBF9F5] border border-[#E5DFD3]">
                  <div className="text-[#78716C]">
                    {budget.is_over_budget ? 'Over Target' : 'Remaining'}
                  </div>
                  <div
                    className={`font-mono-tabular text-base font-bold mt-0.5 ${
                      budget.is_over_budget ? 'text-red-700' : 'text-[#15803D]'
                    }`}
                  >
                    ₹{Math.abs(budget.remaining_budget).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {budget.is_over_budget && (
                <button
                  type="button"
                  onClick={onOptimizeBudget}
                  disabled={isBusy}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Optimize My Budget Now
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {focusMode === 'budget' && (
        <BudgetPlannerView
          tripPlan={tripPlan}
          isBusy={isBusy}
          onOptimizeBudget={onOptimizeBudget}
        />
      )}

      {focusMode === 'map' && <RouteMapView tripPlan={tripPlan} />}

      {focusMode === 'explainability' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-white border border-[#E5DFD3] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
              Why TripMind Recommended This
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed max-w-3xl">
              {explainability.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-lg bg-[#FBF9F5] border border-[#E5DFD3] p-4 space-y-1">
                <div className="text-xs font-bold text-[#1C1917]">Budget Constraint Impact</div>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  {explainability.budget_influence}
                </p>
              </div>
              <div className="rounded-lg bg-[#FBF9F5] border border-[#E5DFD3] p-4 space-y-1">
                <div className="text-xs font-bold text-[#1C1917]">Haversine Route Logic</div>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  {explainability.route_logic}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs font-mono-tabular text-[#57534E]">
              {Object.entries(explainability.weights_used).map(([k, v]) => (
                <span key={k}>
                  {k.replace('_', ' ')}: {(v * 100).toFixed(0)}%
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E5DFD3] divide-y divide-[#E5DFD3]">
            {explainability.attraction_rationales.map((item) => (
              <div key={item.id} className="p-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#1D4ED8]" />
                    <span className="font-display text-lg font-semibold text-[#1C1917]">
                      #{item.visit_order} {item.name}
                    </span>
                    <span className="text-xs text-[#78716C]">· {item.category}</span>
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-[#1C1917]">
                    Utility {item.utility_score.toFixed(2)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono-tabular text-[#78716C]">
                  {Object.entries(item.score_breakdown).map(([metric, val]) => (
                    <span key={metric}>
                      {metric.replace('_', ' ')}: {val.toFixed(2)}
                    </span>
                  ))}
                </div>
                <ul className="text-xs text-[#57534E] space-y-1">
                  {item.reasons.map((r, idx) => (
                    <li key={idx}>• {r}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {explainability.trade_offs.length > 0 && (
            <div className="rounded-xl bg-white border border-[#E5DFD3] p-6 space-y-2">
              <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                Trade-offs & Skipped Candidates
              </h3>
              {explainability.trade_offs.map((t, idx) => (
                <p key={idx} className="text-xs text-[#57534E]">
                  • {t}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
