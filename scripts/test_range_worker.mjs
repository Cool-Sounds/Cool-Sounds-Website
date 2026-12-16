// Range Worker (worker/index.js): byte ranges for /videos/* so Safari/iOS play the banner video.
import assert from 'node:assert/strict';
import { handle, parseRange } from '../worker/index.js';

const size = 1000;
const file = new Uint8Array(size).map((_, i) => i % 256);
const env = {
  ASSETS: {
    fetch: async (req) => (new URL(req.url).pathname === '/videos/missing.mp4'
      ? new Response('nope', { status: 404 })
      : new Response(file, { status: 200, headers: { 'Content-Type': 'video/mp4', ETag: '"x"' } })),
  },
};
const get = (headers = {}, method = 'GET', path = '/videos/banner.mp4') =>
  handle(new Request('https://example.test' + path, { method, headers }), env);

assert.deepEqual(parseRange('bytes=0-1', size), { start: 0, end: 1 });
assert.deepEqual(parseRange('bytes=900-', size), { start: 900, end: 999 });
assert.deepEqual(parseRange('bytes=-100', size), { start: 900, end: 999 });
assert.deepEqual(parseRange('bytes=0-99999', size), { start: 0, end: 999 });
assert.equal(parseRange('bytes=1000-', size), 'invalid');
assert.equal(parseRange('bytes=5-2', size), 'invalid');
assert.equal(parseRange('bytes=0-1,5-6', size), null);

// Safari's first probe.
let r = await get({ Range: 'bytes=0-1' });
assert.equal(r.status, 206);
assert.equal(r.headers.get('Content-Range'), 'bytes 0-1/1000');
assert.equal(r.headers.get('Content-Length'), '2');
assert.equal(r.headers.get('Accept-Ranges'), 'bytes');
assert.equal(r.headers.get('Content-Type'), 'video/mp4');
assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [0, 1]);

r = await get({ Range: 'bytes=500-' });
assert.equal(r.status, 206);
assert.equal((await r.arrayBuffer()).byteLength, 500);

r = await get({ Range: 'bytes=2000-' });
assert.equal(r.status, 416);
assert.equal(r.headers.get('Content-Range'), 'bytes */1000');

r = await get();
assert.equal(r.status, 200);
assert.equal(r.headers.get('Accept-Ranges'), 'bytes');
assert.equal((await r.arrayBuffer()).byteLength, size);

r = await get({ Range: 'bytes=0-1' }, 'HEAD');
assert.equal(r.status, 200);

r = await get({ Range: 'bytes=0-1' }, 'GET', '/videos/missing.mp4');
assert.equal(r.status, 404);

console.log('PASS: video byte ranges (206, suffix, open-ended, 416, multi-range fallback, HEAD, 404 passthrough).');
