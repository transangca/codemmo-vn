/* DICHVU.INFO — tương tác nhẹ + quản trị có xác thực */
(function () {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const API = window.V79_API || 'api.php';

  const toast = (msg) => {
    const t = $('#dv-toast');
    if (!t) return;
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.style.display = 'none'), 2800);
  };

  async function api(path, opts = {}) {
    const r = await fetch(API + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts,
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Lỗi ' + r.status);
    return d;
  }

  const open = (id) => $$('.dv-modal').forEach((m) => m.classList.toggle('open', m.id === id));
  const close = () => $$('.dv-modal').forEach((m) => m.classList.remove('open'));
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target.classList.contains('dv-modal')) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  async function loadData() {
    try {
      const d = await api('?action=data');
      const s = d.settings || {};
      if (s.heroTitle) {
        $('.hero-title').textContent = s.heroTitle;
        document.title = s.heroTitle + ' | DICHVU.INFO';
      }
      if (s.heroText) $('.hero-text').textContent = s.heroText;
      if (s.bannerText) $('.promo-bar marquee').innerHTML = '<em>HOT</em> ' + s.bannerText;
      if (s.admin && $('#dv-panel')) fillForm(s);
    } catch (_) {}
  }

  function fillForm(s) {
    $('#dv-cfg-form').heroTitle.value = s.heroTitle || '';
    $('#dv-cfg-form').heroText.value = s.heroText || '';
    $('#dv-cfg-form').bannerText.value = s.bannerText || '';
  }

  $('#dv-admin-open')?.addEventListener('click', async () => {
    try {
      const d = await api('?action=session');
      if (d.ok) { fillForm((await api('?action=data')).settings || {}); open('dv-panel'); }
      else open('dv-login');
    } catch (_) { open('dv-login'); }
  });

  $('#dv-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#dv-err'); err.textContent = '';
    const f = e.target;
    try {
      await api('?action=login', { method: 'POST', body: JSON.stringify({ username: f.username.value.trim(), password: f.password.value }) });
      f.password.value = '';
      const d = await api('?action=data');
      fillForm(d.settings || {});
      open('dv-panel');
      toast('Đăng nhập thành công');
    } catch (ex) { err.textContent = ex.message; }
  });

  $('#dv-cfg-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#dv-cfg-err'); err.textContent = '';
    const f = e.target;
    try {
      const data = { heroTitle: f.heroTitle.value.trim(), heroText: f.heroText.value.trim(), bannerText: f.bannerText.value.trim() };
      await api('?action=section', { method: 'POST', body: JSON.stringify({ section: 'settings', data }) });
      $('.hero-title').textContent = data.heroTitle;
      $('.hero-text').textContent = data.heroText;
      $('.promo-bar marquee').innerHTML = '<em>HOT</em> ' + data.bannerText;
      document.title = data.heroTitle + ' | DICHVU.INFO';
      toast('Đã lưu nội dung');
    } catch (ex) { err.textContent = ex.message; }
  });

  $('#dv-logout')?.addEventListener('click', async () => {
    try { await api('?action=logout', { method: 'POST' }); } catch (_) {}
    close();
    toast('Đã đăng xuất');
  });

  /* Mobile menu + mượt mà */
  $('.menu-toggle')?.addEventListener('click', () => {
    $('#mobile-menu')?.classList.add('show');
    $('.mobile-menu-overlay')?.classList.add('show');
  });
  $('.mobile-menu-toggle,.mobile-menu-overlay')?.addEventListener('click', () => {
    $('#mobile-menu')?.classList.remove('show');
    $('.mobile-menu-overlay')?.classList.remove('show');
  });

  loadData();
})();
