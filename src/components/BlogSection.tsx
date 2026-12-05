import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  BellOff,
  BookOpen,
  Leaf,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { BlogArticle, BlogCategory, EnvironmentData } from '../types';

const CATEGORIES: BlogCategory[] = [
  'All',
  'Biodiversity',
  'Climate Change',
  'Sustainable Forestry',
  'Practical Tips',
];

interface BlogSectionProps {
  articles: BlogArticle[];
  loading: boolean;
  feedSource: 'live' | 'fallback';
  envData: EnvironmentData | null;
  weeklyCarbonKg: number;
  monthlyGoalKg: number;
  pushEnabled: boolean;
  pushSupported: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onTogglePush: () => void;
  onRefreshFeed: (simulateTestAlert?: boolean) => void;
  onNavigateTab: (tab: 'dispatches' | 'air' | 'carbon' | 'ai') => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export const BlogSection: React.FC<BlogSectionProps> = ({
  articles,
  loading,
  feedSource,
  envData,
  weeklyCarbonKg,
  monthlyGoalKg,
  pushEnabled,
  pushSupported,
  theme,
  onToggleTheme,
  onTogglePush,
  onRefreshFeed,
  onNavigateTab,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<BlogCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<BlogArticle | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const featuredArticle = articles[0] || null;

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      const catMatch = selectedCategory === 'All' || a.category === selectedCategory;
      const textMatch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [articles, selectedCategory, searchQuery]);

  const projectedMonthKg = (weeklyCarbonKg / 7) * 30;
  const goalPct = Math.min(100, Math.round((projectedMonthKg / Math.max(1, monthlyGoalKg)) * 100));

  return (
    <div className="space-y-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-6 sm:p-8 lg:col-span-6 dark:border-[#74C69D]/15 dark:bg-[#111E18]">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#2D6A4F] dark:text-[#74C69D]">
              Earth Pulse · Environmental Intelligence
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#111B16] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] [text-wrap:balance] dark:text-[#ECF3EE]">
              Monitor local air, trace daily carbon, and protect living ecosystems.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4B5E54] dark:text-[#B7C9BF]">
              Earth Pulse brings environmental dispatches from{' '}
              <a
                href="https://pfearth.blogspot.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1B4332] underline decoration-[#74C69D] underline-offset-4 hover:text-[#2D6A4F] dark:text-[#95D5B2]"
              >
                pfearth.blogspot.com
              </a>{' '}
              together with live Open-Meteo atmospheric readings, personal carbon accounting, and AI
              ecological analysis.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#1B4332]/10 pt-5 dark:border-[#74C69D]/15">
            <button
              type="button"
              onClick={onTogglePush}
              disabled={!pushSupported}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                pushEnabled
                  ? 'bg-[#D8F3DC] text-[#1B4332] hover:bg-[#B7E4C7] dark:bg-[#1B4332] dark:text-[#D8F3DC]'
                  : 'bg-[#1B4332] text-white hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410] dark:hover:bg-[#95D5B2]'
              }`}
            >
              {pushEnabled ? (
                <>
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Article Alerts Active
                </>
              ) : (
                <>
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                  Enable Push Alerts
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onRefreshFeed(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1B4332]/20 bg-[#F8FAF8] px-4 py-2.5 text-sm font-medium text-[#1B4332] transition-colors hover:bg-[#D8F3DC]/60 dark:border-[#74C69D]/25 dark:bg-[#162720] dark:text-[#D8F3DC] dark:hover:bg-[#1B4332]/60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              {pushEnabled ? 'Check & Test Alert' : 'Refresh Feed'}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1B4332]/20 bg-[#F8FAF8] px-3.5 py-2.5 text-sm font-medium text-[#1B4332] transition-colors hover:bg-[#D8F3DC]/60 dark:border-[#74C69D]/25 dark:bg-[#162720] dark:text-[#D8F3DC] dark:hover:bg-[#1B4332]/60 whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  Dark
                </>
              )}
            </button>
          </div>
        </div>

        {/* Featured Editorial Photo Card */}
        <div className="lg:col-span-6">
          {featuredArticle ? (
            <button
              type="button"
              onClick={() => setActiveArticle(featuredArticle)}
              className="group relative flex h-full min-h-[300px] w-full flex-col justify-end overflow-hidden rounded-2xl border border-[#1B4332]/12 bg-[#1B4332] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] dark:border-[#74C69D]/15"
            >
              {!failedImages[featuredArticle.id] ? (
                <img
                  src={featuredArticle.imageUrl}
                  alt={featuredArticle.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [featuredArticle.id]: true }))
                  }
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#1B4332] to-[#2D6A4F]">
                  <Leaf className="h-14 w-14 text-[#74C69D]/50" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
              <div className="relative z-10 p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#D8F3DC]">
                  <span>Featured Dispatch</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredArticle.readTimeMinutes} min read</span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl [text-wrap:balance]">
                  {featuredArticle.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-white/85">{featuredArticle.excerpt}</p>
              </div>
            </button>
          ) : (
            <div className="h-full min-h-[300px] rounded-2xl border border-[#1B4332]/12 bg-[#D8F3DC]/40 dark:border-[#74C69D]/15 dark:bg-[#111E18]" />
          )}
        </div>
      </section>

      {/* Full-width 4-Column Summary Strip below Hero */}
      <section aria-label="Environmental pulse overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('air')}
          className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-5 text-left transition-colors hover:border-[#2D6A4F]/40 dark:border-[#74C69D]/15 dark:bg-[#111E18] dark:hover:border-[#74C69D]/40"
        >
          <span className="text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]">
            Local Air Quality ({envData?.city || 'Locating'})
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-2xl font-bold text-[#1B4332] dark:text-[#ECF3EE]">
              {envData ? `${envData.aqi} AQI` : '—'}
            </span>
            <span className="text-xs font-semibold text-[#2D6A4F] dark:text-[#74C69D]">
              {envData?.aqiLabel || 'Loading'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('air')}
          className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-5 text-left transition-colors hover:border-[#2D6A4F]/40 dark:border-[#74C69D]/15 dark:bg-[#111E18] dark:hover:border-[#74C69D]/40"
        >
          <span className="text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]">
            Particulate PM2.5 &amp; Temp
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-2xl font-bold text-[#1B4332] dark:text-[#ECF3EE]">
              {envData ? `${envData.pm25} µg/m³` : '—'}
            </span>
            <span className="font-mono-tabular text-xs font-medium text-[#4B5E54] dark:text-[#B7C9BF]">
              {envData ? `${envData.temperatureC}°C · UV ${envData.uvIndex}` : '—'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('carbon')}
          className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-5 text-left transition-colors hover:border-[#2D6A4F]/40 dark:border-[#74C69D]/15 dark:bg-[#111E18] dark:hover:border-[#74C69D]/40"
        >
          <span className="text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]">
            7-Day Carbon Footprint
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-2xl font-bold text-[#1B4332] dark:text-[#ECF3EE]">
              {weeklyCarbonKg.toFixed(1)} kg
            </span>
            <span className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
              CO2e logged
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('carbon')}
          className="flex flex-col justify-between rounded-2xl border border-[#1B4332]/12 bg-white p-5 text-left transition-colors hover:border-[#2D6A4F]/40 dark:border-[#74C69D]/15 dark:bg-[#111E18] dark:hover:border-[#74C69D]/40"
        >
          <span className="text-xs font-medium text-[#4B5E54] dark:text-[#9CB3A6]">
            Monthly Target Pace
          </span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-2xl font-bold text-[#1B4332] dark:text-[#ECF3EE]">
              {goalPct}%
            </span>
            <span className="font-mono-tabular text-xs font-medium text-[#4B5E54] dark:text-[#B7C9BF]">
              of {monthlyGoalKg} kg cap
            </span>
          </div>
        </button>
      </section>

      {/* PF Earth Blog Feed & Filter Controls */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 border-b border-[#1B4332]/10 pb-5 md:flex-row md:items-end md:justify-between dark:border-[#74C69D]/15">
          <div>
            <p className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
              {feedSource === 'live'
                ? 'Synced with pfearth.blogspot.com'
                : 'PF Earth Curated Editorial Archive'}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#111B16] dark:text-[#ECF3EE]">
              Latest Environmental Dispatches
            </h2>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5E54] dark:text-[#9CB3A6]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles or topics..."
              aria-label="Search blog articles"
              className="min-h-[44px] w-full rounded-xl border border-[#1B4332]/15 bg-white pl-10 pr-4 text-sm text-[#111B16] placeholder-[#6B7F74] focus:border-[#1B4332] focus:outline-none dark:border-[#74C69D]/20 dark:bg-[#111E18] dark:text-[#ECF3EE] dark:placeholder-[#7A9185] dark:focus:border-[#74C69D]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Article categories">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1B4332] text-white dark:bg-[#74C69D] dark:text-[#0B1410]'
                    : 'bg-[#D8F3DC]/50 text-[#1B4332] hover:bg-[#D8F3DC] dark:bg-[#162720] dark:text-[#B7C9BF] dark:hover:bg-[#1B4332]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Article Grid */}
        {loading && articles.length === 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl border border-[#1B4332]/10 bg-white p-5 dark:border-[#74C69D]/15 dark:bg-[#111E18]"
              >
                <div className="h-44 w-full rounded-xl bg-[#D8F3DC]/40 dark:bg-[#1B4332]/40" />
                <div className="mt-4 h-4 w-1/3 rounded bg-[#D8F3DC]/50 dark:bg-[#1B4332]/50" />
                <div className="mt-3 h-5 w-4/5 rounded bg-[#D8F3DC]/50 dark:bg-[#1B4332]/50" />
              </div>
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="rounded-2xl border border-[#1B4332]/12 bg-white p-10 text-center dark:border-[#74C69D]/15 dark:bg-[#111E18]">
            <p className="text-base font-semibold text-[#111B16] dark:text-[#ECF3EE]">
              No matching dispatches found
            </p>
            <p className="mt-1 text-sm text-[#4B5E54] dark:text-[#B7C9BF]">
              Try clearing your search filter or switching to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-[#1B4332] px-5 py-2 text-sm font-semibold text-white dark:bg-[#74C69D] dark:text-[#0B1410]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#1B4332]/12 bg-white transition-colors hover:border-[#2D6A4F]/40 dark:border-[#74C69D]/15 dark:bg-[#111E18] dark:hover:border-[#74C69D]/40"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8F3DC]/30 dark:bg-[#162720]">
                  {!failedImages[article.id] ? (
                    <img
                      src={article.imageUrl}
                      alt={article.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [article.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#D8F3DC] to-[#95D5B2] dark:from-[#1B4332] dark:to-[#0F241B]">
                      <Leaf className="h-10 w-10 text-[#1B4332]/40 dark:text-[#74C69D]/40" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    {/* Zero-pill metadata */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#5C7065] dark:text-[#9CB3A6]">
                        {formatDate(article.publishedAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#5C7065] dark:text-[#9CB3A6]">
                        {article.readTimeMinutes} min read
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold leading-snug text-[#111B16] dark:text-[#ECF3EE]">
                      {article.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#4B5E54] dark:text-[#B7C9BF]">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#1B4332]/8 pt-4 dark:border-[#74C69D]/10">
                    <button
                      type="button"
                      onClick={() => setActiveArticle(article)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:text-[#2D6A4F] dark:text-[#74C69D] dark:hover:text-[#95D5B2]"
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      Read Dispatch
                    </button>

                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${article.title} on PF Earth`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#4B5E54] hover:bg-[#D8F3DC]/60 hover:text-[#1B4332] dark:text-[#9CB3A6] dark:hover:bg-[#1B4332]/60 dark:hover:text-[#ECF3EE]"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Full Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-article-title"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[#1B4332]/15 bg-white shadow-2xl sm:rounded-2xl dark:border-[#74C69D]/20 dark:bg-[#111E18]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#1B4332]/10 bg-white/95 px-6 py-4 backdrop-blur-md dark:border-[#74C69D]/15 dark:bg-[#111E18]/95">
              <div className="text-xs font-medium text-[#2D6A4F] dark:text-[#74C69D]">
                {activeArticle.category} · {formatDate(activeArticle.publishedAt)}
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article reader"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#4B5E54] hover:bg-[#D8F3DC]/60 dark:text-[#B7C9BF] dark:hover:bg-[#1B4332]/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <h2
                id="reader-article-title"
                className="text-2xl font-bold leading-tight text-[#111B16] sm:text-3xl [text-wrap:balance] dark:text-[#ECF3EE]"
              >
                {activeArticle.title}
              </h2>
              <p className="mt-2 text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                By {activeArticle.author} · {activeArticle.readTimeMinutes} min read
              </p>

              <div className="mt-5 aspect-[16/9] overflow-hidden rounded-xl bg-[#D8F3DC]/30 dark:bg-[#162720]">
                <img
                  src={activeArticle.imageUrl}
                  alt={activeArticle.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-6 space-y-4 text-base leading-relaxed text-[#2C3B33] dark:text-[#D1DFD7]">
                {activeArticle.contentParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#1B4332]/10 pt-5 dark:border-[#74C69D]/15">
                <span className="text-xs text-[#5C7065] dark:text-[#9CB3A6]">
                  Topics: {activeArticle.tags.join(' · ')}
                </span>
                <a
                  href={activeArticle.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F] dark:bg-[#74C69D] dark:text-[#0B1410]"
                >
                  View on PF Earth Blog
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
