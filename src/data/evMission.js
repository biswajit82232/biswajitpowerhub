export { EV_MISSION_PATH } from './evMissionLinks.js';
import { evMissionLinks } from './evMissionLinks.js';
export const EV_MISSION_TITLE = 'Join the Save the Environment Mission: Switch to EV | Biswajit Power Hub';
export const EV_MISSION_DESCRIPTION = 'Explore what switching to an electric scooter means for everyday trips, electricity use and battery recycling in Berhampore. Make a simple ride plan.';
export const EV_MISSION_ART = '/switch-to-ev-mission.svg';
export const EV_MISSION_SOURCES = [
  {
    title: 'ICCT · Indian two-wheeler life-cycle analysis (2021)',
    href: 'https://theicct.org/sites/default/files/publications/lca-ghg-emissions-ice-evs-india-sept21_0.pdf#page=3',
  },
  {
    title: 'Nature Communications · Indian regional grid mix (2022)',
    href: 'https://doi.org/10.1038/s41467-022-29620-x',
  },
  {
    title: 'IEA · Global EV Outlook 2026: battery production and recycling',
    href: 'https://www.iea.org/reports/global-ev-outlook-2026/electric-vehicle-batteries',
  },
  {
    title: 'CPCB · Battery Waste Management Rules, Rule 5',
    href: 'https://cpcb.nic.in/uploads/hwmd/BR_SOP.pdf#page=31',
  },
];

const en = {
  eyebrow: 'JOIN THE SAVE THE ENVIRONMENT MISSION',
  heading: 'Small trips.', accent: 'Big change.',
  intro: 'Start with one petrol trip you take often. See if an electric scooter fits it, then make a plan for charging and the battery’s next life.',
  join: 'Join the mission', tryRide: 'Book a free test ride', explore: 'Explore scooters', exchange: 'Explore petrol exchange', service: 'Ask about battery service',
  artCaption: 'Illustration · An everyday ride through Murshidabad',
  factsTitle: 'What changes when you switch?',
  facts: [
    ['No exhaust on your ride', 'A battery-electric scooter has no tailpipe exhaust while riding. Tyre wear, road dust and the electricity used for charging still have impacts.'],
    ['Look beyond the tailpipe', 'An ICCT study estimated 38–50% lower lifetime greenhouse gas emissions for average new electric scooters in India in its 2021 scenarios, compared with new petrol scooters. The result varied with the electricity mix. It is not a claim about any model we sell.'],
    ['Keep batteries out of mixed waste', 'Battery production and replacement matter too. Keep spent batteries separate from household waste and use a manufacturer take-back programme or a registered recycler. Ask your battery supplier where to return yours.'],
  ],
  planTitle: 'Make your switch plan',
  planIntro: 'Estimate how much petrol you could stop using if your chosen trips move to electric.',
  km: 'Kilometres you would switch each week', economy: 'Your petrol scooter’s mileage (km/L)',
  estimate: 'Litres of petrol not used per year', note: 'Example inputs are editable. Based on 52 weeks and the same trips being made by EV. This is not a CO₂ or cost-saving estimate.',
  invalid: 'Enter a weekly distance from 0 to 1,000 km and mileage from 1 to 150 km/L.',
  pledgeTitle: 'One trip is a start',
  pledge: 'I’ll pick one regular trip to try by EV and plan how I’ll charge and return the battery.',
  pledgeButton: 'Mark my pledge', pledged: 'Pledge marked', pledgeNote: 'This pledge stays on this page. It does not submit any personal details.',
  actionsTitle: 'Find your next step',
  actionDescriptions: ['Try a model for your usual ride.', 'Find out what your old petrol two-wheeler may be worth.', 'Ask about battery care and where to return your pack.'],
  sources: 'Research and sources',
  comparison: 'The impact depends on what you replace. A new scooter won’t necessarily reduce emissions if it replaces walking, cycling or public transport rather than petrol trips. When comparing two scooters, consider manufacturing, electricity, distance ridden and battery replacement.',
};
const bn = {
  eyebrow: 'পরিবেশ রক্ষার উদ্যোগে যোগ দিন',
  heading: 'ছোট যাত্রা।', accent: 'বড় পরিবর্তন।',
  intro: 'নিয়মিত পেট্রলে করেন এমন একটি যাত্রা বেছে নিন। সেই যাত্রায় ইলেকট্রিক স্কুটি কাজে আসবে কি না দেখুন। চার্জ এবং পুরনো ব্যাটারি ফেরত দেওয়ার পরিকল্পনাও করুন।',
  join: 'উদ্যোগে যোগ দিন', tryRide: 'ফ্রি টেস্ট রাইড বুক করুন', explore: 'স্কুটি দেখুন', exchange: 'পেট্রল গাড়ির এক্সচেঞ্জ দেখুন', service: 'ব্যাটারি সার্ভিস সম্পর্কে জানুন',
  artCaption: 'চিত্র · মুর্শিদাবাদের একটি দৈনন্দিন যাত্রা',
  factsTitle: 'বদলালে কী পরিবর্তন হয়?',
  facts: [
    ['চলার সময় এক্সহস্টের ধোঁয়া নেই', 'ব্যাটারি চালিত স্কুটি চলার সময় এক্সহস্ট থেকে ধোঁয়া বের হয় না। তবে টায়ারের ক্ষয়, রাস্তার ধুলো এবং চার্জের বিদ্যুতের প্রভাব থাকে।'],
    ['শুধু এক্সহস্ট নয়', 'ICCT-এর ২০২১ সালের ভারতীয় পরিস্থিতির গবেষণায়, গড় নতুন পেট্রল স্কুটির তুলনায় গড় নতুন ইলেকট্রিক স্কুটির পুরো জীবনচক্রে গ্রিনহাউস গ্যাস নির্গমন ৩৮–৫০% কম বলে অনুমান করা হয়েছিল। বিদ্যুৎ কীভাবে তৈরি হয় তার ওপর ফল নির্ভর করে। এটি আমাদের কোনও মডেলের দাবি নয়।'],
    ['ব্যাটারি সাধারণ আবর্জনায় ফেলবেন না', 'ব্যাটারি তৈরি ও বদলানোরও প্রভাব রয়েছে। পুরনো ব্যাটারি গৃহস্থালির আবর্জনা থেকে আলাদা রাখুন এবং প্রস্তুতকারকের ফেরত কর্মসূচি বা নিবন্ধিত রিসাইক্লার ব্যবহার করুন। কোথায় ফেরত দেবেন তা সরবরাহকারীকে জিজ্ঞাসা করুন।'],
  ],
  planTitle: 'আপনার বদলের পরিকল্পনা', planIntro: 'বেছে নেওয়া যাত্রা ইলেকট্রিক হলে কতটা পেট্রল আর ব্যবহার করতে হবে না, তার অনুমান দেখুন।',
  km: 'প্রতি সপ্তাহে বদলাবেন কত কিলোমিটার', economy: 'আপনার পেট্রল স্কুটির মাইলেজ (কিমি/লিটার)',
  estimate: 'বছরে অব্যবহৃত পেট্রল (লিটার)', note: 'উদাহরণের সংখ্যা বদলাতে পারবেন। ৫২ সপ্তাহ ধরে একই যাত্রা ইভিতে করার হিসাব। এটি CO₂ বা খরচ সাশ্রয়ের হিসাব নয়।',
  invalid: 'সাপ্তাহিক দূরত্ব ০–১,০০০ কিমি এবং মাইলেজ ১–১৫০ কিমি/লিটারের মধ্যে দিন।',
  pledgeTitle: 'একটি যাত্রাই শুরু', pledge: 'আমি একটি নিয়মিত যাত্রা ইভিতে চেষ্টা করব এবং চার্জ ও ব্যাটারি ফেরত দেওয়ার পরিকল্পনা করব।',
  pledgeButton: 'আমার অঙ্গীকার চিহ্নিত করুন', pledged: 'অঙ্গীকার চিহ্নিত হয়েছে', pledgeNote: 'অঙ্গীকার এই পাতাতেই থাকে। কোনও ব্যক্তিগত তথ্য পাঠানো হয় না।',
  actionsTitle: 'পরের পদক্ষেপ বেছে নিন',
  actionDescriptions: ['নিয়মিত যাত্রার জন্য একটি মডেল চালিয়ে দেখুন।', 'পুরনো পেট্রল গাড়ির সম্ভাব্য মূল্য জানুন।', 'ব্যাটারির যত্ন ও ফেরত দেওয়ার জায়গা সম্পর্কে জিজ্ঞাসা করুন।'],
  sources: 'গবেষণা ও সূত্র',
  comparison: 'কী ধরনের যাত্রা বদলাচ্ছেন তার ওপর প্রভাব নির্ভর করে। হাঁটা, সাইকেল বা গণপরিবহনের বদলে নতুন স্কুটি নিলে নির্গমন কমবেই এমন নয়। দুটি স্কুটি তুলনা করলে উৎপাদন, বিদ্যুৎ, যাত্রার দূরত্ব ও ব্যাটারি বদলের কথা ভাবুন।',
};
export const evMissionCopy = (locale) => ({ ...evMissionLinks(locale), ...(locale === 'bn' ? bn : en) });

export function estimatePetrolDisplaced(distance, economy) {
  if (String(distance ?? '').trim() === '' || String(economy ?? '').trim() === '') return null;
  const km = Number(distance);
  const kmPerLitre = Number(economy);
  if (!Number.isFinite(km) || !Number.isFinite(kmPerLitre) || km < 0 || km > 1000 || kmPerLitre < 1 || kmPerLitre > 150) return null;
  return km * 52 / kmPerLitre;
}
