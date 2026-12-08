import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { formatINR } from '@/lib/utils';
import { AdminSEO } from '@/components/admin/AdminSEO';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AsyncError } from '@/components/admin/AsyncError';
import Button from '@/components/ui/Button';
import { useSite } from '@/context/SiteSettingsContext';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { UniversalBatteryCatalogEditor } from '@/features/scooters/UniversalBatteryCatalogEditor';
import {
  normalizeScooterBatteryConfig,
  normalizeUniversalPacks,
  validateCatalogPacks,
} from '@/lib/universalBatteryPacks';
import { buildBatteryPriceImpact, normalizeComponentPricing, validateComponentPackPrices } from '@/lib/componentPricing';

export default function LegacyBatteries() {
  const { site, loading: siteLoading, settingsVerified, saveSiteSettings, refresh: refreshSite } = useSite();
  const { data: scooters, error: scooterError, refetch: refetchScooters } = useAsync(() => getScooters(), []);
  const [packs, setPacks] = useState(() => normalizeUniversalPacks(site.batteryPacks));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [componentPricing, setComponentPricing] = useState(() => normalizeComponentPricing(site.componentPricing));
  const [confirmImpact, setConfirmImpact] = useState(false);

  useEffect(() => {
    setPacks(normalizeUniversalPacks(site.batteryPacks));
  }, [site.batteryPacks]);

  useEffect(() => {
    setComponentPricing(normalizeComponentPricing(site.componentPricing));
  }, [site.componentPricing]);

  const impacts = buildBatteryPriceImpact({
    scooters: scooters || [],
    packs,
    scooterConfig: site.scooterBatteryConfig || {},
    pricing: site.componentPricing,
    nextPackPrices: componentPricing.packPrices,
  });
  const hasUnsavedChanges = JSON.stringify(packs) !== JSON.stringify(normalizeUniversalPacks(site.batteryPacks))
    || JSON.stringify(componentPricing) !== JSON.stringify(normalizeComponentPricing(site.componentPricing));

  const handleSave = async (confirmed = false) => {
    if (saving) return;
    if (siteLoading || !settingsVerified) {
      setError('Battery settings are not loaded from the latest site state. Refresh and retry before saving.');
      refreshSite();
      return;
    }
    if (impacts.length && !confirmed) {
      setConfirmImpact(true);
      return;
    }
    setConfirmImpact(false);
    setMessage('');
    setError('');
    const check = validateCatalogPacks(packs);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    const priceCheck = validateComponentPackPrices(componentPricing);
    if (!priceCheck.ok) {
      setError(priceCheck.message);
      return;
    }
    setSaving(true);
    try {
      await saveSiteSettings({
        ...site,
        batteryPacks: normalizeUniversalPacks(packs),
        scooterBatteryConfig: normalizeScooterBatteryConfig(site.scooterBatteryConfig),
        componentPricing: normalizeComponentPricing(componentPricing),
      });
      setMessage('Battery packs saved. They auto-apply to models (unless a model uses a custom list).');
    } catch (err) {
      setError(err?.message || 'Could not save battery packs.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminSEO title="Battery packs" />
      <AdminHeader
        title="Universal battery packs"
        subtitle="Create packs once. They auto-add to every scooter — pick models if a pack is limited."
        action={(
          <div className="flex flex-wrap gap-2">
            <Button to="/admin/inventory" variant="secondary" size="sm">
              Open inventory
            </Button>
            <Button type="button" size="sm" onClick={() => handleSave(false)} disabled={saving || !hasUnsavedChanges || siteLoading || !settingsVerified}>
              {saving ? 'Saving…' : hasUnsavedChanges ? 'Save changes' : 'Saved'}
            </Button>
          </div>
        )}
      />

      <AsyncError error={scooterError} onRetry={refetchScooters} />

      {message ? <p className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p> : null}
      {error ? <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <div className="max-w-5xl">
        <UniversalBatteryCatalogEditor
          packs={packs}
          componentPricing={componentPricing}
          onComponentPricingChange={setComponentPricing}
          scooters={scooters || []}
          onChange={setPacks}
        />
      </div>

      <Modal open={confirmImpact} onClose={() => setConfirmImpact(false)} title="Review model price changes" size="lg">
        <div className="space-y-4">
          <p className="text-sm text-body">Saving these shared battery-only prices changes the bundled total for these component-priced models.</p>
          <div className="max-h-[45vh] overflow-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-surface-alt text-xs uppercase text-muted"><tr><th className="p-3">Model</th><th className="p-3">Current From</th><th className="p-3">After save</th></tr></thead>
              <tbody>{impacts.map((item) => <tr key={item.id} className="border-t border-line"><th className="p-3 font-semibold text-heading">{item.name}</th><td className="p-3">{item.before == null ? 'Unavailable' : formatINR(item.before)}</td><td className="p-3 font-bold text-brand-700">{item.after == null ? 'Unavailable' : formatINR(item.after)}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setConfirmImpact(false)}>Go back</Button>
            <Button type="button" onClick={() => handleSave(true)} disabled={saving}>{saving ? 'Saving…' : 'Publish shared prices'}</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
