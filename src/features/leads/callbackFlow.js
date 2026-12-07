/** Persist first, then record a non-identifying event and update the lead. */
export async function runCallbackSubmission({ persist, track, updateLead }) {
  const saved = await persist();
  if (saved === false) throw new Error('Callback save was not confirmed.');
  track?.();
  await updateLead?.();
  return { ok: true };
}

/** Public callback rows are newest first, matching Admin → Callbacks. */
export function orderCallbacksForAdmin(rows = []) {
  return [...(rows || [])].sort((a, b) => (
    new Date(b?.created_at || 0).getTime() - new Date(a?.created_at || 0).getTime()
  ));
}
