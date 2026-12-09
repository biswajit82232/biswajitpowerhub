/** RFC v4 shape using Web Crypto, including browsers without randomUUID. */
export function createSubmissionId(cryptoApi = globalThis.crypto) {
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID();
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (v) => v.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

/** In-memory key for one form's retry. No customer details are stored on disk. */
export function createSubmissionAttempt(createId = createSubmissionId) {
  let attempt;
  let pending = false;
  return {
    get pending() { return pending; },
    async run(submit, payload) {
      if (pending) return false;
      const fingerprint = JSON.stringify(payload);
      if (fingerprint !== attempt?.fingerprint) attempt = { fingerprint, id: createId() };
      pending = true;
      try {
        await submit(payload, attempt.id);
        attempt = undefined;
        return true;
      } finally {
        pending = false;
      }
    },
  };
}

/** A retry must be a collision on this row ID, not another uniqueness error. */
export function isDuplicateSubmission(error, table, id) {
  return Boolean(id) && error?.code === '23505'
    && ['callbacks', 'test_rides', 'service_bookings', 'contact_messages'].includes(table)
    && String(error.message || '').includes(`"${table}_pkey"`);
}
