import { sql, ensureSchema, send, fail, readBody, requireUser, balance, callAI, calculate, webSearch, routeTask, AGENTS, chargeAtomic, refundCredits, verifyUsdcPayment, safeHttpGet, isUuid, rateLimit } from '../lib/core.js';
import crypto from 'node:crypto';
const hash=k=>crypto.createHash('sha256').update(k).digest('hex');
const charge=(userId,credits,note)=>chargeAtomic(userId,credits,note);
async function runCompute(user,kind,input){
 const credits=kind==='benchmark'||kind==='embedding'?1:kind==='batch'?5:3;
 if(!['inference','embedding','benchmark','batch'].includes(kind)) throw new Error('Unknown compute kind');
 await charge(user.id,credits,'metal:'+kind);
 try{ return await runComputeInner(user,kind,input,credits); }
 catch(e){ await refundCredits(user.id,credits,'metal refund:'+kind).catch(()=>{}); throw e; }
}
async function runComputeInner(user,kind,input,credits){
 const t0=Date.now(); let result='',metrics={};
 if(kind==='inference'){ const r=await callAI('You are B1 Metal inference. Answer concisely.',input); result=r.text; metrics={provider:r.provider,input_tokens:r.inputTokens,output_tokens:r.outputTokens}; }
 else if(kind==='embedding'){ const words=input.toLowerCase().match(/[a-z0-9]+/g)||[]; const vec=Array(16).fill(0); for(const w of words){const h=crypto.createHash('sha256').update(w).digest(); for(let i=0;i<16;i++)vec[i]+=h[i]/255;} const n=Math.hypot(...vec)||1; result=JSON.stringify(vec.map(v=>+(v/n).toFixed(4))); metrics={dimensions:16,tokens:words.length}; }
 else if(kind==='benchmark'){ const N=180,a=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>Math.sin(i+j))); let s=0; for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++)s+=a[i][k]*a[k][j]; result='Matrix multiply '+N+'x'+N+' checksum '+s.toFixed(2); metrics={size:N,flops:2*N**3}; }
 else if(kind==='batch'){ const lines=input.split('\n').filter(Boolean).slice(0,20); const outs=[]; for(const l of lines){const r=await callAI('Summarize in one sentence.',l); outs.push(r.text);} result=outs.join('\n'); metrics={items:lines.length}; }
 else throw new Error('Unknown compute kind');
 metrics.ms=Date.now()-t0;
 const rows=await sql`insert into compute_jobs(user_id,kind,input,result,metrics,credits_used) values(${user.id},${kind},${input.slice(0,4000)},${result.slice(0,8000)},${JSON.stringify(metrics)},${credits}) returning *`;
 return rows[0];
}
async function runWorkflow(wf,user){
 await charge(user.id,2,'workflow:'+wf.name);
 try{ return await runWorkflowInner(wf,user); }
 catch(e){ await refundCredits(user.id,2,'workflow refund:'+wf.name).catch(()=>{}); throw e; }
}
async function runWorkflowInner(wf,user){
 const steps=Array.isArray(wf.steps)?wf.steps:JSON.parse(wf.steps||'[]');
 const run=(await sql`insert into workflow_runs(workflow_id,user_id,status) values(${wf.id},${user.id},'running') returning *`)[0];
 const out=[]; let prev=''; let skipNext=false;
 try{
  for(const s of steps.slice(0,10)){
   const input=String(s.input||'').replaceAll('{{prev}}',prev);
   let r='';
   if(skipNext){ skipNext=false; out.push({type:s.type,output:'[skipped by condition]'}); continue; }
   if(s.type==='condition'){ const m=input.match(/^contains:(.+)$/i);
     const ok=m?prev.toLowerCase().includes(m[1].trim().toLowerCase()):!!prev;
     if(!ok) skipNext=true; r=prev; out.push({type:'condition',output:ok?'true':'false (next step skipped)'}); continue; }
   if(s.type==='agent'){ const ag=await sql`select * from agents where slug=${String(s.agent_slug||'research-agent')} and (published=true or owner_id=${user.id})`;
     if(!ag.length) throw new Error('Agent unavailable: '+s.agent_slug);
     const a=await callAI(ag[0].system_prompt||'You are a B1 agent.',input); r=a.text; }
   else if(s.type==='calculator') r=String(calculate(input));
   else if(s.type==='web_search'){ const res=await webSearch(input); r=res.map(x=>x.title+': '+x.snippet).join('\n')||'No results'; }
   else if(s.type==='http_get'){ r=await safeHttpGet(input.trim()); }
   else if(s.type==='ai'){ const a=await callAI('You are a B1 workflow step. Be concise.',input); r=a.text; }
   else if(s.type==='text') r=input;
   else throw new Error('Unknown step '+s.type);
   out.push({type:s.type,output:r.slice(0,4000)}); prev=r;
  }
  await sql`update workflow_runs set status='completed',output=${JSON.stringify(out)},finished_at=now() where id=${run.id}`;
  return {...run,status:'completed',output:out};
 }catch(e){ await sql`update workflow_runs set status='failed',output=${JSON.stringify(out)},error=${e.message},finished_at=now() where id=${run.id}`; throw e; }
}
export default async function handler(req,res){
 try{ await ensureSchema(); const url=new URL(req.url,'http://x'); const kind=url.searchParams.get('kind');
  if(kind==='cron'){
   const cs=process.env.CRON_SECRET||''; const auth=String(req.headers.authorization||'');
   const okCron=cs.length>=16&&auth.length===cs.length+7&&crypto.timingSafeEqual(Buffer.from(auth),Buffer.from('Bearer '+cs));
   if(!okCron) return send(res,401,null,'Unauthorized');
   const due=await sql`select * from workflows where schedule_minutes is not null and (next_run_at is null or next_run_at<=now()) limit 10`;
   let ran=0;
   for(const wf of due){ const u=(await sql`select id,email,name,role from profiles where id=${wf.user_id}`)[0];
     try{ await runWorkflow(wf,u); ran++; }catch{}
     await sql`update workflows set next_run_at=now()+make_interval(mins=>schedule_minutes) where id=${wf.id}`; }
   return send(res,200,{due:due.length,ran});
  }
  // public payment link view + submit tx
  if(kind==='paylink'){ if(!rateLimit(req,30)) return send(res,429,null,'Too many requests'); const id=url.searchParams.get('id'); if(!isUuid(id)) return send(res,404,null,'Payment link not found');
   const rows=await sql`select id,title,amount,currency,wallet_address,description,active,created_at from payment_links where id=${id} and active=true`;
   if(!rows.length) return send(res,404,null,'Payment link not found');
   if(req.method==='GET') return send(res,200,{link:rows[0]});
   const b=await readBody(req); const tx=String(b.tx_hash||'').trim();
   if(!/^0x[0-9a-fA-F]{64}$/.test(tx)) return send(res,400,null,'Valid tx hash required');
   const link=rows[0];
   const verified=await verifyUsdcPayment(tx,link.wallet_address,link.amount);
   const status=verified?'confirmed':'pending';
   const p=await sql`insert into payments(link_id,payer,tx_hash,status) values(${id},${String(b.payer||'').slice(0,120)},${tx},${status})
     on conflict(tx_hash) do update set status=case when payments.link_id=excluded.link_id then excluded.status else payments.status end
     returning id,link_id,status,created_at`;
   if(p[0].link_id!==id) return send(res,409,null,'Tx hash already used for another payment');
   return send(res,201,{payment:p[0]});
  }
  if(kind==='profile'){ const handle=url.searchParams.get('handle');
   const rows=await sql`select name,handle,bio,created_at from profiles where handle=${handle}`;
   return rows.length?send(res,200,{profile:rows[0]}):send(res,404,null,'Profile not found');
  }
  if(kind==='webhook'){ if(req.method!=='POST') return send(res,405,null,'POST only');
   if(!rateLimit(req,10)) return send(res,429,null,'Too many requests');
   const token=String(req.headers['x-b1-webhook-token']||url.searchParams.get('token')||'');
   if(token.length<16) return send(res,404,null,'Workflow not found');
   const rows=await sql`select * from workflows where webhook_token=${hash(token)} or webhook_token=${token}`;
   if(!rows.length) return send(res,404,null,'Workflow not found');
   const user=(await sql`select id,email,name,role from profiles where id=${rows[0].user_id}`)[0];
   const run=await runWorkflow(rows[0],user); return send(res,200,{run});
  }
  // API key auth for v1
  if(kind==='v1'){ if(!rateLimit(req,60)) return send(res,429,null,'Too many requests');
   const key=req.headers['x-api-key']||''; if(!key) return send(res,401,null,'x-api-key required');
   const rows=await sql`select k.*,p.email,p.name,p.role from api_keys k join profiles p on p.id=k.user_id where k.key_hash=${hash(key)} and k.revoked=false`;
   if(!rows.length) return send(res,401,null,'Invalid API key');
   const user={id:rows[0].user_id,email:rows[0].email,name:rows[0].name,role:rows[0].role};
   await sql`update api_keys set last_used_at=now() where id=${rows[0].id}`;
   const action=url.searchParams.get('action');
   if(action==='agents') return send(res,200,{agents:AGENTS.map(a=>({slug:a.slug,name:a.name,description:a.description,tools:a.tools}))});
   const b=await readBody(req);
   if(action==='route') return send(res,200,routeTask(String(b.input||'')));
   if(action==='compute'){ const job=await runCompute(user,String(b.kind||'inference'),String(b.input||'')); return send(res,201,{job}); }
   if(action==='balance') return send(res,200,await balance(user.id));
   return send(res,404,null,'Unknown v1 action');
  }
  const user=await requireUser(req,res); if(!user)return;
  if(req.method!=='GET'&&!rateLimit(req,60)) return send(res,429,null,'Too many requests');
  if(kind==='metal'){
   if(req.method==='GET'){ const jobs=await sql`select * from compute_jobs where user_id=${user.id} order by created_at desc limit 30`; return send(res,200,{jobs,clusters:[{id:'b1-metal-1',gpu:'Shared inference pool',status:'online',region:'global'}]}); }
   const b=await readBody(req); const job=await runCompute(user,String(b.kind||'inference'),String(b.input||'').trim()||'Hello B1'); return send(res,201,{job});
  }
  if(kind==='workflows'){
   if(req.method==='GET'){ const workflows=(await sql`select * from workflows where user_id=${user.id} order by created_at desc`).map(w=>({...w,webhook_token:undefined})); const runs=await sql`select * from workflow_runs where user_id=${user.id} order by created_at desc limit 20`; return send(res,200,{workflows,runs}); }
   const b=await readBody(req);
   if(b.action==='run'){ const rows=await sql`select * from workflows where id=${b.id} and user_id=${user.id}`; if(!rows.length)return send(res,404,null,'Not found'); const run=await runWorkflow(rows[0],user); return send(res,200,{run}); }
   if(b.action==='delete'){ await sql`delete from workflows where id=${b.id} and user_id=${user.id}`; return send(res,200,{deleted:true}); }
   const name=String(b.name||'Workflow').slice(0,120); const steps=Array.isArray(b.steps)?b.steps.slice(0,10):[];
   if(!steps.length) return send(res,400,null,'At least one step required');
   const token=crypto.randomBytes(24).toString('hex');
   const sched=b.schedule_minutes?Math.max(60,parseInt(b.schedule_minutes)):null;
   const rows=await sql`insert into workflows(user_id,name,steps,webhook_token,schedule_minutes,next_run_at) values(${user.id},${name},${JSON.stringify(steps)},${hash(token)},${sched},${sched?new Date(Date.now()+sched*60000).toISOString():null}) returning *`;
   return send(res,201,{workflow:{...rows[0],webhook_token:token}});
  }
  if(kind==='pay'){
   if(req.method==='GET'){ const links=await sql`select l.*,(select count(*)::int from payments p where p.link_id=l.id) payments,(select count(*)::int from payments p where p.link_id=l.id and p.status='confirmed') confirmed from payment_links l where l.user_id=${user.id} order by l.created_at desc`; return send(res,200,{links}); }
   const b=await readBody(req);
   if(b.action==='toggle'){ await sql`update payment_links set active=${!!b.active} where id=${b.id} and user_id=${user.id}`; return send(res,200,{updated:true}); }
   const amount=Number(b.amount); if(!(amount>0)) return send(res,400,null,'Amount must be positive');
   const rows=await sql`insert into payment_links(user_id,title,amount,currency,wallet_address,description) values(${user.id},${String(b.title||'Payment').slice(0,120)},${amount},${String(b.currency||'USDC').slice(0,12)},${String(b.wallet_address||'').slice(0,80)},${String(b.description||'').slice(0,500)}) returning *`;
   return send(res,201,{link:rows[0],url:'/pay/'+rows[0].id});
  }
  if(kind==='keys'){
   if(req.method==='GET'){ const keys=await sql`select id,name,prefix,revoked,created_at,last_used_at from api_keys where user_id=${user.id} order by created_at desc`; return send(res,200,{keys}); }
   const b=await readBody(req);
   if(b.action==='revoke'){ await sql`update api_keys set revoked=true where id=${b.id} and user_id=${user.id}`; return send(res,200,{revoked:true}); }
   const kc=await sql`select count(*)::int c from api_keys where user_id=${user.id} and revoked=false`; if(kc[0].c>=10) return send(res,409,null,'API key limit reached (10)');
   const raw='b1_'+crypto.randomBytes(24).toString('hex');
   const rows=await sql`insert into api_keys(user_id,name,key_hash,prefix) values(${user.id},${String(b.name||'API key').slice(0,80)},${hash(raw)},${raw.slice(0,10)}) returning id,name,prefix,created_at`;
   return send(res,201,{key:rows[0],api_key:raw});
  }
  if(kind==='myprofile'){
   if(req.method==='GET'){ const rows=await sql`select name,email,handle,bio,created_at from profiles where id=${user.id}`; return send(res,200,{profile:rows[0]}); }
   const b=await readBody(req); const handle=String(b.handle||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,32);
   if(handle && handle.length<3) return send(res,400,null,'Handle too short');
   try{ const rows=await sql`update profiles set handle=${handle||null},bio=${String(b.bio||'').slice(0,300)},name=coalesce(nullif(${String(b.name||'')},''),name) where id=${user.id} returning name,email,handle,bio`; return send(res,200,{profile:rows[0]}); }
   catch(e){ return send(res,409,null,'Handle already taken'); }
  }
  return send(res,404,null,'Unknown');
 }catch(e){ return fail(res,e); }
}
