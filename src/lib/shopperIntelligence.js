/**
 * Live shopper intelligence — classifies behaviour and picks the next
 * conversion move (quiz, WhatsApp nudge, visit nudge, or stay quiet).
 */

import { EVENT } from './tracking.js';
import { computePurchaseReadiness } from './purchaseReadiness.js';
import { getCheapestVariant, getMaxRangeVariant, getStartingPrice } from './scooterVariants.js';

export const MOOD = {
  BROWSING: 'browsing',
  EXPLORING: 'exploring',
  CONFUSED: 'confused',
  COMPARING: 'comparing',
  INTERESTED: 'interested',
  HOT: 'hot',
  CONVERTED: 'converted',
};

export const ACTION = {
  NONE: 'none',
  QUIZ: 'quiz',
  NUDGE_WHATSAPP: 'nudge_whatsapp',
  NUDGE_VISIT: 'nudge_visit',
  NUDGE_HELP: 'nudge_help',
  SUGGEST_MODEL: 'suggest_model',
};

const QUIZ_KEY = 'bph_shopper_quiz';
const DISMISS_KEY = 'bph_shopper_dismiss';

function countByType(events) {
  const counts = {};
  for (const e of events || []) {
    const type = e.type || e.event_type;
    if (!type) continue;
    counts[type] = (counts[type] || 0) + 1;
  }
  return counts;
}

function scooterViewMap(events) {
  const map = {};
  for (const e of events || []) {
    const type = e.type || e.event_type;
    if (type !== EVENT.SCOOTER_VIEW) continue;
    const id = e.meta?.scooterId || e.meta?.name;
    if (!id) continue;
    map[id] = (map[id] || 0) + 1;
  }
  return map;
}

function uniquePaths(events) {
  const set = new Set();
  for (const e of events || []) {
    if ((e.type || e.event_type) !== EVENT.PAGE_VIEW) continue;
    if (e.meta?.path) set.add(e.meta.path);
  }
  return set;
}

function sessionSeconds(events) {
  if (!events?.length) return 0;
  const times = events
    .map((e) => e.at || e.created_at)
    .filter(Boolean)
    .map((t) => new Date(t).getTime())
    .filter((n) => Number.isFinite(n));
  if (times.length < 2) return 0;
  return Math.max(0, (Math.max(...times) - Math.min(...times)) / 1000);
}

function hasOutbound(counts) {
  return (
    (counts[EVENT.WHATSAPP_CLICK] || 0) > 0
    || (counts[EVENT.CALL_CLICK] || 0) > 0
    || (counts[EVENT.CALLBACK_REQUEST] || 0) > 0
    || (counts[EVENT.TEST_RIDE_BOOKED] || 0) > 0
    || (counts[EVENT.CONTACT_FORM] || 0) > 0
    || (counts[EVENT.SERVICE_BOOKED] || 0) > 0
  );
}

/**
 * Score how “lost” a shopper looks (0–100).
 * High = bouncing / tool-less browsing without a clear pick.
 */
export function confusionScore(events = []) {
  const counts = countByType(events);
  const views = scooterViewMap(events);
  const distinctModels = Object.keys(views).length;
  const paths = uniquePaths(events).size;
  const tools = (counts[EVENT.EMI_USED] || 0)
    + (counts[EVENT.SIMULATOR_USED] || 0)
    + (counts[EVENT.COMPARE_USED] || 0);
  const dwell = sessionSeconds(events);

  let score = 0;
  if (paths >= 4 && distinctModels <= 1) score += 28;
  if (distinctModels >= 3 && tools === 0) score += 48;
  if (paths >= 3 && (counts[EVENT.SCOOTER_VIEW] || 0) === 0) score += 30;
  if (dwell >= 90 && tools === 0 && !hasOutbound(counts)) score += 18;
  if ((counts[EVENT.COMPARE_USED] || 0) > 0 && !hasOutbound(counts) && tools < 2) score += 12;
  if ((counts[EVENT.PAGE_VIEW] || 0) >= 5 && (counts[EVENT.SCOOTER_VIEW] || 0) <= 1) score += 16;
  if (tools > 0) score -= 20;
  if (hasOutbound(counts)) score -= 40;
  return Math.max(0, Math.min(100, score));
}

/**
 * Score how close they are to messaging / visiting (0–100).
 */
export function potentialScore(events = [], readiness = null) {
  const r = readiness || computePurchaseReadiness(events);
  const counts = countByType(events);
  const views = scooterViewMap(events);
  const repeat = Object.values(views).some((c) => c >= 2);
  let score = r.readinessPercent * 0.7;
  if (repeat) score += 12;
  if ((counts[EVENT.EMI_USED] || 0) > 0) score += 10;
  if ((counts[EVENT.SIMULATOR_USED] || 0) > 0) score += 8;
  if ((counts[EVENT.DIRECTIONS_CLICK] || 0) > 0) score += 14;
  if ((counts[EVENT.COMPARE_USED] || 0) > 0) score += 6;
  if (hasOutbound(counts)) score += 25;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function classifyShopperMood(events = []) {
  const counts = countByType(events);
  if (hasOutbound(counts)) {
    if ((counts[EVENT.TEST_RIDE_BOOKED] || 0) > 0 || (counts[EVENT.CALLBACK_REQUEST] || 0) > 0) {
      return MOOD.CONVERTED;
    }
    return MOOD.HOT;
  }

  const readiness = computePurchaseReadiness(events);
  const confused = confusionScore(events);
  const potential = potentialScore(events, readiness);
  const views = Object.keys(scooterViewMap(events)).length;
  const tools = (counts[EVENT.EMI_USED] || 0)
    + (counts[EVENT.SIMULATOR_USED] || 0)
    + (counts[EVENT.COMPARE_USED] || 0);

  if (potential >= 70 || readiness.readinessPercent >= 65) return MOOD.HOT;
  if ((counts[EVENT.COMPARE_USED] || 0) > 0 || (views >= 2 && tools > 0)) return MOOD.COMPARING;
  if (confused >= 45) return MOOD.CONFUSED;
  if (potential >= 40 || readiness.readinessPercent >= 35) return MOOD.INTERESTED;
  if (views >= 1 || tools > 0) return MOOD.EXPLORING;
  return MOOD.BROWSING;
}

export function readQuizAnswers() {
  try {
    return JSON.parse(localStorage.getItem(QUIZ_KEY) || '{}');
  } catch {
    return {};
  }
}

export function writeQuizAnswers(answers) {
  try {
    localStorage.setItem(QUIZ_KEY, JSON.stringify(answers || {}));
  } catch {
    /* ignore */
  }
}

export function readDismissMap() {
  try {
    return JSON.parse(sessionStorage.getItem(DISMISS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function dismissAction(action, hours = 6) {
  try {
    const map = readDismissMap();
    map[action] = Date.now() + hours * 3600 * 1000;
    sessionStorage.setItem(DISMISS_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

function isDismissed(action) {
  const until = readDismissMap()[action];
  return Boolean(until && Date.now() < until);
}

/**
 * Pick a scooter from quiz answers + live catalog.
 */
export function recommendScooter(scooters = [], answers = {}, events = []) {
  const pool = (scooters || []).filter((s) => s && s.stock !== 'out_of_stock');
  if (!pool.length) return null;

  const views = scooterViewMap(events);
  const topViewedId = Object.entries(views).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (topViewedId && (answers.focus === 'same' || !answers.budget)) {
    const hit = pool.find((s) => String(s.id) === String(topViewedId));
    if (hit) return hit;
  }

  const scored = pool.map((scooter) => {
    let score = 0;
    const price = getStartingPrice(scooter);
    const maxRange = Number(getMaxRangeVariant(scooter)?.range || scooter.range || 0);
    const cheap = Number(getCheapestVariant(scooter)?.range || scooter.range || 0);

    if (answers.budget === 'under40' && price <= 42000) score += 40;
    if (answers.budget === '40to50' && price >= 40000 && price <= 52000) score += 40;
    if (answers.budget === 'flex' && scooter.isPremium) score += 20;

    if (answers.use === 'short' && cheap >= 50 && cheap <= 75) score += 30;
    if (answers.use === 'daily' && maxRange >= 70) score += 35;
    if (answers.use === 'long' && maxRange >= 90) score += 45;

    if (answers.licence === 'no' && scooter.noLicence) score += 25;
    if (scooter.isBudget && answers.budget === 'under40') score += 10;
    if (scooter.isPremium && answers.use === 'long') score += 12;
    if (views[scooter.id]) score += Math.min(20, views[scooter.id] * 8);

    return { scooter, score };
  });

  scored.sort((a, b) => b.score - a.score || getStartingPrice(a.scooter) - getStartingPrice(b.scooter));
  return scored[0]?.scooter || pool[0];
}

/**
 * Decide what the UI should do right now.
 */
export function decideShopperAction({
  events = [],
  scooters = [],
  pathname = '/',
  answers = null,
  now = Date.now(),
} = {}) {
  const counts = countByType(events);
  if (pathname.startsWith('/admin') || pathname.startsWith('/ad-landing')) {
    return { action: ACTION.NONE, mood: MOOD.BROWSING, reason: 'excluded_path' };
  }

  const readiness = computePurchaseReadiness(events);
  const mood = classifyShopperMood(events);
  const confused = confusionScore(events);
  const potential = potentialScore(events, readiness);
  const quiz = answers && typeof answers === 'object' ? answers : readQuizAnswers();
  const quizDone = Boolean(quiz.budget && quiz.use);
  const dwell = sessionSeconds(events);
  const eventCount = (events || []).length;

  // Don't nag right after they already messaged / booked.
  if (mood === MOOD.CONVERTED) {
    return {
      action: ACTION.NONE,
      mood,
      readiness,
      potential,
      confused,
      reason: 'already_converted',
    };
  }

  // Hot / high potential → WhatsApp or visit nudge
  if (mood === MOOD.HOT || potential >= 62) {
    if (!isDismissed(ACTION.NUDGE_VISIT) && (counts[EVENT.DIRECTIONS_CLICK] || 0) > 0) {
      return {
        action: ACTION.NUDGE_VISIT,
        mood,
        readiness,
        potential,
        confused,
        scooter: recommendScooter(scooters, quiz, events),
        reason: 'directions_intent',
      };
    }
    if (!isDismissed(ACTION.NUDGE_WHATSAPP) && (counts[EVENT.WHATSAPP_CLICK] || 0) === 0) {
      return {
        action: ACTION.NUDGE_WHATSAPP,
        mood,
        readiness,
        potential,
        confused,
        scooter: recommendScooter(scooters, quiz, events),
        reason: 'high_potential',
      };
    }
    if (!isDismissed(ACTION.NUDGE_VISIT)) {
      return {
        action: ACTION.NUDGE_VISIT,
        mood,
        readiness,
        potential,
        confused,
        scooter: recommendScooter(scooters, quiz, events),
        reason: 'hot_visit',
      };
    }
  }

  // Confused → ask a short quiz (once per session unless completed)
  if (
    !quizDone
    && !isDismissed(ACTION.QUIZ)
    && (mood === MOOD.CONFUSED || (confused >= 40 && eventCount >= 3))
  ) {
    return {
      action: ACTION.QUIZ,
      mood,
      readiness,
      potential,
      confused,
      reason: 'confused_browse',
    };
  }

  // Interested explorer without quiz → soft quiz after some dwell
  if (
    !quizDone
    && !isDismissed(ACTION.QUIZ)
    && (mood === MOOD.EXPLORING || mood === MOOD.COMPARING || mood === MOOD.INTERESTED)
    && dwell >= 45
    && eventCount >= 2
  ) {
    return {
      action: ACTION.QUIZ,
      mood,
      readiness,
      potential,
      confused,
      reason: 'guide_offer',
    };
  }

  // After quiz, surface the model pick
  if (quizDone && !isDismissed(ACTION.SUGGEST_MODEL)) {
    const scooter = recommendScooter(scooters, quiz, events);
    if (scooter) {
      return {
        action: ACTION.SUGGEST_MODEL,
        mood,
        readiness,
        potential,
        confused,
        scooter,
        reason: 'quiz_match',
      };
    }
  }

  // Mild help if they used tools but never messaged
  if (
    potential >= 35
    && !hasOutbound(counts)
    && !isDismissed(ACTION.NUDGE_HELP)
    && ((counts[EVENT.EMI_USED] || 0) > 0 || (counts[EVENT.SIMULATOR_USED] || 0) > 0)
  ) {
    return {
      action: ACTION.NUDGE_HELP,
      mood,
      readiness,
      potential,
      confused,
      scooter: recommendScooter(scooters, quiz, events),
      reason: 'tool_then_stall',
    };
  }

  // Late browsing with no tools — quiet WhatsApp invite
  if (
    !hasOutbound(counts)
    && !isDismissed(ACTION.NUDGE_WHATSAPP)
    && dwell >= 120
    && eventCount >= 4
    && potential >= 28
  ) {
    return {
      action: ACTION.NUDGE_WHATSAPP,
      mood,
      readiness,
      potential,
      confused,
      scooter: recommendScooter(scooters, quiz, events),
      reason: 'long_dwell',
      now,
    };
  }

  return {
    action: ACTION.NONE,
    mood,
    readiness,
    potential,
    confused,
    reason: 'quiet',
  };
}

/** Build a WhatsApp opener from mood + scooter + quiz. */
export function buildSmartWhatsappMessage({ scooter, answers = {}, mood } = {}) {
  const bits = ['Hi Biswajit Power Hub,'];
  if (scooter?.name) {
    bits.push(`I'm interested in the ${scooter.name}.`);
  } else {
    bits.push("I'd like help picking an electric scooter.");
  }
  if (answers.budget === 'under40') bits.push('Budget is around ₹40,000 or less.');
  if (answers.budget === '40to50') bits.push('Budget is around ₹40–50k.');
  if (answers.use === 'short') bits.push('Mostly short town rides.');
  if (answers.use === 'daily') bits.push('Daily commute use.');
  if (answers.use === 'long') bits.push('Need longer range.');
  if (answers.licence === 'no') bits.push('Prefer no-licence / no-registration.');
  if (mood === MOOD.HOT || mood === MOOD.INTERESTED) {
    bits.push('Can you share today’s price and a free test ride slot at Chunakhali?');
  } else {
    bits.push('Please guide me on the best option.');
  }
  return bits.join(' ');
}
