// Adapter between Next.js route handlers (Web Request/Response) and the
// legacy B1 Node-style handlers in server/api/*.js, which expect
// (req, res) with req.method / req.url / req.headers, an async-iterable
// or 'data'-event request body, res.statusCode, res.setHeader(),
// res.write() and res.end() (including SSE streaming from /api/chat and
// the inngest/node serve handler, which uses req.on('data'|'end') and
// res.writeHead()).
//
// Public paths preserve the rewrites that used to live in b1/vercel.json:
// aliases such as /api/health map to a handler file plus a ?kind= param,
// and /api/v1/<action> maps to platform with kind=v1&action=<action>.
// The direct handler paths (/api/auth, /api/misc?kind=health, ...) keep
// working too, exactly as they did as Vercel functions.

import { Readable } from 'node:stream';

// Alias path (after /api/) -> [handler name, query params to inject].
const ALIASES = {
  // -> misc.js
  route: ['misc', { kind: 'route' }],
  usage: ['misc', { kind: 'usage' }],
  documents: ['misc', { kind: 'documents' }],
  health: ['misc', { kind: 'health' }],
  waitlist: ['misc', { kind: 'waitlist' }],
  events: ['misc', { kind: 'events' }],
  contact: ['misc', { kind: 'contact' }],
  // -> platform.js
  metal: ['platform', { kind: 'metal' }],
  workflows: ['platform', { kind: 'workflows' }],
  pay: ['platform', { kind: 'pay' }],
  paylink: ['platform', { kind: 'paylink' }],
  keys: ['platform', { kind: 'keys' }],
  myprofile: ['platform', { kind: 'myprofile' }],
  profiles: ['platform', { kind: 'profile' }],
  webhook: ['platform', { kind: 'webhook' }],
  cron: ['platform', { kind: 'cron' }],
  // -> extra.js
  studio: ['extra', { kind: 'studio' }],
  chat: ['extra', { kind: 'chat' }],
  favorites: ['extra', { kind: 'favorites' }],
  admin: ['extra', { kind: 'admin' }],
  approvals: ['extra', { kind: 'approvals' }],
  plans: ['extra', { kind: 'plans' }],
  token: ['extra', { kind: 'token' }],
};

// Handler files reachable directly at /api/<name> (the old Vercel
// function paths), with no injected params.
const DIRECT = ['auth', 'agents', 'tasks', 'inngest', 'misc', 'platform', 'extra'];

/**
 * Resolve /api/<segments...> to a handler name plus injected query params.
 * Returns null for unknown paths.
 */
export function resolveRoute(segments) {
  const parts = (Array.isArray(segments) ? segments : String(segments || '').split('/'))
    .map((s) => decodeURIComponent(String(s)))
    .filter(Boolean);
  if (!parts.length) return null;
  if (parts[0] === 'v1') {
    // vercel.json: /api/v1/(.*) -> /api/platform?kind=v1&action=$1
    return { handler: 'platform', params: { kind: 'v1', action: parts.slice(1).join('/') } };
  }
  if (parts.length === 1 && DIRECT.includes(parts[0])) {
    return { handler: parts[0], params: {} };
  }
  if (parts.length === 1 && ALIASES[parts[0]]) {
    const [handler, params] = ALIASES[parts[0]];
    return { handler, params: { ...params } };
  }
  return null;
}

const MAX_BODY_BYTES = 8_000_000; // legacy readBody() rejects over 4M chars

function jsonError(status, error) {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/**
 * Build a Next route handler from a map of legacy Node-style handlers.
 * The returned function takes (request, segments?) and resolves to a
 * Web Response, streaming the body as the legacy handler writes it.
 */
export function createApiHandler(handlers) {
  return async function handleApiRequest(request, segments) {
    const url = new URL(request.url);
    const segs = segments ?? url.pathname.replace(/^\/api\/?/, '').split('/');
    const route = resolveRoute(segs);
    const handler = route && handlers[route.handler];
    if (!handler) return jsonError(404, 'Not found');

    // Rewritten URL the legacy handler sees: original query preserved,
    // injected kind/action params override any caller-supplied ones
    // (same as a Vercel rewrite destination).
    const target = new URL(url);
    for (const [key, value] of Object.entries(route.params)) target.searchParams.set(key, value);

    let body = Buffer.alloc(0);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      body = Buffer.from(await request.arrayBuffer());
      if (body.length > MAX_BODY_BYTES) return jsonError(413, 'Body too large');
    }

    const headers = {};
    request.headers.forEach((value, key) => { headers[key.toLowerCase()] = value; });
    if (!headers.host) headers.host = url.host;

    // Readable gives both consumption styles the legacy code uses:
    // `for await (const chunk of req)` (lib/core.js readBody) and
    // req.on('data'|'end') (inngest/node).
    const req = Readable.from(body.length ? [body] : []);
    req.method = request.method;
    req.url = target.pathname + target.search;
    req.headers = headers;
    req.socket = { encrypted: url.protocol === 'https:', remoteAddress: headers['x-forwarded-for']?.split(',')[0]?.trim() };
    req.httpVersion = '1.1';

    // --- res bridge: headers/status are captured until the first
    // write/writeHead/end, then the Response is created and further
    // writes stream through the ReadableStream (SSE-safe). ---
    let controller;
    const stream = new ReadableStream({ start(c) { controller = c; } });
    let resolveHead;
    const headReady = new Promise((resolve) => { resolveHead = resolve; });
    const headerMap = new Map(); // lower-case name -> { name, values: [] }

    const res = {
      statusCode: 200,
      headersSent: false,
      writableEnded: false,
      setHeader(name, value) {
        if (res.headersSent) return res;
        const values = (Array.isArray(value) ? value : [value]).map(String);
        headerMap.set(String(name).toLowerCase(), { name: String(name), values });
        return res;
      },
      getHeader(name) {
        const entry = headerMap.get(String(name).toLowerCase());
        if (!entry) return undefined;
        return entry.values.length === 1 ? entry.values[0] : [...entry.values];
      },
      hasHeader(name) { return headerMap.has(String(name).toLowerCase()); },
      removeHeader(name) { headerMap.delete(String(name).toLowerCase()); return res; },
      writeHead(status, headersOrReason, maybeHeaders) {
        res.statusCode = status;
        const hdrs = maybeHeaders ?? (headersOrReason && typeof headersOrReason === 'object' ? headersOrReason : null);
        if (hdrs) {
          if (Array.isArray(hdrs)) {
            for (let i = 0; i + 1 < hdrs.length; i += 2) res.setHeader(hdrs[i], hdrs[i + 1]);
          } else {
            for (const [name, value] of Object.entries(hdrs)) {
              if (value != null) res.setHeader(name, value);
            }
          }
        }
        res.flushHeaders();
        return res;
      },
      flushHeaders() {
        if (res.headersSent) return;
        res.headersSent = true;
        const out = new Headers();
        for (const { name, values } of headerMap.values()) {
          for (const value of values) out.append(name, value);
        }
        const status = res.statusCode >= 200 && res.statusCode <= 599 ? res.statusCode : 500;
        resolveHead({ status, headers: out });
      },
      write(chunk, encoding, callback) {
        const cb = typeof encoding === 'function' ? encoding : callback;
        if (!res.writableEnded && chunk != null && chunk.length !== 0) {
          res.flushHeaders();
          controller.enqueue(
            typeof chunk === 'string'
              ? Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8')
              : chunk instanceof Uint8Array ? chunk : Buffer.from(chunk),
          );
        }
        if (cb) cb();
        return true;
      },
      end(chunk, encoding, callback) {
        const cb = typeof chunk === 'function' ? chunk
          : typeof encoding === 'function' ? encoding : callback;
        if (!res.writableEnded) {
          if (chunk != null && typeof chunk !== 'function') res.write(chunk, encoding);
          res.writableEnded = true;
          res.flushHeaders();
          try { controller.close(); } catch { /* already errored */ }
        }
        if (cb) cb();
        return res;
      },
      destroy(err) {
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Internal error' }));
        } else if (!res.writableEnded) {
          res.writableEnded = true;
          try { controller.error(err || new Error('Response destroyed')); } catch { /* noop */ }
        }
        return res;
      },
      on() { return res; },
      once() { return res; },
      emit() { return false; },
    };

    // Run the handler without awaiting it here: the Response must be
    // returned as soon as headers flush so SSE chunks stream live.
    (async () => {
      try {
        await handler(req, res);
      } catch (err) {
        console.error(`[b1 api] ${request.method} ${target.pathname} failed:`, err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ ok: false, error: 'Internal error' }));
          return;
        }
        res.destroy(err);
        return;
      }
      if (!res.writableEnded) res.end();
    })();

    const { status, headers: responseHeaders } = await headReady;
    const nullBody = status === 204 || status === 205 || status === 304;
    return new Response(nullBody ? null : stream, { status, headers: responseHeaders });
  };
}
