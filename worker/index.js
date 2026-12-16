/**
 * Cloudflare Worker in front of the static assets, for /videos/* only
 * (wrangler.jsonc → assets.run_worker_first). Every other path is served by
 * the assets directly, without running this code.
 *
 * Why: the static-assets server answers a `Range` request with the whole file
 * (200) and no `Accept-Ranges`. Safari, and every browser on iPhone/iPad,
 * refuses to play a <video> that way, so the banner video stayed a poster
 * there. This answers byte ranges with 206 Partial Content.
 */

/** Parse one `bytes=` range against a file size: {start, end}, 'invalid' (416) or null (ignore, send all). */
export function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!m || (m[1] === '' && m[2] === '')) return null; // multi-range or garbage: full body is allowed
  let start;
  let end;
  if (m[1] === '') {
    // Suffix range: the last N bytes.
    const n = Number(m[2]);
    if (n === 0) return 'invalid';
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return 'invalid';
  return { start, end };
}

export async function handle(request, env) {
  const response = await env.ASSETS.fetch(request);
  const range = request.headers.get('Range');
  if (response.status !== 200 || !range || request.method !== 'GET') {
    if (response.status !== 200) return response;
    const out = new Response(response.body, response);
    out.headers.set('Accept-Ranges', 'bytes');
    return out;
  }

  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.delete('Content-Encoding');

  const r = parseRange(range, size);
  if (r === null) {
    headers.set('Content-Length', String(size));
    return new Response(body, { status: 200, headers });
  }
  if (r === 'invalid') {
    headers.set('Content-Range', `bytes */${size}`);
    headers.delete('Content-Length');
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${r.start}-${r.end}/${size}`);
  headers.set('Content-Length', String(r.end - r.start + 1));
  return new Response(body.slice(r.start, r.end + 1), { status: 206, headers });
}

export default { fetch: handle };
