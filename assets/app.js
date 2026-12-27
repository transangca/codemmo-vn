/* ==========================================================
   CODEMMO.VN — Admin Suite (Bootstrap 5.3 + TOTP 2FA)
   Giao diện public giữ nguyên theme gốc, chỉ bổ sung cửa sổ quản trị
   ========================================================== */
(function () {
  'use strict';
  const API = window.APP_API || 'api.php';
  const root = document.getElementById('cm-admin-root');
  if (!root) return;

  const BS_CSS = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css';
  const QR_JS = 'https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js';
  let bsLoaded = false;

  const loadCss = (href) => new Promise((res) => {
    if ([...document.styleSheets].some((s) => s.href && s.href.includes('bootstrap.min.css'))) return res();
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href;
    l.onload = res; l.onerror = res; document.head.appendChild(l);
  });
  const loadJs = (src) => new Promise((res) => {
    if (window.QRCode) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s);
  });

  async function api(path, opts = {}) {
    const r = await fetch(API + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts,
    });
    let d = {};
    try { d = await r.json(); } catch (_) {}
    if (!r.ok) throw new Error(d.error || 'Yêu cầu thất bại (' + r.status + ')');
    return d;
  }

  function notify(msg, type = 'success') {
    const box = document.createElement('div');
    box.className = 'alert alert-' + (type === 'error' ? 'danger' : type) + ' shadow-sm';
    box.style.cssText = 'position:fixed;top:16px;right:16px;z-index:2000;min-width:260px;animation:cmPop .2s ease';
    box.textContent = msg;
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3400);
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  let state = { step: 'login', user: null, pending: null, settings: {}, otpauth: null, tab: 'general' };

  async function boot() {
    await loadCss(BS_CSS);
    bsLoaded = true;
    try {
      const d = await api('?action=session');
      if (d.ok) {
        state.step = 'panel';
        state.user = d.user;
        state.settings = (await api('?action=data')).settings || {};
      }
    } catch (_) { state.step = 'login'; }
    render();
  }

  function frame(inner, wide = false) {
    root.innerHTML = `<div class="cm-modal-backdrop" id="cm-backdrop">
      <div class="cm-modal-panel card border-0 shadow-lg overflow-hidden" style="width:min(${wide ? 1060 : 440}px,100%);max-height:92vh;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Segoe UI',sans-serif">
        ${inner}
      </div>
    </div>`;
    root.querySelector('#cm-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'cm-backdrop') close();
    });
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  }

  function close() { root.innerHTML = ''; }

  function header(title, sub) {
    return `<div class="px-4 py-3 text-white d-flex align-items-center justify-content-between" style="background:linear-gradient(120deg,#24272b,#2b2e32);border-bottom:3px solid #fd8438">
      <div><div class="fw-bold" style="letter-spacing:.3px"><i class="fas fa-user-shield me-2" style="color:#fd8438"></i>${esc(title)}</div>
      <div class="small opacity-75">${esc(sub)}</div></div>
      <button type="button" class="btn-close btn-close-white" data-close aria-label="Đóng"></button>
    </div>`;
  }

  // ---------- LOGIN (2 bước: mật khẩu -> mã 2FA) ----------
  function renderLogin(err = '', step = state.step) {
    const twoFa = step === '2fa';
    frame(`${header('CODEMMO.VN · Quản trị', twoFa ? 'Bước 2 / 2 — Xác thực 2FA' : 'Đăng nhập an toàn')}
      <div class="p-4">
        ${err ? `<div class="alert alert-danger py-2 small">${esc(err)}</div>` : ''}
        ${!twoFa ? `<form id="cm-step1">
          <div class="mb-3"><label class="form-label small fw-semibold">Tài khoản</label>
            <div class="input-group"><span class="input-group-text bg-light"><i class="fas fa-user text-secondary"></i></span>
            <input class="form-control" name="username" value="admin" autocomplete="username" required></div></div>
          <div class="mb-3"><label class="form-label small fw-semibold">Mật khẩu</label>
            <div class="input-group"><span class="input-group-text bg-light"><i class="fas fa-lock text-secondary"></i></span>
            <input class="form-control" name="password" type="password" autocomplete="current-password" placeholder="Nhập mật khẩu" required></div></div>
          <button class="btn w-100 fw-bold text-white" type="submit" style="background:#fd8438;border:0">TIẾP TỤC <i class="fas fa-arrow-right ms-1"></i></button>
          <div class="form-text mt-2 text-center">Mặc định: <code>admin</code> / <code>Codemmo@2026</code> — nên đổi ngay trong Admin</div>
        </form>` : `<form id="cm-step2">
          <div class="text-center mb-3"><div class="display-6 mb-1"><i class="fas fa-shield-alt text-warning"></i></div>
            <div class="fw-semibold">Nhập mã 6 số từ ứng dụng Auth</div>
            <div class="small text-secondary">Google Authenticator · Authy · Microsoft Authenticator</div></div>
          <input class="form-control form-control-lg text-center fw-bold" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000 000" autocomplete="one-time-code" required style="letter-spacing:.5em">
          <button class="btn w-100 fw-bold text-white mt-3" type="submit" style="background:#fd8438;border:0">XÁC MINH & VÀO ADMIN</button>
          <button class="btn btn-link btn-sm w-100 mt-1 text-secondary" type="button" id="cm-back">← Quay lại</button>
        </form>`}
      </div>`);

    root.querySelector('#cm-step1')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        const d = await api('?action=login', { method: 'POST', body: JSON.stringify({ username: f.username.value.trim(), password: f.password.value }) });
        state.user = d.user;
        if (d.require2fa) { state.step = '2fa'; state.pending = d.ticket; renderLogin('', '2fa'); }
        else { await openPanel(); }
      } catch (ex) { renderLogin(ex.message, 'login'); }
    });

    root.querySelector('#cm-step2')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = e.target.code.value.replace(/\D/g, '');
      try {
        await api('?action=verify2fa', { method: 'POST', body: JSON.stringify({ ticket: state.pending, code }) });
        await openPanel();
      } catch (ex) { renderLogin(ex.message, '2fa'); }
    });
    root.querySelector('#cm-back')?.addEventListener('click', () => { state.step = 'login'; renderLogin(); });
  }

  async function openPanel() {
    state.step = 'panel';
    const d = await api('?action=data');
    state.settings = d.settings || {};
    const sec = (await api('?action=security')).security || {};
    state.security = sec;
    renderPanel();
    notify('Đăng nhập thành công · 2FA đã xác thực');
  }

  // ---------- ADMIN PANEL ----------
  function renderPanel() {
    const s = state.settings, sec = state.security || {};
    const tabs = [
      ['general', 'fa-sliders-h', 'Nội dung site'],
      ['security', 'fa-shield-alt', 'Bảo mật & 2FA'],
      ['sessions', 'fa-history', 'Phiên đăng nhập'],
      ['logs', 'fa-list-alt', 'Nhật ký'],
    ];
    frame(`${header('CODEMMO.VN · Admin Control', 'Xác thực 2FA · Phiên được mã hoá · Nhật ký đầy đủ', true)}
      <div class="d-flex flex-column flex-md-row overflow-auto" style="flex:1;min-height:0">
        <nav class="p-3 border-end bg-light flex-shrink-0" style="min-width:200px">
          <div class="small text-uppercase text-secondary fw-bold px-2 mb-2" style="font-size:10px;letter-spacing:1px">Hệ thống</div>
          ${tabs.map(([id, ico, label]) => `<button class="btn btn-sm w-100 text-start mb-1 ${state.tab === id ? 'btn-dark' : 'btn-light'}" data-tab="${id}">
            <i class="fas ${ico} me-2" style="color:${state.tab === id ? '#fd8438' : '#6c757d'}"></i>${label}</button>`).join('')}
          <hr><div class="px-2 small text-secondary"><i class="fas fa-user-circle me-1"></i>${esc(state.user)}</div>
          <button class="btn btn-sm btn-outline-danger w-100 mt-3" id="cm-logout"><i class="fas fa-sign-out-alt me-1"></i>Đăng xuất</button>
        </nav>
        <div class="p-4 overflow-auto flex-grow-1" id="cm-tab-body" style="background:#f8f9fa"></div>
      </div>`, true);

    root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.tab; renderPanel(); }));
    root.querySelector('#cm-logout').addEventListener('click', async () => {
      try { await api('?action=logout', { method: 'POST' }); } catch (_) {}
      state.step = 'login'; close(); notify('Đã đăng xuất an toàn', 'secondary');
    });
    renderTab(s, sec);
  }

  async function renderTab(s, sec) {
    const body = root.querySelector('#cm-tab-body');
    if (!body) return;
    if (state.tab === 'general') {
      body.innerHTML = `<div class="d-flex align-items-center justify-content-between mb-3">
          <h6 class="fw-bold mb-0">Cấu hình nội dung hiển thị</h6>
          <span class="badge text-bg-success"><i class="fas fa-circle me-1" style="font-size:8px"></i>Đồng bộ trực tiếp</span>
        </div>
        <form id="cm-settings">
          <div class="mb-3"><label class="form-label small fw-semibold">Tiêu đề Hero</label>
            <input class="form-control" name="heroTitle" value="${esc(s.heroTitle || '')}" required></div>
          <div class="mb-3"><label class="form-label small fw-semibold">Mô tả Hero</label>
            <input class="form-control" name="heroText" value="${esc(s.heroText || '')}" required></div>
          <div class="mb-3"><label class="form-label small fw-semibold">Banner khuyến mãi (marquee)</label>
            <input class="form-control" name="bannerText" value="${esc(s.bannerText || '')}" required></div>
          <div class="mb-3"><label class="form-label small fw-semibold">Tênwebsite / branding</label>
            <input class="form-control" name="siteName" value="${esc(s.siteName || 'CODEMMO.VN')}" required></div>
          <button class="btn fw-bold text-white px-4" type="submit" style="background:#fd8438;border:0"><i class="fas fa-save me-1"></i>LƯU THAY ĐỔI</button>
        </form>`;
      body.querySelector('#cm-settings').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        const data = Object.fromEntries([...f.elements].filter((x) => x.name).map((x) => [x.name, x.value.trim()]));
        try {
          await api('?action=section', { method: 'POST', body: JSON.stringify({ section: 'settings', data }) });
          state.settings = { ...state.settings, ...data };
          applyPublicSettings(state.settings);
          notify('Đã lưu & cập nhật giao diện');
        } catch (ex) { notify(ex.message, 'error'); }
      });
    } else if (state.tab === 'security') {
      body.innerHTML = `<h6 class="fw-bold mb-3">Bảo mật tài khoản & Xác thực 2 bước (TOTP)</h6>
        <div class="row g-3">
          <div class="col-md-6"><div class="card border-0 shadow-sm h-100"><div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="fw-semibold"><i class="fas fa-key me-2 text-warning"></i>Đổi mật khẩu</span>
              ${sec.passwordChanged ? '<span class="badge text-bg-secondary">Đã đổi</span>' : ''}
            </div>
            <form id="cm-pwd">
              <input class="form-control form-control-sm mb-2" name="currentPassword" type="password" placeholder="Mật khẩu hiện tại" required>
              <input class="form-control form-control-sm mb-2" name="newPassword" type="password" placeholder="Mật khẩu mới (≥ 8 ký tự)" minlength="8" required>
              <button class="btn btn-sm btn-dark" type="submit">Cập nhật mật khẩu</button>
            </form>
          </div></div></div>
          <div class="col-md-6"><div class="card border-0 shadow-sm h-100"><div class="card-body">
            <div class="fw-semibold mb-2"><i class="fas fa-mobile-alt me-2 text-primary"></i>Google Authenticator (TOTP)</div>
            <div id="cm-2fa-area">${sec.totpEnabled
              ? `<div class="alert alert-success py-2 small mb-0"><i class="fas fa-check-circle me-1"></i>2FA đã <b>BẬT</b> · Mọi lần đăng nhập đều cần mã 6 số.</div>
                 <button class="btn btn-sm btn-outline-danger mt-2" id="cm-2fa-disable">Tắt 2FA</button>`
              : `<div class="small text-secondary mb-2">Chưa bật 2FA. Quét mã QR bằng app Auth để kích hoạt.</div>
                 <button class="btn btn-sm fw-bold text-white" id="cm-2fa-start" style="background:#fd8438;border:0"><i class="fas fa-qrcode me-1"></i>BẬT 2FA</button>`}</div>
          </div></div></div>
        </div>`;
      body.querySelector('#cm-pwd')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        try {
          await api('?action=password', { method: 'POST', body: JSON.stringify({ currentPassword: f.currentPassword.value, newPassword: f.newPassword.value }) });
          f.reset(); notify('Đã đổi mật khẩu admin');
        } catch (ex) { notify(ex.message, 'error'); }
      });
      body.querySelector('#cm-2fa-start')?.addEventListener('click', async () => {
        try {
          const d = await api('?action=2fa/setup', { method: 'POST' });
          state.otpauth = d;
          render2faSetup(d);
        } catch (ex) { notify(ex.message, 'error'); }
      });
      body.querySelector('#cm-2fa-disable')?.addEventListener('click', async () => {
        const code = prompt('Nhập mã 6 số từ app Auth để xác nhận tắt 2FA:');
        if (!code) return;
        try { await api('?action=2fa/disable', { method: 'POST', body: JSON.stringify({ code }) }); notify('Đã tắt 2FA', 'secondary'); renderPanel(); }
        catch (ex) { notify(ex.message, 'error'); }
      });
    } else if (state.tab === 'sessions') {
      const d = await api('?action=sessions');
      body.innerHTML = `<h6 class="fw-bold mb-3">Phiên đăng nhập hoạt động</h6>
        <div class="table-responsive"><table class="table table-sm table-hover bg-white rounded shadow-sm align-middle">
          <thead class="table-light"><tr><th>Thiết bị / IP</th><th>Tạo lúc</th><th>Hết hạn</th><th></th></tr></thead>
          <tbody>${(d.sessions || []).map((x) => `<tr><td><span class="badge text-bg-dark">${x.current ? 'HIỆN TẠI' : 'KHÁC'}</span> ${esc(ipShort(x.ip))}</td>
            <td class="small">${esc(fmt(x.created))}</td><td class="small">${esc(fmt(x.expires))}</td>
            <td>${x.current ? '<span class="text-success small"><i class="fas fa-shield-alt"></i></span>' : `<button class="btn btn-sm btn-outline-danger revoke" data-id="${esc(x.id)}">Thu hồi</button>`}</td></tr>`).join('')}</tbody>
        </table></div>`;
      body.querySelectorAll('.revoke').forEach((b) => b.addEventListener('click', async () => {
        try { await api('?action=sessions/revoke', { method: 'POST', body: JSON.stringify({ id: b.dataset.id }) }); renderTab(); notify('Đã thu hồi phiên'); }
        catch (ex) { notify(ex.message, 'error'); }
      }));
    } else if (state.tab === 'logs') {
      const d = await api('?action=logs');
      body.innerHTML = `<h6 class="fw-bold mb-3">Nhật ký bảo mật (gần nhất)</h6>
        <div class="table-responsive"><table class="table table-sm table-hover bg-white rounded shadow-sm">
          <thead class="table-light"><tr><th>Thời gian</th><th>Hành động</th><th>Chi tiết</th></tr></thead>
          <tbody>${(d.logs || []).slice().reverse().map((x) => `<tr><td class="small text-nowrap">${esc(fmt(x.time))}</td>
            <td><span class="badge ${x.ok ? 'text-bg-success' : 'text-bg-danger'}">${esc(x.event)}</span></td>
            <td class="small">${esc(x.detail || '')}</td></tr>`).join('') || '<tr><td colspan="3" class="text-center text-secondary">Chưa có bản ghi</td></tr>'}</tbody>
        </table></div>`;
    }
  }

  function render2faSetup(d) {
    const body = root.querySelector('#cm-tab-body');
    body.innerHTML = `<h6 class="fw-bold mb-3">Kích hoạt xác thực 2 bước</h6>
      <div class="row g-3 align-items-center">
        <div class="col-sm-5 text-center"><div class="p-3 bg-white rounded border d-inline-block" id="cm-qr"></div>
          <div class="small text-secondary mt-2">Quét bằng Google Authenticator / Authy</div></div>
        <div class="col-sm-7">
          <div class="small text-secondary mb-1">Hoặc nhập khóa bí mật thủ công:</div>
          <code class="d-block p-2 bg-white border rounded mb-3 user-select-all">${esc(d.secret)}</code>
          <form id="cm-2fa-confirm">
            <label class="form-label small fw-semibold">Nhập mã 6 số để xác nhận</label>
            <input class="form-control mb-2" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required>
            <button class="btn fw-bold text-white" style="background:#fd8438;border:0" type="submit">KÍCH HOẠT 2FA</button>
          </form>
        </div>
      </div>`;
    if (window.QRCode) window.QRCode.toCanvas(root.querySelector('#cm-qr'), d.otpauth, { width: 190, margin: 1 });
    else loadJs(QR_JS).then(() => window.QRCode?.toCanvas(root.querySelector('#cm-qr'), d.otpauth, { width: 190, margin: 1 }));
    body.querySelector('#cm-2fa-confirm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api('?action=2fa/enable', { method: 'POST', body: JSON.stringify({ secret: d.secret, code: e.target.code.value.replace(/\D/g, '') }) });
        notify('Đã bật 2FA thành công'); renderPanel(); }
      catch (ex) { notify(ex.message, 'error'); }
    });
  }

  function applyPublicSettings(s) {
    if (s.heroTitle) {
      const h = document.querySelector('.hero-title'); if (h) h.textContent = s.heroTitle;
      document.title = s.heroTitle + ' | CODEMMO.VN';
    }
    if (s.heroText) { const p = document.querySelector('.hero-text'); if (p) p.textContent = s.heroText; }
    if (s.bannerText) { const m = document.querySelector('.promo-bar marquee'); if (m) m.innerHTML = '<em>HOT</em> ' + esc(s.bannerText); }
  }

  const fmt = (t) => { try { return new Date(t).toLocaleString('vi-VN'); } catch { return '—'; } };
  const ipShort = (ip) => (ip === 'unknown' ? 'Không xác định' : String(ip).slice(0, 32));

  document.getElementById('cm-admin-open').addEventListener('click', () => {
    if (root.innerHTML) { close(); return; }
    if (!bsLoaded) boot(); else if (state.step === 'panel') renderPanel(); else renderLogin();
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.innerHTML) close(); });

  boot();
})();
