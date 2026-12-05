import React, {useEffect, useState} from 'react';
import {AlertCircle, Check, Compass, Loader2, Sparkles} from 'lucide-react';
import type {DestinationProfile} from '../types';
import {DESTINATION_IMAGES} from '../utils/destinationImages';

interface SmartPlannerProps {
  destinations: DestinationProfile[];
  supportedInterests: string[];
  initialDestination?: string;
  isPlanning: boolean;
  errorMessage: string | null;
  onSubmitPlan: (
    params: {
      destination: string;
      days: number;
      travellers: number;
      budget_inr: number;
      interests: string[];
      travel_style: string;
      pace: string;
      start_date: string | null;
      accessibility_required: boolean;
    },
    autoOptimize: boolean,
  ) => void;
}

const STYLE_OPTIONS = [
  {id: 'Budget', title: 'Budget', desc: 'Modest stays, local transit, casual dining'},
  {id: 'Comfortable', title: 'Comfortable', desc: '3-star stays, private cabs, balanced dining'},
  {id: 'Premium', title: 'Premium', desc: 'Boutique resorts, dedicated transport, curated dining'},
];

const PACE_OPTIONS = [
  {id: 'Relaxed', title: 'Relaxed', desc: 'Up to 3 stops/day, unhurried cadence'},
  {id: 'Balanced', title: 'Balanced', desc: 'Up to 4 stops/day with meal breaks'},
  {id: 'Adventure-focused', title: 'Adventure-focused', desc: 'Up to 5 stops/day, sunrise to dusk'},
];

export const SmartPlanner: React.FC<SmartPlannerProps> = ({
  destinations,
  supportedInterests,
  initialDestination,
  isPlanning,
  errorMessage,
  onSubmitPlan,
}) => {
  const [destination, setDestination] = useState(initialDestination || 'Mysuru');
  const [days, setDays] = useState(2);
  const [travellers, setTravellers] = useState(2);
  const [budgetInr, setBudgetInr] = useState(10000);
  const [startDate, setStartDate] = useState('');
  const [interests, setInterests] = useState<string[]>(['Nature', 'History', 'Culture', 'Food']);
  const [travelStyle, setTravelStyle] = useState('Comfortable');
  const [pace, setPace] = useState('Balanced');
  const [accessibilityRequired, setAccessibilityRequired] = useState(false);
  const [autoOptimize, setAutoOptimize] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (initialDestination) setDestination(initialDestination);
  }, [initialDestination]);

  const activeProfile = destinations.find((d) => d.id === destination) || destinations[0];

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!destination.trim()) {
      setLocalError('Please choose a destination.');
      return;
    }
    if (!Number.isFinite(days) || days < 1 || days > 14) {
      setLocalError('Trip duration must be between 1 and 14 days.');
      return;
    }
    if (!Number.isFinite(travellers) || travellers < 1 || travellers > 20) {
      setLocalError('Number of travellers must be between 1 and 20.');
      return;
    }
    if (!Number.isFinite(budgetInr) || budgetInr < 500) {
      setLocalError('Total budget must be at least ₹500.');
      return;
    }

    onSubmitPlan(
      {
        destination,
        days,
        travellers,
        budget_inr: budgetInr,
        interests,
        travel_style: travelStyle,
        pace,
        start_date: startDate || null,
        accessibility_required: accessibilityRequired,
      },
      autoOptimize,
    );
  };

  const displayError = localError || errorMessage;
  const perPersonDay = Math.round(budgetInr / Math.max(1, days * travellers));

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E5DFD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#78716C]">
          Trip Configuration Studio
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
          Configure Your Intelligent Itinerary
        </h1>
      </div>

      {displayError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-900 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
          <span>{displayError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Editorial Parameter Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl bg-white border border-[#E5DFD3] p-6 sm:p-8 space-y-8"
        >
          {/* Section 01 */}
          <div className="space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              01. Destination & Dates
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tm-dest" className="block text-sm font-semibold text-[#1C1917] mb-1.5">
                  Destination
                </label>
                <select
                  id="tm-dest"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.state})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tm-date" className="block text-sm font-semibold text-[#1C1917] mb-1.5">
                  Start Date (Optional)
                </label>
                <input
                  id="tm-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>
          </div>

          {/* Section 02 */}
          <div className="space-y-4 pt-6 border-t border-[#E5DFD3]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              02. Duration, Travellers & Budget
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="tm-days" className="block text-sm font-semibold text-[#1C1917] mb-1.5">
                  Days (1–14)
                </label>
                <input
                  id="tm-days"
                  type="number"
                  min={1}
                  max={14}
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm font-mono-tabular text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <div>
                <label htmlFor="tm-travellers" className="block text-sm font-semibold text-[#1C1917] mb-1.5">
                  Travellers (1–20)
                </label>
                <input
                  id="tm-travellers"
                  type="number"
                  min={1}
                  max={20}
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm font-mono-tabular text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <div>
                <label htmlFor="tm-budget" className="block text-sm font-semibold text-[#1C1917] mb-1.5">
                  Total Budget (INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#78716C]">
                    ₹
                  </span>
                  <input
                    id="tm-budget"
                    type="number"
                    min={500}
                    step={500}
                    value={budgetInr}
                    onChange={(e) => setBudgetInr(Number(e.target.value))}
                    className="w-full h-11 pl-7 pr-3 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm font-mono-tabular text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 03 */}
          <div className="space-y-4 pt-6 border-t border-[#E5DFD3]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                03. Travel Interests
              </span>
              <span className="text-xs font-mono-tabular text-[#78716C]">
                {interests.length} active
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {supportedInterests.map((interest) => {
                const active = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FBF9F5] text-[#57534E] border-[#D6CFC2] hover:text-[#1C1917]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{interest}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 04 */}
          <div className="space-y-5 pt-6 border-t border-[#E5DFD3]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              04. Travel Style & Pace
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STYLE_OPTIONS.map((opt) => {
                const active = travelStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTravelStyle(opt.id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F3EFE7] border-[#1C1917]'
                        : 'bg-white border-[#E5DFD3] hover:bg-[#FBF9F5]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#1C1917]">{opt.title}</div>
                    <div className="text-xs text-[#57534E] mt-1 leading-snug">{opt.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PACE_OPTIONS.map((opt) => {
                const active = pace === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPace(opt.id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F3EFE7] border-[#1C1917]'
                        : 'bg-white border-[#E5DFD3] hover:bg-[#FBF9F5]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#1C1917]">{opt.title}</div>
                    <div className="text-xs text-[#57534E] mt-1 leading-snug">{opt.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex items-start gap-2.5 text-sm text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={accessibilityRequired}
                  onChange={(e) => setAccessibilityRequired(e.target.checked)}
                  className="mt-1 rounded border-[#D6CFC2]"
                />
                <span>
                  <span className="font-semibold">Prioritize step-free, accessible layouts</span>
                  <span className="block text-xs text-[#57534E]">
                    Favors attractions with paved paths and accessible amenities.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-sm text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoOptimize}
                  onChange={(e) => setAutoOptimize(e.target.checked)}
                  className="mt-1 rounded border-[#D6CFC2]"
                />
                <span>
                  <span className="font-semibold">Auto-optimize budget if cost exceeds target</span>
                  <span className="block text-xs text-[#57534E]">
                    Automatically swaps costly stops and steps down stay tier if needed.
                  </span>
                </span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPlanning}
            className="w-full h-12 px-6 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isPlanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running Utility & Route Engine...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Intelligent Itinerary</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Live Trip Brief Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl bg-white border border-[#E5DFD3] overflow-hidden">
          {activeProfile && (
            <>
              <div className="aspect-[16/10] bg-[#1C1917] overflow-hidden">
                {DESTINATION_IMAGES[activeProfile.id] ? (
                  <img
                    src={DESTINATION_IMAGES[activeProfile.id]}
                    alt={`${activeProfile.name}, ${activeProfile.state}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white">
                    <Compass className="w-8 h-8" />
                  </div>
                )}
              </div>

              <div className="p-6 space-y-5">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[#78716C]">
                    Destination Brief · {activeProfile.state}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#1C1917] mt-0.5">
                    {activeProfile.name}
                  </h2>
                  <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                    {activeProfile.overview}
                  </p>
                </div>

                <dl className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] text-xs">
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-[#78716C]">Best Season</dt>
                    <dd className="font-semibold text-[#1C1917]">{activeProfile.best_season}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-[#78716C]">Configured Scope</dt>
                    <dd className="font-mono-tabular font-semibold text-[#1C1917]">
                      {days} day(s) · {travellers} traveller(s)
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-[#78716C]">Budget Allowance</dt>
                    <dd className="font-mono-tabular font-semibold text-[#1C1917]">
                      ₹{perPersonDay.toLocaleString('en-IN')} / person / day
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-[#78716C]">Mode & Pace</dt>
                    <dd className="font-semibold text-[#1C1917]">
                      {travelStyle} · {pace}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs text-[#57534E] leading-relaxed">
                  Local transit: {activeProfile.local_transport_note}
                </p>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
};
