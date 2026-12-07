/** Compact destination and save-state help shared by Admin image upload fields. */
export function ImageUploadGuidance({ dimensions, ratio, formats, size, destination, saveAction, crop = '' }) {
  return (
    <div className="mt-2 space-y-0.5 rounded-lg bg-surface-alt/70 px-3 py-2 text-[11px] leading-relaxed text-muted">
      <p><strong className="font-semibold text-heading">Recommended:</strong> {dimensions} · {ratio} · {formats} · {size}</p>
      <p><strong className="font-semibold text-heading">Appears:</strong> {destination}{crop ? ` · ${crop}` : ''}</p>
      <p><strong className="font-semibold text-heading">Apply:</strong> {saveAction}</p>
    </div>
  );
}
