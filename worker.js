export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const secret = 'dichvu-admin-session-2026';
    const enc = new TextEncoder();
    const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), {
      status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
    });
    const cookies = (h = '') => {
      const o = {};
      for (const p of h.split(';')) { const i = p.indexOf('='); if (i > -1) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); }
      return o;
    };
    const getCfg = async () => {
      const raw = env.DATA_KV ? await env.DATA_KV.get('config', 'text') : null;
      return raw ? JSON.parse(raw) : {
        password: 'Dichvu@2026',
        settings: {
          heroTitle: 'THIẾT KẾ WEBSITE MMO',
          heroText: 'Tự động hóa quy trình kiếm tiền online của bạn',
          bannerText: 'GIỚI THIỆU KHÁCH HÀNG MUA CODE NHẬN NGAY 16% - 20% GIÁ TRỊ CỦA CODE ĐÓ!',
        },
      };
    };
    const saveCfg = async (c) => { if (env.DATA_KV) await env.DATA_KV.put('config', JSON.stringify(c)); else env.__cfg = c; };
    const sign = async () => {
      const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const payload = btoa(JSON.stringify({ sub: 'admin', exp: Math.floor(Date.now() / 1000) + 43200 })).replace(/=/g, '');
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
      let bin = ''; for (const b of new Uint8Array(sig)) bin += String.fromCharCode(b);
      return payload + '.' + btoa(bin).replace(/=/g, '');
    };
    const verify = async (token) => {
      if (!token) return false;
      const [p, s] = token.split('.');
      if (!p || !s) return false;
      const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
      const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      if (!(await crypto.subtle.verify('HMAC', key, bytes, enc.encode(p)))) return false;
      try { const d = JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/'))); return d.sub === 'admin' && d.exp > Date.now() / 1000; }
      catch { return false; }
    };
    const isAdmin = () => verify(cookies(request.headers.get('cookie') || '').dv_admin);

    const path = url.pathname;
    if (path === '/api.php' || path === '/api/health' || path === '/api/data' || path.startsWith('/api/admin/')) {
      const action = url.searchParams.get('action') || path.split('/').pop();
      let body = {}; try { body = await request.json(); } catch {}
      if (action === 'health') return json({ ok: true, service: 'dichvu-worker' });
      if (action === 'data') return json({ admin: await isAdmin(), settings: (await getCfg()).settings });
      if (action === 'login' && request.method === 'POST') {
        const cfg = await getCfg();
        if (String(body.username || '').trim() !== 'admin' || String(body.password || '') !== cfg.password) return json({ error: 'Tài khoản hoặc mật khẩu không đúng' }, 401);
        return json({ ok: true, user: 'admin' }, 200, { 'set-cookie': `dv_admin=${await sign()}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200` });
      }
      if (action === 'logout' && request.method === 'POST') return json({ ok: true }, 200, { 'set-cookie': 'dv_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
      if (!(await isAdmin())) return json({ error: 'Chưa đăng nhập quản trị' }, 401);
      if (action === 'session') return json({ ok: true, user: 'admin' });
      if (action === 'section' && request.method === 'POST') {
        const cfg = await getCfg();
        cfg.settings = { ...cfg.settings, ...(body.data || {}) };
        await saveCfg(cfg);
        return json({ ok: true, data: cfg.settings });
      }
      return json({ error: 'Không tìm thấy endpoint' }, 404);
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
};