import { useEffect, useState } from 'react';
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

export default function Batteries() {
  const { site, saveSiteSettings } = useSite();
  const { data: scooters, error: scooterError, refetch: refetchScooters } = useAsync(() => getScooters(), []);
  const [packs, setPacks] = useState(() => normalizeUniversalPacks(site.batteryPacks));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setPacks(normalizeUniversalPacks(site.batteryPacks));
  }, [site.batteryPacks]);

  const handleSave = async () => {
    setMessage('');
    setError('');
    const check = validateCatalogPacks(packs);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setSaving(true);
    try {
      await saveSiteSettings({
        ...site,
        batteryPacks: normalizeUniversalPacks(packs),
        scooterBatteryConfig: normalizeScooterBatteryConfig(site.scooterBatteryConfig),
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
            <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save packs'}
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
          scooters={scooters || []}
          onChange={setPacks}
        />
      </div>
    </>
  );
}
