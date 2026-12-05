import React, {useCallback, useEffect, useState} from 'react';
import {Menu, X} from 'lucide-react';
import type {
  Attraction,
  ChatMessage,
  DestinationProfile,
  NavSection,
  SavedTripSummary,
  TripPlan,
} from './types';
import {BrandMark} from './components/BrandMark';
import {HomeDashboard} from './components/HomeDashboard';
import {SmartPlanner} from './components/SmartPlanner';
import {ItineraryWorkspace} from './components/ItineraryWorkspace';
import {TravelAssistant} from './components/TravelAssistant';
import {ExploreDestinations} from './components/ExploreDestinations';
import {TripHistory} from './components/TripHistory';
import {AboutTripMind} from './components/AboutTripMind';

interface CatalogPayload {
  destinations: DestinationProfile[];
  attractions: Attraction[];
  interests: string[];
}

const TOP_NAV_LINKS: Array<{id: NavSection; label: string}> = [
  {id: 'home', label: 'Home'},
  {id: 'itinerary', label: 'Itinerary'},
  {id: 'assistant', label: 'Assistant'},
  {id: 'explore', label: 'Destinations'},
  {id: 'history', label: 'History'},
];

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hello! I'm TripMind. Plan a trip or ask me to explain attraction choices, reduce your budget, add nature stops, handle rainy weather, or adjust your pace.",
  timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
};

export default function App() {
  const [section, setSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [catalog, setCatalog] = useState<CatalogPayload>({
    destinations: [],
    attractions: [],
    interests: [],
  });
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [activeTrip, setActiveTrip] = useState<TripPlan | null>(null);
  const [prefillDestination, setPrefillDestination] = useState<string | undefined>(undefined);

  const [recentTrips, setRecentTrips] = useState<SavedTripSummary[]>([]);
  const [dbAvailable, setDbAvailable] = useState(true);

  const [isBusy, setIsBusy] = useState(false);
  const [plannerError, setPlannerError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [isSendingChat, setIsSendingChat] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 4000);
  }, []);

  const refreshHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/trips');
      if (!res.ok) return;
      const data = await res.json();
      setRecentTrips(data.trips || []);
      setDbAvailable(Boolean(data.db_available ?? true));
    } catch {
      setDbAvailable(false);
    }
  }, []);

  useEffect(() => {
    async function loadInitial() {
      try {
        const res = await fetch('/api/catalog');
        if (res.ok) {
          const data = await res.json();
          setCatalog({
            destinations: data.destinations || [],
            attractions: data.attractions || [],
            interests: data.interests || [],
          });
        }
      } finally {
        setCatalogLoading(false);
      }
      refreshHistory();
    }
    loadInitial();
  }, [refreshHistory]);

  const navigateTo = (target: NavSection) => {
    setSection(target);
    setMobileMenuOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleStartPlan = (destId?: string) => {
    if (destId) setPrefillDestination(destId);
    setPlannerError(null);
    navigateTo('planner');
  };

  const savePlanToDb = async (plan: TripPlan, tripId?: string): Promise<TripPlan> => {
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({trip_plan: plan, trip_id: tripId || plan.saved_trip_id}),
      });
      if (res.ok) {
        const summary = await res.json();
        await refreshHistory();
        return {...plan, saved_trip_id: summary.id};
      }
    } catch {
      // Keep active session running if DB write fails
    }
    return plan;
  };

  const handleSubmitPlan = async (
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
  ) => {
    setIsBusy(true);
    setPlannerError(null);
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({params, auto_optimize_budget: autoOptimize}),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlannerError(data.error || 'Could not generate itinerary.');
        return;
      }
      const persisted = await savePlanToDb(data);
      setActiveTrip(persisted);
      navigateTo('itinerary');
      showToast(
        `Generated ${persisted.trip_state.days}-day itinerary for ${persisted.trip_state.destination}.`,
      );
    } catch {
      setPlannerError('Unable to reach TripMind server. Please try again.');
    } finally {
      setIsBusy(false);
    }
  };

  const mutateActiveTrip = async (
    endpoint: string,
    body: Record<string, unknown>,
    successMsg: string,
  ) => {
    if (!activeTrip) return;
    setIsBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not update trip.');
        return;
      }
      const persisted = await savePlanToDb(data, activeTrip.saved_trip_id);
      setActiveTrip(persisted);
      showToast(successMsg);
    } catch {
      showToast('Failed to reach TripMind server.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenTrip = async (tripId: string) => {
    setIsBusy(true);
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`);
      if (!res.ok) {
        showToast('Saved trip could not be loaded.');
        return;
      }
      const loaded = await res.json();
      setActiveTrip(loaded);
      navigateTo('itinerary');
    } finally {
      setIsBusy(false);
    }
  };

  const handleReuseTrip = async (tripId: string) => {
    setIsBusy(true);
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`);
      if (!res.ok) return;
      const loaded: TripPlan = await res.json();
      setPrefillDestination(loaded.trip_state.destination);
      navigateTo('planner');
      showToast(`Loaded ${loaded.trip_state.destination} as a starting point.`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    setIsBusy(true);
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`, {method: 'DELETE'});
      if (res.ok) {
        await refreshHistory();
        showToast('Trip removed from history.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleDownloadCsv = async () => {
    if (!activeTrip) return;
    const res = await fetch('/api/export-csv', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({trip_plan: activeTrip}),
    });
    if (!res.ok) {
      showToast('Could not export CSV.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tripmind_${activeTrip.trip_state.destination.toLowerCase()}_${activeTrip.trip_state.days}d.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSendChat = async (text: string) => {
    const nowLabel = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    setMessages((prev) => [
      ...prev,
      {id: `u-${Date.now()}`, role: 'user', content: text, timestamp: nowLabel},
    ]);
    setIsSendingChat(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message: text, trip_plan: activeTrip}),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: data.error || 'I encountered an issue processing that request.',
            timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
          },
        ]);
        return;
      }

      const updatedPlan: TripPlan | null = data.trip_plan || null;
      const tripUpdated = Boolean(data.meta?.trip_updated && updatedPlan);
      if (tripUpdated && updatedPlan) {
        const persisted = await savePlanToDb(updatedPlan, activeTrip?.saved_trip_id);
        setActiveTrip(persisted);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          tripUpdated,
          timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: 'Unable to reach the TripMind assistant right now. Please try again.',
          timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur border-b border-[#E5DFD3]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="cursor-pointer shrink-0"
          >
            <BrandMark />
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {TOP_NAV_LINKS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1C1917] border-[#1D4ED8]'
                      : 'text-[#57534E] border-transparent hover:text-[#1C1917]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleStartPlan()}
              className="px-4 py-2 rounded-lg bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Plan a Trip
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-[#1C1917] hover:bg-[#F3EFE7]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5DFD3] bg-[#FBF9F5] px-5 py-4 flex flex-col gap-2">
            {TOP_NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`text-left px-3 py-2 rounded-lg text-sm font-medium ${
                  section === item.id
                    ? 'bg-[#1C1917] text-white'
                    : 'text-[#57534E] hover:bg-[#F3EFE7]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className={`text-left px-3 py-2 rounded-lg text-sm font-medium ${
                section === 'about'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:bg-[#F3EFE7]'
              }`}
            >
              About TripMind
            </button>
          </div>
        )}
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-40 rounded-xl bg-[#1C1917] text-white text-xs font-medium px-4 py-3 shadow-lg max-w-sm">
          {toast}
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {catalogLoading ? (
          <div className="space-y-6">
            <div className="h-64 rounded-2xl bg-white border border-[#E5DFD3] animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-56 rounded-xl bg-white border border-[#E5DFD3] animate-pulse" />
              <div className="h-56 rounded-xl bg-white border border-[#E5DFD3] animate-pulse" />
              <div className="h-56 rounded-xl bg-white border border-[#E5DFD3] animate-pulse" />
            </div>
          </div>
        ) : (
          <>
            {section === 'home' && (
              <HomeDashboard
                destinations={catalog.destinations}
                recentTrips={recentTrips}
                onStartPlan={handleStartPlan}
                onOpenTrip={handleOpenTrip}
                onNavigate={navigateTo}
              />
            )}

            {section === 'planner' && (
              <SmartPlanner
                destinations={catalog.destinations}
                supportedInterests={catalog.interests}
                initialDestination={prefillDestination}
                isPlanning={isBusy}
                errorMessage={plannerError}
                onSubmitPlan={handleSubmitPlan}
              />
            )}

            {section === 'itinerary' && (
              <ItineraryWorkspace
                tripPlan={activeTrip}
                supportedInterests={catalog.interests}
                isBusy={isBusy}
                onNavigate={navigateTo}
                onRegenerate={() =>
                  activeTrip &&
                  mutateActiveTrip(
                    '/api/plan',
                    {params: activeTrip.trip_state},
                    'Itinerary regenerated.',
                  )
                }
                onReoptimizeRoute={() =>
                  activeTrip &&
                  mutateActiveTrip(
                    '/api/reoptimize-route',
                    {trip_plan: activeTrip},
                    'Route reoptimized using Haversine nearest-neighbour ordering.',
                  )
                }
                onOptimizeBudget={() =>
                  activeTrip &&
                  mutateActiveTrip(
                    '/api/optimize-budget',
                    {trip_plan: activeTrip},
                    'Budget optimization complete.',
                  )
                }
                onUpdateInterests={(interests) =>
                  activeTrip &&
                  mutateActiveTrip(
                    '/api/plan',
                    {params: {...activeTrip.trip_state, interests}},
                    'Updated interests and rebuilt itinerary.',
                  )
                }
                onRemoveAttraction={(attractionId) =>
                  activeTrip &&
                  mutateActiveTrip(
                    '/api/remove-attraction',
                    {trip_plan: activeTrip, attraction_id: attractionId},
                    'Removed attraction and recalculated route & budget.',
                  )
                }
                onAddAttraction={(attractionId) =>
                  activeTrip &&
                  mutateActiveTrip(
                    '/api/add-attraction',
                    {trip_plan: activeTrip, attraction_id: attractionId},
                    'Added attraction and reoptimized route & budget.',
                  )
                }
                onDownloadCsv={handleDownloadCsv}
                onSaveTrip={async () => {
                  if (!activeTrip) return;
                  const persisted = await savePlanToDb(activeTrip, activeTrip.saved_trip_id);
                  setActiveTrip(persisted);
                  showToast('Saved itinerary to Trip History.');
                }}
              />
            )}

            {section === 'assistant' && (
              <TravelAssistant
                messages={messages}
                activeTrip={activeTrip}
                isSending={isSendingChat}
                onSendMessage={handleSendChat}
                onClearChat={() =>
                  setMessages([
                    {
                      id: `clear-${Date.now()}`,
                      role: 'assistant',
                      content: 'Chat cleared. How would you like to refine your trip?',
                      timestamp: new Date().toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                    },
                  ])
                }
                onNavigate={navigateTo}
              />
            )}

            {section === 'explore' && (
              <ExploreDestinations
                destinations={catalog.destinations}
                attractions={catalog.attractions}
                onPlanDestination={(destId) => handleStartPlan(destId)}
              />
            )}

            {section === 'history' && (
              <TripHistory
                trips={recentTrips}
                dbAvailable={dbAvailable}
                isBusy={isBusy}
                onOpenTrip={handleOpenTrip}
                onReuseTrip={handleReuseTrip}
                onDeleteTrip={handleDeleteTrip}
                onNavigate={navigateTo}
              />
            )}

            {section === 'about' && <AboutTripMind />}
          </>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5DFD3] bg-[#FBF9F5]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#78716C]">
          <span>TripMind · Think Less. Explore More.</span>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/api/download-report?format=doc"
              download="TripMind_Project_Report.doc"
              className="font-semibold text-[#1D4ED8] hover:text-[#1C1917] transition-colors"
            >
              Download Project Report (.doc)
            </a>
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              About & PEAS Architecture
            </button>
            <button
              type="button"
              onClick={() => navigateTo('explore')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              Destination Atlas
            </button>
            <button
              type="button"
              onClick={() => navigateTo('assistant')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              Voice & Chat Assistant
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
