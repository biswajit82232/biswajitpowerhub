import { ArrowUpRight, Bike, Home, MapPin } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { SEO } from '@/components/common/SEO';
import Button from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';

export default function NotFound() {
  const location = useLocation();
  const { t, locale } = useLocale();
  const bn = locale === 'bn';
  return (
    <>
      <SEO
        title="Page Not Found | Biswajit Power Hub"
        description="This page does not exist. Browse electric scooters or visit our Berhampore showroom."
        path={location.pathname}
        noindex
        titleTemplate={false}
      />
      <section className="border-b border-sky-100 bg-gradient-to-br from-sky-50 via-white to-teal-50">
        <div className="container-px py-10 sm:py-20">
          <div className="mx-auto max-w-2xl rounded-3xl border border-sky-200 bg-white p-5 shadow-sm sm:p-10">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-bold text-sky-900">
                <Bike size={17} aria-hidden="true" /> 404
              </span>
              <p className="text-xs font-bold uppercase tracking-wider text-sky-900">Biswajit Power Hub</p>
            </div>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-6xl">
              {t('nf.h1')}
            </h1>
            <p className="mt-3 max-w-md text-base text-body">{t('nf.body')}</p>
            <div className="mt-6 flex flex-col flex-wrap gap-2 sm:flex-row">
              <Button to="/" variant="dealerPrimary" icon={Home}>{t('nf.home')}</Button>
              <Button to="/scooters" variant="dealerSecondary" icon={ArrowUpRight}>{t('nf.browse')}</Button>
              <Button to="/contact" variant="dealerSecondary" icon={MapPin}>
                {bn ? 'শোরুমে আসুন' : 'Visit Showroom'}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
