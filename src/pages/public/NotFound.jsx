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
      <div className="px-2 pt-2 sm:px-3">
        <div className="container-px flex flex-col items-center rounded-[28px] bg-[#121417] px-6 py-14 text-center text-white sm:py-20">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 text-white">
            <Bike className="h-7 w-7" strokeWidth={1.6} />
          </span>
          <p className="mt-5 text-xs font-medium uppercase tracking-[0.22em] text-[#81C032]">404</p>
          <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-white sm:text-5xl">
            {t('nf.h1')}
          </h1>
          <p className="mt-3 max-w-sm text-white/75">
            {t('nf.body')}
          </p>
          <div className="mt-8 flex w-full max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Button to="/" variant="dealerPrimary" icon={Home}>
              {t('nf.home')}
            </Button>
            <Button to="/scooters" variant="dealerSecondary">
              {t('nf.browse')}
            </Button>
            <Button to="/contact" variant="outline" className="!border-white/25 !text-white hover:!bg-white/10">
              {t('nf.contact')}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
