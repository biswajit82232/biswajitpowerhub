import { motion } from 'framer-motion';
import { ShieldCheck, BatteryCharging, Wrench, BadgeIndianRupee } from 'lucide-react';
import { riseProps } from '@/lib/motion';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { PREMIUM_PERKS } from '@/config/site';

const ICONS = {
  servicing: Wrench,
  warranty: ShieldCheck,
  batteryUpgrade: BatteryCharging,
};

/**
 * Short trust strip — only the hooks that pull walk-ins:
 * no-licence, EMI, and admin showroom perks.
 */
export function HomeGrab() {
  const { t } = useLocale();
  const { site } = useSite();
  const perks = (site.perks?.length ? site.perks : PREMIUM_PERKS).slice(0, 3);
  const hooks = [
    { id: 'licence', title: t('home.factLicence'), body: t('home.factLicenceD'), Icon: ShieldCheck },
    { id: 'emi', title: t('home.factEmi'), body: t('home.factEmiD'), Icon: BadgeIndianRupee },
    ...perks.map((perk) => ({
      id: perk.id,
      title: perk.title,
      body: perk.desc || perk.highlight || '',
      Icon: ICONS[perk.id] || Wrench,
    })),
  ].slice(0, 4);

  return (
    <section className="border-b border-line bg-white py-10 sm:py-12" aria-label={t('home.grabLabel')}>
      <ul className="container-px grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {hooks.map((hook, index) => (
          <motion.li key={hook.id} className="flex gap-3" {...riseProps(index * 0.05)}>
            <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F3F4F1] text-ink">
              <hook.Icon className="h-4 w-4" strokeWidth={2.2} aria-hidden />
            </span>
            <span>
              <p className="text-sm font-semibold text-ink">{hook.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-body">{hook.body}</p>
            </span>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
