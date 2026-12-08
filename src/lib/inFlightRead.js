/** Share only overlapping reads, never cache a settled value or an error. */
export function createInFlightRead(fetchValue) {
  let pending = null;
  return {
    read() {
      if (pending) return pending;
      const request = Promise.resolve().then(fetchValue).finally(() => {
        if (pending === request) pending = null;
      });
      pending = request;
      return request;
    },
    invalidate() {
      pending = null;
    },
  };
}
