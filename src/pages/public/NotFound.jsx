import { Home, Bike } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { SEO } from '@/components/common/SEO';
import Button from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';

export default function NotFound() {
  const location = useLocation();
  const { t } = useLocale();
  return (
    <>
      <SEO
        title="Page Not Found | Biswajit Power Hub"
        description="This page does not exist. Browse electric scooters or visit our Berhampore showroom."
        path={location.pathname}
        noindex
        titleTemplate={false}
      />
      <div className="container-px flex flex-col items-start py-16 sm:py-24">
        <Bike className="h-8 w-8 text-ink" strokeWidth={1.4} />
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#3F6B12]">404</p>
        <h1 className="mt-3 font-display text-4xl font-normal tracking-tight text-ink sm:text-6xl">
          {t('nf.h1')}
        </h1>
        <p className="mt-4 max-w-md text-base text-body">
          {t('nf.body')}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button to="/" variant="dealerPrimary" icon={Home}>
            {t('nf.home')}
          </Button>
          <Button to="/scooters" variant="dealerSecondary">
            {t('nf.browse')}
          </Button>
          <Button to="/contact" variant="outline">
            {t('nf.contact')}
          </Button>
        </div>
      </div>
    </>
  );
}
