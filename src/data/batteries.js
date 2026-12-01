/**
 * Battery packs sold across scooty models.
 *
 * extraPrice is added to the scooty's starting price.
 * extraKm is added to the scooty's starting range.
 * The pack with extraPrice 0 is the one included in that starting price.
 *
 * Demo / fallback only. The live list is saved from Admin → Batteries.
 */

export const BATTERIES = [
  {
    id: 'standard',
    name: 'Standard',
    voltage: 48,
    ah: 24,
    warranty: '6 months',
    extraPrice: 0,
    extraKm: 0,
    sort: 0,
  },
  {
    id: 'lithium-pro',
    name: 'Lithium Pro',
    voltage: 48,
    ah: 40,
    warranty: '2 years',
    extraPrice: 11000,
    extraKm: 15,
    sort: 1,
  },
];
