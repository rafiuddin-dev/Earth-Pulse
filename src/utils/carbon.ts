import type { CarbonLogEntry, DietType, TransportMode } from '../types';

export const CARBON_LOGS_STORAGE_KEY = 'earth-pulse-carbon-logs-v1';
export const CARBON_GOAL_STORAGE_KEY = 'earth-pulse-carbon-goal-v1';

// Scientifically grounded average emission factors (kg CO2e)
const TRANSPORT_KG_PER_KM: Record<TransportMode, number> = {
  walk_bike: 0,
  transit: 0.068,
  ev: 0.053,
  car: 0.192,
  flight: 0.255,
};

const DIET_DAILY_KG: Record<DietType, number> = {
  plant_based: 2.5,
  balanced: 4.7,
  meat_heavy: 7.4,
};

const ELECTRICITY_KG_PER_KWH = 0.39;
const RECYCLING_CREDIT_PER_ITEM = 0.22;

export function calculateCarbonBreakdown(input: {
  transportMode: TransportMode;
  distanceKm: number;
  electricityKwh: number;
  diet: DietType;
  recycledItems: number;
}) {
  const transport = Number((Math.max(0, input.distanceKm) * TRANSPORT_KG_PER_KM[input.transportMode]).toFixed(2));
  const energy = Number((Math.max(0, input.electricityKwh) * ELECTRICITY_KG_PER_KWH).toFixed(2));
  const diet = DIET_DAILY_KG[input.diet];
  const recyclingCredit = Number(
    Math.min(3.5, Math.max(0, input.recycledItems) * RECYCLING_CREDIT_PER_ITEM).toFixed(2)
  );

  const totalKgCo2 = Number(Math.max(0.4, transport + energy + diet - recyclingCredit).toFixed(2));
  return {
    totalKgCo2,
    breakdown: {
      transport,
      energy,
      diet,
      recyclingCredit,
    },
  };
}

export function getSeedCarbonLogs(): CarbonLogEntry[] {
  const today = new Date();
  const samples: Array<{
    daysAgo: number;
    transportMode: TransportMode;
    distanceKm: number;
    electricityKwh: number;
    diet: DietType;
    recycledItems: number;
    note: string;
  }> = [
    { daysAgo: 6, transportMode: 'car', distanceKm: 24, electricityKwh: 11.5, diet: 'balanced', recycledItems: 3, note: 'Weekday commute' },
    { daysAgo: 5, transportMode: 'transit', distanceKm: 18, electricityKwh: 9.8, diet: 'plant_based', recycledItems: 4, note: 'Light rail + compost' },
    { daysAgo: 4, transportMode: 'walk_bike', distanceKm: 9, electricityKwh: 8.6, diet: 'plant_based', recycledItems: 5, note: 'Bike errands' },
    { daysAgo: 3, transportMode: 'ev', distanceKm: 20, electricityKwh: 10.2, diet: 'balanced', recycledItems: 3, note: 'Shared ride' },
    { daysAgo: 2, transportMode: 'transit', distanceKm: 14, electricityKwh: 9.0, diet: 'plant_based', recycledItems: 6, note: 'Market & glass recycling' },
    { daysAgo: 1, transportMode: 'walk_bike', distanceKm: 7, electricityKwh: 8.2, diet: 'balanced', recycledItems: 4, note: 'Park trail walk' },
  ];

  return samples.map((s, index) => {
    const d = new Date(today);
    d.setDate(today.getDate() - s.daysAgo);
    const date = d.toISOString().slice(0, 10);
    const calc = calculateCarbonBreakdown(s);
    return {
      id: `seed-${index + 1}`,
      date,
      transportMode: s.transportMode,
      distanceKm: s.distanceKm,
      electricityKwh: s.electricityKwh,
      diet: s.diet,
      recycledItems: s.recycledItems,
      totalKgCo2: calc.totalKgCo2,
      breakdown: calc.breakdown,
      note: s.note,
    };
  });
}

export function loadCarbonLogs(): CarbonLogEntry[] {
  try {
    const raw = localStorage.getItem(CARBON_LOGS_STORAGE_KEY);
    if (!raw) {
      const seed = getSeedCarbonLogs();
      localStorage.setItem(CARBON_LOGS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as CarbonLogEntry[];
    return Array.isArray(parsed) ? parsed : getSeedCarbonLogs();
  } catch {
    return getSeedCarbonLogs();
  }
}

export function saveCarbonLogs(logs: CarbonLogEntry[]) {
  try {
    localStorage.setItem(CARBON_LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadMonthlyGoal(): number {
  try {
    const raw = localStorage.getItem(CARBON_GOAL_STORAGE_KEY);
    const n = Number(raw);
    return n > 20 ? n : 240;
  } catch {
    return 240;
  }
}

export function saveMonthlyGoal(goalKg: number) {
  try {
    localStorage.setItem(CARBON_GOAL_STORAGE_KEY, String(goalKg));
  } catch {
    // ignore
  }
}

export function renderShareCardDataUrl(params: {
  weeklyTotalKg: number;
  dailyAverageKg: number;
  monthlyGoalKg: number;
  projectedMonthlyKg: number;
  streakDays: number;
  city: string;
}): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep forest background
  ctx.fillStyle = '#1B4332';
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle decorative sage arc
  ctx.strokeStyle = 'rgba(116, 198, 157, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1030, 120, 320, 0, Math.PI * 2);
  ctx.stroke();

  // Brand header
  ctx.fillStyle = '#D8F3DC';
  ctx.font = '700 32px sans-serif';
  ctx.fillText('Earth Pulse', 72, 88);

  ctx.fillStyle = '#74C69D';
  ctx.font = '500 22px sans-serif';
  ctx.fillText('Personal Climate & Carbon Summary', 72, 126);

  // Divider
  ctx.fillStyle = 'rgba(216, 243, 220, 0.2)';
  ctx.fillRect(72, 160, 1056, 2);

  // Main metric
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 88px sans-serif';
  ctx.fillText(`${params.weeklyTotalKg.toFixed(1)} kg CO2e`, 72, 285);

  ctx.fillStyle = '#B7E4C7';
  ctx.font = '500 26px sans-serif';
  ctx.fillText('7-Day Logged Footprint', 72, 332);

  // 3 stat boxes
  const stats = [
    { label: 'Daily Average', value: `${params.dailyAverageKg.toFixed(1)} kg` },
    { label: 'Monthly Target', value: `${params.monthlyGoalKg} kg` },
    { label: 'Projected Month', value: `${params.projectedMonthlyKg.toFixed(0)} kg` },
  ];

  stats.forEach((stat, idx) => {
    const x = 72 + idx * 360;
    const y = 395;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, y, 330, 130);

    ctx.fillStyle = '#95D5B2';
    ctx.font = '500 20px sans-serif';
    ctx.fillText(stat.label, x + 28, y + 46);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 40px sans-serif';
    ctx.fillText(stat.value, x + 28, y + 100);
  });

  // Footer
  ctx.fillStyle = '#74C69D';
  ctx.font = '500 20px sans-serif';
  ctx.fillText(
    `Location: ${params.city}  |  ${params.streakDays} logged days  |  pfearth.blogspot.com`,
    72,
    578
  );

  return canvas.toDataURL('image/png');
}
