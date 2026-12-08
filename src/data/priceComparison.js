export const PRICE_COMPARISON = Object.freeze({
  path: '/electric-scooter-price-comparison-berhampore',
  linkLabel: 'Price Comparison',
  title: 'Electric Scooter Price Comparison in Berhampore | Biswajit Power Hub',
  heading: 'Compare low-speed electric scooter prices',
  description: 'Compare Biswajit Power Hub’s dated Single Light price with published low-speed electric scooter prices from Zelio and Lectrix. See the batteries, price basis and what to check in a Berhampore showroom quote.',
  dateISO: '2026-12-08',
  dateLabel: '8 December 2026',
  note: 'This is a dated comparison of published prices, not a survey of Berhampore dealers, a like-for-like test or a guarantee of savings. These scooters have different batteries and specifications. Confirm current availability and the final written price before buying.',
});

export const PRICE_EXAMPLES = Object.freeze([
  {
    name: 'Biswajit Power Hub Single Light',
    battery: '60V 30Ah lead-acid',
    price: 40999,
    basis: 'Published Berhampore showroom price with the selected battery. Confirm charger and any additional charges in your quote.',
    source: '/scooters/single-light',
    sourceLabel: 'Single Light model and current pricing',
  },
  {
    name: 'Zelio Eeva Eco LX',
    battery: '60V 32Ah lead-acid',
    price: 50659,
    basis: 'Manufacturer price list for Haryana, Uttar Pradesh and Punjab only. Not a West Bengal dealer quote.',
    source: 'https://www.zelioebikes.com/battery-scooty-price-list-2/',
    sourceLabel: 'Zelio manufacturer price list',
  },
  {
    name: 'Lectrix SX25',
    battery: 'Entry price; confirm the exact battery with a dealer',
    price: 54999,
    basis: 'Manufacturer’s starting ex-showroom price including charger, excluding insurance, road tax and registration. Not a Berhampore dealer quote.',
    source: 'https://www.lectrixev.com/products/sx25',
    sourceLabel: 'Lectrix manufacturer product page',
  },
]);

export const PRICE_CHECKLIST = [
  'Match the battery chemistry, voltage and capacity. A more expensive pack may offer a different range or warranty.',
  'Ask which battery, charger, taxes and other charges are included in the final written price.',
  'Compare battery and vehicle warranty terms, then take a test ride before you decide.',
];

export function priceGap(benchmark) {
  return Math.max(0, benchmark.price - PRICE_EXAMPLES[0].price);
}
