import { motion } from 'framer-motion';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { riseProps } from '@/lib/motion';

/** Three facts under the models: licence, hours, EMI. */
export function ShowroomFacts() {
  const { site } = useSite();
  const { t } = useLocale();
  const facts = [
    { title: t('home.factLicence'), body: t('home.factLicenceD') },
    { title: t('home.factHours'), body: site.hoursSummary || t('home.factHoursD') },
    { title: t('home.factEmi'), body: t('home.factEmiD') },
  ];

  return (
    <section className="bg-surface-alt py-14 sm:py-20" aria-label={t('home.factLicence')}>
      <ul className="container-px grid gap-4 sm:grid-cols-3">
        {facts.map((fact, index) => (
          <motion.li key={fact.title} className="rounded-[24px] bg-white p-6 ring-1 ring-line" {...riseProps(index * 0.1)}>
            <h2 className="font-display text-2xl font-normal tracking-tight text-ink">{fact.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-body">{fact.body}</p>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
