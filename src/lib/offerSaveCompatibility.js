import {
  normalizeDiscountMode,
  normalizePriceTechnique,
  PERCENT_MODE,
  SCOOTER_SALE_KIND,
  SMART_TECHNIQUE,
} from './salePrice.js';

function withoutSaleColumns(payload) {
  const next = { ...payload };
  delete next.discount_percent;
  delete next.scooter_ids;
  delete next.price_technique;
  delete next.discount_mode;
  delete next.discount_amount;
  delete next.sale_prices;
  return next;
}

function saleMigrationError() {
  return new Error('Scooter sale needs a database update. Run npm run db:migrate, then save again.');
}

/** Retry schema failures only when the requested feature survives fallback. */
export async function writeOfferWithCompatibility(run, payload) {
  let row = { ...payload };

  // One initial attempt plus one retry for each optional legacy column group.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data, error } = await run(row);
    if (!error) return data;
    const msg = error?.message || '';
    let changed = false;

    if (/price_technique/i.test(msg) && Object.hasOwn(row, 'price_technique')) {
      if (
        payload.kind === SCOOTER_SALE_KIND
        && normalizePriceTechnique(payload.price_technique) !== SMART_TECHNIQUE
      ) {
        throw saleMigrationError();
      }
      delete row.price_technique;
      changed = true;
    } else if (/start_date|end_date/i.test(msg)) {
      if (payload.start_date || payload.end_date) {
        throw new Error('Offer date windows need a database update. Apply add_offer_validity_dates.sql, then save again.');
      }
      if (Object.hasOwn(row, 'start_date') || Object.hasOwn(row, 'end_date')) {
        delete row.start_date;
        delete row.end_date;
        changed = true;
      }
    } else if (/discount_mode|discount_amount|sale_prices/i.test(msg)) {
      const mode = normalizeDiscountMode(payload.discount_mode);
      if (payload.kind === SCOOTER_SALE_KIND && mode !== PERCENT_MODE) throw saleMigrationError();
      for (const column of ['discount_mode', 'discount_amount', 'sale_prices']) {
        if (Object.hasOwn(row, column)) {
          delete row[column];
          changed = true;
        }
      }
    } else if (/discount_percent|scooter_ids/i.test(msg)) {
      if (payload.kind === SCOOTER_SALE_KIND) throw saleMigrationError();
      const next = withoutSaleColumns(row);
      changed = Object.keys(next).length !== Object.keys(row).length;
      row = next;
    }

    if (!changed) throw error;
  }

  throw new Error('Offer save failed after removing unsupported legacy columns.');
}
