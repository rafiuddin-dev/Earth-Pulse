import type {SentinelStation} from '../types';

export const EARTH_IMAGES = {
  heroForest: '/src/assets/images/hero_ancient_forest_1796305230808.jpg',
  forestry: '/src/assets/images/category_forestry_1796305232666.jpg',
  wildlife: '/src/assets/images/category_wildlife_1796305231565.jpg',
  plants: '/src/assets/images/category_plants_1796305231997.jpg',
  climate: '/src/assets/images/category_climate_1796305232910.jpg',
  insects: '/src/assets/images/category_insects_1796305233436.jpg',
} as const;

export function getCategoryFallbackImage(categories: string[]): string {
  const joined = categories.join(' ').toLowerCase();
  if (joined.includes('forest')) return EARTH_IMAGES.forestry;
  if (joined.includes('wildlife') || joined.includes('bird')) return EARTH_IMAGES.wildlife;
  if (joined.includes('plant')) return EARTH_IMAGES.plants;
  if (joined.includes('insect')) return EARTH_IMAGES.insects;
  return EARTH_IMAGES.climate;
}

export const SENTINEL_STATIONS: SentinelStation[] = [
  {
    id: 'sundarbans',
    name: 'Sundarbans Reserve',
    biome: 'Mangrove Delta',
    region: 'Bay of Bengal',
    lat: 21.9497,
    lon: 89.1833,
  },
  {
    id: 'amazon',
    name: 'Manaus Canopy',
    biome: 'Tropical Rainforest',
    region: 'Amazon Basin',
    lat: -3.119,
    lon: -60.0217,
  },
  {
    id: 'borneo',
    name: 'Kinabatangan Basin',
    biome: 'Dipterocarp Forest',
    region: 'Sabah, Borneo',
    lat: 5.4204,
    lon: 118.0964,
  },
  {
    id: 'congo',
    name: 'Cuvette Centrale',
    biome: 'Peatland Forest',
    region: 'Congo Basin',
    lat: 0.4162,
    lon: 18.2896,
  },
  {
    id: 'olympic',
    name: 'Hoh Rainforest',
    biome: 'Temperate Old-Growth',
    region: 'Pacific Northwest',
    lat: 47.8609,
    lon: -123.9348,
  },
  {
    id: 'boreal',
    name: 'Tanana Taiga',
    biome: 'Boreal Forest',
    region: 'Interior Alaska',
    lat: 64.8378,
    lon: -147.7164,
  },
];

export interface ConservationTip {
  id: string;
  title: string;
  category: 'Forestry' | 'Biodiversity' | 'Carbon' | 'Water';
  summary: string;
  actionStep: string;
  co2SavedKg: number;
  timeRequired: string;
  impactDetail: string;
  conditionMatch?: 'high_aqi' | 'high_uv' | 'dry_wind' | 'always';
}

export const CONSERVATION_TIPS: ConservationTip[] = [
  {
    id: 'native-understory',
    title: 'Plant Native Understory & Pollinator Borders',
    category: 'Biodiversity',
    summary:
      'Replace sterile turf patches with regionally native perennials, ferns, and flowering shrubs to rebuild insect and songbird corridors.',
    actionStep: 'Add at least 3 native nectar or host plant species to a balcony, yard, or community bed.',
    co2SavedKg: 4.5,
    timeRequired: '45 min',
    impactDetail: 'Supports up to 14x more native Lepidoptera larvae than ornamental lawns.',
    conditionMatch: 'always',
  },
  {
    id: 'fsc-paper-audit',
    title: 'Switch Household Paper to 100% Post-Consumer Fiber',
    category: 'Forestry',
    summary:
      'Virgin pulp harvesting drives boreal and tropical canopy loss. Post-consumer recycled or FSC-certified paper preserves intact old-growth stands.',
    actionStep: 'Audit tissue, notebook, and packaging purchases and switch to 100% recycled fiber.',
    co2SavedKg: 3.2,
    timeRequired: '10 min',
    impactDetail: 'Saves roughly 24 kg of wood fiber and reduces pulping water demand by 50%.',
    conditionMatch: 'always',
  },
  {
    id: 'low-emission-commute',
    title: 'Replace Short Solo Car Trips on Elevated Particulate Days',
    category: 'Carbon',
    summary:
      'Cold-start vehicle exhaust spikes fine PM2.5 and ground-level ozone. Walking, cycling, or rail transit directly lowers local particulate burden.',
    actionStep: 'Swap one round-trip car commute under 8 km for walking, cycling, or public transit.',
    co2SavedKg: 2.6,
    timeRequired: 'Daily habit',
    impactDetail: 'Cuts tailpipe NOx and PM2.5 emissions while saving ~2.6 kg CO2e per trip.',
    conditionMatch: 'high_aqi',
  },
  {
    id: 'shade-cooling-water',
    title: 'Mulch Exposed Soil & Water Root Zones at Dawn',
    category: 'Water',
    summary:
      'High UV and warm midday air evaporate up to 40% of surface irrigation before roots absorb it. Leaf mulch insulates soil microbes.',
    actionStep: 'Apply 5 cm of shredded leaf litter or bark mulch around trees and water before 8:00 AM.',
    co2SavedKg: 1.1,
    timeRequired: '20 min',
    impactDetail: 'Reduces garden irrigation volume by 30–50% and protects soil fungal networks.',
    conditionMatch: 'high_uv',
  },
  {
    id: 'plant-forward-week',
    title: 'Choose Three Plant-Forward Dinners This Week',
    category: 'Carbon',
    summary:
      'Pasture expansion and feed-crop monocultures remain leading drivers of forest clearing. Shifting protein sources relieves agricultural land pressure.',
    actionStep: 'Cook three legume, grain, and seasonal vegetable dinners instead of ruminant meat.',
    co2SavedKg: 5.4,
    timeRequired: '3 meals',
    impactDetail: 'Lowers food-chain emissions by ~5.4 kg CO2e and reduces freshwater footprint.',
    conditionMatch: 'always',
  },
  {
    id: 'dark-sky-wildlife',
    title: 'Shield Outdoor Lighting During Bird Migration Nights',
    category: 'Biodiversity',
    summary:
      'Artificial skyglow disorients nocturnal migratory songbirds and disrupts pollinator circadian rhythms.',
    actionStep: 'Turn off decorative exterior lights after 10:00 PM or switch to warm downward-shielded bulbs.',
    co2SavedKg: 0.8,
    timeRequired: '5 min',
    impactDetail: 'Reduces bird collision risk and protects nocturnal moth pollination.',
    conditionMatch: 'always',
  },
  {
    id: 'fire-safe-brush',
    title: 'Clear Dry Leaf Litter Away from Ignition Zones Safely',
    category: 'Forestry',
    summary:
      'Dry winds increase surface fire spread at the urban-wildland edge. Composting dry brush turns fuel load into moisture-holding humus.',
    actionStep: 'Compost dry twigs within 1.5 m of structures while keeping deep forest floor litter intact.',
    co2SavedKg: 1.5,
    timeRequired: '30 min',
    impactDetail: 'Lowers wildfire ember risk and sequesters organic carbon into garden topsoil.',
    conditionMatch: 'dry_wind',
  },
  {
    id: 'cold-wash-line-dry',
    title: 'Cold-Water Wash & Air-Dry Laundry Cycle',
    category: 'Carbon',
    summary:
      'Heating wash water accounts for up to 80% of a washer cycle energy load; air drying eliminates tumble-dryer draw.',
    actionStep: 'Run your next two laundry loads at 20°C/cold and air-dry on a rack or line.',
    co2SavedKg: 2.1,
    timeRequired: '2 cycles',
    impactDetail: 'Cuts household laundry electricity use by over 65% and extends textile lifespan.',
    conditionMatch: 'always',
  },
];

export const QUICK_CARBON_ACTIONS: Array<{
  id: string;
  category: 'transport' | 'energy' | 'food' | 'conservation';
  label: string;
  deltaKgCo2: number;
}> = [
  {
    id: 'bike-commute',
    category: 'transport',
    label: 'Cycled or walked instead of driving (10 km)',
    deltaKgCo2: -2.4,
  },
  {
    id: 'plant-meal',
    category: 'food',
    label: 'Plant-based meal instead of beef',
    deltaKgCo2: -2.9,
  },
  {
    id: 'public-rail',
    category: 'transport',
    label: 'Used electric rail or bus commute',
    deltaKgCo2: -1.5,
  },
  {
    id: 'line-dry',
    category: 'energy',
    label: 'Cold wash & air-dried laundry',
    deltaKgCo2: -1.1,
  },
  {
    id: 'plant-tree',
    category: 'conservation',
    label: 'Planted or sponsored a native sapling (annualized offset)',
    deltaKgCo2: -21.8,
  },
  {
    id: 'car-trip',
    category: 'transport',
    label: 'Logged petrol car journey (25 km)',
    deltaKgCo2: 4.8,
  },
];
