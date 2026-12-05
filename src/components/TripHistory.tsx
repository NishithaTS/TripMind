import React from 'react';
import {AlertCircle, Copy, FolderOpen, History, Trash2} from 'lucide-react';
import type {NavSection, SavedTripSummary} from '../types';

interface TripHistoryProps {
  trips: SavedTripSummary[];
  dbAvailable: boolean;
  isBusy: boolean;
  onOpenTrip: (tripId: string) => void;
  onReuseTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export const TripHistory: React.FC<TripHistoryProps> = ({
  trips,
  dbAvailable,
  isBusy,
  onOpenTrip,
  onReuseTrip,
  onDeleteTrip,
  onNavigate,
}) => {
  return (
    <div className="max-w-4xl space-y-6">
      <div className="pb-5 border-b border-[#E5DFD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#78716C]">
          SQLite Archive
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
          Trip History
        </h1>
      </div>

      {!dbAvailable ? (
        <div className="rounded-xl bg-red-50 border border-red-200 p-6 flex items-start gap-3 text-sm text-red-900">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">SQLite persistence is currently unavailable.</p>
            <p className="text-xs mt-1">
              Active session planning continues to work, though saved history cannot be written to disk right now.
            </p>
          </div>
        </div>
      ) : trips.length === 0 ? (
        <div className="rounded-xl bg-white border border-[#E5DFD3] p-12 text-center space-y-3">
          <History className="w-8 h-8 text-[#1D4ED8] mx-auto" />
          <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
            No Saved Trips Yet
          </h2>
          <p className="text-sm text-[#57534E] max-w-md mx-auto">
            Create an itinerary in the Trip Configuration Studio and it will be archived here for reopening or reuse.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="mt-2 px-5 py-2.5 rounded-lg bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Plan Your First Trip
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-[#E5DFD3] divide-y divide-[#E5DFD3]">
          {trips.map((trip) => (
            <div
              key={trip.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                  {trip.title}
                </h2>
                <p className="text-xs text-[#57534E] font-mono-tabular">
                  {trip.destination} · {trip.days}D · {trip.travellers}T · {trip.pace} · Target ₹
                  {trip.budget_inr.toLocaleString('en-IN')} · Est. ₹
                  {trip.total_estimated_cost.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-[#78716C]">
                  Updated {new Date(trip.updated_at).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onOpenTrip(trip.id)}
                  className="px-3.5 py-2 rounded-lg bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Open</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onReuseTrip(trip.id)}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-[#1C1917] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Reuse</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDeleteTrip(trip.id)}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:border-red-200 hover:bg-red-50 text-[#57534E] hover:text-red-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
