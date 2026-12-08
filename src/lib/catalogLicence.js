export const LICENCE_ANSWER_EN = 'Requirements depend on the exact model and its documentation. A quoted top speed alone is not proof of exemption. Ask the showroom to confirm the licence and registration requirements before buying or riding.';
export const LICENCE_ANSWER_BN = 'লাইসেন্স ও রেজিস্ট্রেশনের প্রয়োজনীয়তা নির্দিষ্ট মডেল ও তার নথির ওপর নির্ভর করে। শুধু উল্লেখ করা সর্বোচ্চ গতি ছাড়ের প্রমাণ নয়। কেনার বা চালানোর আগে শোরুম থেকে ওই মডেলের নিয়ম ও নথি যাচাই করে নিন।';
export const LICENCE_GUIDE_DESCRIPTION = 'Learn what to check about licence and registration before choosing a low-speed electric scooter in West Bengal. Biswajit Power Hub, Berhampore.';

export function hasListedLicenceAndRegistrationExemptions(scooter) {
  return scooter?.noLicence === true && scooter?.noRegistration === true;
}
