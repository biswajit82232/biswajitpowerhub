import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';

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
    <section className="border-b border-line bg-surface-alt py-12 sm:py-14" aria-label={t('home.factLicence')}>
      <ul className="container-px grid gap-8 sm:grid-cols-3">
        {facts.map((fact) => (
          <li key={fact.title}>
            <h2 className="font-display text-lg font-bold tracking-tight text-navy">{fact.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-body">{fact.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
