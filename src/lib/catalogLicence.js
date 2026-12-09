export const LICENCE_ANSWER_EN = 'Customers are responsible for checking the requirements for the exact scooter and meeting all applicable licence, registration, insurance and road-use requirements before riding on public roads. A quoted top speed alone is not proof of exemption. Ask the showroom for the model documents and confirm with the transport authority if unsure.';
export const LICENCE_ANSWER_BN = 'পাবলিক রাস্তায় চালানোর আগে নির্দিষ্ট স্কুটির জন্য প্রযোজ্য নিয়ম যাচাই করা এবং প্রয়োজনীয় ড্রাইভিং লাইসেন্স, রেজিস্ট্রেশন ও বীমা নিশ্চিত করা গ্রাহকের দায়িত্ব। শুধু উল্লেখ করা সর্বোচ্চ গতি ছাড়ের প্রমাণ নয়। শোরুমে মডেলের নথি চেয়ে নিন এবং সন্দেহ হলে পরিবহন দপ্তরে যাচাই করুন।';
export const LICENCE_GUIDE_DESCRIPTION = 'Learn what to check about licence and registration before choosing a low-speed electric scooter in West Bengal. Biswajit Power Hub, Berhampore.';

export function hasListedLicenceAndRegistrationExemptions(scooter) {
  return scooter?.noLicence === true && scooter?.noRegistration === true;
}

/** Marketing text inherited from old inventory is not model documentation. */
export function isUnverifiedExemptionCopy(value) {
  return /\bno[- ]licen[cs]e\b|\bno (?:rto )?registration\b|\blicen[cs]e (?:is )?not required\b|\bwithout (?:a )?(?:driving )?licen[cs]e\b|লাইসেন্স লাগে না|রেজিস্ট্রেশন লাগে না/i.test(String(value ?? ''));
}
