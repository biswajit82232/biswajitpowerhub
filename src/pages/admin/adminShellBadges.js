/** One request at a time. If a mutation lands during it, perform one fresh pass. */
export function createAdminBadgeLoader(load, commit) {
  let current;
  let queued;
  let closed = false;

  function refresh(afterCurrent = false) {
    if (closed) return Promise.resolve();
    if (current) {
      if (!afterCurrent) return current;
      queued ??= current.then(() => {
        queued = null;
        return refresh();
      });
      return queued;
    }

    current = Promise.resolve().then(() => { if (!closed) return load(); }).then(
      (badges) => { if (!closed) commit(badges); },
      () => { /* A transient failure leaves the previous counts visible. */ },
    ).finally(() => { current = null; });
    return current;
  }

  return { refresh, close: () => { closed = true; } };
}
