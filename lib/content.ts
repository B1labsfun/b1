export const site = {
  name: "B1",
  logo: "/assets/logo.png",
  tagline: "Discover. Deploy. Delegate. Build.",
  title: "The Autonomous Intelligence Platform",
  description: "Metal, Agents and Rails for AI you own.",
  appUrl: "/app",
  xUrl: "https://x.com/B1Labsfun",
  xHandle: "@B1Labsfun",
  githubUrl: "https://github.com/B1labsfun/b1",
  githubProfileUrl: "https://github.com/B1labsfun",
  githubHandle: "B1labsfun",
};

export const nav = [
  { label: "Agents", href: "#agents" },
  { label: "Pricing", href: "#pricing" },
  { label: "Roadmap", href: "#roadmap" },
  { label: "Developers", href: "#developer" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

export const stages = [
  { id: "metal", word: "METAL", title: "Compute you can command", body: "Shared inference capacity routed to the task in front of you, with credits you control.", image: "/assets/metal.jpg" },
  { id: "air", word: "AIR", title: "Agents in motion", body: "Research, writing, coding, data and workflow agents that hand work to each other.", image: "/assets/air.jpg" },
  { id: "silicon", word: "SILICON", title: "Rails under everything", body: "Identity, approvals, payment links and API keys wired into one operating layer.", image: "/assets/silicon.jpg" },
  { id: "yours", word: "YOURS", title: "Ownership by design", body: "Your agents, your documents, your credits and your keys stay under your account.", image: "/assets/yours.jpg" },
];

export const ecosystem = [
  { id: "metal", kicker: "Metal", name: "B1IQ", title: "The compute layer", body: "Metal Compute routes each task to a capable model and settles usage in credits, so cost stays visible before you scale." },
  { id: "agents", kicker: "Agents", name: "B1 Labs", title: "Eight specialist agents", body: "Research, Writing, Productivity, Business, Developer, Onchain, Data and Workflow agents, plus Agent Studio to build your own." },
  { id: "rails", kicker: "Rails", name: "B1OS and B1 Pay", title: "The operating rails", body: "Approvals, workflow canvas, documents, profiles and payment links with onchain receipt verification on Base." },
];

export const products = [
  { name: "AI Chat", body: "Streaming chat with the agent router choosing the right specialist for each request." },
  { name: "Agent Studio", body: "Create, tune and favorite agents, then delegate real tasks to them." },
  { name: "Workflow Canvas", body: "Chain agents with handoffs and human approvals where judgment matters." },
  { name: "Documents", body: "Bring documents and CSV data into tasks your agents can act on." },
  { name: "B1 Pay", body: "Payment links verified against Base receipts before anything is marked paid." },
  { name: "Credits", body: "Start with trial credits. Builder and Pro add more credits when plan checkout opens." },
];

export const developer = {
  title: "Your product, with agents inside.",
  body: "A small SDK and four clear endpoints. Route a task to the right specialist, run compute, and check your balance from your own product.",
  code: ["import { B1 } from \"https://b1labsfun.my.id/sdk/b1.js\"", "", "const b1 = new B1(apiKey)", "const routed = await b1.route(\"Map the market for us\")"].join("\n"),
};

export const token = {
  title: "Token and Governance",
  body: "Proposals, votes and staking locks run inside B1 today as internal signaling with credits. The B1 token has not launched and there is no contract address to share yet.",
  status: "Not launched",
};


export const featuredAgents = [
  { slug: "research-agent", credits: 8, output: "A cited brief with sources and next steps", name: "Research", title: "Answers with sources", body: "Market maps, competitor scans and cited briefs that show their work.", prompt: "Research the strongest opportunities in autonomous AI agents" },
  { slug: "writing-agent", credits: 5, output: "A polished draft ready to edit", name: "Writing", title: "Words that ship", body: "Landing pages, posts and documents drafted in your voice and ready to edit.", prompt: "Draft a launch post for my new product" },
  { slug: "developer-agent", credits: 6, output: "Findings, fixes and edge cases", name: "Developer", title: "Code with judgment", body: "Reviews, fixes and implementation plans that respect your existing stack.", prompt: "Review my API handler for bugs and edge cases" },
  { slug: "data-agent", credits: 6, output: "Patterns, totals and clear takeaways", name: "Data", title: "Clarity from files", body: "Documents and CSV data turned into summaries, tables and decisions.", prompt: "Summarize the patterns in my latest CSV export" },
  { slug: "productivity-agent", credits: 5, output: "A prioritized plan with clear actions", name: "Productivity", title: "Plans that move", body: "Priorities, summaries and structured work from your documents.", prompt: "Turn my notes into a clear plan for this week" },
  { slug: "business-agent", credits: 6, output: "A concise outline with decisions to make", name: "Business", title: "Decisions with context", body: "Market analysis, proposals and support drafts grounded in your brief.", prompt: "Draft a one page outline for my new offer" },
  { slug: "onchain-agent", credits: 6, output: "A plain explanation with risks called out", name: "Onchain", title: "Base, explained", body: "Onchain concepts, agent payments and public activity explained plainly.", prompt: "Explain how agent payments work on Base" },
  { slug: "workflow-agent", credits: 6, output: "Steps, handoffs and approval points", name: "Workflow", title: "Work that hands off", body: "Tasks chained across agents with approvals where judgment matters.", prompt: "Plan a workflow that researches, drafts and waits for my approval" },
];

export const pricing = [
  { name: "Trial", price: "$0", credits: "100 credits", body: "Start free and delegate your first real tasks today.", points: ["All eight specialist agents", "AI Chat, Agent Studio and workflows", "Documents, API keys, SDK and approvals"], featured: false },
  { name: "Builder", price: "$9", credits: "1,000 credits", body: "For builders shipping every week with agents in the loop.", points: ["Everything in Trial", "1,000 credits for weekly delegation", "Same tools, more room to run"], featured: true },
  { name: "Pro", price: "$29", credits: "5,000 credits", body: "For heavy delegation across research, code and data.", points: ["Everything in Builder", "5,000 credits for long workflows", "Same tools, the most room to run"], featured: false },
];

export const roadmap = [
  { phase: "Now", status: "Live", title: "The platform is live", body: "Eight specialist agents, AI Chat, Agent Studio, workflow canvas, documents, credits, API keys and the SDK." },
  { phase: "Next", status: "Building", title: "Deeper delegation", body: "Richer agent handoffs, stronger document understanding and more ways to pay for credits." },
  { phase: "Later", status: "Planned", title: "Governance with teeth", body: "Proposals and votes already run inside B1. A launched token and public governance come only when they are real." },
];

export const trustPoints = [
  { title: "Keys stay yours", body: "API keys belong to your account and can be revoked and replaced from the app." },
  { title: "Approvals before action", body: "Workflows pause for human judgment where the stakes demand it." },
  { title: "Credits you can see", body: "Usage settles in visible credits, so cost is never a surprise." },
  { title: "Receipts verified", body: "B1 Pay links are checked against Base receipts before anything is marked paid." },
];

export const faqs = [
  { q: "What is B1?", a: "B1 is the Autonomous Intelligence Platform. Metal compute, specialist agents and operating rails in one place, so you can discover, deploy and delegate work to AI you control." },
  { q: "How do I start?", a: "Launch the app, create your account and use your trial credits. Pick an example on this page and it opens in the app ready to edit and run." },
  { q: "Which agents can I use?", a: "Research, Writing, Productivity, Business, Developer, Onchain, Data and Workflow agents, plus Agent Studio to build your own." },
  { q: "How do credits and plans work?", a: "A short Writing or Productivity task costs 5 credits. Most specialist tasks cost 6 credits. A short Research task costs 8 credits. Longer inputs can cost more and the app shows the estimate before you run. Trial includes 100 credits, enough for about 12 short Research tasks or 20 short Writing tasks. When credits run out, new tasks wait until more credits are added. Builder at $9 for 1,000 credits and Pro at $29 for 5,000 credits open when plan checkout is live." },
  { q: "Can developers build on B1?", a: "Yes. Create API keys in the app and use the B1 SDK to route tasks, run compute and check balances from your own product." },
  { q: "Has the B1 token launched?", a: "No. Proposals, votes and credit locking run inside B1 today as internal signaling. There is no contract address to share yet, and any address claiming otherwise is not official." },
];
