import { sql, ensureSchema, send, fail, rateLimit, readBody, requireUser, routeTask, balance, AI_PROVIDER, TRIAL_CREDITS } from '../lib/core.js';
// Health is public and non-personal: cache 15s in-instance + CDN so
// monitors/audits do not invoke the function and DB on every hit.
let healthCache=null;
export default async function handler(req,res){
 try{
  const url=new URL(req.url,'http://x'); const kind=url.searchParams.get('kind');
  if(kind==='health'){
    if(healthCache&&Date.now()-healthCache.at<15000) return send(res,200,healthCache.data,null,15);
    await ensureSchema();
    const r=await sql`select 1 as ok`;
    const data={status:'ok',db:!!r.length,ai_provider:AI_PROVIDER(),inngest:!!(process.env.INNGEST_EVENT_KEY&&process.env.INNGEST_SIGNING_KEY)};
    healthCache={at:Date.now(),data};
    return send(res,200,data,null,15); }
  await ensureSchema();
  if(kind==='waitlist'){
    if(!rateLimit(req,20)) return send(res,429,null,'Too many requests');
    if(req.method==='GET'){ return send(res,200,{joined:false}); }
    const b=await readBody(req); const email=String(b.email||'').trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200) return send(res,400,null,'Valid email required');
    const rows=await sql`insert into waitlist(email,source) values(${email},${String(b.source||'landing').slice(0,40)}) on conflict(email) do nothing returning id,email,created_at`;
    return send(res,201,{joined:true,email}); }
  if(kind==='events'){
    if(req.method!=='POST') return send(res,405,null,'Method not allowed');
    if(!rateLimit(req,60,'events')) return send(res,429,null,'Too many requests');
    const b=await readBody(req);
    const allowed=['page_view','launch_app_click','agent_try_click','example_task_click','contact_submit'];
    // Accept one event or a client-batched {events:[...]} (max 20) so a
    // page view plus clicks cost one function invocation and one insert.
    const list=(Array.isArray(b.events)?b.events:[b]).slice(0,20);
    const rows=[];
    for(const item of list){
      const event=String(item?.event||'');
      if(!allowed.includes(event)) continue;
      const path=String(item.path||'/').slice(0,120);
      const agent=/^[a-z0-9-]{1,60}$/.test(String(item.agent_slug||''))?String(item.agent_slug):null;
      rows.push([event,path.startsWith('/')?path:'/',agent]);
    }
    if(!rows.length) return send(res,400,null,'Unknown event');
    const values=rows.map((_,i)=>`($${i*3+1},$${i*3+2},$${i*3+3})`).join(',');
    await sql.query(`insert into analytics_events(event,path,agent_slug) values ${values}`,rows.flat());
    return send(res,201,{recorded:rows.length}); }
  if(kind==='contact'){
    if(req.method!=='POST') return send(res,405,null,'Method not allowed');
    if(!rateLimit(req,5,'contact')) return send(res,429,null,'Too many requests');
    const b=await readBody(req);
    if(String(b.website||'').trim()) return send(res,201,{received:true});
    const email=String(b.email||'').trim().toLowerCase();
    const topic=['general','support','partnership','security','press'].includes(b.topic)?b.topic:'general';
    const message=String(b.message||'').trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200) return send(res,400,null,'Valid email required');
    if(message.length<10||message.length>3000) return send(res,400,null,'Message must be 10 to 3000 characters');
    await sql`insert into contact_messages(email,topic,message) values(${email},${topic},${message})`;
    return send(res,201,{received:true}); }
  const user=await requireUser(req,res); if(!user)return;
  if(req.method!=='GET'&&!rateLimit(req,30)) return send(res,429,null,'Too many requests');
  if(kind==='route'){ const b=await readBody(req); const input=String(b.input||'').trim();
    if(!input) return send(res,400,null,'Input required'); return send(res,200,routeTask(input)); }
  if(kind==='usage'){ const bal=await balance(user.id);
    const by=await sql`select agent_slug,count(*)::int tasks,coalesce(sum(credits_used),0)::int credits from tasks where user_id=${user.id} group by agent_slug`;
    const ledger=await sql`select kind,credits,note,created_at from usage_ledger where user_id=${user.id} order by created_at desc limit 50`;
    return send(res,200,{balance:bal.bal,trial_credits:TRIAL_CREDITS,total_consumed:bal.consumed,by_agent:by,ledger}); }
  if(kind==='documents'){
    if(req.method==='GET'){ const documents=await sql`select id,name,mime,size,status,created_at from documents where user_id=${user.id} order by created_at desc`; return send(res,200,{documents}); }
    const b=await readBody(req); const name=String(b.name||'document').slice(0,200); const mime=String(b.mime||'');
    if(!/\.(pdf|txt|md|docx|csv)$/i.test(name)) return send(res,400,null,'Only PDF, TXT, MD, DOCX, CSV supported');
    const quota=await sql`select count(*)::int c,coalesce(sum(size),0)::bigint bytes from documents where user_id=${user.id}`;
    if(quota[0].c>=50||Number(quota[0].bytes)>50_000_000) return send(res,409,null,'Document quota reached');
    const buf=Buffer.from(String(b.dataBase64||''),'base64');
    if(/\.pdf$/i.test(name)&&buf.subarray(0,4).toString()!=='%PDF') return send(res,400,null,'Invalid PDF file');
    if(/\.docx$/i.test(name)&&!(buf[0]===0x50&&buf[1]===0x4b)) return send(res,400,null,'Invalid DOCX file');
    if(!buf.length||buf.length>10_000_000) return send(res,400,null,'File empty or over 10MB');
    let text='';
    if(/\.(txt|md|csv)$/i.test(name)) text=buf.toString('utf8');
    else if(/\.pdf$/i.test(name)){ text=(buf.toString('latin1').match(/\(([^()]{2,})\)\s*Tj/g)||[]).map(s=>s.slice(1,s.lastIndexOf(')'))).join(' '); if(!text) text='[PDF text extraction limited: no embedded text found]'; }
    else if(/\.docx$/i.test(name)){ const {inflateRawSync}=await import('node:zlib');
      const idx=buf.indexOf('word/document.xml'); text='[DOCX stored; extraction best effort]';
      try{ // find local header for document.xml
        let off=0; while(off<buf.length-30){ if(buf.readUInt32LE(off)===0x04034b50){ const nlen=buf.readUInt16LE(off+26),elen=buf.readUInt16LE(off+28),csize=buf.readUInt32LE(off+18),method=buf.readUInt16LE(off+8);
          const fname=buf.toString('utf8',off+30,off+30+nlen); const dataStart=off+30+nlen+elen;
          if(fname==='word/document.xml'){ const comp=buf.subarray(dataStart,dataStart+csize); const xml=(method===8?inflateRawSync(comp,{maxOutputLength:5_000_000}):comp).toString('utf8');
            text=xml.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); break; }
          off=dataStart+csize; } else break; }
      }catch{} }
    const rows=await sql`insert into documents(user_id,name,mime,size,content_text,status) values(${user.id},${name},${mime},${buf.length},${text.slice(0,50000)},'ready') returning id,name,mime,size,status,created_at`;
    return send(res,201,{document:rows[0]});
  }
  return send(res,404,null,'Unknown');
 }catch(e){return fail(res,e)}
}
