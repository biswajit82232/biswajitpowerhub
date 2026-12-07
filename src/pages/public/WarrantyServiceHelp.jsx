import { Link } from 'react-router-dom';
import { FileText, ShieldCheck, Wrench } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import Button from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import { breadcrumbList } from '@/lib/schemaHelpers';

export default function WarrantyServiceHelp() {
  const { t } = useLocale();
  const breadcrumbItems = [
    { name: t('crumb.home'), to: '/' },
    { name: t('warranty.title') },
  ];

  return (
    <>
      <SEO
        title="Warranty & Service Help | Biswajit Power Hub"
        description="What to bring and where to start for manufacturer warranty claims or scooter service at Biswajit Power Hub, Berhampore."
        path="/warranty-service-help"
        jsonLd={breadcrumbList([
          { name: 'Home', path: '/' },
          { name: 'Warranty & Service Help', path: '/warranty-service-help' },
        ])}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow={t('warranty.eyebrow')}
        title={t('warranty.title')}
        subtitle={t('warranty.intro')}
        breadcrumbs={breadcrumbItems}
      />

      <section className="bg-white py-8 sm:py-12">
        <div className="container-px mx-auto max-w-5xl">
          <h2 className="font-display text-2xl font-normal tracking-tight text-ink">{t('warranty.next')}</h2>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-line bg-[#f6f7f4] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-normal text-ink">{t('warranty.manufacturerTitle')}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-body">{t('warranty.manufacturerBody')}</p>
                </div>
              </div>
            </article>

            <article className="rounded-2xl border border-line bg-[#f6f7f4] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-normal text-ink">{t('warranty.bringTitle')}</h3>
                  <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-body">
                    <li>{t('warranty.bringInvoice')}</li>
                    <li>{t('warranty.bringModel')}</li>
                    <li>{t('warranty.bringIssue')}</li>
                  </ul>
                </div>
              </div>
            </article>
          </div>

          <article className="mt-4 rounded-2xl bg-[#263426] p-5 text-white sm:p-6">
            <div className="flex items-start gap-3">
              <Wrench className="mt-1 h-5 w-5 shrink-0 text-[#c8ec82]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-lg font-normal">{t('warranty.bookService')}</h3>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/75">{t('warranty.serviceBody')}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button to="/service#book" variant="dealerPrimary">{t('warranty.bookService')}</Button>
                  <Link to="/sales-terms" className="inline-flex min-h-11 items-center rounded-xl border border-white/30 px-4 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82]">
                    {t('warranty.termsLink')}
                  </Link>
                  <Link to="/contact" className="inline-flex min-h-11 items-center rounded-xl border border-white/30 px-4 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82]">
                    {t('warranty.contactLink')}
                  </Link>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
