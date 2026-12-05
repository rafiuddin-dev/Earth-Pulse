import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CloudSun, Footprints, Moon, Sparkles, Sun } from 'lucide-react';
import { BlogSection } from './components/BlogSection';
import { EnvironmentDashboard } from './components/EnvironmentDashboard';
import { CarbonTracker } from './components/CarbonTracker';
import { AiLab } from './components/AiLab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useTheme } from './hooks/useTheme';
import type { BlogArticle, CarbonLogEntry, EnvironmentData } from './types';
import {
  loadCarbonLogs,
  loadMonthlyGoal,
  saveCarbonLogs,
  saveMonthlyGoal,
} from './utils/carbon';
import {
  getLastSeenPostId,
  getSavedPushPreference,
  isPushSupported,
  requestPushPermission,
  saveLastSeenPostId,
  savePushPreference,
  triggerServiceWorkerNotification,
} from './utils/notifications';

type ActiveTab = 'dispatches' | 'air' | 'carbon' | 'ai';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dispatches');
  const { theme, toggleTheme } = useTheme();

  // Blog Feed state
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [blogLoading, setBlogLoading] = useState(true);
  const [feedSource, setFeedSource] = useState<'live' | 'fallback'>('live');
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => getSavedPushPreference());
  const [pushToast, setPushToast] = useState<string | null>(null);

  // Environmental Telemetry state
  const [envData, setEnvData] = useState<EnvironmentData | null>(null);
  const [envLoading, setEnvLoading] = useState(true);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Carbon Logs & Goal state
  const [carbonLogs, setCarbonLogs] = useState<CarbonLogEntry[]>(() => loadCarbonLogs());
  const [monthlyGoalKg, setMonthlyGoalKg] = useState<number>(() => loadMonthlyGoal());

  const showToast = (msg: string) => {
    setPushToast(msg);
    setTimeout(() => setPushToast(null), 4000);
  };

  const fetchBlogPosts = useCallback(
    async (simulateTestAlert = false) => {
      setBlogLoading(true);
      try {
        const res = await fetch('/api/blog/posts');
        const data = (await res.json()) as {
          source?: 'live' | 'fallback';
          articles?: BlogArticle[];
        };
        const fetched = data.articles || [];
        setArticles(fetched);
        setFeedSource(data.source === 'live' ? 'live' : 'fallback');

        if (fetched.length > 0) {
          const latest = fetched[0];
          const lastSeen = getLastSeenPostId();

          if (pushEnabled && (simulateTestAlert || (lastSeen && lastSeen !== latest.id))) {
            await triggerServiceWorkerNotification({
              title: `New on PF Earth: ${latest.title}`,
              body: latest.excerpt,
              url: latest.url,
              tag: latest.id,
            });
            showToast(`Push alert sent for "${latest.title}"`);
          } else if (simulateTestAlert) {
            showToast('Feed synced with PF Earth.');
          }
          saveLastSeenPostId(latest.id);
        }
      } catch {
        // Offline cached data remains if previously loaded
      } finally {
        setBlogLoading(false);
      }
    },
    [pushEnabled]
  );

  const fetchEnvironment = useCallback(
    async (lat: number, lon: number, city: string, region: string) => {
      setEnvLoading(true);
      try {
        const res = await fetch(
          `/api/environment?lat=${lat}&lon=${lon}&city=${encodeURIComponent(
            city
          )}&region=${encodeURIComponent(region)}`
        );
        const data = (await res.json()) as EnvironmentData;
        setEnvData(data);
        localStorage.setItem('earth-pulse-last-env', JSON.stringify(data));
      } catch {
        const cached = localStorage.getItem('earth-pulse-last-env');
        if (cached) {
          setEnvData(JSON.parse(cached) as EnvironmentData);
        }
      } finally {
        setEnvLoading(false);
      }
    },
    []
  );

  const requestGeolocation = useCallback(() => {
    setGeoError(null);
    if (!('geolocation' in navigator)) {
      setGeoError('Geolocation is unavailable in this browser; showing default station.');
      fetchEnvironment(45.5152, -122.6784, 'Portland', 'Oregon, US');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchEnvironment(
          Number(pos.coords.latitude.toFixed(4)),
          Number(pos.coords.longitude.toFixed(4)),
          'Your Location',
          `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`
        );
      },
      () => {
        setGeoError('Location permission declined — showing Portland station. Search any city above.');
        fetchEnvironment(45.5152, -122.6784, 'Portland', 'Oregon, US');
      },
      { timeout: 6000 }
    );
  }, [fetchEnvironment]);

  useEffect(() => {
    fetchBlogPosts(false);
    // Load default regional environmental data immediately; user can tap "Use My Location" anytime
    fetchEnvironment(45.5152, -122.6784, 'Portland', 'Oregon, US');
  }, [fetchBlogPosts, fetchEnvironment]);

  // Poll Blogger feed every 5 minutes when push alerts are active
  useEffect(() => {
    if (!pushEnabled) return;
    const interval = setInterval(() => {
      fetchBlogPosts(false);
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [pushEnabled, fetchBlogPosts]);

  const handleTogglePush = async () => {
    if (!isPushSupported()) {
      showToast('Browser notifications are not supported on this device.');
      return;
    }
    if (pushEnabled) {
      savePushPreference(false);
      setPushEnabled(false);
      showToast('Article push alerts paused.');
      return;
    }
    const perm = await requestPushPermission();
    if (perm === 'granted') {
      setPushEnabled(true);
      const latest = articles[0];
      if (latest) {
        await triggerServiceWorkerNotification({
          title: 'Earth Pulse Alerts Enabled',
          body: `Latest PF Earth dispatch: ${latest.title}`,
          url: latest.url,
          tag: 'earth-pulse-welcome',
        });
      }
      showToast('Push notifications enabled for new PF Earth posts.');
    } else {
      showToast('Notification permission was blocked by browser settings.');
    }
  };

  const handleAddCarbonLog = (entry: CarbonLogEntry) => {
    const next = [...carbonLogs, entry];
    setCarbonLogs(next);
    saveCarbonLogs(next);
    showToast(`Logged ${entry.totalKgCo2.toFixed(1)} kg CO2e for ${entry.date}`);
  };

  const handleDeleteCarbonLog = (id: string) => {
    const next = carbonLogs.filter((l) => l.id !== id);
    setCarbonLogs(next);
    saveCarbonLogs(next);
  };

  const handleUpdateGoal = (goalKg: number) => {
    setMonthlyGoalKg(goalKg);
    saveMonthlyGoal(goalKg);
  };

  const weeklyCarbonKg = carbonLogs
    .slice(-7)
    .reduce((sum, entry) => sum + entry.totalKgCo2, 0);

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#111B16] transition-colors dark:bg-[#0B1410] dark:text-[#ECF3EE]">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1B4332]/10 bg-white/90 backdrop-blur-md dark:border-[#74C69D]/15 dark:bg-[#0E1A14]/90">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dispatches')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 dark:text-[#ECF3EE]"
          >
            <img
              src="/assets/aistudio/apple-icon-180x180_a2709aa3.png"
              alt="Earth Pulse logo"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full bg-white object-contain p-0.5"
            />
            <span className="font-display">Earth Pulse</span>
          </button>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5E54] dark:text-[#A3B8AD]"
          >
            <button
              type="button"
              onClick={() => setActiveTab('dispatches')}
              className={`min-h-[40px] border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'dispatches'
                  ? 'border-[#1B4332] text-[#1B4332] font-semibold dark:border-[#74C69D] dark:text-[#ECF3EE]'
                  : 'border-transparent hover:text-[#111B16] dark:hover:text-[#ECF3EE]'
              }`}
            >
              Dispatches
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('air')}
              className={`min-h-[40px] border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'air'
                  ? 'border-[#1B4332] text-[#1B4332] font-semibold dark:border-[#74C69D] dark:text-[#ECF3EE]'
                  : 'border-transparent hover:text-[#111B16] dark:hover:text-[#ECF3EE]'
              }`}
            >
              Air &amp; Weather
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('carbon')}
              className={`min-h-[40px] border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'carbon'
                  ? 'border-[#1B4332] text-[#1B4332] font-semibold dark:border-[#74C69D] dark:text-[#ECF3EE]'
                  : 'border-transparent hover:text-[#111B16] dark:hover:text-[#ECF3EE]'
              }`}
            >
              Carbon Log
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className={`min-h-[40px] border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'ai'
                  ? 'border-[#1B4332] text-[#1B4332] font-semibold dark:border-[#74C69D] dark:text-[#ECF3EE]'
                  : 'border-transparent hover:text-[#111B16] dark:hover:text-[#ECF3EE]'
              }`}
            >
              Eco-Coach AI
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton
              fallbackAction={() => setActiveTab('carbon')}
              fallbackLabel="Log Footprint"
            />
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-14 lg:px-8 lg:pt-8">
        {activeTab === 'dispatches' && (
          <BlogSection
            articles={articles}
            loading={blogLoading}
            feedSource={feedSource}
            envData={envData}
            weeklyCarbonKg={weeklyCarbonKg}
            monthlyGoalKg={monthlyGoalKg}
            pushEnabled={pushEnabled}
            pushSupported={isPushSupported()}
            theme={theme}
            onToggleTheme={toggleTheme}
            onTogglePush={handleTogglePush}
            onRefreshFeed={fetchBlogPosts}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'air' && (
          <EnvironmentDashboard
            envData={envData}
            loading={envLoading}
            geoError={geoError}
            onRequestGeolocation={requestGeolocation}
            onSelectCoordinates={fetchEnvironment}
          />
        )}

        {activeTab === 'carbon' && (
          <CarbonTracker
            logs={carbonLogs}
            monthlyGoalKg={monthlyGoalKg}
            city={envData?.city || 'Portland'}
            onAddLog={handleAddCarbonLog}
            onDeleteLog={handleDeleteCarbonLog}
            onUpdateGoal={handleUpdateGoal}
          />
        )}

        {activeTab === 'ai' && (
          <AiLab
            envData={envData}
            carbonLogs={carbonLogs}
            monthlyGoalKg={monthlyGoalKg}
          />
        )}
      </main>

      {/* Clean Editorial Footer (Desktop) */}
      <footer className="hidden border-t border-[#1B4332]/10 bg-white/60 py-6 md:block dark:border-[#74C69D]/15 dark:bg-[#0E1A14]/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 text-xs text-[#5C7065] sm:px-6 lg:px-8 dark:text-[#9CB3A6]">
          <p>
            Earth Pulse · Environmental companion to{' '}
            <a
              href="https://pfearth.blogspot.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[#1B4332] dark:hover:text-[#74C69D]"
            >
              pfearth.blogspot.com
            </a>
          </p>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 font-medium hover:text-[#111B16] dark:hover:text-[#ECF3EE]"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Thumb-zone navigation, <= 15% viewport height with header) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 items-center border-t border-[#1B4332]/12 bg-white/95 pb-safe backdrop-blur-md md:hidden dark:border-[#74C69D]/15 dark:bg-[#0E1A14]/95"
      >
        <button
          type="button"
          onClick={() => setActiveTab('dispatches')}
          className={`flex min-h-[44px] flex-col items-center justify-center ${
            activeTab === 'dispatches'
              ? 'text-[#1B4332] dark:text-[#74C69D]'
              : 'text-[#5C7065] dark:text-[#9CB3A6]'
          }`}
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-semibold tracking-tight">Dispatches</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('air')}
          className={`flex min-h-[44px] flex-col items-center justify-center ${
            activeTab === 'air'
              ? 'text-[#1B4332] dark:text-[#74C69D]'
              : 'text-[#5C7065] dark:text-[#9CB3A6]'
          }`}
        >
          <CloudSun className="h-5 w-5" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-semibold tracking-tight">Air Quality</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('carbon')}
          className={`flex min-h-[44px] flex-col items-center justify-center ${
            activeTab === 'carbon'
              ? 'text-[#1B4332] dark:text-[#74C69D]'
              : 'text-[#5C7065] dark:text-[#9CB3A6]'
          }`}
        >
          <Footprints className="h-5 w-5" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-semibold tracking-tight">Carbon</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ai')}
          className={`flex min-h-[44px] flex-col items-center justify-center ${
            activeTab === 'ai'
              ? 'text-[#1B4332] dark:text-[#74C69D]'
              : 'text-[#5C7065] dark:text-[#9CB3A6]'
          }`}
        >
          <Sparkles className="h-5 w-5" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-semibold tracking-tight">AI Lab</span>
        </button>
      </nav>

      {/* Non-intrusive Toast Notification */}
      {pushToast && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-50 max-w-xs rounded-xl border border-[#1B4332]/20 bg-[#1B4332] px-4 py-2.5 text-xs font-medium text-white shadow-lg md:bottom-6 dark:border-[#74C69D]/30 dark:bg-[#74C69D] dark:text-[#0B1410]"
        >
          {pushToast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
