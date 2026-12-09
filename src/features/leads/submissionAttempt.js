/** In-memory key for one form's retry. No customer details are stored on disk. */
export function createSubmissionAttempt(createId = () => globalThis.crypto.randomUUID()) {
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
