import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { AdminSEO } from '@/components/admin/AdminSEO';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AsyncError } from '@/components/admin/AsyncError';
import { Field, Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { getFinanceSettings, saveFinanceSettings } from '@/features/finance/financeService';
import { useFinance } from '@/context/FinanceSettingsContext';
import { isSupabaseConfigured } from '@/lib/supabase';

const parseRequiredNumber = (value) => String(value ?? '').trim() === '' ? NaN : Number(value);

export default function Finance() {
  const { toast } = useToast();
  const { refresh: refreshFinanceSettings } = useFinance();
  const { data, loading, error, refetch } = useAsync(() => getFinanceSettings(), []);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm({ ...data, tenureText: data.tenureOptions.join(', ') });
  }, [data]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onSave = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      toast('Connect Supabase to save finance settings.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveFinanceSettings({
        ...form,
        interestRate: parseRequiredNumber(form.interestRate),
        downPaymentPct: parseRequiredNumber(form.downPaymentPct),
        defaultTenure: parseRequiredNumber(form.defaultTenure),
        minDownPaymentPct: parseRequiredNumber(form.minDownPaymentPct),
        maxDownPaymentPct: parseRequiredNumber(form.maxDownPaymentPct),
        tenureOptions: form.tenureText.split(',').map((t) => parseRequiredNumber(t.trim())),
        petrolPricePerLitre: parseRequiredNumber(form.petrolPricePerLitre),
        petrolMileageKmPerLitre: parseRequiredNumber(form.petrolMileageKmPerLitre),
        electricityRatePerUnit: parseRequiredNumber(form.electricityRatePerUnit),
        fileCharges: parseRequiredNumber(form.fileCharges),
      });
      await refreshFinanceSettings();
      refetch();
      toast('Finance settings saved.', 'success');
    } catch (err) {
      toast(err.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <>
        <AdminHeader title="Finance Settings" />
        {error ? <AsyncError error={error} onRetry={refetch} /> : <Skeleton className="h-96 max-w-2xl" />}
      </>
    );
  }

  return (
    <>
      <AdminSEO title="Finance Settings" />
      <AdminHeader title="Finance Settings" subtitle="EMI calculator defaults and EV simulator petrol comparison." />

      {!isSupabaseConfigured && (
        <div className="mb-5 max-w-2xl rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Demo mode — changes won&apos;t persist. Connect Supabase to save.
        </div>
      )}

      <form onSubmit={onSave} className="max-w-2xl rounded-xl bg-surface p-4 ring-1 ring-line shadow-soft sm:rounded-2xl sm:p-6 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <Field label="Default interest rate (% p.a.)">
            <Input type="number" step="0.5" value={form.interestRate} onChange={(e) => set('interestRate', e.target.value)} />
          </Field>
          <Field label="Default down payment (%)">
            <Input type="number" value={form.downPaymentPct} onChange={(e) => set('downPaymentPct', e.target.value)} />
          </Field>
          <Field label="Min down payment (%)">
            <Input type="number" value={form.minDownPaymentPct} onChange={(e) => set('minDownPaymentPct', e.target.value)} />
          </Field>
          <Field label="Max down payment (%)">
            <Input type="number" value={form.maxDownPaymentPct} onChange={(e) => set('maxDownPaymentPct', e.target.value)} />
          </Field>
          <Field label="Default tenure (months)">
            <Input type="number" value={form.defaultTenure} onChange={(e) => set('defaultTenure', e.target.value)} />
          </Field>
          <Field label="Tenure options" hint="Comma-separated, in months">
            <Input value={form.tenureText} onChange={(e) => set('tenureText', e.target.value)} />
          </Field>
          <Field label="File / processing charges (₹)" hint="Included in total payable (CD finance)" className="sm:col-span-2 sm:max-w-xs">
            <Input type="number" step="100" min="0" value={form.fileCharges} onChange={(e) => set('fileCharges', e.target.value)} />
          </Field>
        </div>

        <div className="mt-5 rounded-xl bg-surface-alt p-4 sm:mt-6 sm:p-5">
          <h3 className="text-sm font-bold text-heading">EV Simulator — petrol comparison</h3>
          <p className="mt-1 text-xs text-muted">Used to calculate savings vs petrol on the homepage simulator.</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Field label="Petrol price (₹ per litre)" hint="Current local petrol rate">
              <Input type="number" step="0.5" value={form.petrolPricePerLitre} onChange={(e) => set('petrolPricePerLitre', e.target.value)} />
            </Field>
            <Field label="Petrol mileage (km per litre)" hint="Typical petrol scooter efficiency">
              <Input type="number" step="1" value={form.petrolMileageKmPerLitre} onChange={(e) => set('petrolMileageKmPerLitre', e.target.value)} />
            </Field>
            <Field label="Electricity rate (₹ per unit)" hint="Used by the EV savings simulator" className="sm:col-span-2 sm:max-w-xs">
              <Input type="number" step="0.5" value={form.electricityRatePerUnit ?? 7} onChange={(e) => set('electricityRatePerUnit', e.target.value)} />
            </Field>
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" icon={Save} loading={saving} className="mt-5 w-full sm:mt-6 sm:w-auto">
          Save Settings
        </Button>
      </form>
    </>
  );
}
