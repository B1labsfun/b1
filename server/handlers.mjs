// Registry of the preserved legacy B1 handlers (copied verbatim from
// ~/workspace/b1/api into server/api, with server/lib alongside so their
// relative ../lib imports keep working). Keys are the handler names
// server/adapter.mjs resolves public /api/* paths to.
import auth from './api/auth.js';
import agents from './api/agents.js';
import tasks from './api/tasks.js';
import inngest from './api/inngest.js';
import misc from './api/misc.js';
import platform from './api/platform.js';
import extra from './api/extra.js';

export const handlers = { auth, agents, tasks, inngest, misc, platform, extra };
