import React, {useMemo, useState} from 'react';
import {Compass, Info, MapPin, Navigation, ZoomIn, ZoomOut} from 'lucide-react';
import type {Attraction, TripPlan} from '../types';

interface RouteMapViewProps {
  tripPlan: TripPlan;
  compact?: boolean;
}

const DAY_COLORS = ['#1D4ED8', '#1C1917', '#15803D', '#B45309', '#6D28D9'];

export const RouteMapView: React.FC<RouteMapViewProps> = ({tripPlan, compact = false}) => {
  const {selected_attractions, route, destination_profile} = tripPlan;
  const [selectedStop, setSelectedStop] = useState<Attraction | null>(
    selected_attractions[0] || null,
  );
  const [zoom, setZoom] = useState(1);

  const projection = useMemo(() => {
    if (selected_attractions.length === 0) {
      return {points: []};
    }
    const lats = selected_attractions.map((a) => a.lat);
    const lons = selected_attractions.map((a) => a.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    const latSpan = Math.max(0.03, maxLat - minLat);
    const lonSpan = Math.max(0.03, maxLon - minLon);
    const padLat = latSpan * 0.22;
    const padLon = lonSpan * 0.22;

    const adjMinLat = minLat - padLat;
    const adjMaxLat = maxLat + padLat;
    const adjMinLon = minLon - padLon;
    const adjMaxLon = maxLon + padLon;

    const width = 800;
    const height = compact ? 360 : 420;

    const points = selected_attractions.map((attr, idx) => {
      const x =
        ((attr.lon - adjMinLon) / (adjMaxLon - adjMinLon)) * (width - 110) + 55;
      const y =
        height -
        (((attr.lat - adjMinLat) / (adjMaxLat - adjMinLat)) * (height - 90) + 45);
      return {attr, x, y, order: attr.visit_order || idx + 1};
    });

    return {points};
  }, [selected_attractions, compact]);

  if (selected_attractions.length === 0) {
    return (
      <div className="rounded-xl bg-white border border-[#E5DFD3] p-8 text-center">
        <MapPin className="w-7 h-7 text-[#78716C] mx-auto mb-2" />
        <p className="text-sm font-semibold text-[#1C1917]">No coordinates to plot</p>
        <p className="text-xs text-[#57534E] mt-1">
          Add an attraction to view Haversine straight-line route ordering.
        </p>
      </div>
    );
  }

  const activePoint = selectedStop
    ? projection.points.find((p) => p.attr.id === selectedStop.id) || projection.points[0]
    : projection.points[0];

  const polylinePoints = projection.points.map((p) => `${p.x},${p.y}`).join(' ');
  const svgHeight = compact ? 360 : 420;

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="rounded-xl bg-[#F3EFE7] border border-[#E5DFD3] px-4 py-3 text-xs text-[#57534E] flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
          <span>
            {route.distance_disclaimer} Total straight-line route:{' '}
            <strong className="font-mono-tabular text-[#1C1917]">
              {route.total_straight_line_km} km
            </strong>{' '}
            (saved{' '}
            <strong className="font-mono-tabular text-[#1C1917]">
              {route.distance_saved_km} km
            </strong>{' '}
            vs unoptimized order).
          </span>
        </div>
      )}

      <div className={compact ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-3 gap-6'}>
        <div
          className={`${
            compact ? '' : 'lg:col-span-2'
          } rounded-xl bg-white border border-[#E5DFD3] overflow-hidden flex flex-col`}
        >
          <div className="px-4 py-3 border-b border-[#E5DFD3] flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#1C1917]">
                {destination_profile.name} Route Atlas
              </h3>
              <p className="text-[11px] text-[#78716C]">
                {route.total_straight_line_km} km straight-line · click any numbered pin
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="p-1.5 rounded-lg border border-[#E5DFD3] hover:bg-[#FBF9F5] text-[#1C1917] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in"
                className="p-1.5 rounded-lg border border-[#E5DFD3] hover:bg-[#FBF9F5] text-[#1C1917] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="px-2 py-1 rounded-lg border border-[#E5DFD3] hover:bg-[#FBF9F5] text-[11px] font-medium text-[#1C1917] cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="relative bg-[#FBF9F5] overflow-auto">
            <svg
              viewBox={`0 0 800 ${svgHeight}`}
              className={`w-full ${compact ? 'h-[260px]' : 'h-[380px]'} select-none`}
              style={{transform: `scale(${zoom})`, transformOrigin: 'center center'}}
            >
              {[80, 160, 240, 320].map((y) => (
                <line
                  key={`h-${y}`}
                  x1="0"
                  y1={y}
                  x2="800"
                  y2={y}
                  stroke="#E5DFD3"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              ))}
              {[160, 320, 480, 640].map((x) => (
                <line
                  key={`v-${x}`}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2={svgHeight}
                  stroke="#E5DFD3"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              ))}

              <g transform="translate(752, 30)">
                <circle r="14" fill="#FFFFFF" stroke="#D6CFC2" />
                <text textAnchor="middle" dy="4" fontSize="10" fontWeight="700" fill="#1C1917">
                  N↑
                </text>
              </g>

              {projection.points.length >= 2 && (
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="2.25"
                  strokeDasharray="6 5"
                  strokeOpacity="0.8"
                />
              )}

              {!compact &&
                projection.points.slice(1).map((pt, i) => {
                  const prev = projection.points[i];
                  const mx = (prev.x + pt.x) / 2;
                  const my = (prev.y + pt.y) / 2;
                  const legKm = pt.attr.leg_straight_km || 0;
                  if (legKm <= 0) return null;
                  return (
                    <g key={`leg-${pt.attr.id}`} transform={`translate(${mx}, ${my})`}>
                      <rect
                        x="-23"
                        y="-9"
                        width="46"
                        height="17"
                        rx="4"
                        fill="#FFFFFF"
                        stroke="#D6CFC2"
                      />
                      <text
                        textAnchor="middle"
                        dy="3"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                        fill="#57534E"
                      >
                        {legKm} km
                      </text>
                    </g>
                  );
                })}

              {projection.points.map((pt) => {
                const dayColor =
                  DAY_COLORS[((pt.attr.day_number || 1) - 1) % DAY_COLORS.length];
                const isSelected = activePoint?.attr.id === pt.attr.id;
                return (
                  <g
                    key={pt.attr.id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    onClick={() => setSelectedStop(pt.attr)}
                    className="cursor-pointer"
                  >
                    {isSelected && <circle r="20" fill="#1D4ED8" fillOpacity="0.16" />}
                    <circle
                      r="13.5"
                      fill={dayColor}
                      stroke={isSelected ? '#1C1917' : '#FFFFFF'}
                      strokeWidth={isSelected ? '2.5' : '2'}
                    />
                    <text
                      textAnchor="middle"
                      dy="4"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#FFFFFF"
                    >
                      {pt.order}
                    </text>
                    <text
                      y="24"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isSelected ? '700' : '600'}
                      fill="#1C1917"
                    >
                      {pt.attr.name.length > 20
                        ? `${pt.attr.name.slice(0, 19)}…`
                        : pt.attr.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="px-4 py-2.5 border-t border-[#E5DFD3] bg-white flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#57534E]">
            <span className="font-semibold text-[#1C1917]">Legend:</span>
            {tripPlan.itinerary.map((dayObj) => (
              <span key={dayObj.day} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{
                    backgroundColor: DAY_COLORS[(dayObj.day - 1) % DAY_COLORS.length],
                  }}
                />
                <span>Day {dayObj.day}</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-[#1D4ED8] inline-block" />
              <span>Haversine straight-line sequence</span>
            </span>
          </div>
        </div>

        {/* Inspector */}
        <div className="rounded-xl bg-white border border-[#E5DFD3] p-5 flex flex-col justify-between gap-4">
          {activePoint && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  Stop #{activePoint.order} · Day {activePoint.attr.day_number || 1}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-[#1C1917]">
                {activePoint.attr.name}
              </h3>
              <p className="text-xs text-[#57534E] leading-relaxed">
                {activePoint.attr.description}
              </p>
              <dl className="pt-2 border-t border-[#E5DFD3] space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Category</dt>
                  <dd className="font-semibold text-[#1C1917]">{activePoint.attr.category}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Duration & Entry</dt>
                  <dd className="font-mono-tabular font-semibold text-[#1C1917]">
                    {activePoint.attr.duration_hours}h · ₹{activePoint.attr.entry_fee_inr}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Coordinates</dt>
                  <dd className="font-mono-tabular text-[#1C1917]">
                    {activePoint.attr.lat.toFixed(4)}, {activePoint.attr.lon.toFixed(4)}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {!compact && (
            <div className="pt-3 border-t border-[#E5DFD3] space-y-1.5 max-h-52 overflow-y-auto">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Sequence ({selected_attractions.length} stops)</span>
              </div>
              {projection.points.map((pt) => {
                const isSelected = activePoint?.attr.id === pt.attr.id;
                return (
                  <button
                    key={pt.attr.id}
                    type="button"
                    onClick={() => setSelectedStop(pt.attr)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F3EFE7] text-[#1C1917] font-semibold'
                        : 'hover:bg-[#FBF9F5] text-[#57534E]'
                    }`}
                  >
                    <span className="truncate pr-2">
                      #{pt.order} {pt.attr.name}
                    </span>
                    <span className="font-mono-tabular text-[11px] shrink-0">
                      D{pt.attr.day_number || 1}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
