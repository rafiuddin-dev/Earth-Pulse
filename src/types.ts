export interface ArticleBlock {
  type: 'heading' | 'paragraph';
  text: string;
}

export interface EarthPulseArticle {
  id: string;
  title: string;
  published: string;
  updated: string;
  author: string;
  categories: string[];
  url: string;
  thumbnailUrl: string | null;
  excerpt: string;
  readTimeMinutes: number;
  blocks: ArticleBlock[];
}

export interface ArticlesResponse {
  blogTitle: string;
  blogSubtitle: string;
  blogUrl: string;
  totalResults: number;
  syncedAt: string;
  latestArticleId: string | null;
  articles: EarthPulseArticle[];
  categories: string[];
}

export interface SentinelStation {
  id: string;
  name: string;
  biome: string;
  region: string;
  lat: number;
  lon: number;
}

export interface HourlyAqiPoint {
  time: string;
  usAqi: number | null;
  pm25: number | null;
}

export interface EnvironmentTelemetry {
  locationLabel: string;
  lat: number;
  lon: number;
  fetchedAt: string;
  timezone: string;
  usAqi: number;
  europeanAqi: number;
  aqiStatus: 'Good' | 'Moderate' | 'Sensitive' | 'Unhealthy';
  pm25: number;
  pm10: number;
  ozone: number;
  no2: number;
  co: number;
  uvIndex: number;
  temperatureC: number;
  apparentTempC: number;
  humidity: number;
  windKmh: number;
  precipitationMm: number;
  cloudCover: number;
  dailyMaxC: number;
  dailyMinC: number;
  hourlyTrend: HourlyAqiPoint[];
}

export interface CarbonLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: 'transport' | 'energy' | 'food' | 'conservation';
  label: string;
  deltaKgCo2: number; // positive = emission, negative = reduction/offset
}

export interface CarbonBaseline {
  commuteMode: 'transit' | 'car_petrol' | 'car_ev' | 'bike_walk' | 'remote';
  weeklyCommuteKm: number;
  dietStyle: 'omnivore' | 'flexitarian' | 'vegetarian' | 'plant_based';
  homeRenewablePct: number;
  monthlyFlights: number;
}
