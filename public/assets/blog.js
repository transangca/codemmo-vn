/* CODEMMO.VN — SEO Blog listing & article detail */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('/bai-viet');
  S.mountAuth(document.getElementById('navAuth'));
  const id = new URLSearchParams(location.search).get('id');
  const box = document.getElementById('list');
  if (id) {
    C.api('detail?id=' + encodeURIComponent(id)).then((d) => {
      if (!d.post) return box.innerHTML = '<div class="col-12 alert alert-warning">Không tìm thấy bài viết</div>';
      const p = d.post;
      document.title = (p.title || 'Bài viết') + ' | CODEMMO.VN';
      box.innerHTML = `<div class="col-lg-8 mx-auto"><article class="cm-post-card p-4">
        ${p.image ? `<img src="${C.esc(p.image)}" class="img-fluid rounded mb-4" alt="">` : ''}
        <h1 class="fw-bold mb-3">${C.esc(p.title || 'Bài viết')}</h1>
        <div class="small text-muted mb-4">${C.esc(d.author?.displayName || 'CODEMMO')} ${C.badge(d.author)} · ${C.timeAgo(p.created)}</div>
        <div style="white-space:pre-wrap;line-height:1.85">${C.esc(p.content)}</div>
        <hr><a href="/bai-viet" class="btn btn-outline-secondary btn-sm">← Tất cả bài viết</a>
      </article></div>`;
    });
  } else {
    C.api('catalog').then((d) => {
      const arts = (d.posts || []).filter((p) => p.type === 'article' || p.type === 'theme' || p.type === 'source');
      box.innerHTML = arts.length ? arts.map((p) => `<div class="col-md-6 col-lg-4">
        <div class="cm-item-card h-100 overflow-hidden">
          ${p.image ? `<img src="${C.esc(p.image)}" class="w-100" style="height:170px;object-fit:cover" alt="">` : `<div class="cm-cover">${C.icon3d('blog', 54)}</div>`}
          <div class="p-3"><span class="cm-tag mb-2">${C.esc(p.type)}</span>
            <h5 class="fw-bold">${C.esc(p.title || (p.content || '').slice(0, 60))}</h5>
            <div class="small text-muted mb-3">${C.esc((p.content || '').slice(0, 130))}...</div>
            <a href="/bai-viet?id=${C.esc(p.id)}" class="btn btn-sm cm-btn-orange">Đọc tiếp <i class="ti ti-arrow-right"></i></a>
          </div></div></div>`).join('')
        : '<div class="col-12 text-center py-5 text-muted">Chưa có bài viết nào.</div>';
    });
  }
})();
