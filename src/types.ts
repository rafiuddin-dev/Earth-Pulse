export type BlogCategory =
  | 'All'
  | 'Biodiversity'
  | 'Climate Change'
  | 'Sustainable Forestry'
  | 'Practical Tips';

export interface BlogArticle {
  id: string;
  title: string;
  excerpt: string;
  contentParagraphs: string[];
  category: Exclude<BlogCategory, 'All'>;
  publishedAt: string;
  author: string;
  readTimeMinutes: number;
  imageUrl: string;
  url: string;
  tags: string[];
  isLiveFeed: boolean;
}

export interface HourlyAqiPoint {
  time: string;
  aqi: number;
  pm25: number;
}

export interface EnvironmentData {
  city: string;
  region: string;
  latitude: number;
  longitude: number;
  observedAt: string;
  aqi: number;
  aqiLabel: 'Good' | 'Moderate' | 'Sensitive' | 'Unhealthy' | 'Very Unhealthy';
  pm25: number;
  pm10: number;
  ozone: number;
  no2: number;
  temperatureC: number;
  humidityPercent: number;
  uvIndex: number;
  windSpeedKmh: number;
  weatherSummary: string;
  hourlyAqi: HourlyAqiPoint[];
  source: 'live' | 'fallback';
}

export interface CitySearchResult {
  id: number;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export type TransportMode = 'walk_bike' | 'transit' | 'ev' | 'car' | 'flight';
export type DietType = 'plant_based' | 'balanced' | 'meat_heavy';

export interface CarbonLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  transportMode: TransportMode;
  distanceKm: number;
  electricityKwh: number;
  diet: DietType;
  recycledItems: number;
  totalKgCo2: number;
  breakdown: {
    transport: number;
    energy: number;
    diet: number;
    recyclingCredit: number;
  };
  note?: string;
}

export interface EcoCoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface EcosystemObservationResult {
  speciesOrSubject: string;
  category: 'Plant / Tree' | 'Wildlife' | 'Ecosystem Health' | 'Environmental Issue';
  confidence: string;
  healthStatus: 'Thriving' | 'Moderate Stress' | 'Needs Attention' | 'Critical Threat';
  ecosystemRole: string;
  observations: string[];
  conservationAdvice: string[];
}
