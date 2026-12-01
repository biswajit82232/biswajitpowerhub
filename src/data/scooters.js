/**
 * Seed scooter catalog — used as a fallback / demo dataset when Supabase
 * is not configured, and as the seed source for `supabase/seed.sql`.
 *
 * Pack prices and ranges come from the shared battery list (Standard is
 * included in the starting price, Lithium Pro adds its extra). A pack keeps
 * a pinned price or range only where this model does not follow that list.
 *
 * All models are LOW-SPEED, NON-RTO electric scooters (<= 25 km/h).
 */

import { DEFAULT_REAL_RANGE_FACTOR } from '../lib/rangeDefaults.js';
import { buildVariantsFromBatteries, stampCatalogVariants } from '../lib/batteryPricing.js';
import { BATTERIES } from './batteries.js';

function catalogVariants(price, range, options) {
  const built = buildVariantsFromBatteries({ price, range, batteryOptions: options }, BATTERIES);
  return stampCatalogVariants(built, options);
}

const SHARED = {
  brand: 'PowerHub',
  topSpeed: 25,
  chargingTime: '4–5 hrs',
  warranty: '1 year motor & controller',
  batteryWarranty: '6 months',
  motor: '250W BLDC Hub Motor',
  noLicence: true,
  noRegistration: true,
  stock: 'in_stock',
  realRangeFactor: DEFAULT_REAL_RANGE_FACTOR,
  isBudget: false,
  isPremium: false,
  colors: ['Pearl White', 'Matte Black', 'Sky Blue'],
  features: [
    'LED headlamp & tail lamp',
    'Digital LCD console',
    'Regenerative braking',
    'Side-stand motor cut-off',
    'Comfortable wide seat',
    'Home charging from any 5A socket',
  ],
  benefits: [
    'No licence required for eligible riders',
    'No registration paperwork',
    'Two battery options — pick what fits your budget',
    'Low running cost vs petrol',
  ],
};

export const SCOOTERS = [
  {
    id: 'single-light',
    name: 'Single Light',
    tagline: 'Compact, budget-friendly city runabout',
    price: 38999,
    range: 50,
    hue: 'blue',
    images: [],
    weight: '58 kg',
    loadCapacity: '130 kg',
    featured: true,
    description:
      'The Single Light is our most accessible electric scooter in Berhampore — perfect for short daily hops, school drops, and market runs across Murshidabad. Lightweight and easy to handle in narrow lanes, with no licence or RTO registration required for this low-speed model. Choose Standard or Lithium Pro battery at Biswajit Power Hub, Chunakhali.',
    variants: catalogVariants(38999, 50, [
      { id: 'standard' },
      { id: 'lithium-pro' },
    ]),
    ...SHARED,
    isBudget: true,
  },
  {
    id: 'double-light',
    name: 'Double Light',
    tagline: 'Everyday errands, extra comfort',
    price: 40999,
    range: 60,
    hue: 'teal',
    images: [],
    weight: '65 kg',
    loadCapacity: '140 kg',
    featured: true,
    description:
      'The Double Light balances comfort and practicality for daily shop runs and town commutes in Berhampore and Murshidabad. Generous range on both battery options, with a planted ride that replaces petrol scooters effortlessly — no licence needed on this low-speed EV at Biswajit Power Hub.',
    variants: catalogVariants(40999, 60, [
      { id: 'standard' },
      { id: 'lithium-pro' },
    ]),
    ...SHARED,
    isBudget: true,
  },
  {
    id: 'activa',
    name: 'Activa',
    tagline: 'Long-range comfort for longer trips',
    price: 45999,
    range: 80,
    hue: 'green',
    images: [],
    weight: '72 kg',
    loadCapacity: '150 kg',
    featured: true,
    description:
      'The Activa Electric Scooter is built for riders in Berhampore who need serious range — Murshidabad district trips on a single charge. Spacious, comfortable, and dependable, with Standard or Lithium Pro batteries. No licence, no registration for this low-speed model. Test ride at Chunakhali Bus Stand.',
    // Lithium Pro is ₹1,000 above the shared extra, so this model keeps that price.
    variants: catalogVariants(45999, 80, [
      { id: 'standard' },
      { id: 'lithium-pro', price: 57999 },
    ]),
    ...SHARED,
    isPremium: true,
    chargingTime: '5–6 hrs',
  },
  {
    id: 'zoom',
    name: 'Zoom',
    tagline: 'Premium pickup, smooth daily commute',
    price: 42999,
    range: 70,
    hue: 'indigo',
    images: [],
    weight: '75 kg',
    loadCapacity: '155 kg',
    featured: true,
    description:
      'The Zoom Electric Scooter delivers a premium ride feel with strong pickup and smooth handling for office commutes across Berhampore. Choose Standard for value or Lithium Pro for maximum range. Low-speed, no licence required. Visit Biswajit Power Hub in Murshidabad for a free test ride.',
    // This model's Lithium Pro price and 120 km range stay pinned.
    variants: catalogVariants(42999, 70, [
      { id: 'standard' },
      { id: 'lithium-pro', price: 54999, range: 120 },
    ]),
    ...SHARED,
    isBudget: true,
    isPremium: true,
    chargingTime: '5–6 hrs',
  },
];

export const STOCK_LABELS = {
  in_stock: { label: 'In Stock', tone: 'success' },
  low_stock: { label: 'Few Left', tone: 'warning' },
  out_of_stock: { label: 'Out of Stock', tone: 'danger' },
};
