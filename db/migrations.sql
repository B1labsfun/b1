-- B1 Autonomous AI Agent Platform — PostgreSQL schema (Neon)
-- Applied idempotently by lib/db.js ensureSchema(); this file is the canonical migration.
create extension if not exists pgcrypto;
create table if not exists plans(id text primary key,name text not null,trial_credits int not null default 100,created_at timestamptz default now());
create table if not exists profiles(id uuid primary key default gen_random_uuid(),email text unique not null,name text,password_hash text not null,role text not null default 'user' check(role in('user','admin')),plan_id text references plans(id) default 'free_trial',created_at timestamptz default now(),updated_at timestamptz default now());
create table if not exists subscriptions(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,plan_id text references plans(id),status text default 'trialing',created_at timestamptz default now());
create table if not exists usage_ledger(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,task_id uuid,kind text not null check(kind in('grant','reserve','settle','release')),credits int not null,note text,created_at timestamptz default now());
create unique index if not exists usage_grant_once on usage_ledger(user_id) where kind='grant';
create table if not exists agents(id uuid primary key default gen_random_uuid(),slug text unique not null,name text not null,description text,category text,icon text,capabilities jsonb default '[]',tools jsonb default '[]',examples jsonb default '[]',system_prompt text,model text,credits_estimate int default 5,published boolean default true,created_at timestamptz default now(),updated_at timestamptz default now());
create table if not exists agent_versions(id uuid primary key default gen_random_uuid(),agent_id uuid references agents(id) on delete cascade,version int not null,system_prompt text,tools jsonb,created_at timestamptz default now(),unique(agent_id,version));
create table if not exists conversations(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,title text,created_at timestamptz default now());
create table if not exists messages(id uuid primary key default gen_random_uuid(),conversation_id uuid references conversations(id) on delete cascade,role text,content text,created_at timestamptz default now());
create table if not exists tasks(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,agent_id uuid references agents(id),agent_slug text,conversation_id uuid references conversations(id),title text,input text,status text not null default 'queued' check(status in('queued','running','awaiting_approval','completed','failed','cancelled','expired')),result text,error text,credits_reserved int default 0,credits_used int default 0,input_tokens int default 0,output_tokens int default 0,provider text,document_id uuid,idempotency_key text,created_at timestamptz default now(),updated_at timestamptz default now(),finished_at timestamptz);
create unique index if not exists tasks_idem on tasks(user_id,idempotency_key) where idempotency_key is not null;
create table if not exists task_steps(id uuid primary key default gen_random_uuid(),task_id uuid references tasks(id) on delete cascade,step text,status text,detail text,created_at timestamptz default now());
create table if not exists tool_permissions(id uuid primary key default gen_random_uuid(),agent_slug text,tool text,allowed boolean default true,unique(agent_slug,tool));
create table if not exists approvals(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,task_id uuid references tasks(id) on delete cascade,action text,status text default 'pending',created_at timestamptz default now());
create table if not exists documents(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,name text,mime text,size int,content_text text,status text default 'ready',created_at timestamptz default now());
create table if not exists feedback(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,task_id uuid references tasks(id) on delete cascade,rating int check(rating in(-1,1)),comment text,created_at timestamptz default now());
create index if not exists tasks_user_idx on tasks(user_id,created_at desc);
create index if not exists ledger_user_idx on usage_ledger(user_id,created_at desc);
create index if not exists docs_user_idx on documents(user_id,created_at desc);
-- Ownership is enforced server-side on every query (user_id = session user).
-- RLS note: the app connects with a single DB role via serverless functions and
-- never exposes DB credentials to clients; policies below document intent and
-- take effect if a per-user role is introduced.
alter table profiles enable row level security;
alter table tasks enable row level security;
alter table documents enable row level security;
alter table usage_ledger enable row level security;
create table if not exists compute_jobs(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,kind text not null,input text,status text default 'completed',result text,metrics jsonb default '{}',credits_used int default 0,created_at timestamptz default now());
create table if not exists workflows(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,name text not null,steps jsonb not null default '[]',webhook_token text unique,created_at timestamptz default now());
create table if not exists workflow_runs(id uuid primary key default gen_random_uuid(),workflow_id uuid references workflows(id) on delete cascade,user_id uuid,status text,output jsonb default '[]',error text,created_at timestamptz default now(),finished_at timestamptz);
create table if not exists payment_links(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,title text not null,amount numeric not null,currency text default 'USDC',wallet_address text,description text,active boolean default true,created_at timestamptz default now());
create table if not exists payments(id uuid primary key default gen_random_uuid(),link_id uuid references payment_links(id) on delete cascade,payer text,tx_hash text unique,status text default 'pending',created_at timestamptz default now());
create table if not exists api_keys(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,name text,key_hash text unique not null,prefix text,revoked boolean default false,created_at timestamptz default now(),last_used_at timestamptz);
alter table profiles add column if not exists handle text unique;
alter table profiles add column if not exists bio text;
create index if not exists compute_user_idx on compute_jobs(user_id,created_at desc);
create index if not exists wf_user_idx on workflows(user_id,created_at desc);
create index if not exists paylink_user_idx on payment_links(user_id,created_at desc);
alter table agents add column if not exists owner_id uuid references profiles(id) on delete cascade;
alter table agents add column if not exists is_custom boolean default false;
alter table agents add column if not exists version int default 1;
alter table agents add column if not exists avatar text;
alter table agents add column if not exists personality text;
create table if not exists favorites(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,agent_slug text not null,created_at timestamptz default now(),unique(user_id,agent_slug));
create table if not exists audit_logs(id uuid primary key default gen_random_uuid(),user_id uuid,action text,detail text,created_at timestamptz default now());
alter table conversations add column if not exists agent_slug text;
create index if not exists fav_user_idx on favorites(user_id);
create index if not exists agents_owner_idx on agents(owner_id);
alter table workflows add column if not exists schedule_minutes int;
alter table workflows add column if not exists next_run_at timestamptz;
alter table plans add column if not exists price_usd numeric default 0;
alter table plans add column if not exists credits int default 0;
alter table plans add column if not exists features jsonb default '[]';
alter table approvals add column if not exists payload jsonb default '{}';
alter table approvals add column if not exists result text;
alter table approvals add column if not exists decided_at timestamptz;
create table if not exists checkout_orders(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,plan_id text references plans(id),amount_usd numeric,status text default 'pending',tx_hash text unique,payment_link_id uuid,created_at timestamptz default now(),paid_at timestamptz);
create table if not exists proposals(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,title text not null,body text,status text default 'open',created_at timestamptz default now());
create table if not exists proposal_votes(id uuid primary key default gen_random_uuid(),proposal_id uuid references proposals(id) on delete cascade,user_id uuid references profiles(id) on delete cascade,vote text check(vote in('for','against')),created_at timestamptz default now(),unique(proposal_id,user_id));
create table if not exists credit_locks(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id) on delete cascade,credits int not null,days int not null,status text default 'locked',unlock_at timestamptz,created_at timestamptz default now());

create table if not exists waitlist(id uuid primary key default gen_random_uuid(),email text unique not null,source text default 'landing',created_at timestamptz default now());
create unique index if not exists ledger_task_settle_once on usage_ledger(task_id) where task_id is not null and kind='settle';
create unique index if not exists ledger_task_release_once on usage_ledger(task_id) where task_id is not null and kind='release';
create table if not exists analytics_events(id uuid primary key default gen_random_uuid(),event text not null,path text,agent_slug text,created_at timestamptz default now());
create index if not exists analytics_events_idx on analytics_events(event,created_at desc);
create table if not exists contact_messages(id uuid primary key default gen_random_uuid(),email text not null,topic text not null default 'general',message text not null,status text not null default 'new',created_at timestamptz default now());
create index if not exists contact_messages_idx on contact_messages(status,created_at desc);
