import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Save, Trash2, Copy, Check, Plus } from 'lucide-react';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { uploadSitePhotoFile } from '@/features/site/sitePhotosService';
import { getLegacyScooters } from '@/features/scooters/scooterService';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { SiteImage } from '@/components/common/SiteImage';
import { ImageUploadGuidance } from '@/components/admin/ImageUploadGuidance';
import { syncSitePhotoDraft } from '@/lib/sitePhotos';

function SlotEditor({ title, hint, slot, onChange, folder, maxW, maxH, guidance }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Please select an image file.', 'error');
      return;
    }
    const maxMb = folder === 'hero' ? 20 : 10;
    if (file.size > maxMb * 1024 * 1024) {
      toast(`Max ${maxMb} MB per image.`, 'error');
      return;
    }
    setUploading(true);
    try {
      const url = await uploadSitePhotoFile(file, folder);
      onChange({ ...slot, url });
      toast('Image uploaded — click Save Photos to apply.', 'success');
    } catch (err) {
      toast(err?.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="rounded-xl bg-surface p-4 ring-1 ring-line sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-heading">{title}</h4>
          <p className="mt-0.5 text-xs text-muted">{hint}</p>
        </div>
        {slot?.url ? (
          <button
            type="button"
            onClick={() => onChange({ ...slot, url: null })}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </button>
        ) : null}
      </div>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
        <SiteImage
          src={slot?.url}
          alt={slot?.alt}
          width={maxW}
          height={maxH}
          className="w-full max-w-xs rounded-lg"
          placeholderLabel="Upload Photo"
        />
        <div className="flex-1 space-y-3">
          <label className="block text-xs font-semibold text-heading">
            Alt text
            <input
              type="text"
              value={slot?.alt || ''}
              onChange={(e) => onChange({ ...slot, alt: e.target.value })}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base text-heading outline-none focus:ring-2 focus:ring-brand-400/30 sm:text-sm"
            />
          </label>
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={uploading ? Loader2 : ImagePlus}
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'Uploading…' : slot?.url ? 'Replace photo' : 'Upload photo'}
          </Button>
        </div>
      </div>
      {guidance ? <ImageUploadGuidance {...guidance} /> : null}
    </div>
  );
}

// While the legacy catalog is live, keep its existing Home overrides editable
// in Inventory only. They are never imported into the new draft.
export function LegacyLiveModelPhotos({ checkStillLive }) {
  const { photos, savePhotos } = useSitePhotos();
  const [expanded, setExpanded] = useState(false);
  const { data: models } = useAsync(() => expanded ? getLegacyScooters() : [], [expanded]);
  const [changes, setChanges] = useState({});
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const names = new Map((models || []).map((model) => [model.id, model.name]));
  const ids = [...new Set([...names.keys(), ...Object.keys(photos.models || {})])];

  async function saveLegacy() {
    setSaving(true);
    try {
      if (checkStillLive && !await checkStillLive()) {
        toast('A new catalog is live. Reload Inventory to manage its photos.', 'error');
        return;
      }
      const submitted = changes;
      await savePhotos((current) => ({ ...current, models: { ...current.models, ...submitted } }));
      setChanges((current) => Object.fromEntries(
        Object.entries(current).filter(([id, slot]) => slot !== submitted[id]),
      ));
      toast('Legacy live photos saved. Your new draft was not changed.', 'success');
    } catch {
      toast('Could not save legacy live photos. Reload Inventory and try again.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="mb-4 rounded-xl border border-line bg-white p-3" onToggle={(event) => setExpanded(event.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-semibold text-heading">Legacy live photos</summary>
      {expanded && (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-body">These overrides affect the current legacy homepage model cards immediately when saved. They do not change the private draft or the new catalog.</p>
          {ids.map((id) => (
            <SlotEditor key={id} title={`Legacy model — ${names.get(id) || id}`}
              hint="Existing live homepage override" slot={changes[id] || photos.models?.[id] || { url: null, alt: names.get(id) || '' }}
              folder={`model/${id}`} maxW={600} maxH={400}
              onChange={(next) => setChanges((current) => ({ ...current, [id]: next }))} />
          ))}
          {ids.length === 0 && <p className="text-sm text-muted">No legacy model photos are available to edit.</p>}
          <Button type="button" variant="secondary" icon={Save} loading={saving}
            disabled={saving || !Object.keys(changes).length} onClick={saveLegacy}>Save legacy live photos</Button>
        </div>
      )}
    </details>
  );
}

export function SitePhotosEditor() {
  const { photos, savePhotos } = useSitePhotos();
  const [draft, setDraft] = useState(() => structuredClone(photos));
  const previousPhotos = useRef(photos);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const previous = previousPhotos.current;
    previousPhotos.current = photos;
    setDraft((current) => syncSitePhotoDraft(previous, photos, current));
  }, [photos]);

  const onSave = async () => {
    setSaving(true);
    try {
      await savePhotos((current) => ({ ...draft, models: current.models, customerHandovers: current.customerHandovers }));
      toast('Site photos saved.', 'success');
    } catch (err) {
      toast(err?.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-heading">Site Photos</h3>
          <p className="mt-1 text-sm text-muted">
            Homepage, entrance, exchange, showroom gallery, and About photos.
            {!isSupabaseConfigured ? ' Demo mode stores local previews until Supabase is connected.' : ''}
          </p>
        </div>
        <Button type="button" variant="primary" size="sm" icon={Save} loading={saving} onClick={onSave}>
          Save Photos
        </Button>
      </div>

      <SlotEditor
        title="Homepage hero"
        hint="Recommended 1200×600"
        slot={draft.hero}
        folder="hero"
        maxW={1200}
        maxH={600}
        guidance={{ dimensions: '1200 × 600 px', ratio: '2:1', formats: 'JPEG / PNG / WebP', size: 'under 20 MB; smaller is faster', destination: 'Home hero (with existing Finance hero fallback)', saveAction: 'Click Save Photos' }}
        onChange={(hero) => setDraft((d) => ({ ...d, hero }))}
      />

      <SlotEditor
        title="Showroom entrance / How to find us"
        hint="Use a real photo taken from Chunakhali Bus Stand, facing the entrance and sign."
        slot={draft.entrance}
        folder="entrance"
        maxW={1200}
        maxH={800}
        guidance={{ dimensions: '1200 × 800 px recommended', ratio: 'Any original ratio', formats: 'JPEG / PNG / WebP', size: 'under 10 MB; smaller is faster', destination: 'How to find us on Contact and Test Ride', saveAction: 'Click Save Photos', crop: 'The entire photo is shown without cropping' }}
        onChange={(entrance) => setDraft((d) => ({ ...d, entrance }))}
      />

      <SlotEditor
        title="Petrol bike & scooty exchange"
        hint="Use a real landscape photo showing the old petrol ride and new electric scooty."
        slot={draft.exchange}
        folder="exchange"
        maxW={1200}
        maxH={800}
        guidance={{ dimensions: '1200 × 800 px recommended', ratio: 'Any original ratio', formats: 'JPEG / PNG / WebP', size: 'under 10 MB; smaller is faster', destination: 'Petrol bike & scooty exchange page', saveAction: 'Click Save Photos', crop: 'The entire photo is shown without cropping' }}
        onChange={(exchange) => setDraft((d) => ({ ...d, exchange }))}
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-heading">Showroom gallery photos</h4>
            <p className="mt-0.5 text-xs text-muted">Add real showroom photos. Published photos appear at /gallery.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Plus}
            onClick={() => setDraft((d) => ({
              ...d,
              gallery: [...(d.gallery || []), { url: null, alt: `Biswajit Power Hub showroom photo ${(d.gallery || []).length + 1}, Berhampore` }],
            }))}
          >
            Add gallery photo
          </Button>
        </div>
        {!draft.gallery?.length ? (
          <p className="rounded-xl bg-[#f8f9f5] px-4 py-3 text-sm text-muted ring-1 ring-line">No gallery photos added yet.</p>
        ) : null}
        {(draft.gallery || []).map((g, i) => (
          <div key={`gallery-${i}`} className="space-y-1">
            <SlotEditor
              title={`Showroom gallery ${i + 1}`}
              hint="Recommended 1200×800 (3:2 source; public frame crops to 4:3)"
              slot={g}
              folder={`gallery/${i + 1}`}
              maxW={800}
              maxH={600}
              guidance={{ dimensions: '1200 × 800 px', ratio: '3:2 source', formats: 'JPEG / PNG / WebP', size: 'under 10 MB; under 500 KB is practical', destination: '/gallery showroom photos; fallback on About and Contact', saveAction: 'Click Save Photos', crop: 'The entire photo is shown without cropping' }}
              onChange={(next) =>
                setDraft((d) => {
                  const gallery = [...d.gallery];
                  gallery[i] = next;
                  return { ...d, gallery };
                })
              }
            />
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, gallery: d.gallery.filter((_, index) => index !== i) }))}
              className="ml-2 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
              Remove gallery slot
            </button>
          </div>
        ))}
      </div>

      <p className="text-sm text-muted">Model photos are managed in <Link className="font-semibold underline" to="/admin/inventory">Inventory → Models</Link>.</p>

      <SlotEditor
        title="About page team photo"
        hint="Recommended 1200×800. The full photo stays visible."
        slot={draft.about}
        folder="about"
        maxW={800}
        maxH={600}
        guidance={{ dimensions: '1200 × 800 px', ratio: '3:2 source', formats: 'JPEG / PNG / WebP', size: 'under 10 MB; under 500 KB is practical', destination: '/about hero; fallback on Contact when no gallery or hero photo is set', saveAction: 'Click Save Photos', crop: 'The entire photo is shown without cropping' }}
        onChange={(about) => setDraft((d) => ({ ...d, about }))}
      />
    </section>
  );
}

const GBP_TEMPLATES = [
  '🛵 [Model] back in stock — test ride today at Chunakhali, Berhampore!',
  '🔋 Battery upgrade offer this week at Biswajit Power Hub, Murshidabad!',
  '⭐ Thank you [Customer] for choosing BPH — see you on the road!',
];

export function GbpPostGenerator() {
  const [text, setText] = useState(GBP_TEMPLATES[0]);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text.slice(0, 1500));
      setCopied(true);
      toast('Copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Could not copy.', 'error');
    }
  };

  return (
    <section className="mt-10 max-w-3xl rounded-xl bg-surface p-4 ring-1 ring-line sm:p-6">
      <h3 className="font-display text-lg font-bold text-heading">GBP Post Generator</h3>
      <p className="mt-1 text-sm text-muted">
        Draft a Google Business Profile post (max 1500 characters), then paste into GBP.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {GBP_TEMPLATES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setText(t)}
            className="rounded-lg bg-[#f5f5f5] px-3 py-2 text-left text-xs font-medium text-heading ring-1 ring-line hover:bg-white"
          >
            {t}
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 1500))}
        rows={5}
        className="mt-4 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-base text-heading outline-none focus:ring-2 focus:ring-brand-400/30 sm:text-sm"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className={`text-xs font-semibold ${1500 - text.length < 100 ? 'text-red-600' : 'text-muted'}`}>
          {text.length} / 1500
        </span>
        <Button type="button" variant="primary" size="sm" icon={copied ? Check : Copy} onClick={copy}>
          {copied ? 'Copied' : 'Copy to clipboard'}
        </Button>
      </div>
    </section>
  );
}
