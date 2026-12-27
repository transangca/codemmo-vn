export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const secret = 'v79-admin-session-secret-2026';
    const encoder = new TextEncoder();

    const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
    });

    const parseCookies = (header = '') => {
      const out = {};
      for (const part of header.split(';')) {
        const i = part.indexOf('=');
        if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
      }
      return out;
    };

    const getConfig = async () => {
      const raw = env.DATA_KV ? await env.DATA_KV.get('config', 'text') : null;
      const cfg = raw ? JSON.parse(raw) : {
        password: 'V79@admin2026',
        settings: {
          siteName: 'V79',
          hotline: '07-17-27',
          bannerText: 'TẤT CẢ 1.1.1.1 THẺ CÀO 1V2 ĐỀ CHƯƠNG LỰC LỚN GIẢM GIÁ',
          jackpot: '2 3 5 0 4 5 7 2',
        },
      };
      return cfg;
    };

    const saveConfig = async (cfg) => {
      if (env.DATA_KV) await env.DATA_KV.put('config', JSON.stringify(cfg));
      else env.__config = cfg;
    };

    const sign = async (user) => {
      const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const payload = btoa(JSON.stringify({ sub: user, exp: Math.floor(Date.now() / 1000) + 43200 })).replace(/=/g, '');
      const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
      let bin = ''; for (const b of new Uint8Array(sig)) bin += String.fromCharCode(b);
      return payload + '.' + btoa(bin).replace(/=/g, '');
    };

    const auth = async (token) => {
      if (!token) return false;
      const [payload, sig] = token.split('.');
      if (!payload || !sig) return false;
      const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
      let bin = atob(sig.replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const ok = await crypto.subtle.verify('HMAC', key, bytes, encoder.encode(payload));
      if (!ok) return false;
      try {
        const data = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
        return data.sub === 'admin' && data.exp > Date.now() / 1000;
      } catch { return false; }
    };

    const isAdmin = async () => auth(parseCookies(request.headers.get('cookie') || '').v79_admin);

    if (path === '/api.php' || path === '/api/health' || path === '/api/data' || path.startsWith('/api/admin/')) {
      const action = url.searchParams.get('action') || path.split('/').pop();
      const method = request.method;
      let body = {};
      try { body = await request.json(); } catch {}

      if (action === 'health') return json({ ok: true, service: 'v79-cmsnt-worker' });
      if (action === 'data') {
        const cfg = await getConfig();
        return json({ admin: await isAdmin(), settings: cfg.settings });
      }
      if (action === 'login' && method === 'POST') {
        const cfg = await getConfig();
        if (String(body.username || '').trim() !== 'admin' || String(body.password || '') !== cfg.password) {
          return json({ error: 'Tài khoản hoặc mật khẩu không đúng' }, 401);
        }
        const token = await sign('admin');
        return json({ ok: true, user: 'admin' }, 200, {
          'set-cookie': `v79_admin=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`,
        });
      }
      if (action === 'logout' && method === 'POST') {
        return json({ ok: true }, 200, { 'set-cookie': 'v79_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
      }
      if (!(await isAdmin())) return json({ error: 'Chưa đăng nhập quản trị' }, 401);
      if (action === 'session') return json({ ok: true, user: 'admin' });
      if (action === 'section' && method === 'POST') {
        const cfg = await getConfig();
        cfg.settings = { ...cfg.settings, ...(body.data || {}) };
        await saveConfig(cfg);
        return json({ ok: true, data: cfg.settings });
      }
      if (action === 'password' && method === 'POST') {
        const cfg = await getConfig();
        if (String(body.newPassword || '').length < 6) return json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự' }, 400);
        if (body.currentPassword && body.currentPassword !== cfg.password) return json({ error: 'Mật khẩu hiện tại không đúng' }, 400);
        cfg.password = String(body.newPassword);
        await saveConfig(cfg);
        return json({ ok: true });
      }
      return json({ error: 'Không tìm thấy endpoint' }, 404);
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
};
