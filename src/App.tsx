import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Download,
  Footprints,
  Sprout,
  WifiOff,
  X,
} from 'lucide-react';
import {AlertsModal} from './components/AlertsModal';
import {ArticlesSection} from './components/ArticlesSection';
import {CarbonTrackerSection} from './components/CarbonTrackerSection';
import {ConservationTipsSection} from './components/ConservationTipsSection';
import {LiveEnvironmentSection} from './components/LiveEnvironmentSection';
import {ResilientImage} from './components/ResilientImage';
import {EARTH_IMAGES, SENTINEL_STATIONS, type ConservationTip} from './data/earthData';
import {useArticleAlerts} from './hooks/useArticleAlerts';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {usePWAInstall} from './hooks/usePWAInstall';
import type {
  ArticlesResponse,
  CarbonBaseline,
  CarbonLogEntry,
  EarthPulseArticle,
  EnvironmentTelemetry,
  SentinelStation,
} from './types';

const BASELINE_STORAGE_KEY = 'earth_pulse_carbon_baseline_v1';
const LOGS_STORAGE_KEY = 'earth_pulse_carbon_logs_v1';
const COMPLETED_TIPS_KEY = 'earth_pulse_completed_tips_v1';

const DEFAULT_BASELINE: CarbonBaseline = {
  commuteMode: 'transit',
  weeklyCommuteKm: 80,
  dietStyle: 'flexitarian',
  homeRenewablePct: 35,
  monthlyFlights: 0,
};

export default function App() {
  const isOnline = useOnlineStatus();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();

  // Articles state (synced with https://pfearth.blogspot.com)
  const [feedData, setFeedData] = useState<ArticlesResponse | null>(null);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<EarthPulseArticle | null>(null);

  // Live Environmental Telemetry state
  const [selectedStation, setSelectedStation] = useState<SentinelStation>(SENTINEL_STATIONS[0]);
  const [telemetry, setTelemetry] = useState<EnvironmentTelemetry | null>(null);
  const [telemetryLoading, setTelemetryLoading] = useState(true);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState('');

  // Carbon Tracker & Completed Conservation Tips
  const [baseline, setBaseline] = useState<CarbonBaseline>(() => {
    try {
      const saved = localStorage.getItem(BASELINE_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CarbonBaseline;
    } catch {
      // ignore
    }
    return DEFAULT_BASELINE;
  });

  const [logs, setLogs] = useState<CarbonLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOGS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CarbonLogEntry[];
    } catch {
      // ignore
    }
    return [];
  });

  const [completedTipIds, setCompletedTipIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(COMPLETED_TIPS_KEY);
      if (saved) return JSON.parse(saved) as string[];
    } catch {
      // ignore
    }
    return [];
  });

  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'articles' | 'live-pulse' | 'footprint' | 'tips'>(
    'articles',
  );

  const alerts = useArticleAlerts((article) => {
    setSelectedArticle(article);
  });

  const fetchArticles = useCallback(
    async (refresh = false) => {
      setArticlesLoading(true);
      setArticlesError(null);
      try {
        const res = await fetch(`/api/articles${refresh ? '?refresh=1' : ''}`);
        if (!res.ok) throw new Error('Feed sync failed');
        const data = (await res.json()) as ArticlesResponse;
        setFeedData(data);
        alerts.notifyIfNewArticle(data.articles[0]);

        // Deep-link support if opened from notification click (?article=ID)
        const params = new URLSearchParams(window.location.search);
        const articleParam = params.get('article');
        if (articleParam) {
          const matched = data.articles.find((a) => a.id === articleParam);
          if (matched) {
            setSelectedArticle(matched);
            window.history.replaceState({}, '', '/');
          }
        }
      } catch {
        setArticlesError('Unable to reach Earth Pulse feed. Cached stories appear when offline.');
      } finally {
        setArticlesLoading(false);
      }
    },
    [alerts],
  );

  const fetchEnvironment = useCallback(async (station: SentinelStation) => {
    setTelemetryLoading(true);
    setTelemetryError(null);
    try {
      const url = new URL('/api/environment', window.location.origin);
      url.searchParams.set('lat', String(station.lat));
      url.searchParams.set('lon', String(station.lon));
      url.searchParams.set('label', station.name);
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error('Telemetry failed');
      const data = (await res.json()) as EnvironmentTelemetry;
      setTelemetry(data);
    } catch {
      setTelemetryError('Unable to reach live environmental sensors right now.');
    } finally {
      setTelemetryLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchArticles(false);
  }, [fetchArticles]);

  useEffect(() => {
    void fetchEnvironment(selectedStation);
  }, [fetchEnvironment, selectedStation]);

  // Periodic background feed check every 3 minutes while open
  useEffect(() => {
    const timer = setInterval(() => {
      void fetchArticles(true);
    }, 3 * 60 * 1000);
    return () => clearInterval(timer);
  }, [fetchArticles]);

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Location services are unavailable in this browser.');
      return;
    }
    setGeoMessage('Locating nearest atmospheric sensors...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const localStation: SentinelStation = {
          id: 'local-gps',
          name: 'Your Current Location',
          biome: 'Local Watershed',
          region: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        };
        setGeoMessage('');
        setSelectedStation(localStation);
      },
      () => {
        setGeoMessage('Location permission declined. Showing selected forest sentinel station.');
      },
      {timeout: 8000},
    );
  };

  const handleUpdateBaseline = (next: CarbonBaseline) => {
    setBaseline(next);
    try {
      localStorage.setItem(BASELINE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddLog = (entry: Omit<CarbonLogEntry, 'id' | 'date'>) => {
    const nextEntry: CarbonLogEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: new Date().toISOString().slice(0, 10),
    };
    const nextLogs = [nextEntry, ...logs];
    setLogs(nextLogs);
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(nextLogs));
    } catch {
      // ignore
    }
  };

  const handleRemoveLog = (id: string) => {
    const nextLogs = logs.filter((l) => l.id !== id);
    setLogs(nextLogs);
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(nextLogs));
    } catch {
      // ignore
    }
  };

  const handleResetLogs = () => {
    setLogs([]);
    setCompletedTipIds([]);
    try {
      localStorage.removeItem(LOGS_STORAGE_KEY);
      localStorage.removeItem(COMPLETED_TIPS_KEY);
    } catch {
      // ignore
    }
  };

  const handleCompleteTip = (tip: ConservationTip) => {
    if (completedTipIds.includes(tip.id)) return;
    const nextIds = [...completedTipIds, tip.id];
    setCompletedTipIds(nextIds);
    try {
      localStorage.setItem(COMPLETED_TIPS_KEY, JSON.stringify(nextIds));
    } catch {
      // ignore
    }
    handleAddLog({
      category: 'conservation',
      label: tip.title,
      deltaKgCo2: -tip.co2SavedKg,
    });
  };

  const totalSavedKg = useMemo(
    () =>
      Number(
        logs
          .filter((l) => l.deltaKgCo2 < 0)
          .reduce((sum, l) => sum + Math.abs(l.deltaKgCo2), 0)
          .toFixed(1),
      ),
    [logs],
  );

  const navigateToSection = (sectionId: 'articles' | 'live-pulse' | 'footprint' | 'tips') => {
    setActiveTab(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({behavior: 'smooth'});
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col pb-20 md:pb-0">
      {/* Top Bar Contract: Strict 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-[#F7F6F2]/95 backdrop-blur-md border-b border-[#E4E1D8]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-xl font-semibold tracking-tight text-[#132219] whitespace-nowrap shrink-0"
          >
            Earth Pulse
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#3B5244]">
            <a
              href="#articles"
              onClick={() => setActiveTab('articles')}
              className="hover:text-[#132219] transition-colors whitespace-nowrap shrink-0"
            >
              Articles
            </a>
            <a
              href="#live-pulse"
              onClick={() => setActiveTab('live-pulse')}
              className="hover:text-[#132219] transition-colors whitespace-nowrap shrink-0"
            >
              Live Pulse
            </a>
            <a
              href="#footprint"
              onClick={() => setActiveTab('footprint')}
              className="hover:text-[#132219] transition-colors whitespace-nowrap shrink-0"
            >
              Footprint
            </a>
            <a
              href="#tips"
              onClick={() => setActiveTab('tips')}
              className="hover:text-[#132219] transition-colors whitespace-nowrap shrink-0"
            >
              Tips
            </a>
          </nav>

          <div className="shrink-0">
            {isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-xs sm:text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Install App
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAlertsModalOpen(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-xs sm:text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Bell className="w-4 h-4" />
                {isInstalled ? 'Article Alerts' : 'Install & Alerts'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="border-b border-[#E4E1D8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium tracking-wider uppercase text-[#4B6354]">
                  pfearth.blogspot.com · Biodiversity, Climate &amp; Forestry
                </p>
                <h1 className="mt-4 font-serif text-4xl sm:text-5xl font-semibold text-[#132219] leading-[1.12] tracking-tight">
                  The living world, measured in real time and conserved together.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-[#3B5244] leading-relaxed max-w-xl">
                  Earth Pulse connects our ecological research and forest conservation articles with
                  live atmospheric readings, instant new-article alerts on your phone, and a
                  personal carbon footprint tracker.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigateToSection('articles')}
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    Read Latest Dispatches
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertsModalOpen(true)}
                    className="min-h-[48px] px-5 py-3 rounded-xl border border-[#D4D0C5] bg-white text-[#132219] text-sm font-medium hover:bg-[#F0EFEA] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Bell className="w-4 h-4 text-[#1B4D3E]" />
                    Get New Article Alerts
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] lg:min-h-[430px] rounded-3xl overflow-hidden border border-[#E4E1D8] bg-[#ECEAE2]">
                <ResilientImage
                  src={EARTH_IMAGES.heroForest}
                  fallbackSrc={EARTH_IMAGES.forestry}
                  alt="Sunlight filtering through an ancient misty rainforest canopy"
                  className="w-full h-full object-cover lg:absolute lg:inset-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#132219]/80 via-[#132219]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-[#F7F6F2]">
                  <p className="text-xs font-medium tracking-wider uppercase text-[#D8EBDC]">
                    Earth Pulse Edition
                  </p>
                  <p className="mt-1 font-serif text-lg sm:text-xl font-medium">
                    &ldquo;{feedData?.blogSubtitle || "The world you've never seen before"}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Utility Strip */}
            <div className="mt-10 pt-8 border-t border-[#E4E1D8] grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-[#5D7366]">Published Dispatches</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#132219] tabular-nums">
                  {feedData ? feedData.totalResults : '--'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5D7366]">Station Air Quality ({selectedStation.name})</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#132219] tabular-nums">
                  {telemetry ? `${telemetry.usAqi} AQI · ${telemetry.aqiStatus}` : '--'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5D7366]">Your Tracked CO₂e Saved</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#1B4D3E] tabular-nums">
                  {totalSavedKg} kg
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5D7366]">New Article Alerts</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#132219]">
                  {alerts.prefs.enabled && alerts.permission === 'granted' ? 'Enabled' : 'Available'}
                </p>
              </div>
            </div>
          </div>
        </section>

        <ArticlesSection
          articles={feedData?.articles || []}
          categories={feedData?.categories || []}
          blogUrl={feedData?.blogUrl || 'https://pfearth.blogspot.com'}
          syncedAt={feedData?.syncedAt || null}
          loading={articlesLoading}
          error={articlesError}
          selectedArticle={selectedArticle}
          onSelectArticle={setSelectedArticle}
          onRefresh={() => void fetchArticles(true)}
          onOpenAlerts={() => setAlertsModalOpen(true)}
        />

        <LiveEnvironmentSection
          telemetry={telemetry}
          selectedStation={selectedStation}
          loading={telemetryLoading}
          error={telemetryError}
          geoMessage={geoMessage}
          onSelectStation={(station) => {
            setGeoMessage('');
            setSelectedStation(station);
          }}
          onUseCurrentLocation={handleUseCurrentLocation}
          onRefresh={() => void fetchEnvironment(selectedStation)}
        />

        <CarbonTrackerSection
          baseline={baseline}
          logs={logs}
          onUpdateBaseline={handleUpdateBaseline}
          onAddLog={handleAddLog}
          onRemoveLog={handleRemoveLog}
          onResetLogs={handleResetLogs}
        />

        <ConservationTipsSection
          telemetry={telemetry}
          completedTipIds={completedTipIds}
          onCompleteTip={handleCompleteTip}
        />
      </main>

      <footer className="bg-[#132219] text-[#D8EBDC] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-xl font-semibold text-[#F7F6F2]">Earth Pulse</p>
            <p className="mt-1 text-sm text-[#A7C4B0]">
              Environmental awareness, sustainable forestry, and practical conservation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <a
              href="https://pfearth.blogspot.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              pfearth.blogspot.com
            </a>
            <button
              type="button"
              onClick={() => setAlertsModalOpen(true)}
              className="hover:text-white transition-colors"
            >
              Install &amp; Article Alerts
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 backdrop-blur-md border-t border-[#E4E1D8] grid grid-cols-4 items-center"
      >
        <button
          type="button"
          onClick={() => navigateToSection('articles')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'articles' ? 'text-[#1B4D3E]' : 'text-[#5D7366]'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span>Articles</span>
        </button>
        <button
          type="button"
          onClick={() => navigateToSection('live-pulse')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'live-pulse' ? 'text-[#1B4D3E]' : 'text-[#5D7366]'
          }`}
        >
          <Activity className="w-5 h-5" />
          <span>Live Pulse</span>
        </button>
        <button
          type="button"
          onClick={() => navigateToSection('footprint')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'footprint' ? 'text-[#1B4D3E]' : 'text-[#5D7366]'
          }`}
        >
          <Footprints className="w-5 h-5" />
          <span>Footprint</span>
        </button>
        <button
          type="button"
          onClick={() => navigateToSection('tips')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            activeTab === 'tips' ? 'text-[#1B4D3E]' : 'text-[#5D7366]'
          }`}
        >
          <Sprout className="w-5 h-5" />
          <span>Tips</span>
        </button>
      </nav>

      {/* In-App Article Alert Toast */}
      {alerts.latestNotificationBanner && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-[#132219] text-[#F7F6F2] rounded-2xl p-4 shadow-xl border border-[#2E6F40] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#A7C4B0]">New Earth Pulse Article</p>
            <p className="mt-1 font-serif text-base font-semibold line-clamp-2">
              {alerts.latestNotificationBanner.title}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedArticle(alerts.latestNotificationBanner);
                alerts.dismissBanner();
              }}
              className="mt-2 text-xs font-semibold text-[#D8EBDC] underline"
            >
              Read now
            </button>
          </div>
          <button
            type="button"
            onClick={alerts.dismissBanner}
            aria-label="Dismiss article notification"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A7C4B0] hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Offline Connectivity Indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#92400E] px-3.5 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="w-4 h-4" />
          <span>Offline Mode — Viewing cached Earth Pulse content</span>
        </div>
      )}

      <AlertsModal
        open={alertsModalOpen}
        onClose={() => setAlertsModalOpen(false)}
        permission={alerts.permission}
        prefs={alerts.prefs}
        pushRegistered={alerts.pushRegistered}
        statusMessage={alerts.statusMessage}
        availableTopics={feedData?.categories || ['Forestry', 'Wildlife', 'Environment', 'Plants']}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallApp={install}
        onEnableAlerts={alerts.enableAlerts}
        onDisableAlerts={alerts.disableAlerts}
        onUpdateTopics={alerts.updateTopics}
        onSendTestAlert={alerts.sendTestAlert}
        onCheckFeedNow={() => void fetchArticles(true)}
      />
    </div>
  );
}
