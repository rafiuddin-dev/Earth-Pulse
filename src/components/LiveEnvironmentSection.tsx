import React from 'react';
import {Compass, Droplets, LocateFixed, RefreshCw, Sun, Thermometer, Wind} from 'lucide-react';
import {SENTINEL_STATIONS} from '../data/earthData';
import type {EnvironmentTelemetry, SentinelStation} from '../types';

interface LiveEnvironmentSectionProps {
  telemetry: EnvironmentTelemetry | null;
  selectedStation: SentinelStation;
  loading: boolean;
  error: string | null;
  geoMessage: string;
  onSelectStation: (station: SentinelStation) => void;
  onUseCurrentLocation: () => void;
  onRefresh: () => void;
}

function getAqiBadgeStyle(status: EnvironmentTelemetry['aqiStatus']): string {
  switch (status) {
    case 'Good':
      return 'bg-[#E3F1E8] text-[#14532D] border-[#B8DEC5]';
    case 'Moderate':
      return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
    case 'Sensitive':
      return 'bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA]';
    case 'Unhealthy':
      return 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]';
  }
}

export const LiveEnvironmentSection: React.FC<LiveEnvironmentSectionProps> = ({
  telemetry,
  selectedStation,
  loading,
  error,
  geoMessage,
  onSelectStation,
  onUseCurrentLocation,
  onRefresh,
}) => {
  const chartPoints = telemetry?.hourlyTrend || [];
  const aqiValues = chartPoints
    .map((p) => p.usAqi)
    .filter((v): v is number => typeof v === 'number');
  const maxAqi = Math.max(50, ...aqiValues, 10);

  return (
    <section id="live-pulse" className="py-12 md:py-16 border-b border-[#E4E1D8] bg-[#F2F0EA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#DFDDD4]">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#4B6354] mb-2">
              Real-Time Atmospheric &amp; Biome Telemetry
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#132219] tracking-tight">
              Live Environmental Pulse
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onUseCurrentLocation}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <LocateFixed className="w-4 h-4" />
              Use My Location
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F7F6F2] disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 text-[#1B4D3E] ${loading ? 'animate-spin' : ''}`} />
              Refresh Readings
            </button>
          </div>
        </div>

        {/* Station Selector Strip */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
          {SENTINEL_STATIONS.map((station) => {
            const active = selectedStation.id === station.id;
            return (
              <button
                key={station.id}
                type="button"
                onClick={() => onSelectStation(station)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#132219] text-white'
                    : 'bg-white border border-[#DFDDD4] text-[#3B5244] hover:text-[#132219]'
                }`}
              >
                {station.name}
              </button>
            );
          })}
        </div>

        {geoMessage && <p className="mt-2 text-xs text-[#4B6354]">{geoMessage}</p>}

        {error && !telemetry ? (
          <div className="mt-6 rounded-2xl bg-white border border-[#E4E1D8] p-8 text-center">
            <p className="text-base text-[#132219]">{error}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-4 min-h-[44px] px-5 py-2 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium"
            >
              Retry Telemetry
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Primary Air Quality & Atmospheric Card */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E4E1D8] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-[#5D7366]">
                      <Compass className="w-3.5 h-3.5 text-[#1B4D3E]" />
                      <span>
                        {telemetry?.locationLabel || selectedStation.name} ·{' '}
                        {selectedStation.biome}
                      </span>
                    </div>
                    <div className="mt-4 flex items-baseline gap-3">
                      <span className="font-mono text-5xl font-semibold text-[#132219] tabular-nums">
                        {telemetry ? telemetry.usAqi : '--'}
                      </span>
                      <span className="text-sm font-medium text-[#5D7366]">US AQI</span>
                    </div>
                  </div>
                  {telemetry && (
                    <span
                      className={`px-3 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${getAqiBadgeStyle(
                        telemetry.aqiStatus,
                      )}`}
                    >
                      {telemetry.aqiStatus} Air
                    </span>
                  )}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 pt-5 border-t border-[#ECEAE2]">
                  <div>
                    <p className="text-xs text-[#5D7366]">Fine Particulates (PM2.5)</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[#132219] tabular-nums">
                      {telemetry ? `${telemetry.pm25} µg/m³` : '--'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5D7366]">Coarse Dust (PM10)</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[#132219] tabular-nums">
                      {telemetry ? `${telemetry.pm10} µg/m³` : '--'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5D7366]">Ground Ozone (O₃)</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[#132219] tabular-nums">
                      {telemetry ? `${telemetry.ozone} µg/m³` : '--'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5D7366]">Nitrogen Dioxide (NO₂)</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[#132219] tabular-nums">
                      {telemetry ? `${telemetry.no2} µg/m³` : '--'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#ECEAE2] flex items-center justify-between text-xs text-[#5D7366] tabular-nums">
                <span>European AQI: {telemetry ? telemetry.europeanAqi : '--'}</span>
                <span>
                  Updated{' '}
                  {telemetry
                    ? new Date(telemetry.fetchedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '--'}
                </span>
              </div>
            </div>

            {/* Right Column: Weather Grid + 24h Hourly AQI Trend */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-[#E4E1D8] p-4">
                  <div className="flex items-center gap-2 text-xs text-[#5D7366]">
                    <Thermometer className="w-4 h-4 text-[#1B4D3E]" />
                    <span>Temperature</span>
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#132219] tabular-nums">
                    {telemetry ? `${telemetry.temperatureC}°C` : '--'}
                  </p>
                  <p className="mt-1 text-xs text-[#5D7366] tabular-nums">
                    {telemetry ? `Range ${telemetry.dailyMinC}°–${telemetry.dailyMaxC}°` : 'Loading'}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4E1D8] p-4">
                  <div className="flex items-center gap-2 text-xs text-[#5D7366]">
                    <Droplets className="w-4 h-4 text-[#1B4D3E]" />
                    <span>Humidity</span>
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#132219] tabular-nums">
                    {telemetry ? `${telemetry.humidity}%` : '--'}
                  </p>
                  <p className="mt-1 text-xs text-[#5D7366] tabular-nums">
                    {telemetry ? `Rain ${telemetry.precipitationMm} mm` : 'Loading'}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4E1D8] p-4">
                  <div className="flex items-center gap-2 text-xs text-[#5D7366]">
                    <Wind className="w-4 h-4 text-[#1B4D3E]" />
                    <span>Wind Speed</span>
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#132219] tabular-nums">
                    {telemetry ? `${telemetry.windKmh} km/h` : '--'}
                  </p>
                  <p className="mt-1 text-xs text-[#5D7366] tabular-nums">
                    {telemetry ? `Cloud cover ${telemetry.cloudCover}%` : 'Loading'}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-[#E4E1D8] p-4">
                  <div className="flex items-center gap-2 text-xs text-[#5D7366]">
                    <Sun className="w-4 h-4 text-[#1B4D3E]" />
                    <span>UV Index</span>
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#132219] tabular-nums">
                    {telemetry ? telemetry.uvIndex : '--'}
                  </p>
                  <p className="mt-1 text-xs text-[#5D7366]">
                    {telemetry
                      ? telemetry.uvIndex >= 6
                        ? 'High canopy irradiance'
                        : telemetry.uvIndex >= 3
                          ? 'Moderate solar load'
                          : 'Low UV load'
                      : 'Loading'}
                  </p>
                </div>
              </div>

              {/* 24-Hour Air Quality Trend Chart */}
              <div className="bg-white rounded-3xl border border-[#E4E1D8] p-6 flex-1 flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#132219]">
                      24-Hour Air Quality Trajectory (US AQI)
                    </h3>
                    <p className="text-xs text-[#5D7366]">
                      Hourly particulate &amp; ozone index via Open-Meteo Copernicus Atmospheric Service
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#4B6354] tabular-nums">
                    Peak {Math.max(...aqiValues, 0)} AQI
                  </span>
                </div>

                {chartPoints.length > 0 ? (
                  <div className="w-full">
                    <div className="h-32 flex items-end gap-1.5">
                      {chartPoints.map((pt, idx) => {
                        const val = pt.usAqi ?? 0;
                        const pct = Math.max(8, Math.round((val / maxAqi) * 100));
                        const hourLabel = pt.time.slice(11, 13);
                        const barColor =
                          val <= 50
                            ? 'bg-[#1B4D3E]'
                            : val <= 100
                              ? 'bg-[#B45309]'
                              : 'bg-[#B91C1C]';
                        return (
                          <div
                            key={pt.time + idx}
                            className="flex-1 flex flex-col items-center justify-end h-full group"
                            title={`${hourLabel}:00 — ${val} US AQI · ${pt.pm25 ?? '--'} µg/m³ PM2.5`}
                          >
                            <div
                              className={`w-full rounded-t-sm transition-opacity group-hover:opacity-80 ${barColor}`}
                              style={{height: `${pct}%`}}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] font-mono text-[#5D7366] tabular-nums">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>23:00</span>
                    </div>
                  </div>
                ) : (
                  <div className="h-32 rounded-xl bg-[#F7F6F2] flex items-center justify-center text-sm text-[#5D7366]">
                    Loading hourly atmospheric profile...
                  </div>
                )}

                {telemetry && (
                  <p className="mt-4 pt-3 border-t border-[#ECEAE2] text-sm text-[#3B5244]">
                    {telemetry.usAqi > 75
                      ? `Elevated particulates (${telemetry.pm25} µg/m³ PM2.5) detected around ${telemetry.locationLabel}. Prioritize low-emission transit and support urban tree canopy buffers.`
                      : telemetry.humidity < 40 && telemetry.windKmh > 18
                        ? `Low humidity (${telemetry.humidity}%) with brisk winds (${telemetry.windKmh} km/h) elevates dry-brush fire sensitivity. Keep soil mulched and conserve surface water.`
                        : `Healthy atmospheric circulation at ${telemetry.locationLabel} (${telemetry.usAqi} US AQI). Ideal conditions for outdoor stewardship and native planting.`}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
