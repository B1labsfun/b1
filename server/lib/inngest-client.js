import { Inngest } from 'inngest';

// Shared Inngest client: api/tasks.js sends events, api/inngest.js serves functions.
export const inngest = new Inngest({
  id: 'b1',
  eventKey: process.env.INNGEST_EVENT_KEY,
  signingKey: process.env.INNGEST_SIGNING_KEY,
});

export const inngestConfigured = () =>
  Boolean(process.env.INNGEST_EVENT_KEY && process.env.INNGEST_SIGNING_KEY);

// Deterministic event id: a retried send for the same task row is deduped by Inngest.
export async function sendTaskRequested(task) {
  const { ids } = await inngest.send({
    id: `b1-task-${task.id}`,
    name: 'b1/task.requested',
    data: { taskId: task.id, userId: task.user_id, agentSlug: task.agent_slug },
  });
  return ids;
}
