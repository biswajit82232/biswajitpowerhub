import { isValidPhone, normalizeIndianMobile } from '../features/leads/validation.js';

/** Keep Admin's saved order while deduplicating formatted variants of the same Indian mobile. */
export function showroomPhones(phones) {
  return [...new Set((Array.isArray(phones) ? phones : [])
    .map((phone) => String(phone ?? '').trim())
    .filter((phone) => /^\+?[\d\s()-]+$/.test(phone))
    .map(normalizeIndianMobile)
    .filter(isValidPhone))];
}
