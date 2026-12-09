import { lowestAvailableBundle, selectableBundlePacks } from './bundlePresentation.js';

/** Apply the same catalogue availability and price rules as the public listing. */
export function financeCatalogueOptions(scooters, quote) {
  return (scooters || []).flatMap((scooter) => {
    const starting = lowestAvailableBundle(scooter, quote);
    if (!starting) return [];
    const packs = starting.pack
      ? selectableBundlePacks(scooter).filter((pack) =>
        Number(pack.price) > 0 && Number(quote(pack.price, scooter.id)?.sale) > 0)
      : [];
    return [{ scooter, starting, packs }];
  });
}

export function resolveFinanceCatalogueOption(options, scooterId, packId) {
  const option = options.find(({ scooter }) => scooter.id === scooterId) || options[0];
  if (!option) return null;
  const pack = option.packs.find((candidate) => candidate.id === packId)
    || option.packs.find((candidate) => candidate.id === option.starting.pack?.id)
    || null;
  return { ...option, pack };
}
