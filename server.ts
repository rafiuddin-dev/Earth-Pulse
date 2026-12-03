import express from 'express';
import type {Request, Response} from 'express';
import fs from 'fs';
import {createRequire} from 'module';
import path from 'path';
import {fileURLToPath} from 'url';
import dotenv from 'dotenv';
import type {PushSubscription} from 'web-push';
import type {
  ArticleBlock,
  ArticlesResponse,
  EarthPulseArticle,
  EnvironmentTelemetry,
  HourlyAqiPoint,
} from './src/types.ts';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof import('web-push');

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort(): number {
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (arg === '--port' && i + 1 < process.argv.length) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }

  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort) {
    return envPort;
  }

  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT);
  if (Number.isFinite(defaultAppPort) && defaultAppPort > 0) {
    return defaultAppPort;
  }
  return 3000;
}

const PORT = resolveServerPort();
const BLOG_FEED_URL = 'https://pfearth.blogspot.com/feeds/posts/default?alt=json&max-results=25';
const BLOG_HOME_URL = 'https://pfearth.blogspot.com';

// Configure VAPID keys for Web Push
const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
let vapidKeys =
  envPublic && envPrivate
    ? {publicKey: envPublic, privateKey: envPrivate}
    : webpush.generateVAPIDKeys();

try {
  webpush.setVapidDetails('mailto:earthpulse@pfearth.blogspot.com', vapidKeys.publicKey, vapidKeys.privateKey);
} catch {
  vapidKeys = webpush.generateVAPIDKeys();
  webpush.setVapidDetails('mailto:earthpulse@pfearth.blogspot.com', vapidKeys.publicKey, vapidKeys.privateKey);
}

interface StoredSubscription {
  subscription: PushSubscription;
  categories: string[];
  createdAt: string;
}

const pushSubscriptions = new Map<string, StoredSubscription>();
const sseClients = new Set<Response>();

let cachedFeed: {data: ArticlesResponse; fetchedAtMs: number} | null = null;
let knownLatestArticleId: string | null = null;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&rsquo;/gi, '\u2019')
    .replace(/&lsquo;/gi, '\u2018')
    .replace(/&rdquo;/gi, '\u201D')
    .replace(/&ldquo;/gi, '\u201C')
    .replace(/&mdash;/gi, '\u2014')
    .replace(/&ndash;/gi, '\u2013')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeImageUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function sanitizePostUrl(rawUrl: string | undefined): string {
  if (!rawUrl) return BLOG_HOME_URL;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('blogspot.com')) {
      return parsed.toString();
    }
    return BLOG_HOME_URL;
  } catch {
    return BLOG_HOME_URL;
  }
}

function extractBlocksFromHtml(html: string): {blocks: ArticleBlock[]; thumbnailUrl: string | null} {
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  const thumbnailUrl = sanitizeImageUrl(imgMatch?.[1]);

  const blocks: ArticleBlock[] = [];
  const tokenRegex = /<(h[1-4]|p|li|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    const text = stripTags(match[2]);
    if (!text || text.length < 4) continue;
    blocks.push({
      type: tag.startsWith('h') ? 'heading' : 'paragraph',
      text,
    });
  }

  if (blocks.length === 0) {
    const fallbackText = stripTags(html);
    if (fallbackText) {
      blocks.push({type: 'paragraph', text: fallbackText});
    }
  }

  return {blocks, thumbnailUrl};
}

interface BloggerFeedJson {
  feed?: {
    title?: {$t?: string};
    subtitle?: {$t?: string};
    openSearch$totalResults?: {$t?: string};
    category?: Array<{term?: string}>;
    entry?: Array<{
      id?: {$t?: string};
      published?: {$t?: string};
      updated?: {$t?: string};
      title?: {$t?: string};
      content?: {$t?: string};
      summary?: {$t?: string};
      author?: Array<{name?: {$t?: string}}>;
      category?: Array<{term?: string}>;
      link?: Array<{rel?: string; href?: string}>;
    }>;
  };
}

async function fetchBloggerArticles(forceRefresh = false): Promise<ArticlesResponse> {
  const now = Date.now();
  if (!forceRefresh && cachedFeed && now - cachedFeed.fetchedAtMs < 5 * 60 * 1000) {
    return cachedFeed.data;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(BLOG_FEED_URL, {
      signal: controller.signal,
      headers: {Accept: 'application/json'},
    });
    if (!res.ok) {
      throw new Error(`Feed responded with ${res.status}`);
    }

    const raw = (await res.json()) as BloggerFeedJson;
    const feed = raw.feed;
    const entries = feed?.entry || [];

    const articles: EarthPulseArticle[] = entries.map((entry, idx) => {
      const rawId = entry.id?.$t || `post-${idx}`;
      const id = rawId.split('post-').pop() || rawId;
      const htmlContent = entry.content?.$t || entry.summary?.$t || '';
      const {blocks, thumbnailUrl} = extractBlocksFromHtml(htmlContent);
      const plainText = blocks.map((b) => b.text).join(' ');
      const words = plainText.split(/\s+/).filter(Boolean).length;
      const readTimeMinutes = Math.max(1, Math.round(words / 210));
      const firstParagraph = blocks.find((b) => b.type === 'paragraph')?.text || plainText;
      const excerpt =
        firstParagraph.length > 180 ? `${firstParagraph.slice(0, 177).trimEnd()}...` : firstParagraph;

      const alternateLink = entry.link?.find((l) => l.rel === 'alternate')?.href;
      const categories = (entry.category || [])
        .map((c) => c.term?.trim() || '')
        .filter(Boolean);

      return {
        id,
        title: decodeHtmlEntities(entry.title?.$t || 'Untitled Dispatch'),
        published: entry.published?.$t || new Date().toISOString(),
        updated: entry.updated?.$t || entry.published?.$t || new Date().toISOString(),
        author: entry.author?.[0]?.name?.$t || 'Earth Pulse Editorial',
        categories: categories.length > 0 ? categories : ['Environment'],
        url: sanitizePostUrl(alternateLink),
        thumbnailUrl,
        excerpt,
        readTimeMinutes,
        blocks,
      };
    });

    const allCategories = Array.from(
      new Set([
        ...(feed?.category?.map((c) => c.term?.trim() || '').filter(Boolean) || []),
        ...articles.flatMap((a) => a.categories),
      ]),
    );

    const latestArticle = articles[0] || null;

    if (latestArticle && knownLatestArticleId && latestArticle.id !== knownLatestArticleId) {
      void notifySubscribersOfNewArticle(latestArticle);
    }
    if (latestArticle) {
      knownLatestArticleId = latestArticle.id;
    }

    const responseData: ArticlesResponse = {
      blogTitle: feed?.title?.$t || 'Earth Pulse',
      blogSubtitle: stripTags(feed?.subtitle?.$t || "The world you've never seen before"),
      blogUrl: BLOG_HOME_URL,
      totalResults: Number(feed?.openSearch$totalResults?.$t || articles.length),
      syncedAt: new Date().toISOString(),
      latestArticleId: latestArticle?.id || null,
      articles,
      categories: allCategories,
    };

    cachedFeed = {data: responseData, fetchedAtMs: now};
    return responseData;
  } catch (err) {
    if (cachedFeed) {
      return cachedFeed.data;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function notifySubscribersOfNewArticle(article: EarthPulseArticle) {
  const payload = JSON.stringify({
    title: `New on Earth Pulse: ${article.title}`,
    body: article.excerpt || 'Tap to read the latest environmental conservation article.',
    url: `/?article=${encodeURIComponent(article.id)}`,
    articleId: article.id,
    category: article.categories[0] || 'Environment',
  });

  // Notify connected SSE clients
  for (const client of sseClients) {
    client.write(`event: new-article\ndata: ${JSON.stringify(article)}\n\n`);
  }

  // Send Web Push notifications to subscribed devices
  for (const [endpoint, entry] of pushSubscriptions.entries()) {
    const wantsTopic =
      entry.categories.length === 0 ||
      entry.categories.includes('All') ||
      article.categories.some((cat) => entry.categories.includes(cat));

    if (!wantsTopic) continue;

    try {
      await webpush.sendNotification(entry.subscription, payload);
    } catch (err: unknown) {
      const statusCode = (err as {statusCode?: number})?.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        pushSubscriptions.delete(endpoint);
      }
    }
  }
}

function classifyAqi(usAqi: number): EnvironmentTelemetry['aqiStatus'] {
  if (usAqi <= 50) return 'Good';
  if (usAqi <= 100) return 'Moderate';
  if (usAqi <= 150) return 'Sensitive';
  return 'Unhealthy';
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '64kb'}));

  app.get('/api/articles', async (req: Request, res: Response) => {
    try {
      const refresh = req.query.refresh === '1';
      const data = await fetchBloggerArticles(refresh);
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

      if (category && category !== 'All') {
        res.json({
          ...data,
          articles: data.articles.filter((a) =>
            a.categories.some((c) => c.toLowerCase() === category.toLowerCase()),
          ),
        });
        return;
      }

      res.json(data);
    } catch {
      res.status(502).json({
        error: 'Unable to synchronize with Earth Pulse feed right now.',
      });
    }
  });

  app.get('/api/articles/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ok: true})}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 30000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.get('/api/environment', async (req: Request, res: Response) => {
    const rawLat = Number(req.query.lat);
    const rawLon = Number(req.query.lon);
    const lat = Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90 ? rawLat : 21.9497;
    const lon = Number.isFinite(rawLon) && rawLon >= -180 && rawLon <= 180 ? rawLon : 89.1833;
    const rawLabel = typeof req.query.label === 'string' ? req.query.label.trim().slice(0, 80) : '';
    const locationLabel = rawLabel || 'Sundarbans Mangrove Reserve';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    try {
      const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
      aqUrl.searchParams.set('latitude', lat.toFixed(4));
      aqUrl.searchParams.set('longitude', lon.toFixed(4));
      aqUrl.searchParams.set(
        'current',
        'us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,uv_index',
      );
      aqUrl.searchParams.set('hourly', 'pm2_5,us_aqi');
      aqUrl.searchParams.set('forecast_days', '1');
      aqUrl.searchParams.set('timezone', 'auto');

      const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
      weatherUrl.searchParams.set('latitude', lat.toFixed(4));
      weatherUrl.searchParams.set('longitude', lon.toFixed(4));
      weatherUrl.searchParams.set(
        'current',
        'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,wind_speed_10m,cloud_cover',
      );
      weatherUrl.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min');
      weatherUrl.searchParams.set('forecast_days', '1');
      weatherUrl.searchParams.set('timezone', 'auto');

      const [aqRes, weatherRes] = await Promise.all([
        fetch(aqUrl.toString(), {signal: controller.signal}),
        fetch(weatherUrl.toString(), {signal: controller.signal}),
      ]);

      if (!aqRes.ok || !weatherRes.ok) {
        throw new Error('Upstream telemetry error');
      }

      const aqJson = (await aqRes.json()) as {
        timezone?: string;
        current?: Record<string, number>;
        hourly?: {time?: string[]; us_aqi?: Array<number | null>; pm2_5?: Array<number | null>};
      };
      const weatherJson = (await weatherRes.json()) as {
        timezone?: string;
        current?: Record<string, number>;
        daily?: {temperature_2m_max?: number[]; temperature_2m_min?: number[]};
      };

      const aqCurr = aqJson.current || {};
      const wCurr = weatherJson.current || {};
      const usAqi = Math.round(aqCurr.us_aqi ?? 28);

      const hourlyTimes = aqJson.hourly?.time || [];
      const hourlyAqi = aqJson.hourly?.us_aqi || [];
      const hourlyPm25 = aqJson.hourly?.pm2_5 || [];
      const hourlyTrend: HourlyAqiPoint[] = hourlyTimes.slice(0, 24).map((t, i) => ({
        time: t,
        usAqi: hourlyAqi[i] ?? null,
        pm25: hourlyPm25[i] ?? null,
      }));

      const telemetry: EnvironmentTelemetry = {
        locationLabel,
        lat,
        lon,
        fetchedAt: new Date().toISOString(),
        timezone: weatherJson.timezone || aqJson.timezone || 'UTC',
        usAqi,
        europeanAqi: Math.round(aqCurr.european_aqi ?? 24),
        aqiStatus: classifyAqi(usAqi),
        pm25: Number((aqCurr.pm2_5 ?? 6.2).toFixed(1)),
        pm10: Number((aqCurr.pm10 ?? 12.4).toFixed(1)),
        ozone: Number((aqCurr.ozone ?? 48.0).toFixed(1)),
        no2: Number((aqCurr.nitrogen_dioxide ?? 4.1).toFixed(1)),
        co: Number((aqCurr.carbon_monoxide ?? 180.0).toFixed(0)),
        uvIndex: Number((aqCurr.uv_index ?? 3.2).toFixed(1)),
        temperatureC: Number((wCurr.temperature_2m ?? 22.4).toFixed(1)),
        apparentTempC: Number((wCurr.apparent_temperature ?? 22.8).toFixed(1)),
        humidity: Math.round(wCurr.relative_humidity_2m ?? 64),
        windKmh: Number((wCurr.wind_speed_10m ?? 11.5).toFixed(1)),
        precipitationMm: Number((wCurr.precipitation ?? 0).toFixed(1)),
        cloudCover: Math.round(wCurr.cloud_cover ?? 28),
        dailyMaxC: Number((weatherJson.daily?.temperature_2m_max?.[0] ?? 26.0).toFixed(1)),
        dailyMinC: Number((weatherJson.daily?.temperature_2m_min?.[0] ?? 17.5).toFixed(1)),
        hourlyTrend,
      };

      res.json(telemetry);
    } catch {
      res.status(502).json({error: 'Unable to fetch live environmental telemetry.'});
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/notifications/vapid-key', (_req: Request, res: Response) => {
    res.json({publicKey: vapidKeys.publicKey});
  });

  app.post('/api/notifications/subscribe', (req: Request, res: Response) => {
    const body = req.body as {
      subscription?: PushSubscription;
      categories?: unknown;
    };

    const sub = body?.subscription;
    if (
      !sub ||
      typeof sub.endpoint !== 'string' ||
      !sub.keys ||
      typeof sub.keys.p256dh !== 'string' ||
      typeof sub.keys.auth !== 'string'
    ) {
      res.status(400).json({error: 'Invalid push subscription payload.'});
      return;
    }

    try {
      const parsedEndpoint = new URL(sub.endpoint);
      if (parsedEndpoint.protocol !== 'https:') {
        res.status(400).json({error: 'Push endpoint must use HTTPS.'});
        return;
      }
    } catch {
      res.status(400).json({error: 'Malformed push endpoint URL.'});
      return;
    }

    const categories = Array.isArray(body.categories)
      ? body.categories.filter((c): c is string => typeof c === 'string').slice(0, 12)
      : ['All'];

    pushSubscriptions.set(sub.endpoint, {
      subscription: sub,
      categories,
      createdAt: new Date().toISOString(),
    });

    res.json({subscribed: true, activeSubscribers: pushSubscriptions.size});
  });

  app.post('/api/notifications/unsubscribe', (req: Request, res: Response) => {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : '';
    if (endpoint) {
      pushSubscriptions.delete(endpoint);
    }
    res.json({subscribed: false});
  });

  app.post('/api/notifications/test', async (req: Request, res: Response) => {
    try {
      const data = await fetchBloggerArticles(false);
      const latest = data.articles[0];
      if (!latest) {
        res.status(404).json({error: 'No articles found to preview.'});
        return;
      }

      const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : '';
      let pushedRemote = false;

      if (endpoint && pushSubscriptions.has(endpoint)) {
        const entry = pushSubscriptions.get(endpoint)!;
        const payload = JSON.stringify({
          title: `Earth Pulse: ${latest.title}`,
          body: latest.excerpt,
          url: `/?article=${encodeURIComponent(latest.id)}`,
          articleId: latest.id,
          category: latest.categories[0] || 'Environment',
        });
        try {
          await webpush.sendNotification(entry.subscription, payload);
          pushedRemote = true;
        } catch {
          pushedRemote = false;
        }
      }

      res.json({
        ok: true,
        pushedRemote,
        article: latest,
      });
    } catch {
      res.status(500).json({error: 'Failed to dispatch test notification.'});
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  // Periodic background poll every 5 minutes to detect newly published articles on pfearth.blogspot.com
  setInterval(() => {
    void fetchBloggerArticles(true).catch(() => {});
  }, 5 * 60 * 1000);

  // Prime feed cache at startup
  void fetchBloggerArticles(true).catch(() => {});

  const distDir = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
  const runningUnderTsx =
    process.execArgv.some((arg) => arg.includes('tsx')) ||
    process.env.npm_lifecycle_event === 'dev';
  const useViteDevMiddleware =
    process.env.NODE_ENV !== 'production' && (runningUnderTsx || !hasDistBuild);

  if (useViteDevMiddleware) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Earth Pulse server listening on http://localhost:${PORT}`);
  });
}

void startServer();
