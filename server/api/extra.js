import { sql, ensureSchema, send, fail, readBody, requireUser, rateLimit, balance, callAI, callAIStream, TOOL_REGISTRY, chargeAtomic, refundCredits, verifyUsdcPayment, isUuid } from '../lib/core.js';
import crypto from 'node:crypto';

const audit = (uid, action, detail) => sql`insert into audit_logs(user_id,action,detail) values(${uid},${action},${String(detail||'').slice(0,300)})`.catch(()=>{});
const cleanTools = t => (Array.isArray(t)?t:[]).filter(x=>TOOL_REGISTRY.includes(x)).slice(0,6);

export default async function handler(req,res){
 try{ await ensureSchema();
  const url=new URL(req.url,'http://x'); const kind=url.searchParams.get('kind');
  const user=await requireUser(req,res); if(!user)return;
  if(!rateLimit(req,60)) return send(res,429,null,'Too many requests');

  if(kind==='favorites'){
    if(req.method==='GET'){ const rows=await sql`select agent_slug from favorites where user_id=${user.id}`; return send(res,200,{favorites:rows.map(r=>r.agent_slug)}); }
    const b=await readBody(req); const slug=String(b.agent_slug||'');
    const ag=await sql`select slug from agents where slug=${slug} and (published=true or owner_id=${user.id})`;
    if(!ag.length) return send(res,404,null,'Agent not found');
    const del=await sql`delete from favorites where user_id=${user.id} and agent_slug=${slug} returning id`;
    if(del.length) return send(res,200,{favorite:false});
    await sql`insert into favorites(user_id,agent_slug) values(${user.id},${slug}) on conflict do nothing`;
    return send(res,200,{favorite:true});
  }

  if(kind==='studio'){
    if(req.method==='GET'){
      const mine=await sql`select slug,name,description,category,icon,capabilities,tools,examples,credits_estimate,published,version,avatar,personality,system_prompt,created_at,updated_at from agents where owner_id=${user.id} order by created_at desc`;
      return send(res,200,{agents:mine,tools:TOOL_REGISTRY});
    }
    const b=await readBody(req);
    if(b.action==='delete'){
      const r=await sql`delete from agents where slug=${b.slug} and owner_id=${user.id} returning slug`;
      if(r.length) await audit(user.id,'studio.delete',b.slug);
      return r.length?send(res,200,{deleted:true}):send(res,404,null,'Agent not found');
    }
    const name=String(b.name||'').trim().slice(0,80);
    if(!name) return send(res,400,null,'Agent name required');
    const fields={description:String(b.description||'').slice(0,500),category:String(b.category||'Custom Agents').slice(0,40),
      icon:String(b.icon||'🤖').slice(0,8),personality:String(b.personality||'').slice(0,300),
      system_prompt:(String(b.system_prompt||'You are a helpful B1 custom agent.').slice(0,3000))+(b.personality?'\nPersonality: '+String(b.personality).slice(0,300):''),
      tools:cleanTools(b.tools),published:!!b.published,
      capabilities:(Array.isArray(b.capabilities)?b.capabilities:[]).map(x=>String(x).slice(0,60)).slice(0,8),
      examples:(Array.isArray(b.examples)?b.examples:[]).map(x=>String(x).slice(0,160)).slice(0,5),
      credits_estimate:Math.max(1,Math.min(25,parseInt(b.credits_estimate)||5))};
    if(b.action==='update'){
      const cur=await sql`select id,version from agents where slug=${b.slug} and owner_id=${user.id}`;
      if(!cur.length) return send(res,404,null,'Agent not found');
      const v=(cur[0].version||1)+1;
      const rows=await sql`update agents set name=${name},description=${fields.description},category=${fields.category},icon=${fields.icon},
        capabilities=${JSON.stringify(fields.capabilities)},tools=${JSON.stringify(fields.tools)},examples=${JSON.stringify(fields.examples)},
        system_prompt=${fields.system_prompt},personality=${fields.personality},credits_estimate=${fields.credits_estimate},
        published=${fields.published},version=${v},updated_at=now() where slug=${b.slug} and owner_id=${user.id}
        returning slug,name,description,category,icon,capabilities,tools,examples,credits_estimate,published,version,personality`;
      await sql`insert into agent_versions(agent_id,version,system_prompt,tools) values(${cur[0].id},${v},${fields.system_prompt},${JSON.stringify(fields.tools)}) on conflict do nothing`;
      await audit(user.id,'studio.update',b.slug+' v'+v);
      return send(res,200,{agent:rows[0]});
    }
    const slug='custom-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)+'-'+crypto.randomBytes(3).toString('hex');
    const rows=await sql`insert into agents(slug,name,description,category,icon,capabilities,tools,examples,system_prompt,personality,model,credits_estimate,published,owner_id,is_custom,version)
      values(${slug},${name},${fields.description},${fields.category},${fields.icon},${JSON.stringify(fields.capabilities)},${JSON.stringify(fields.tools)},
      ${JSON.stringify(fields.examples)},${fields.system_prompt},${fields.personality},'pollinations',${fields.credits_estimate},${fields.published},${user.id},true,1)
      returning slug,name,description,category,icon,capabilities,tools,examples,credits_estimate,published,version,personality`;
    await audit(user.id,'studio.create',slug);
    return send(res,201,{agent:rows[0]});
  }

  if(kind==='chat'){
    if(req.method==='GET'){
      const convs=await sql`select id,title,agent_slug,created_at from conversations where user_id=${user.id} order by created_at desc limit 30`;
      const id=url.searchParams.get('conversation_id');
      let messages=[];
      if(id){ const c=await sql`select id from conversations where id=${id} and user_id=${user.id}`;
        if(!c.length) return send(res,404,null,'Conversation not found');
        messages=await sql`select role,content,created_at from messages where conversation_id=${id} order by created_at`; }
      return send(res,200,{conversations:convs,messages});
    }
    const b=await readBody(req); const message=String(b.message||'').trim().slice(0,8000);
    if(!message) return send(res,400,null,'Message required');
    const slug=String(b.agent_slug||'research-agent');
    const ag=await sql`select * from agents where slug=${slug} and (published=true or owner_id=${user.id})`;
    if(!ag.length) return send(res,404,null,'Agent unavailable');
    const agent=ag[0]; const cost=Math.max(1,Math.min(25,agent.credits_estimate||5));
    try{ await chargeAtomic(user.id,cost,'chat:'+slug); }catch(e){ return send(res,402,null,e.message); }
    let convId=b.conversation_id||null; let history=[];
    if(convId){ const c=await sql`select id from conversations where id=${convId} and user_id=${user.id}`;
      if(!c.length) return send(res,404,null,'Conversation not found');
      history=await sql`select role,content from messages where conversation_id=${convId} order by created_at desc limit 10`;
      history=history.reverse();
    } else {
      const c=await sql`insert into conversations(user_id,title,agent_slug) values(${user.id},${message.slice(0,80)},${slug}) returning id`;
      convId=c[0].id;
    }
    await sql`insert into messages(conversation_id,role,content) values(${convId},'user',${message})`;
    const transcript=history.map(m=>m.role+': '+String(m.content).slice(0,1500)).join('\n');
    if(b.stream){
      res.statusCode=200; res.setHeader('Content-Type','text/event-stream'); res.setHeader('Cache-Control','no-store'); res.setHeader('X-Accel-Buffering','no');
      const emit=(ev,data)=>res.write('event: '+ev+'\ndata: '+JSON.stringify(data)+'\n\n');
      emit('meta',{conversation_id:convId,agent_slug:slug});
      try{
        const ai=await callAIStream(agent.system_prompt||'You are a helpful B1 agent.',(transcript?transcript+'\n':'')+'user: '+message,t=>emit('token',{text:t}));
        await sql`insert into messages(conversation_id,role,content) values(${convId},'assistant',${ai.text})`;
        emit('done',{conversation_id:convId,reply:ai.text,provider:ai.provider,credits_used:cost,input_tokens:ai.inputTokens,output_tokens:ai.outputTokens});
      }catch(e){ await refundCredits(user.id,cost,'chat refund').catch(()=>{}); emit('error',{error:'AI provider unavailable'}); }
      return res.end();
    }
    try{
      const ai=await callAI(agent.system_prompt||'You are a helpful B1 agent.',(transcript?transcript+'\n':'')+'user: '+message);
      await sql`insert into messages(conversation_id,role,content) values(${convId},'assistant',${ai.text})`;
      return send(res,200,{conversation_id:convId,reply:ai.text,provider:ai.provider,credits_used:cost,
        input_tokens:ai.inputTokens,output_tokens:ai.outputTokens});
    }catch(e){ await refundCredits(user.id,cost,'chat refund').catch(()=>{}); return send(res,502,null,'AI provider unavailable'); }
  }


  if(kind==='approvals'){
    if(req.method==='GET'){
      const rows=await sql`select id,action,payload,status,result,created_at,decided_at from approvals where user_id=${user.id} order by created_at desc limit 50`;
      return send(res,200,{approvals:rows,actions:['publish_agent','create_pay_link','run_workflow_note']});
    }
    const b=await readBody(req);
    if(b.action==='request'){
      const act=String(b.request_action||'');
      if(!['publish_agent','create_pay_link'].includes(act)) return send(res,400,null,'Unsupported approval action');
      const payload=(b.payload&&typeof b.payload==='object')?b.payload:{};
      const rows=await sql`insert into approvals(user_id,action,payload,status) values(${user.id},${act},${JSON.stringify(payload)},'pending') returning id,action,payload,status,created_at`;
      await audit(user.id,'approval.request',act);
      return send(res,201,{approval:rows[0]});
    }
    if(b.action==='decide'){
      if(!isUuid(b.id)) return send(res,404,null,'Pending approval not found');
      const rows=await sql`update approvals set result='processing' where id=${b.id} and user_id=${user.id} and status='pending' and result is null returning *`;
      if(!rows.length) return send(res,404,null,'Pending approval not found');
      const ap=rows[0]; const payload=typeof ap.payload==='string'?JSON.parse(ap.payload||'{}'):(ap.payload||{});
      if(!b.approve){
        const r=await sql`update approvals set status='rejected',decided_at=now(),result='Rejected by owner' where id=${ap.id} returning id,status,result`;
        await audit(user.id,'approval.reject',ap.action); return send(res,200,{approval:r[0]});
      }
      let result='';
      try{
        if(ap.action==='publish_agent'){
          const r=await sql`update agents set published=true,updated_at=now() where slug=${String(payload.slug||'')} and owner_id=${user.id} returning slug`;
          if(!r.length) throw new Error('Own agent not found: '+payload.slug);
          result='Published agent '+r[0].slug;
        } else if(ap.action==='create_pay_link'){
          const amount=Number(payload.amount); if(!(amount>0)) throw new Error('Amount must be positive');
          const r=await sql`insert into payment_links(user_id,title,amount,currency,wallet_address,description) values(${user.id},${String(payload.title||'Payment').slice(0,120)},${amount},'USDC',${String(payload.wallet_address||'').slice(0,80)},${String(payload.description||'').slice(0,500)}) returning id`;
          result='Payment link /pay/'+r[0].id;
        } else throw new Error('Unknown action');
      }catch(e){
        const r=await sql`update approvals set status='failed',decided_at=now(),result=${e.message} where id=${ap.id} returning id,status,result`;
        return send(res,200,{approval:r[0]});
      }
      const r=await sql`update approvals set status='approved',decided_at=now(),result=${result} where id=${ap.id} returning id,status,result`;
      await audit(user.id,'approval.approve',ap.action+' '+result);
      return send(res,200,{approval:r[0]});
    }
    return send(res,400,null,'Unknown approvals action');
  }

  if(kind==='plans'){
    if(req.method==='GET'){
      const plans=await sql`select id,name,price_usd,credits,features from plans order by price_usd`;
      const orders=await sql`select id,plan_id,amount_usd,status,tx_hash,payment_link_id,created_at,paid_at from checkout_orders where user_id=${user.id} order by created_at desc limit 20`;
      const sub=await sql`select plan_id,status,created_at from subscriptions where user_id=${user.id} order by created_at desc limit 1`;
      return send(res,200,{plans,orders,subscription:sub[0]||null,current_plan:user.plan_id,treasury_configured:!!process.env.B1_TREASURY_WALLET,
        note:process.env.B1_TREASURY_WALLET?'Pay USDC on Base to the treasury wallet shown at checkout, then submit tx hash to activate.':'Checkout orders are created pending. Set B1_TREASURY_WALLET in Vercel env to accept USDC on Base, or an admin can confirm an order. No card payment provider is connected.'});
    }
    const b=await readBody(req);
    const activate=async(order)=>{
      const claimed=await sql`update checkout_orders set status='paid',paid_at=now() where id=${order.id} and status='pending' returning id`;
      if(!claimed.length) return null;
      const plan=(await sql`select * from plans where id=${order.plan_id}`)[0];
      await sql`insert into subscriptions(user_id,plan_id,status) values(${user.id},${order.plan_id},'active')`;
      await sql`update profiles set plan_id=${order.plan_id} where id=${user.id}`;
      if(plan.credits>0) await sql`insert into usage_ledger(user_id,kind,credits,note) values(${user.id},'release',${plan.credits},${'plan:'+order.plan_id})`;
      await audit(user.id,'plan.activate',order.plan_id+' +'+plan.credits);
      return plan;
    };
    if(b.action==='checkout'){
      const plan=(await sql`select * from plans where id=${String(b.plan_id||'')} and price_usd>0`)[0];
      if(!plan) return send(res,404,null,'Paid plan not found');
      let linkId=null;
      if(process.env.B1_TREASURY_WALLET){
        const l=await sql`insert into payment_links(user_id,title,amount,currency,wallet_address,description) values(${user.id},${'B1 '+plan.name+' plan'},${plan.price_usd},'USDC',${process.env.B1_TREASURY_WALLET},'B1 subscription checkout') returning id`;
        linkId=l[0].id;
      }
      const rows=await sql`insert into checkout_orders(user_id,plan_id,amount_usd,payment_link_id) values(${user.id},${plan.id},${plan.price_usd},${linkId}) returning *`;
      await audit(user.id,'plan.checkout',plan.id);
      return send(res,201,{order:rows[0],pay_url:linkId?'/pay/'+linkId:null,treasury_wallet:process.env.B1_TREASURY_WALLET||null,
        instructions:linkId?'Pay '+plan.price_usd+' USDC on Base via the pay link, then submit the tx hash here to activate '+plan.credits+' internal credits.':'Order pending: B1_TREASURY_WALLET is not configured yet, so payment cannot be collected. An admin can confirm this order after manual payment.'});
    }
    if(b.action==='confirm_tx'){
      const order=(await sql`select * from checkout_orders where id=${b.order_id} and user_id=${user.id} and status='pending'`)[0];
      if(!order) return send(res,404,null,'Pending order not found');
      const tx=String(b.tx_hash||'').trim();
      if(!/^0x[0-9a-fA-F]{64}$/.test(tx)) return send(res,400,null,'Valid Base tx hash required');
      if(!process.env.B1_TREASURY_WALLET) return send(res,409,null,'Treasury wallet not configured; payment cannot be verified');
      const used=await sql`select id from checkout_orders where tx_hash=${tx}`;
      if(used.length) return send(res,409,null,'Tx hash already used');
      const ok=await verifyUsdcPayment(tx,process.env.B1_TREASURY_WALLET,order.amount_usd);
      if(!ok) return send(res,402,null,'No confirmed USDC payment to treasury for this amount found');
      await sql`update checkout_orders set tx_hash=${tx} where id=${order.id} and status='pending'`;
      const plan=await activate(order);
      if(!plan) return send(res,409,null,'Order already activated');
      return send(res,200,{activated:true,plan:plan.id,credits_granted:plan.credits});
    }
    if(b.action==='admin_confirm'){
      if(user.role!=='admin') return send(res,403,null,'Admin only');
      const order=(await sql`select * from checkout_orders where id=${b.order_id} and status='pending'`)[0];
      if(!order) return send(res,404,null,'Pending order not found');
      // activate for the order owner, not the admin
      const claimed=await sql`update checkout_orders set status='paid',paid_at=now() where id=${order.id} and status='pending' returning id`;
      if(!claimed.length) return send(res,409,null,'Order already activated');
      const plan=(await sql`select * from plans where id=${order.plan_id}`)[0];
      await sql`insert into subscriptions(user_id,plan_id,status) values(${order.user_id},${order.plan_id},'active')`;
      await sql`update profiles set plan_id=${order.plan_id} where id=${order.user_id}`;
      if(plan.credits>0) await sql`insert into usage_ledger(user_id,kind,credits,note) values(${order.user_id},'release',${plan.credits},${'plan:'+order.plan_id})`;
      await audit(user.id,'plan.admin_confirm',order.id);
      return send(res,200,{activated:true,plan:plan.id,credits_granted:plan.credits});
    }
    return send(res,400,null,'Unknown plans action');
  }

  if(kind==='token'){
    if(req.method==='GET'){
      const proposals=await sql`select p.id,p.title,p.body,p.status,p.created_at,
        (select count(*)::int from proposal_votes v where v.proposal_id=p.id and v.vote='for') votes_for,
        (select count(*)::int from proposal_votes v where v.proposal_id=p.id and v.vote='against') votes_against,
        (select vote from proposal_votes v where v.proposal_id=p.id and v.user_id=${user.id}) my_vote
        from proposals p order by p.created_at desc limit 50`;
      const locks=await sql`select id,credits,days,status,unlock_at,created_at from credit_locks where user_id=${user.id} order by created_at desc limit 20`;
      return send(res,200,{token:{status:'not_launched',name:'B1 Token',contract_address:null,network:null,
        note:'No B1 token has been launched. There is no contract address, no DAO treasury and no onchain staking yet. Anything claiming otherwise is not official.'},
        dao:{status:'internal_signaling',note:'Proposals and votes below are internal community signaling inside B1, one vote per account. They do not move funds or bind a treasury.'},
        staking:{status:'internal_credit_lock',note:'Locking internal B1 credits is live below. It is not token staking and pays no yield.'},
        proposals,locks,balance:(await balance(user.id)).bal});
    }
    const b=await readBody(req);
    if(b.action==='propose'){
      const title=String(b.title||'').trim().slice(0,140); if(!title) return send(res,400,null,'Proposal title required');
      const rows=await sql`insert into proposals(user_id,title,body) values(${user.id},${title},${String(b.body||'').slice(0,2000)}) returning id,title,body,status,created_at`;
      await audit(user.id,'dao.propose',title); return send(res,201,{proposal:rows[0]});
    }
    if(b.action==='vote'){
      if(!['for','against'].includes(b.vote)) return send(res,400,null,'Vote must be for or against');
      const p=await sql`select id from proposals where id=${b.proposal_id} and status='open'`;
      if(!p.length) return send(res,404,null,'Open proposal not found');
      await sql`insert into proposal_votes(proposal_id,user_id,vote) values(${b.proposal_id},${user.id},${b.vote}) on conflict(proposal_id,user_id) do update set vote=excluded.vote`;
      return send(res,200,{voted:b.vote});
    }
    if(b.action==='lock'){
      const credits=Math.max(1,Math.min(10000,parseInt(b.credits)||0));
      const days=[7,30,90].includes(parseInt(b.days))?parseInt(b.days):30;
      try{ await chargeAtomic(user.id,credits,'credit-lock'); }catch(e){ return send(res,402,null,e.message); }
      const rows=await sql`insert into credit_locks(user_id,credits,days,unlock_at) values(${user.id},${credits},${days},now()+make_interval(days=>${days})) returning *`;
      await audit(user.id,'staking.lock',credits+' for '+days+'d');
      return send(res,201,{lock:rows[0]});
    }
    if(b.action==='unlock'){
      const rows=await sql`select * from credit_locks where id=${b.id} and user_id=${user.id} and status='locked'`;
      if(!rows.length) return send(res,404,null,'Locked position not found');
      if(new Date(rows[0].unlock_at)>new Date()) return send(res,409,null,'Still locked until '+rows[0].unlock_at);
      const claimed=await sql`update credit_locks set status='unlocked' where id=${rows[0].id} and status='locked' returning id`;
      if(!claimed.length) return send(res,409,null,'Already unlocked');
      await sql`insert into usage_ledger(user_id,kind,credits,note) values(${user.id},'release',${rows[0].credits},'credit-unlock')`;
      return send(res,200,{unlocked:rows[0].credits});
    }
    return send(res,400,null,'Unknown token action');
  }

  if(kind==='admin'){
    if(user.role!=='admin') return send(res,403,null,'Admin only');
    if(req.method==='GET'){
      const [users,tasks,failed,credits,agents,logs,events,activation,contact]=await Promise.all([
        sql`select count(*)::int c from profiles`,
        sql`select count(*)::int c from tasks`,
        sql`select id,title,agent_slug,error,created_at from tasks where status='failed' order by created_at desc limit 20`,
        sql`select coalesce(sum(case when kind='settle' then credits else 0 end),0)::int c from usage_ledger`,
        sql`select slug,name,published,is_custom,owner_id from agents order by is_custom,name`,
        sql`select action,detail,created_at from audit_logs order by created_at desc limit 30`,
        sql`select event,count(*)::int c from analytics_events where created_at>now()-interval '7 days' group by event order by c desc`,
        sql`select count(distinct user_id)::int activated,count(*) filter(where status='completed')::int completed,count(*) filter(where status='failed')::int failed_tasks from tasks`,
        sql`select id,email,topic,message,status,created_at from contact_messages order by created_at desc limit 20`]);
      const activatedUsers=await sql`select count(distinct user_id)::int c from tasks where status='completed'`;
      return send(res,200,{users:users[0].c,tasks:tasks[0].c,credits_consumed:credits[0].c,failed,agents,audit:logs,
        metrics:{events_7d:Object.fromEntries(events.map(e=>[e.event,e.c])),activated_users:activatedUsers[0].c,
          activation_rate:users[0].c?Math.round(activatedUsers[0].c/users[0].c*1000)/10:0,
          completed_tasks:activation[0].completed,failed_tasks:activation[0].failed_tasks,
          contact_new:contact.filter(m=>m.status==='new').length},contact});
    }
    const b=await readBody(req);
    if(b.action==='publish'){ await sql`update agents set published=${!!b.published},updated_at=now() where slug=${b.slug}`;
      await audit(user.id,'admin.publish',b.slug+'='+!!b.published); return send(res,200,{updated:true}); }
    if(b.action==='grant'){ const amt=Math.max(1,Math.min(10000,parseInt(b.credits)||0));
      const t=await sql`select id from profiles where email=${String(b.email||'')}`;
      if(!t.length) return send(res,404,null,'User not found');
      // grant kind is unique-once per user; use release as admin top-up credit
      await sql`insert into usage_ledger(user_id,kind,credits,note) values(${t[0].id},'release',${amt},'Admin top-up')`;
      await audit(user.id,'admin.grant',b.email+' +'+amt); return send(res,200,{granted:amt}); }
    if(b.action==='role'){ const r=await sql`update profiles set role=${b.role==='admin'?'admin':'user'} where email=${String(b.email||'')} returning email,role`;
      if(!r.length) return send(res,404,null,'User not found');
      await audit(user.id,'admin.role',b.email+'='+r[0].role); return send(res,200,{user:r[0]}); }
    return send(res,400,null,'Unknown admin action');
  }
  return send(res,404,null,'Unknown');
 }catch(e){ return fail(res,e); }
}
