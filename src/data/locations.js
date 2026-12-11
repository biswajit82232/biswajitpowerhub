/**
 * Satellite town / service-area pages for Murshidabad local SEO.
 * Paths are absolute (no trailing slash). Showroom stays Berhampore.
 */

import { SHOWROOM_PIN } from '../config/businessFacts.js';

export function showroomDirectionsFrom(name) {
  const params = new URLSearchParams({
    api: '1',
    origin: `${name}, Murshidabad, West Bengal`,
    destination: `Chunakhali Bus Stand, Nimtala, Berhampore, West Bengal ${SHOWROOM_PIN}`,
  });
  return `https://www.google.com/maps/dir/?${params}`;
}

function buildLocation({
  slug,
  name,
  titleName,
  h1,
  intro,
  localNote,
  distanceHint,
  nearby,
  faqs,
  highlights,
  description,
  title,
}) {
  const label = titleName || name;
  return {
    slug,
    path: `/electric-scooters-${slug}`,
    name,
    district: 'Murshidabad',
    title: title || `Electric Scooters in ${label} | Biswajit Power Hub`,
    description:
      description ||
      `Buy electric scooters near ${label}, Murshidabad. Low-speed models at current showroom prices. Free test ride at Biswajit Power Hub, Chunakhali, Berhampore. Call the showroom.`,
    h1: h1 || `Electric Scooters for ${label} — Showroom in Berhampore`,
    intro:
      intro ||
      `Riders from ${name} choose Biswajit Power Hub in Berhampore for low-speed electric scooters, honest pricing, and free test rides at Chunakhali Bus Stand.`,
    localNote:
      localNote ||
      `${name} customers visit our physical showroom at Chunakhali Bus Stand for supervised test rides, EMI guidance, and battery upgrade advice — then leave with clear ownership paperwork expectations.`,
    distanceHint: distanceHint || `Serving ${name} riders who prefer a verified Berhampore showroom`,
    nearby: nearby || ['berhampore', 'cossimbazar', 'lalbagh'],
    faqs: faqs || [
      {
        question: `Do you serve customers from ${name}?`,
        answer: `Yes — visit our showroom at Chunakhali Bus Stand, Berhampore for purchase, paperwork guidance, and handover. Call the showroom to confirm stock before you travel from ${name}.`,
      },
      {
        question: `Which scooter suits ${name} daily rides?`,
        answer:
          'Activa and Zoom are popular for longer Murshidabad routes. Single Light and Double Light suit shorter town runs. Book a free test ride to compare.',
      },
    ],
    highlights: highlights || [
      'Ask about model documents before riding',
      'Current showroom prices with EMI options',
      'Custom battery upgrades for longer Murshidabad routes',
      '3 free servicing + 1 year motor & controller warranty',
    ],
  };
}

/** Ordered to match showroom service coverage list */
export const SERVICE_LOCATIONS = [
  buildLocation({
    slug: 'berhampore',
    name: 'Berhampore',
    title: 'Electric Scooters in Berhampore | Biswajit Power Hub',
    description:
      'Buy electric scooters in Berhampore at Biswajit Power Hub, Chunakhali Bus Stand — low-speed options, showroom prices, free test ride, EMI. Call the showroom.',
    h1: 'Electric Scooters in Berhampore — Chunakhali Showroom',
    intro:
      'Biswajit Power Hub is the Berhampore electric scooter showroom at Chunakhali Bus Stand, Nimtala — Activa, Zoom, Single Light, and Double Light with free test rides, EMI, and walk-in service. For “near me” searches, also see our dedicated near-me hub.',
    localNote:
      'Our Berhampore showroom is open all days 9:00 AM – 8:30 PM. Walk in for a supervised test ride, compare battery packs, and get clear on-road pricing — we are a physical dealership, not an online-only seller.',
    distanceHint: 'Showroom at Chunakhali Bus Stand, Nimtala — central for Berhampore town',
    nearby: ['cossimbazar', 'chaltia-gora-bazar', 'lalbagh', 'daulatabad', 'nabagram'],
    faqs: [
      {
        question: 'Where is the electric scooter showroom near me in Berhampore?',
        answer:
          `Biswajit Power Hub is at Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad ${SHOWROOM_PIN}. Search BISWAJIT POWER HUB on Google Maps or call the showroom.`,
      },
      {
        question: 'Do I need a licence for your scooters in Berhampore?',
        answer:
          'Customers are responsible for checking the requirements for the exact scooter and meeting all applicable licence, registration, insurance and road-use requirements before riding on public roads. A quoted top speed is not proof of exemption. Ask the showroom for the model documents and confirm with the transport authority if unsure.',
      },
      {
        question: 'Can I get EMI and a free test ride today?',
        answer:
          'Yes — free supervised test rides during showroom hours, and EMI guidance with transparent slabs. Call or WhatsApp the showroom before you visit if you want a colour reserved.',
      },
    ],
    highlights: [
      'Electric scooter dealer near you in Berhampore',
      'Ask about model documents before riding',
      'Free supervised test rides daily',
      'EMI, battery upgrades, and 3 free services',
    ],
  }),
  buildLocation({
    slug: 'cossimbazar',
    name: 'Cossimbazar',
    description:
      'Electric scooters near Cossimbazar. Low-speed models, free test ride at Biswajit Power Hub, Chunakhali Berhampore. Call the showroom.',
    distanceHint: 'Short ride from Cossimbazar to Chunakhali Bus Stand, Berhampore',
    nearby: ['berhampore', 'chaltia-gora-bazar', 'lalbagh', 'daulatabad'],
    intro:
      'Families in Cossimbazar choose Biswajit Power Hub for affordable low-speed electric scooters, clear EMI, and a real showroom at Chunakhali, Berhampore — minutes away for a free test ride.',
    localNote:
      'Cossimbazar riders often use the scooter for bazaar runs and quick Berhampore hops — Single Light or Double Light for short hops, Activa when the family needs more everyday range.',
    faqs: [
      {
        question: 'How far is Biswajit Power Hub from Cossimbazar?',
        answer:
          'Usually under 15 minutes to Chunakhali Bus Stand, Nimtala, Berhampore via the main Berhampore road. Search BISWAJIT POWER HUB on Maps or call the showroom for the quickest route from your lane.',
      },
      {
        question: 'Can Cossimbazar buyers get same-day test rides?',
        answer:
          'Yes — walk in during 9:00 AM – 8:30 PM (all days). Free supervised test rides; no appointment required.',
      },
    ],
    highlights: [
      'Close to Berhampore showroom — easy visit',
      'Low-speed models at current showroom prices',
      'EMI guidance at the counter',
      'Battery upgrades for extra Murshidabad range',
    ],
  }),
  buildLocation({
    slug: 'lalbagh',
    name: 'Murshidabad (Lalbagh)',
    titleName: 'Murshidabad / Lalbagh',
    title: 'Electric Scooters in Lalbagh | Biswajit Power Hub',
    description:
      'Electric scooters for Murshidabad town & Lalbagh riders. Low-speed models, free test ride at Biswajit Power Hub, Chunakhali Berhampore. Call the showroom.',
    h1: 'Electric Scooters for Murshidabad (Lalbagh) — Visit Berhampore',
    intro:
      'Commuters around Murshidabad town and Lalbagh choose Biswajit Power Hub for Zoom and Activa daily rides, honest on-road pricing, and after-sales support you can walk into at Chunakhali.',
    localNote:
      'Lalbagh–Berhampore daily riders often prefer Zoom for a premium commute feel, or Activa when they want more range between charges — we match packs to real Lalbagh kilometres, not brochure claims.',
    distanceHint: 'Short hop from Lalbagh / Murshidabad town to Chunakhali Bus Stand',
    nearby: ['berhampore', 'cossimbazar', 'jiaganj', 'azimganj', 'daulatabad'],
    faqs: [
      {
        question: 'Which model suits Lalbagh / Murshidabad town commutes?',
        answer:
          'Zoom is a favourite for Lalbagh–Berhampore daily commute feel. Activa suits riders who want more range between charges. Test both free at our Berhampore showroom.',
      },
      {
        question: 'Can I service my scooter after buying?',
        answer:
          'Yes — every purchase includes 3 free servicing visits. Walk-in support for batteries, controllers, tyres, and panels at Chunakhali.',
      },
    ],
    highlights: [
      'Ideal for Lalbagh–Berhampore daily riders',
      'EMI guidance with transparent slabs',
      'Google-reviewed local dealership',
      'Maps pin: BISWAJIT POWER HUB, Chunakhali',
    ],
  }),
  buildLocation({
    slug: 'jiaganj',
    name: 'Jiaganj',
    title: 'Electric Scooters in Jiaganj | Dealer Near Azimganj',
    description:
      'Electric scooters for Jiaganj riders. Low-speed EVs from Biswajit Power Hub, Berhampore. Test ride at Chunakhali. Call the showroom.',
    h1: 'Electric Scooters for Jiaganj — Visit Berhampore Showroom',
    intro:
      'Looking for an electric scooter dealer serving Jiaganj? Compare Activa, Zoom, Single Light, and Double Light at Biswajit Power Hub in Chunakhali, Berhampore. Call or WhatsApp to confirm your preferred model is available before coming for a free test ride, and ask about EMI.',
    localNote:
      'Jiaganj customers often travel with family to compare colours and battery options in one visit — call or WhatsApp the showroom ahead to confirm your preferred model is available before travelling from the Azimganj corridor.',
    distanceHint: 'Convenient for Jiaganj families travelling to Berhampore',
    nearby: ['azimganj', 'lalbagh', 'berhampore', 'bhagawangola', 'lalgola'],
    faqs: [
      {
        question: 'Is there an EV showroom in Jiaganj?',
        answer:
          'Our physical showroom is at Chunakhali Bus Stand, Berhampore. Jiaganj and Azimganj customers regularly visit for test rides, battery upgrades, and servicing.',
      },
      {
        question: 'Can I ride without a licence from Jiaganj?',
        answer:
          'Customers are responsible for checking the requirements for the exact scooter and meeting all applicable licence, registration, insurance and road-use requirements before riding on public roads. A quoted top speed is not proof of exemption. Ask the showroom for the model documents and confirm with the transport authority if unsure.',
      },
    ],
    highlights: [
      'Trusted by riders across north Murshidabad',
      'Genuine spare parts & walk-in servicing',
      'Free supervised test rides — no appointment needed',
      'WhatsApp the showroom for stock before you travel',
    ],
  }),
  buildLocation({
    slug: 'azimganj',
    name: 'Azimganj',
    description:
      'Electric scooters for Azimganj riders. Low-speed EVs at Biswajit Power Hub, Berhampore. Free test ride at Chunakhali. Call the showroom.',
    distanceHint: 'Convenient for Azimganj riders travelling via Jiaganj to Berhampore',
    nearby: ['jiaganj', 'lalbagh', 'berhampore', 'lalgola', 'bhagawangola'],
    intro:
      'Azimganj buyers looking for a trusted electric scooter dealer visit Biswajit Power Hub at Chunakhali, Berhampore for low-speed models, EMI options, and free test rides.',
    localNote:
      'Azimganj–Jiaganj corridor riders often need more range than short town hops — ask about higher-AH packs or Lithium Pro so one charge covers your usual weekly loop.',
    faqs: [
      {
        question: 'Do you serve Azimganj customers?',
        answer:
          'Yes. Plan a visit to Chunakhali Bus Stand, Berhampore — many Azimganj and Jiaganj families buy and service here. Call the showroom before you travel.',
      },
      {
        question: 'Are battery upgrades available for Azimganj routes?',
        answer:
          'Yes — higher-AH packs and Lithium Pro on eligible models help with Azimganj–Berhampore and north Murshidabad rides that stretch beyond short town hops.',
      },
    ],
    highlights: [
      'Serving Azimganj & Jiaganj corridor',
      'Range-focused battery advice',
      'Check model documents before riding',
      'Showroom support after purchase',
    ],
  }),
  buildLocation({
    slug: 'raninagar',
    name: 'Raninagar',
    description:
      'Electric scooters for Raninagar. Low-speed models at Biswajit Power Hub, Berhampore. Free test ride at Chunakhali. Call the showroom.',
    distanceHint: 'Serving Raninagar riders who prefer a verified Berhampore showroom',
    nearby: ['domkal', 'berhampore', 'beldanga', 'hariharpara', 'lalbagh'],
    intro:
      'Raninagar families switching from petrol visit Biswajit Power Hub for low-speed electric scooters, home charging savings, and honest pricing at Chunakhali, Berhampore.',
    localNote:
      'Raninagar petrol switchers usually want home charging clarity and a showroom they can revisit for free servicing — we map that against Domkal–Berhampore travel before you buy.',
    faqs: [
      {
        question: 'Is it worth travelling from Raninagar to Berhampore?',
        answer:
          'Yes if you want a physical test ride, transparent pricing, and after-sales at one place. Call the showroom to confirm stock so the trip from Raninagar is worthwhile.',
      },
      {
        question: 'What is a good starter scooter for Raninagar?',
        answer:
          'Single Light and Double Light suit Raninagar town and market runs. Zoom and Activa fit riders who also cover Domkal or Berhampore more often.',
      },
    ],
    highlights: [
      'Petrol-to-EV switch guidance',
      'Home charging cost clarity',
      'EMI options at the counter',
      '3 free servicing included',
    ],
  }),
  buildLocation({
    slug: 'beldanga',
    name: 'Beldanga',
    title: 'Electric Scooters in Beldanga | Biswajit Power Hub',
    description:
      'Electric scooters near Beldanga, Murshidabad. Low-speed low-speed models at Biswajit Power Hub, Berhampore. Live showroom prices. Call the showroom.',
    h1: 'Electric Scooters for Beldanga — Low-Speed EVs from Berhampore',
    intro:
      'Beldanga riders switching from petrol visit Biswajit Power Hub for affordable electric scooters, home charging savings, and a real showroom experience at Chunakhali Bus Stand, Berhampore.',
    localNote:
      'The Berhampore–Beldanga corridor is a common daily route — we help Beldanga buyers pick packs for market days and school runs, not just brochure range numbers.',
    distanceHint: 'South Murshidabad access via Berhampore–Beldanga corridor',
    nearby: ['berhampore', 'hariharpara', 'nabagram', 'daulatabad', 'domkal'],
    faqs: [
      {
        question: 'What is the cheapest electric scooter for Beldanga buyers?',
        answer:
          'Single Light is usually the entry option; Double Light, Zoom, and Activa step up from there depending on battery pack. Ask about today’s prices and EMI at the counter.',
      },
      {
        question: 'Do you offer battery upgrades for Beldanga customers?',
        answer:
          'Yes — custom higher-AH packs and Lithium Pro on eligible models help with Berhampore–Beldanga corridor kilometres. Bring your scooter or buy new with the right pack from day one.',
      },
    ],
    highlights: [
      'Home charging ~₹0.30–₹0.50 per km vs petrol',
      'Check model documents before riding',
      'Showroom at Chunakhali Bus Stand, Berhampore',
      'Open all days 9:00 AM – 8:30 PM',
    ],
  }),
  buildLocation({
    slug: 'nabagram',
    name: 'Nabagram',
    description:
      'Electric scooters for Nabagram. Low-speed models at Biswajit Power Hub, Berhampore. Free test ride at Chunakhali. Call the showroom.',
    distanceHint: 'Easy road access from Nabagram to Chunakhali, Berhampore',
    nearby: ['berhampore', 'beldanga', 'kandi', 'hariharpara', 'daulatabad'],
    intro:
      'Nabagram riders choose Biswajit Power Hub for low-speed electric scooters, free test rides, and walk-in support at Chunakhali Bus Stand, Berhampore.',
    localNote:
      'Nabagram customers often combine a showroom visit with battery and accessory questions in one trip — WhatsApp photos of your scooter if you plan a pack upgrade later.',
    faqs: [
      {
        question: 'Do you stock spare parts for Nabagram customers?',
        answer:
          'Yes — batteries, tyres, panels, mirrors, and controllers for models sold from our floor. Nabagram riders often pick up spares while visiting for a free service slot.',
      },
      {
        question: 'Can Nabagram buyers get EMI?',
        answer:
          'We guide EMI options with clear slabs at the showroom. Bring ID documents if you want finance discussed the same day.',
      },
    ],
    highlights: [
      'Check model documents before riding',
      'Walk-in servicing after purchase',
      'Accessories & genuine spares',
      'Free test rides at Chunakhali',
    ],
  }),
  buildLocation({
    slug: 'hariharpara',
    name: 'Hariharpara',
    description:
      'Electric scooters near Hariharpara. Low-speed models at Biswajit Power Hub, Berhampore. Free test ride at Chunakhali. Call the showroom.',
    distanceHint: 'Serving Hariharpara customers travelling to Berhampore for purchase & service',
    nearby: ['beldanga', 'berhampore', 'domkal', 'raninagar', 'nabagram'],
    intro:
      'Looking for electric scooters near Hariharpara? Compare Activa, Zoom, Single Light, and Double Light at Biswajit Power Hub in Berhampore. Call or WhatsApp to confirm your preferred model is available before coming; ask us about current pricing and EMI.',
    localNote:
      'Hariharpara families usually want one scooter for local market days and Berhampore errands — we keep buying simple: test ride, on-road price, EMI talk, then handover at Chunakhali.',
    faqs: [
      {
        question: 'How do I plan a visit from Hariharpara?',
        answer:
          'Call or WhatsApp the showroom to confirm colours and battery options, then navigate to Chunakhali Bus Stand, Berhampore (BISWAJIT POWER HUB on Maps) via the Beldanga–Berhampore road.',
      },
      {
        question: 'Do purchases include free servicing?',
        answer:
          'Yes — 3 free servicing visits plus 1 year motor & controller warranty. Hariharpara buyers often schedule the first service with a Berhampore market trip.',
      },
    ],
    highlights: [
      'Clear on-road pricing',
      'EMI guidance available',
      '3 free services included',
      'Trusted Murshidabad dealership',
    ],
  }),
  buildLocation({
    slug: 'chaltia-gora-bazar',
    name: 'Chaltia / Gora Bazar',
    titleName: 'Chaltia / Gora Bazar',
    title: 'Electric Scooters in Chaltia & Gora Bazar | Power Hub',
    description:
      'Electric scooters for Chaltia and Gora Bazar riders. Low-speed models at showroom prices at Biswajit Power Hub, Chunakhali, Berhampore. Call the showroom.',
    distanceHint: 'Very close to Berhampore town — quick visit to Chunakhali Bus Stand',
    nearby: ['berhampore', 'cossimbazar', 'lalbagh', 'daulatabad'],
    intro:
      'Riders from Chaltia and Gora Bazar are just a short hop from Biswajit Power Hub at Chunakhali. Free test rides, model comparisons, and same-day guidance on EMI and batteries.',
    localNote:
      'Living near Gora Bazar or Chaltia means you can visit, compare models, and return for service without a long trip — many customers walk in after work before 8:30 PM.',
    faqs: [
      {
        question: 'How far is the showroom from Gora Bazar / Chaltia?',
        answer:
          'Chunakhali Bus Stand is a short local ride from Chaltia and Gora Bazar — often under 10 minutes depending on traffic. Search BISWAJIT POWER HUB on Maps or call the showroom.',
      },
      {
        question: 'Can I walk in for a test ride?',
        answer:
          'Yes — free supervised test rides during showroom hours (9:00 AM – 8:30 PM, all days). No appointment required.',
      },
    ],
    highlights: [
      'Closest neighbourhoods to the showroom',
      'Same-day test ride & quote',
      'Check model documents before riding',
      'Evening visit friendly (open till 8:30 PM)',
    ],
  }),
  buildLocation({
    slug: 'daulatabad',
    name: 'Daulatabad',
    description:
      'Electric scooters for Daulatabad. Low-speed EVs at Biswajit Power Hub, Berhampore. Free test ride at Chunakhali. Call the showroom.',
    distanceHint: 'Serving Daulatabad riders with showroom access in Berhampore',
    nearby: ['berhampore', 'cossimbazar', 'lalbagh', 'nabagram', 'beldanga'],
    intro:
      'Daulatabad families buy low-speed electric scooters from Biswajit Power Hub for daily Murshidabad use — model-document guidance, EMI, and free test rides at Chunakhali.',
    localNote:
      'Daulatabad buyers often compare running cost to petrol first — home charging typically lands around ₹0.30–₹0.50 per km depending on pack, and we walk that through before you decide.',
    faqs: [
      {
        question: 'Will an electric scooter handle Daulatabad daily use?',
        answer:
          'Yes for typical Daulatabad–Berhampore and Cossimbazar hops on low-speed models. Tell us your daily kilometres and we will recommend Standard vs higher-AH packs.',
      },
      {
        question: 'Do you help with first-time EV questions?',
        answer:
          'Absolutely — charging at home, licence rules for eligible models, EMI, and service schedule are explained in plain language at Chunakhali.',
      },
    ],
    highlights: [
      'First-time EV buyer friendly',
      'Running cost vs petrol explained',
      'EMI & free test rides',
      'After-sales at Chunakhali',
    ],
  }),
  buildLocation({
    slug: 'domkal',
    name: 'Domkal',
    title: 'Electric Scooters in Domkal | Biswajit Power Hub',
    description:
      'Buy electric scooters serving Domkal, Murshidabad. Low-speed EVs at showroom prices at Biswajit Power Hub, Berhampore. Test ride today. Call the showroom.',
    h1: 'Electric Scooters for Domkal — Visit Our Berhampore Showroom',
    intro:
      'Domkal families looking for a trusted electric scooter dealer in Murshidabad can visit Biswajit Power Hub at Chunakhali, Berhampore for low-speed models, EMI, and free test rides.',
    localNote:
      'Domkal routes often stretch farther than short town rides — ask about battery upgrades so your pack matches Domkal–Berhampore travel, not just brochure claims.',
    distanceHint: 'Serving Domkal riders who prefer a verified Berhampore showroom',
    nearby: ['raninagar', 'hariharpara', 'berhampore', 'beldanga', 'bhagawangola'],
    faqs: [
      {
        question: 'How do I reach the showroom from Domkal?',
        answer:
          'Navigate to Chunakhali Bus Stand, Nimtala, Berhampore on Google Maps (BISWAJIT POWER HUB). Call the showroom ahead to confirm colours and battery options for Domkal–Berhampore range needs.',
      },
      {
        question: 'Are spare parts available?',
        answer:
          'We stock batteries, tyres, body panels, mirrors, and controllers. Browse accessories online or ask at the counter during your visit.',
      },
    ],
    highlights: [
      'Four hero models with Standard and upgrade battery packs',
      'Check licence and registration before riding',
      'Custom battery upgrades for longer Domkal routes',
      'WhatsApp support before you travel',
    ],
  }),
  buildLocation({
    slug: 'lalgola',
    name: 'Lalgola',
    description:
      'Electric scooters for Lalgola riders. Low-speed EVs at Biswajit Power Hub, Berhampore. Free test ride at Chunakhali. Call the showroom.',
    distanceHint: 'Serving Lalgola riders travelling to Berhampore for EV purchase & service',
    nearby: ['bhagawangola', 'jiaganj', 'azimganj', 'lalbagh', 'berhampore'],
    intro:
      'Lalgola buyers looking for a trusted Murshidabad EV dealer visit Biswajit Power Hub at Chunakhali, Berhampore for low-speed scooters, battery upgrades, and free test rides.',
    localNote:
      'Lalgola is farther from the showroom, so call ahead — we confirm stock, colours, and battery options so one Berhampore visit covers test ride and purchase decisions.',
    faqs: [
      {
        question: 'Do you help Lalgola customers with longer-range batteries?',
        answer:
          'Yes — Lalgola–Berhampore travel favours higher-AH packs and Lithium Pro on eligible models; ask before you buy or book an upgrade later at Chunakhali.',
      },
      {
        question: 'Should I call before travelling from Lalgola?',
        answer:
          'Please do — WhatsApp or call the showroom to confirm stock, colours, and battery options so your visit is worthwhile.',
      },
    ],
    highlights: [
      'Call-ahead stock confirmation',
      'Range-focused battery options',
      'Check model documents before riding',
      'Full showroom after-sales',
    ],
  }),
  buildLocation({
    slug: 'kandi',
    name: 'Kandi',
    title: 'Electric Scooters in Kandi | Biswajit Power Hub',
    description:
      'Electric scooters near Kandi, Murshidabad. Low-speed models at Biswajit Power Hub, Berhampore. Free test ride. Call the showroom.',
    h1: 'Electric Scooters for Kandi & Murshidabad — Showroom in Berhampore',
    intro:
      'Riders from Kandi choose Biswajit Power Hub in Berhampore for low-speed electric scooters, honest pricing, and free test rides at Chunakhali Bus Stand — about a short drive from Kandi town.',
    localNote:
      'Kandi–Berhampore highway trips favour Activa and Zoom for many riders; shorter Kandi town runs often suit Single Light or Double Light — test both styles when you visit.',
    distanceHint: 'Easy road access from Kandi to our Chunakhali showroom in Berhampore',
    nearby: ['nabagram', 'berhampore', 'beldanga', 'hariharpara'],
    faqs: [
      {
        question: 'Do you deliver electric scooters to Kandi?',
        answer:
          'Purchase and handover are at Chunakhali Bus Stand, Berhampore. Call the showroom to confirm stock and plan your drive from Kandi so colours and packs are ready.',
      },
      {
        question: 'Which scooter is best for Kandi–Berhampore trips?',
        answer:
          'Activa and Zoom are popular for the Kandi–Berhampore stretch. Single Light and Double Light suit shorter Kandi town runs. Book a free test ride to compare.',
      },
    ],
    highlights: [
      'Ask about model documents before riding',
      'Current showroom prices with EMI options',
      'Custom battery upgrades for Kandi–Berhampore range needs',
      '3 free servicing + 1 year motor & controller warranty',
    ],
  }),
  buildLocation({
    slug: 'bhagawangola',
    name: 'Bhagawangola',
    description:
      'Electric scooters for Bhagawangola. Low-speed models at Biswajit Power Hub, Berhampore. Free test ride at Chunakhali. Call the showroom.',
    distanceHint: 'Serving Bhagawangola riders with showroom access in Berhampore',
    nearby: ['lalgola', 'jiaganj', 'azimganj', 'lalbagh', 'berhampore'],
    intro:
      'Bhagawangola families choose Biswajit Power Hub for affordable electric scooters, model-document guidance, and after-sales support at Chunakhali, Berhampore.',
    localNote:
      'Bhagawangola families usually want a dependable home-charge scooter for school and market runs — we explain eligible low-speed ownership and book the free service visits after purchase.',
    faqs: [
      {
        question: 'Do you serve Bhagawangola for sales and service?',
        answer:
          'Yes — purchase and servicing happen at Chunakhali Bus Stand, Berhampore. Call the showroom to plan your visit from Bhagawangola via Lalgola or Jiaganj.',
      },
      {
        question: 'What warranty do I get?',
        answer:
          '1 year motor & controller warranty plus 3 free servicing visits. Bhagawangola buyers often combine a service visit with a Lalgola–Berhampore trip.',
      },
    ],
    highlights: [
      'Family-friendly EV options',
      'Check model documents before riding',
      'Warranty + 3 free services',
      'WhatsApp support before travel',
    ],
  }),
];

export function getLocationBySlug(slug) {
  return SERVICE_LOCATIONS.find((l) => l.slug === slug) || null;
}

export function getLocationByPath(path) {
  return SERVICE_LOCATIONS.find((l) => l.path === path) || null;
}

/** Footer / schema helper — display names in coverage order */
export function getServiceAreaNames() {
  return SERVICE_LOCATIONS.map((l) => l.name);
}

/** Priority towns for hub pages / footer teasers */
export const PRIORITY_LOCATION_SLUGS = [
  'berhampore',
  'cossimbazar',
  'lalbagh',
  'jiaganj',
  'beldanga',
  'kandi',
  'domkal',
];

export function getPriorityLocations() {
  return PRIORITY_LOCATION_SLUGS.map((slug) => getLocationBySlug(slug)).filter(Boolean);
}

export function getNearbyLocations(location, limit = 5) {
  const slugs = location?.nearby || [];
  return slugs
    .map((slug) => getLocationBySlug(slug))
    .filter((l) => l && l.slug !== location.slug)
    .slice(0, limit);
}
