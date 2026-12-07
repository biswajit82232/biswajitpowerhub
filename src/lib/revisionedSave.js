export const REVISION_CONFLICT_MESSAGE = 'Settings changed in another session. Reload the latest settings and retry your save.';
export const REVISION_REQUIRED_MESSAGE = 'Settings are not loaded from the cloud yet. Refresh the latest settings before saving.';

/** Delegates the atomic comparison to the storage update filter. */
export async function saveAtRevision({ expectedRevision, conditionalWrite }) {
  if (typeof expectedRevision !== 'string' || !expectedRevision.trim()) {
    throw new Error(REVISION_REQUIRED_MESSAGE);
  }
  const saved = await conditionalWrite(expectedRevision);
  if (!saved) throw new Error(REVISION_CONFLICT_MESSAGE);
  return saved;
}
