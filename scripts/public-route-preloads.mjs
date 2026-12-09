import { EXCHANGE_PATH } from '../src/data/exchangePage.js';
import { CUSTOMER_HANDOVER_PAGE } from '../src/data/customerHandoverPage.js';
import { PRICE_COMPARISON } from '../src/data/priceComparison.js';
import { SERVICE_LOCATIONS } from '../src/data/locations.js';

const pages = new Map([
  ['/', 'Home'], ['/scooters', 'Scooters'], ['/accessories', 'Accessories'],
  ['/compare', 'Compare'], ['/community', 'Reviews'], ['/about', 'About'],
  ['/wholesale', 'Wholesale'], ['/service', 'Service'], ['/finance', 'Finance'], ['/finance-terms', 'FinanceTerms'],
  ['/offers', 'Offers'], ['/gallery', 'Gallery'], ['/sales-terms', 'SalesTerms'],
  ['/warranty-service-help', 'WarrantyServiceHelp'], ['/contact', 'Contact'],
  ['/guides', 'Guides'], ['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/social', 'Social'],
  [PRICE_COMPARISON.path, 'PriceComparison'],
  [EXCHANGE_PATH, 'Exchange'],
  [CUSTOMER_HANDOVER_PAGE.path, 'CustomerHandovers'],
  ['/ad-landing', 'AdLanding'],
  ['/areas-we-serve', 'AreasWeServe'],
  ['/best-electric-scooters-berhampore', 'seo/BestElectricScooters'],
  ['/low-budget-electric-scooters-berhampore', 'seo/LowBudgetElectricScooters'],
  ['/no-licence-electric-scooters-west-bengal', 'seo/NoLicenceElectricScooters'],
  ['/battery-upgrade-berhampore', 'seo/BatteryUpgrade'],
  ['/test-ride-berhampore', 'seo/TestRide'],
  ['/electric-scooter-near-me-berhampore', 'seo/NearMeBerhampore'],
  ['/battery-scooty-berhampore', 'seo/BatteryScootyBerhampore'],
  ...SERVICE_LOCATIONS.map(({ slug }) => [`/electric-scooters-${slug}`, 'seo/locationPages']),
]);
const routedDetails = [
  [/^\/scooters\/[^/]+$/, 'ScooterDetails'],
  [/^\/accessories\/[^/]+$/, 'AccessoryDetails'],
  [/^\/guides\/[^/]+$/, 'GuidePost'],
];

/** One same-origin, content-hashed route entry; never trigger a private or unrelated route. */
export function publicRouteEntry(path, manifest = {}) {
  const matched = pages.get(path) || routedDetails.find(([pattern]) => pattern.test(path))?.[1];
  if (!matched) return '';
  const entry = manifest[`src/pages/public/${matched}.jsx`];
  if (!entry?.isDynamicEntry || typeof entry.file !== 'string'
    || !/^assets\/[\w-]+\.js$/.test(entry.file)) return '';
  return `/${entry.file}`;
}

export function stripPublicRoutePreloads(html) {
  return html
    .replace(/<link\s+rel="modulepreload"\s+crossorigin\s+href="[^"]*"\s+data-bph-route-preload>\s*/g, '')
    .replace(/<link\s+rel="preload"\s+as="font"\s+type="font\/woff2"\s+crossorigin\s+href="[^"]*"\s+data-bph-home-font>\s*/g, '');
}

export function addPublicRoutePreload(html, path, manifest) {
  const entry = publicRouteEntry(path, manifest);
  if (!entry) return html;
  const font = path === '/'
    ? '    <link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/caveat-latin-700.woff2" data-bph-home-font>\n'
    : '';
  return html.replace('</head>', `    <link rel="modulepreload" crossorigin href="${entry}" data-bph-route-preload>\n${font}  </head>`);
}
