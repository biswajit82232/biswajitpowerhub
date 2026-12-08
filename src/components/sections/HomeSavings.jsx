import { scooterPrimaryPhoto } from '@/lib/catalogModelPhotos';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { ScooterImage } from '@/components/common/ScooterImage';
import { useFinance } from '@/context/FinanceSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { FINANCE_DEFAULTS } from '@/config/finance';
import { riseProps } from '@/lib/motion';
import { projectSavings, simulate, wallEnergyWhPerKm } from '@/lib/simulator';
import {
  getCheapestVariant,
  getMaxRangeVariant,
  withVariant,
} from '@/lib/scooterVariants';
import { formatINR } from '@/lib/utils';

function Slider({ id, label, value, display, min, max, step, onChange }) {
  return (
    <label htmlFor={id} className="block">
      <span className="flex items-baseline justify-between gap-4 text-sm">
        <span className="text-body">{label}</span>
        <span className="shrink-0 font-medium text-ink">{display}</span>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-3 h-1.5 w-full cursor-pointer accent-[#81C032]"
      />
    </label>
  );
}

function photoSrc(photos, scooter) {
  if (!scooter) return null;
  return scooterPrimaryPhoto(scooter, photos?.models?.[scooter.id]?.url);
}

function PhotoCard({ src, hue, to, className, children }) {
  const Tag = to ? Link : 'div';
  return (
    <Tag to={to} className={`group relative block overflow-hidden rounded-[28px] bg-[#121417] ${className || ''}`}>
      {src ? (
        <span className="absolute inset-0">
          <ScooterImage
            src={src}
            alt=""
            hue={hue}
            name=""
            width={960}
            height={720}
            fit="cover"
            className="h-full w-full"
          />
        </span>
      ) : null}
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10 transition duration-500 group-hover:from-black/70" />
      <span className="relative flex h-full min-h-[inherit] flex-col justify-end p-6 text-white sm:p-8">{children}</span>
    </Tag>
  );
}

export function HomeSavings({ scooters = [] }) {
  const { t } = useLocale();
  const { settings } = useFinance();
  const { photos } = useSitePhotos();
  const rate = settings?.electricityRatePerUnit ?? FINANCE_DEFAULTS.electricityRatePerUnit;
  const mileage = settings?.petrolMileageKmPerLitre ?? FINANCE_DEFAULTS.petrolMileageKmPerLitre;
  const [daily, setDaily] = useState(30);
  const [years, setYears] = useState(4);
  const [petrol, setPetrol] = useState(settings?.petrolPricePerLitre ?? FINANCE_DEFAULTS.petrolPricePerLitre);
  const [petrolTouched, setPetrolTouched] = useState(false);

  useEffect(() => {
    if (!petrolTouched && settings?.petrolPricePerLitre) setPetrol(settings.petrolPricePerLitre);
  }, [petrolTouched, settings?.petrolPricePerLitre]);

  const priced = useMemo(() => {
    const zoom = scooters.find((scooter) => scooter.id === 'zoom') || scooters[0];
    if (!zoom) return null;
    const pack = getMaxRangeVariant(zoom) || getCheapestVariant(zoom);
    return pack ? withVariant(zoom, pack.id) : zoom;
  }, [scooters]);

  const overnight = useMemo(
    () => scooters.find((scooter) => scooter.id === 'double-light') || priced,
    [scooters, priced],
  );
  const homeScooter = useMemo(
    () => scooters.find((scooter) => scooter.id === 'single-light') || overnight,
    [scooters, overnight],
  );

  const figures = useMemo(() => {
    if (!priced) return null;
    const result = simulate({
      scooter: priced,
      dailyDistance: daily,
      electricityRate: rate,
      petrolPricePerLitre: petrol,
      petrolMileageKmPerLitre: mileage,
    });
    return {
      ...projectSavings(result, years),
      wh: wallEnergyWhPerKm(priced),
    };
  }, [priced, daily, rate, petrol, mileage, years]);

  if (!priced || !figures) return null;

  const yearLabel = t(years === 1 ? 'home.saveYearOne' : 'home.saveYear', { n: years });
  const packName = priced.selectedVariant?.name || priced.batteryType || '';

  return (
    <>
      <section className="bg-white py-16 sm:py-24" aria-labelledby="savings-heading">
        <div className="container-px">
          <motion.h2 id="savings-heading" className="dealer-section-title" {...riseProps()}>
            {t('home.saveTitle')}
          </motion.h2>
          <p className="mt-3 max-w-xl text-base text-body sm:text-lg">{t('home.saveHint')}</p>

          <div className="mt-10 grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="font-display text-7xl font-normal leading-none tracking-tight text-ink sm:text-8xl">
                {figures.cheaper}%
              </p>
              <p className="mt-2 text-lg text-[#3F6B12]">{t('home.saveCheaper')}</p>
              <p className="mt-6 font-display text-3xl font-normal tracking-tight text-ink">{t('home.saveSee')}</p>
              <div className="mt-8 space-y-7">
                <Slider
                  id="save-daily"
                  label={t('home.saveDaily')}
                  value={daily}
                  display={t('home.saveKm', { n: daily })}
                  min={10}
                  max={80}
                  step={5}
                  onChange={setDaily}
                />
                <Slider
                  id="save-petrol"
                  label={t('home.savePetrol')}
                  value={petrol}
                  display={formatINR(petrol)}
                  min={90}
                  max={140}
                  step={1}
                  onChange={(value) => {
                    setPetrolTouched(true);
                    setPetrol(value);
                  }}
                />
                <Slider
                  id="save-years"
                  label={t('home.saveYears')}
                  value={years}
                  display={yearLabel}
                  min={1}
                  max={6}
                  step={1}
                  onChange={setYears}
                />
              </div>
            </div>

            <div>
              <p className="text-sm text-muted">{t('home.saveKeep', { label: yearLabel })}</p>
              <p className="mt-2 font-display text-5xl font-normal tracking-tight text-ink sm:text-6xl">
                {formatINR(figures.kept)}
              </p>
              <Link
                to={`/scooters/${priced.id}`}
                className="mt-6 inline-flex items-center gap-3 rounded-full bg-[#81C032] py-2 pl-5 pr-2 text-sm font-semibold text-[#142006]"
              >
                {t('home.saveExplore', { name: priced.name })}
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="rounded-[24px] bg-[#F3F7EA] p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3F6B12]">{t('home.saveCharge')}</p>
                  <p className="mt-2 font-display text-xl font-normal text-ink">{priced.name}</p>
                  <p className="text-sm text-muted">{packName}</p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted">{t('home.saveMonth')}</dt>
                      <dd className="font-semibold text-ink">{formatINR(figures.monthlyEv)}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted">{t('home.saveYearCost')}</dt>
                      <dd className="font-semibold text-ink">{formatINR(figures.annualEv)}</dd>
                    </div>
                  </dl>
                </div>
                <div className="rounded-[24px] bg-[#F6F7F4] p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{t('home.savePetrolCost')}</p>
                  <p className="mt-2 font-display text-xl font-normal text-ink">{t('home.savePetrolName')}</p>
                  <p className="text-sm text-muted">{t('home.savePerLitre', { n: mileage })}</p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted">{t('home.saveMonth')}</dt>
                      <dd className="font-semibold text-ink">{formatINR(figures.monthlyPetrol)}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted">{t('home.saveYearCost')}</dt>
                      <dd className="font-semibold text-ink">{formatINR(figures.annualPetrol)}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-8 max-w-3xl text-xs leading-relaxed text-muted">
            {t('home.saveNote', {
              name: priced.name,
              pack: packName,
              rate,
              wh: figures.wh ?? '—',
              mileage,
            })}
          </p>
        </div>
      </section>

      <section className="bg-[#F3F4F1] py-16 sm:py-24" aria-labelledby="battery-heading">
        <div className="container-px">
          <motion.h2 id="battery-heading" className="dealer-section-title" {...riseProps()}>
            {t('home.battTitle')}
          </motion.h2>
          <div className="mt-8 grid gap-4 lg:grid-cols-5">
            <PhotoCard
              src={photoSrc(photos, overnight)}
              hue={overnight?.hue}
              className="min-h-[28rem] lg:col-span-3 lg:min-h-[36rem]"
            >
              <p className="font-display text-4xl font-normal tracking-tight sm:text-5xl">
                {t('home.battCharge', { time: overnight.chargingTime || '4–5 hrs' })}
              </p>
              <p className="mt-2 text-lg">{t('home.battOvernight')}</p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">{t('home.battOvernightD')}</p>
              <Link to="/guides/battery-upgrade-guide-berhampore" className="mt-4 text-sm font-semibold underline underline-offset-4">
                {t('home.battMore')}
              </Link>
            </PhotoCard>

            <div className="grid gap-4 lg:col-span-2">
              <PhotoCard
                src={photoSrc(photos, homeScooter)}
                hue={homeScooter?.hue}
                to={`/scooters/${homeScooter.id}`}
                className="min-h-[16rem]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">{t('home.battAtHome')}</p>
                <p className="mt-2 font-display text-3xl font-normal tracking-tight">{t('home.battHome')}</p>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/80">{t('home.battHomeD')}</p>
              </PhotoCard>
              <PhotoCard
                src={photoSrc(photos, priced)}
                hue={priced.hue}
                to={`/scooters/${priced.id}`}
                className="min-h-[16rem]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">{t('home.battOnTheGo')}</p>
                <p className="mt-2 font-display text-3xl font-normal tracking-tight">{t('home.battAnywhere')}</p>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/80">{t('home.battAnywhereD')}</p>
              </PhotoCard>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
