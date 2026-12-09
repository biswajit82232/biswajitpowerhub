import { formatINR } from './utils.js';
import { emiFrom } from './finance.js';
import { getScooterVariants } from './scooterVariants.js';
import { quoteScooterPrice } from './salePrice.js';
import { STOCK_LABELS } from '../data/scooters.js';
import { getVerifiedStartingPrice } from './verifiedPricing.js';

export const WA_TPL_LANG_KEY = 'bph_wa_tpl_lang';

function firstName(name) {
  const n = String(name || '').trim();
  if (!n || /^anon/i.test(n)) return '';
  return n.split(/\s+/)[0];
}

export function findCatalogScooter(scooters, name) {
  if (!name || !scooters?.length) return null;
  const raw = String(name).split('—')[0].trim().toLowerCase();
  return (
    scooters.find((s) => s.name.toLowerCase() === raw) ||
    scooters.find((s) => raw.startsWith(`${s.name.toLowerCase()} `) || s.name.toLowerCase().startsWith(raw)) ||
    null
  );
}

export function findCatalogVariant(scooter, scooterName) {
  if (!scooter || !scooterName) return null;
  const suffix = String(scooterName).split('—').slice(1).join('—').trim().toLowerCase();
  if (!suffix) return null;
  return getScooterVariants(scooter).find((variant) => variant.name?.trim().toLowerCase() === suffix) || null;
}

function priceLine(scooter, settings, offers, variant) {
  if (!scooter) return null;
  const verifiedStartingPrice = getVerifiedStartingPrice(scooter);
  if (verifiedStartingPrice == null) return null;
  const variants = getScooterVariants(scooter);
  if (variants.length > 1 && !variant) return null;
  const selected = variant || variants[0] || null;
  const listPrice = selected?.price ?? verifiedStartingPrice;
  if (!Number.isFinite(Number(listPrice)) || Number(listPrice) <= 0) return null;
  const quoted = quoteScooterPrice(listPrice, scooter.id, offers, scooter);
  const price = quoted.sale;
  const emi = emiFrom({ price, settings });
  const stock = STOCK_LABELS[scooter.stock]?.label || 'in stock';
  return {
    price,
    list: quoted.list,
    onSale: quoted.onSale,
    percent: quoted.percent,
    emi,
    stock,
    name: selected ? `${scooter.name} — ${selected.name}` : scooter.name,
  };
}

const TPL = {
  en: {
    greet: (n) => (n ? `Hi ${n},` : 'Hi,'),
    sign: '— Biswajit Power Hub, Chunakhali Bus Stand, Berhampore. Call 096355 05436',
    price: ({ greet, model, price, list, onSale, emi, stock }) =>
      onSale
        ? `${greet} ${model} is ${formatINR(price)} (was ${formatINR(list)}). EMI from ${formatINR(emi)}/mo*. ${stock}. Visit us for a free test ride.\n${TPL.en.sign}`
        : `${greet} ${model} on-road is ${formatINR(price)}. EMI from ${formatINR(emi)}/mo*. ${stock}. Visit us for a free test ride.\n${TPL.en.sign}`,
    emi: ({ greet, model, price, list, onSale, emi }) =>
      onSale
        ? `${greet} EMI for ${model} at ${formatINR(price)} (was ${formatINR(list)}) starts at about ${formatINR(emi)}/mo*. Estimate only. The lender decides approval and final terms.\n${TPL.en.sign}`
        : `${greet} EMI for ${model} (${formatINR(price)} on-road) starts at about ${formatINR(emi)}/mo*. Estimate only. The lender decides approval and final terms.\n${TPL.en.sign}`,
    stock: ({ greet, model, stock }) =>
      `${greet} ${model} is ${stock} at our Chunakhali showroom. Come for a free test ride today — we are open all days 9 AM–8:30 PM.\n${TPL.en.sign}`,
    ride: ({ greet, model, date, time }) =>
      `${greet} confirming your ${model || 'scooter'} test ride${date ? ` on ${date}` : ''}${time ? ` at ${time}` : ''}. Please reach Chunakhali Bus Stand, Nimtala. Reply if you need to change the slot.\n${TPL.en.sign}`,
    service: ({ greet, kind, date, time }) =>
      `${greet} confirming your ${kind || 'service'} booking${date ? ` on ${date}` : ''}${time ? ` at ${time}` : ''} at Biswajit Power Hub. Please bring your scooter.\n${TPL.en.sign}`,
    follow: ({ greet }) =>
      `${greet} this is Biswajit Power Hub regarding your enquiry. We have low-speed electric scooters at the showroom — when can we call you, or would you like to visit Chunakhali for a test ride?\n${TPL.en.sign}`,
  },
  bn: {
    greet: (n) => (n ? `নমস্কার ${n},` : 'নমস্কার,'),
    sign: '— বিশ্বজিৎ পাওয়ার হাব, চুনাখালি বাস স্ট্যান্ড, বহরমপুর। কল 096355 05436',
    price: ({ greet, model, price, list, onSale, emi, stock }) =>
      onSale
        ? `${greet} ${model} দাম ${formatINR(price)} (আগে ${formatINR(list)})। EMI ${formatINR(emi)}/মাস*। ${stock}। ফ্রি টেস্ট রাইডের জন্য চুনাখালি আসুন।\n${TPL.bn.sign}`
        : `${greet} ${model} অন-রোড দাম ${formatINR(price)}। EMI ${formatINR(emi)}/মাস* থেকে। ${stock}। ফ্রি টেস্ট রাইডের জন্য চুনাখালি আসুন।\n${TPL.bn.sign}`,
    emi: ({ greet, model, price, list, onSale, emi }) =>
      onSale
        ? `${greet} ${model} দাম ${formatINR(price)} (আগে ${formatINR(list)}) EMI প্রায় ${formatINR(emi)}/মাস*। চূড়ান্ত শর্ত শোরুমে।\n${TPL.bn.sign}`
        : `${greet} ${model} (${formatINR(price)} অন-রোড) EMI প্রায় ${formatINR(emi)}/মাস*। চূড়ান্ত শর্ত শোরুমে।\n${TPL.bn.sign}`,
    stock: ({ greet, model, stock }) =>
      `${greet} ${model} আমাদের চুনাখালি শোরুমে ${stock}। আজই ফ্রি টেস্ট রাইডে আসুন — প্রতিদিন সকাল ৯টা–রাত ৮:৩০।\n${TPL.bn.sign}`,
    ride: ({ greet, model, date, time }) =>
      `${greet} আপনার ${model || 'স্কুটার'} টেস্ট রাইড নিশ্চিত${date ? ` ${date}` : ''}${time ? `, ${time}` : ''}। চুনাখালি বাস স্ট্যান্ড, নিমতলায় আসুন। সময় বদলাতে চাইলে রিপ্লাই করুন।\n${TPL.bn.sign}`,
    service: ({ greet, kind, date, time }) =>
      `${greet} আপনার ${kind || 'সার্ভিস'} বুকিং নিশ্চিত${date ? ` ${date}` : ''}${time ? `, ${time}` : ''}। স্কুটার নিয়ে আসুন।\n${TPL.bn.sign}`,
    follow: ({ greet }) =>
      `${greet} বিশ্বজিৎ পাওয়ার হাব থেকে আপনার এনকোয়ারি নিয়ে কথা বলছি। নো-লাইসেন্স ইলেকট্রিক স্কুটার আছে — কখন কল করব, নাকি টেস্ট রাইডে আসবেন?\n${TPL.bn.sign}`,
  },
};

export function listQuoteTemplates({ kind = 'lead', scooterName, date, time: _time, serviceKind } = {}) {
  const items = [
    { id: 'follow', label: 'Follow up', needsModel: false },
    { id: 'price', label: 'Price quote', needsModel: true },
    { id: 'emi', label: 'EMI quote', needsModel: true },
    { id: 'stock', label: 'In stock today', needsModel: true },
  ];
  if (kind === 'test_ride' || date) {
    items.unshift({ id: 'ride', label: 'Confirm test ride', needsModel: false });
  }
  if (kind === 'service' || serviceKind) {
    items.unshift({ id: 'service', label: 'Confirm service', needsModel: false });
  }
  if (kind === 'callback') {
    items[items.findIndex((i) => i.id === 'follow')].label = 'Callback follow-up';
  }
  return items.map((item) => ({
    ...item,
    hint: scooterName && item.needsModel ? scooterName : undefined,
  }));
}

export function buildQuoteMessage({
  id,
  lang = 'en',
  name,
  scooter,
  scooterName,
  variant,
  settings,
  offers,
  date,
  time,
  serviceKind,
}) {
  const pack = TPL[lang] || TPL.en;
  if ((id === 'price' || id === 'emi') && getVerifiedStartingPrice(scooter) == null) {
    return lang === 'bn'
      ? 'এই মডেলের যাচাই করা বর্তমান দাম এখন উপলভ্য নয়।'
      : 'A verified live price for this model is unavailable right now.';
  }
  if ((id === 'price' || id === 'emi') && getScooterVariants(scooter).length > 1 && !variant) {
    return lang === 'bn'
      ? 'দাম বা EMI জানানোর আগে অনুগ্রহ করে নির্দিষ্ট ব্যাটারি প্যাকটি বেছে নিন।'
      : 'Please select a specific battery pack before quoting its price or EMI.';
  }
  const greet = pack.greet(firstName(name));
  const priced = priceLine(scooter, settings, offers, variant);
  const model = priced?.name || scooterName || 'our electric scooters';
  const ctx = {
    greet,
    model,
    price: priced?.price || 0,
    list: priced?.list || priced?.price || 0,
    onSale: Boolean(priced?.onSale),
    percent: priced?.percent || 0,
    emi: priced?.emi || 0,
    stock: priced?.stock || 'available',
    date,
    time,
    kind: serviceKind || 'service',
  };
  const fn = pack[id] || pack.follow;
  return fn(ctx);
}
