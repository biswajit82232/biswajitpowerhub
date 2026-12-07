/** Owner-confirmed business facts shared by browser and build-time SEO output. */
export const SHOWROOM_PIN = '742102';
export const GOOGLE_SITE_VERIFICATION = 'i7ZV3v15rZCMeMs5KSyNfy6K23jgYYdZ-EhhQGGbcqo';

export function canonicalizeShowroomAddress(address = {}) {
  // Admin's older persisted row may contain the incorrect PIN. Keep every
  // unrelated address field and map destination while resolving it publicly.
  return { ...address, pincode: SHOWROOM_PIN };
}

