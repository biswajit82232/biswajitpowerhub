import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck, CheckCircle2 } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useSubmissionAttempt } from './useSubmissionAttempt';
import { submitTestRide } from './leadService';
import { isValidPhone, isValidName, isHoneypotFilled, normalizeIndianMobile, clearFieldError, focusFirstError } from './validation';
import { HoneypotField } from './HoneypotField';
import { useLocale } from '@/context/LocaleContext';
import { useFinance } from '@/context/FinanceSettingsContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { emiFrom } from '@/lib/finance';
import { formatINR } from '@/lib/utils';
import { getVerifiedStartingPrice, hasVerifiedPackPrices } from '@/lib/verifiedPricing';

import { initialShowroomSlot, isShowroomBookingDate, showroomBookingDate, showroomBookingTimes } from './showroomBookingTime';

/**
 * @param {{ scooter?: object, scooters?: object[], onSuccess?: () => void }} props
 * Pass `scooter` on product pages, or `scooters` list on SEO/landing pages.
 */
export function TestRideForm({ scooter, scooters = [], onSuccess }) {
  const { toast } = useToast();
  const { t } = useLocale();
  const { settings } = useFinance();
  const { quote } = useSaleOffers();
  const today = showroomBookingDate();
  const [modelId, setModelId] = useState(scooter?.id || '');
  const [form, setForm] = useState(() => ({ name: '', phone: '', ...initialShowroomSlot(), website: '' }));
  const [errors, setErrors] = useState({});
  const attempt = useSubmissionAttempt();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const availableTimes = showroomBookingTimes(form.date);
  const selectedTime = availableTimes.includes(form.time) ? form.time : '';

  const selected = useMemo(() => {
    if (scooter) return scooter;
    return (scooters || []).find((s) => s.id === modelId) || null;
  }, [scooter, scooters, modelId]);
  const selectedQuote = useMemo(() => {
    if (!selected?.id) return null;
    const price = selected.selectedVariant
      ? hasVerifiedPackPrices(selected) ? Number(selected.price) : null
      : getVerifiedStartingPrice(selected);
    if (!price || !Number.isFinite(price)) return null;
    const pricing = quote(price, selected.id);
    return { ...pricing, emi: emiFrom({ price: pricing.sale, settings }) };
  }, [selected, quote, settings]);

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (attempt.pending) return;
    if (isHoneypotFilled(form.website)) {
      setDone(true);
      return;
    }
    const e = {};
    if (!isValidName(form.name)) e.name = t('form.errName');
    if (!isValidPhone(form.phone)) e.phone = t('form.errPhone');
    const now = new Date();
    if (!isShowroomBookingDate(form.date, now)) e.date = t('form.errFutureDate');
    else if (!showroomBookingTimes(form.date, now).includes(form.time)) e.time = t('form.errFutureTime');
    if (!scooter && scooters.length && !modelId) e.model = t('form.errModel');
    setErrors(e);
    if (Object.keys(e).length) {
      focusFirstError(ev.currentTarget, e);
      return;
    }
    setLoading(true);
    try {
      await attempt.run(submitTestRide, {
        name: form.name.trim(),
        phone: normalizeIndianMobile(form.phone),
        date: form.date,
        time: form.time,
        scooter: selected?.selectedVariant
          ? `${selected.name} — ${selected.selectedVariant.name}`
          : selected?.name || 'Any model',
        scooterId: selected?.id,
      });
      setDone(true);
      toast(t('toast.rideOk'), 'success');
      onSuccess?.();
    } catch {
      toast(t('toast.rideFail'), 'error');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-3 py-6 text-center"
      >
        <CheckCircle2 className="h-12 w-12 text-brand-500" />
        <h3 className="text-lg font-bold text-heading">{t('done.rideTitle')}</h3>
        <p className="max-w-xs text-sm text-body">
          {t('done.rideBody', { model: selected?.selectedVariant ? `${selected.name} — ${selected.selectedVariant.name}` : selected?.name || 'scooter', date: form.date, time: form.time })}
        </p>
        {selectedQuote && <p className="text-sm font-semibold text-heading">Quoted {formatINR(selectedQuote.sale)} · EMI from {formatINR(selectedQuote.emi)}/mo*</p>}
      </motion.div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative space-y-4">
      <HoneypotField value={form.website} onChange={(website) => setForm({ ...form, website })} />
      <Field label={t('form.name')} htmlFor="tr-name" required error={errors.name}>
        <Input
          id="tr-name"
          name="name"
          autoComplete="name"
          placeholder={t('form.fullName')}
          value={form.name}
          error={errors.name}
          onChange={(e) => {
            setForm({ ...form, name: e.target.value });
            clearFieldError(setErrors, 'name');
          }}
        />
      </Field>
      <Field label={t('form.phone')} htmlFor="tr-phone" required error={errors.phone}>
        <Input
          id="tr-phone"
          name="phone"
          autoComplete="tel"
          type="tel"
          inputMode="tel"
          maxLength={16}
          placeholder={t('form.phoneHint')}
          value={form.phone}
          error={errors.phone}
          onChange={(e) => {
            setForm({ ...form, phone: e.target.value });
            clearFieldError(setErrors, 'phone');
          }}
        />
      </Field>
      {!scooter && scooters.length > 0 ? (
        <Field label={t('form.model')} htmlFor="tr-model" required error={errors.model}>
          <Select
            id="tr-model"
            name="model"
            value={modelId}
            error={errors.model}
            onChange={(e) => {
              setModelId(e.target.value);
              clearFieldError(setErrors, 'model');
            }}
          >
            <option value="">{t('form.selectModel')}</option>
            {scooters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <div className="grid grid-cols-2 gap-4">
        <Field label={t('form.date')} htmlFor="tr-date" required error={errors.date}>
          <Input
            id="tr-date"
            name="date"
            type="date"
            min={today}
            value={form.date}
            error={errors.date}
            onChange={(e) => {
              const date = e.target.value;
              const times = showroomBookingTimes(date);
              setForm({ ...form, date, time: times.includes(form.time) ? form.time : times[0] || '' });
              clearFieldError(setErrors, 'date');
              clearFieldError(setErrors, 'time');
            }}
          />
        </Field>
        <Field label={t('form.time')} htmlFor="tr-time" required error={errors.time}>
          <Select
            id="tr-time"
            name="time"
            value={selectedTime}
            onChange={(e) => {
              setForm({ ...form, time: e.target.value });
              clearFieldError(setErrors, 'time');
            }}
          >
            {!selectedTime && <option value="">{t('form.pickTime')}</option>}
            {availableTimes.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </Select>
        </Field>
      </div>
      {selected?.selectedVariant && selectedQuote && (
        <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
          {selected.selectedVariant.name} · {selectedQuote.onSale && <span className="mr-1 line-through opacity-70">{formatINR(selectedQuote.list)}</span>}
          {formatINR(selectedQuote.sale)} · EMI from {formatINR(selectedQuote.emi)}/mo*
        </p>
      )}
      <p className="text-sm leading-relaxed text-muted">{t('safety.ride')}</p>
      <p className="text-xs leading-relaxed text-muted">{t('safety.requestPrivacy')}{' '}<Link to="/privacy" className="underline">{t('footer.privacy')}</Link>.</p>
      <Button type="submit" variant="primary" fullWidth size="lg" loading={loading} icon={CalendarCheck}>
        {t('form.bookRide')}
      </Button>
    </form>
  );
}
