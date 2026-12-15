import { createApiHandler } from '../../../server/adapter.mjs';
import { handlers } from '../../../server/handlers.mjs';

// Every legacy B1 API path is served here: the old vercel.json rewrites
// (/api/health -> misc?kind=health, /api/v1/* -> platform?kind=v1, ...)
// are mapped in server/adapter.mjs onto the preserved Node-style
// handlers in server/api/*.js.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Old vercel.json: api/tasks.js 120s, other functions 60s. One segment
// serves all of them, so use the longest budget.
export const maxDuration = 120;

const handle = createApiHandler(handlers);

type Context = { params: Promise<{ path: string[] }> };

async function dispatch(request: Request, { params }: Context) {
  return handle(request, (await params).path);
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
export const HEAD = dispatch;
export const OPTIONS = dispatch;
