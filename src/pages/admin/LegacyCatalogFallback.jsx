import { AlertTriangle } from 'lucide-react';
import { LegacyLiveModelPhotos } from '@/components/admin/SitePhotosEditor';
import LegacyInventory from '@/pages/admin/LegacyInventory';
import LegacyBatteries from '@/pages/admin/LegacyBatteries';

export default function LegacyCatalogFallback({ tab }) {
  const batteries = tab === 'batteries';
  return (
    <>
      <div role="status" className="mb-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p><strong>Legacy catalog is active.</strong> This temporary fallback edits the current inventory/settings workflow. It does not create or populate the new empty private draft. Apply <code>supabase/migrations/add_private_catalog_workspace.sql</code> through the authorized Supabase Admin before using the new two-tab workspace.</p>
      </div>
      {!batteries && <LegacyLiveModelPhotos />}
      {batteries ? <LegacyBatteries /> : <LegacyInventory />}
    </>
  );
}
