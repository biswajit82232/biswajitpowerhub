import { useMemo, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, Loader2, Plus, Send, Trash2, X } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { uploadCustomerHandoverPhoto } from '@/features/site/sitePhotosService';
import { compressHandoverImage, readFileAsDataUrl } from '@/lib/compressHandoverImage';
import { applyPhotoResultToMatchingDraft, getPublishedCustomerHandovers, prepareCustomerHandoverForPublish, readCustomerHandoverDrafts, replacePublishedCustomerHandover, writeCustomerHandoverDrafts } from '@/lib/customerHandovers';
import { isSupabaseConfigured } from '@/lib/supabase';
import Button from '@/components/ui/Button';

const newId = () => globalThis.crypto?.randomUUID?.() || `handover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const fileSize = (bytes) => bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function newForm() {
  return { id: newId(), modelId: '', caption: '', imageUrl: '', imageData: '', width: 0, height: 0, createdAt: new Date().toISOString() };
}

export function CustomerHandoversEditor() {
  const { t } = useLocale();
  const { photos, savePhotos } = useSitePhotos();
  const { toast } = useToast();
  const { data: scooters } = useAsync(() => getScooters(), []);
  const [drafts, setDrafts] = useState(() => readCustomerHandoverDrafts());
  const [form, setForm] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('published');
  const published = getPublishedCustomerHandovers(photos?.customerHandovers);
  const rows = useMemo(() => filter === 'drafts' ? drafts : published, [filter, drafts, published]);
  const modelName = (id) => scooters?.find((scooter) => scooter.id === id)?.name || id;

  const startNew = () => {
    setFilter('drafts');
    setForm(newForm());
  };

  const editDraft = (item) => {
    setFilter('drafts');
    setForm({ ...item });
  };

  const choosePhoto = async (file) => {
    if (!file) return;
    const originId = form?.id;
    if (!originId || processing || saving) return;
    setProcessing(true);
    try {
      const result = await compressHandoverImage(file);
      const imageData = await readFileAsDataUrl(result.file);
      setForm((current) => applyPhotoResultToMatchingDraft(current, originId, {
        imageData,
        width: result.width,
        height: result.height,
        originalBytes: result.originalBytes,
        compressedBytes: result.compressedBytes,
      }));
      toast(`Photo prepared · ${fileSize(result.originalBytes)} → ${fileSize(result.compressedBytes)}`, 'success');
    } catch (error) {
      toast(error?.message || 'This photo could not be prepared. Choose another image.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const validate = () => {
    if (!form?.modelId) {
      toast(t('handoverAdmin.chooseModel'), 'error');
      return false;
    }
    if (!form.imageData && !form.imageUrl) {
      toast(t('handoverAdmin.choosePhoto'), 'error');
      return false;
    }
    if (form.caption.trim().length > 120) {
      toast(t('handoverAdmin.captionLimit'), 'error');
      return false;
    }
    return true;
  };

  const saveDraft = () => {
    if (!validate()) return;
    const next = [...drafts.filter((item) => item.id !== form.id), {
      ...form,
      imageUrl: form.imageUrl || form.imageData,
      imageData: '',
      modelName: modelName(form.modelId),
      caption: form.caption.trim(),
      published: false,
    }];
    if (!writeCustomerHandoverDrafts(next)) {
      toast(t('handoverAdmin.draftStorageError'), 'error');
      return;
    }
    setDrafts(next);
    toast(t('handoverAdmin.draftSaved'), 'success');
    setForm(null);
  };

  const publish = async () => {
    if (!validate() || saving || processing) return;
    if (!isSupabaseConfigured) {
      toast(t('handoverAdmin.connectToPublish'), 'error');
      return;
    }
    setSaving(true);
    let record = { ...form, modelName: modelName(form.modelId), caption: form.caption.trim(), published: true };
    try {
      record = await prepareCustomerHandoverForPublish(record, uploadCustomerHandoverPhoto);
      if (record.imageUrl !== form.imageUrl) {
        setForm(record);
        const localRetry = [...drafts.filter((item) => item.id !== record.id), { ...record, published: false }];
        if (writeCustomerHandoverDrafts(localRetry)) setDrafts(localRetry);
      }
      const next = replacePublishedCustomerHandover(published, record);
      await savePhotos((current) => ({ ...current, customerHandovers: next }));
      const remainingDrafts = drafts.filter((item) => item.id !== record.id);
      writeCustomerHandoverDrafts(remainingDrafts);
      setDrafts(remainingDrafts);
      toast(t('handoverAdmin.published'), 'success');
      setForm(null);
      setFilter('published');
    } catch (error) {
      toast(error?.message || t('handoverAdmin.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const unpublish = async (item) => {
    const confirmed = window.confirm(t('handoverAdmin.unpublishConfirm'));
    if (!confirmed || saving) return;
    setSaving(true);
    try {
      const localDraft = { ...item, published: false, imageData: '' };
      const nextDrafts = [...drafts.filter((draft) => draft.id !== item.id), localDraft];
      if (!writeCustomerHandoverDrafts(nextDrafts)) throw new Error(t('handoverAdmin.draftStorageError'));
      setDrafts(nextDrafts);
      const nextHandovers = published.filter((entry) => entry.id !== item.id);
      await savePhotos((current) => ({ ...current, customerHandovers: nextHandovers }));
      toast(t('handoverAdmin.unpublished'), 'success');
      setFilter('drafts');
    } catch (error) {
      toast(error?.message || t('handoverAdmin.saveError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const removeDraft = (item) => {
    if (!window.confirm(t('handoverAdmin.removeDraftConfirm'))) return;
    const next = drafts.filter((draft) => draft.id !== item.id);
    if (!writeCustomerHandoverDrafts(next)) {
      toast(t('handoverAdmin.draftStorageError'), 'error');
      return;
    }
    setDrafts(next);
  };

  return (
    <section className="max-w-4xl space-y-5">
      <div className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-heading">{t('handoverAdmin.title')}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{t('handoverAdmin.consent')}</p>
            {!isSupabaseConfigured && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">{t('handoverAdmin.demoOnly')}</p>}
          </div>
          <Button type="button" variant="primary" size="sm" icon={Plus} onClick={startNew} disabled={saving || processing}>
            {t('handoverAdmin.add')}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          <span>{t('handoverAdmin.processingInfo')}</span>
          <span>{t('handoverAdmin.storageInfo')}</span>
          <span>{t('handoverAdmin.publicInfo')}</span>
        </div>
      </div>

      {form && (
        <form className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5" onSubmit={(event) => event.preventDefault()}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-heading">{t(form.imageUrl || form.imageData ? 'handoverAdmin.edit' : 'handoverAdmin.new')}</h3>
            <button type="button" className="rounded-lg p-2 text-muted hover:bg-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" onClick={() => setForm(null)} aria-label={t('handoverAdmin.close')}>
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
            <div className="space-y-4">
              <label className="block text-sm font-semibold text-heading">
                {t('handoverAdmin.model')}
                <select required value={form.modelId} onChange={(event) => setForm({ ...form, modelId: event.target.value })} className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-base text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                  <option value="">{t('handoverAdmin.selectModel')}</option>
                  {(scooters || []).map((scooter) => <option key={scooter.id} value={scooter.id}>{scooter.name}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold text-heading">
                {t('handoverAdmin.caption')}
                <input value={form.caption} maxLength={120} onChange={(event) => setForm({ ...form, caption: event.target.value })} placeholder={t('handoverAdmin.captionPlaceholder')} className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-base text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500" />
                <span className="mt-1 block text-right text-xs font-normal text-muted">{form.caption.length}/120</span>
              </label>
              <label className="flex min-h-24 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 px-4 text-center text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-within:ring-2 focus-within:ring-brand-500">
                {processing ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}
                <span>{processing ? t('handoverAdmin.processing') : t('handoverAdmin.chooseImage')}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" disabled={processing || saving} onChange={(event) => { choosePhoto(event.target.files?.[0]); event.target.value = ''; }} />
              </label>
              {form.compressedBytes ? <p className="text-xs text-muted">{t('handoverAdmin.sizeReport', { original: fileSize(form.originalBytes), compressed: fileSize(form.compressedBytes) })}</p> : null}
            </div>
            <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl bg-[#f4f3ed] p-2 ring-1 ring-line">
              {form.imageData || form.imageUrl ? (
                <img src={form.imageData || form.imageUrl} alt={form.modelId ? `${modelName(form.modelId)} ${t('handover.publicAlt')}` : t('handoverAdmin.previewAlt')} width={form.width || undefined} height={form.height || undefined} className="max-h-64 max-w-full object-contain" />
              ) : <div className="flex flex-col items-center gap-2 text-xs text-muted"><Camera className="h-7 w-7" aria-hidden />{t('handoverAdmin.previewAlt')}</div>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={saving || processing} onClick={saveDraft}>{t('handoverAdmin.saveDraft')}</Button>
            <Button type="button" variant="primary" size="sm" icon={saving ? Loader2 : Send} loading={saving} disabled={processing || saving || !isSupabaseConfigured} onClick={publish}>{t('handoverAdmin.publish')}</Button>
          </div>
          {!isSupabaseConfigured && <p className="mt-2 text-right text-xs text-muted">{t('handoverAdmin.connectToPublish')}</p>}
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {['published', 'drafts'].map((key) => (
          <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`min-h-10 rounded-full px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${filter === key ? 'bg-heading text-white' : 'bg-white text-heading ring-1 ring-line hover:bg-surface-alt'}`}>
            {t(key === 'published' ? 'handoverAdmin.publishedTab' : 'handoverAdmin.draftsTab')} ({key === 'published' ? published.length : drafts.length})
          </button>
        ))}
      </div>

      {rows.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
              <div className="flex h-52 items-center justify-center bg-[#f4f3ed] p-2">
                <img src={item.imageData || item.imageUrl} alt={`${modelName(item.modelId)} ${t('handover.publicAlt')}`} width={item.width} height={item.height} loading="lazy" className="max-h-full max-w-full object-contain" />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-heading">{modelName(item.modelId)}</h4>
                  {item.published ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />{t('handoverAdmin.publishedBadge')}</span> : <span className="text-xs font-semibold text-amber-700">{t('handoverAdmin.draftBadge')}</span>}
                </div>
                {item.caption && <p className="mt-1 text-sm leading-relaxed text-muted">{item.caption}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.published ? (
                    <Button type="button" variant="secondary" size="xs" disabled={saving} onClick={() => unpublish(item)}>{t('handoverAdmin.unpublish')}</Button>
                  ) : <>
                    <Button type="button" variant="softBrand" size="xs" disabled={processing || saving} onClick={() => editDraft(item)}>{t('handoverAdmin.edit')}</Button>
                    <Button type="button" variant="softNeutral" size="xs" icon={Trash2} disabled={processing || saving} onClick={() => removeDraft(item)}>{t('handoverAdmin.removeDraft')}</Button>
                  </>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="rounded-xl bg-white p-5 text-sm text-muted ring-1 ring-line">{t(filter === 'published' ? 'handoverAdmin.noPublished' : 'handoverAdmin.noDrafts')}</p>}
    </section>
  );
}
