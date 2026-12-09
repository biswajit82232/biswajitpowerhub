import { isAccessoryIndexable } from '@/data/seoReady';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, MessageCircle, Wrench, Tag, Phone } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { Reveal } from '@/components/common/Reveal';
import { Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { RouteLoader } from '@/components/ui/Loading';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { AccessoryImage } from '@/components/common/AccessoryImage';
import { optimizedImageUrl } from '@/lib/imageCdn';
import { getAccessoryById } from '@/features/accessories/accessoryService';
import { useAsync } from '@/hooks/useAsync';
import { formatINR } from '@/lib/utils';
import { SCOOTERS, STOCK_LABELS } from '@/data/scooters';
import { buildAccessoryProductSchema } from '@/lib/schemaHelpers';
import { whatsappUrl, telUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { trackEvent, EVENT } from '@/lib/tracking';

function CompatibleScooterLinks({ compatibility }) {
  const { t } = useLocale();
  if (!compatibility) return null;
  const parts = compatibility.split(/,\s*/).map((p) => p.trim()).filter(Boolean);
  const linked = parts.map((part) => {
    const match = SCOOTERS.find(
      (s) =>
        s.name.toLowerCase() === part.toLowerCase() ||
        part.toLowerCase().includes(s.name.toLowerCase()),
    );
    return { label: part, scooter: match || null };
  });

  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-body">
      <Wrench className="h-4 w-4 shrink-0 text-brand-500" />
      <span className="font-medium text-heading">{t('acc.fits')}</span>
      {linked.map(({ label, scooter }, i) => (
        <span key={label} className="inline-flex items-center gap-1">
          {i > 0 && <span className="text-muted">·</span>}
          {scooter ? (
            <Link
              to={`/scooters/${scooter.id}`}
              className="font-semibold text-brand-600 underline-offset-2 hover:underline"
            >
              {scooter.name}
            </Link>
          ) : (
            <span>{label}</span>
          )}
        </span>
      ))}
    </p>
  );
}

export default function AccessoryDetails() {
  const { id } = useParams();
  const { site } = useSite();
  const { t } = useLocale();
  const { data: accessory, loading } = useAsync(() => getAccessoryById(id), [id]);

  if (loading) {
    return (
      <RouteLoader label="Loading accessory">
        <div className="container-px py-10">
          <Skeleton className="h-4 w-32" />
          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            <Skeleton className="aspect-square rounded-3xl" />
            <div className="space-y-4">
              <Skeleton className="h-9 w-2/3" />
              <Skeleton className="h-10 w-36" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </RouteLoader>
    );
  }
  if (!accessory) {
    return (
      <div className="container-px py-20">
        <EmptyState
          title="Item not found"
          description="This accessory may have been removed."
          action={<Button to="/accessories" variant="dealerPrimary">Back to Accessories</Button>}
        />
      </div>
    );
  }

  const stock = STOCK_LABELS[accessory.stock] || STOCK_LABELS.in_stock;
  const waMessage = `Hi BISWAJIT POWER HUB, I'm interested in ${accessory.name} (${formatINR(accessory.price)}). Is it available?`;
  const indexable = isAccessoryIndexable(accessory);

  const productSchema = buildAccessoryProductSchema(accessory, { site });

  return (
    <>
      <SEO
        title={`${accessory.name} | Biswajit Power Hub`}
        description={
          accessory.description ||
          `${accessory.name} — ${accessory.category} for electric scooters at Biswajit Power Hub, Berhampore.`
        }
        path={`/accessories/${accessory.id}`}
        jsonLd={productSchema}
        titleTemplate={false}
        noindex={!indexable}
      />

      <div className="container-px py-6 sm:py-10">
        <Link
          to="/accessories"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 transition hover:text-brand-700"
        >
          <ChevronLeft className="h-4 w-4" />
          {t('acc.all')}
        </Link>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          <Reveal>
            <div className="overflow-hidden border border-line bg-white shadow-soft">
              <AccessoryImage
                src={accessory.images?.[0]}
                alt={accessory.name}
                hue={accessory.hue}
                name={accessory.name}
                width={800}
                height={800}
                naturalFrame
                className={`w-full bg-surface-alt${accessory.images?.[0] ? '' : ' aspect-square'}`}

              />
              {accessory.images?.length > 1 && (
                <div className="flex gap-2 overflow-x-auto border-t border-line bg-surface-alt/50 p-3">
                  {accessory.images.map((url, i) => (
                    <img
                      key={url + i}
                      src={optimizedImageUrl(url, 128)}
                      alt={`${accessory.name} photo ${i + 1}`}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        if (e.currentTarget.src !== url) e.currentTarget.src = url;
                      }}
                      className="block h-auto max-h-16 w-auto max-w-16 shrink-0 self-center rounded border border-line object-contain"
                    />
                  ))}
                </div>
              )}
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="flex flex-wrap gap-2">
              <Badge tone="brand">{accessory.category}</Badge>
              <Badge tone={stock.tone}>{t(`stock.${accessory.stock}`)}</Badge>
            </div>

            <h1 className="mt-4 font-display text-3xl font-normal tracking-tight text-ink">
              {accessory.name}
            </h1>

            {accessory.compatibility && (
              <CompatibleScooterLinks compatibility={accessory.compatibility} />
            )}

            <div className="mt-6 rounded-[24px] bg-[#F6F7F4] p-5">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{t('cmp.price')}</p>
              <p className="font-display text-4xl font-normal text-ink">
                {formatINR(accessory.price)}
              </p>
            </div>

            {accessory.description && (
              <div className="mt-6">
                <h2 className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-ink">
                  <Tag className="h-5 w-5 text-brand-500" />
                  {t('acc.about')}
                </h2>
                <p className="mt-3 text-body leading-relaxed">{accessory.description}</p>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                href={telUrl(undefined, site)}
                target="_self"
                variant="dealerPrimary"
                size="lg"
                icon={Phone}
                fullWidth
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'accessory-detail', accessoryId: accessory.id })}
              >
                {t('cta.callShowroom')}
              </Button>
              <Button
                href={whatsappUrl(waMessage, site)}
                variant="whatsapp"
                size="lg"
                icon={MessageCircle}
                fullWidth
                className="!rounded-dealer"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'accessory-detail', accessoryId: accessory.id })}
              >
                {t('acc.enquire')}
              </Button>
            </div>
            <Button to="/scooters" variant="dealerSecondary" size="md" className="mt-3 w-full">
              {t('acc.browse')}
            </Button>
          </Reveal>
        </div>
      </div>
    </>
  );
}
