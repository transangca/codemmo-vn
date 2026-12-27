/* CODEMMO.VN — Shared portal navigation, auth state, footer */
window.CMSite = (function () {
  const C = window.CM;
  const nav = (active = '') => `<nav class="navbar navbar-expand-lg cm-portal-nav sticky-top">
    <div class="container">
      <a class="navbar-brand d-flex align-items-center gap-2" href="/">
        ${C.icon3d('code', 32)}<span>CODEMMO<span class="cm-gradient-text">.VN</span></span>
      </a>
      <button class="navbar-toggler border-0" data-bs-toggle="collapse" data-bs-target="#siteNav"><span class="navbar-toggler-icon"></span></button>
      <div class="collapse navbar-collapse" id="siteNav">
        <ul class="navbar-nav mx-auto gap-1">
          ${[['/', 'ti ti-home', C.t('home')], ['/cong-dong', 'ti ti-users', C.t('community')],
             ['/danh-muc', 'ti ti-layout-grid', C.t('market')], ['/giao-dien', 'ti ti-palette', C.t('themes')],
             ['/ma-nguon', 'ti ti-code', C.t('sources')], ['/bai-viet', 'ti ti-news', C.t('blog')],
             ['/nap-tien', 'ti ti-wallet', C.t('wallet')]].map(([href, ico, label]) =>
            `<li class="nav-item"><a class="nav-link ${active === href ? 'active' : ''}" href="${href}"><i class="${ico} me-1"></i>${label}</a></li>`).join('')}
        </ul>
        <div class="d-flex align-items-center gap-2" id="navAuth">${skeletonNav()}</div>
      </div>
    </div>
  </nav>`;

  const skeletonNav = () => '<div class="skel" style="width:140px;height:32px"></div>';

  async function mountAuth(box) {
    let boot;
    try { boot = await C.api('boot'); } catch { boot = { user: null }; }
    const u = boot.user;
    box.innerHTML = `${C.langSwitcher()}
      ${u ? `<a class="btn btn-sm btn-outline-light" href="/ho-so">${C.avatar(u, 26)} <span class="ms-1 d-none d-md-inline">${C.esc(u.displayName)}</span> ${C.badge(u)}</a>
        <a class="btn btn-sm cm-btn-orange" href="/nap-tien">${C.money(u.balance)}</a>
        <button class="btn btn-sm btn-outline-light" id="siteLogout"><i class="ti ti-logout"></i></button>`
        : `<a class="btn btn-sm btn-outline-light" href="/dang-nhap">${C.t('login')}</a>
           <a class="btn btn-sm cm-btn-orange" href="/dang-ky">${C.t('register')}</a>`}`;
    C.bindLang();
    box.querySelector('#siteLogout')?.addEventListener('click', async () => {
      await C.api('logout', { method: 'POST' }); location.href = '/';
    });
    return boot;
  }

  async function requireUser() {
    try { const d = await C.api('auth/session'); if (d.user) return d.user; } catch {}
    location.href = '/dang-nhap?next=' + encodeURIComponent(location.pathname + location.search);
    return null;
  }

  return { nav, mountAuth, requireUser };
})();
