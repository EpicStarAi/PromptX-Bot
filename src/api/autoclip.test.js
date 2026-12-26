import test from 'node:test';
import assert from 'node:assert/strict';
import { autoClipWebUrl, getAutoClipStatus } from './autoclip.js';

const config = {
  AUTOCLIP_WEB_URL: 'http://100.94.152.114:18800',
  AUTOCLIP_INTERNAL_URL: 'http://127.0.0.1:18800'
};
test('disabled by default and rejects non-HTTP or credential URLs', async () => {
  assert.equal(autoClipWebUrl({ AUTOCLIP_WEB_URL: 'javascript:alert(1)' }), null);
  assert.equal(autoClipWebUrl({ AUTOCLIP_WEB_URL: 'http://user:pass@localhost' }), null);
  assert.deepEqual(await getAutoClipStatus({}), { configured: false, available: false, webUrl: null });
});
test('probes only the configured service health path', async () => {
  const result = await getAutoClipStatus(config, async (url, options) => {
    assert.equal(url.href, 'http://127.0.0.1:18800/api/v1/health/');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal);
    return { ok: true };
  });
  assert.deepEqual(result, { configured: true, available: true, webUrl: 'http://100.94.152.114:18800/' });
});
test('reports failed or unreachable health checks without leaking errors', async () => {
  for (const fn of [async () => ({ ok: false }), async () => { throw Error('hidden'); }]) {
    const result = await getAutoClipStatus(config, fn);
    assert.equal(result.configured, true);
    assert.equal(result.available, false);
    assert.ok(!('error' in result));
  }
});
