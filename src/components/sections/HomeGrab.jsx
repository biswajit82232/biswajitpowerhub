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
      note: bn ? 'মডেলের নথি যাচাই করুন' : 'Check the documents for your chosen model',
    },
    {
      id: 'emi', Icon: CreditCard, title: t('home.factEmi'),
      note: bn ? 'ঋণদাতার অনুমোদন সাপেক্ষে' : 'Subject to lender approval',
    },
    {
      id: 'servicing', Icon: Wrench,
      title: bn && service.title === PREMIUM_PERKS[0].title ? '৩ বার বিনামূল্যে সার্ভিসিং' : service.title,
      note: bn ? 'যোগ্য কেনাকাটায়; সময়সীমা জেনে নিন' : 'On eligible purchases; confirm the service schedule',
    },
    {
      id: 'warranty', Icon: ShieldCheck,
      title: bn && warranty.title === PREMIUM_PERKS[1].title ? 'মোটর ও কন্ট্রোলারে ১ বছরের ওয়ারেন্টি' : warranty.title,
      note: bn ? 'প্রস্তুতকারকের শর্ত প্রযোজ্য' : 'Manufacturer terms apply',
    },
  ];

  return (
    <section className="border-b border-line bg-white" aria-label={t('home.grabLabel')}>
      <ul className="container-px flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 py-4 sm:gap-x-8 sm:py-5" role="list">
        {benefits.map(({ id, Icon, title, note }) => (
          <li key={id} data-home-benefit={id} className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-sm font-bold leading-snug text-[#174b60] sm:gap-2 sm:text-[15px]" title={note}>
            <Icon className="size-4 shrink-0 text-[#20748a]" aria-hidden="true" />
            <span className="min-w-0 break-words">{title}</span>
            <span className="sr-only">. {note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
