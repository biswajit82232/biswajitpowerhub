import { isUnverifiedExemptionCopy } from './catalogLicence.js';

/** Public search snippet when an inventory model has no editorial description. */
export function publishedScooterDescription({ name, description } = {}) {
  const supplied = String(description ?? '').trim().replace(/\s+/g, ' ');
  if (supplied && !isUnverifiedExemptionCopy(supplied) && !/^(undefined|null|—|-)$/i.test(supplied)) {
    return supplied.length > 145 ? `${supplied.slice(0, 145).trimEnd()}…` : supplied;
  }
  const model = String(name ?? '').trim() || 'this electric scooter';
  return `Explore ${model} at Biswajit Power Hub, Chunakhali, Berhampore. Ask for current pricing, battery options and test-ride availability.`;
}
