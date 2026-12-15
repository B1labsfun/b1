import { sql, ensureSchema, hashPassword, verifyPassword, signSession, sessionCookie, parseSession, send, readBody, rateLimit, fail, TRIAL_CREDITS } from '../lib/core.js';
export default async function handler(req, res) {
  try {
    await ensureSchema();
    if (req.method === 'GET') {
      const s = parseSession(req);
      if (!s) return send(res, 200, { user: null });
      const rows = await sql`select id,email,name,role,plan_id,created_at from profiles where id=${s.uid}`;
      return send(res, 200, { user: rows[0] || null });
    }
    const b = await readBody(req);
    const authLimit = b.action === 'register' ? 5 : b.action === 'login' ? 10 : 30;
    if (!rateLimit(req, authLimit, 'auth:' + String(b.action || 'other'))) return send(res, 429, null, 'Too many requests. Wait a minute and try again.');
    if (String(b.company || '').trim()) return send(res, 400, null, 'Could not create account');
    if (b.action === 'logout') { res.setHeader('Set-Cookie', 'b1_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax; Secure'); return send(res, 200, { loggedOut: true }); }
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 400, null, 'Valid email required');
    if (password.length < 8) return send(res, 400, null, 'Password must be at least 8 characters');
    if (b.action === 'register') {
      const domain = email.split('@')[1] || '';
      const disposable = ['mailinator.com','guerrillamail.com','10minutemail.com','temp-mail.org','yopmail.com','throwaway.email','sharklasers.com','getnada.com'];
      if (disposable.includes(domain)) return send(res, 400, null, 'Use a permanent email address for trial credits');
      const role = 'user'; // admin is never granted at register (unverified email); promote via admin/DB only
      let user;
      try {
        const rows = await sql`insert into profiles(email,name,password_hash,role) values(${email},${String(b.name || '').slice(0, 80)},${hashPassword(password)},${role}) returning id,email,name,role,plan_id,created_at`;
        user = rows[0];
      } catch (e) { if (String(e.message).includes('unique')) return send(res, 409, null, 'Email already registered'); throw e; }
      await sql`insert into subscriptions(user_id,plan_id,status) values(${user.id},'free_trial','trialing')`;
      await sql`insert into usage_ledger(user_id,kind,credits,note) values(${user.id},'grant',${TRIAL_CREDITS},'Free trial grant') on conflict do nothing`;
      res.setHeader('Set-Cookie', sessionCookie(signSession(user)));
      return send(res, 201, { user });
    }
    if (b.action === 'login') {
      const rows = await sql`select * from profiles where email=${email}`;
      if (!rows.length) { verifyPassword(password,'00:'+'00'.repeat(64)); return send(res,401,null,'Invalid email or password'); }
      if (!verifyPassword(password, rows[0].password_hash)) return send(res, 401, null, 'Invalid email or password');
      const { password_hash, ...user } = rows[0];
      res.setHeader('Set-Cookie', sessionCookie(signSession(user)));
      return send(res, 200, { user });
    }
    return send(res, 400, null, 'Unknown action');
  } catch (e) { return fail(res,e); }
}
