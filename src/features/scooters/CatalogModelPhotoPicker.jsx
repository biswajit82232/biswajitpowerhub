import { useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import { MAX_CATALOG_MODEL_PHOTOS, MODEL_PHOTO_TYPES, catalogModelPhotoUrls, modelPhotoFileError } from '@/lib/catalogModelPhotos';
import { uploadCatalogModelPhoto } from './catalogModelPhotoService';

const controlClass = 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-white p-2 text-heading hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700 disabled:opacity-40';

export function CatalogModelPhotoPicker({ model, slugReady, onChange, onUploadingChange }) {
  const input = useRef(null);
  const busy = useRef(false);
  const hintId = useId();
  const [uploading, setUploading] = useState(false);
  const [failures, setFailures] = useState([]);
  const [status, setStatus] = useState('');
  const photos = catalogModelPhotoUrls(model);
  const legacy = model.imageUrls === undefined && photos.length > 0;
  const movable = !legacy && photos.length > 1;
  const remaining = MAX_CATALOG_MODEL_PHOTOS - (legacy ? 0 : photos.length);

  async function add(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (busy.current || !slugReady || !files.length || remaining <= 0) return;
    busy.current = true;
    onUploadingChange(true);
    setUploading(true);
    setFailures([]);
    const added = [];
    const errors = [];
    try {
      const candidates = [];
      for (const file of files) {
        const issue = modelPhotoFileError(file);
        if (issue) errors.push(`${file.name}: ${issue}`);
        else candidates.push(file);
      }
      for (const [index, file] of candidates.slice(0, remaining).entries()) {
        setStatus(`Uploading photo ${index + 1} of ${Math.min(candidates.length, remaining)}…`);
        try {
          added.push(await uploadCatalogModelPhoto(file, model.id));
        } catch (error) {
          errors.push(`${file.name}: ${error?.message || 'Upload failed. Try again.'}`);
        }
      }
      if (candidates.length > remaining) errors.push(`Only ${MAX_CATALOG_MODEL_PHOTOS} photos fit per model. Remove a photo to add more.`);
      if (added.length) onChange([...(legacy ? [] : photos), ...added]);
      setFailures(errors);
      setStatus(added.length ? `${added.length} ${added.length === 1 ? 'photo' : 'photos'} ready to save in the draft.` : 'No new photos were added.');
    } finally {
      busy.current = false;
      setUploading(false);
      onUploadingChange(false);
    }
  }

  function move(from, to) {
    if (busy.current || !movable || to < 0 || to >= photos.length) return;
    const next = [...photos];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-4" aria-labelledby={hintId + '-title'}>
      <h3 id={hintId + '-title'} className="text-sm font-bold text-heading">Scooter photos</h3>
      <p id={hintId} className="mt-1 text-xs leading-relaxed text-muted">
        Up to {MAX_CATALOG_MODEL_PHOTOS} JPEG, PNG or WebP photos, up to 8 MB each. Uploads keep the original shape and are saved as compact WebP.
        The first photo becomes the cover. The website changes only after you review and publish the catalog.
      </p>
      {!slugReady && <p className="mt-2 text-sm text-body">Enter a unique model slug before uploading.</p>}
      {legacy && <p className="mt-2 text-sm text-body">This model has an existing cover. Uploading a new photo replaces it on the website when published.</p>}
      {photos.length > 0 && (
        <ol className="mt-3 grid gap-2 sm:grid-cols-2">
          {photos.map((url, index) => (
            <li key={url} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-alt p-2">
              <img src={url} alt={`Model photo ${index + 1}`} className="h-14 w-16 rounded-lg bg-white object-contain" />
              <span className="text-xs font-semibold text-heading">{index === 0 ? 'Cover' : `Photo ${index + 1}`}</span>
              <div className="flex flex-wrap gap-1">
                {movable && index > 0 && <button type="button" className={controlClass} disabled={uploading} onClick={() => move(index, 0)} aria-label={`Set photo ${index + 1} as cover`}><Star size={16} aria-hidden="true" /></button>}
                {movable && <button type="button" className={controlClass} disabled={uploading || index === 0} onClick={() => move(index, index - 1)} aria-label={`Move photo ${index + 1} earlier`}><ArrowUp size={16} aria-hidden="true" /></button>}
                {movable && <button type="button" className={controlClass} disabled={uploading || index === photos.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move photo ${index + 1} later`}><ArrowDown size={16} aria-hidden="true" /></button>}
                <button type="button" className={controlClass} disabled={uploading} onClick={() => { if (!busy.current) onChange(photos.filter((_, position) => position !== index)); }} aria-label={`Remove photo ${index + 1} from draft`}><Trash2 size={16} aria-hidden="true" /></button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input ref={input} type="file" multiple accept={MODEL_PHOTO_TYPES.join(',')} hidden disabled={uploading || !slugReady || !remaining} onChange={add} />
        <Button type="button" variant="secondary" icon={ImagePlus} disabled={uploading || !slugReady || !remaining} onClick={() => input.current?.click()} aria-describedby={hintId}>
          {uploading ? 'Uploading…' : 'Choose photos'}
        </Button>
        <span className="text-xs text-muted">{legacy ? 0 : photos.length}/{MAX_CATALOG_MODEL_PHOTOS} uploads</span>
      </div>
      <p className="mt-2 text-xs text-muted">Uploading stores a shareable file. Removing a draft photo does not delete its stored file.</p>
      <p className="mt-2 text-xs font-medium text-body" role="status">{status}</p>
      {failures.length > 0 && <ul role="alert" className="mt-2 list-disc space-y-1 break-words rounded-lg bg-red-50 py-2 pl-6 pr-3 text-sm text-red-800">{failures.map((failure, index) => <li key={`${index}-${failure}`}>{failure}</li>)}</ul>}
    </section>
  );
}
