/**
 * CODEMMO.VN — Cloudflare Worker / Node.js Admin API
 * PBKDF2-SHA256 · TOTP 2FA (RFC 6238) · HMAC signed session · rate-limit · audit logs
 * Mặc định: admin / Codemmo@2026
 */
const DEFAULT_CFG = {
  passwordSalt: 'codemmo-default-salt-change-me',
  passwordHash: '',
  totpSecret: null,
  passwordChanged: false,
  settings: {
    siteName: 'CODEMMO.VN',
    heroTitle: 'THIẾT KẾ WEBSITE MMO',
    heroText: 'Tự động hóa quy trình kiếm tiền online của bạn',
    bannerText: 'GIỚI THIỆU KHÁCH HÀNG MUA CODE NHẬN NGAY 16% - 20% GIÁ TRỊ CỦA CODE ĐÓ!',
  },
  sessions: [],
  logs: [],
  attempts: {},
  pending2fa: {},
  setupSecrets: {},
};

const enc = new TextEncoder();
const dec = new TextDecoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64url = (str) => btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (str) => atob(str.replace(/-/g, '+').replace(/_/g, '/'));

function b32enc(bytes) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '', out = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  for (let i = 0; i < bits.length; i += 5) out += A[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return out;
}
function b32dec(str) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '', out = [];
  for (const c of (str || '').toUpperCase()) {
    const i = A.indexOf(c); if (i < 0) continue;
    bits += i.toString(2).padStart(5, '0');
    if (bits.length >= 8) { out.push(parseInt(bits.slice(0, 8), 2)); bits = bits.slice(8); }
  }
  return new Uint8Array(out);
}
async function hmacHex(salt, data) {
  const k = await crypto.subtle.importKey('raw', enc.encode(salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
async function pbkdf2(password, salt, iterations = 100000) {
  const k = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations, hash: 'SHA-256' }, k, 512));
}
async function totp(secretB32, counter) {
  const msg = new Uint8Array(8);
  new DataView(msg.buffer).setUint32(4, counter);
  const k = await crypto.subtle.importKey('raw', b32dec(secretB32), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, msg));
  const off = h[19] & 0x0f;
  const num = (((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3]) % 1000000;
  return String(num).padStart(6, '0');
}
async function totpOk(secret, code, skew = 1) {
  if (!/^\d{6}$/.test(String(code || ''))) return false;
  const c = Math.floor(Date.now() / 30000);
  for (let i = -skew; i <= skew; i++) if (await totp(secret, c + i) === code) return true;
  return false;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
    });

    const loadCfg = async () => {
      let raw = null;
      if (env && env.DATA_KV) {
        try { raw = await env.DATA_KV.get('config', 'text'); } catch { raw = null; }
      } else if (globalThis.__cmCfg) {
        raw = globalThis.__cmCfg;
      }
      let c = null;
      if (typeof raw === 'string') { try { c = JSON.parse(raw); } catch { c = null; } }
      else if (raw && typeof raw === 'object') c = raw;
      if (!c || typeof c !== 'object') {
        c = { ...DEFAULT_CFG, settings: { ...DEFAULT_CFG.settings }, sessions: [], logs: [], attempts: {}, pending2fa: {}, setupSecrets: {} };
      }
      c.settings = { ...DEFAULT_CFG.settings, ...(c.settings || {}) };
      c.sessions = c.sessions || []; c.logs = c.logs || []; c.attempts = c.attempts || {};
      c.pending2fa = c.pending2fa || {}; c.setupSecrets = c.setupSecrets || {};
      if (!c.passwordHash) c.passwordHash = await pbkdf2('Codemmo@2026', c.passwordSalt);
      return c;
    };
    const saveCfg = async (c) => {
      if (env && env.DATA_KV) await env.DATA_KV.put('config', JSON.stringify(c));
      globalThis.__cmCfg = JSON.parse(JSON.stringify(c));
    };
    const addLog = (c, event, ok, detail = '', ip = '') => {
      c.logs.push({ time: new Date().toISOString(), event, ok, detail, ip });
      c.logs = c.logs.slice(-80);
    };
    const ipOf = (r) => r.headers.get('cf-connecting-ip') || r.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const checkRate = async (c, key, ip, max = 8, window = 300) => {
      const now = Date.now();
      c.attempts[key] = (c.attempts[key] || []).filter((t) => now - t < window * 1000);
      if (c.attempts[key].length >= max) {
        addLog(c, 'RATE_LIMIT', false, key, ip); await saveCfg(c);
        return json({ error: 'Quá nhiều lần thử. Vui lòng đợi 5 phút.' }, 429);
      }
      c.attempts[key].push(now);
      return null;
    };
    const cookieTok = (r) => String(r.headers.get('cookie') || '')
      .split(';').map((x) => x.trim()).find((x) => x.startsWith('cm_session='))?.slice(11) || '';
    const sessionOf = async (c, r) => {
      const tok = cookieTok(r);
      if (!tok.includes('.')) return null;
      const [p, sig] = tok.split('.');
      if (!sig || sig !== await hmacHex(c.passwordSalt, p)) return null;
      try {
        const d = JSON.parse(unb64url(p));
        if (d.sub !== 'admin' || d.exp * 1000 < Date.now()) return null;
        return c.sessions.find((x) => x.id === d.sid) || null;
      } catch { return null; }
    };
    const issue = async (c, ip) => {
      const id = toHex(crypto.getRandomValues(new Uint8Array(16)));
      const now = Math.floor(Date.now() / 1000), exp = now + 43200;
      const p = b64url(JSON.stringify({ sid: id, sub: 'admin', iat: now, exp }));
      const token = p + '.' + await hmacHex(c.passwordSalt, p);
      c.sessions = c.sessions.filter((x) => x.expires * 1000 > Date.now());
      c.sessions.push({ id, ip, created: now, expires: exp });
      return { id, token };
    };
    const cookieHeader = (s, clear = false) =>
      `cm_session=${clear ? '' : s.token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${clear ? 0 : 43200}${url.protocol === 'https:' ? '; Secure' : ''}`;

    const path = url.pathname, action = url.searchParams.get('action') || path.split('/').pop();
    if (path === '/api.php' || path.startsWith('/api/')) {
      const c = await loadCfg();
      const ip = ipOf(request);
      let body = {}; try { body = await request.json(); } catch {}
      const method = request.method;

      if (action === 'health') return json({ ok: true, service: 'codemmo-worker' });
      if (action === 'session') {
        const s = await sessionOf(c, request);
        return s ? json({ ok: true, user: 'admin', session: s.id }) : json({ ok: false });
      }
      if (action === 'data') return json({ admin: !!(await sessionOf(c, request)), settings: c.settings });

      if (action === 'login' && method === 'POST') {
        const limited = await checkRate(c, 'login:' + ip, ip, 10, 300);
        if (limited) return limited;
        const ok = String(body.username || '').trim() === 'admin' &&
          (await pbkdf2(String(body.password || ''), c.passwordSalt)) === c.passwordHash;
        if (!ok) {
          addLog(c, 'LOGIN_FAIL', false, 'Sai tài khoản/mật khẩu', ip);
          await saveCfg(c);
          return json({ error: 'Tài khoản hoặc mật khẩu không đúng' }, 401);
        }
        if (c.totpSecret) {
          const ticket = toHex(crypto.getRandomValues(new Uint8Array(20)));
          c.pending2fa[ip] = { ticket, exp: Date.now() + 300000 };
          addLog(c, 'STEP1_OK', true, 'Chờ mã 2FA', ip);
          await saveCfg(c);
          return json({ ok: true, require2fa: true, ticket });
        }
        const s = await issue(c, ip);
        addLog(c, 'LOGIN_OK', true, 'Đăng nhập (chưa bật 2FA)', ip);
        await saveCfg(c);
        return json({ ok: true, user: 'admin' }, 200, { 'set-cookie': cookieHeader(s) });
      }
      if (action === 'verify2fa' && method === 'POST') {
        const limited = await checkRate(c, '2fa:' + ip, ip, 8, 300);
        if (limited) return limited;
        const pend = c.pending2fa[ip];
        if (!pend || pend.exp < Date.now() || pend.ticket !== String(body.ticket || '')) {
          return json({ error: 'Phiên xác thực 2FA đã hết hạn' }, 401);
        }
        delete c.pending2fa[ip];
        if (!(await totpOk(c.totpSecret, String(body.code || '')))) {
          addLog(c, '2FA_FAIL', false, 'Mã xác thực sai', ip);
          await saveCfg(c);
          return json({ error: 'Mã 2FA không đúng hoặc đã hết hạn' }, 401);
        }
        const s = await issue(c, ip);
        addLog(c, 'LOGIN_OK', true, 'Đăng nhập qua 2FA', ip);
        await saveCfg(c);
        return json({ ok: true, user: 'admin' }, 200, { 'set-cookie': cookieHeader(s) });
      }
      if (action === 'logout' && method === 'POST') {
        const s = await sessionOf(c, request);
        if (s) {
          c.sessions = c.sessions.filter((x) => x.id !== s.id);
          addLog(c, 'LOGOUT', true, '', ip);
          await saveCfg(c);
        }
        return json({ ok: true }, 200, { 'set-cookie': cookieHeader(null, true) });
      }

      const ses = await sessionOf(c, request);
      if (!ses) return json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' }, 401);

      if (action === 'security') {
        return json({ security: { totpEnabled: !!c.totpSecret, passwordChanged: !!c.passwordChanged } });
      }
      if (action === 'sessions') {
        return json({ sessions: c.sessions.map((x) => ({
          ...x,
          created: new Date(x.created * 1000).toISOString(),
          expires: new Date(x.expires * 1000).toISOString(),
          current: x.id === ses.id,
        })) });
      }
      if (action === 'sessions/revoke' && method === 'POST') {
        c.sessions = c.sessions.filter((x) => x.id === String(body.id || '') ? x.id === ses.id : true);
        addLog(c, 'SESSION_REVOKE', true, String(body.id || ''), ip);
        await saveCfg(c);
        return json({ ok: true });
      }
      if (action === 'logs') return json({ logs: c.logs });
      if (action === 'section' && method === 'POST' && body.data && typeof body.data === 'object') {
        for (const k of ['siteName', 'heroTitle', 'heroText', 'bannerText']) {
          if (body.data[k] !== undefined) c.settings[k] = String(body.data[k]).trim();
        }
        addLog(c, 'SETTINGS_SAVE', true, Object.keys(body.data).join(','), ip);
        await saveCfg(c);
        return json({ ok: true, data: c.settings });
      }
      if (action === 'password' && method === 'POST') {
        const np = String(body.newPassword || '');
        if (np.length < 8) return json({ error: 'Mật khẩu mới phải có ít nhất 8 ký tự' }, 400);
        if ((await pbkdf2(String(body.currentPassword || ''), c.passwordSalt)) !== c.passwordHash) {
          return json({ error: 'Mật khẩu hiện tại không đúng' }, 400);
        }
        c.passwordSalt = toHex(crypto.getRandomValues(new Uint8Array(16)));
        c.passwordHash = await pbkdf2(np, c.passwordSalt);
        c.passwordChanged = true;
        c.sessions = c.sessions.filter((x) => x.id === ses.id);
        addLog(c, 'PASSWORD_CHANGE', true, 'Các phiên khác đã bị đăng xuất', ip);
        await saveCfg(c);
        return json({ ok: true });
      }
      if (action === '2fa/setup' && method === 'POST') {
        if (c.totpSecret) return json({ error: '2FA đã được bật' }, 400);
        const secret = b32enc(crypto.getRandomValues(new Uint8Array(20)));
        c.setupSecrets[ses.id] = secret;
        await saveCfg(c);
        const label = encodeURIComponent('CODEMMO.VN:admin');
        return json({ secret, otpauth: `otpauth://totp/${label}?secret=${secret}&issuer=CODEMMO.VN&algorithm=SHA1&digits=6&period=30` });
      }
      if (action === '2fa/enable' && method === 'POST') {
        const secret = c.setupSecrets[ses.id];
        if (!secret || secret !== String(body.secret || '')) return json({ error: 'Khóa 2FA không hợp lệ, hãy bật lại' }, 400);
        if (!(await totpOk(secret, String(body.code || '')))) return json({ error: 'Mã xác thực không đúng' }, 400);
        c.totpSecret = secret; delete c.setupSecrets[ses.id];
        addLog(c, '2FA_ENABLE', true, '', ip);
        await saveCfg(c);
        return json({ ok: true });
      }
      if (action === '2fa/disable' && method === 'POST') {
        if (!c.totpSecret || !(await totpOk(c.totpSecret, String(body.code || '')))) {
          return json({ error: 'Mã xác thực không đúng' }, 400);
        }
        c.totpSecret = null;
        addLog(c, '2FA_DISABLE', true, '', ip);
        await saveCfg(c);
        return json({ ok: true });
      }
      return json({ error: 'Không tìm thấy endpoint' }, 404);
    }

    if (env && env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  },
};
