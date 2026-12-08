import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdminNotifyHandler } from '../api/admin-notify.js';

const env = {
  ADMIN_NOTIFY_SECRET: 'notify-test-secret',
  VAPID_PUBLIC_KEY: 'test-public',
  VAPID_PRIVATE_KEY: 'test-private',
  SUPABASE_URL: 'https://mock.supabase.example',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-test',
};

function withEnv(run) {
  const previous = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  Object.assign(process.env, env);
  return Promise.resolve()
    .then(run)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value == null) delete process.env[key];
        else process.env[key] = value;
      }
    });
}

function mockRes() {
  const out = { statusCode: 200, body: null };
  const res = {
    status(code) { out.statusCode = code; return this; },
    json(body) { out.body = body; return this; },
    end() { return this; },
  };
  return { out, res };
}

const insert = {
  method: 'POST',
  headers: { authorization: 'Bearer notify-test-secret' },
  body: { type: 'INSERT', table: 'callbacks', record: { id: 'lead-1', name: 'Mina', phone: '9635505436' } },
};

test('a failed subscription lookup does not consume the dedupe slot', async () => {
  await withEnv(async () => {
    let lookups = 0;
    const handler = createAdminNotifyHandler({
      push: { setVapidDetails() {}, async sendNotification() {} },
      fetchImpl: async () => {
        lookups += 1;
        throw new Error('upstream down');
      },
    });
    const first = mockRes();
    await handler(insert, first.res);
    const second = mockRes();
    await handler(insert, second.res);
    assert.equal(first.out.statusCode, 500);
    assert.equal(second.out.statusCode, 500);
    assert.equal(lookups, 2);
    assert.notEqual(second.out.body?.reason, 'duplicate');
  });
});

test('a transient push failure can be retried, and a later success is deduped', async () => {
  await withEnv(async () => {
    let sends = 0;
    const handler = createAdminNotifyHandler({
      push: {
        setVapidDetails() {},
        async sendNotification() {
          sends += 1;
          if (sends === 1) {
            const error = new Error('push gateway timeout');
            error.statusCode = 500;
            throw error;
          }
        },
      },
      fetchImpl: async () => ({
        ok: true,
        json: async () => [{ id: 'sub-1', endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' }],
      }),
    });
    const failed = mockRes();
    await handler(insert, failed.res);
    assert.equal(failed.out.statusCode, 503);
    assert.equal(failed.out.body.error, 'Push delivery failed');

    const delivered = mockRes();
    await handler(insert, delivered.res);
    assert.equal(delivered.out.statusCode, 200);
    assert.equal(delivered.out.body.sent, 1);

    const again = mockRes();
    await handler(insert, again.res);
    assert.equal(again.out.body.reason, 'duplicate');
    assert.equal(sends, 2);
  });
});

test('duplicates stay inside the 15-minute window and do not spend the burst cap', async () => {
  await withEnv(async () => {
    let at = 0;
    let sends = 0;
    const handler = createAdminNotifyHandler({
      now: () => at,
      push: {
        setVapidDetails() {},
        async sendNotification() { sends += 1; },
      },
      fetchImpl: async () => ({
        ok: true,
        json: async () => [{ id: 'sub-1', endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' }],
      }),
    });
    const first = mockRes();
    await handler(insert, first.res);
    assert.equal(first.out.body.sent, 1);

    for (let i = 0; i < 25; i += 1) {
      const again = mockRes();
      await handler(insert, again.res);
      assert.equal(again.out.body.reason, 'duplicate');
    }

    for (let i = 0; i < 19; i += 1) {
      const extra = mockRes();
      await handler({
        ...insert,
        body: { ...insert.body, record: { ...insert.body.record, id: `other-${i}` } },
      }, extra.res);
      assert.equal(extra.out.body.sent, 1);
    }
    const capped = mockRes();
    await handler({
      ...insert,
      body: { ...insert.body, record: { ...insert.body.record, id: 'over-cap' } },
    }, capped.res);
    assert.equal(capped.out.body.reason, 'rate_limited');
    assert.equal(sends, 20);

    at = 15 * 60 * 1000 - 1;
    const stillHeld = mockRes();
    await handler(insert, stillHeld.res);
    assert.equal(stillHeld.out.body.reason, 'duplicate');

    at = 15 * 60 * 1000;
    const afterWindow = mockRes();
    await handler(insert, afterWindow.res);
    assert.equal(afterWindow.out.statusCode, 200);
    assert.equal(afterWindow.out.body.sent, 1);
    assert.equal(sends, 21);
  });
});

test('failed lookups and failed pushes do not spend the burst cap', async () => {
  await withEnv(async () => {
    let lookups = 0;
    let sends = 0;
    const handler = createAdminNotifyHandler({
      push: {
        setVapidDetails() {},
        async sendNotification() {
          sends += 1;
          if (sends <= 20) throw new Error('gateway down');
        },
      },
      fetchImpl: async () => {
        lookups += 1;
        if (lookups <= 20) throw new Error('upstream down');
        return {
          ok: true,
          json: async () => [{ id: 'sub-1', endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' }],
        };
      },
    });
    for (let i = 0; i < 20; i += 1) {
      const failedLookup = mockRes();
      await handler({
        ...insert,
        body: { ...insert.body, record: { ...insert.body.record, id: `lookup-${i}` } },
      }, failedLookup.res);
      assert.equal(failedLookup.out.statusCode, 500);
    }
    for (let i = 0; i < 20; i += 1) {
      const failedPush = mockRes();
      await handler({
        ...insert,
        body: { ...insert.body, record: { ...insert.body.record, id: `push-${i}` } },
      }, failedPush.res);
      assert.equal(failedPush.out.statusCode, 503);
    }
    const delivered = mockRes();
    await handler({
      ...insert,
      body: { ...insert.body, record: { ...insert.body.record, id: 'after-retries' } },
    }, delivered.res);
    assert.equal(delivered.out.statusCode, 200);
    assert.equal(delivered.out.body.sent, 1);
    assert.equal(sends, 21);
  });
});

test('a burst-capped lead is not stuck in the dedupe map', async () => {
  await withEnv(async () => {
    let at = 0;
    let sends = 0;
    const handler = createAdminNotifyHandler({
      now: () => at,
      push: {
        setVapidDetails() {},
        async sendNotification() { sends += 1; },
      },
      fetchImpl: async () => ({
        ok: true,
        json: async () => [{ id: 'sub-1', endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' }],
      }),
    });
    for (let i = 0; i < 20; i += 1) {
      await handler({
        ...insert,
        body: { ...insert.body, record: { ...insert.body.record, id: `burst-${i}` } },
      }, mockRes().res);
    }
    const blocked = mockRes();
    await handler({
      ...insert,
      body: { ...insert.body, record: { ...insert.body.record, id: 'burst-held' } },
    }, blocked.res);
    assert.equal(blocked.out.body.reason, 'rate_limited');

    at = 5 * 60 * 1000;
    const retried = mockRes();
    await handler({
      ...insert,
      body: { ...insert.body, record: { ...insert.body.record, id: 'burst-held' } },
    }, retried.res);
    assert.equal(retried.out.body.sent, 1);
    assert.equal(sends, 21);
  });
});

test('a failed prune waits for the other devices before deciding the claim', async () => {
  await withEnv(async () => {
    let releaseSlow;
    const slow = new Promise((resolve) => { releaseSlow = resolve; });
    let sends = 0;
    const handler = createAdminNotifyHandler({
      push: {
        setVapidDetails() {},
        async sendNotification(sub) {
          sends += 1;
          if (String(sub.endpoint).endsWith('/slow')) {
            await slow;
            return;
          }
          const error = new Error('gone');
          error.statusCode = 410;
          throw error;
        },
      },
      fetchImpl: async (url, options) => {
        if (options?.method === 'DELETE') throw new Error('prune failed');
        return {
          ok: true,
          json: async () => [
            { id: 'slow', endpoint: 'https://push.example/slow', p256dh: 'p', auth: 'a' },
            { id: 'gone', endpoint: 'https://push.example/gone', p256dh: 'p', auth: 'a' },
          ],
        };
      },
    });
    const first = mockRes();
    const pending = handler(insert, first.res);
    await new Promise((resolve) => setImmediate(resolve));
    releaseSlow();
    await pending;
    assert.equal(first.out.statusCode, 200);
    assert.equal(first.out.body.sent, 1);
    assert.equal(first.out.body.pruned, 1);
    const second = mockRes();
    await handler(insert, second.res);
    assert.equal(second.out.body.reason, 'duplicate');
    assert.equal(sends, 2);
  });
});

test('an expired subscription is pruned and does not retry', async () => {
  await withEnv(async () => {
    const deleted = [];
    const handler = createAdminNotifyHandler({
      push: {
        setVapidDetails() {},
        async sendNotification() {
          const error = new Error('gone');
          error.statusCode = 410;
          throw error;
        },
      },
      fetchImpl: async (url, options) => {
        if (options?.method === 'DELETE') {
          deleted.push(url);
          return { ok: true };
        }
        return {
          ok: true,
          json: async () => [{ id: 'sub id/1', endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' }],
        };
      },
    });
    const first = mockRes();
    await handler(insert, first.res);
    assert.equal(first.out.statusCode, 200);
    assert.equal(first.out.body.pruned, 1);
    assert.match(deleted[0], /id=eq\.sub%20id%2F1$/);
    const second = mockRes();
    await handler(insert, second.res);
    assert.equal(second.out.body.reason, 'duplicate');
  });
});
