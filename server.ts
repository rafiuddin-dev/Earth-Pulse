import 'dotenv/config';
import http from 'node:http';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_BLOGGER_FEED =
  'https://pfearth.blogspot.com/feeds/posts/default?alt=json&max-results=25';

function sanitizeEnvUrl(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  let cleaned = raw.trim().replace(/^["']|["']$/g, '');
  const mdMatch = cleaned.match(/\[[^\]]*\]\((https?:\/\/[^)]+)\)/);
  if (mdMatch) {
    cleaned = mdMatch[1];
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // ignore malformed URL
  }
  return fallback;
}

const BLOGGER_FEED_URL = sanitizeEnvUrl(
  process.env.BLOGGER_FEED_URL,
  DEFAULT_BLOGGER_FEED
);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const CATEGORY_IMAGES: Record<string, string> = {
  Biodiversity: '/src/assets/images/card_biodiversity_1796491977781.jpg',
  'Climate Change': '/src/assets/images/card_climate_1796491977700.jpg',
  'Sustainable Forestry': '/src/assets/images/card_forestry_1796491977910.jpg',
  'Practical Tips': '/src/assets/images/card_practical_tips_1796491979024.jpg',
};

const FALLBACK_ARTICLES = [
  {
    id: 'pfearth-fallback-1',
    title: 'Old-Growth Canopy Corridors and Mycorrhizal Carbon Networks',
    excerpt:
      'Intact forest corridors store significantly more soil carbon than fragmented plantations while sustaining pollinator and amphibian diversity.',
    contentParagraphs: [
      'Across temperate and tropical watersheds, uninterrupted forest canopies act as both thermal regulators and deep carbon vaults. Recent field surveys highlight that the underground mycorrhizal network connecting mature mother trees transfers water and nutrients to shaded saplings during drought seasons.',
      'When timber extraction fragments these corridors, edge microclimates warm rapidly, drying leaf litter and accelerating soil respiration. Retaining 30-meter riparian buffer strips preserves stream temperatures and sustains native trout and salamander populations.',
      'Community forestry initiatives demonstrate that selective, long-rotation harvesting paired with native understory restoration delivers steady renewable timber without dismantling biodiversity.',
    ],
    category: 'Sustainable Forestry',
    publishedAt: '2026-11-28T09:15:00Z',
    author: 'PF Earth Editorial',
    readTimeMinutes: 5,
    imageUrl: '/src/assets/images/hero_forest_canopy_1796491977548.jpg',
    url: 'https://pfearth.blogspot.com',
    tags: ['Forestry', 'Soil Carbon', 'Canopy'],
    isLiveFeed: false,
  },
  {
    id: 'pfearth-fallback-2',
    title: 'Restoring Urban Riparian Buffers for Native Pollinator Guilds',
    excerpt:
      'Replacing manicured turf along neighborhood creeks with native sedges, milkweed, and willow stakes reduces runoff and triples bee richness.',
    contentParagraphs: [
      'Urban streams often suffer from flash runoff and heat-island warming. Converting even narrow three-meter strips along concrete culverts into tiered native plantings slows storm surges and filters tire-wear particulates before they enter aquifers.',
      'Native solitary bees and hoverflies rely on staggered bloom calendars from early spring willows to late-autumn asters. Multi-species planting palettes keep forage continuous throughout the frost-free season.',
      'Local stewardship groups can track recovery simply by recording pollinator visits per 15-minute sunny window each month.',
    ],
    category: 'Biodiversity',
    publishedAt: '2026-11-22T14:30:00Z',
    author: 'PF Earth Editorial',
    readTimeMinutes: 4,
    imageUrl: '/src/assets/images/card_biodiversity_1796491977781.jpg',
    url: 'https://pfearth.blogspot.com',
    tags: ['Biodiversity', 'Pollinators', 'Watersheds'],
    isLiveFeed: false,
  },
  {
    id: 'pfearth-fallback-3',
    title: 'Alpine Meltwater Shifts and Downstream Forest Resilience',
    excerpt:
      'Earlier spring snowmelt alters soil moisture timing across mountain basins, pushing conservation planners toward drought-tolerant native mixes.',
    contentParagraphs: [
      'High-elevation snowpacks function as natural seasonal reservoirs that release water gradually into valley aquifers through late summer. As spring warming arrives weeks earlier, peak runoff surges before summer evapotranspiration peaks.',
      'Forest managers are responding by restoring high-elevation wetlands and beaver-inspired check dams that hold meltwater in floodplain meadows, recharging groundwater and reducing late-August wildfire severity.',
      'Monitoring local humidity, UV stress, and particulate smoke plumes helps communities prepare respiratory protections alongside long-term watershed restoration.',
    ],
    category: 'Climate Change',
    publishedAt: '2026-11-15T11:00:00Z',
    author: 'PF Earth Editorial',
    readTimeMinutes: 6,
    imageUrl: '/src/assets/images/card_climate_1796491977700.jpg',
    url: 'https://pfearth.blogspot.com',
    tags: ['Climate Change', 'Watersheds', 'Resilience'],
    isLiveFeed: false,
  },
  {
    id: 'pfearth-fallback-4',
    title: 'Zero-Waste Composting, Rain Barrels, and Low-Carbon Weekly Routines',
    excerpt:
      'Practical household adjustments—diverting kitchen scraps from landfills and shifting short errands to transit or bike—cut personal emissions immediately.',
    contentParagraphs: [
      'Organic food scraps buried in anaerobic landfills generate potent methane emissions. Home aerobic compost bins or municipal green-waste collection turn peels and coffee grounds into humus that boosts backyard soil water retention.',
      'Pairing a 200-liter downspout rain barrel with mulched raised beds cuts summer municipal water demand while protecting local storm drains from nutrient spikes.',
      'Tracking daily transit, electricity kilowatt-hours, and plant-forward meals creates concrete visibility over where small weekly shifts yield the largest carbon reductions.',
    ],
    category: 'Practical Tips',
    publishedAt: '2026-11-08T08:45:00Z',
    author: 'PF Earth Editorial',
    readTimeMinutes: 4,
    imageUrl: '/src/assets/images/card_practical_tips_1796491979024.jpg',
    url: 'https://pfearth.blogspot.com',
    tags: ['Practical Tips', 'Composting', 'Low Carbon'],
    isLiveFeed: false,
  },
  {
    id: 'pfearth-fallback-5',
    title: 'Agroforestry Windbreaks: Protecting Topsoil While Sequestering Carbon',
    excerpt:
      'Integrating hedgerows of nitrogen-fixing shrubs and timber oaks between crop fields reduces wind erosion by up to 60 percent.',
    contentParagraphs: [
      'Open monoculture fields lose vital organic topsoil during spring windstorms. Strategic rows of deep-rooted native trees planted perpendicular to prevailing winds break surface gusts and shelter beneficial predatory beetles.',
      'Agroforestry plots simultaneously yield nuts, firewood, and shade for grazing livestock, creating diversified farm income while locking carbon into woody biomass.',
    ],
    category: 'Sustainable Forestry',
    publishedAt: '2026-10-29T16:10:00Z',
    author: 'PF Earth Editorial',
    readTimeMinutes: 5,
    imageUrl: '/src/assets/images/card_forestry_1796491977910.jpg',
    url: 'https://pfearth.blogspot.com',
    tags: ['Agroforestry', 'Soil Health', 'Forestry'],
    isLiveFeed: false,
  },
];

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function mapCategory(tags: string[], title: string, body: string): string {
  const lowerTags = tags.map((t) => t.toLowerCase());
  if (lowerTags.some((t) => t === 'forestry' || t === 'plants')) {
    return 'Sustainable Forestry';
  }
  if (lowerTags.some((t) => t === 'wildlife' || t === 'birds' || t === 'insects')) {
    return 'Biodiversity';
  }
  const combined = `${tags.join(' ')} ${title} ${body}`.toLowerCase();
  if (/tip|guide|how to|compost|recycl|zero waste|garden|habit|solar|practical/.test(combined)) {
    return 'Practical Tips';
  }
  if (/forest|tree|timber|woodland|canopy|reforest|agroforest|fungi|mycorrhiz/.test(combined)) {
    return 'Sustainable Forestry';
  }
  if (/biodivers|wildlife|species|pollinator|bee|bird|wetland|habitat|ecosystem|insect|moth|frog/.test(combined)) {
    return 'Biodiversity';
  }
  return 'Climate Change';
}

function getAqiLabel(aqi: number): 'Good' | 'Moderate' | 'Sensitive' | 'Unhealthy' | 'Very Unhealthy' {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Sensitive';
  if (aqi <= 200) return 'Unhealthy';
  return 'Very Unhealthy';
}

function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Misty / Foggy';
  if (code <= 67) return 'Light Rain';
  if (code <= 77) return 'Snowfall';
  if (code <= 82) return 'Rain Showers';
  return 'Thunderstorms';
}

function buildFallbackEnvironment(city: string, region: string, lat: number, lon: number) {
  const now = new Date();
  const hourlyAqi = Array.from({ length: 12 }, (_, idx) => {
    const d = new Date(now.getTime() + idx * 3600 * 1000);
    const base = 32 + Math.round(Math.sin(idx / 2.2) * 9);
    return {
      time: d.toISOString(),
      aqi: base,
      pm25: Number((base * 0.24).toFixed(1)),
    };
  });
  return {
    city,
    region,
    latitude: lat,
    longitude: lon,
    observedAt: now.toISOString(),
    aqi: 34,
    aqiLabel: 'Good' as const,
    pm25: 8.2,
    pm10: 15.6,
    ozone: 42.0,
    no2: 11.4,
    temperatureC: 18.4,
    humidityPercent: 64,
    uvIndex: 3.6,
    windSpeedKmh: 12.5,
    weatherSummary: 'Partly Cloudy',
    hourlyAqi,
    source: 'fallback' as const,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // 1. Blogger Feed Proxy (https://pfearth.blogspot.com)
  app.get('/api/blog/posts', async (_req: Request, res: Response) => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(BLOGGER_FEED_URL, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; EarthPulse/1.0)',
        },
      });

      if (!response.ok) {
        clearTimeout(timeout);
        throw new Error(`Blogger feed responded ${response.status}`);
      }

      const data = (await response.json()) as {
        feed?: {
          entry?: Array<{
            id?: { $t?: string };
            title?: { $t?: string };
            published?: { $t?: string };
            content?: { $t?: string };
            summary?: { $t?: string };
            author?: Array<{ name?: { $t?: string } }>;
            category?: Array<{ term?: string }>;
            link?: Array<{ rel?: string; href?: string }>;
            media$thumbnail?: { url?: string };
          }>;
        };
      };
      clearTimeout(timeout);

      const entries = data?.feed?.entry || [];
      if (entries.length === 0) {
        return res.json({
          source: 'fallback',
          blogUrl: 'https://pfearth.blogspot.com',
          articles: FALLBACK_ARTICLES,
        });
      }

      const articles = entries.map((entry, idx) => {
        const rawHtml = entry.content?.$t || entry.summary?.$t || '';
        const cleanText = stripHtml(rawHtml);
        const title = entry.title?.$t || 'PF Earth Environmental Dispatch';
        const tags = (entry.category || []).map((c) => c.term || '').filter(Boolean);
        const category = mapCategory(tags, title, cleanText);
        const altLink =
          entry.link?.find((l) => l.rel === 'alternate')?.href || 'https://pfearth.blogspot.com';

        const paragraphs = cleanText
          .split(/(?<=[.!?])\s+(?=[A-Z])/)
          .reduce<string[]>((acc, sentence) => {
            const last = acc[acc.length - 1];
            if (!last || last.length > 260) {
              acc.push(sentence);
            } else {
              acc[acc.length - 1] = `${last} ${sentence}`;
            }
            return acc;
          }, [])
          .filter(Boolean);

        const imgMatch = rawHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
        const highResThumb = entry.media$thumbnail?.url?.replace(/\/s\d+[^/]*\//, '/s1200/');
        const thumbUrl =
          (imgMatch ? imgMatch[1] : '') ||
          highResThumb ||
          CATEGORY_IMAGES[category] ||
          FALLBACK_ARTICLES[idx % FALLBACK_ARTICLES.length].imageUrl;

        const words = cleanText.split(/\s+/).filter(Boolean).length;
        return {
          id: entry.id?.$t || `pfearth-live-${idx}`,
          title,
          excerpt:
            cleanText.slice(0, 185) + (cleanText.length > 185 ? '...' : '') ||
            'Read the latest environmental analysis from PF Earth.',
          contentParagraphs: paragraphs.length > 0 ? paragraphs : [cleanText],
          category,
          publishedAt: entry.published?.$t || new Date().toISOString(),
          author: entry.author?.[0]?.name?.$t || 'PF Earth',
          readTimeMinutes: Math.max(2, Math.ceil(words / 180)),
          imageUrl: thumbUrl,
          url: altLink,
          tags: tags.length > 0 ? tags.slice(0, 4) : [category],
          isLiveFeed: true,
        };
      });

      return res.json({
        source: 'live',
        blogUrl: 'https://pfearth.blogspot.com',
        articles,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Blogger feed fetch failed:', errMsg);
      return res.json({
        source: 'fallback',
        error: errMsg,
        blogUrl: 'https://pfearth.blogspot.com',
        articles: FALLBACK_ARTICLES,
      });
    }
  });

  // 2. Geocoding City Search (Open-Meteo)
  app.get('/api/cities', async (req: Request, res: Response) => {
    const query = String(req.query.q || '').trim();
    if (query.length < 2) {
      return res.json({ results: [] });
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        query
      )}&count=6&language=en&format=json`;
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!response.ok) throw new Error('Geocoding failed');
      const data = (await response.json()) as {
        results?: Array<{
          id: number;
          name: string;
          country: string;
          admin1?: string;
          latitude: number;
          longitude: number;
        }>;
      };
      return res.json({ results: data.results || [] });
    } catch {
      const presets = [
        { id: 1, name: 'Portland', country: 'United States', admin1: 'Oregon', latitude: 45.5152, longitude: -122.6784 },
        { id: 2, name: 'Vancouver', country: 'Canada', admin1: 'British Columbia', latitude: 49.2827, longitude: -123.1207 },
        { id: 3, name: 'Oslo', country: 'Norway', admin1: 'Oslo', latitude: 59.9139, longitude: 10.7522 },
        { id: 4, name: 'Dhaka', country: 'Bangladesh', admin1: 'Dhaka', latitude: 23.8103, longitude: 90.4125 },
        { id: 5, name: 'Tokyo', country: 'Japan', admin1: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
        { id: 6, name: 'London', country: 'United Kingdom', admin1: 'England', latitude: 51.5072, longitude: -0.1276 },
      ].filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));
      return res.json({ results: presets });
    }
  });

  // 3. Real-Time Environmental & Air Quality Telemetry (Open-Meteo)
  app.get('/api/environment', async (req: Request, res: Response) => {
    const lat = Number(req.query.lat) || 45.5152;
    const lon = Number(req.query.lon) || -122.6784;
    const city = String(req.query.city || 'Portland');
    const region = String(req.query.region || 'Oregon, US');

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const weatherBase = sanitizeEnvUrl(
        process.env.OPEN_METEO_FORECAST_URL,
        'https://api.open-meteo.com/v1/forecast'
      );
      const airBase = sanitizeEnvUrl(
        process.env.OPEN_METEO_AIR_QUALITY_URL,
        'https://air-quality-api.open-meteo.com/v1/air-quality'
      );

      const weatherUrl = `${weatherBase}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,uv_index,wind_speed_10m,weather_code&timezone=auto`;
      const airUrl = `${airBase}?latitude=${lat}&longitude=${lon}&current=us_aqi,pm10,pm2_5,ozone,nitrogen_dioxide&hourly=us_aqi,pm2_5&forecast_days=1&timezone=auto`;

      const [weatherRes, airRes] = await Promise.all([
        fetch(weatherUrl, { signal: controller.signal }),
        fetch(airUrl, { signal: controller.signal }),
      ]);
      clearTimeout(timeout);

      if (!weatherRes.ok || !airRes.ok) {
        throw new Error('Open-Meteo request failed');
      }

      const weatherJson = (await weatherRes.json()) as {
        current?: {
          time?: string;
          temperature_2m?: number;
          relative_humidity_2m?: number;
          uv_index?: number;
          wind_speed_10m?: number;
          weather_code?: number;
        };
      };

      const airJson = (await airRes.json()) as {
        current?: {
          time?: string;
          us_aqi?: number;
          pm10?: number;
          pm2_5?: number;
          ozone?: number;
          nitrogen_dioxide?: number;
        };
        hourly?: {
          time?: string[];
          us_aqi?: Array<number | null>;
          pm2_5?: Array<number | null>;
        };
      };

      const aqi = Math.round(airJson.current?.us_aqi ?? 32);
      const times = airJson.hourly?.time || [];
      const aqis = airJson.hourly?.us_aqi || [];
      const pms = airJson.hourly?.pm2_5 || [];

      const hourlyAqi = times.slice(0, 12).map((t, i) => ({
        time: t,
        aqi: Math.round(aqis[i] ?? aqi),
        pm25: Number((pms[i] ?? airJson.current?.pm2_5 ?? 8).toFixed(1)),
      }));

      return res.json({
        city,
        region,
        latitude: lat,
        longitude: lon,
        observedAt: weatherJson.current?.time || new Date().toISOString(),
        aqi,
        aqiLabel: getAqiLabel(aqi),
        pm25: Number((airJson.current?.pm2_5 ?? 8.1).toFixed(1)),
        pm10: Number((airJson.current?.pm10 ?? 14.3).toFixed(1)),
        ozone: Number((airJson.current?.ozone ?? 41.0).toFixed(1)),
        no2: Number((airJson.current?.nitrogen_dioxide ?? 10.2).toFixed(1)),
        temperatureC: Number((weatherJson.current?.temperature_2m ?? 18.0).toFixed(1)),
        humidityPercent: Math.round(weatherJson.current?.relative_humidity_2m ?? 60),
        uvIndex: Number((weatherJson.current?.uv_index ?? 3.2).toFixed(1)),
        windSpeedKmh: Number((weatherJson.current?.wind_speed_10m ?? 11.0).toFixed(1)),
        weatherSummary: describeWeatherCode(weatherJson.current?.weather_code ?? 1),
        hourlyAqi,
        source: 'live',
      });
    } catch {
      return res.json(buildFallbackEnvironment(city, region, lat, lon));
    }
  });

  // 4. AI Eco-Coach (Gemini 4 Hydrogen, Server-Side)
  app.post('/api/ai/eco-coach', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
      }

      const { message, history, carbonContext, environmentContext } = req.body as {
        message?: string;
        history?: Array<{ role: string; text: string }>;
        carbonContext?: {
          weeklyTotalKg: number;
          monthlyGoalKg: number;
          topSource: string;
          recentEntriesCount: number;
        };
        environmentContext?: {
          city: string;
          aqi: number;
          aqiLabel: string;
          pm25: number;
          temperatureC: number;
          uvIndex: number;
        };
      };

      if (!message || !message.trim()) {
        return res.status(400).json({ error: 'Message is required.' });
      }

      const contextBlock = [
        environmentContext
          ? `User Local Environment (${environmentContext.city}): US AQI ${environmentContext.aqi} (${environmentContext.aqiLabel}), PM2.5 ${environmentContext.pm25} ug/m3, Temp ${environmentContext.temperatureC} C, UV Index ${environmentContext.uvIndex}.`
          : 'User Local Environment: Not yet shared.',
        carbonContext
          ? `User Carbon Footprint Context: Weekly total ${carbonContext.weeklyTotalKg.toFixed(
              1
            )} kg CO2e across ${carbonContext.recentEntriesCount} logs, Monthly target ${
              carbonContext.monthlyGoalKg
            } kg CO2e, Largest emission driver: ${carbonContext.topSource}.`
          : 'User Carbon Footprint Context: No logs recorded yet.',
      ].join('\n');

      const recentHistory = (history || [])
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Eco-Coach'}: ${m.text}`)
        .join('\n');

      const prompt = `${contextBlock}\n\n${
        recentHistory ? `Recent conversation:\n${recentHistory}\n\n` : ''
      }User question: ${message.trim()}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are Earth Pulse Eco-Coach, a practical, scientifically grounded environmental and conservation advisor affiliated with the PF Earth editorial mission. Analyze the user carbon footprint metrics and local air quality provided in context to give specific, realistic, high-impact actions. Keep responses concise (3-5 short sentences or 3 clear bullet points), warm, encouraging, and free of filler.',
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'Empty response returned from Gemini.' });
      }

      return res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reach Gemini API.';
      return res.status(500).json({ error: msg });
    }
  });

  // 5. AI Nature & Ecosystem Observer (Multimodal Image Analysis, Server-Side)
  app.post('/api/ai/observe-ecosystem', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
      }

      const { imageBase64, mimeType, note } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        note?: string;
      };

      if (!imageBase64 || !mimeType) {
        return res.status(400).json({ error: 'An image file is required for ecosystem observation.' });
      }

      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: `Identify the plant, tree, wildlife, or environmental issue (such as air/water pollution, erosion, deforestation, or invasive species) shown in this image. Assess its ecological health and provide actionable conservation advice.${
                note ? ` User field note: ${note}` : ''
              }`,
            },
          ],
        },
        config: {
          systemInstruction:
            'You are a field ecologist and conservation botanist for Earth Pulse. Inspect the uploaded photograph carefully and return accurate identification, ecological health status, and practical stewardship recommendations.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              speciesOrSubject: {
                type: Type.STRING,
                description: 'Common and scientific name (if biological) or concise title of environmental subject.',
              },
              category: {
                type: Type.STRING,
                description: 'Must be one of: Plant / Tree, Wildlife, Ecosystem Health, Environmental Issue.',
              },
              confidence: {
                type: Type.STRING,
                description: 'Brief visual confidence assessment such as High, Moderate, or Preliminary.',
              },
              healthStatus: {
                type: Type.STRING,
                description: 'Must be one of: Thriving, Moderate Stress, Needs Attention, Critical Threat.',
              },
              ecosystemRole: {
                type: Type.STRING,
                description: 'One concise sentence explaining its role in local biodiversity or watershed health.',
              },
              observations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 visual indicators observed in the photograph.',
              },
              conservationAdvice: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 4 concrete, safe conservation or remediation steps.',
              },
            },
          },
        },
      });

      const rawJson = (response.text || '{}').trim();
      const parsed = JSON.parse(rawJson);
      return res.json({ observation: parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ecosystem analysis failed.';
      return res.status(500).json({ error: msg });
    }
  });

  const httpServer = http.createServer(app);

  // Vite dev middleware vs static production serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Earth Pulse server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Earth Pulse server:', err);
  process.exit(1);
});
