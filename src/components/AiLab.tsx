import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Leaf,
  Send,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import type {
  CarbonLogEntry,
  EcoCoachMessage,
  EcosystemObservationResult,
  EnvironmentData,
} from '../types';

interface AiLabProps {
  envData: EnvironmentData | null;
  carbonLogs: CarbonLogEntry[];
  monthlyGoalKg: number;
}

const QUICK_PROMPTS = [
  'Analyze my weekly carbon footprint and suggest my highest-impact reduction.',
  'Based on today’s air quality and UV index, what outdoor activities are safest?',
  'How can I lower household electricity emissions this month?',
];

export const AiLab: React.FC<AiLabProps> = ({ envData, carbonLogs, monthlyGoalKg }) => {
  const [messages, setMessages] = useState<EcoCoachMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello. I am Earth Pulse Eco-Coach. Ask me anything about reducing your logged carbon footprint, adapting to local air quality, or protecting nearby biodiversity.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Ecosystem Observer state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [fieldNote, setFieldNote] = useState('');
  const [observing, setObserving] = useState(false);
  const [observerError, setObserverError] = useState<string | null>(null);
  const [observation, setObservation] = useState<EcosystemObservationResult | null>(null);

  const sendCoachMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: EcoCoachMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);

    const recentSeven = carbonLogs.slice(-7);
    const weeklyTotalKg = recentSeven.reduce((s, l) => s + l.totalKgCo2, 0);
    const driverSums = recentSeven.reduce(
      (acc, l) => {
        acc.Transport += l.breakdown.transport;
        acc.Energy += l.breakdown.energy;
        acc.Diet += l.breakdown.diet;
        return acc;
      },
      { Transport: 0, Energy: 0, Diet: 0 }
    );
    const topSource = Object.entries(driverSums).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Transport';

    try {
      const res = await fetch('/api/ai/eco-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: updatedHistory.map((m) => ({ role: m.role, text: m.text })),
          carbonContext: {
            weeklyTotalKg,
            monthlyGoalKg,
            topSource,
            recentEntriesCount: recentSeven.length,
          },
          environmentContext: envData
            ? {
                city: envData.city,
                aqi: envData.aqi,
                aqiLabel: envData.aqiLabel,
                pm25: envData.pm25,
                temperatureC: envData.temperatureC,
                uvIndex: envData.uvIndex,
              }
            : undefined,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Unable to reach AI Eco-Coach.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageMime(file.type || 'image/jpeg');
    setObservation(null);
    setObserverError(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeObservation = async () => {
    if (!previewUrl || observing) return;
    setObserving(true);
    setObserverError(null);

    try {
      const res = await fetch('/api/ai/observe-ecosystem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: previewUrl,
          mimeType: imageMime,
          note: fieldNote.trim() || undefined,
        }),
      });

      const data = (await res.json()) as {
        observation?: EcosystemObservationResult;
        error?: string;
      };
      if (!res.ok || !data.observation) {
        throw new Error(data.error || 'Could not analyze observation image.');
      }
      setObservation(data.observation);
    } catch (err) {
      setObserverError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setObserving(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-[#1B4332]/12 bg-white p-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
        <p className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
          Context-Aware Conservation Intelligence
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#111B16] sm:text-3xl dark:text-[#ECF3EE]">
          AI Eco-Coach &amp; Ecosystem Observer
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4B5E54] dark:text-[#B7C9BF]">
          Get tailored emissions advice synced to your carbon logs and{' '}
          {envData ? `${envData.city} (AQI ${envData.aqi})` : 'local air telemetry'}, or upload a
          field photograph for plant, wildlife, and environmental issue assessment.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* AI Eco-Coach Panel */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-6 lg:col-span-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-[#1B4332]/10 pb-4 dark:border-[#74C69D]/15">
              <div>
                <h2 className="text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                  AI Eco-Coach
                </h2>
                <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                  Synced with {carbonLogs.slice(-7).length} recent carbon logs ·{' '}
                  {envData ? `${envData.city} AQI ${envData.aqi}` : 'Local air pending'}
                </p>
              </div>
            </div>

            {/* Quick Prompt Chips */}
            <div className="mt-4 flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendCoachMessage(q)}
                  className="min-h-[38px] rounded-xl bg-[#D8F3DC]/55 px-3 py-1.5 text-left text-xs font-medium text-[#1B4332] transition-colors hover:bg-[#D8F3DC] dark:bg-[#162720] dark:text-[#D8F3DC] dark:hover:bg-[#1B4332]"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Chat Thread */}
            <div className="mt-4 max-h-[360px] space-y-3 overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl p-4 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-8 bg-[#1B4332] text-white dark:bg-[#74C69D] dark:text-[#0B1410]'
                      : 'mr-6 border border-[#1B4332]/10 bg-[#F8FAF8] text-[#111B16] dark:border-[#74C69D]/15 dark:bg-[#162720] dark:text-[#ECF3EE]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  <p
                    className={`mt-1.5 text-[11px] ${
                      msg.role === 'user'
                        ? 'text-white/70 dark:text-[#0B1410]/70'
                        : 'text-[#5C7065] dark:text-[#9CB3A6]'
                    }`}
                  >
                    {msg.role === 'user' ? 'You' : 'Eco-Coach'} · {msg.timestamp}
                  </p>
                </div>
              ))}
              {chatLoading && (
                <div className="mr-6 rounded-2xl border border-[#1B4332]/10 bg-[#F8FAF8] p-4 text-sm text-[#4B5E54] dark:border-[#74C69D]/15 dark:bg-[#162720] dark:text-[#B7C9BF]">
                  Analyzing your environmental data...
                </div>
              )}
            </div>

            {chatError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{chatError}</span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendCoachMessage(chatInput);
            }}
            className="mt-4 flex gap-2 border-t border-[#1B4332]/10 pt-4 dark:border-[#74C69D]/15"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask for personalized sustainability tips..."
              aria-label="Message AI Eco-Coach"
              className="min-h-[44px] flex-1 rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3.5 text-sm text-[#111B16] placeholder-[#6B7F74] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label="Send message"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#1B4332] px-4 text-white transition-colors hover:bg-[#2D6A4F] disabled:opacity-50 dark:bg-[#74C69D] dark:text-[#0B1410]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>

        {/* AI Nature & Ecosystem Observer Panel */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-6 lg:col-span-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
          <div>
            <div className="border-b border-[#1B4332]/10 pb-4 dark:border-[#74C69D]/15">
              <h2 className="text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                AI Nature &amp; Ecosystem Observer
              </h2>
              <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                Upload a photo of a plant, tree, wildlife, or environmental issue for identification
                and stewardship advice
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />

            <div className="mt-4">
              {previewUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] dark:border-[#74C69D]/20 dark:bg-[#162720]">
                  <img
                    src={previewUrl}
                    alt="Uploaded ecosystem observation"
                    referrerPolicy="no-referrer"
                    className="max-h-64 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute right-3 bottom-3 min-h-[40px] rounded-xl bg-black/70 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm hover:bg-black/85"
                  >
                    Change Photo
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[180px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#1B4332]/25 bg-[#F8FAF8] p-6 text-center transition-colors hover:bg-[#D8F3DC]/40 dark:border-[#74C69D]/25 dark:bg-[#162720] dark:hover:bg-[#1B4332]/40"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D8F3DC] text-[#1B4332] dark:bg-[#1B4332] dark:text-[#74C69D]">
                    <Camera className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111B16] dark:text-[#ECF3EE]">
                      Upload or Capture Ecosystem Photo
                    </p>
                    <p className="mt-1 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                      Supports JPG, PNG, and WebP images of flora, fauna, or habitat conditions
                    </p>
                  </div>
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={fieldNote}
                onChange={(e) => setFieldNote(e.target.value)}
                placeholder="Optional field note (e.g. yellowing leaves near creek)"
                aria-label="Field observation note"
                className="min-h-[44px] flex-1 rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3.5 text-sm text-[#111B16] placeholder-[#6B7F74] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
              />
              <button
                type="button"
                onClick={handleAnalyzeObservation}
                disabled={!previewUrl || observing}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2D6A4F] disabled:opacity-50 dark:bg-[#74C69D] dark:text-[#0B1410] whitespace-nowrap shrink-0"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {observing ? 'Analyzing...' : 'Analyze Photo'}
              </button>
            </div>

            {observerError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{observerError}</span>
              </div>
            )}

            {/* Structured Ecological Report */}
            {observation && (
              <div className="mt-5 space-y-4 rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] p-5 dark:border-[#74C69D]/20 dark:bg-[#162720]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
                      {observation.category} · Confidence: {observation.confidence}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                      {observation.speciesOrSubject}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold ${
                      observation.healthStatus === 'Thriving'
                        ? 'bg-[#D8F3DC] text-[#1B4332] dark:bg-[#1B4332] dark:text-[#D8F3DC]'
                        : observation.healthStatus === 'Critical Threat'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                    }`}
                  >
                    {observation.healthStatus === 'Thriving' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : observation.healthStatus === 'Critical Threat' ? (
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {observation.healthStatus}
                  </span>
                </div>

                <p className="text-sm text-[#2C3B33] dark:text-[#D1DFD7]">
                  {observation.ecosystemRole}
                </p>

                {observation.observations.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#4B5E54] dark:text-[#9CB3A6]">
                      Field Indicators
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-[#2C3B33] dark:text-[#D1DFD7]">
                      {observation.observations.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {observation.conservationAdvice.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#1B4332] dark:text-[#74C69D]">
                      Conservation &amp; Stewardship Steps
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-[#2C3B33] dark:text-[#D1DFD7]">
                      {observation.conservationAdvice.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
