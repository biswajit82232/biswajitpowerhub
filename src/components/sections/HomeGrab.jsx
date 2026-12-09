import { BadgeCheck, CreditCard, ShieldCheck, Wrench } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { PREMIUM_PERKS } from '@/config/site';

/** The four headline benefits, just below the hero. */
export function HomeGrab() {
  const { t, locale } = useLocale();
  const { site } = useSite();
  const bn = locale === 'bn';
  const perks = site.perks?.length ? site.perks : PREMIUM_PERKS;
  const service = perks.find((perk) => perk.id === 'servicing') || PREMIUM_PERKS[0];
  const warranty = perks.find((perk) => perk.id === 'warranty') || PREMIUM_PERKS[1];
  const benefits = [
    {
      id: 'licence', Icon: BadgeCheck, title: t('home.factLicence'),
      note: bn ? 'যোগ্য লো-স্পিড মডেলে' : 'For eligible low-speed models',
    },
    {
      id: 'emi', Icon: CreditCard, title: t('home.factEmi'),
      note: bn ? 'ঋণদাতার অনুমোদন সাপেক্ষে' : 'Subject to lender approval',
    },
    {
      id: 'servicing', Icon: Wrench,
      title: bn && service.title === PREMIUM_PERKS[0].title ? '৩ বার বিনামূল্যে সার্ভিসিং' : service.title,
      note: bn ? 'আমাদের শোরুমে' : 'At our showroom',
    },
    {
      id: 'warranty', Icon: ShieldCheck,
      title: bn && warranty.title === PREMIUM_PERKS[1].title ? 'মোটর ও কন্ট্রোলারে ১ বছরের ওয়ারেন্টি' : warranty.title,
      note: bn ? 'প্রস্তুতকারকের শর্ত প্রযোজ্য' : 'Manufacturer terms apply',
    },
  ];

  return (
    <section className="border-b border-sky-100 bg-[#f4fbfe]" aria-label={t('home.grabLabel')}>
      <ul className="container-px grid grid-cols-2 gap-2 py-3 sm:gap-3 sm:py-4 lg:grid-cols-4" role="list">
        {benefits.map(({ id, Icon, title, note }) => (
          <li key={id} data-home-benefit={id} className="min-w-0 rounded-xl border border-sky-100 bg-white px-2.5 py-2.5 shadow-[0_2px_8px_rgba(16,87,111,0.05)] sm:flex sm:items-center sm:gap-3 sm:px-4 sm:py-3">
            <span className="mb-1.5 inline-grid size-7 shrink-0 place-items-center rounded-lg bg-[#e2f4fa] text-[#15506a] sm:mb-0 sm:size-9">
              <Icon className="size-4 sm:size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="break-words text-xs font-bold leading-snug text-heading sm:text-sm">{title}</p>
              <p className="mt-0.5 break-words text-xs leading-snug text-slate-600">{note}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
