import React from 'react';
import {Download} from 'lucide-react';

export const AboutTripMind: React.FC = () => {
  return (
    <article className="max-w-3xl space-y-8">
      <header className="pb-5 border-b border-[#E5DFD3] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#78716C]">
            Technical Monograph
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
            About TripMind
          </h1>
          <p className="text-base text-[#57534E] mt-2 leading-relaxed">
            Think Less. Explore More — A deterministic, utility-based Artificial Intelligence agent for explainable multi-day travel planning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/api/download-report?format=doc"
            download="TripMind_Project_Report.doc"
            className="px-3.5 py-2 rounded-lg bg-[#1C1917] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report (.doc)</span>
          </a>
          <a
            href="/api/download-report?format=md"
            download="TripMind_Project_Report.md"
            className="px-3.5 py-2 rounded-lg bg-white border border-[#D6CFC2] hover:bg-[#F3EFE7] text-[#1C1917] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Markdown (.md)</span>
          </a>
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
          01. Perception → Decision → Optimization → Feedback
        </h2>
        <p className="text-sm text-[#57534E] leading-relaxed">
          TripMind decouples its Python intelligent agent from the presentation layer. Every trip request or conversational refinement passes through input perception, utility scoring across curated destination data, constraint-driven budget optimization, Haversine nearest-neighbour routing, and day-wise scheduling without relying on external paid LLM APIs.
        </p>
      </section>

      <section className="rounded-xl bg-white border border-[#E5DFD3] divide-y divide-[#E5DFD3]">
        <div className="p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
            PEAS Specification
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <div className="font-semibold text-[#1C1917]">Performance</div>
          <div className="sm:col-span-3 text-[#57534E] leading-relaxed">
            Maximize multi-attribute utility across interest fit, INR budget adherence, category variety, and Haversine route compactness.
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <div className="font-semibold text-[#1C1917]">Environment</div>
          <div className="sm:col-span-3 text-[#57534E] leading-relaxed">
            60 curated attractions across Mysuru, Coorg, Ooty, Goa, Bengaluru, and Kerala, paired with user budget, pace, and accessibility constraints.
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <div className="font-semibold text-[#1C1917]">Actuators</div>
          <div className="sm:col-span-3 text-[#57534E] leading-relaxed">
            Attraction selection/replacement, route ordering, Morning/Afternoon/Evening slot assignment, CSV export, and SQLite trip archiving.
          </div>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
          <div className="font-semibold text-[#1C1917]">Sensors</div>
          <div className="sm:col-span-3 text-[#57534E] leading-relaxed">
            Planner form inputs, natural-language chat commands, Web Speech voice recognition transcripts, and direct add/remove controls.
          </div>
        </div>
      </section>

      <section className="space-y-2.5 pt-4 border-t border-[#E5DFD3]">
        <h2 className="font-display text-xl font-semibold text-[#1C1917]">
          Honest Scope & Limitations
        </h2>
        <ul className="text-sm text-[#57534E] space-y-1.5 leading-relaxed">
          <li>• Deterministic rule- and utility-based AI agent (not a trained machine-learning model).</li>
          <li>• All INR costs are illustrative planning estimates, not live hotel or ticket prices.</li>
          <li>• Map routes use straight-line Haversine calculations rather than live road navigation.</li>
          <li>• Voice recognition relies on browser SpeechRecognition support with complete text fallback.</li>
        </ul>
      </section>
    </article>
  );
};
