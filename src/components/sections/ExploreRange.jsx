import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { riseProps } from '@/lib/motion';
import { DealerProductCard } from '@/features/scooters/DealerProductCard';
import { ScooterCardSkeleton } from '@/components/ui/Skeleton';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { useAsync } from '@/hooks/useAsync';
import { getScooterInsights } from '@/features/analytics/popularityService';
import { getScooterDiscoveryTags, sortScootersByFame } from '@/lib/catalogRank';
import { sortScootersByDisplayedPrice } from '@/lib/bundlePresentation';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { DEFAULT_RANGE_TABS } from '@/config/site';
import { cn } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';
import { RANGE_TAB_KEYS } from '@/i18n/messages';

function matchesTab(scooter, tabId) {
  if (tabId === 'all') return true;
  if (tabId === 'budget') return !!scooter.isBudget;
  if (tabId === 'premium') return !!scooter.isPremium;
  return true;
}

/**
 * Explore Our Range with purchase prices first and optional discovery badges.
 */
export function ExploreRange({ scooters = [], loading = false, title }) {
  const { t } = useLocale();
  const heading = title || t('home.explore');
  const { site } = useSite();
  const { quote } = useSaleOffers();
  const tabs = useMemo(() => {
    const raw = Array.isArray(site.rangeTabs) && site.rangeTabs.length
      ? site.rangeTabs
      : DEFAULT_RANGE_TABS;
    return raw.filter((t) => t.enabled !== false && t.id !== 'no-licence');
  }, [site.rangeTabs]);

  const [tab, setTab] = useState('all');
  const { photos } = useSitePhotos();
  const scooterKey = (scooters || []).map((s) => s.id).join('|');
  const { data: insights } = useAsync(
    () =>
      new Promise((resolve) => {
        const run = () => {
          getScooterInsights(scooters || []).then(resolve).catch(() => resolve(null));
        };
        // Don't compete with hero LCP / first paint for popularity RPCs.
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          window.requestIdleCallback(run, { timeout: 4000 });
        } else {
          setTimeout(run, 2000);
        }
      }),
    [scooterKey],
  );

  const activeTab = tabs.some((t) => t.id === tab) ? tab : (tabs[0]?.id || 'all');

  const ranked = useMemo(() => {
    const list = scooters || [];
    const byFame = insights ? sortScootersByFame(list, insights) : list;
    return sortScootersByDisplayedPrice(byFame, quote);
  }, [scooters, insights, quote]);

  const filtered = useMemo(
    () => ranked.filter((s) => matchesTab(s, activeTab)),
    [ranked, activeTab],
  );

  return (
    <section id="models" className="scroll-mt-[var(--header-offset)] bg-white py-10 sm:py-14" aria-labelledby="explore-heading">
      <div className="container-px">
        <h2 id="explore-heading" className="dealer-section-title">
          {heading}
        </h2>
        <p className="mt-3 max-w-lg text-sm text-body">
          {t('home.exploreHint')}
        </p>

        {tabs.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {tabs.map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setTab(tabItem.id)}
                className={cn(
                  'relative rounded-full border px-4 py-2 text-xs font-semibold sm:px-5 sm:text-sm',
                  activeTab === tabItem.id
                    ? 'border-transparent text-white'
                    : 'border-line bg-white text-ink hover:border-ink',
                )}
              >
                {activeTab === tabItem.id ? (
                  <motion.span
                    layoutId="range-tab"
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <span className="relative z-10">
                  {RANGE_TAB_KEYS[tabItem.id] ? t(RANGE_TAB_KEYS[tabItem.id]) : tabItem.label}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 border-b border-line" />

        <div className="mt-8 grid min-h-[34rem] content-start gap-8 sm:min-h-[36rem] sm:grid-cols-2 lg:min-h-[22rem] lg:grid-cols-3 lg:gap-10">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <ScooterCardSkeleton key={i} />)
            : filtered.length > 0
              ? filtered.map((s, index) => (
                  <motion.div key={s.id} {...riseProps((index % 3) * 0.08)}>
                  <DealerProductCard
                    scooter={s}
                    imageOverride={photos?.models?.[s.id]?.url}
                    tags={getScooterDiscoveryTags(s, insights)}
                  />
                  </motion.div>
                ))
              : (
                  <p className="col-span-full mt-2 text-center text-sm text-muted">
                    {scooters?.length > 0
                      ? t('home.emptyTab')
                      : t('home.emptyStock')}
                  </p>
                )}
        </div>
      </div>
    </section>
  );
}
