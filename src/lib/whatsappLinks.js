/** WhatsApp Business catalog deep link. Custom URL wins; otherwise wa.me/c/{number}. */

export function whatsappCatalogUrl(site = {}) {
  const custom = String(site.social?.whatsappCatalog || '').trim();
  if (custom) {
    try {
      const u = new URL(custom);
      if (/^(www\.)?(wa\.me|whatsapp\.com|api\.whatsapp\.com)$/i.test(u.hostname)) {
        return u.toString();
      }
    } catch {
      /* fall through to number */
    }
  }
  const digits = String(site.whatsapp || '').replace(/\D/g, '');
  if (!digits) return '';
  const num = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/c/${num}`;
}

/** Short, editable draft for public Ask price links. */
export function askPriceMessage({ scooterName, offerTitle, locale } = {}) {
  const model = String(scooterName || '').trim();
  const offer = String(offerTitle || '').trim();
  if (locale === 'bn') {
    if (model) return `নমস্কার, ${model}-এর দাম কত?`;
    if (offer) return `নমস্কার, “${offer}” অফারে দাম কত?`;
    return 'নমস্কার, ইলেকট্রিক স্কুটারের দাম কত?';
  }
  if (model) return `Hi, what’s the price of the ${model}?`;
  if (offer) return `Hi, what’s the price with the “${offer}” offer?`;
  return 'Hi, what are your electric scooter prices?';
}
