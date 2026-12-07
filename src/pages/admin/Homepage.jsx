import { useState } from 'react';
import { AdminSEO } from '@/components/admin/AdminSEO';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { SitePhotosEditor, GbpPostGenerator } from '@/components/admin/SitePhotosEditor';
import { CustomerHandoversEditor } from '@/components/admin/CustomerHandoversEditor';
import { isSupabaseConfigured } from '@/lib/supabase';

export default function Homepage() {
  const [tab, setTab] = useState('photos');
  return (
    <>
      <AdminSEO title="Site Photos" />
      <AdminHeader
        title="Site Photos & GBP"
        subtitle="Upload hero, gallery, model, and about images. Draft Google Business Profile posts."
      />

      {!isSupabaseConfigured && (
        <div className="mb-4 max-w-3xl rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-700 sm:mb-5 sm:px-4 sm:py-3 sm:text-sm">
          Demo mode — connect Supabase to upload images to cloud storage. Local previews still work.
        </div>
      )}

      <div className="mb-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-surface-alt p-1 ring-1 ring-line" role="tablist" aria-label="Homepage media">
        {[
          ['photos', 'Site Photos'],
          ['handovers', 'Customer Handovers'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`homepage-tab-${id}`}
            id={`homepage-tab-button-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === 'Home' ? 'photos'
                : event.key === 'End' ? 'handovers'
                  : event.key === 'ArrowLeft' ? 'photos' : 'handovers';
              setTab(next);
              document.getElementById(`homepage-tab-button-${next}`)?.focus();
            }}
            className={`min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${tab === id ? 'bg-white text-heading shadow-sm' : 'text-muted hover:text-heading'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="homepage-tab-photos" aria-labelledby="homepage-tab-button-photos" hidden={tab !== 'photos'}>
        <SitePhotosEditor />
        <GbpPostGenerator />
      </div>
      <div role="tabpanel" id="homepage-tab-handovers" aria-labelledby="homepage-tab-button-handovers" hidden={tab !== 'handovers'}>
        <CustomerHandoversEditor />
      </div>
    </>
  );
}
