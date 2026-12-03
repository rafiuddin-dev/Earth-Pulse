import React, {useMemo, useState} from 'react';
import {CheckCircle2, Circle} from 'lucide-react';
import {CONSERVATION_TIPS, type ConservationTip} from '../data/earthData';
import type {EnvironmentTelemetry} from '../types';

interface ConservationTipsSectionProps {
  telemetry: EnvironmentTelemetry | null;
  completedTipIds: string[];
  onCompleteTip: (tip: ConservationTip) => void;
}

const TIP_CATEGORIES = ['All', 'Forestry', 'Biodiversity', 'Carbon', 'Water'] as const;

export const ConservationTipsSection: React.FC<ConservationTipsSectionProps> = ({
  telemetry,
  completedTipIds,
  onCompleteTip,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const prioritizedTips = useMemo(() => {
    const highAqi = (telemetry?.usAqi ?? 0) > 65;
    const highUv = (telemetry?.uvIndex ?? 0) >= 6;
    const dryWind = (telemetry?.humidity ?? 60) < 42 && (telemetry?.windKmh ?? 0) > 16;

    return CONSERVATION_TIPS.filter(
      (t) => selectedCategory === 'All' || t.category === selectedCategory,
    ).sort((a, b) => {
      const aMatch =
        (a.conditionMatch === 'high_aqi' && highAqi) ||
        (a.conditionMatch === 'high_uv' && highUv) ||
        (a.conditionMatch === 'dry_wind' && dryWind);
      const bMatch =
        (b.conditionMatch === 'high_aqi' && highAqi) ||
        (b.conditionMatch === 'high_uv' && highUv) ||
        (b.conditionMatch === 'dry_wind' && dryWind);
      if (aMatch && !bMatch) return -1;
      if (!aMatch && bMatch) return 1;
      return 0;
    });
  }, [selectedCategory, telemetry]);

  return (
    <section id="tips" className="py-12 md:py-16 bg-[#F2F0EA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#DFDDD4]">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#4B6354] mb-2">
              Practical Stewardship
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#132219] tracking-tight">
              Actionable Conservation Tips
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TIP_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#1B4D3E] text-white'
                    : 'bg-white border border-[#DFDDD4] text-[#3B5244] hover:text-[#132219]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {prioritizedTips.map((tip) => {
            const done = completedTipIds.includes(tip.id);
            const isConditionPriority =
              (tip.conditionMatch === 'high_aqi' && (telemetry?.usAqi ?? 0) > 65) ||
              (tip.conditionMatch === 'high_uv' && (telemetry?.uvIndex ?? 0) >= 6) ||
              (tip.conditionMatch === 'dry_wind' &&
                (telemetry?.humidity ?? 60) < 42 &&
                (telemetry?.windKmh ?? 0) > 16);

            return (
              <article
                key={tip.id}
                className="bg-white rounded-2xl border border-[#E4E1D8] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5D7366] tabular-nums">
                    <span>
                      {tip.category} · {tip.timeRequired} · Saves {tip.co2SavedKg} kg CO₂e
                    </span>
                    {isConditionPriority && (
                      <span className="font-semibold text-[#1B4D3E]">Priority Today</span>
                    )}
                  </div>

                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#132219]">
                    {tip.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#3B5244] leading-relaxed">{tip.summary}</p>

                  <div className="mt-4 pt-4 border-t border-[#ECEAE2] text-sm text-[#132219]">
                    <span className="font-semibold">Next step: </span>
                    {tip.actionStep}
                  </div>
                  <p className="mt-2 text-xs text-[#5D7366]">{tip.impactDetail}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#ECEAE2] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onCompleteTip(tip)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                      done
                        ? 'bg-[#E3F1E8] text-[#14532D]'
                        : 'bg-[#1B4D3E] text-white hover:bg-[#143B2F]'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                    {done ? 'Logged to Footprint' : `Log Action (-${tip.co2SavedKg} kg CO₂e)`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
