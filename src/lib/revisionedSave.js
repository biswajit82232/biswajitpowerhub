export const REVISION_CONFLICT_MESSAGE = 'Settings changed in another session. Reload the latest settings and retry your save.';

/** Delegates the atomic comparison to the storage update filter. */
export async function saveAtRevision({ expectedRevision, readRevision, conditionalWrite }) {
  const expected = expectedRevision ?? await readRevision();
  const saved = await conditionalWrite(expected);
  if (!saved) throw new Error(REVISION_CONFLICT_MESSAGE);
  return saved;
}
