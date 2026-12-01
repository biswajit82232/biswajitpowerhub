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
    <section className="border-y border-line bg-surface py-16 sm:py-20" aria-label={t('home.factLicence')}>
      <ul className="container-px grid gap-10 sm:grid-cols-3">
        {facts.map((fact, index) => (
          <li key={fact.title}>
            <p className="font-display text-sm tracking-[0.2em] text-[#8A6A32]">0{index + 1}</p>
            <h2 className="mt-3 font-display text-2xl font-medium tracking-tight text-ink">{fact.title}</h2>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-body">{fact.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
