import React, {useState} from 'react';
import {ArrowRight, ArrowUpRight, Compass, MapPin} from 'lucide-react';
import type {DestinationProfile, NavSection, SavedTripSummary} from '../types';
import {DESTINATION_IMAGES} from '../utils/destinationImages';

interface HomeDashboardProps {
  destinations: DestinationProfile[];
  recentTrips: SavedTripSummary[];
  onStartPlan: (destination?: string) => void;
  onOpenTrip: (tripId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  destinations,
  recentTrips,
  onStartPlan,
  onOpenTrip,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const matchedDestinations = destinations.filter((d) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.state.toLowerCase().includes(q) ||
      d.tagline.toLowerCase().includes(q) ||
      d.suitable_interests.some((i) => i.toLowerCase().includes(q))
    );
  });

  const featuredDest = destinations[featuredIndex] || destinations[0];

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchedDestinations.length > 0) {
      onStartPlan(matchedDestinations[0].id);
    } else {
      onStartPlan();
    }
  };

  return (
    <div className="space-y-16">
      {/* Editorial Two-Column Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pt-2 pb-8 border-b border-[#E5DFD3]">
        <div className="lg:col-span-7 flex flex-col justify-between gap-8 py-2">
          <div className="space-y-5">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#57534E]">
              Think Less. Explore More.
            </p>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight text-[#1C1917] leading-[1.08]"
              style={{textWrap: 'balance'}}
            >
              Where would you like to go next?
            </h1>
            <p className="text-base text-[#57534E] leading-relaxed max-w-xl">
              An explainable travel planning agent that scores attractions against your interests, balances INR budgets, orders stops via Haversine distance, and adapts as your plans evolve.
            </p>

            <form
              onSubmit={handleQuickSubmit}
              className="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-xl"
            >
              <div className="relative flex-1">
                <MapPin className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter Mysuru, Coorg, Ooty, Goa, Bengaluru, Kerala..."
                  aria-label="Search destinations"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-[#D6CFC2] text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <button
                type="submit"
                className="h-12 px-6 rounded-xl bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Plan My Trip</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Quiet Editorial Index Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-[#E5DFD3]">
            <div>
              <div className="text-xs font-mono-tabular text-[#78716C]">01.</div>
              <div className="text-sm font-semibold text-[#1C1917] mt-1">
                Utility-Based Scoring
              </div>
              <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                Weighted scoring across interests, budget fit, duration, and category diversity.
              </p>
            </div>
            <div>
              <div className="text-xs font-mono-tabular text-[#78716C]">02.</div>
              <div className="text-sm font-semibold text-[#1C1917] mt-1">
                Budget & Haversine Route
              </div>
              <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                Swaps costly entries when over target and orders stops by coordinate proximity.
              </p>
            </div>
            <div>
              <div className="text-xs font-mono-tabular text-[#78716C]">03.</div>
              <div className="text-sm font-semibold text-[#1C1917] mt-1">
                Conversational & Voice
              </div>
              <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                Speak or type changes like "My budget is ₹5,000" for instant replanning.
              </p>
            </div>
          </div>
        </div>

        {/* Right Featured Editorial Plate */}
        {featuredDest && (
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div className="flex-1 flex flex-col rounded-2xl bg-white border border-[#E5DFD3] overflow-hidden">
              <div className="relative flex-1 min-h-[260px] bg-[#1C1917] overflow-hidden">
                {!failedImages[featuredDest.id] && DESTINATION_IMAGES[featuredDest.id] ? (
                  <img
                    src={DESTINATION_IMAGES[featuredDest.id]}
                    alt={`${featuredDest.name}, ${featuredDest.state}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({...prev, [featuredDest.id]: true}))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white p-8">
                    <Compass className="w-8 h-8 text-[#93C5FD] mb-2" />
                    <span className="font-display text-xl">{featuredDest.name}</span>
                  </div>
                )}
              </div>

              <div className="p-5 space-y-3 bg-white">
                <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                  <span className="uppercase tracking-wider font-medium">
                    Plate 0{featuredIndex + 1} · {featuredDest.state}
                  </span>
                  <span className="font-mono-tabular">{featuredDest.recommended_days}</span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                      {featuredDest.name}
                    </h2>
                    <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                      {featuredDest.tagline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartPlan(featuredDest.id)}
                    aria-label={`Plan trip to ${featuredDest.name}`}
                    className="h-9 px-3.5 rounded-lg bg-[#F3EFE7] hover:bg-[#1C1917] text-[#1C1917] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                  >
                    <span>Plan</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="pt-2 border-t border-[#E5DFD3] flex flex-wrap gap-1.5">
                  {destinations.map((d, idx) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setFeaturedIndex(idx)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        idx === featuredIndex
                          ? 'bg-[#1C1917] text-white'
                          : 'bg-[#FBF9F5] text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Curated Destinations Atlas */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#78716C]">
              Regional Knowledge Base
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
              Six Curated Indian Circuits
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-semibold text-[#1D4ED8] hover:text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Explore Full Attraction Atlas</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {matchedDestinations.length === 0 ? (
          <div className="rounded-xl bg-white border border-[#E5DFD3] p-8 text-center">
            <p className="text-sm font-semibold text-[#1C1917]">
              No destinations match "{searchQuery}".
            </p>
            <p className="text-xs text-[#57534E] mt-1">
              Try Mysuru, Coorg, Ooty, Goa, Bengaluru, or Kerala.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matchedDestinations.map((dest, idx) => {
              const imgUrl = DESTINATION_IMAGES[dest.id];
              const failed = failedImages[dest.id] || !imgUrl;
              return (
                <article
                  key={dest.id}
                  className="group rounded-xl bg-white border border-[#E5DFD3] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#F3EFE7] overflow-hidden">
                    {!failed ? (
                      <img
                        src={imgUrl}
                        alt={`${dest.name}, ${dest.state}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({...prev, [dest.id]: true}))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#57534E]">
                        <Compass className="w-7 h-7" />
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-[#78716C]">
                        0{idx + 1} · {dest.state} · {dest.best_season}
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#1C1917]">
                        {dest.name}
                      </h3>
                      <p className="text-sm text-[#57534E] leading-relaxed">
                        {dest.tagline}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E5DFD3] flex items-center justify-between gap-2">
                      <span className="text-xs text-[#78716C] font-mono-tabular">
                        {dest.recommended_days}
                      </span>
                      <button
                        type="button"
                        onClick={() => onStartPlan(dest.id)}
                        className="text-xs font-semibold text-[#1C1917] hover:text-[#1D4ED8] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Configure Trip</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Planned Trips Ledger (only if real SQLite history exists) */}
      {recentTrips.length > 0 && (
        <section className="space-y-4 pt-6 border-t border-[#E5DFD3]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
              Recently Saved Journeys
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1C1917] cursor-pointer"
            >
              View All History →
            </button>
          </div>
          <div className="rounded-xl bg-white border border-[#E5DFD3] divide-y divide-[#E5DFD3]">
            {recentTrips.slice(0, 4).map((trip) => (
              <div
                key={trip.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FBF9F5] transition-colors"
              >
                <div>
                  <div className="font-display text-base font-semibold text-[#1C1917]">
                    {trip.title}
                  </div>
                  <div className="text-xs text-[#57534E] font-mono-tabular">
                    {trip.days} day(s) · {trip.travellers} traveller(s) · Est. ₹
                    {trip.total_estimated_cost.toLocaleString('en-IN')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTrip(trip.id)}
                  className="px-3.5 py-1.5 rounded-lg border border-[#D6CFC2] hover:bg-[#1C1917] hover:text-white text-xs font-semibold text-[#1C1917] transition-colors self-start sm:self-auto cursor-pointer"
                >
                  Open Plan
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
