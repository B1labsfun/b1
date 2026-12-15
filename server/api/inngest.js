import { serve } from 'inngest/node';
import { inngest } from '../lib/inngest-client.js';
import { runQueuedTask, failQueuedTask } from './tasks.js';

export { inngest };

const ping = inngest.createFunction(
  { id: 'b1-ping', triggers: [{ event: 'b1/ping' }] },
  async ({ event }) => ({ ok: true, app: 'b1', echo: event.data || {} })
);

// Background agent task: api/tasks.js reserves credits, inserts a queued task row,
// then sends b1/task.requested. This runs the same executeTask path as sync mode
// (tools, documents, custom agents) and settles/releases credits idempotently.
const runTask = inngest.createFunction(
  { id: 'b1-run-task', retries: 2, triggers: [{ event: 'b1/task.requested' }] },
  async ({ event, step, attempt, maxAttempts }) => {
    const taskId = event.data?.taskId;
    if (!taskId) return { ok: false, error: 'taskId required' };
    try {
      const result = await step.run('run-task', () => runQueuedTask(taskId));
      return { ok: result.ok, status: result.status, provider: result.provider || null };
    } catch (e) {
      if (e?.cancelled) {
        await step.run('fail-cancelled', () => failQueuedTask(taskId, e));
        return { ok: true, status: 'cancelled' };
      }
      const lastAttempt = attempt >= (maxAttempts || 1) - 1;
      if (!lastAttempt) throw e; // Inngest retries; credits stay reserved
      await step.run('fail-task', () => failQueuedTask(taskId, e));
      return { ok: false, status: 'failed', error: String(e.message || e).slice(0, 300) };
    }
  }
);

const handler = serve({ client: inngest, functions: [ping, runTask] });
export default handler;
