import React from 'react';
import {AlertTriangle, CheckCircle2, Info, Loader2, Sliders} from 'lucide-react';
import type {TripPlan} from '../types';

interface BudgetPlannerViewProps {
  tripPlan: TripPlan;
  isBusy: boolean;
  onOptimizeBudget: () => void;
}

const BAR_COLORS: Record<string, string> = {
  Accommodation: '#1C1917',
  Food: '#1D4ED8',
  Transportation: '#B45309',
  'Entry Fees': '#15803D',
  'Miscellaneous (5%)': '#78716C',
};

export const BudgetPlannerView: React.FC<BudgetPlannerViewProps> = ({
  tripPlan,
  isBusy,
  onOptimizeBudget,
}) => {
  const {budget, trip_state, optimization_actions} = tripPlan;
  const entries = Object.entries(budget.breakdown);
  const maxValue = Math.max(...entries.map(([, val]) => val), 1);

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#F3EFE7] border border-[#E5DFD3] px-4 py-3 text-xs text-[#57534E] flex items-start gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
        <span>{budget.estimate_disclaimer}</span>
      </div>

      {/* Horizontal Ledger Metrics */}
      <div className="rounded-xl bg-white border border-[#E5DFD3] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5DFD3]">
        <div className="p-5">
          <div className="text-xs text-[#78716C]">Total Estimated Cost</div>
          <div className="mt-1 text-2xl font-bold font-mono-tabular text-[#1C1917]">
            ₹{budget.total_estimated_cost.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-[#57534E] mt-0.5">{trip_state.travel_style} tier</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#78716C]">Cost per Traveller</div>
          <div className="mt-1 text-2xl font-bold font-mono-tabular text-[#1C1917]">
            ₹{budget.cost_per_traveller.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-[#57534E] mt-0.5">{trip_state.travellers} traveller(s)</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#78716C]">Remaining vs Target</div>
          <div
            className={`mt-1 text-2xl font-bold font-mono-tabular ${
              budget.is_over_budget ? 'text-red-700' : 'text-[#15803D]'
            }`}
          >
            {budget.remaining_budget < 0 ? '-' : ''}₹
            {Math.abs(budget.remaining_budget).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-[#57534E] mt-0.5">
            Target ₹{budget.user_budget_inr.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#78716C]">Budget Utilization</div>
          <div className="mt-1 text-2xl font-bold font-mono-tabular text-[#1C1917]">
            {budget.utilization_pct.toFixed(1)}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#F3EFE7] overflow-hidden">
            <div
              className={`h-full rounded-full ${
                budget.is_over_budget ? 'bg-red-600' : 'bg-[#15803D]'
              }`}
              style={{width: `${Math.min(100, budget.utilization_pct)}%`}}
            />
          </div>
        </div>
      </div>

      {/* Budget Alert + Optimize */}
      <div
        className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          budget.is_over_budget
            ? 'bg-amber-50 border-amber-200'
            : 'bg-emerald-50/60 border-emerald-200'
        }`}
      >
        <div className="flex items-start gap-3">
          {budget.is_over_budget ? (
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
          )}
          <div>
            <h3 className="text-sm font-bold text-[#1C1917]">
              {budget.is_over_budget
                ? `Over Target Budget by ₹${budget.overrun_amount.toLocaleString('en-IN')}`
                : 'Within Target Budget'}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {budget.is_over_budget
                ? 'Optimize My Budget swaps high-fee stops for affordable alternatives and adjusts travel tier if needed.'
                : `Your ${trip_state.days}-day ${trip_state.destination} itinerary fits comfortably inside ₹${budget.user_budget_inr.toLocaleString('en-IN')}.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOptimizeBudget}
          disabled={isBusy}
          className="px-4 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sliders className="w-4 h-4" />}
          <span>Optimize My Budget</span>
        </button>
      </div>

      {optimization_actions && optimization_actions.length > 0 && (
        <div className="rounded-xl bg-white border border-[#E5DFD3] p-5 space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
            Optimization Log
          </h3>
          {optimization_actions.map((action, idx) => (
            <p key={idx} className="text-xs text-[#1C1917]">
              • {action}
            </p>
          ))}
        </div>
      )}

      {/* Breakdown Bars + Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 rounded-xl bg-white border border-[#E5DFD3] p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#1C1917]">
            Category-Wise Expense Allocation
          </h3>
          <div className="space-y-4">
            {entries.map(([category, amount]) => {
              const pct =
                budget.total_estimated_cost > 0
                  ? ((amount / budget.total_estimated_cost) * 100).toFixed(1)
                  : '0.0';
              const widthPct = Math.max(2, (amount / maxValue) * 100);
              return (
                <div key={category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1C1917]">{category}</span>
                    <span className="font-mono-tabular text-[#57534E]">
                      ₹{amount.toLocaleString('en-IN')} · {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-[#F3EFE7] overflow-hidden">
                    <div
                      className="h-full rounded transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: BAR_COLORS[category] || '#1D4ED8',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl bg-white border border-[#E5DFD3] p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#1C1917]">
            Itemized Estimate
          </h3>
          <div className="divide-y divide-[#E5DFD3] text-sm">
            {entries.map(([category, amount]) => (
              <div key={category} className="py-2.5 flex items-center justify-between">
                <span className="text-[#57534E]">{category}</span>
                <span className="font-mono-tabular font-semibold text-[#1C1917]">
                  ₹{amount.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            <div className="pt-3 flex items-center justify-between font-bold">
              <span className="text-[#1C1917]">Total Estimate</span>
              <span className="font-mono-tabular text-[#1C1917]">
                ₹{budget.total_estimated_cost.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {budget.expensive_attractions.length > 0 && (
            <div className="pt-3 border-t border-[#E5DFD3] space-y-1.5">
              <div className="text-xs font-semibold text-[#78716C]">
                Higher-Fee Attractions Included
              </div>
              {budget.expensive_attractions.map((exp) => (
                <div key={exp.id} className="flex justify-between text-xs">
                  <span className="text-[#1C1917] truncate pr-2">{exp.name}</span>
                  <span className="font-mono-tabular text-[#57534E] shrink-0">
                    ₹{exp.entry_fee_inr}/person
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
