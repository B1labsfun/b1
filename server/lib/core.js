import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL || '');
export const TRIAL_CREDITS = parseInt(process.env.B1_TRIAL_CREDITS || '100', 10);
const SECRET = process.env.B1_SESSION_SECRET || (process.env.NODE_ENV==='production' ? '' : 'b1-dev-secret-local-only');
if(!SECRET) console.error('B1_SESSION_SECRET missing: sessions disabled (fail closed)');

let schemaReady = null;
const SCHEMA_VERSION = '2026-12-15-2';
export function ensureSchema() {
  if (!schemaReady) schemaReady = (async () => {
    // Fast path: one query per cold start instead of replaying every DDL
    // statement and seed upsert. Bump SCHEMA_VERSION when migrations.sql
    // or seed data changes so the full path runs once again.
    try {
      const meta = await sql`select version from b1_schema_meta where id=1`;
      if (meta[0]?.version === SCHEMA_VERSION) return;
    } catch { /* meta table not created yet: run full schema below */ }
    const ddl = fs.readFileSync(path.join(process.cwd(), 'db', 'migrations.sql'), 'utf8');
    for (const stmt of ddl.split(/;\s*\n/).map(s => s.trim()).filter(s => s && !s.startsWith('--'))) {
      const clean = stmt.split('\n').filter(l => !l.trim().startsWith('--')).join('\n').trim();
      if (clean) await sql.query(clean);
    }
    await sql`insert into plans(id,name,trial_credits,price_usd,credits,features) values('free_trial','Free Trial',${TRIAL_CREDITS},0,${TRIAL_CREDITS},'["100 trial credits","8 agents","1 concurrent task"]'),('builder','Builder',0,9,1000,'["1000 credits","All agents + Studio","Workflows + API keys"]'),('pro','Pro',0,29,5000,'["5000 credits","5000 credits","All agents + Studio","Workflows + API keys"]') on conflict(id) do update set price_usd=excluded.price_usd,credits=excluded.credits,features=excluded.features`;
    for (const a of AGENTS) {
      await sql`insert into agents(slug,name,description,category,icon,capabilities,tools,examples,system_prompt,model,credits_estimate,published)
        values(${a.slug},${a.name},${a.description},${a.category},${a.icon},${JSON.stringify(a.capabilities)},${JSON.stringify(a.tools)},${JSON.stringify(a.examples)},${a.system_prompt},${a.model},${a.credits_estimate},true)
        on conflict(slug) do update set name=excluded.name,description=excluded.description,capabilities=excluded.capabilities,tools=excluded.tools,examples=excluded.examples,system_prompt=excluded.system_prompt,credits_estimate=excluded.credits_estimate,updated_at=now()`;
      for (const t of a.tools) await sql`insert into tool_permissions(agent_slug,tool) values(${a.slug},${t}) on conflict do nothing`;
    }
    await sql`create table if not exists b1_schema_meta(id int primary key, version text not null)`;
    await sql`insert into b1_schema_meta(id,version) values(1,${SCHEMA_VERSION}) on conflict(id) do update set version=excluded.version`;
  })().catch(e => { schemaReady = null; throw e; });
  return schemaReady;
}

export const AGENTS = [
  { slug:'research-agent', name:'B1 Research Agent', icon:'🔎', category:'Research', credits_estimate:8, model:'pollinations',
    description:'Researches topics with live web sources and produces clear summaries with citations.',
    capabilities:['Web research','Source synthesis','Structured summaries','Fact extraction'],
    tools:['web_search','calculator','summarize_document','extract_structured_data'],
    examples:['Research the latest AI agent infrastructure and summarize it','Compare proof of stake and proof of work'],
    system_prompt:'You are B1 Research Agent. Answer naturally and clearly, cite sources given in context by title, never invent facts or URLs. If context is thin, say so.' },
  { slug:'productivity-agent', name:'B1 Productivity Agent', icon:'⚡', category:'Productivity', credits_estimate:5, model:'pollinations',
    description:'Turns messy input into plans, checklists, drafts and summaries of your documents.',
    capabilities:['Planning','Drafting','Document summary','Task breakdown'],
    tools:['read_document','summarize_document','calculator'],
    examples:['Turn these notes into a weekly plan','Summarize my uploaded document into action items'],
    system_prompt:'You are B1 Productivity Agent. Produce practical, organized output such as plans and drafts. Be concise and actionable.' },
  { slug:'business-agent', name:'B1 Business Agent', icon:'📈', category:'Business', credits_estimate:6, model:'pollinations',
    description:'Business analysis, market notes, pricing math and clear decision support.',
    capabilities:['Market analysis','Pricing calculations','SWOT','Decision memos'],
    tools:['web_search','calculator','extract_structured_data'],
    examples:['Calculate break even for a $19 subscription with $4000 costs','SWOT analysis for a coffee subscription startup'],
    system_prompt:'You are B1 Business Agent. Give clear business analysis with explicit assumptions. Explain calculations in plain sentences and verify the arithmetic before answering.' },
  { slug:'developer-agent', name:'B1 Developer Agent', icon:'💻', category:'Developer', credits_estimate:6, model:'pollinations',
    description:'Code explanations, debugging help, architecture notes and technical writing.',
    capabilities:['Code explanation','Debugging','Architecture','Technical docs'],
    tools:['web_search','calculator','read_document'],
    examples:['Explain how JWT refresh token rotation works','Design a rate limiter for an API'],
    system_prompt:'You are B1 Developer Agent. Answer like a senior engineer: precise, with small code examples when useful. Never claim to have run code.' },
  { slug:'onchain-agent', name:'B1 Onchain Agent', icon:'⛓️', category:'Onchain', credits_estimate:6, model:'pollinations',
    description:'Explains blockchain, Base and agent payment concepts. Read only education, no transactions.',
    capabilities:['Blockchain education','Base ecosystem','x402 and agent payments','Risk explanation'],
    tools:['web_search','calculator'],
    examples:['Explain x402 payments for AI agents on Base','How do smart account session keys limit spending?'],
    system_prompt:'You are B1 Onchain Agent. Explain onchain concepts accurately. You cannot send transactions, access wallets, or give financial advice; say so if asked.' },
  { slug:'writing-agent', name:'B1 Writing Agent', icon:'✍️', category:'Productivity', credits_estimate:5, model:'pollinations',
    description:'Articles, marketing copy, emails, social posts and rewrites in your voice.',
    capabilities:['Articles','Marketing copy','Emails','Social posts','Rewriting'],
    tools:['read_document','summarize_document'],
    examples:['Write a launch post for my AI app','Rewrite this email to sound confident'],
    system_prompt:'You are B1 Writing Agent. Write polished, ready to publish copy. Match requested tone, avoid filler, give a headline when useful.' },
  { slug:'data-agent', name:'B1 Data Agent', icon:'📊', category:'Data Analysis', credits_estimate:6, model:'pollinations',
    description:'Analyzes CSV datasets and documents: stats, patterns, extraction and insights.',
    capabilities:['CSV analysis','Dataset summary','Structured extraction','Insights'],
    tools:['analyze_csv','calculator','extract_structured_data','read_document'],
    examples:['Analyze my uploaded CSV and list key insights','Extract totals and averages from this dataset'],
    system_prompt:'You are B1 Data Agent. Use only numbers given in context, show how each figure was derived, never invent data. Explain findings in plain language.' },
  { slug:'workflow-agent', name:'B1 Workflow Agent', icon:'🔀', category:'Automation', credits_estimate:6, model:'pollinations',
    description:'Breaks complex goals into steps, plans automations and coordinates agent handoffs.',
    capabilities:['Task planning','Step breakdown','Automation design','Agent handoff plans'],
    tools:['calculator','web_search'],
    examples:['Plan a workflow: research, analyze, then write a report','Break this launch goal into weekly steps'],
    system_prompt:'You are B1 Workflow Agent. Produce a clear step by step plan with the owner agent, inputs, outputs and checkpoints for each step. Keep it executable.' },
];
export const TOOL_REGISTRY = ['web_search','read_document','summarize_document','extract_structured_data','calculator','analyze_csv'];

// ---------- auth ----------
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return salt + ':' + hash;
}
export function verifyPassword(pw, stored) {
  try{ const [salt, hash] = String(stored).split(':');
  if (!salt || !hash || !/^[0-9a-f]{128}$/i.test(hash)) return false;
  const a=Buffer.from(hash,'hex'), b=crypto.scryptSync(pw, salt, 64);
  return a.length===b.length && crypto.timingSafeEqual(a,b); }catch{ return false; }
}
export function signSession(user) {
  if(!SECRET) throw new Error('Session secret not configured');
  const payload = Buffer.from(JSON.stringify({ uid: user.id, email: user.email, exp: Date.now() + 7 * 864e5 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}
export function parseSession(req) {
  try{
  if(!SECRET) return null;
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/b1_session=([^;]+)/);
  if (!m) return null;
  const [payload, sig] = decodeURIComponent(m[1]).split('.');
  if (!payload || !sig) return null;
  const expect = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  const a=Buffer.from(sig), b=Buffer.from(expect);
  if (a.length!==b.length || !crypto.timingSafeEqual(a,b)) return null;
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
  return data.exp > Date.now() ? data : null;
  }catch{ return null; }
}
export const isUuid = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
export function fail(res,e){ console.error(e); const st=e?.status&&e.status<500?e.status:500; return send(res,st,null,st===500?'Internal error':e.message); }
// Atomic pre-charge: advisory lock + balance check + settle insert in ONE statement.
export async function chargeAtomic(userId,credits,note){
  const rows=await sql`with lock as materialized (select pg_advisory_xact_lock(hashtext(${String(userId)}))),
  bal as materialized (select coalesce(sum(case kind when 'grant' then credits when 'settle' then -credits when 'reserve' then -credits when 'release' then credits else 0 end),0)::int b from usage_ledger,lock where user_id=${userId}),
  ins as (insert into usage_ledger(user_id,kind,credits,note) select ${userId},'settle',${credits},${note} from bal where b>=${credits} returning id)
  select (select b from bal) bal,(select count(*)::int from ins) charged`;
  if(!rows[0].charged) throw Object.assign(new Error('Insufficient credits: balance '+rows[0].bal+', need '+credits),{status:402});
  return rows[0];
}
export async function refundCredits(userId,credits,note){ await sql`insert into usage_ledger(user_id,kind,credits,note) values(${userId},'release',${credits},${note})`; }
// Verify a Base USDC payment: successful receipt + ERC20 Transfer log to recipient >= amount.
export const BASE_USDC='0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
export async function verifyUsdcPayment(tx,recipient,amountUsd){
  if(!recipient||!/^0x[0-9a-fA-F]{40}$/.test(recipient)) return false;
  try{
    const rpc=async(method,params)=>{const r=await fetch('https://mainnet.base.org',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});const j=await r.json();return j.result;};
    const rc=await rpc('eth_getTransactionReceipt',[tx]);
    if(!rc||rc.status!=='0x1') return false;
    const head=parseInt(await rpc('eth_blockNumber',[]),16);
    if(head-parseInt(rc.blockNumber,16)<2) return false;
    const topic='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
    const need=BigInt(Math.round(Number(amountUsd)*1e6));
    return (rc.logs||[]).some(l=>String(l.address).toLowerCase()===BASE_USDC&&l.topics?.[0]===topic&&
      ('0x'+String(l.topics[2]||'').slice(-40)).toLowerCase()===recipient.toLowerCase()&&BigInt(l.data)>=need);
  }catch{ return false; }
}
// SSRF-safe https GET: public IP only, port 443, no redirects, capped body.
export async function safeHttpGet(raw){
  const {lookup}=await import('node:dns/promises'); const net=await import('node:net');
  let url; try{ url=new URL(raw); }catch{ throw Object.assign(new Error('Invalid URL'),{status:400}); }
  if(url.protocol!=='https:'||url.username||url.password||(url.port&&url.port!=='443')) throw Object.assign(new Error('Only public https URLs on port 443 allowed'),{status:400});
  const host=url.hostname.toLowerCase();
  if(host==='localhost'||host.endsWith('.local')||host.endsWith('.internal')) throw Object.assign(new Error('Private host blocked'),{status:400});
  const addrs=net.isIP(host)?[{address:host}]:await lookup(host,{all:true});
  const priv=ip=>{ if(net.isIPv4(ip)){const[a,b]=ip.split('.').map(Number);return a===0||a===10||a===127||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===169&&b===254)||(a===100&&b>=64&&b<=127)||a>=224;}
    const h=ip.toLowerCase(); return h==='::1'||h.startsWith('fe8')||h.startsWith('fe9')||h.startsWith('fea')||h.startsWith('feb')||h.startsWith('fc')||h.startsWith('fd')||h.startsWith('::ffff:127.')||h.startsWith('::ffff:10.')||h.startsWith('::ffff:192.168.'); };
  if(!addrs.length||addrs.some(a=>priv(a.address))) throw Object.assign(new Error('Private address blocked'),{status:400});
  const resp=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'B1Workflow/1.0'}});
  if(resp.status>=300&&resp.status<400) throw Object.assign(new Error('Redirects not allowed'),{status:400});
  const reader=resp.body.getReader(); let total=0; const chunks=[];
  while(true){const{done,value}=await reader.read(); if(done)break; total+=value.length; if(total>65536){await reader.cancel();break;} chunks.push(value);}
  return Buffer.concat(chunks).toString('utf8').slice(0,2000);
}
export async function requireUser(req, res) {
  const s = parseSession(req);
  if (!s) { send(res, 401, null, 'Login required'); return null; }
  const rows = await sql`select id,email,name,role,plan_id,created_at from profiles where id=${s.uid}`;
  if (!rows.length) { send(res, 401, null, 'Session invalid'); return null; }
  return rows[0];
}
export function sessionCookie(token) {
  return `b1_session=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${7 * 86400}; SameSite=Lax; Secure`;
}
export function send(res, status, data, error, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  // Default no-store: user/auth data is never cached. Only explicitly
  // public, non-personal responses pass `cache` (seconds of CDN TTL).
  if (cache && !error) {
    const v = `public, s-maxage=${cache}, stale-while-revalidate=${cache * 4}`;
    res.setHeader('Cache-Control', v);
    res.setHeader('CDN-Cache-Control', v);
  } else {
    res.setHeader('Cache-Control', 'no-store');
  }
  res.end(JSON.stringify(error ? { ok: false, error } : { ok: true, data }));
}
export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 4_000_000) throw new Error('Body too large'); }
  return raw ? JSON.parse(raw) : {};
}
// simple in-memory rate limit per instance
const hits = new Map();
export function rateLimit(req, limit = 60, bucket = 'default') {
  const ip = (req.headers['x-forwarded-for'] || 'local').split(',')[0];
  const key = bucket + ':' + ip;
  const now = Date.now(); const arr = (hits.get(key) || []).filter(t => now - t < 60000);
  arr.push(now); hits.set(key, arr);
  return arr.length <= limit;
}

// ---------- credits (atomic via ledger sums in transaction-like single statements) ----------
export async function balance(userId) {
  const r = await sql`select coalesce(sum(case kind when 'grant' then credits when 'settle' then -credits when 'reserve' then -credits when 'release' then credits else 0 end),0)::int as bal,
    coalesce(sum(case when kind='settle' then credits else 0 end),0)::int as consumed from usage_ledger where user_id=${userId}`;
  return r[0];
}
export function estimateCredits(agent, input) {
  return Math.max(1, Math.min(25, (agent.credits_estimate || 5) + Math.floor(String(input).length / 2000)));
}

// ---------- router (deterministic, validated against registry) ----------
const ROUTES = [
  ['research-agent', /\b(research|investigate|latest|news|compare|sources?|summary of|what is|explain the history)\b/i, 'The task requires research and source analysis'],
  ['developer-agent', /\b(code|bug|debug|api|function|javascript|python|typescript|sql|architecture|jwt|server|deploy)\b/i, 'The task is a software engineering task'],
  ['onchain-agent', /\b(blockchain|base chain|onchain|wallet|token|crypto|usdc|x402|smart contract|ethereum)\b/i, 'The task is about onchain technology'],
  ['business-agent', /\b(business|market|pricing|revenue|startup|swot|break.?even|customers?|sales)\b/i, 'The task requires business analysis'],
  ['writing-agent', /\b(write|article|blog|copy|marketing|social post|caption|rewrite|essay|newsletter)\b/i, 'The task is a writing task'],
  ['data-agent', /\b(csv|dataset|data analysis|spreadsheet|rows|columns|statistics|chart)\b/i, 'The task requires data analysis'],
  ['workflow-agent', /\b(workflow|automate|automation|multi.?step|pipeline|handoff|sequence of tasks)\b/i, 'The task requires workflow planning'],
  ['productivity-agent', /\b(plan|schedule|checklist|draft|organize|notes|email|todo|summary)\b/i, 'The task is a productivity task'],
];
export function routeTask(input) {
  const scores = ROUTES.map(([slug, re, reason]) => ({ slug, reason, score: (String(input).match(new RegExp(re, 'gi')) || []).length }));
  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  const valid = AGENTS.filter(a => a.slug === top.slug);
  if (!top.score || !valid.length) return { agent_slug: 'research-agent', reason: 'No strong signal; defaulting to research. You can change the agent.', confidence: 0.4, required_tools: ['web_search'], needs_clarification: true, choices: AGENTS.map(a => a.slug) };
  const agent = valid[0];
  return { agent_slug: top.slug, reason: top.reason, confidence: Math.min(0.95, 0.6 + top.score * 0.12), required_tools: agent.tools, needs_clarification: false, choices: AGENTS.map(a => a.slug) };
}

// ---------- tools ----------
export function calculate(expr) {
  const clean = String(expr).replace(/[^0-9+\-*/().% ]/g, '');
  if (!clean.trim() || /[a-z]/i.test(clean)) throw new Error('Invalid expression');
  const val = Function('"use strict";return(' + clean.replace(/%/g, '/100') + ')')();
  if (typeof val !== 'number' || !isFinite(val)) throw new Error('Invalid result');
  return val;
}
export async function webSearch(query) {
  const out = [];
  try {
    const r = await fetch('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch=' + encodeURIComponent(query), { headers: { 'User-Agent': 'B1Agent/1.0' }, signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    for (const s of j?.query?.search || []) out.push({ title: s.title, snippet: s.snippet.replace(/<[^>]+>/g, ''), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(s.title.replace(/ /g, '_')) });
  } catch {}
  try {
    const r = await fetch('https://api.duckduckgo.com/?format=json&no_html=1&q=' + encodeURIComponent(query), { signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    if (j.AbstractText) out.unshift({ title: j.Heading || query, snippet: j.AbstractText, url: j.AbstractURL });
  } catch {}
  return out;
}

export function analyzeCSV(text) {
  const lines = String(text).split(/\r?\n/).filter(l => l.trim()).slice(0, 5000);
  if (!lines.length) return { rows: 0, columns: [], summary: 'Empty CSV' };
  const split = l => l.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
  const headers = split(lines[0]);
  const rows = lines.slice(1).map(split);
  const columns = headers.map((h, i) => {
    const vals = rows.map(r => r[i]).filter(v => v !== undefined && v !== '');
    const nums = vals.map(Number).filter(n => isFinite(n));
    const col = { name: h, count: vals.length, unique: new Set(vals).size };
    if (nums.length && nums.length >= vals.length * 0.8) {
      col.numeric = true; col.sum = +nums.reduce((a, b) => a + b, 0).toFixed(4);
      col.avg = +(col.sum / nums.length).toFixed(4); col.min = Math.min(...nums); col.max = Math.max(...nums);
    }
    return col;
  });
  return { rows: rows.length, columns, summary: rows.length + ' rows, ' + headers.length + ' columns: ' + headers.join(', ') };
}


// Shared answer style for every B1 agent, custom agent, workflow step and
// Metal inference call. Keep answers natural and human. Heavy formatting is
// only used when the user explicitly asks for code, a table or a formula.
export const NATURAL_STYLE = [
  'Write like a thoughtful human, in the same language as the user.',
  'Use plain paragraphs and simple sentences. Get to the answer first, then explain only what helps.',
  'Do not use markdown headings, bold or italic markers, emoji, decorative bullets, horizontal rules, LaTeX, or formula notation unless the user explicitly asks for code, a table, markdown, or a formula.',
  'Avoid excessive symbols and section labels. A short plain list is fine only when it genuinely makes steps easier to follow.',
  'For calculations, write the arithmetic in ordinary words and numbers, state assumptions simply, and double check every result before answering.',
  'Sound natural and direct, never like a template or a report generator.'
].join(' ');
const wantsRichFormat = user => /\b(code|table|markdown|latex|formula|spreadsheet|csv|json|yaml|xml|sql)\b|```/i.test(String(user||''));
export function naturalizeAnswer(text, user) {
  let out = String(text || '');
  if (wantsRichFormat(user)) return out.trim();
  out = out
    .replace(/\\\[([\s\S]*?)\\\]/g, '$1')
    .replace(/\\\(([\s\S]*?)\\\)/g, '$1')
    .replace(/\\(?:text|mathrm|mathbf|textit)\{([^{}]*)\}/g, '$1')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 divided by $2')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*(?:[-*_]\s*){3,}$/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(?<!\w)\*([^*\n]+)\*(?!\w)/g, '$1')
    .replace(/^\s*(?:[🔹🔸📌✅❌⚠️👉➡️•·▪▸►]+)\s*/gmu, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return out;
}
const withNaturalStyle = system => `${String(system || 'You are a helpful B1 agent.').slice(0, 5200)}\n\n${NATURAL_STYLE}`;

// ---------- AI provider ----------
// Resilient chain: OpenRouter free models (verified live list) with retry on
// 429/5xx, then Pollinations models with backoff. One provider/model hitting
// its limit never fails the agent; only total outage of every route throws.
export const OR_MODELS = () => [...new Set([process.env.AI_MODEL,
  'nvidia/nemotron-3.5-lightning:free','google/gemma-4-31b-it:free','z-ai/glm-5.3:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free','meta/muse-ember-1.1:free'].filter(Boolean))];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function aiAttempt(url, headers, model, system, user, timeoutMs) {
  const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(timeoutMs),
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ model, max_tokens: 3000, messages: [
      { role: 'system', content: withNaturalStyle(system) },
      { role: 'user', content: String(user).slice(0, 12000) }] }) });
  const j = await r.json().catch(() => null);
  const text = j?.choices?.[0]?.message?.content?.trim();
  if (r.ok && text) return { text: naturalizeAnswer(text, user), model: j.model || model,
    inputTokens: j.usage?.prompt_tokens || Math.ceil((system.length + user.length) / 4),
    outputTokens: j.usage?.completion_tokens || Math.ceil(text.length / 4) };
  const retryAfter = Math.min(8000, (parseFloat(r.headers.get('retry-after')) || 0) * 1000);
  throw Object.assign(new Error('HTTP ' + r.status), { status: r.status, retryAfter });
}
export async function callAI(system, user) {
  const deadline = Date.now() + 100000;
  const errors = [];
  if (process.env.OPENROUTER_API_KEY) {
    for (const model of OR_MODELS()) {
      if (Date.now() > deadline) break;
      try {
        const r = await aiAttempt('https://openrouter.ai/api/v1/chat/completions',
          { Authorization: 'Bearer ' + process.env.OPENROUTER_API_KEY }, model, system, user, 30000);
        return { ...r, provider: 'openrouter:' + r.model };
      } catch (e) {
        errors.push(model + ' ' + e.message);
        if (e.status === 429 || e.status >= 500) await sleep(e.retryAfter || 1500);
      }
    }
  }
  const pollHeaders = process.env.POLLINATIONS_API_KEY ? { Authorization: 'Bearer ' + process.env.POLLINATIONS_API_KEY } : {};
  for (let i = 0; i < 5 && Date.now() < deadline; i++) {
    const model = i % 2 ? 'openai' : 'openai-fast';
    try {
      const r = await aiAttempt('https://text.pollinations.ai/openai', pollHeaders, model, system, user, 25000);
      return { ...r, provider: 'pollinations:' + r.model };
    } catch (e) {
      errors.push('pollinations/' + model + ' ' + e.message);
      await sleep(e.retryAfter || Math.min(8000, 1200 * 2 ** i));
    }
  }
  throw new Error('AI provider unavailable (' + errors.join('; ').slice(0, 300) + ')');
}
export const AI_PROVIDER = () => process.env.OPENROUTER_API_KEY ? 'openrouter' : 'pollinations';

export async function callAIStream(system,user,onToken){
  const routes=[];
  if(process.env.OPENROUTER_API_KEY) for(const m of OR_MODELS().slice(0,3))
    routes.push({url:'https://openrouter.ai/api/v1/chat/completions',model:m,name:'openrouter',
      headers:{Authorization:'Bearer '+process.env.OPENROUTER_API_KEY}});
  routes.push({url:'https://text.pollinations.ai/openai',model:'openai-fast',name:'pollinations',
    headers:process.env.POLLINATIONS_API_KEY?{Authorization:'Bearer '+process.env.POLLINATIONS_API_KEY}:{}});
  for(const route of routes){
    let emitted=false;
    try{
      const r=await fetch(route.url,{method:'POST',signal:AbortSignal.timeout(40000),
        headers:{'Content-Type':'application/json',...route.headers},
        body:JSON.stringify({model:route.model,stream:true,max_tokens:3000,messages:[
          {role:'system',content:withNaturalStyle(system)},
          {role:'user',content:String(user).slice(0,12000)}]})});
      if(!r.ok||!r.body) throw new Error('stream HTTP '+r.status);
      const reader=r.body.getReader(),dec=new TextDecoder();let buf='',full='';
      while(true){const{done,value}=await reader.read();if(done)break;buf+=dec.decode(value,{stream:true});
        let i;while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);
          if(!line.startsWith('data:'))continue;const data=line.slice(5).trim();if(data==='[DONE]')continue;
          try{const j=JSON.parse(data);const t=j.choices?.[0]?.delta?.content||'';if(t){full+=t;emitted=true;onToken(t);}}catch{}}}
      if(full.trim())return{text:full,provider:route.name+':'+route.model+':stream',
        inputTokens:Math.ceil((system.length+user.length)/4),outputTokens:Math.ceil(full.length/4)};
      throw new Error('empty stream');
    }catch(e){ if(emitted) throw e; /* no tokens yet: safe to try next route */ }
  }
  const ai=await callAI(system,user);
  for(const chunk of ai.text.match(/[\s\S]{1,24}/g)||[]) onToken(chunk);
  return {...ai,provider:ai.provider+':chunked'};
}
