import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { Field, Input } from '@/components/ui/Input';
import { HoneypotField } from '@/features/leads/HoneypotField';
import { useSubmissionAttempt } from '@/features/leads/useSubmissionAttempt';
import { submitContact } from '@/features/leads/leadService';
import { clearFieldError, focusFirstError, isHoneypotFilled, isValidName, isValidPhone, normalizeIndianMobile } from '@/features/leads/validation';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/context/LocaleContext';
import { riseProps } from '@/lib/motion';

const INTERESTS = [
  { id: 'buy', label: 'home.talkBuy' },
  { id: 'ride', label: 'home.talkRide' },
  { id: 'price', label: 'home.talkPrice' },
];

const selectClass =
  'min-h-12 w-full rounded-xl bg-white px-4 text-[0.95rem] text-ink ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-[#81C032]';

export function HomeTalk({ scooters = [] }) {
  const { t } = useLocale();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    pin: '',
    model: '',
    interest: '',
    website: '',
  });
  const [errors, setErrors] = useState({});
  const attempt = useSubmissionAttempt();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    clearFieldError(setErrors, key);
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (attempt.pending) return;
    if (isHoneypotFilled(form.website)) {
      setDone(true);
      return;
    }
    const next = {};
    if (!isValidName(form.name)) next.name = t('form.errName');
    if (!isValidPhone(form.phone)) next.phone = t('form.errPhone');
    if (!form.interest) next.interest = t('home.talkErrInterest');
    if (form.pin && !/^\d{6}$/.test(form.pin.trim())) next.pin = t('home.talkErrPin');
    setErrors(next);
    if (Object.keys(next).length) {
      focusFirstError(event.currentTarget, next);
      return;
    }
    const modelName = scooters.find((scooter) => scooter.id === form.model)?.name || t('home.talkUnsure');
    const interest = INTERESTS.find((item) => item.id === form.interest);
    const message = [
      'Homepage enquiry',
      `Interest: ${interest ? t(interest.label) : form.interest}`,
      `Model: ${modelName}`,
      form.city.trim() ? `City: ${form.city.trim()}` : null,
      form.pin.trim() ? `PIN: ${form.pin.trim()}` : null,
    ].filter(Boolean).join('\n');
    setLoading(true);
    try {
      await attempt.run(submitContact, {
        name: form.name.trim(),
        phone: normalizeIndianMobile(form.phone),
        message,
        from: 'home_talk',
        scooter: modelName,
      });
      setDone(true);
      toast(t('toast.contactOk'), 'success');
    } catch {
      toast(t('toast.contactFail'), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-white py-16 sm:py-24" aria-labelledby="talk-heading">
      <div className="container-px grid items-start gap-10 lg:grid-cols-2">
        <div>
          <motion.h2 id="talk-heading" className="dealer-section-title" {...riseProps()}>
            {t('home.talkTitle')}
          </motion.h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-body">
            {t('home.talkLead')}{' '}
            <Link to="/test-ride-berhampore" className="font-semibold text-ink underline underline-offset-2">{t('home.talkRideLink')}</Link>
            {', '}
            <Link to="/finance" className="font-semibold text-ink underline underline-offset-2">{t('home.talkPriceLink')}</Link>
            {', '}
            {t('home.talkOr')}{' '}
            <Link to="/contact" className="font-semibold text-ink underline underline-offset-2">{t('home.talkShowroomLink')}</Link>
            {t('home.talkLeadEnd')}
          </p>
          <ul className="mt-6 space-y-2 text-sm text-body">
            <li>{t('home.talkB1')}</li>
            <li>{t('home.talkB2')}</li>
            <li>{t('home.talkB3')}</li>
          </ul>
        </div>

        <div className="rounded-[28px] bg-[#F6F7F4] p-5 sm:p-8">
          {done ? (
            <div className="flex min-h-64 flex-col items-start justify-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-[#3F6B12]" />
              <p className="font-display text-3xl font-normal text-ink">{t('home.talkDone')}</p>
              <p className="text-sm text-body">{t('home.talkDoneD', { name: form.name })}</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
              <HoneypotField value={form.website} onChange={(website) => set('website', website)} />
              <Field label={t('form.name')} htmlFor="talk-name" required error={errors.name} className="sm:col-span-2">
                <Input id="talk-name" name="name" autoComplete="name" value={form.name} error={errors.name} onChange={(event) => set('name', event.target.value)} />
              </Field>
              <Field label={t('form.phone')} htmlFor="talk-phone" required error={errors.phone} className="sm:col-span-2">
                <Input id="talk-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} error={errors.phone} onChange={(event) => set('phone', event.target.value)} />
              </Field>
              <Field label={t('home.talkCity')} htmlFor="talk-city">
                <Input id="talk-city" name="address-level2" autoComplete="address-level2" value={form.city} onChange={(event) => set('city', event.target.value)} />
              </Field>
              <Field label={t('home.talkPin')} htmlFor="talk-pin" error={errors.pin}>
                <Input id="talk-pin" name="pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={form.pin} error={errors.pin} onChange={(event) => set('pin', event.target.value)} />
              </Field>
              <Field label={t('home.talkModel')} htmlFor="talk-model">
                <select id="talk-model" className={selectClass} value={form.model} onChange={(event) => set('model', event.target.value)}>
                  <option value="">{t('home.talkUnsure')}</option>
                  {scooters.map((scooter) => (
                    <option key={scooter.id} value={scooter.id}>{scooter.name}</option>
                  ))}
                </select>
              </Field>
              <Field label={t('home.talkInterest')} htmlFor="talk-interest" required error={errors.interest}>
                <select id="talk-interest" name="interest" className={selectClass} value={form.interest} onChange={(event) => set('interest', event.target.value)} aria-invalid={errors.interest ? 'true' : undefined}>
                  <option value="">{t('home.talkSelect')}</option>
                  {INTERESTS.map((item) => (
                    <option key={item.id} value={item.id}>{t(item.label)}</option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#81C032] px-6 text-sm font-semibold text-[#142006] disabled:opacity-60"
                >
                  {loading ? t('home.talkSending') : t('home.talkSend')}
                </button>
                <p className="mt-3 text-xs text-muted">{t('home.talkPrivacy')}</p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
