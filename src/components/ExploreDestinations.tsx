import React, {useMemo, useState} from 'react';
import {ArrowRight, Compass} from 'lucide-react';
import type {Attraction, DestinationProfile} from '../types';
import {DESTINATION_IMAGES} from '../utils/destinationImages';

interface ExploreDestinationsProps {
  destinations: DestinationProfile[];
  attractions: Attraction[];
  onPlanDestination: (destinationId: string) => void;
}

export const ExploreDestinations: React.FC<ExploreDestinationsProps> = ({
  destinations,
  attractions,
  onPlanDestination,
}) => {
  const [activeDestId, setActiveDestId] = useState(destinations[0]?.id || 'Mysuru');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [imgError, setImgError] = useState(false);

  const activeDest =
    destinations.find((d) => d.id === activeDestId) || destinations[0];

  const destAttractions = useMemo(
    () => attractions.filter((a) => a.destination === activeDest?.id),
    [attractions, activeDest],
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(destAttractions.map((a) => a.category)));
    return ['All', ...unique];
  }, [destAttractions]);

  const filteredAttractions = useMemo(() => {
    if (categoryFilter === 'All') return destAttractions;
    return destAttractions.filter((a) => a.category === categoryFilter);
  }, [destAttractions, categoryFilter]);

  if (!activeDest) return null;

  const imgUrl = DESTINATION_IMAGES[activeDest.id];

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E5DFD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#78716C]">
          Destination Atlas
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
          Explore Destinations
        </h1>
      </div>

      {/* Horizontal Index Tabs */}
      <div className="flex flex-wrap gap-2">
        {destinations.map((dest) => {
          const active = dest.id === activeDest.id;
          return (
            <button
              key={dest.id}
              type="button"
              onClick={() => {
                setActiveDestId(dest.id);
                setCategoryFilter('All');
                setImgError(false);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-white text-[#57534E] border-[#D6CFC2] hover:text-[#1C1917]'
              }`}
            >
              {dest.name}
            </button>
          );
        })}
      </div>

      {/* Editorial Feature Plate */}
      <section className="rounded-xl bg-white border border-[#E5DFD3] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 relative min-h-[240px] bg-[#1C1917]">
          {!imgError && imgUrl ? (
            <img
              src={imgUrl}
              alt={`${activeDest.name}, ${activeDest.state}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white">
              <Compass className="w-8 h-8" />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <div className="text-xs uppercase tracking-wider text-[#78716C]">
              {activeDest.state} · {activeDest.region} · {activeDest.best_season}
            </div>
            <h2 className="font-display text-3xl font-semibold text-[#1C1917]">
              {activeDest.name}
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">{activeDest.overview}</p>
            <p className="text-xs text-[#78716C]">
              Interests: {activeDest.suitable_interests.join(' · ')}
            </p>
            <p className="text-xs text-[#78716C]">
              Transit note: {activeDest.local_transport_note}
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => onPlanDestination(activeDest.id)}
              className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Plan a Trip to {activeDest.name}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Filter & Catalog */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-white border border-[#E5DFD3] text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono-tabular text-[#78716C]">
            {filteredAttractions.length} curated attraction(s)
          </span>
        </div>

        <div className="rounded-xl bg-white border border-[#E5DFD3] divide-y divide-[#E5DFD3]">
          {filteredAttractions.map((attr) => (
            <article
              key={attr.id}
              className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1 max-w-3xl">
                <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                  {attr.name}
                </h3>
                <p className="text-xs text-[#78716C] font-mono-tabular">
                  {attr.category} · {attr.duration_hours} hrs · {attr.best_time_slot} · (
                  {attr.lat.toFixed(3)}, {attr.lon.toFixed(3)})
                </p>
                <p className="text-sm text-[#57534E] leading-relaxed">{attr.description}</p>
                <p className="text-xs text-[#78716C]">
                  Matches: {attr.suitable_interests.join(' · ')}
                </p>
              </div>
              <div className="text-sm font-mono-tabular font-semibold text-[#1C1917] shrink-0">
                {attr.entry_fee_inr === 0 ? 'Free' : `₹${attr.entry_fee_inr}`}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
