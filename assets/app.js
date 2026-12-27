/* V79 Portal UI + Admin authentication (PHP/Node-compatible static frontend) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const API_BASE = (window.V79_API || 'api.php').replace(/\/$/, '');
  let authed = false;

  const api = async (path, opts = {}) => {
    const res = await fetch(API_BASE + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  };

  const toast = (msg, err) => {
    const wrap = $('#v79-toast');
    if (!wrap) return;
    const d = document.createElement('div');
    if (err) d.className = 'err';
    d.textContent = msg;
    wrap.appendChild(d);
    setTimeout(() => d.remove(), 3200);
  };

  function open(id) {
    $$('.v79-modal').forEach((m) => m.classList.remove('open'));
    const m = document.getElementById(id);
    if (m) m.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    $$('.v79-modal').forEach((m) => m.classList.remove('open'));
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-modal]');
    if (opener) { e.preventDefault(); open(opener.dataset.modal); return; }
    if (e.target.closest('[data-close]') || e.target.classList.contains('v79-modal')) { close(); return; }
    const tab = e.target.closest('[data-col]');
    if (tab) {
      $$('.v79-dash-tabs button').forEach((b) => b.classList.toggle('active', b === tab));
      const table = $('.v79-dash-table');
      table.classList.toggle('hide-day', tab.dataset.col === 'month');
      table.classList.toggle('hide-month', tab.dataset.col === 'day');
      return;
    }
    const atab = e.target.closest('[data-tab]');
    if (atab) {
      $$('.v79-admin-nav button').forEach((b) => b.classList.toggle('active', b === atab));
      $$('.v79-admin-tab').forEach((p) => p.classList.toggle('active', p.id === atab.dataset.tab));
      return;
    }
    if (e.target.closest('.v79-product, .v79-mini-card button')) toast('Đang tải game...');
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  // Live clock + animated jackpot (giữ nguyên chuyển động)
  let tick = 0;
  setInterval(() => {
    tick++;
    const c = $('#live-clock');
    if (c) {
      const d = new Date();
      c.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
    }
    const jp = $('#live-jackpot');
    if (jp && tick % 4 === 0) {
      const arr = (jp.textContent || '23504572').replace(/\s/g, '').split('');
      const i = Math.floor(Math.random() * arr.length);
      arr[i] = String((Number(arr[i]) + 1) % 10);
      jp.textContent = arr.join(' ');
      const cfg = $('#cfg-jackpot'); if (cfg) cfg.value = jp.textContent;
    }
  }, 1000);

  // Admin login
  const form = $('#admin-login-form');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#login-err');
    err.textContent = '';
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify({
        username: form.username.value.trim(), password: form.password.value,
      }) });
      authed = true;
      close();
      toast('Đăng nhập quản trị thành công');
      open('modal-admin');
      syncConfig();
    } catch (ex) { err.textContent = ex.message; }
    finally { btn.disabled = false; }
  });

  const out = $('#admin-logout');
  if (out) out.addEventListener('click', async () => {
    try { await api('/api/admin/logout', { method: 'POST' }); } catch (_) {}
    authed = false;
    close();
    toast('Đã đăng xuất');
  });

  async function syncConfig() {
    try {
      const data = await api('/api/data');
      if (data.settings) {
        if (data.settings.bannerText) $('.v79-top-promo marquee').textContent = data.settings.bannerText + ' · TẶNG CODE 0Đ GHỊ CHÚ HỘ ĐỔI QUÀ';
        if (data.settings.jackpot) $('#live-jackpot').textContent = data.settings.jackpot;
      }
    } catch (_) { /* chạy độc lập khi không có backend */ }
  }

  const saveCfg = $('#cfg-save');
  if (saveCfg) saveCfg.addEventListener('click', async () => {
    try {
      await api('/api/admin/section', { method: 'POST', body: JSON.stringify({ section: 'settings', data: {
        siteName: $('#cfg-site').value, hotline: $('#cfg-hotline').value,
        bannerText: $('#cfg-banner').value, jackpot: $('#cfg-jackpot').value,
      } }) });
      $('.v79-top-promo marquee').textContent = $('#cfg-banner').value;
      $('.v79-hotline b').textContent = $('#cfg-hotline').value;
      $('#live-jackpot').textContent = $('#cfg-jackpot').value;
      toast('Đã lưu cấu hình');
    } catch (ex) { toast(ex.message, true); }
  });

  const saveNotify = $('#notify-save');
  if (saveNotify) saveNotify.addEventListener('click', () => {
    $('.v79-bottom-toast b').textContent = $('#notify-title').value;
    $('.v79-bottom-toast p').innerHTML = $('#notify-body').value + ' - <u>ĐỔI QUÀ</u>';
    toast('Đã cập nhật thông báo');
  });

  const savePwd = $('#pwd-save');
  if (savePwd) savePwd.addEventListener('click', async () => {
    const msg = $('#pwd-msg'); msg.textContent = '';
    try {
      await api('/api/admin/password', { method: 'POST', body: JSON.stringify({
        currentPassword: $('#pwd-old').value, newPassword: $('#pwd-new').value,
      }) });
      $('#pwd-old').value = ''; $('#pwd-new').value = '';
      toast('Đã đổi mật khẩu admin');
    } catch (ex) { msg.textContent = ex.message; }
  });

  syncConfig();
})();
