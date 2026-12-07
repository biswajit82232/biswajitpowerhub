import { motion } from 'framer-motion';
import { riseProps } from '@/lib/motion';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { PREMIUM_PERKS } from '@/config/site';

/**
 * Compact trust line under the hero — no card clutter.
 */
export function HomeGrab() {
  const { t } = useLocale();
  const { site } = useSite();
  const perks = (site.perks?.length ? site.perks : PREMIUM_PERKS).slice(0, 2);
  const hooks = [
    t('home.factLicence'),
    t('home.factEmi'),
    ...perks.map((perk) => perk.title).filter(Boolean),
  ].slice(0, 4);

  return (
    <section className="border-b border-line bg-white" aria-label={t('home.grabLabel')}>
      <ul className="container-px flex flex-wrap items-center justify-center gap-x-6 gap-y-2 py-5 text-center sm:justify-between sm:py-6">
        {hooks.map((label, index) => (
          <motion.li
            key={`${label}-${index}`}
            className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/80 sm:text-xs"
            {...riseProps(index * 0.04)}
          >
            {label}
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
