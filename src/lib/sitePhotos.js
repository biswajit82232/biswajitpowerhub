import { getPublishedCustomerHandovers } from './customerHandovers.js';

export const DEFAULT_SITE_PHOTOS = {
  hero: {
    url: null,
    alt: 'Biswajit Power Hub electric scooter showroom at Chunakhali Bus Stand Berhampore Murshidabad',
  },
  entrance: {
    url: null,
    alt: 'Biswajit Power Hub showroom entrance as seen from Chunakhali Bus Stand, Berhampore',
  },
  exchange: {
    url: null,
    alt: 'Petrol bike and electric scooty exchange at Biswajit Power Hub, Berhampore',
  },
  gallery: [],
  customerHandovers: [],
  models: {
    activa: { url: null, alt: 'Activa electric scooter at Biswajit Power Hub Berhampore' },
    zoom: { url: null, alt: 'Zoom electric scooter at Biswajit Power Hub Berhampore' },
    'single-light': { url: null, alt: 'Single Light electric scooter at Biswajit Power Hub Berhampore' },
    'double-light': { url: null, alt: 'Double Light electric scooter at Biswajit Power Hub Berhampore' },
  },
  about: {
    url: null,
    alt: 'Biswajit Power Hub team at Chunakhali showroom Berhampore Murshidabad',
  },
};

export function normalizeSitePhotos(raw) {
  const base = structuredClone(DEFAULT_SITE_PHOTOS);
  if (!raw || typeof raw !== 'object') return base;
  if (raw.hero) base.hero = { ...base.hero, ...raw.hero };
  if (raw.entrance && typeof raw.entrance === 'object') {
    base.entrance = {
      url: typeof raw.entrance.url === 'string' && raw.entrance.url.trim() ? raw.entrance.url.trim() : null,
      alt: typeof raw.entrance.alt === 'string' && raw.entrance.alt.trim()
        ? raw.entrance.alt.trim()
        : base.entrance.alt,
    };
  }
  if (raw.exchange && typeof raw.exchange === 'object') {
    base.exchange = {
      url: typeof raw.exchange.url === 'string' && raw.exchange.url.trim() ? raw.exchange.url.trim() : null,
      alt: typeof raw.exchange.alt === 'string' && raw.exchange.alt.trim()
        ? raw.exchange.alt.trim() : base.exchange.alt,
    };
  }
  if (Array.isArray(raw.gallery)) {
    base.gallery = raw.gallery.map((item, i) => {
      const photo = typeof item === 'string' ? { url: item } : (item || {});
      return {
        url: photo.url || null,
        alt: photo.alt || `Biswajit Power Hub showroom photo ${i + 1}, Berhampore`,
      };
    });
  }
  if (Array.isArray(raw.customerHandovers)) {
    base.customerHandovers = getPublishedCustomerHandovers(raw.customerHandovers);
  }
  if (raw.models) {
    for (const id of Object.keys(raw.models)) {
      base.models[id] = {
        url: null,
        alt: `${id} electric scooter at Biswajit Power Hub Berhampore`,
        ...base.models[id],
        ...raw.models[id],
      };
    }
  }
  if (raw.about) base.about = { ...base.about, ...raw.about };
  return base;
}

// Handover publication updates the shared photo settings object. Preserve any
// unrelated, unsaved Site Photos fields while syncing that separate collection.
export function syncSitePhotoDraft(previousPhotos, nextPhotos, currentDraft) {
  const withoutHandovers = (value) => {
    const fields = { ...(value || {}) };
    delete fields.customerHandovers;
    return fields;
  };
  if (JSON.stringify(withoutHandovers(previousPhotos)) === JSON.stringify(withoutHandovers(nextPhotos))) {
    return { ...currentDraft, customerHandovers: nextPhotos?.customerHandovers || [] };
  }
  return structuredClone(nextPhotos);
}

/** Site photos occupy their own JSON column; don't advance site content revision. */
export function buildSitePhotosUpdatePayload(raw) {
  return { photos: normalizeSitePhotos(raw) };
}
