import React, {useMemo, useState} from 'react';
import {Check, Copy, Download, Plus, RotateCcw, Share2, Trash2, TreePine} from 'lucide-react';
import {QUICK_CARBON_ACTIONS} from '../data/earthData';
import type {CarbonBaseline, CarbonLogEntry} from '../types';

interface CarbonTrackerSectionProps {
  baseline: CarbonBaseline;
  logs: CarbonLogEntry[];
  onUpdateBaseline: (next: CarbonBaseline) => void;
  onAddLog: (entry: Omit<CarbonLogEntry, 'id' | 'date'>) => void;
  onRemoveLog: (id: string) => void;
  onResetLogs: () => void;
}

const COMMUTE_KG_PER_KM: Record<CarbonBaseline['commuteMode'], number> = {
  remote: 0,
  bike_walk: 0,
  transit: 0.065,
  car_ev: 0.055,
  car_petrol: 0.192,
};

const DIET_ANNUAL_TONNES: Record<CarbonBaseline['dietStyle'], number> = {
  omnivore: 2.3,
  flexitarian: 1.7,
  vegetarian: 1.4,
  plant_based: 1.05,
};

export const CarbonTrackerSection: React.FC<CarbonTrackerSectionProps> = ({
  baseline,
  logs,
  onUpdateBaseline,
  onAddLog,
  onRemoveLog,
  onResetLogs,
}) => {
  const [customLabel, setCustomLabel] = useState('');
  const [customKg, setCustomKg] = useState('1.5');
  const [customType, setCustomType] = useState<'reduction' | 'emission'>('reduction');
  const [shareNote, setShareNote] = useState('');

  const metrics = useMemo(() => {
    const commuteAnnualTonnes =
      (baseline.weeklyCommuteKm * 52 * COMMUTE_KG_PER_KM[baseline.commuteMode]) / 1000;
    const dietAnnualTonnes = DIET_ANNUAL_TONNES[baseline.dietStyle];
    const homeBaseTonnes = 1.65 * (1 - baseline.homeRenewablePct / 100) + 0.2;
    const flightAnnualTonnes = baseline.monthlyFlights * 12 * 0.25;
    const baselineTonnesYr =
      commuteAnnualTonnes + dietAnnualTonnes + homeBaseTonnes + flightAnnualTonnes;

    const netLogDeltaKg = logs.reduce((sum, l) => sum + l.deltaKgCo2, 0);
    const totalSavedKg = logs
      .filter((l) => l.deltaKgCo2 < 0)
      .reduce((sum, l) => sum + Math.abs(l.deltaKgCo2), 0);

    // Annualize logged delta gently or subtract net logged reductions from yearly pace
    const adjustedTonnesYr = Math.max(0.4, baselineTonnesYr + netLogDeltaKg / 1000);
    const treesEquivalent = Math.round((adjustedTonnesYr * 1000) / 21.77);
    const vsGlobalAvgPct = Math.round(((4.7 - adjustedTonnesYr) / 4.7) * 100);

    return {
      baselineTonnesYr: Number(baselineTonnesYr.toFixed(2)),
      adjustedTonnesYr: Number(adjustedTonnesYr.toFixed(2)),
      totalSavedKg: Number(totalSavedKg.toFixed(1)),
      treesEquivalent,
      vsGlobalAvgPct,
      breakdown: [
        {label: 'Transport', tonnes: commuteAnnualTonnes + flightAnnualTonnes},
        {label: 'Diet & Food', tonnes: dietAnnualTonnes},
        {label: 'Home Energy', tonnes: homeBaseTonnes},
      ],
    };
  }, [baseline, logs]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(customKg);
    if (!customLabel.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    onAddLog({
      category: customType === 'reduction' ? 'conservation' : 'transport',
      label: customLabel.trim(),
      deltaKgCo2: customType === 'reduction' ? -Math.abs(numeric) : Math.abs(numeric),
    });
    setCustomLabel('');
  };

  const renderProgressCardCanvas = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 600;
    const ctx = canvas.getContext('2d')!;

    // Deep forest botanical background
    ctx.fillStyle = '#132219';
    ctx.fillRect(0, 0, 1080, 600);

    // Subtle botanical border
    ctx.strokeStyle = '#2E6F40';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, 1016, 536);

    ctx.fillStyle = '#D8EBDC';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('EARTH PULSE · PERSONAL CARBON PROGRESS', 72, 92);

    ctx.fillStyle = '#F7F6F2';
    ctx.font = '700 68px serif';
    ctx.fillText(`${metrics.adjustedTonnesYr} t CO2e / yr`, 72, 196);

    ctx.fillStyle = '#A7C4B0';
    ctx.font = '400 26px sans-serif';
    ctx.fillText(
      metrics.vsGlobalAvgPct >= 0
        ? `${metrics.vsGlobalAvgPct}% lower than the 4.7t global annual average`
        : `${Math.abs(metrics.vsGlobalAvgPct)}% above the 4.7t global annual average`,
      72,
      248,
    );

    // Metric boxes
    const stats = [
      {label: 'CO2e Saved via Actions', value: `${metrics.totalSavedKg} kg`},
      {label: 'Actions Logged', value: `${logs.length}`},
      {label: '2030 Paris Target', value: '2.1 t/yr'},
    ];

    stats.forEach((item, idx) => {
      const x = 72 + idx * 320;
      ctx.fillStyle = '#1B3626';
      ctx.fillRect(x, 310, 290, 148);
      ctx.fillStyle = '#9EC2AA';
      ctx.font = '500 20px sans-serif';
      ctx.fillText(item.label, x + 24, 358);
      ctx.fillStyle = '#F7F6F2';
      ctx.font = '700 42px monospace';
      ctx.fillText(item.value, x + 24, 420);
    });

    ctx.fillStyle = '#8FB49B';
    ctx.font = '400 20px sans-serif';
    ctx.fillText('pfearth.blogspot.com · Track your footprint & conserve forests', 72, 526);

    return canvas;
  };

  const buildShareText = () =>
    `My Earth Pulse Carbon Footprint: ${metrics.adjustedTonnesYr} tonnes CO2e/year (${metrics.totalSavedKg} kg CO2e saved across ${logs.length} conservation actions). Explore environmental dispatches and track yours at https://pfearth.blogspot.com`;

  const handleNativeShare = async () => {
    const text = buildShareText();
    try {
      const canvas = renderProgressCardCanvas();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (blob && navigator.share) {
        const file = new File([blob], 'earth-pulse-progress.png', {type: 'image/png'});
        if (navigator.canShare && navigator.canShare({files: [file]})) {
          await navigator.share({
            title: 'My Earth Pulse Carbon Progress',
            text,
            files: [file],
          });
          setShareNote('Progress card shared');
          setTimeout(() => setShareNote(''), 3000);
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({
          title: 'My Earth Pulse Carbon Progress',
          text,
        });
        setShareNote('Progress shared');
        setTimeout(() => setShareNote(''), 3000);
        return;
      }
    } catch {
      // Fallback to copy
    }

    try {
      await navigator.clipboard.writeText(text);
      setShareNote('Summary copied to clipboard');
      setTimeout(() => setShareNote(''), 3000);
    } catch {
      setShareNote('Use Download Card PNG to share');
    }
  };

  const handleDownloadCard = () => {
    const canvas = renderProgressCardCanvas();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'earth-pulse-carbon-progress.png';
    a.click();
    setShareNote('Progress card downloaded');
    setTimeout(() => setShareNote(''), 3000);
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setShareNote('Copied summary text');
      setTimeout(() => setShareNote(''), 2500);
    } catch {
      setShareNote('Clipboard blocked');
    }
  };

  return (
    <section id="footprint" className="py-12 md:py-16 border-b border-[#E4E1D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4E1D8]">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#4B6354] mb-2">
              Personal Stewardship &amp; Progress
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#132219] tracking-tight">
              Carbon Footprint Tracker
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Share2 className="w-4 h-4" />
              Share Progress
            </button>
            <button
              type="button"
              onClick={handleDownloadCard}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-[#1B4D3E]" />
              Download Card (PNG)
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {shareNote ? <Check className="w-4 h-4 text-[#1B4D3E]" /> : <Copy className="w-4 h-4 text-[#1B4D3E]" />}
              {shareNote || 'Copy Summary'}
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#E4E1D8] p-5">
            <p className="text-xs text-[#5D7366]">Estimated Annual Footprint</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#132219] tabular-nums">
              {metrics.adjustedTonnesYr} <span className="text-base font-normal text-[#5D7366]">t/yr</span>
            </p>
            <p className="mt-1 text-xs text-[#4B6354] tabular-nums">
              2030 climate target: 2.1 t/yr
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E1D8] p-5">
            <p className="text-xs text-[#5D7366]">CO₂e Saved via Logged Actions</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#1B4D3E] tabular-nums">
              {metrics.totalSavedKg} <span className="text-base font-normal text-[#5D7366]">kg</span>
            </p>
            <p className="mt-1 text-xs text-[#4B6354] tabular-nums">
              Across {logs.length} tracked entries
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E1D8] p-5">
            <p className="text-xs text-[#5D7366]">vs. Global Average (4.7 t/yr)</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#132219] tabular-nums">
              {metrics.vsGlobalAvgPct >= 0 ? `-${metrics.vsGlobalAvgPct}%` : `+${Math.abs(metrics.vsGlobalAvgPct)}%`}
            </p>
            <p className="mt-1 text-xs text-[#4B6354]">
              {metrics.vsGlobalAvgPct >= 0 ? 'Below global average' : 'Above global average'}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E1D8] p-5">
            <p className="text-xs text-[#5D7366]">Annual Forest Tree Equivalent</p>
            <div className="mt-2 flex items-baseline gap-2">
              <TreePine className="w-5 h-5 text-[#1B4D3E] shrink-0 self-center" />
              <p className="font-mono text-3xl font-semibold text-[#132219] tabular-nums">
                {metrics.treesEquivalent}
              </p>
            </div>
            <p className="mt-1 text-xs text-[#4B6354]">Mature trees needed to balance</p>
          </div>
        </div>

        {/* Main 2-Column Calculator + Logger */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Baseline Profile Controls */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E4E1D8] p-6 space-y-5">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#132219]">
                Lifestyle Baseline Profile
              </h3>
              <p className="mt-1 text-sm text-[#5D7366]">
                Adjust your weekly transport, diet, and home electricity mix.
              </p>
            </div>

            <div>
              <label htmlFor="commute-mode" className="block text-xs font-medium text-[#3B5244] mb-1.5">
                Primary Commute Mode
              </label>
              <select
                id="commute-mode"
                value={baseline.commuteMode}
                onChange={(e) =>
                  onUpdateBaseline({
                    ...baseline,
                    commuteMode: e.target.value as CarbonBaseline['commuteMode'],
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D0C5] bg-[#F7F6F2] text-sm text-[#132219]"
              >
                <option value="bike_walk">Walking or Cycling</option>
                <option value="transit">Public Bus / Rail</option>
                <option value="car_ev">Electric Vehicle</option>
                <option value="car_petrol">Petrol / Diesel Car</option>
                <option value="remote">Work from Home</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-[#3B5244] mb-1.5 tabular-nums">
                <label htmlFor="weekly-km">Weekly Travel Distance</label>
                <span className="font-mono">{baseline.weeklyCommuteKm} km/week</span>
              </div>
              <input
                id="weekly-km"
                type="range"
                min={0}
                max={400}
                step={10}
                value={baseline.weeklyCommuteKm}
                onChange={(e) =>
                  onUpdateBaseline({...baseline, weeklyCommuteKm: Number(e.target.value)})
                }
                className="w-full accent-[#1B4D3E]"
              />
            </div>

            <div>
              <label htmlFor="diet-style" className="block text-xs font-medium text-[#3B5244] mb-1.5">
                Dietary Pattern
              </label>
              <select
                id="diet-style"
                value={baseline.dietStyle}
                onChange={(e) =>
                  onUpdateBaseline({
                    ...baseline,
                    dietStyle: e.target.value as CarbonBaseline['dietStyle'],
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D0C5] bg-[#F7F6F2] text-sm text-[#132219]"
              >
                <option value="omnivore">Regular Meat &amp; Dairy</option>
                <option value="flexitarian">Flexitarian (Low Red Meat)</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="plant_based">100% Plant-Based</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-[#3B5244] mb-1.5 tabular-nums">
                <label htmlFor="renewable-pct">Home Renewable Electricity</label>
                <span className="font-mono">{baseline.homeRenewablePct}%</span>
              </div>
              <input
                id="renewable-pct"
                type="range"
                min={0}
                max={100}
                step={5}
                value={baseline.homeRenewablePct}
                onChange={(e) =>
                  onUpdateBaseline({...baseline, homeRenewablePct: Number(e.target.value)})
                }
                className="w-full accent-[#1B4D3E]"
              />
            </div>

            {/* Category Breakdown Bars */}
            <div className="pt-4 border-t border-[#ECEAE2] space-y-3">
              <p className="text-xs font-medium text-[#5D7366]">Annual Breakdown (tonnes CO₂e)</p>
              {metrics.breakdown.map((item) => {
                const widthPct = Math.min(
                  100,
                  Math.round((item.tonnes / Math.max(metrics.baselineTonnesYr, 0.1)) * 100),
                );
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs text-[#132219] tabular-nums mb-1">
                      <span>{item.label}</span>
                      <span className="font-mono font-medium">{item.tonnes.toFixed(2)} t</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#ECEAE2] overflow-hidden">
                      <div
                        className="h-full bg-[#1B4D3E] rounded-full"
                        style={{width: `${widthPct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Daily Actions + Custom Log + Activity Feed */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E4E1D8] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#132219]">
                    Daily Carbon Log &amp; Action Credits
                  </h3>
                  <p className="mt-1 text-sm text-[#5D7366]">
                    Log sustainable swaps or trips to track real progress over time.
                  </p>
                </div>
                {logs.length > 0 && (
                  <button
                    type="button"
                    onClick={onResetLogs}
                    className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium text-[#5D7366] hover:text-[#132219] hover:bg-[#F0EFEA] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Clear Log
                  </button>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {QUICK_CARBON_ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() =>
                      onAddLog({
                        category: action.category,
                        label: action.label,
                        deltaKgCo2: action.deltaKgCo2,
                      })
                    }
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] hover:bg-[#EAE8E0] text-left flex items-center justify-between gap-3 transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-medium text-[#132219] leading-snug">
                      {action.label}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        action.deltaKgCo2 < 0 ? 'text-[#1B4D3E]' : 'text-[#9A3412]'
                      }`}
                    >
                      {action.deltaKgCo2 > 0 ? `+${action.deltaKgCo2}` : action.deltaKgCo2} kg
                    </span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleCustomSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Custom action (e.g., Composted kitchen waste)"
                  aria-label="Custom carbon action description"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D0C5] text-sm text-[#132219] placeholder:text-[#708578]"
                />
                <select
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value as 'reduction' | 'emission')}
                  aria-label="Action type"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm text-[#132219]"
                >
                  <option value="reduction">Saved (-kg)</option>
                  <option value="emission">Emitted (+kg)</option>
                </select>
                <input
                  type="number"
                  min="0.1"
                  max="500"
                  step="0.1"
                  value={customKg}
                  onChange={(e) => setCustomKg(e.target.value)}
                  aria-label="Kilograms CO2e"
                  className="w-24 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4D0C5] font-mono text-sm text-[#132219] tabular-nums"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#132219] text-white text-sm font-medium hover:bg-[#1B4D3E] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Log
                </button>
              </form>
            </div>

            <div className="mt-6 pt-5 border-t border-[#ECEAE2]">
              <h4 className="text-xs font-medium uppercase tracking-wider text-[#5D7366] mb-3">
                Recent Activity ({logs.length})
              </h4>
              {logs.length === 0 ? (
                <p className="text-sm text-[#5D7366] py-4">
                  No actions logged yet. Tap any quick action above to start tracking your impact.
                </p>
              ) : (
                <ul className="divide-y divide-[#ECEAE2] max-h-60 overflow-y-auto">
                  {logs.map((entry) => (
                    <li
                      key={entry.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#132219] truncate">{entry.label}</p>
                        <p className="text-xs text-[#5D7366] tabular-nums">
                          {entry.date} · {entry.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            entry.deltaKgCo2 < 0 ? 'text-[#1B4D3E]' : 'text-[#9A3412]'
                          }`}
                        >
                          {entry.deltaKgCo2 > 0 ? `+${entry.deltaKgCo2}` : entry.deltaKgCo2} kg CO₂e
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveLog(entry.id)}
                          aria-label={`Remove ${entry.label}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#708578] hover:text-[#991B1B] hover:bg-[#FEE2E2]/50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
