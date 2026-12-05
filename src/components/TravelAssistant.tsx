import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {ChatMessage, NavSection, TripPlan} from '../types';

interface TravelAssistantProps {
  messages: ChatMessage[];
  activeTrip: TripPlan | null;
  isSending: boolean;
  onSendMessage: (message: string) => void;
  onClearChat: () => void;
  onNavigate: (section: NavSection) => void;
}

const SUGGESTED_QUESTIONS = [
  'Why did you select these attractions?',
  'Can you reduce my trip budget?',
  'Suggest more nature destinations.',
  'What should I do if it rains?',
  'Can you make my itinerary less hectic?',
  'Replace expensive attractions.',
  'What is the cheapest way to plan this trip?',
];

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: {transcript: string};
  }>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: {error: string}) => void) | null;
  onnomatch: (() => void) | null;
  onend: (() => void) | null;
}

export const TravelAssistant: React.FC<TravelAssistantProps> = ({
  messages,
  activeTrip,
  isSending,
  onSendMessage,
  onClearChat,
  onNavigate,
}) => {
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en-IN');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const gotFinalRef = useRef(false);
  const hadErrorRef = useRef(false);
  const interimRef = useRef('');

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages, isSending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const toggleVoiceInput = async () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setVoiceStatus('Voice capture stopped.');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceStatus(
        'Web Speech recognition is not supported in this browser (try Chrome or Edge), or type your request below.',
      );
      inputRef.current?.focus();
      return;
    }

    // Request microphone access explicitly first so iframe permission prompts trigger cleanly
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({audio: true});
        stream.getTracks().forEach((track) => track.stop());
      } catch (permErr) {
        const errName = permErr instanceof DOMException ? permErr.name : 'PermissionDenied';
        setVoiceStatus(
          errName === 'NotFoundError'
            ? 'No microphone device was detected. Please connect a mic or type your request below.'
            : 'Microphone permission was blocked by the browser or iframe. Allow microphone access in site settings or type below.',
        );
        inputRef.current?.focus();
        return;
      }
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;
      gotFinalRef.current = false;
      hadErrorRef.current = false;
      interimRef.current = '';

      setIsListening(true);
      setVoiceStatus('Listening... speak your question or trip change.');

      rec.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res?.[0]?.transcript || '';
          if (res.isFinal) {
            finalTranscript += text;
          } else {
            interimTranscript += text;
          }
        }

        if (interimTranscript.trim()) {
          interimRef.current = interimTranscript.trim();
          setInput(interimTranscript.trim());
        }

        if (finalTranscript.trim()) {
          const clean = finalTranscript.trim();
          gotFinalRef.current = true;
          interimRef.current = '';
          setInput('');
          setIsListening(false);
          setVoiceStatus(`Recognized: "${clean}"`);
          onSendMessage(clean);
        }
      };

      rec.onnomatch = () => {
        hadErrorRef.current = true;
        setIsListening(false);
        setVoiceStatus('Could not recognize speech clearly. Please try again or type below.');
      };

      rec.onerror = (event) => {
        hadErrorRef.current = true;
        setIsListening(false);
        const errorMap: Record<string, string> = {
          'not-allowed':
            'Microphone permission denied. Enable microphone access in browser settings or type below.',
          'service-not-allowed':
            'Browser speech recognition service is blocked in this environment. Please type your request below.',
          'audio-capture': 'No working microphone found. Check your audio input device.',
          'no-speech': 'No speech was heard. Click the microphone and speak again.',
          network:
            'Browser speech recognition requires network access to the browser speech service. Please type your request below.',
          aborted: 'Voice capture cancelled.',
        };
        setVoiceStatus(
          errorMap[event.error] || `Voice input error (${event.error}). Please type below.`,
        );
      };

      rec.onend = () => {
        setIsListening(false);
        if (!gotFinalRef.current && !hadErrorRef.current) {
          if (interimRef.current) {
            const fallbackText = interimRef.current;
            interimRef.current = '';
            setInput('');
            setVoiceStatus(`Recognized: "${fallbackText}"`);
            onSendMessage(fallbackText);
          } else {
            setVoiceStatus('No speech detected. Click the microphone to try again or type below.');
          }
        }
      };

      rec.start();
    } catch {
      setIsListening(false);
      setVoiceStatus('Unable to start speech recognition in this browser. Please type below.');
    }
  };

  const speakLatestResponse = () => {
    if (!('speechSynthesis' in window)) {
      setVoiceStatus('Speech synthesis is unsupported in this browser.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    if (!latestAssistant) return;

    window.speechSynthesis.cancel();
    const cleaned = latestAssistant.content.replace(/\*\*/g, '').replace(/\n+/g, '. ');
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = language;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E5DFD3] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#78716C]">
            Conversational & Voice Replanning
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
            AI Travel Assistant
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Voice language"
            className="h-9 px-2.5 rounded-lg border border-[#D6CFC2] bg-white text-xs text-[#1C1917]"
          >
            <option value="en-IN">English (India)</option>
            <option value="en-US">English (US)</option>
          </select>
          <button
            type="button"
            onClick={speakLatestResponse}
            className="h-9 px-3 rounded-lg border border-[#D6CFC2] bg-white hover:bg-[#F3EFE7] text-xs font-semibold text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isSpeaking ? 'Stop Audio' : 'Speak Reply'}</span>
          </button>
          <button
            type="button"
            onClick={onClearChat}
            className="h-9 px-3 rounded-lg border border-[#D6CFC2] bg-white hover:bg-[#F3EFE7] text-xs font-semibold text-[#57534E] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {voiceStatus && (
        <div className="rounded-lg bg-[#F3EFE7] border border-[#E5DFD3] px-4 py-2 text-xs text-[#1C1917]">
          {voiceStatus}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Conversation Thread */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-xl bg-white border border-[#E5DFD3] flex flex-col h-[460px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'bg-[#1C1917] text-white'
                          : 'bg-[#FBF9F5] border border-[#E5DFD3] text-[#1C1917]'
                      }`}
                    >
                      <div>{msg.content}</div>
                      <div
                        className={`mt-1.5 text-[11px] flex items-center gap-2 ${
                          isUser ? 'text-stone-300' : 'text-[#78716C]'
                        }`}
                      >
                        <span>{msg.timestamp}</span>
                        {msg.tripUpdated && (
                          <span className="font-semibold text-[#15803D]">
                            · Active plan replanned
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isSending && (
                <div className="flex justify-start">
                  <div className="rounded-xl bg-[#FBF9F5] border border-[#E5DFD3] px-4 py-3 text-xs text-[#57534E] inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                    <span>Updating state and replanning...</span>
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-3.5 border-t border-[#E5DFD3] flex items-center gap-2 bg-white rounded-b-xl"
            >
              <button
                type="button"
                onClick={toggleVoiceInput}
                title={isListening ? 'Stop voice input' : 'Speak your question or trip change'}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'bg-[#FBF9F5] border-[#D6CFC2] text-[#1C1917] hover:bg-[#F3EFE7]'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask why stops were chosen, or say 'My budget is now ₹5,000'..."
                className="flex-1 h-10 px-3.5 rounded-lg border border-[#D6CFC2] bg-[#FBF9F5] text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />

              <button
                type="submit"
                disabled={!input.trim() || isSending}
                className="h-10 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E3A8A] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#78716C]">Suggested Prompts</div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isSending}
                  onClick={() => onSendMessage(q)}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F3EFE7] border border-[#E5DFD3] text-xs font-medium text-[#1C1917] transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Live Active Context Monitor */}
        <aside className="lg:col-span-4 rounded-xl bg-white border border-[#E5DFD3] p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1C1917]">
            Live Trip Context
          </h2>

          {activeTrip ? (
            <>
              <dl className="divide-y divide-[#E5DFD3] text-xs">
                <div className="py-2 flex justify-between">
                  <dt className="text-[#78716C]">Destination</dt>
                  <dd className="font-semibold text-[#1C1917]">
                    {activeTrip.trip_state.destination}
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-[#78716C]">Duration & Group</dt>
                  <dd className="font-mono-tabular font-semibold text-[#1C1917]">
                    {activeTrip.trip_state.days}D · {activeTrip.trip_state.travellers}T
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-[#78716C]">Target Budget</dt>
                  <dd className="font-mono-tabular font-semibold text-[#1C1917]">
                    ₹{activeTrip.trip_state.budget_inr.toLocaleString('en-IN')}
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-[#78716C]">Estimated Cost</dt>
                  <dd
                    className={`font-mono-tabular font-semibold ${
                      activeTrip.budget.is_over_budget ? 'text-red-700' : 'text-[#15803D]'
                    }`}
                  >
                    ₹{activeTrip.budget.total_estimated_cost.toLocaleString('en-IN')}
                  </dd>
                </div>
                <div className="py-2 flex justify-between">
                  <dt className="text-[#78716C]">Pace & Style</dt>
                  <dd className="font-semibold text-[#1C1917]">
                    {activeTrip.trip_state.pace} · {activeTrip.trip_state.travel_style}
                  </dd>
                </div>
                <div className="py-2">
                  <dt className="text-[#78716C] mb-1">Active Interests</dt>
                  <dd className="text-[#1C1917]">
                    {activeTrip.trip_state.interests.join(' · ')}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => onNavigate('itinerary')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#F3EFE7] hover:bg-[#1C1917] text-[#1C1917] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Inspect Updated Itinerary</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="space-y-3 text-xs text-[#57534E]">
              <p className="leading-relaxed">
                No trip loaded yet. You can start directly in chat by saying:
              </p>
              <p className="p-3 rounded-lg bg-[#FBF9F5] border border-[#E5DFD3] text-[#1C1917] italic">
                "Plan a two-day Mysuru trip for two people with ₹8,000."
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#1C1917] text-white text-xs font-semibold cursor-pointer"
              >
                Open Trip Planner
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
