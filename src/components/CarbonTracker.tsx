import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Plus,
  Share2,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import type { CarbonLogEntry, DietType, TransportMode } from '../types';
import { calculateCarbonBreakdown, renderShareCardDataUrl } from '../utils/carbon';

interface CarbonTrackerProps {
  logs: CarbonLogEntry[];
  monthlyGoalKg: number;
  city: string;
  onAddLog: (entry: CarbonLogEntry) => void;
  onDeleteLog: (id: string) => void;
  onUpdateGoal: (goalKg: number) => void;
}

const TRANSPORT_LABELS: Record<TransportMode, string> = {
  walk_bike: 'Walk / Bicycle',
  transit: 'Public Transit',
  ev: 'Electric Vehicle',
  car: 'Gasoline Car',
  flight: 'Regional Flight',
};

const DIET_LABELS: Record<DietType, string> = {
  plant_based: 'Plant-Based',
  balanced: 'Balanced / Flexitarian',
  meat_heavy: 'Meat-Heavy',
};

export const CarbonTracker: React.FC<CarbonTrackerProps> = ({
  logs,
  monthlyGoalKg,
  city,
  onAddLog,
  onDeleteLog,
  onUpdateGoal,
}) => {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [transportMode, setTransportMode] = useState<TransportMode>('transit');
  const [distanceKm, setDistanceKm] = useState<number>(12);
  const [electricityKwh, setElectricityKwh] = useState<number>(9.5);
  const [diet, setDiet] = useState<DietType>('balanced');
  const [recycledItems, setRecycledItems] = useState<number>(4);
  const [note, setNote] = useState('');

  const [hoveredBarId, setHoveredBarId] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareImageUrl, setShareImageUrl] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const previewCalc = useMemo(
    () =>
      calculateCarbonBreakdown({
        transportMode,
        distanceKm,
        electricityKwh,
        diet,
        recycledItems,
      }),
    [transportMode, distanceKm, electricityKwh, diet, recycledItems]
  );

  const sortedLogs = useMemo(
    () => [...logs].sort((a, b) => a.date.localeCompare(b.date)),
    [logs]
  );

  const recentSeven = useMemo(() => sortedLogs.slice(-7), [sortedLogs]);

  const weeklyTotalKg = useMemo(
    () => recentSeven.reduce((sum, l) => sum + l.totalKgCo2, 0),
    [recentSeven]
  );

  const dailyAverageKg = recentSeven.length > 0 ? weeklyTotalKg / recentSeven.length : 0;
  const dailyBudgetKg = monthlyGoalKg / 30;
  const projectedMonthlyKg = dailyAverageKg * 30;

  const totalsBySource = useMemo(() => {
    const sums = recentSeven.reduce(
      (acc, l) => {
        acc.transport += l.breakdown.transport;
        acc.energy += l.breakdown.energy;
        acc.diet += l.breakdown.diet;
        return acc;
      },
      { transport: 0, energy: 0, diet: 0 }
    );
    const total = Math.max(0.1, sums.transport + sums.energy + sums.diet);
    return {
      transportPct: Math.round((sums.transport / total) * 100),
      energyPct: Math.round((sums.energy / total) * 100),
      dietPct: Math.round((sums.diet / total) * 100),
    };
  }, [recentSeven]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry: CarbonLogEntry = {
      id: `log-${Date.now()}`,
      date,
      transportMode,
      distanceKm,
      electricityKwh,
      diet,
      recycledItems,
      totalKgCo2: previewCalc.totalKgCo2,
      breakdown: previewCalc.breakdown,
      note: note.trim() || undefined,
    };
    onAddLog(newEntry);
    setNote('');
  };

  const openShareModal = () => {
    const imgUrl = renderShareCardDataUrl({
      weeklyTotalKg,
      dailyAverageKg,
      monthlyGoalKg,
      projectedMonthlyKg,
      streakDays: logs.length,
      city,
    });
    setShareImageUrl(imgUrl);
    setShareModalOpen(true);
  };

  const shareText = `My Earth Pulse 7-day carbon footprint: ${weeklyTotalKg.toFixed(
    1
  )} kg CO2e (avg ${dailyAverageKg.toFixed(1)} kg/day vs ${monthlyGoalKg} kg monthly goal). Tracking daily habits for a cooler planet via pfearth.blogspot.com.`;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const maxChartKg = Math.max(dailyBudgetKg * 1.3, ...recentSeven.map((l) => l.totalKgCo2), 10);

  return (
    <div className="space-y-8">
      {/* Header + Share Action */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#1B4332]/12 bg-white p-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#74C69D]/15 dark:bg-[#111E18]">
        <div>
          <p className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
            Personal Emissions Accounting
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#111B16] sm:text-3xl dark:text-[#ECF3EE]">
            Carbon Footprint Tracker &amp; Goal Planner
          </h1>
        </div>

        <button
          type="button"
          onClick={openShareModal}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2] whitespace-nowrap shrink-0"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Share Progress
        </button>
      </section>

      {/* Main Split: Habit Logger + Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daily Habit Logger */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-6 lg:col-span-5 dark:border-[#74C69D]/15 dark:bg-[#111E18]"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                Log Daily Habits
              </h2>
              <span className="font-mono-tabular text-sm font-bold text-[#1B4332] dark:text-[#74C69D]">
                Est. {previewCalc.totalKgCo2.toFixed(1)} kg CO2e
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="carbon-date"
                  className="block text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]"
                >
                  Date
                </label>
                <input
                  id="carbon-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 text-sm text-[#111B16] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
                />
              </div>

              <div>
                <label
                  htmlFor="carbon-transport"
                  className="block text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]"
                >
                  Primary Transport
                </label>
                <select
                  id="carbon-transport"
                  value={transportMode}
                  onChange={(e) => setTransportMode(e.target.value as TransportMode)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 text-sm text-[#111B16] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
                >
                  {(Object.keys(TRANSPORT_LABELS) as TransportMode[]).map((mode) => (
                    <option key={mode} value={mode}>
                      {TRANSPORT_LABELS[mode]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="carbon-distance"
                  className="block text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]"
                >
                  Travel Distance (km)
                </label>
                <input
                  id="carbon-distance"
                  type="number"
                  min={0}
                  max={5000}
                  step="0.5"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(Number(e.target.value) || 0)}
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 text-sm text-[#111B16] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
                />
              </div>

              <div>
                <label
                  htmlFor="carbon-electricity"
                  className="block text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]"
                >
                  Home Electricity (kWh)
                </label>
                <input
                  id="carbon-electricity"
                  type="number"
                  min={0}
                  max={250}
                  step="0.5"
                  value={electricityKwh}
                  onChange={(e) => setElectricityKwh(Number(e.target.value) || 0)}
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 text-sm text-[#111B16] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="carbon-diet"
                  className="block text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]"
                >
                  Daily Diet Profile
                </label>
                <select
                  id="carbon-diet"
                  value={diet}
                  onChange={(e) => setDiet(e.target.value as DietType)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 text-sm text-[#111B16] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
                >
                  {(Object.keys(DIET_LABELS) as DietType[]).map((d) => (
                    <option key={d} value={d}>
                      {DIET_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="carbon-recycled"
                  className="block text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]"
                >
                  Recycled / Composted Items
                </label>
                <input
                  id="carbon-recycled"
                  type="number"
                  min={0}
                  max={50}
                  value={recycledItems}
                  onChange={(e) => setRecycledItems(Number(e.target.value) || 0)}
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 text-sm text-[#111B16] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="carbon-note"
                className="block text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]"
              >
                Optional Note
              </label>
              <input
                id="carbon-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Commuted by train, line-dried laundry"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 text-sm text-[#111B16] placeholder-[#6B7F74] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Save Carbon Log
          </button>
        </form>

        {/* Chart & Monthly Goal Panel */}
        <div className="flex flex-col justify-between gap-6 lg:col-span-7">
          {/* KPI & Goal Slider */}
          <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">7-Day Total</p>
                <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#111B16] dark:text-[#ECF3EE]">
                  {weeklyTotalKg.toFixed(1)} kg
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">Daily Average</p>
                <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#111B16] dark:text-[#ECF3EE]">
                  {dailyAverageKg.toFixed(1)} kg
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">Projected 30-Day</p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="font-mono-tabular text-2xl font-bold text-[#1B4332] dark:text-[#74C69D]">
                    {projectedMonthlyKg.toFixed(0)} kg
                  </p>
                  {projectedMonthlyKg <= monthlyGoalKg && (
                    <TrendingDown className="h-4 w-4 text-[#2D6A4F] dark:text-[#74C69D]" />
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-[#1B4332]/10 pt-5 dark:border-[#74C69D]/15">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="monthly-goal-slider"
                  className="text-sm font-semibold text-[#111B16] dark:text-[#ECF3EE]"
                >
                  Monthly Reduction Goal
                </label>
                <span className="font-mono-tabular text-sm font-bold text-[#1B4332] dark:text-[#74C69D]">
                  {monthlyGoalKg} kg / month ({dailyBudgetKg.toFixed(1)} kg/day)
                </span>
              </div>
              <input
                id="monthly-goal-slider"
                type="range"
                min={90}
                max={450}
                step={10}
                value={monthlyGoalKg}
                onChange={(e) => onUpdateGoal(Number(e.target.value))}
                className="mt-3 w-full accent-[#1B4332] dark:accent-[#74C69D]"
              />
            </div>

            {/* Source Breakdown Bar */}
            <div className="mt-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E54] dark:text-[#B7C9BF]">
                <span>Transport {totalsBySource.transportPct}%</span>
                <span>Energy {totalsBySource.energyPct}%</span>
                <span>Diet {totalsBySource.dietPct}%</span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#D8F3DC]/40 dark:bg-[#162720]">
                <div
                  style={{ width: `${totalsBySource.transportPct}%` }}
                  className="bg-[#1B4332] dark:bg-[#74C69D]"
                />
                <div
                  style={{ width: `${totalsBySource.energyPct}%` }}
                  className="bg-[#40916C] dark:bg-[#52B788]"
                />
                <div
                  style={{ width: `${totalsBySource.dietPct}%` }}
                  className="bg-[#95D5B2] dark:bg-[#2D6A4F]"
                />
              </div>
            </div>
          </div>

          {/* Interactive Emissions Bar Chart */}
          <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#111B16] dark:text-[#ECF3EE]">
                Daily CO2e Emissions vs. Target Budget
              </h2>
              <span className="font-mono-tabular text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                Target line: {dailyBudgetKg.toFixed(1)} kg/day
              </span>
            </div>

            {recentSeven.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[#1B4332]/20 p-8 text-center text-sm text-[#4B5E54] dark:border-[#74C69D]/20 dark:text-[#9CB3A6]">
                Log your first daily entry to visualize your emissions trend.
              </div>
            ) : (
              <div className="mt-4 w-full overflow-x-auto">
                <svg
                  viewBox="0 0 640 210"
                  className="h-48 w-full min-w-[420px]"
                  role="img"
                  aria-label="Daily carbon footprint bar chart"
                >
                  {(() => {
                    const baseY = 175;
                    const topY = 20;
                    const chartH = baseY - topY;
                    const targetY = baseY - (dailyBudgetKg / maxChartKg) * chartH;
                    const colWidth = 560 / recentSeven.length;

                    return (
                      <>
                        <line
                          x1="40"
                          y1={baseY}
                          x2="600"
                          y2={baseY}
                          stroke="currentColor"
                          strokeOpacity="0.15"
                        />
                        <line
                          x1="40"
                          y1={targetY}
                          x2="600"
                          y2={targetY}
                          stroke="#D97706"
                          strokeWidth="1.5"
                          strokeDasharray="5 4"
                        />
                        {recentSeven.map((entry, idx) => {
                          const barH = Math.max(8, (entry.totalKgCo2 / maxChartKg) * chartH);
                          const barW = Math.min(44, colWidth * 0.58);
                          const x = 40 + idx * colWidth + (colWidth - barW) / 2;
                          const y = baseY - barH;
                          const overBudget = entry.totalKgCo2 > dailyBudgetKg;
                          const hovered = hoveredBarId === entry.id;

                          return (
                            <g
                              key={entry.id}
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredBarId(entry.id)}
                              onMouseLeave={() => setHoveredBarId(null)}
                              onClick={() => setHoveredBarId(entry.id)}
                            >
                              <rect
                                x={x}
                                y={y}
                                width={barW}
                                height={barH}
                                rx={6}
                                fill={
                                  overBudget
                                    ? hovered
                                      ? '#B45309'
                                      : '#D97706'
                                    : hovered
                                    ? '#1B4332'
                                    : '#52B788'
                                }
                              />
                              <text
                                x={x + barW / 2}
                                y={y - 6}
                                textAnchor="middle"
                                className="fill-[#111B16] text-[10px] font-semibold dark:fill-[#ECF3EE]"
                              >
                                {entry.totalKgCo2.toFixed(1)}
                              </text>
                              <text
                                x={x + barW / 2}
                                y={195}
                                textAnchor="middle"
                                className="fill-[#5C7065] text-[10px] dark:fill-[#9CB3A6]"
                              >
                                {entry.date.slice(5)}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Logged Entries History */}
      <section className="rounded-2xl border border-[#1B4332]/12 bg-white p-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
        <h2 className="text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
          Logged Carbon History
        </h2>
        {sortedLogs.length === 0 ? (
          <p className="mt-3 text-sm text-[#5C7065] dark:text-[#9CB3A6]">No entries logged yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-[#1B4332]/10 dark:divide-[#74C69D]/15">
            {[...sortedLogs].reverse().map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
                    <span className="font-mono-tabular">{entry.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{TRANSPORT_LABELS[entry.transportMode]} ({entry.distanceKm} km)</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.electricityKwh} kWh</span>
                    <span aria-hidden="true">·</span>
                    <span>{DIET_LABELS[entry.diet]}</span>
                  </div>
                  {entry.note && (
                    <p className="mt-1 text-sm text-[#4B5E54] dark:text-[#B7C9BF]">{entry.note}</p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="font-mono-tabular text-base font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {entry.totalKgCo2.toFixed(1)} kg CO2e
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteLog(entry.id)}
                    aria-label={`Delete carbon log from ${entry.date}`}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5C7065] hover:bg-rose-50 hover:text-rose-700 dark:text-[#9CB3A6] dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Share Progress Modal */}
      {shareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-card-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[#1B4332]/15 bg-white p-6 shadow-2xl dark:border-[#74C69D]/20 dark:bg-[#111E18]">
            <div className="flex items-center justify-between gap-4">
              <h3
                id="share-card-title"
                className="text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]"
              >
                Share Your Climate Progress
              </h3>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close share dialog"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#4B5E54] hover:bg-[#D8F3DC]/60 dark:text-[#9CB3A6] dark:hover:bg-[#1B4332]/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {shareImageUrl && (
              <div className="mt-4 overflow-hidden rounded-xl border border-[#1B4332]/15">
                <img
                  src={shareImageUrl}
                  alt="Earth Pulse weekly carbon footprint summary card"
                  referrerPolicy="no-referrer"
                  className="w-full object-cover"
                />
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              {shareImageUrl && (
                <a
                  href={shareImageUrl}
                  download={`earth-pulse-summary-${new Date().toISOString().slice(0, 10)}.png`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download PNG Card
                </a>
              )}

              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#1B4332]/20 bg-[#F8FAF8] px-4 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#D8F3DC] dark:border-[#74C69D]/25 dark:bg-[#162720] dark:text-[#D8F3DC]"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied Summary
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Share Text
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
