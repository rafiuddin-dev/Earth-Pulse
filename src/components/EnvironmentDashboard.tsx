import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Droplets,
  MapPin,
  Search,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { CitySearchResult, EnvironmentData } from '../types';

interface EnvironmentDashboardProps {
  envData: EnvironmentData | null;
  loading: boolean;
  geoError: string | null;
  onRequestGeolocation: () => void;
  onSelectCoordinates: (lat: number, lon: number, city: string, region: string) => void;
}

const PRESET_CITIES: CitySearchResult[] = [
  { id: 1, name: 'Portland', country: 'United States', admin1: 'Oregon', latitude: 45.5152, longitude: -122.6784 },
  { id: 2, name: 'Vancouver', country: 'Canada', admin1: 'British Columbia', latitude: 49.2827, longitude: -123.1207 },
  { id: 3, name: 'Oslo', country: 'Norway', admin1: 'Oslo', latitude: 59.9139, longitude: 10.7522 },
  { id: 4, name: 'Dhaka', country: 'Bangladesh', admin1: 'Dhaka', latitude: 23.8103, longitude: 90.4125 },
  { id: 5, name: 'Tokyo', country: 'Japan', admin1: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
];

function getAqiTone(aqi: number) {
  if (aqi <= 50) {
    return {
      text: 'text-[#1B4332] dark:text-[#74C69D]',
      bg: 'bg-[#D8F3DC] dark:bg-[#1B4332]/60',
      stroke: '#2D6A4F',
      advice: 'Clean air for outdoor exercise, cycling, and forest walks.',
      icon: CheckCircle2,
    };
  }
  if (aqi <= 100) {
    return {
      text: 'text-amber-800 dark:text-amber-300',
      bg: 'bg-amber-100 dark:bg-amber-950/60',
      stroke: '#D97706',
      advice: 'Acceptable air quality; sensitive groups should pace vigorous outdoor effort.',
      icon: AlertTriangle,
    };
  }
  return {
    text: 'text-rose-800 dark:text-rose-300',
    bg: 'bg-rose-100 dark:bg-rose-950/60',
    stroke: '#DC2626',
    advice: 'Elevated particulate pollution; reduce prolonged outdoor exertion and keep windows filtered.',
    icon: AlertTriangle,
  };
}

function formatHour(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return iso.slice(11, 16);
  }
}

export const EnvironmentDashboard: React.FC<EnvironmentDashboardProps> = ({
  envData,
  loading,
  geoError,
  onRequestGeolocation,
  onSelectCoordinates,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CitySearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cityQuery.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/cities?q=${encodeURIComponent(cityQuery.trim())}`);
      const json = (await res.json()) as { results?: CitySearchResult[] };
      setSearchResults(json.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const chartGeometry = useMemo(() => {
    const points = envData?.hourlyAqi || [];
    if (points.length === 0) return { path: '', area: '', dots: [] as Array<{ x: number; y: number; aqi: number; pm25: number; label: string }> };

    const width = 760;
    const height = 210;
    const padX = 36;
    const padY = 24;
    const maxAqi = Math.max(60, ...points.map((p) => p.aqi)) * 1.15;

    const dots = points.map((p, idx) => {
      const x =
        points.length === 1
          ? width / 2
          : padX + (idx / (points.length - 1)) * (width - padX * 2);
      const y = height - padY - (p.aqi / maxAqi) * (height - padY * 2);
      return { x, y, aqi: p.aqi, pm25: p.pm25, label: formatHour(p.time) };
    });

    const path = dots.map((d, i) => `${i === 0 ? 'M' : 'L'} ${d.x.toFixed(1)} ${d.y.toFixed(1)}`).join(' ');
    const area = `${path} L ${dots[dots.length - 1].x.toFixed(1)} ${height - padY} L ${dots[0].x.toFixed(1)} ${height - padY} Z`;

    return { path, area, dots };
  }, [envData]);

  const tone = getAqiTone(envData?.aqi ?? 34);
  const ToneIcon = tone.icon;

  return (
    <div className="space-y-8">
      {/* Top Location & Search Toolbar */}
      <section className="rounded-2xl border border-[#1B4332]/12 bg-white p-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
              {envData?.source === 'live'
                ? 'Live Open-Meteo Atmospheric & Weather Feed'
                : 'Regional Baseline Telemetry (Offline/Fallback)'}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#111B16] sm:text-3xl dark:text-[#ECF3EE]">
              Local Air Quality &amp; Climate Monitor
            </h1>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onRequestGeolocation}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2] whitespace-nowrap shrink-0"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              Use My Location
            </button>

            <form onSubmit={handleCitySearch} className="flex gap-2">
              <div className="relative flex-1 sm:w-60">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5E54] dark:text-[#9CB3A6]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Search city..."
                  aria-label="Search city for air quality"
                  className="min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] pl-9 pr-3 text-sm text-[#111B16] placeholder-[#6B7F74] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE]"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="min-h-[44px] rounded-xl border border-[#1B4332]/20 bg-white px-4 py-2 text-sm font-semibold text-[#1B4332] hover:bg-[#D8F3DC]/60 dark:border-[#74C69D]/25 dark:bg-[#162720] dark:text-[#D8F3DC] whitespace-nowrap shrink-0"
              >
                {searching ? 'Finding...' : 'Search'}
              </button>
            </form>
          </div>
        </div>

        {geoError && (
          <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-300">{geoError}</p>
        )}

        {/* City Search Results */}
        {searchResults.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-[#1B4332]/10 pt-4 dark:border-[#74C69D]/15">
            {searchResults.map((city) => (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  onSelectCoordinates(
                    city.latitude,
                    city.longitude,
                    city.name,
                    [city.admin1, city.country].filter(Boolean).join(', ')
                  );
                  setSearchResults([]);
                  setCityQuery('');
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#1B4332]/15 bg-[#F8FAF8] px-3 py-1.5 text-xs font-medium text-[#111B16] hover:bg-[#D8F3DC] dark:border-[#74C69D]/20 dark:bg-[#162720] dark:text-[#ECF3EE] dark:hover:bg-[#1B4332]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2D6A4F] dark:text-[#74C69D]" />
                {city.name}, {city.country}
              </button>
            ))}
          </div>
        )}

        {/* Quick Cities */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">Quick stations:</span>
          {PRESET_CITIES.map((city) => {
            const active = envData?.city.toLowerCase() === city.name.toLowerCase();
            return (
              <button
                key={city.id}
                type="button"
                onClick={() =>
                  onSelectCoordinates(
                    city.latitude,
                    city.longitude,
                    city.name,
                    [city.admin1, city.country].filter(Boolean).join(', ')
                  )
                }
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1B4332] text-white dark:bg-[#74C69D] dark:text-[#0B1410]'
                    : 'bg-[#D8F3DC]/45 text-[#1B4332] hover:bg-[#D8F3DC] dark:bg-[#162720] dark:text-[#B7C9BF] dark:hover:bg-[#1B4332]'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Telemetry Grid */}
      {loading && !envData ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-64 rounded-2xl border border-[#1B4332]/10 bg-white lg:col-span-5 dark:border-[#74C69D]/15 dark:bg-[#111E18]" />
          <div className="h-64 rounded-2xl border border-[#1B4332]/10 bg-white lg:col-span-7 dark:border-[#74C69D]/15 dark:bg-[#111E18]" />
        </div>
      ) : envData ? (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* AQI Hero Status Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-6 lg:col-span-5 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#111B16] dark:text-[#ECF3EE]">
                      {envData.city}
                    </p>
                    <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">{envData.region}</p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${tone.bg} ${tone.text}`}
                  >
                    <ToneIcon className="h-4 w-4" aria-hidden="true" />
                    <span>{envData.aqiLabel}</span>
                  </div>
                </div>

                <div className="mt-6 flex items-baseline gap-3">
                  <span className="font-mono-tabular text-6xl font-bold tracking-tight text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.aqi}
                  </span>
                  <span className="text-sm font-medium text-[#5C7065] dark:text-[#9CB3A6]">
                    US AQI Index
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#4B5E54] dark:text-[#B7C9BF]">
                  {tone.advice}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#1B4332]/10 pt-5 dark:border-[#74C69D]/15">
                <div>
                  <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">PM2.5 Fine</p>
                  <p className="font-mono-tabular mt-0.5 text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.pm25} µg/m³
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">PM10 Coarse</p>
                  <p className="font-mono-tabular mt-0.5 text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.pm10} µg/m³
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">Ozone (O3)</p>
                  <p className="font-mono-tabular mt-0.5 text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.ozone} µg/m³
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">NO2 Gas</p>
                  <p className="font-mono-tabular mt-0.5 text-lg font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.no2} µg/m³
                  </p>
                </div>
              </div>
            </div>

            {/* Weather Metrics + 12h AQI Chart */}
            <div className="flex flex-col justify-between gap-6 lg:col-span-7">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-4 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
                  <div className="flex items-center gap-2 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                    <Thermometer className="h-4 w-4 text-[#2D6A4F] dark:text-[#74C69D]" />
                    <span>Temperature</span>
                  </div>
                  <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.temperatureC}°C
                  </p>
                  <p className="mt-0.5 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                    {envData.weatherSummary}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-4 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
                  <div className="flex items-center gap-2 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                    <Droplets className="h-4 w-4 text-[#2D6A4F] dark:text-[#74C69D]" />
                    <span>Humidity</span>
                  </div>
                  <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.humidityPercent}%
                  </p>
                  <p className="mt-0.5 text-xs text-[#5C7065] dark:text-[#9CB3A6]">Relative</p>
                </div>

                <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-4 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
                  <div className="flex items-center gap-2 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                    <Sun className="h-4 w-4 text-[#2D6A4F] dark:text-[#74C69D]" />
                    <span>UV Index</span>
                  </div>
                  <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.uvIndex}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                    {envData.uvIndex >= 6 ? 'High protection' : envData.uvIndex >= 3 ? 'Moderate' : 'Low'}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-4 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
                  <div className="flex items-center gap-2 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                    <Wind className="h-4 w-4 text-[#2D6A4F] dark:text-[#74C69D]" />
                    <span>Wind</span>
                  </div>
                  <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#111B16] dark:text-[#ECF3EE]">
                    {envData.windSpeedKmh}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5C7065] dark:text-[#9CB3A6]">km/h</p>
                </div>
              </div>

              {/* Interactive 12-Hour AQI Trend Chart */}
              <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-5 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#111B16] dark:text-[#ECF3EE]">
                      12-Hour Air Quality Trajectory
                    </h2>
                    <p className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                      Hover or tap points to inspect hourly US AQI and PM2.5 density
                    </p>
                  </div>
                  {hoveredIdx !== null && chartGeometry.dots[hoveredIdx] && (
                    <div className="font-mono-tabular text-xs font-semibold text-[#1B4332] dark:text-[#74C69D]">
                      {chartGeometry.dots[hoveredIdx].label} · AQI{' '}
                      {chartGeometry.dots[hoveredIdx].aqi} · PM2.5{' '}
                      {chartGeometry.dots[hoveredIdx].pm25} µg/m³
                    </div>
                  )}
                </div>

                <div className="mt-4 w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 760 210"
                    className="h-48 w-full min-w-[460px]"
                    role="img"
                    aria-label="12-hour Air Quality Index chart"
                  >
                    <defs>
                      <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#74C69D" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#74C69D" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    <line x1="36" y1="186" x2="724" y2="186" stroke="currentColor" strokeOpacity="0.12" />
                    <line x1="36" y1="105" x2="724" y2="105" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4 4" />

                    {chartGeometry.area && <path d={chartGeometry.area} fill="url(#aqiGradient)" />}
                    {chartGeometry.path && (
                      <path
                        d={chartGeometry.path}
                        fill="none"
                        stroke={tone.stroke}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {chartGeometry.dots.map((dot, idx) => (
                      <g key={idx}>
                        <circle
                          cx={dot.x}
                          cy={dot.y}
                          r={hoveredIdx === idx ? 7 : 4.5}
                          fill={hoveredIdx === idx ? '#1B4332' : '#74C69D'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          className="cursor-pointer transition-all"
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          onClick={() => setHoveredIdx(idx)}
                        />
                        {idx % 2 === 0 && (
                          <text
                            x={dot.x}
                            y={204}
                            textAnchor="middle"
                            className="fill-[#5C7065] text-[10px] dark:fill-[#9CB3A6]"
                          >
                            {dot.label}
                          </text>
                        )}
                      </g>
                    ))}
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};
