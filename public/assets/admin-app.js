/* CODEMMO.VN — Separate Admin Control Center (Tabler + SweetAlert2 + Skeleton + Chart.js) */
(function () {
  'use strict';
  const { api, esc, money, timeAgo, avatar, badge, toast, skeleton, icon3d, langSwitcher, bindLang, t } = window.CM;
  const app = document.getElementById('app');
  let cfg = null, page = 'overview', chart = null, twoFa = null;

  const NAV = [
    ['overview', 'ti ti-dashboard', 'Tổng quan'],
    ['content', 'ti ti-file-text', 'Bài viết & Nội dung'],
    ['listings', 'ti ti-layout-grid', 'Duyệt Theme / Source'],
    ['users', 'ti ti-users', 'Thành viên & Tích xanh'],
    ['wallet', 'ti ti-wallet', 'Ví & Nạp tiền'],
    ['comments', 'ti ti-message-circle', 'Bình luận'],
    ['messages', 'ti ti-mail', 'Tin nhắn thành viên'],
    ['settings', 'ti ti-settings', 'Cấu hình & SEO'],
    ['security', 'ti ti-shield-lock', 'Bảo mật & 2FA'],
  ];

  async function boot() {
    try { cfg = await api('boot'); } catch { cfg = { admin: false, user: null, settings: {} }; }
    if (!cfg.admin) return renderLogin();
    renderShell();
  }

  function renderLogin() {
    app.innerHTML = `<div class="admin-login"><div class="card p-4 animate__animated animate__fadeInUp">
      <div class="text-center mb-4">
        <div class="d-inline-block mb-3">${icon3d('admin', 56)}</div>
        <h3 class="mb-1 fw-bold">CODEMMO<span class="cm-gradient-text">.VN</span></h3>
        <div class="text-muted small">Admin Control Center · Xác thực 2 bước</div>
      </div>
      <div id="login-box">${skeleton(3, 46)}</div>
    </div></div>`;
    setTimeout(() => { document.getElementById('login-box').innerHTML = loginForm(false); bindLogin(); }, 350);
  }

  function loginForm(step2) {
    return step2 ? `<form id="f2">
        <div class="alert alert-info py-2 small"><i class="ti ti-shield-check me-1"></i>Mở Google Authenticator / Authy và nhập mã 6 số</div>
        <label class="form-label small fw-semibold">Mã xác thực 2FA</label>
        <input class="form-control form-control-lg text-center mb-3" name="code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="000000" style="letter-spacing:.45em" required>
        <button class="btn cm-btn-orange w-100" type="submit">Xác minh & vào Admin</button>
        <button class="btn btn-link btn-sm w-100 text-muted mt-1" type="button" id="back1">← Quay lại</button>
      </form>` : `<form id="f1">
        <label class="form-label small fw-semibold">Tài khoản</label>
        <div class="input-group mb-3"><span class="input-group-text"><i class="ti ti-user"></i></span>
          <input class="form-control" name="username" value="admin" required autocomplete="username"></div>
        <label class="form-label small fw-semibold">Mật khẩu</label>
        <div class="input-group mb-3"><span class="input-group-text"><i class="ti ti-lock"></i></span>
          <input class="form-control" name="password" type="password" required autocomplete="current-password" placeholder="••••••••"></div>
        <button class="btn cm-btn-orange w-100" type="submit">Tiếp tục <i class="ti ti-arrow-right ms-1"></i></button>
        <div class="form-text mt-2 text-center">Mặc định: <code>admin</code> / <code>Codemmo@2026</code></div>
        <div class="text-center mt-3"><a href="/" class="small text-muted">← Về trang chủ</a></div>
      </form>`;
  }

  function bindLogin(pending) {
    document.getElementById('f1')?.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      try {
        const d = await api('login', { method: 'POST', body: { username: f.username.value, password: f.password.value } });
        if (d.require2fa) {
          document.getElementById('login-box').innerHTML = loginForm(true);
          bindLogin(d.ticket);
        } else { await boot(); toast('Chào mừng trở lại, Admin'); }
      } catch (ex) { Swal.fire('Đăng nhập thất bại', ex.message, 'error'); }
    });
    document.getElementById('f2')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('verify2fa', { method: 'POST', body: { ticket: pending, code: e.target.code.value.replace(/\D/g, '') } });
        await boot(); toast('Xác thực 2FA thành công');
      } catch (ex) { Swal.fire('Mã 2FA sai', ex.message, 'error'); }
    });
    document.getElementById('back1')?.addEventListener('click', () => {
      document.getElementById('login-box').innerHTML = loginForm(false); bindLogin();
    });
  }

  function renderShell() {
    app.innerHTML = `<div class="page">
      <header class="navbar navbar-expand-lg cm-navbar navbar-dark sticky-top">
        <div class="container-fluid px-3 px-lg-4">
          <a class="navbar-brand d-flex align-items-center gap-2" href="/">
            ${icon3d('admin', 32)}<span class="fw-bold">CODEMMO<span class="cm-gradient-text">.VN</span></span>
            <span class="badge bg-orange-lt ms-1">ADMIN</span>
          </a>
          <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#admNav"><span class="navbar-toggler-icon"></span></button>
          <div class="collapse navbar-collapse" id="admNav">
            <div class="ms-auto d-flex align-items-center gap-2">${langSwitcher()}
              <a href="/" class="btn btn-sm btn-outline-light" target="_blank"><i class="ti ti-external-link"></i> Xem web</a>
              <button class="btn btn-sm btn-outline-light" id="admLogout"><i class="ti ti-logout"></i> Đăng xuất</button>
            </div>
          </div>
        </div>
      </header>
      <div class="container-fluid px-3 px-lg-4 py-4">
        <div class="row g-4">
          <aside class="col-lg-3 col-xl-2">
            <div class="list-group list-group-flush rounded-3 shadow-sm border bg-white sticky-top" style="top:76px">
              <div class="px-3 py-3 border-bottom small text-muted fw-bold text-uppercase">Điều khiển</div>
              ${NAV.map(([id, ico, label]) => `<button class="list-group-item list-group-item-action border-0 py-3 ${page === id ? 'active' : ''}" data-page="${id}">
                <i class="${ico} me-2"></i>${label}</button>`).join('')}
            </div>
          </aside>
          <main class="col-lg-9 col-xl-10"><div id="admMain">${skeleton(5, 110)}</div></main>
        </div>
      </div>
    </div>`;
    bindLang(() => renderShell());
    app.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => {
      page = b.dataset.page;
      app.querySelectorAll('[data-page]').forEach((x) => x.classList.toggle('active', x === b));
      renderPage();
    }));
    document.getElementById('admLogout').addEventListener('click', async () => {
      await api('logout', { method: 'POST' }); location.href = '/admin';
    });
    renderPage();
  }

  async function renderPage() {
    const main = document.getElementById('admMain');
    main.innerHTML = skeleton(5, 110);
    try {
      if (page === 'overview') await viewOverview(main);
      else if (page === 'content') await viewContent(main);
      else if (page === 'listings') await viewListings(main);
      else if (page === 'users') await viewUsers(main);
      else if (page === 'wallet') await viewWallet(main);
      else if (page === 'comments') await viewComments(main);
      else if (page === 'messages') await viewMessages(main);
      else if (page === 'settings') await viewSettings(main);
      else if (page === 'security') await viewSecurity(main);
    } catch (ex) { main.innerHTML = `<div class="alert alert-danger">${esc(ex.message)}</div>`; }
  }

  async function viewOverview(main) {
    const d = await api('admin/overview');
    const cards = [
      ['Bài đăng', d.counts.posts, 'blog'], ['Thành viên', d.counts.users, 'community'],
      ['Giao diện', d.counts.themes, 'theme'], ['Mã nguồn', d.counts.sources, 'code'],
      ['Đơn hàng', d.counts.orders, 'chart'], ['Doanh thu', money(d.counts.revenue), 'wallet'],
    ];
    main.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-4">
        <div><h2 class="fw-bold mb-0">Tổng quan hệ thống</h2><div class="text-muted small">CODEMMO.VN · Theo dõi toàn bộ hoạt động theo thời gian thực</div></div>
        <span class="badge bg-success-lt"><i class="ti ti-circle-check"></i> Hệ thống ổn định</span>
      </div>
      <div class="row g-3 mb-4">${cards.map(([l, v, ic]) => `<div class="col-6 col-md-4 col-xl-2">
        <div class="card stat-card p-3 h-100"><div class="d-flex justify-content-between align-items-start">
          <div><div class="text-muted small">${l}</div><div class="h2 fw-bold mt-1 mb-0">${esc(v)}</div></div>${icon3d(ic, 44)}</div>
        </div></div>`).join('')}</div>
      <div class="row g-3">
        <div class="col-lg-7"><div class="card p-4"><div class="card-title fw-bold mb-3">Hoạt động nền tảng</div>
          <canvas id="cmChart" height="130"></canvas></div></div>
        <div class="col-lg-5"><div class="card p-4"><div class="card-title fw-bold mb-3">Nhật ký gần nhất</div>          <div class="table-responsive"><table class="table table-sm table-hover mb-0"><tbody>
            ${d.recent.slice().reverse().slice(0, 9).map((x) => `<tr><td class="small">${esc(x.event)}</td>
              <td class="small text-muted">${esc((x.detail || '').slice(0, 34))}</td>
              <td class="small text-end text-muted">${esc(timeAgo(Math.floor(new Date(x.time).getTime() / 1000)))}</td></tr>`).join('')}
          </tbody></table></div></div></div>
      </div>`;
    if (chart) chart.destroy();
    const cvs = document.getElementById('cmChart');
    chart = new Chart(cvs, {
      type: 'bar',
      data: { labels: ['Bài', 'User', 'Theme', 'Code', 'Order', 'Nạp', 'Comment'],
        datasets: [{ label: 'Số lượng', data: d.chart, backgroundColor: ['#fd8438','#6c8cff','#26c6da','#8e6bff','#66bb6a','#ffa726','#ec407a'], borderRadius: 8 }] },
      options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
  }

  async function viewContent(main) {
    const d = await api('admin/posts');
    main.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="fw-bold mb-0">Bài viết & Nội dung</h2>
      <button class="btn cm-btn-orange" id="newPost"><i class="ti ti-plus"></i> Đăng bài mới</button></div>
      <div class="card p-0 overflow-hidden"><div class="table-responsive"><table class="table table-hover mb-0"><thead class="table-light">
        <tr><th>Tiêu đề / Nội dung</th><th>Loại</th><th>Tác giả</th><th>Thời gian</th><th></th></tr></thead><tbody>
        ${d.posts.length ? d.posts.slice().reverse().map((p) => `<tr><td><div class="fw-semibold">${esc(p.title || (p.content || '').slice(0, 70))}</div>
          <div class="small text-muted">${esc((p.content || '').slice(0, 110))}</div></td>
          <td><span class="badge bg-azure-lt">${esc(p.type)}</span></td>
          <td class="small">${esc(p.authorId === 'admin' ? 'Admin' : p.authorId.slice(0, 8))}</td>
          <td class="small text-muted">${esc(timeAgo(p.created))}</td>
          <td><button class="btn btn-sm btn-outline-danger del-post" data-id="${p.id}"><i class="ti ti-trash"></i></button></td></tr>`).join('')
          : '<tr><td colspan="5" class="text-center text-muted py-5">Chưa có bài viết</td></tr>'}
      </tbody></table></div></div>`;
    document.getElementById('newPost').addEventListener('click', () => Swal.fire({
      title: 'Đăng bài viết / Giao diện mới', width: 650,
      html: `<div class="text-start">
        <label class="form-label small">Tiêu đề</label><input id="pTitle" class="form-control mb-2" placeholder="Tiêu đề bài viết / tên giao diện">
        <label class="form-label small">Loại</label><select id="pType" class="form-control mb-2">
          <option value="article">Bài viết / SEO</option><option value="theme">Giao diện website</option><option value="source">Mã nguồn</option></select>
        <label class="form-label small">Ảnh bìa (URL, tuỳ chọn)</label><input id="pImage" class="form-control mb-2" placeholder="https://...">
        <label class="form-label small">Nội dung</label><textarea id="pContent" class="form-control" rows="7" placeholder="Viết nội dung, mô tả giao diện, tính năng..."></textarea>
      </div>`, showCancelButton: true, confirmButtonText: 'Đăng ngay', confirmButtonColor: '#fd8438',
      preConfirm: async () => {
        try { return await api('admin/post/create', { method: 'POST', body: {
          title: document.getElementById('pTitle').value, type: document.getElementById('pType').value,
          image: document.getElementById('pImage').value, content: document.getElementById('pContent').value } }); }
        catch (e) { Swal.showValidationMessage(e.message); }
      }
    }).then((r) => { if (r.isConfirmed) { toast('Đã đăng bài'); renderPage(); } }));
    main.querySelectorAll('.del-post').forEach((b) => b.addEventListener('click', () => Swal.fire({
      title: 'Xoá bài này?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#d63939'
    }).then(async (r) => { if (r.isConfirmed) { await api('post/delete', { method: 'POST', body: { id: b.dataset.id } }); toast('Đã xoá'); renderPage(); } })));
  }

  async function viewListings(main) {
    const d = await api('admin/listings');
    const rows = [...d.themes.map((x) => ({ ...x, k: 'theme' })), ...d.sources.map((x) => ({ ...x, k: 'source' }))].reverse();
    main.innerHTML = `<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="fw-bold mb-0">Duyệt Giao diện & Mã nguồn</h2>
      <button class="btn cm-btn-orange" id="addListing"><i class="ti ti-plus"></i> Thêm sản phẩm</button></div>
      <div class="card p-0 overflow-hidden"><div class="table-responsive"><table class="table table-hover mb-0"><thead class="table-light">
        <tr><th>Sản phẩm</th><th>Loại</th><th>Giá</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
        ${rows.length ? rows.map((x) => `<tr><td><div class="fw-semibold">${esc(x.title)}</div>
          <div class="small text-muted">${esc((x.description || '').slice(0, 90))}</div>
          ${x.demoUrl ? `<a href="${esc(x.demoUrl)}" target="_blank" class="small"><i class="ti ti-external-link"></i> Demo</a>` : ''}</td>
          <td><span class="badge bg-indigo-lt">${x.kind === 'theme' ? 'Theme' : 'Source'}</span></td>
          <td class="fw-bold">${money(x.price)}</td>
          <td><span class="badge ${x.status === 'approved' ? 'bg-success-lt' : x.status === 'rejected' ? 'bg-danger-lt' : 'bg-warning-lt'}">${esc(x.status)}</span></td>
          <td class="text-nowrap">${x.status !== 'approved' ? `<button class="btn btn-sm btn-success mod" data-id="${x.id}" data-k="${x.k}" data-s="approved">Duyệt</button>` : ''}
            ${x.status !== 'rejected' ? `<button class="btn btn-sm btn-outline-danger mod" data-id="${x.id}" data-k="${x.k}" data-s="rejected">Từ chối</button>` : ''}</td></tr>`).join('')
          : '<tr><td colspan="5" class="text-center text-muted py-5">Chưa có sản phẩm</td></tr>'}
      </tbody></table></div></div>`;
    main.querySelectorAll('.mod').forEach((b) => b.addEventListener('click', async () => {
      await api('admin/listing/moderate', { method: 'POST', body: { id: b.dataset.id, kind: b.dataset.k, status: b.dataset.s } });
      toast('Đã cập nhật trạng thái'); renderPage();
    }));
    document.getElementById('addListing').addEventListener('click', () => Swal.fire({
      title: 'Thêm giao diện / mã nguồn', width: 650,
      html: `<div class="text-start">
        <label class="form-label small">Tên</label><input id="lTitle" class="form-control mb-2">
        <div class="row g-2 mb-2"><div class="col-6"><label class="form-label small">Loại</label>
          <select id="lKind" class="form-control"><option value="theme">Giao diện Theme</option><option value="source">Mã nguồn</option></select></div>
          <div class="col-6"><label class="form-label small">Giá (VNĐ)</label><input id="lPrice" type="number" class="form-control" value="0"></div></div>
        <label class="form-label small">Mô tả</label><textarea id="lDesc" class="form-control mb-2" rows="4"></textarea>
        <label class="form-label small">Link Demo</label><input id="lDemo" class="form-control mb-2" placeholder="https://...">
        <label class="form-label small">Link tải file</label><input id="lFile" class="form-control" placeholder="https://...">
      </div>`, showCancelButton: true, confirmButtonText: 'Đăng & Duyệt', confirmButtonColor: '#fd8438',
      preConfirm: async () => {
        try { return await api('admin/listing/create', { method: 'POST', body: {
          title: document.getElementById('lTitle').value, kind: document.getElementById('lKind').value,
          price: document.getElementById('lPrice').value, description: document.getElementById('lDesc').value,
          demoUrl: document.getElementById('lDemo').value, fileUrl: document.getElementById('lFile').value } }); }
        catch (e) { Swal.showValidationMessage(e.message); }
      }
    }).then((r) => { if (r.isConfirmed) { toast('Đã thêm sản phẩm'); renderPage(); } }));
  }

  async function viewUsers(main) {
    const d = await api('admin/users');
    main.innerHTML = `<h2 class="fw-bold mb-3">Thành viên & Cấp tích xanh</h2>
      <div class="card p-0 overflow-hidden"><div class="table-responsive"><table class="table table-hover mb-0"><thead class="table-light">
        <tr><th>Thành viên</th><th>Số dư</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
        ${d.users.length ? d.users.map((u) => `<tr><td><div class="d-flex align-items-center gap-2">${avatar(u, 36)}<div>
          <div class="fw-semibold">${esc(u.displayName)} ${badge(u)}</div><div class="small text-muted">@${esc(u.username)}</div></div></div></td>
          <td class="fw-bold">${money(u.balance)}</td>
          <td>${u.banned ? '<span class="badge bg-danger-lt">Bị khoá</span>' : '<span class="badge bg-success-lt">Hoạt động</span>'}</td>
          <td class="text-nowrap"><button class="btn btn-sm ${u.verified ? 'btn-outline-secondary' : 'btn-primary'} vbtn" data-id="${u.id}" data-v="${!u.verified}">
            <i class="ti ti-badge-check"></i> ${u.verified ? 'Gỡ tích xanh' : 'Cấp tích xanh'}</button>
            <button class="btn btn-sm btn-outline-warning balbtn" data-id="${u.id}" data-cur="${u.balance}">Sửa số dư</button>
            <button class="btn btn-sm btn-outline-danger banbtn" data-id="${u.id}" data-b="${!u.banned}">${u.banned ? 'Mở khoá' : 'Khoá'}</button></td></tr>`).join('')
          : '<tr><td colspan="4" class="text-center text-muted py-5">Chưa có thành viên</td></tr>'}
      </tbody></table></div></div>`;
    main.querySelectorAll('.vbtn,.banbtn').forEach((b) => b.addEventListener('click', async () => {
      const body = { id: b.dataset.id };
      if (b.classList.contains('vbtn')) body.verified = b.dataset.v === 'true';
      else body.banned = b.dataset.b === 'true';
      await api('admin/user/update', { method: 'POST', body });
      toast('Đã cập nhật thành viên'); renderPage();
    }));
    main.querySelectorAll('.balbtn').forEach((b) => b.addEventListener('click', () => Swal.fire({
      title: 'Điều chỉnh số dư', input: 'number', inputValue: b.dataset.cur,
      showCancelButton: true, confirmButtonColor: '#fd8438'
    }).then(async (r) => { if (r.isConfirmed) { await api('admin/user/update', { method: 'POST', body: { id: b.dataset.id, balance: Number(r.value) } }); toast('Đã cập nhật số dư'); renderPage(); } })));
  }

  async function viewWallet(main) {
    const d = await api('admin/users');
    main.innerHTML = `<h2 class="fw-bold mb-3">Lệnh nạp tiền VietQR & Đơn hàng</h2>
      <div class="card p-0 overflow-hidden mb-4"><div class="card-header fw-bold">Lệnh nạp</div><div class="table-responsive"><table class="table table-sm table-hover mb-0">
        <thead class="table-light"><tr><th>Mã</th><th>Thành viên</th><th>Số tiền</th><th>Nội dung</th><th>Trạng thái</th><th></th></tr></thead><tbody>
        ${d.deposits.length ? d.deposits.slice().reverse().map((x) => `<tr><td class="small">${esc(x.id.slice(0, 10))}</td>
          <td class="small">${esc((d.users.find((u) => u.id === x.userId) || {}).username || x.userId.slice(0, 8))}</td>
          <td class="fw-bold">${money(x.amount)}</td><td class="small text-muted">${esc(x.note || '')}</td>
          <td><span class="badge ${x.status === 'approved' ? 'bg-success-lt' : x.status === 'rejected' ? 'bg-danger-lt' : 'bg-warning-lt'}">${esc(x.status)}</span></td>
          <td>${x.status !== 'approved' ? `<button class="btn btn-sm btn-success dapp" data-id="${x.id}">Duyệt + tiền</button>
            <button class="btn btn-sm btn-outline-danger drej" data-id="${x.id}">Từ chối</button>` : ''}</td></tr>`).join('')
          : '<tr><td colspan="6" class="text-center text-muted py-4">Chưa có lệnh nạp</td></tr>'}
      </tbody></table></div></div>
      <div class="card p-0 overflow-hidden"><div class="card-header fw-bold">Đơn mua</div><div class="table-responsive"><table class="table table-sm mb-0">
        <thead class="table-light"><tr><th>Sản phẩm</th><th>Thành viên</th><th>Số tiền</th><th>Thời gian</th></tr></thead><tbody>
        ${d.orders.length ? d.orders.slice().reverse().map((o) => `<tr><td>${esc(o.title)}</td><td class="small">${esc(o.userId.slice(0, 8))}</td>
          <td class="fw-bold">${money(o.amount)}</td><td class="small text-muted">${esc(timeAgo(o.created))}</td></tr>`).join('')
          : '<tr><td colspan="4" class="text-center text-muted py-4">Chưa có đơn hàng</td></tr>'}
      </tbody></table></div></div>`;
    main.querySelectorAll('.dapp,.drej').forEach((b) => b.addEventListener('click', async () => {
      await api('admin/deposit/moderate', { method: 'POST', body: { id: b.dataset.id, status: b.classList.contains('dapp') ? 'approved' : 'rejected' } });
      toast('Đã xử lý lệnh nạp'); renderPage();
    }));
  }

  async function viewComments(main) {
    const d = await api('admin/posts');
    main.innerHTML = `<h2 class="fw-bold mb-3">Bình luận cộng đồng (${d.comments.length})</h2>
      <div class="card p-0 overflow-hidden"><div class="table-responsive"><table class="table table-sm table-hover mb-0">
        <thead class="table-light"><tr><th>Nội dung</th><th>Đối tượng</th><th>Thời gian</th><th></th></tr></thead><tbody>
        ${d.comments.length ? d.comments.slice().reverse().map((x) => `<tr><td>${esc(x.text)}</td><td class="small text-muted">${esc(x.target.slice(0, 12))}</td>
          <td class="small text-muted">${esc(timeAgo(x.created))}</td><td><button class="btn btn-sm btn-outline-danger cdel" data-id="${x.id}"><i class="ti ti-trash"></i></button></td></tr>`).join('')
          : '<tr><td colspan="4" class="text-center text-muted py-5">Chưa có bình luận</td></tr>'}
      </tbody></table></div></div>`;
    main.querySelectorAll('.cdel').forEach((b) => b.addEventListener('click', async () => {
      await api('comment/delete', { method: 'POST', body: { id: b.dataset.id } }); toast('Đã xoá'); renderPage();
    }));
  }

  async function viewMessages(main) {
    const d = await api('admin/messages');
    main.innerHTML = `<h2 class="fw-bold mb-3">Tin nhắn cộng đồng (${d.messages.length})</h2>
      <div class="card p-0 overflow-hidden"><div class="table-responsive"><table class="table table-sm table-hover mb-0">
        <thead class="table-light"><tr><th>Từ → Đến</th><th>Nội dung</th><th>Thời gian</th><th></th></tr></thead><tbody>
        ${d.messages.length ? d.messages.map((x) => `<tr><td class="small">${esc(x.from.slice(0, 8))} → ${esc(x.to.slice(0, 8))}</td>
          <td>${esc(x.text)}</td><td class="small text-muted">${esc(timeAgo(x.created))}</td>
          <td><button class="btn btn-sm btn-outline-danger mdel" data-id="${x.id}"><i class="ti ti-trash"></i></button></td></tr>`).join('')
          : '<tr><td colspan="4" class="text-center text-muted py-5">Chưa có tin nhắn</td></tr>'}
      </tbody></table></div></div>`;
    main.querySelectorAll('.mdel').forEach((b) => b.addEventListener('click', () => Swal.fire({
      title: 'Xoá tin nhắn này?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#d63939'
    }).then(async (r) => { if (r.isConfirmed) { await api('admin/message/delete', { method: 'POST', body: { id: b.dataset.id } }); toast('Đã xoá'); renderPage(); } })));
  }

  async function viewSettings(main) {
    const s = cfg.settings || {};
    main.innerHTML = `<h2 class="fw-bold mb-3">Cấu hình website & SEO</h2><div class="card p-4"><form id="setForm" class="row g-3">
      ${[['siteName','Tên website'],['heroTitle','Tiêu đề Hero'],['heroText','Mô tả Hero'],['bannerText','Banner khuyến mãi'],
         ['seoTitle','SEO Title'],['seoDescription','SEO Description'],['vietqrBank','Ngân hàng VietQR (VD: MB)'],
         ['vietqrAccount','Số tài khoản VietQR'],['vietqrName','Tên chủ tài khoản']].map(([k, l]) =>
        `<div class="col-md-6"><label class="form-label small fw-semibold">${l}</label>
          <input class="form-control" name="${k}" value="${esc(s[k] || '')}"></div>`).join('')}
      <div class="col-12"><button class="btn cm-btn-orange" type="submit"><i class="ti ti-device-floppy"></i> Lưu cấu hình</button></div>
    </form></div>`;
    document.getElementById('setForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries([...e.target.elements].filter((x) => x.name).map((x) => [x.name, x.value]));
      await api('section', { method: 'POST', body: { data } });
      cfg.settings = { ...cfg.settings, ...data }; toast('Đã lưu cấu hình & SEO');
    });
  }

  async function viewSecurity(main) {
    const d = await api('security');
    main.innerHTML = `<h2 class="fw-bold mb-3">Bảo mật & Xác thực 2 bước</h2><div class="row g-3">
      <div class="col-md-6"><div class="card p-4 h-100"><h5 class="fw-bold"><i class="ti ti-key me-2"></i>Đổi mật khẩu Admin</h5>
        <form id="pwdForm"><input class="form-control mb-2" name="currentPassword" type="password" placeholder="Mật khẩu hiện tại" required>
        <input class="form-control mb-3" name="newPassword" type="password" placeholder="Mật khẩu mới (≥ 8 ký tự)" minlength="8" required>
        <button class="btn btn-dark" type="submit">Cập nhật</button></form></div></div>
      <div class="col-md-6"><div class="card p-4 h-100"><h5 class="fw-bold"><i class="ti ti-shield-check me-2"></i>Google Authenticator (TOTP)</h5>
        ${d.security.totpEnabled ? `<div class="alert alert-success py-2 small">2FA đang <b>BẬT</b></div>
          <button class="btn btn-outline-danger" id="off2fa">Tắt 2FA</button>` : `<div class="small text-muted mb-3">Chưa bật 2FA.</div>
          <button class="btn cm-btn-orange" id="on2fa">Bật 2FA bằng QR</button>`}
        <div id="qrBox" class="mt-3"></div></div></div>
      <div class="col-12"><div class="card p-4"><h5 class="fw-bold mb-3">Phiên đăng nhập Admin</h5>
        <div id="sessBox">${skeleton(2, 42)}</div></div></div>
    </div>`;
    loadSessions();
    document.getElementById('pwdForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      await api('password', { method: 'POST', body: { currentPassword: f.currentPassword.value, newPassword: f.newPassword.value } });
      f.reset(); toast('Đã đổi mật khẩu');
    });
    document.getElementById('on2fa')?.addEventListener('click', async () => {
      const setup = await api('2fa/setup', { method: 'POST' }); twoFa = setup;
      document.getElementById('qrBox').innerHTML = `<div class="alert alert-info small p-3">
        <div class="fw-bold mb-2">Quét QR bằng Google Authenticator / Authy</div>
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(setup.otpauth)}" class="mb-2 rounded border bg-white p-1" alt="QR 2FA">
        <div class="mb-2">Hoặc nhập tay: <code class="user-select-all">${esc(setup.secret)}</code></div>
        <div class="input-group input-group-sm"><input id="enCode" class="form-control" maxlength="6" placeholder="Mã 6 số">
        <button class="btn cm-btn-orange" id="enBtn">Kích hoạt</button></div></div>`;
      document.getElementById('enBtn').addEventListener('click', async () => {
        try { await api('2fa/enable', { method: 'POST', body: { secret: setup.secret, code: document.getElementById('enCode').value } }); toast('Đã bật 2FA'); renderPage(); }
        catch (e) { Swal.fire('Lỗi', e.message, 'error'); }
      });
    });
    document.getElementById('off2fa')?.addEventListener('click', () => Swal.fire({
      title: 'Nhập mã 2FA để tắt', input: 'text', showCancelButton: true, confirmButtonColor: '#fd8438'
    }).then(async (r) => { if (r.isConfirmed) { try { await api('2fa/disable', { method: 'POST', body: { code: r.value } }); toast('Đã tắt 2FA'); renderPage(); } catch (e) { Swal.fire('Lỗi', e.message, 'error'); } } }));
  }

  async function loadSessions() {
    const box = document.getElementById('sessBox'); if (!box) return;
    const d = await api('sessions');
    box.innerHTML = `<div class="table-responsive"><table class="table table-sm mb-0"><thead class="table-light"><tr><th>IP</th><th>Tạo</th><th>Hết hạn</th><th></th></tr></thead><tbody>
      ${d.sessions.map((x) => `<tr><td>${esc(x.ip)} ${x.current ? '<span class="badge bg-success-lt">Hiện tại</span>' : ''}</td>
        <td class="small">${esc(new Date(x.created).toLocaleString('vi-VN'))}</td>
        <td class="small">${esc(new Date(x.expires).toLocaleString('vi-VN'))}</td>
        <td>${x.current ? '' : `<button class="btn btn-sm btn-outline-danger srev" data-id="${x.id}">Thu hồi</button>`}</td></tr>`).join('')}
    </tbody></table></div>`;
    box.querySelectorAll('.srev').forEach((b) => b.addEventListener('click', async () => {
      await api('sessions/revoke', { method: 'POST', body: { id: b.dataset.id } }); toast('Đã thu hồi'); loadSessions();
    }));
  }
  boot();
})();
