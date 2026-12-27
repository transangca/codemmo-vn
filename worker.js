/**
 * CODEMMO.VN — Cloudflare Worker / Node.js full-stack platform
 * Landing + separate Admin (Tabler) + Community + Marketplace + Blog + Wallet (VietQR) + i18n
 * Auth: PBKDF2-SHA256, TOTP 2FA (RFC 6238), HMAC signed cookies, rate-limit, KV persistence
 * Default admin: admin / Codemmo@2026
 */
const enc = new TextEncoder();
const dec = new TextDecoder();
const toHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
const uid = () => toHex(crypto.getRandomValues(new Uint8Array(12)));
const nowSec = () => Math.floor(Date.now() / 1000);

const DEFAULTS = {
  passwordSalt: 'codemmo-default-salt-change-me',
  passwordHash: '',
  totpSecret: null,
  passwordChanged: false,
  settings: {
    siteName: 'CODEMMO.VN',
    heroTitle: 'THIẾT KẾ WEBSITE MMO',
    heroText: 'Tự động hóa quy trình kiếm tiền online của bạn',
    bannerText: 'GIỚI THIỆU KHÁCH HÀNG MUA CODE NHẬN NGAY 16% - 20% GIÁ TRỊ CỦA CODE ĐÓ!',
    seoTitle: 'CODEMMO.VN - Thiết kế website MMO, mã nguồn & cộng đồng',
    seoDescription: 'Nền tảng thiết kế website chuẩn SEO, mua bán mã nguồn, giao diện theme và cộng đồng MMO tại Việt Nam.',
    vietqrBank: 'MB',
    vietqrAccount: '0123456789',
    vietqrName: 'CODEMMO.VN',
    accent: '#fd8438',
  },
  users: [],
  sessions: [],
  websiteSessions: [],
  adminSessions: [],
  posts: [],
  comments: [],
  likes: {},
  shares: {},
  themes: [],
  sources: [],
  orders: [],
  deposits: [],
  messages: [],
  logs: [],
  attempts: {},
  pending2fa: {},
  setupSecrets: {},
};

const randB32 = () => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let out = '';
  for (const b of crypto.getRandomValues(new Uint8Array(20))) out += A[b % 32];
  return out;
};
const b32dec = (s) => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '', out = [];
  for (const c of (s || '').toUpperCase()) {
    const i = A.indexOf(c); if (i < 0) continue;
    bits += i.toString(2).padStart(5, '0');
    if (bits.length >= 8) { out.push(parseInt(bits.slice(0, 8), 2)); bits = bits.slice(8); }
  }
  return new Uint8Array(out);
};
async function hmacHex(key, data) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
async function pbkdf2(pwd, salt, iterations = 100000) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pwd), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations, hash: 'SHA-256' }, k, 512));
}
async function totp(secret, counter) {
  const msg = new Uint8Array(8);
  new DataView(msg.buffer).setUint32(4, counter);
  const k = await crypto.subtle.importKey('raw', b32dec(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, msg));
  const off = h[19] & 0x0f;
  const num = (((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3]) % 1000000;
  return String(num).padStart(6, '0');
}
async function totpOk(secret, code, skew = 1) {
  if (!/^\d{6}$/.test(String(code || '')) || !secret) return false;
  const c = Math.floor(Date.now() / 30000);
  for (let i = -skew; i <= skew; i++) if (await totp(secret, c + i) === code) return true;
  return false;
}
const clean = (v, max = 4000) => String(v ?? '').replace(/\0/g, '').trim().slice(0, max);
const safeUrl = (v) => {
  const s = clean(v, 1000);
  if (!s) return '';
  if (/^(https?:\/\/|\/|data:image\/)/i.test(s)) return s;
  return '';
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const action = url.searchParams.get('action') || path.split('/').pop();
    const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), {
      status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
    });
    const html = (body, status = 200) => new Response(body, {
      status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' },
    });
    const asset = async (name) => {
      if (env && env.ASSETS) return env.ASSETS.fetch(new Request(new URL('/' + name, url.origin).toString(), request));
      return new Response('Not found', { status: 404 });
    };

    const KV = env && env.DATA_KV;
    const KV_KEY = 'platform_v1';
    const load = async () => {
      let raw = null;
      if (KV) { try { raw = await KV.get(KV_KEY, 'text'); } catch {} }
      else if (globalThis.__cmPlatform) raw = globalThis.__cmPlatform;
      let c = null;
      if (typeof raw === 'string') { try { c = JSON.parse(raw); } catch { c = null; } }
      else if (raw && typeof raw === 'object') c = raw;
      if (!c || typeof c !== 'object') c = { ...DEFAULTS };
      c.settings = { ...DEFAULTS.settings, ...(c.settings || {}) };
      for (const k of ['users', 'sessions', 'websiteSessions', 'adminSessions', 'posts', 'comments', 'themes', 'sources', 'orders', 'deposits', 'messages', 'logs']) {
        if (!Array.isArray(c[k])) c[k] = [];
      }
      for (const k of ['likes', 'shares', 'attempts', 'pending2fa', 'setupSecrets']) {
        if (!c[k] || typeof c[k] !== 'object') c[k] = {};
      }
      if (!c.passwordHash) c.passwordHash = await pbkdf2('Codemmo@2026', c.passwordSalt);
      return c;
    };
    const save = async (c) => {
      const str = JSON.stringify(c);
      if (KV) await KV.put(KV_KEY, str);
      globalThis.__cmPlatform = str;
    };
    const log = (c, event, ok, detail = '', ip = '') => {
      c.logs.push({ time: new Date().toISOString(), event, ok, detail, ip });
      c.logs = c.logs.slice(-150);
    };
    const ipOf = (r) => r.headers.get('cf-connecting-ip') || r.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const cookieTok = (r, name) => String(r.headers.get('cookie') || '')
      .split(';').map((x) => x.trim()).find((x) => x.startsWith(name + '='))?.slice(name.length + 1) || '';
    const makeToken = async (payload, salt, maxAge = 43200) => {
      const p = b64url(JSON.stringify({ ...payload, exp: nowSec() + maxAge }));
      return p + '.' + await hmacHex(salt, p);
    };
    const readToken = async (tok, salt) => {
      if (!tok.includes('.')) return null;
      const [p, sig] = tok.split('.');
      if (!sig || sig !== await hmacHex(salt, p)) return null;
      try {
        const d = JSON.parse(unb64url(p));
        if (!d.exp || d.exp < nowSec()) return null;
        return d;
      } catch { return null; }
    };
    const ckHeader = (name, token, clear = false) =>
      `${name}=${clear ? '' : token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${clear ? 0 : 43200}${url.protocol === 'https:' ? '; Secure' : ''}`;
    const rate = async (c, key, max = 10, win = 300) => {
      const t = Date.now();
      c.attempts[key] = (c.attempts[key] || []).filter((x) => t - x < win * 1000);
      if (c.attempts[key].length >= max) return true;
      c.attempts[key].push(t);
      return false;
    };
    const adminOf = async (c, r) => {
      const d = await readToken(cookieTok(r, 'cm_session'), c.passwordSalt);
      if (!d || d.role !== 'admin') return null;
      return c.adminSessions.find((x) => x.id === d.sid) || null;
    };
    const userOf = async (c, r) => {
      const d = await readToken(cookieTok(r, 'cm_user'), c.passwordSalt);
      if (!d || d.role !== 'user') return null;
      const u = c.users.find((x) => x.id === d.uid);
      if (!u || u.banned) return null;
      return u;
    };
    const publicUser = (u) => u ? ({
      id: u.id, username: u.username, displayName: u.displayName, avatar: u.avatar,
      bio: u.bio || '', verified: !!u.verified, role: u.role || 'member',
      balance: u.balance || 0, created: u.created,
    }) : null;

    // ---------- PAGE ROUTES ----------
    if (request.method === 'GET' && !path.startsWith('/api/') && path !== '/api.php') {
      const pageRoutes = {
        '/': 'index.html',
        '/admin': 'admin.html',
        '/admin/': 'admin.html',
        '/dang-nhap': 'login.html',
        '/dang-ky': 'login.html',
        '/cong-dong': 'community.html',
        '/danh-muc': 'market.html',
        '/giao-dien': 'market.html',
        '/ma-nguon': 'market.html',
        '/bai-viet': 'blog.html',
        '/blog': 'blog.html',
        '/vi': 'wallet.html',
        '/nap-tien': 'wallet.html',
        '/ho-so': 'profile.html',
        '/profile': 'profile.html',
        '/chi-tiet': 'detail.html',
        '/demo': 'detail.html',
        '/tin-nhan': 'chat.html',
        '/ran-san-moi': 'snake.html',
        '/snake': 'snake.html',
      };
      if (pageRoutes[path]) return asset(pageRoutes[path]);
      if (path.startsWith('/u/')) return asset('profile.html');
      if (path.startsWith('/bai-viet/') || path.startsWith('/san-pham/') || path.startsWith('/demo/')) return asset('detail.html');
      if (path === '/robots.txt') return new Response('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: ' + url.origin + '/sitemap.xml', { headers: { 'content-type': 'text/plain' } });
      if (path === '/sitemap.xml') {
        const c = await load();
        const urls = ['/', '/cong-dong', '/danh-muc', '/giao-dien', '/ma-nguon', '/bai-viet', '/nap-tien'];
        for (const p of c.posts) urls.push('/bai-viet/' + p.id);
        for (const t of c.themes) urls.push('/san-pham/' + t.id);
        return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.1">' +
          urls.map((u) => '<url><loc>' + url.origin + u + '</loc></url>').join('') + '</urlset>',
          { headers: { 'content-type': 'application/xml; charset=utf-8' } });
      }
      return asset(path.replace(/^\/+/, ''));
    }

    if (path === '/api.php' || path.startsWith('/api/')) {
      const c = await load();
      const ip = ipOf(request);
      let body = {};
      try { body = await request.json(); } catch {}
      const m = request.method;
      const adm = await adminOf(c, request);
      const usr = await userOf(c, request);
      const needAdmin = () => adm ? null : json({ error: 'Yêu cầu đăng nhập Admin' }, 401);
      const needUser = () => usr ? null : json({ error: 'Vui lòng đăng nhập' }, 401);

      // ---- PUBLIC META / BOOTSTRAP ----
      if (action === 'health') return json({ ok: true, service: 'codemmo-platform', version: 2 });
      if (action === 'boot') {
        return json({
          settings: c.settings,
          admin: !!adm,
          user: publicUser(usr),
          counts: {
            posts: c.posts.length, themes: c.themes.length, sources: c.sources.length,
            users: c.users.length, comments: c.comments.length, orders: c.orders.length,
          },
        });
      }
      if (action === 'data') return json({ admin: !!adm, user: publicUser(usr), settings: c.settings });

      // ---- ADMIN AUTH (keeps old API compatible) ----
      if (action === 'session') {
        if (adm) return json({ ok: true, user: 'admin', session: adm.id });
        if (usr) return json({ ok: false, user: publicUser(usr) });
        return json({ ok: false });
      }
      if (action === 'login' && m === 'POST') {
        if (await rate(c, 'login:' + ip, 12)) { log(c, 'RATE_LIMIT', false, 'login', ip); await save(c); return json({ error: 'Quá nhiều lần thử, đợi 5 phút' }, 429); }
        const ok = clean(body.username, 60) === 'admin' && (await pbkdf2(String(body.password || ''), c.passwordSalt)) === c.passwordHash;
        if (!ok) { log(c, 'LOGIN_FAIL', false, 'Sai tài khoản/mật khẩu', ip); await save(c); return json({ error: 'Tài khoản hoặc mật khẩu không đúng' }, 401); }
        if (c.totpSecret) {
          const ticket = uid() + uid();
          c.pending2fa[ip] = { ticket, exp: Date.now() + 300000 };
          log(c, 'STEP1_OK', true, 'Chờ mã 2FA', ip); await save(c);
          return json({ ok: true, require2fa: true, ticket });
        }
        const sid = uid();
        c.adminSessions.push({ id: sid, ip, created: nowSec(), expires: nowSec() + 43200 });
        log(c, 'LOGIN_OK', true, 'Đăng nhập admin', ip); await save(c);
        return json({ ok: true, user: 'admin' }, 200, { 'set-cookie': ckHeader('cm_session', await makeToken({ role: 'admin', sid }, c.passwordSalt)) });
      }
      if (action === 'verify2fa' && m === 'POST') {
        if (await rate(c, '2fa:' + ip, 10)) return json({ error: 'Quá nhiều lần thử, đợi 5 phút' }, 429);
        const p = c.pending2fa[ip];
        if (!p || p.exp < Date.now() || p.ticket !== String(body.ticket || '')) return json({ error: 'Phiên 2FA hết hạn' }, 401);
        delete c.pending2fa[ip];
        if (!(await totpOk(c.totpSecret, body.code))) { log(c, '2FA_FAIL', false, 'Mã sai', ip); await save(c); return json({ error: 'Mã 2FA không đúng' }, 401); }
        const sid = uid();
        c.adminSessions.push({ id: sid, ip, created: nowSec(), expires: nowSec() + 43200 });
        log(c, 'LOGIN_OK', true, 'Đăng nhập qua 2FA', ip); await save(c);
        return json({ ok: true, user: 'admin' }, 200, { 'set-cookie': ckHeader('cm_session', await makeToken({ role: 'admin', sid }, c.passwordSalt)) });
      }
      if (action === 'logout' && m === 'POST') {
        if (adm) c.adminSessions = c.adminSessions.filter((x) => x.id !== adm.id);
        if (usr) c.websiteSessions = c.websiteSessions.filter((x) => x.id !== usr._sid);
        await save(c);
        return json({ ok: true }, 200, { 'set-cookie': [ckHeader('cm_session', '', true), ckHeader('cm_user', '', true)] });
      }

      // ---- PUBLIC CONTENT ----
      if (action === 'feed') {
        const type = clean(body.type || url.searchParams.get('type') || '', 30);
        const list = c.posts.slice().sort((a, b) => b.created - a.created)
          .filter((p) => !type || p.type === type)
          .map((p) => ({ ...p, author: publicUser(c.users.find((u) => u.id === p.authorId)),
            likeCount: Object.keys(c.likes['post:' + p.id] || {}).length,
            commentCount: c.comments.filter((x) => x.target === 'post:' + p.id).length,
            shareCount: c.shares['post:' + p.id] || 0,
            liked: !!(usr && c.likes['post:' + p.id] && c.likes['post:' + p.id][usr.id]) }));
        return json({ posts: list, comments: c.comments.slice(-200), users: c.users.map(publicUser) });
      }
      if (action === 'catalog') {
        const kind = clean(url.searchParams.get('kind') || body.kind || '', 20);
        const q = clean(url.searchParams.get('q') || body.q || '', 100).toLowerCase();
        const items = [...c.themes.map((x) => ({ ...x, kind: 'theme' })), ...c.sources.map((x) => ({ ...x, kind: 'source' }))]
          .filter((x) => (!kind || x.kind === kind) && (!q || (x.title + ' ' + (x.tags || '')).toLowerCase().includes(q)))
          .sort((a, b) => b.created - a.created);
        return json({ items, themes: c.themes, sources: c.sources, posts: c.posts.slice().sort((a, b) => b.created - a.created) });
      }
      if (action === 'detail') {
        const id = clean(url.searchParams.get('id') || body.id || '', 60);
        const post = c.posts.find((x) => x.id === id);
        const item = [...c.themes, ...c.sources].find((x) => x.id === id);
        return json({ post: post || null, item: item || null,
          comments: c.comments.filter((x) => x.target === id),
          author: publicUser(c.users.find((u) => u.id === (post || item)?.authorId)) });
      }
      if (action === 'profile') {
        const id = clean(url.searchParams.get('id') || body.id || '', 60);
        const u = c.users.find((x) => x.id === id || x.username === id);
        if (!u) return json({ error: 'Không tìm thấy thành viên' }, 404);
        return json({ user: publicUser(u),
          posts: c.posts.filter((p) => p.authorId === u.id).sort((a, b) => b.created - a.created),
          themes: c.themes.filter((t) => t.authorId === u.id),
          sources: c.sources.filter((s) => s.authorId === u.id) });
      }

      // ---- USER AUTH ----
      if (action === 'auth/session') return json({ user: publicUser(usr) });
      if (action === 'auth/register' && m === 'POST') {
        if (await rate(c, 'reg:' + ip, 8)) return json({ error: 'Thử lại sau 5 phút' }, 429);
        const username = clean(body.username, 30).toLowerCase().replace(/[^a-z0-9_.-]/g, '');
        const password = String(body.password || '');
        const displayName = clean(body.displayName, 60) || username;
        if (username.length < 3 || password.length < 6) return json({ error: 'Tên ≥ 3 ký tự, mật khẩu ≥ 6 ký tự' }, 400);
        if (c.users.some((u) => u.username === username)) return json({ error: 'Tên đăng nhập đã tồn tại' }, 409);
        const salt = toHex(crypto.getRandomValues(new Uint8Array(12)));
        const u = {
          id: uid(), username, displayName, salt,
          hash: await pbkdf2(password, salt),
          avatar: '', bio: '', verified: false, role: 'member', balance: 0, banned: false,
          created: new Date().toISOString(),
        };
        c.users.push(u);
        const sid = uid();
        c.websiteSessions.push({ id: sid, uid: u.id, created: nowSec(), expires: nowSec() + 43200 });
        log(c, 'USER_REGISTER', true, username, ip); await save(c);
        return json({ ok: true, user: publicUser(u) }, 200, { 'set-cookie': ckHeader('cm_user', await makeToken({ role: 'user', uid: u.id, sid }, c.passwordSalt)) });
      }
      if (action === 'auth/login' && m === 'POST') {
        if (await rate(c, 'ulogin:' + ip, 12)) return json({ error: 'Thử lại sau 5 phút' }, 429);
        const u = c.users.find((x) => x.username === clean(body.username, 30).toLowerCase());
        if (!u || u.banned || (await pbkdf2(String(body.password || ''), u.salt)) !== u.hash) {
          return json({ error: 'Sai tài khoản hoặc mật khẩu' }, 401);
        }
        const sid = uid();
        c.websiteSessions.push({ id: sid, uid: u.id, created: nowSec(), expires: nowSec() + 43200 });
        log(c, 'USER_LOGIN', true, u.username, ip); await save(c);
        return json({ ok: true, user: publicUser(u) }, 200, { 'set-cookie': ckHeader('cm_user', await makeToken({ role: 'user', uid: u.id, sid }, c.passwordSalt)) });
      }
      if (action === 'auth/profile' && m === 'POST') {
        const e = needUser(); if (e) return e;
        usr.displayName = clean(body.displayName, 60) || usr.displayName;
        usr.bio = clean(body.bio, 300);
        usr.avatar = safeUrl(body.avatar) || usr.avatar;
        await save(c);
        return json({ ok: true, user: publicUser(usr) });
      }

      // ---- COMMUNITY POSTS / COMMENTS / LIKES / SHARES ----
      if (action === 'post/create' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const content = clean(body.content, 6000);
        if (!content) return json({ error: 'Nội dung không được trống' }, 400);
        const p = {
          id: uid(), type: clean(body.type, 20) || 'post', authorId: usr.id,
          content, image: safeUrl(body.image), tags: clean(body.tags, 300),
          created: nowSec(), visibility: 'public',
        };
        c.posts.push(p); await save(c);
        return json({ ok: true, post: { ...p, author: publicUser(usr), likeCount: 0, commentCount: 0, shareCount: 0 } });
      }
      if ((action === 'post/delete' || action === 'post/hide') && m === 'POST') {
        const e = needAdmin(); if (e) return e;
        const id = clean(body.id, 60);
        if (action === 'post/delete') c.posts = c.posts.filter((x) => x.id !== id);
        else { const p = c.posts.find((x) => x.id === id); if (p) p.hidden = !p.hidden; }
        log(c, action.toUpperCase(), true, id, ip); await save(c);
        return json({ ok: true });
      }
      if (action === 'comment/add' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const text = clean(body.text, 1500);
        if (!text) return json({ error: 'Bình luận trống' }, 400);
        const target = clean(body.target, 100);
        const cm = { id: uid(), target, authorId: usr.id, text, created: nowSec() };
        c.comments.push(cm); await save(c);
        return json({ ok: true, comment: { ...cm, author: publicUser(usr) } });
      }
      if (action === 'comment/delete' && m === 'POST') {
        const e = needAdmin(); if (e) return e;
        c.comments = c.comments.filter((x) => x.id !== clean(body.id, 60));
        await save(c); return json({ ok: true });
      }
      if (action === 'react' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const target = clean(body.target, 100);
        const kind = body.kind === 'share' ? 'shares' : 'likes';
        const store = c[kind];
        const bucket = store[target] || (store[target] = {});
        const on = !bucket[usr.id];
        if (on) bucket[usr.id] = nowSec(); else delete bucket[usr.id];
        if (kind === 'shares' && on) c.shares[target] = (c.shares[target] || 0) + 1;
        await save(c);
        return json({ ok: true, active: on, count: kind === 'shares' ? (c.shares[target] || 0) : Object.keys(bucket).length });
      }

      // ---- MARKETPLACE: USER SUBMIT THEME / SOURCE ----
      if (action === 'listing/create' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const kind = body.kind === 'source' ? 'sources' : 'themes';
        const title = clean(body.title, 160);
        if (title.length < 3) return json({ error: 'Tên sản phẩm quá ngắn' }, 400);
        const item = {
          id: uid(), kind: kind === 'themes' ? 'theme' : 'source', authorId: usr.id,
          title, description: clean(body.description, 5000),
          price: Math.max(0, Math.min(999999999, Number(body.price) || 0)),
          category: clean(body.category, 60) || 'Website',
          tags: clean(body.tags, 300),
          previewUrl: safeUrl(body.previewUrl),
          demoUrl: safeUrl(body.demoUrl),
          cover: safeUrl(body.cover),
          fileUrl: safeUrl(body.fileUrl),
          status: 'pending', downloads: 0, sales: 0, created: nowSec(),
        };
        c[kind].push(item);
        log(c, 'LISTING_SUBMIT', true, title, ip); await save(c);
        return json({ ok: true, item, message: 'Đã gửi duyệt, Admin sẽ kiểm tra nhanh' });
      }

      // ---- WALLET / VIETQR ----
      if (action === 'wallet' && m === 'GET') {
        const e = needUser(); if (e) return e;
        return json({ balance: usr.balance || 0, deposits: c.deposits.filter((x) => x.userId === usr.id).slice().reverse().slice(0, 30),
          orders: c.orders.filter((x) => x.userId === usr.id).slice().reverse().slice(0, 30),
          bank: { bank: c.settings.vietqrBank, account: c.settings.vietqrAccount, name: c.settings.vietqrName } });
      }
      if (action === 'deposit/create' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const amount = Math.round(Number(body.amount) || 0);
        if (amount < 10000 || amount > 50000000) return json({ error: 'Số tiền từ 10.000đ đến 50.000.000đ' }, 400);
        const d = { id: uid(), userId: usr.id, amount, status: 'pending', created: nowSec(), note: 'Nạp VietQR ' + uid().slice(0, 8) };
        c.deposits.push(d); await save(c);
        const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(c.settings.vietqrBank)}-${encodeURIComponent(c.settings.vietqrAccount)}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(d.note)}&accountName=${encodeURIComponent(c.settings.vietqrName)}`;
        return json({ ok: true, deposit: d, qrUrl, bank: c.settings });
      }
      if (action === 'deposit/confirm' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const d = c.deposits.find((x) => x.id === clean(body.id, 60) && x.userId === usr.id);
        if (!d || d.status !== 'pending') return json({ error: 'Lệnh nạp không hợp lệ' }, 400);
        d.status = 'awaiting_verify'; await save(c);
        return json({ ok: true, message: 'Đã gửi xác nhận, Admin sẽ duyệt' });
      }
      if (action === 'order/buy' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const item = [...c.themes, ...c.sources].find((x) => x.id === clean(body.id, 60));
        if (!item || item.status !== 'approved') return json({ error: 'Sản phẩm chưa được duyệt' }, 400);
        if ((usr.balance || 0) < item.price) return json({ error: 'Số dư không đủ, hãy nạp tiền qua VietQR' }, 400);
        usr.balance -= item.price;
        c.orders.push({ id: uid(), userId: usr.id, itemId: item.id, title: item.title, amount: item.price, created: nowSec() });
        item.sales = (item.sales || 0) + 1;
        log(c, 'ORDER_BUY', true, item.title, ip); await save(c);
        return json({ ok: true, balance: usr.balance, fileUrl: item.fileUrl, demoUrl: item.demoUrl });
      }

      if (action === 'messages' && m === 'GET') {
        const e = needUser(); if (e) return e;
        return json({ messages: c.messages.slice(-300) });
      }
      if (action === 'messages/send' && m === 'POST') {
        const e = needUser(); if (e) return e;
        const to = clean(body.to, 60);
        const text = clean(body.text, 1500);
        if (!to || !text || to === usr.id) return json({ error: 'Nội dung hoặc người nhận không hợp lệ' }, 400);
        const msg = { id: uid(), from: usr.id, to, text, created: nowSec(), read: false };
        c.messages.push(msg); c.messages = c.messages.slice(-500); await save(c);
        return json({ ok: true, message: msg });
      }
      if (action === 'messages/read' && m === 'POST') {
        const e = needUser(); if (e) return e;
        for (const x of c.messages) if (x.to === usr.id && x.from === clean(body.with, 60)) x.read = true;
        await save(c); return json({ ok: true });
      }
      if (action === 'admin/messages' && m === 'GET') return json({ messages: c.messages.slice().reverse() });
      if (action === 'admin/message/delete' && m === 'POST') {
        c.messages = c.messages.filter((x) => x.id !== clean(body.id, 60));
        await save(c); return json({ ok: true });
      }

      // ---- ADMIN: ONLY AFTER THIS LINE ----
      const denied = needAdmin(); if (denied) return denied;

      if (action === 'security') return json({ security: { totpEnabled: !!c.totpSecret, passwordChanged: !!c.passwordChanged } });
      if (action === 'sessions') return json({ sessions: c.adminSessions.map((x) => ({ ...x,
        created: new Date(x.created * 1000).toISOString(), expires: new Date(x.expires * 1000).toISOString(), current: x.id === adm.id })) });
      if (action === 'sessions/revoke' && m === 'POST') {
        const id = clean(body.id, 60);
        c.adminSessions = c.adminSessions.filter((x) => x.id === id ? x.id === adm.id : true);
        log(c, 'SESSION_REVOKE', true, id, ip); await save(c); return json({ ok: true });
      }
      if (action === 'logs') return json({ logs: c.logs });
      if (action === 'admin/overview') return json({
        counts: { posts: c.posts.length, themes: c.themes.length, sources: c.sources.length, users: c.users.length,
          deposits: c.deposits.filter((x) => x.status === 'pending' || x.status === 'awaiting_verify').length,
          orders: c.orders.length, comments: c.comments.length, revenue: c.orders.reduce((a, b) => a + b.amount, 0) },
        recent: c.logs.slice(-12),
        chart: [c.posts.length, c.users.length, c.themes.length, c.sources.length, c.orders.length, c.deposits.length, c.comments.length],
      });
      if (action === 'section' && m === 'POST' && body.data && typeof body.data === 'object') {
        for (const k of Object.keys(DEFAULTS.settings)) if (body.data[k] !== undefined) c.settings[k] = clean(body.data[k], 1000);
        log(c, 'SETTINGS_SAVE', true, Object.keys(body.data).join(','), ip); await save(c);
        return json({ ok: true, data: c.settings });
      }
      if (action === 'password' && m === 'POST') {
        const np = String(body.newPassword || '');
        if (np.length < 8) return json({ error: 'Mật khẩu mới ≥ 8 ký tự' }, 400);
        if ((await pbkdf2(String(body.currentPassword || ''), c.passwordSalt)) !== c.passwordHash) return json({ error: 'Mật khẩu hiện tại sai' }, 400);
        c.passwordSalt = toHex(crypto.getRandomValues(new Uint8Array(16)));
        c.passwordHash = await pbkdf2(np, c.passwordSalt);
        c.passwordChanged = true;
        c.adminSessions = c.adminSessions.filter((x) => x.id === adm.id);
        log(c, 'PASSWORD_CHANGE', true, '', ip); await save(c); return json({ ok: true });
      }
      if (action === '2fa/setup' && m === 'POST') {
        if (c.totpSecret) return json({ error: '2FA đã bật' }, 400);
        const secret = randB32();
        c.setupSecrets[adm.id] = secret; await save(c);
        return json({ secret, otpauth: `otpauth://totp/CODEMMO.VN%3Aadmin?secret=${secret}&issuer=CODEMMO.VN&algorithm=SHA1&digits=6&period=30` });
      }
      if (action === '2fa/enable' && m === 'POST') {
        const s = c.setupSecrets[adm.id];
        if (!s || s !== String(body.secret || '')) return json({ error: 'Khóa 2FA không hợp lệ' }, 400);
        if (!(await totpOk(s, body.code))) return json({ error: 'Mã 2FA sai' }, 400);
        c.totpSecret = s; delete c.setupSecrets[adm.id];
        log(c, '2FA_ENABLE', true, '', ip); await save(c); return json({ ok: true });
      }
      if (action === '2fa/disable' && m === 'POST') {
        if (!c.totpSecret || !(await totpOk(c.totpSecret, body.code))) return json({ error: 'Mã 2FA sai' }, 400);
        c.totpSecret = null; log(c, '2FA_DISABLE', true, '', ip); await save(c); return json({ ok: true });
      }

      // ---- ADMIN CONTENT MANAGEMENT ----
      if (action === 'admin/posts' && m === 'GET') return json({ posts: c.posts.slice().reverse(), comments: c.comments.slice().reverse() });
      if (action === 'admin/post/create' && m === 'POST') {
        const p = { id: uid(), type: clean(body.type, 20) || 'article', authorId: 'admin',
          content: clean(body.content, 20000), title: clean(body.title, 200), image: safeUrl(body.image),
          tags: clean(body.tags, 300), created: nowSec() };
        c.posts.push(p); log(c, 'ADMIN_POST', true, p.title || p.id, ip); await save(c);
        return json({ ok: true, post: p });
      }
      if (action === 'admin/listings' && m === 'GET') return json({ themes: c.themes, sources: c.sources });
      if (action === 'admin/listing/moderate' && m === 'POST') {
        const kind = body.kind === 'source' ? 'sources' : 'themes';
        const item = c[kind].find((x) => x.id === clean(body.id, 60));
        if (!item) return json({ error: 'Không tìm thấy' }, 404);
        item.status = ['pending', 'approved', 'rejected'].includes(body.status) ? body.status : 'approved';
        log(c, 'LISTING_MODERATE', true, item.title + ' -> ' + item.status, ip); await save(c);
        return json({ ok: true, item });
      }
      if (action === 'admin/listing/create' && m === 'POST') {
        const kind = body.kind === 'source' ? 'sources' : 'themes';
        const item = { id: uid(), kind: kind === 'themes' ? 'theme' : 'source', authorId: 'admin',
          title: clean(body.title, 160), description: clean(body.description, 6000),
          price: Math.max(0, Number(body.price) || 0), category: clean(body.category, 60) || 'Website',
          tags: clean(body.tags, 300), previewUrl: safeUrl(body.previewUrl), demoUrl: safeUrl(body.demoUrl),
          cover: safeUrl(body.cover), fileUrl: safeUrl(body.fileUrl), status: 'approved', sales: 0, created: nowSec() };
        c[kind].push(item); log(c, 'ADMIN_LISTING', true, item.title, ip); await save(c);
        return json({ ok: true, item });
      }
      if (action === 'admin/users' && m === 'GET') return json({ users: c.users.map(publicUser), deposits: c.deposits.slice().reverse(), orders: c.orders.slice().reverse() });
      if (action === 'admin/user/update' && m === 'POST') {
        const u = c.users.find((x) => x.id === clean(body.id, 60));
        if (!u) return json({ error: 'Không tìm thấy' }, 404);
        if (typeof body.verified === 'boolean') u.verified = body.verified;
        if (typeof body.banned === 'boolean') u.banned = body.banned;
        if (typeof body.balance === 'number') u.balance = Math.max(0, Math.round(body.balance));
        log(c, 'USER_UPDATE', true, u.username, ip); await save(c);
        return json({ ok: true, user: publicUser(u) });
      }
      if (action === 'admin/deposit/moderate' && m === 'POST') {
        const d = c.deposits.find((x) => x.id === clean(body.id, 60));
        if (!d) return json({ error: 'Không tìm thấy' }, 404);
        const st = clean(body.status, 20);
        if (d.status === 'approved') return json({ error: 'Lệnh đã duyệt' }, 400);
        d.status = ['approved', 'rejected', 'pending'].includes(st) ? st : 'approved';
        if (d.status === 'approved') {
          const u = c.users.find((x) => x.id === d.userId);
          if (u) u.balance = (u.balance || 0) + d.amount;
        }
        log(c, 'DEPOSIT_MODERATE', true, d.id + ' ' + d.status, ip); await save(c);
        return json({ ok: true, deposit: d });
      }
      return json({ error: 'Không tìm thấy endpoint' }, 404);
    }

    return asset(path.replace(/^\/+/, '') || 'index.html');
  },
};
