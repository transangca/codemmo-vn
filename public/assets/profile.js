/* CODEMMO.VN — Personal profile, avatar picker, verified badge */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('/ho-so');
  const AVATARS = [
    'https://api.dicebear.com/9.x/adventurer/svg?seed=Felix',
    'https://api.dicebear.com/9.x/bottts/svg?seed=CodeMMO',
    'https://api.dicebear.com/9.x/avataaars/svg?seed=Pixel',
    'https://api.dicebear.com/9.x/lorelei/svg?seed=Designer',
    'https://api.dicebear.com/9.x/notionists/svg?seed=MMO',
    'https://api.dicebear.com/9.x/fun-emoji/svg?seed=Pro',
  ];
  const box = document.getElementById('profile');

  async function load() {
    const boot = await S.mountAuth(document.getElementById('navAuth'));
    const me = boot.user;
    const key = location.pathname.startsWith('/u/') ? location.pathname.split('/').pop() : (me ? me.id : '');
    if (!key) return location.href = '/dang-nhap?next=/ho-so';
    const d = await C.api('profile?id=' + encodeURIComponent(key));
    const u = d.user;
    const own = me && me.id === u.id;
    box.innerHTML = `<div class="cm-hero-band mb-4"><div class="d-flex flex-wrap align-items-center gap-4 position-relative">
        ${C.avatar(u, 92)}
        <div class="flex-grow-1"><h2 class="fw-bold mb-1">${C.esc(u.displayName)} ${C.badge(u)}
          ${u.verified ? '<span class="cm-stat-pill ms-2">Tích xanh chính thức</span>' : ''}</h2>
          <div class="opacity-75">@${C.esc(u.username)} · Tham gia ${C.esc(u.created?.slice(0, 10) || '')}</div>
          ${u.bio ? `<p class="mt-2 mb-0 opacity-75">${C.esc(u.bio)}</p>` : ''}</div>
        ${own ? `<button class="btn cm-btn-orange" id="editBtn"><i class="ti ti-edit"></i> Sửa hồ sơ & Avatar</button>` : ''}
      </div></div>
      <div class="row g-3">
        <div class="col-lg-4"><div class="cm-post-card p-3"><div class="fw-bold mb-2">Thống kê</div>
          <div class="d-flex justify-content-between small border-bottom py-2"><span>Số dư ví</span><b>${C.money(u.balance)}</b></div>
          <div class="d-flex justify-content-between small border-bottom py-2"><span>Bài đăng</span><b>${d.posts.length}</b></div>
          <div class="d-flex justify-content-between small border-bottom py-2"><span>Giao diện</span><b>${d.themes.length}</b></div>
          <div class="d-flex justify-content-between small py-2"><span>Mã nguồn</span><b>${d.sources.length}</b></div>
          ${own ? `<a href="/nap-tien" class="btn btn-sm cm-btn-orange w-100 mt-2">Nạp tiền VietQR</a>` : ''}</div></div>
        <div class="col-lg-8"><div class="fw-bold mb-2">Bài đăng của ${C.esc(u.displayName)}</div>
          ${d.posts.length ? d.posts.map((p) => `<div class="cm-post-card p-3 mb-3">
            <div class="small text-muted mb-1">${C.timeAgo(p.created)} · ${C.esc(p.type)}</div>
            <div style="white-space:pre-wrap">${C.esc(p.content)}</div></div>`).join('')
            : '<div class="cm-post-card p-4 text-center text-muted">Chưa có bài đăng</div>'}</div>
      </div>`;
    document.getElementById('editBtn')?.addEventListener('click', () => Swal.fire({
      title: 'Cập nhật hồ sơ & Avatar', width: 600,
      html: `<div class="text-start">
        <div class="fw-bold small mb-2">Chọn Avatar 3D</div>
        <div class="d-flex flex-wrap gap-2 mb-3">${AVATARS.map((a) => `<img src="${a}" class="av-pick rounded-circle border" style="width:54px;height:54px;cursor:pointer" data-src="${a}">`).join('')}</div>
        <label class="form-label small">Hoặc URL ảnh</label><input id="pfAvatar" class="form-control mb-2" value="${C.esc(u.avatar || '')}" placeholder="https://...">
        <label class="form-label small">Tên hiển thị</label><input id="pfName" class="form-control mb-2" value="${C.esc(u.displayName)}">
        <label class="form-label small">Giới thiệu</label><textarea id="pfBio" class="form-control" rows="3">${C.esc(u.bio || '')}</textarea>
      </div>`, showCancelButton: true, confirmButtonText: 'Lưu', confirmButtonColor: '#fd8438',
      didOpen: () => document.querySelectorAll('.av-pick').forEach((im) => im.addEventListener('click', () => {
        document.getElementById('pfAvatar').value = im.dataset.src;
        document.querySelectorAll('.av-pick').forEach((x) => x.classList.toggle('border-3', x === im));
      })),
      preConfirm: async () => {
        try { return await C.api('auth/profile', { method: 'POST', body: {
          avatar: document.getElementById('pfAvatar').value, displayName: document.getElementById('pfName').value,
          bio: document.getElementById('pfBio').value } }); }
        catch (e) { Swal.showValidationMessage(e.message); }
      }
    }).then((r) => { if (r.isConfirmed) { C.toast('Đã cập nhật hồ sơ'); load(); } }));
  }
  load();
})();
