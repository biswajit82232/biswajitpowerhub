import { Link } from 'react-router-dom';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { useLocale } from '@/context/LocaleContext';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { FINANCE_TERMS_PATH, FINANCE_TERMS_TITLE, FINANCE_TERMS_DESCRIPTION, FINANCE_TERMS_SECTIONS } from '@/data/financeTerms';

const schema = breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Finance', path: '/finance' }, { name: 'Finance & EMI terms', path: FINANCE_TERMS_PATH }]);

export default function FinanceTerms() {
  const { t, locale } = useLocale();
  const bn = locale === 'bn';
  const title = t('fin.termsLink');
  return (
    <>
      <SEO path={FINANCE_TERMS_PATH} title={FINANCE_TERMS_TITLE} description={FINANCE_TERMS_DESCRIPTION} jsonLd={[schema]} titleTemplate={false} />
      <DealerPageHero
        title={title} eyebrow={bn ? 'ক্রেতাদের জন্য' : 'Buyer information'}
        subtitle={bn ? 'ইএমআই হিসাব ও ঋণদাতার সিদ্ধান্তের পার্থক্য বুঝে নিন।' : 'Understand your estimate before you apply for a loan.'}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.finance'), to: '/finance' }, { name: title }]}
      />
      <div className="container-px py-8 sm:py-12">
        <div className="mx-auto max-w-3xl space-y-6">
          {FINANCE_TERMS_SECTIONS.map(({ en, bn: bengali }) => {
            const [heading, body] = bn ? bengali : en;
            return <section key={en[0]} className="border-b border-line pb-5"><h2 className="font-display text-2xl text-heading">{heading}</h2><p className="mt-2 text-base leading-relaxed text-body">{body}</p></section>;
          })}
          <Link className="inline-flex min-h-11 items-center font-semibold text-sky-800 underline underline-offset-4" to="/finance#emi-calculator">{t('home.emiCalculator')}</Link>
        </div>
      </div>
    </>
  );
}
