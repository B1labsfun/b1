# B1

B1 is a web platform for running tasks with specialist AI agents. A user submits a brief, B1 routes it to a suitable agent, shows a credit estimate before execution, and stores the result with its run history.

Production: https://b1labsfun.my.id
Application: https://b1labsfun.my.id/app

## Features

- Eight built in agents: Research, Writing, Productivity, Business, Developer, Onchain, Data, and Workflow.
- Task routing with a confidence score and a stated reason. The user can override the selected agent.
- Credit accounting with reservation before execution, settlement on actual usage, and release of unused credit.
- Streaming chat, custom agents through Agent Studio, and document upload for PDF, TXT, MD, DOCX, and CSV files up to 10 MB.
- Multi step workflows with agent handoffs, schedules, and webhook triggers.
- Payment links with receipt verification on Base.
- API keys and a JavaScript SDK served from `/sdk/b1.js`.

## Architecture

```text
Browser
  |
Next.js App Router (app/)
  |  landing, workspace, legal and payment pages
  |  API adapter (app/api/[...path]/route.ts)
  v
Server handlers (server/api/)
  |  auth, credits, tasks, documents, workflows, payments
  v
Neon PostgreSQL        Inngest (background task execution)
OpenRouter (primary)    Pollinations (fallback)
```

The landing page is statically prerendered. Task execution runs asynchronously through Inngest so long running work does not block HTTP requests. Credits are reserved in the database before a run starts, which prevents concurrent runs from overspending a balance.

## Stack

| Layer | Technology |
| --- | --- |
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Database | Neon PostgreSQL |
| Background jobs | Inngest |
| Model providers | OpenRouter, Pollinations fallback |
| Payments | Base receipt verification |
| Hosting | Vercel |

## Development

Requirements: Node.js 20 or later, a PostgreSQL database, and provider keys for the features you intend to run.

```bash
git clone https://github.com/B1labsfun/b1.git
cd b1
npm install
cp .env.example .env.local
npm run dev
```

The landing page runs at `http://localhost:3000` and the workspace at `http://localhost:3000/app`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm run test:api` | API adapter tests |

## Configuration

Copy `.env.example` to `.env.local`. It lists variable names only; never commit real values.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `POSTGRES_URL` | Alternate connection string name |
| `OPENROUTER_API_KEY` | Primary model provider |
| `AI_MODEL` | Optional model override |
| `POLLINATIONS_API_KEY` | Optional fallback provider |
| `B1_ADMIN_EMAIL` | Account eligible for admin promotion |
| `B1_SESSION_SECRET` | Session signing secret |
| `B1_TRIAL_CREDITS` | Trial credit grant for new accounts |
| `B1_TREASURY_WALLET` | Public address that receives plan payments |
| `CRON_SECRET` | Protects scheduled workflow endpoints |
| `INNGEST_EVENT_KEY` | Inngest event publishing |
| `INNGEST_SIGNING_KEY` | Inngest request verification |

## Repository layout

```text
app/                    Routes: landing, workspace, legal, payment pages
components/             Landing sections
components/dashboard/   Workspace interface
lib/content.ts          Landing content and agent catalog
server/api/             API handlers
server/lib/             Shared server helpers
public/sdk/b1.js        JavaScript SDK
db/                     Database schema
```

## Status

B1 is live and usable. Known limitations, stated plainly:

- Plan checkout creates orders, but payment activation is not enabled yet. It depends on a configured treasury wallet and a card payment provider.
- Payment links verify receipts on Base. Check the amount and recipient before paying.
- No B1 token has launched and there is no official contract address.
- DAO voting and staking in the app are internal credit signaling tools. They pay no yield.
- Metal Compute runs on a shared inference pool. It is not physical GPU rental.

## Security

See [SECURITY.md](SECURITY.md) for reporting. Do not open public issues containing secrets, private keys, session tokens, or personal data.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Keep changes focused, run `npm run lint`, `npm run test:api`, and `npm run build`, and describe how the change was verified.

## Links

- Website: https://b1labsfun.my.id
- X: https://x.com/B1Labsfun
- GitHub: https://github.com/B1labsfun

## License

MIT. See [LICENSE](LICENSE).
