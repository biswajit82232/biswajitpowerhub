import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BatteryCharging, CalendarDays, CheckCircle2 } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SEO } from '@/components/common/SEO';
import Button from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Input';
import { useLocale } from '@/context/LocaleContext';
import { HoneypotField } from '@/features/leads/HoneypotField';
import { submitBatteryServiceBooking } from '@/features/leads/leadService';
import { focusFirstError } from '@/features/leads/validation';
import { BATTERY_SERVICE_PATH, availableBatteryServiceTimes, batteryServiceErrors, showroomDate } from '@/features/leads/batteryServiceBooking';
import { breadcrumbList } from '@/lib/schemaHelpers';

const EMPTY = { name: '', phone: '', model: '', date: '', time: '', address: '', invoice: '', serial: '', details: '', loaner: false, website: '' };
const steps = ['step1', 'step2', 'step3'];
const title = 'Book a Battery Warranty Check in Berhampore | Biswajit Power Hub';
const description = 'Request a warranty check for a battery bought at Biswajit Power Hub, Chunakhali. Ask about a compatible temporary battery while we inspect yours.';

export default function BatteryService() {
  const { t, locale } = useLocale();
  const label = (key) => t(`batteryService.${key}`);
  const [input, setInput] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('ready');
  const submitLock = useRef(false);
  const attempt = useRef(null);
  const update = (field, value) => {
    setInput((current) => {
      const next = { ...current, [field]: value };
      if (field === 'date' && !availableBatteryServiceTimes(value).includes(next.time)) next.time = '';
      return next;
    });
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const times = availableBatteryServiceTimes(input.date);

  async function onSubmit(event) {
    event.preventDefault();
    if (submitLock.current || status === 'done' || input.website.trim()) return;
    const nextErrors = batteryServiceErrors(input);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      focusFirstError(event.currentTarget, nextErrors);
      return;
    }
    submitLock.current = true;
    setStatus('loading');
    try {
      const fingerprint = JSON.stringify(input);
      if (attempt.current?.fingerprint !== fingerprint) {
        attempt.current = { fingerprint, id: globalThis.crypto.randomUUID() };
      }
      await submitBatteryServiceBooking(input, attempt.current.id);
      setStatus('done');
    } catch {
      setStatus('error');
    } finally {
      submitLock.current = false;
    }
  }

  return (
    <>
      <SEO title={title} description={description} path={BATTERY_SERVICE_PATH} titleTemplate={false}
        jsonLd={[breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Service', path: '/service' }, { name: 'Battery warranty check', path: BATTERY_SERVICE_PATH }])]} />
      <section className="border-b border-line bg-gradient-to-br from-sky-50 via-white to-teal-50">
        <div className="container-px py-6 sm:py-10">
          <Breadcrumbs items={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.service'), to: '/service' }, { name: label('label') }]} />
          <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-sky-800"><BatteryCharging size={19} aria-hidden="true" />{label('label')}</div>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">{label('title')}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-body">{label('intro')}</p>
        </div>
      </section>
      <div className="container-px grid items-start gap-5 py-6 sm:py-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-10">
        <section aria-labelledby="battery-booking-title" className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-6">
          <h2 id="battery-booking-title" className="font-display text-xl font-semibold text-ink">{label('formTitle')}</h2>
          {status === 'done' ? (
            <div role="status" className="mt-4 flex items-start gap-3 rounded-xl bg-teal-50 p-4 text-teal-950">
              <CheckCircle2 className="mt-0.5 shrink-0" aria-hidden="true" />
              <div><p className="font-bold">{label('received')}</p><p className="mt-1 text-sm">{label('receivedNote')}</p></div>
            </div>
          ) : (
            <form noValidate onSubmit={onSubmit} className="mt-4 space-y-4">
              <HoneypotField value={input.website} onChange={(value) => update('website', value)} />
              <fieldset disabled={status === 'loading'} className="min-w-0 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t('form.name')} htmlFor="battery-name" required error={errors.name && t(errors.name)}>
                    <Input id="battery-name" name="name" required autoComplete="name" maxLength={100} value={input.name} onChange={(event) => update('name', event.target.value)} error={errors.name} />
                  </Field>
                  <Field label={t('form.phone')} htmlFor="battery-phone" required error={errors.phone && t(errors.phone)}>
                    <Input id="battery-phone" name="phone" required type="tel" inputMode="tel" autoComplete="tel" maxLength={16} value={input.phone} onChange={(event) => update('phone', event.target.value)} error={errors.phone} />
                  </Field>
                  <Field label={t('form.preferredDate')} htmlFor="battery-date" required error={errors.date && t(errors.date)}>
                    <Input id="battery-date" name="date" required type="date" min={showroomDate()} value={input.date} onChange={(event) => update('date', event.target.value)} error={errors.date} />
                  </Field>
                  <Field label={t('form.preferredTime')} htmlFor="battery-time" required error={errors.time && t(errors.time)}>
                    <Select id="battery-time" name="time" required value={input.time} error={errors.time} onChange={(event) => update('time', event.target.value)}>
                      <option value="">{label(times.length ? 'selectTime' : 'chooseLaterDate')}</option>
                      {times.map((time) => <option key={time} value={time}>{time} IST</option>)}
                    </Select>
                  </Field>
                  <Field label={label('model')} htmlFor="battery-model" required error={errors.model && t(errors.model)}>
                    <Input id="battery-model" name="model" required maxLength={80} value={input.model} onChange={(event) => update('model', event.target.value)} error={errors.model} />
                  </Field>
                  <Field label={label('address')} htmlFor="battery-address" required error={errors.address && t(errors.address)}>
                    <Input id="battery-address" name="address" autoComplete="street-address" required maxLength={160} value={input.address} onChange={(event) => update('address', event.target.value)} error={errors.address} />
                  </Field>
                  <Field label={label('invoice')} htmlFor="battery-invoice" error={errors.invoice && t(errors.invoice)}>
                    <Input id="battery-invoice" name="invoice" maxLength={60} value={input.invoice} onChange={(event) => update('invoice', event.target.value)} error={errors.invoice} />
                  </Field>
                  <Field label={label('serial')} htmlFor="battery-serial" error={errors.serial && t(errors.serial)}>
                    <Input id="battery-serial" name="serial" maxLength={60} value={input.serial} onChange={(event) => update('serial', event.target.value)} error={errors.serial} />
                  </Field>
                </div>
                <Field label={label('details')} htmlFor="battery-details" hint={label('detailsHint')} error={errors.details && t(errors.details)}>
                  <Textarea id="battery-details" aria-describedby={errors.details ? 'battery-details-error' : 'battery-details-hint'} name="details" maxLength={500} rows={3} value={input.details} onChange={(event) => update('details', event.target.value)} error={errors.details} />
                </Field>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm leading-relaxed text-teal-950">
                  <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-teal-700" checked={input.loaner} onChange={(event) => update('loaner', event.target.checked)} />
                  <span><strong className="block">{label('requestLoaner')}</strong>{label('loanerNote')}</span>
                </label>
                <Button type="submit" size="lg" variant="dealerPrimary" fullWidth loading={status === 'loading'} icon={CalendarDays}>{label('submit')}</Button>
              </fieldset>
              {status === 'error' && <p role="alert" className="text-sm font-semibold text-red-700">{label('error')}</p>}
              <p className="text-xs leading-relaxed text-muted">
                {label('privacy')} <Link to="/privacy" className="font-semibold text-sky-800 underline underline-offset-2">{label('privacyLink')}</Link>
              </p>
            </form>
          )}
        </section>
        <aside className="min-w-0 rounded-2xl border border-sky-100 bg-sky-50/60 p-4 text-ink sm:p-6">
          <h2 className="font-display text-xl font-semibold">{label('why')}</h2>
          <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-body">
            {steps.map((step) => <li key={step}>{label(step)}</li>)}
          </ol>
          <section className="mt-4 border-t border-sky-200 pt-4" aria-label={locale === 'bn' ? 'ব্যাটারি নিরাপত্তা' : 'Battery safety'}>
            <p className="text-sm leading-relaxed text-body">{t('safety.battery')}</p>
            <p className="mt-2 text-sm leading-relaxed text-body">{locale === 'bn' ? 'পুরনো ব্যাটারি গৃহস্থালির আবর্জনায় ফেলবেন না। অনুমোদিত সংগ্রহের ব্যবস্থা সম্পর্কে জিজ্ঞাসা করুন।' : 'Do not put old batteries in household rubbish. Ask us about an authorised collection option.'}</p>
          </section>
          <Link to="/service#book" className="mt-4 inline-flex min-h-11 items-center font-semibold text-sky-800 underline underline-offset-4">{label('general')}</Link>
        </aside>
      </div>
    </>
  );
}
