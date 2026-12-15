import { sql, ensureSchema, send, fail, rateLimit, readBody, requireUser, parseSession } from '../lib/core.js';
// Public catalog (no session) is identical for everyone: cache 60s
// in-instance + CDN. Authenticated responses carry mine/favorite and
// are never cached.
let publicCache = null;
export default async function handler(req,res){
 try{ await ensureSchema();
  if(req.method==='GET'){
    const url=new URL(req.url,'http://x'); const slug=url.searchParams.get('slug');
    const sess=parseSession(req);
    const uid=sess?sess.uid:null;
    if(!uid && !slug && publicCache && Date.now()-publicCache.at<60000){
      return send(res,200,{agents:publicCache.rows},null,60);
    }
    const rows= slug? await sql`select slug,name,description,category,icon,capabilities,tools,examples,credits_estimate,published,is_custom,(owner_id=${uid}) as mine,
        exists(select 1 from favorites f where f.user_id=${uid} and f.agent_slug=agents.slug) as favorite,
        (select count(*)::int from tasks t where t.agent_slug=agents.slug and t.status='completed') as runs
        from agents where slug=${slug} and (published=true or owner_id=${uid})`
      : await sql`select slug,name,description,category,icon,capabilities,tools,examples,credits_estimate,published,is_custom,(owner_id=${uid}) as mine,
        exists(select 1 from favorites f where f.user_id=${uid} and f.agent_slug=agents.slug) as favorite,
        (select count(*)::int from tasks t where t.agent_slug=agents.slug and t.status='completed') as runs
        from agents where published=true or owner_id=${uid} order by is_custom,name`;
    if(!uid && !slug){
      publicCache={at:Date.now(),rows};
      return send(res,200,{agents:rows},null,60);
    }
    return send(res,200, slug?{agent:rows[0]||null}:{agents:rows});
  }
  // admin publish/unpublish
  const user=await requireUser(req,res); if(!user)return;
  if(user.role!=='admin') return send(res,403,null,'Admin only');
  const b=await readBody(req);
  await sql`update agents set published=${!!b.published},updated_at=now() where slug=${b.slug}`;
  publicCache=null;
  return send(res,200,{updated:true});
 }catch(e){return fail(res,e)}
}
