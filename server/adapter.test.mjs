// Adapter logic tests with fake legacy handlers (no DB or network).
// Run: node --test server/adapter.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiHandler, resolveRoute } from './adapter.mjs';

test('resolveRoute maps every vercel.json rewrite', () => {
  const expected = {
    route: ['misc', 'route'], usage: ['misc', 'usage'], documents: ['misc', 'documents'],
    health: ['misc', 'health'], waitlist: ['misc', 'waitlist'],
    metal: ['platform', 'metal'], workflows: ['platform', 'workflows'], pay: ['platform', 'pay'],
    paylink: ['platform', 'paylink'], keys: ['platform', 'keys'], myprofile: ['platform', 'myprofile'],
    profiles: ['platform', 'profile'], webhook: ['platform', 'webhook'], cron: ['platform', 'cron'],
    studio: ['extra', 'studio'], chat: ['extra', 'chat'], favorites: ['extra', 'favorites'],
    admin: ['extra', 'admin'], approvals: ['extra', 'approvals'], plans: ['extra', 'plans'],
    token: ['extra', 'token'],
  };
  for (const [alias, [handler, kind]] of Object.entries(expected)) {
    assert.deepEqual(resolveRoute([alias]), { handler, params: { kind } }, alias);
  }
  assert.deepEqual(resolveRoute(['v1', 'agents']), { handler: 'platform', params: { kind: 'v1', action: 'agents' } });
  assert.deepEqual(resolveRoute(['v1', 'a', 'b']), { handler: 'platform', params: { kind: 'v1', action: 'a/b' } });
  for (const direct of ['auth', 'agents', 'tasks', 'inngest', 'misc', 'platform', 'extra']) {
    assert.deepEqual(resolveRoute([direct]), { handler: direct, params: {} }, direct);
  }
  assert.equal(resolveRoute(['nope']), null);
  assert.equal(resolveRoute(['auth', 'extra']), null);
  assert.equal(resolveRoute([]), null);
});

function fakeHandlers() {
  return {
    misc: async (req, res) => {
      // readBody-style consumption + send()-style response
      let raw = '';
      for await (const chunk of req) raw += chunk;
      res.statusCode = 201;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Set-Cookie', 'b1_session=abc; HttpOnly; Path=/');
      res.end(JSON.stringify({ url: req.url, method: req.method, cookie: req.headers.cookie || null, body: raw ? JSON.parse(raw) : null }));
    },
    extra: async (req, res) => {
      // SSE-style streaming like /api/chat
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream');
      res.write('event: token\ndata: {"t":"hi"}\n\n');
      await new Promise((r) => setTimeout(r, 10));
      res.write('event: done\ndata: {}\n\n');
      res.end();
    },
    inngest: (req, res) => new Promise((resolve) => {
      // inngest/node-style: req.on('data'|'end') + res.writeHead()
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json', 'x-test': '1' });
        res.end(JSON.stringify({ host: req.headers.host, body: Buffer.concat(chunks).toString() }));
        resolve();
      });
    }),
    platform: async () => { throw new Error('boom'); },
  };
}

test('alias request reaches handler with injected kind, body, cookie; status and Set-Cookie preserved', async () => {
  const handle = createApiHandler(fakeHandlers());
  const res = await handle(new Request('https://b1.example/api/health?kind=spoofed&x=1', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: 'b1_session=xyz' },
    body: JSON.stringify({ a: 1 }),
  }), ['health']);
  assert.equal(res.status, 201);
  assert.match(res.headers.get('set-cookie') || '', /b1_session=abc/);
  const json = await res.json();
  assert.equal(json.url, '/api/health?kind=health&x=1'); // kind overridden, other params kept
  assert.equal(json.method, 'POST');
  assert.equal(json.cookie, 'b1_session=xyz');
  assert.deepEqual(json.body, { a: 1 });
});

test('SSE handler streams chunks in order with event-stream headers', async () => {
  const handle = createApiHandler(fakeHandlers());
  const res = await handle(new Request('https://b1.example/api/chat', { method: 'POST', body: '{}' }), ['chat']);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/event-stream');
  const text = await res.text();
  assert.equal(text, 'event: token\ndata: {"t":"hi"}\n\nevent: done\ndata: {}\n\n');
});

test('inngest-style handler: data events, writeHead, host header', async () => {
  const handle = createApiHandler(fakeHandlers());
  const res = await handle(new Request('https://b1.example/api/inngest', { method: 'PUT', body: '{"fnId":"x"}' }), ['inngest']);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-test'), '1');
  assert.deepEqual(await res.json(), { host: 'b1.example', body: '{"fnId":"x"}' });
});

test('unknown path is 404 JSON, handler throw before headers is 500 JSON', async () => {
  const handle = createApiHandler(fakeHandlers());
  const notFound = await handle(new Request('https://b1.example/api/nope'), ['nope']);
  assert.equal(notFound.status, 404);
  assert.deepEqual(await notFound.json(), { ok: false, error: 'Not found' });

  const failed = await handle(new Request('https://b1.example/api/metal'), ['metal']);
  assert.equal(failed.status, 500);
  assert.deepEqual(await failed.json(), { ok: false, error: 'Internal error' });
});

test('segments derived from URL when not supplied; v1 action injected', async () => {
  const seen = [];
  const handle = createApiHandler({
    platform: async (req, res) => { seen.push(req.url); res.end('ok'); },
  });
  const res = await handle(new Request('https://b1.example/api/v1/balance?y=2'));
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'ok');
  assert.deepEqual(seen, ['/api/v1/balance?y=2&kind=v1&action=balance']);
});
