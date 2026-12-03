import React, {useMemo, useState} from 'react';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  RefreshCw,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {getCategoryFallbackImage} from '../data/earthData';
import type {EarthPulseArticle} from '../types';
import {ResilientImage} from './ResilientImage';

interface ArticlesSectionProps {
  articles: EarthPulseArticle[];
  categories: string[];
  blogUrl: string;
  syncedAt: string | null;
  loading: boolean;
  error: string | null;
  selectedArticle: EarthPulseArticle | null;
  onSelectArticle: (article: EarthPulseArticle | null) => void;
  onRefresh: () => void;
  onOpenAlerts: () => void;
}

function formatEditorialDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const ArticlesSection: React.FC<ArticlesSectionProps> = ({
  articles,
  categories,
  blogUrl,
  syncedAt,
  loading,
  error,
  selectedArticle,
  onSelectArticle,
  onRefresh,
  onOpenAlerts,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [shareFeedback, setShareFeedback] = useState<string>('');

  const filterTabs = useMemo(() => {
    const curated = ['All', ...categories.slice(0, 6)];
    return Array.from(new Set(curated));
  }, [categories]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCat =
        activeCategory === 'All' ||
        article.categories.some((c) => c.toLowerCase() === activeCategory.toLowerCase());
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.categories.some((c) => c.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [activeCategory, articles, searchQuery]);

  const leadArticle = filteredArticles[0] || null;
  const secondaryArticles = filteredArticles.slice(1, 4);
  const archiveArticles = filteredArticles.slice(4);

  const handleShareArticle = async (article: EarthPulseArticle) => {
    const shareText = `${article.title} — Earth Pulse`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: article.url,
        });
        return;
      } catch {
        // user cancelled or share unavailable
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${article.url}`);
      setShareFeedback('Article link copied');
      setTimeout(() => setShareFeedback(''), 2500);
    } catch {
      setShareFeedback('Ready to share');
    }
  };

  return (
    <section id="articles" className="py-12 md:py-16 border-b border-[#E4E1D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4E1D8]">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#4B6354] mb-2">
              Earth Pulse Journal · pfearth.blogspot.com
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#132219] tracking-tight">
              Field Research &amp; Conservation Dispatches
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenAlerts}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4 text-[#1B4D3E]" />
              Notify on New Articles
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 text-[#1B4D3E] ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Syncing Feed' : 'Sync Feed'}
            </button>
            <a
              href={blogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              Visit Website
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {filterTabs.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1B4D3E] text-white'
                      : 'bg-white border border-[#E4E1D8] text-[#3B5244] hover:text-[#132219] hover:bg-[#F0EFEA]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#5D7366] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics or species..."
              aria-label="Search Earth Pulse articles"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#D4D0C5] text-sm text-[#132219] placeholder:text-[#708578] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]"
            />
          </div>
        </div>

        {syncedAt && (
          <p className="mt-3 text-xs text-[#5D7366] tabular-nums">
            Showing {filteredArticles.length} dispatches · Last synced{' '}
            {new Date(syncedAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
          </p>
        )}

        {error && articles.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white border border-[#E4E1D8] p-8 text-center">
            <p className="text-base font-medium text-[#132219]">{error}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-4 min-h-[44px] px-5 py-2 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors"
            >
              Retry Feed Sync
            </button>
          </div>
        ) : loading && articles.length === 0 ? (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-80 rounded-2xl bg-[#ECEAE2]" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-8 w-3/4 rounded-lg bg-[#ECEAE2]" />
              <div className="h-24 rounded-lg bg-[#ECEAE2]" />
              <div className="h-11 w-40 rounded-xl bg-[#ECEAE2]" />
            </div>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white border border-[#E4E1D8] p-8 text-center">
            <p className="text-base font-medium text-[#132219]">
              No articles match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 min-h-[44px] px-5 py-2 rounded-xl border border-[#D4D0C5] text-sm font-medium text-[#132219] hover:bg-[#F0EFEA]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-12">
            {/* Tier 1: Lead Story */}
            {leadArticle && (
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch bg-white rounded-3xl border border-[#E4E1D8] overflow-hidden">
                <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[380px]">
                  <ResilientImage
                    src={leadArticle.thumbnailUrl || getCategoryFallbackImage(leadArticle.categories)}
                    fallbackSrc={getCategoryFallbackImage(leadArticle.categories)}
                    alt={leadArticle.title}
                    className="w-full h-full object-cover lg:absolute lg:inset-0"
                  />
                </div>
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4B6354] tabular-nums">
                      <span>{leadArticle.categories[0] || 'Environment'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatEditorialDate(leadArticle.published)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadArticle.readTimeMinutes} min read</span>
                    </div>
                    <h3 className="mt-3 font-serif text-2xl sm:text-3xl font-semibold text-[#132219] leading-snug">
                      {leadArticle.title}
                    </h3>
                    <p className="mt-4 text-base text-[#3B5244] leading-relaxed">
                      {leadArticle.excerpt}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-[#ECEAE2] flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectArticle(leadArticle)}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-4 h-4" />
                      Read Full Article
                    </button>
                    <a
                      href={leadArticle.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D4D0C5] text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      Source Post
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </article>
            )}

            {/* Tier 2: Featured Dispatches */}
            {secondaryArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {secondaryArticles.map((article) => (
                  <article
                    key={article.id}
                    className="flex flex-col bg-white rounded-2xl border border-[#E4E1D8] overflow-hidden"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECEAE2]">
                      <ResilientImage
                        src={article.thumbnailUrl || getCategoryFallbackImage(article.categories)}
                        fallbackSrc={getCategoryFallbackImage(article.categories)}
                        alt={article.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#5D7366] tabular-nums">
                          <span>{article.categories[0] || 'Environment'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatEditorialDate(article.published)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{article.readTimeMinutes} min</span>
                        </div>
                        <h3 className="mt-2 font-serif text-xl font-semibold text-[#132219] leading-snug">
                          {article.title}
                        </h3>
                        <p className="mt-2.5 text-sm text-[#4B6354] leading-relaxed line-clamp-3">
                          {article.excerpt}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#F0EFEA] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="min-h-[44px] px-3 py-2 -ml-3 text-sm font-semibold text-[#1B4D3E] hover:text-[#132219] transition-colors whitespace-nowrap shrink-0"
                        >
                          Read Dispatch
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareArticle(article)}
                          aria-label={`Share ${article.title}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#4B6354] hover:bg-[#F0EFEA] transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Tier 3: Archive Index */}
            {archiveArticles.length > 0 && (
              <div className="pt-2">
                <h3 className="font-serif text-xl font-semibold text-[#132219] mb-4">
                  More from the Earth Pulse Archive
                </h3>
                <div className="divide-y divide-[#E4E1D8] border-y border-[#E4E1D8] bg-white rounded-2xl px-5">
                  {archiveArticles.map((article) => (
                    <div
                      key={article.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D7366] tabular-nums">
                          <span>{article.categories.join(' / ')}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatEditorialDate(article.published)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{article.readTimeMinutes} min read</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="mt-1 text-left font-serif text-lg font-medium text-[#132219] hover:text-[#1B4D3E] transition-colors"
                        >
                          {article.title}
                        </button>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] transition-colors whitespace-nowrap shrink-0"
                        >
                          Read
                        </button>
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${article.title} on pfearth.blogspot.com`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D4D0C5] text-[#4B6354] hover:bg-[#F0EFEA] transition-colors"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Article Reader Drawer / Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#132219]/60 backdrop-blur-xs p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-title"
        >
          <div className="w-full max-w-3xl max-h-[92dvh] bg-[#F7F6F2] rounded-t-3xl sm:rounded-3xl border border-[#D4D0C5] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-white border-b border-[#E4E1D8] flex items-center justify-between gap-4 shrink-0">
              <div className="text-xs font-medium text-[#4B6354] truncate tabular-nums">
                {selectedArticle.categories.join(' · ')} · {formatEditorialDate(selectedArticle.published)}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleShareArticle(selectedArticle)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4D0C5] text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-4 h-4" />
                  {shareFeedback || 'Share'}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectArticle(null)}
                  aria-label="Close article"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D4D0C5] text-[#132219] hover:bg-[#F0EFEA]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto px-6 sm:px-10 py-8">
              <div className="max-w-2xl mx-auto">
                <h2
                  id="reader-title"
                  className="font-serif text-3xl sm:text-4xl font-semibold text-[#132219] leading-tight"
                >
                  {selectedArticle.title}
                </h2>
                <p className="mt-3 text-sm text-[#5D7366] tabular-nums">
                  By {selectedArticle.author} · {selectedArticle.readTimeMinutes} min read
                </p>

                <div className="mt-6 aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#ECEAE2] border border-[#E4E1D8]">
                  <ResilientImage
                    src={
                      selectedArticle.thumbnailUrl ||
                      getCategoryFallbackImage(selectedArticle.categories)
                    }
                    fallbackSrc={getCategoryFallbackImage(selectedArticle.categories)}
                    alt={selectedArticle.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="mt-8 space-y-5 text-base sm:text-[17px] text-[#223529] leading-[1.78]">
                  {selectedArticle.blocks.map((block, index) =>
                    block.type === 'heading' ? (
                      <h3
                        key={index}
                        className="font-serif text-xl sm:text-2xl font-semibold text-[#132219] pt-4"
                      >
                        {block.text}
                      </h3>
                    ) : (
                      <p
                        key={index}
                        className={
                          index === 0
                            ? 'first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-[#1B4D3E]'
                            : ''
                        }
                      >
                        {block.text}
                      </p>
                    ),
                  )}
                </div>

                <div className="mt-10 pt-6 border-t border-[#E4E1D8] flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-[#4B6354]">
                    Published originally on Earth Pulse ({blogUrl.replace('https://', '')})
                  </p>
                  <a
                    href={selectedArticle.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    Open Original Post
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
