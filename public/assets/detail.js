/* CODEMMO.VN — Detail page with live demo preview, pricing & comments */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('/danh-muc');
  const box = document.getElementById('detail');
  const id = new URLSearchParams(location.search).get('id') || location.pathname.split('/').pop();
  let user = null;

  async function load() {
    const boot = await S.mountAuth(document.getElementById('navAuth')); user = boot.user;
    const d = await C.api('detail?id=' + encodeURIComponent(id));
    const item = d.item || d.post;
    if (!item) return box.innerHTML = '<div class="alert alert-warning">Không tìm thấy nội dung</div>';
    document.title = (item.title || 'Chi tiết') + ' | CODEMMO.VN';
    const isProduct = !!d.item;
    box.innerHTML = `<div class="row g-4">
      <div class="col-lg-8"><div class="cm-post-card p-4">
        ${item.cover || item.image ? `<img src="${C.esc(item.cover || item.image)}" class="img-fluid rounded mb-3" alt="">` : `<div class="cm-cover mb-3">${C.icon3d(isProduct ? 'theme' : 'blog', 62)}</div>`}
        <h1 class="fw-bold mb-2">${C.esc(item.title || 'Bài đăng')}</h1>
        <div class="small text-muted mb-3">${C.esc(d.author?.displayName || 'CODEMMO')} ${C.badge(d.author)} · ${C.timeAgo(item.created)}</div>
        <div style="white-space:pre-wrap;line-height:1.8">${C.esc(item.description || item.content || '')}</div>
        ${isProduct && item.demoUrl ? `<div class="mt-4"><div class="fw-bold mb-2"><i class="ti ti-device-desktop"></i> Xem giao diện demo trực tiếp</div>
          <div class="ratio ratio-16x9 rounded overflow-hidden border"><iframe src="${C.esc(item.demoUrl)}" title="Live demo" loading="lazy"></iframe></div>
          <a href="${C.esc(item.demoUrl)}" target="_blank" class="btn btn-sm btn-outline-primary mt-2">Mở trong tab mới <i class="ti ti-external-link"></i></a></div>` : ''}
        <hr><div class="fw-bold mb-3">Bình luận (${d.comments.length})</div>
        <div id="cList">${d.comments.map((x) => `<div class="cm-comment d-flex gap-2 mb-3">
          ${C.avatar({ displayName: x.author?.displayName || 'U' }, 32)}<div><div class="small fw-bold">${C.esc(x.author?.displayName || 'Thành viên')} ${C.badge(x.author)}</div>
          <div class="small">${C.esc(x.text)}</div></div></div>`).join('') || '<div class="small text-muted">Chưa có bình luận</div>'}</div>
        ${user ? `<div class="input-group input-group-sm"><input class="form-control" id="cIn" placeholder="Viết bình luận...">
          <button class="btn cm-btn-orange" id="cBtn">Gửi</button></div>` : '<a href="/dang-nhap" class="btn btn-sm btn-outline-secondary">Đăng nhập để bình luận</a>'}
      </div></div>
      ${isProduct ? `<div class="col-lg-4"><div class="cm-post-card p-4 sticky-top" style="top:84px">
        <div class="small text-muted">Giá bán</div><div class="cm-price mb-3">${C.money(item.price)}</div>
        <button class="btn cm-btn-orange w-100 mb-2" id="buyBtn"><i class="ti ti-shopping-cart"></i> Mua ngay</button>
        ${item.fileUrl ? `<a href="${C.esc(item.fileUrl)}" class="btn btn-outline-secondary w-100 mb-2" target="_blank">Tải mã nguồn</a>` : ''}
        ${item.demoUrl ? `<a href="${C.esc(item.demoUrl)}" class="btn btn-outline-primary w-100" target="_blank">Xem Demo</a>` : ''}
        <hr><div class="small text-muted">${item.sales || 0} lượt mua · ${C.esc(item.kind || 'theme')}</div>
      </div></div>` : ''}
    </div>`;
    document.getElementById('cBtn')?.addEventListener('click', async () => {
      const inp = document.getElementById('cIn'); if (!inp.value.trim()) return;
      await C.api('comment/add', { method: 'POST', body: { target: item.id, text: inp.value } }); load();
    });
    document.getElementById('buyBtn')?.addEventListener('click', async () => {
      try { await C.api('order/buy', { method: 'POST', body: { id: item.id } }); C.toast('Mua thành công!'); load(); }
      catch (e) { Swal.fire('Thông báo', e.message + ' · Nạp tiền qua VietQR?', 'warning').then(() => location.href = '/nap-tien'); }
    });
  }
  load();
})();
