/* CODEMMO.VN — Marketplace grid with live demo, pricing & checkout */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('/danh-muc');
  const p = location.pathname;
  const fixedKind = p === '/giao-dien' ? 'theme' : p === '/ma-nguon' ? 'source' : '';
  let user = null;

  const card = (x) => `<div class="col-sm-6 col-lg-4 animate__animated animate__fadeIn" data-aos>
    <div class="cm-item-card overflow-hidden h-100 d-flex flex-column">
      <div class="cm-cover" style="${x.cover ? `background-image:url('${C.esc(x.cover)}');background-size:cover;background-position:center` : ''}">
        ${x.cover ? `<img src="${C.esc(x.cover)}" alt="">` : `<div class="text-center">${C.icon3d(x.kind === 'theme' ? 'theme' : 'code', 58)}</div>`}
        <span class="badge bg-dark bg-opacity-75 position-absolute top-0 end-0 m-2">${x.kind === 'theme' ? 'THEME' : 'SOURCE'}</span>
      </div>
      <div class="p-3 d-flex flex-column flex-grow-1">
        <div class="fw-bold fs-5 mb-1">${C.esc(x.title)}</div>
        <div class="small text-muted mb-2" style="min-height:42px">${C.esc((x.description || '').slice(0, 110))}</div>
        <div class="mb-2">${(x.tags || '').split(',').filter(Boolean).slice(0, 4).map((t) => `<span class="cm-tag me-1">${C.esc(t.trim())}</span>`).join('')}</div>
        <div class="d-flex align-items-center justify-content-between mt-auto pt-2 border-top">
          <div><div class="cm-price">${C.money(x.price)}</div><div class="small text-muted">${x.sales || 0} lượt mua</div></div>
          <div class="d-flex gap-1">
            ${x.demoUrl ? `<a href="${C.esc(x.demoUrl)}" target="_blank" class="btn btn-sm btn-outline-primary" title="Xem demo"><i class="ti ti-external-link"></i> ${C.t('demo')}</a>` : ''}
            <button class="btn btn-sm cm-btn-orange buy" data-id="${C.esc(x.id)}"><i class="ti ti-shopping-cart"></i> ${C.t('buy')}</button>
          </div>
        </div>
      </div></div></div>`;

  async function load() {
    const grid = document.getElementById('grid');
    grid.innerHTML = C.skeleton(6, 260);
    const d = await C.api('catalog');
    const q = document.getElementById('q').value.toLowerCase();
    const kind = document.getElementById('kindFilter').value || fixedKind;
    const items = (d.items || []).filter((x) => x.status === 'approved')
      .filter((x) => !kind || x.kind === kind)
      .filter((x) => !q || (x.title + ' ' + (x.tags || '') + ' ' + (x.description || '')).toLowerCase().includes(q));
    document.getElementById('mTitle').innerHTML = (fixedKind === 'theme' ? 'Kho Giao diện' : fixedKind === 'source' ? 'Kho Mã nguồn' : 'Giao diện & Mã nguồn')
      + ' <span class="cm-gradient-text">chuyên nghiệp</span>';
    grid.innerHTML = items.length ? items.map(card).join('') : `<div class="col-12 text-center py-5 text-muted">Chưa có sản phẩm được duyệt.</div>`;
    grid.querySelectorAll('.buy').forEach((b) => b.addEventListener('click', async () => {
      if (!user) return Swal.fire('Cần đăng nhập', 'Đăng nhập để mua sản phẩm', 'info').then(() => location.href = '/dang-nhap');
      const item = items.find((x) => x.id === b.dataset.id);
      const r = await Swal.fire({ title: 'Xác nhận mua', html: `<b>${C.esc(item.title)}</b><div class="my-2 cm-price">${C.money(item.price)}</div>
        <div class="small text-muted">Trừ vào ví CODEMMO của bạn</div>`, showCancelButton: true, confirmButtonText: 'Thanh toán', confirmButtonColor: '#fd8438' });
      if (!r.isConfirmed) return;
      try {
        const res = await C.api('order/buy', { method: 'POST', body: { id: item.id } });
        Swal.fire('Mua thành công!', res.fileUrl ? `Link tải: <a href="${C.esc(res.fileUrl)}" target="_blank">Tải về</a>` : 'Sản phẩm đã thêm vào đơn hàng của bạn.', 'success');
      } catch (e) {
        Swal.fire('Chưa đủ số dư', 'Nạp tiền nhanh qua VietQR để hoàn tất đơn hàng.', 'warning')
          .then((x) => { if (x.isConfirmed || x.isDismissed) location.href = '/nap-tien'; });
      }
    }));
  }

  async function init() {
    const boot = await S.mountAuth(document.getElementById('navAuth')); user = boot.user;
    document.getElementById('q').addEventListener('input', load);
    document.getElementById('kindFilter').addEventListener('change', load);
    document.getElementById('publishBtn').addEventListener('click', () => {
      if (!user) return location.href = '/dang-nhap?next=/danh-muc';
      Swal.fire({
        title: 'Đăng giao diện / bán mã nguồn', width: 620,
        html: `<div class="text-start">
          <label class="form-label small">Tên sản phẩm</label><input id="mpTitle" class="form-control mb-2">
          <div class="row g-2 mb-2"><div class="col-6"><label class="form-label small">Loại</label>
            <select id="mpKind" class="form-control"><option value="theme">Giao diện Website</option><option value="source">Mã nguồn</option></select></div>
            <div class="col-6"><label class="form-label small">Giá (VNĐ)</label><input id="mpPrice" type="number" class="form-control" value="0"></div></div>
          <label class="form-label small">Mô tả</label><textarea id="mpDesc" class="form-control mb-2" rows="4"></textarea>
          <label class="form-label small">Demo URL</label><input id="mpDemo" class="form-control mb-2" placeholder="https://...">
          <label class="form-label small">Ảnh bìa</label><input id="mpCover" class="form-control mb-2" placeholder="https://...">
          <label class="form-label small">Tags</label><input id="mpTags" class="form-control" placeholder="seo, mmo, shop game">
        </div>`, showCancelButton: true, confirmButtonText: 'Gửi duyệt', confirmButtonColor: '#fd8438',
        preConfirm: async () => {
          try { return await C.api('listing/create', { method: 'POST', body: {
            kind: document.getElementById('mpKind').value, title: document.getElementById('mpTitle').value,
            price: document.getElementById('mpPrice').value, description: document.getElementById('mpDesc').value,
            demoUrl: document.getElementById('mpDemo').value, cover: document.getElementById('mpCover').value,
            tags: document.getElementById('mpTags').value } }); }
          catch (e) { Swal.showValidationMessage(e.message); }
        }
      }).then((r) => { if (r.isConfirmed) Swal.fire('Thành công', 'Sản phẩm đã gửi Admin duyệt.', 'success'); });
    });
    await load();
  }
  init();
})();
