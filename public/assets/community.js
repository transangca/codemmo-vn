/* CODEMMO.VN — Facebook-style community feed */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav(location.pathname === '/community' ? '/community' : '/cong-dong');
  let user = null, type = '', posts = [];

  const postHtml = (p) => {
    const u = p.author || { displayName: 'CODEMMO', username: 'codemmo' };
    return `<div class="cm-post-card p-3 mb-3 animate__animated animate__fadeIn" data-aos>
      <div class="d-flex align-items-center gap-2 mb-3">
        <div class="cm-avatar-online">${C.avatar(u, 42)}</div>
        <div class="flex-grow-1"><div class="fw-bold">${C.esc(u.displayName)} ${C.badge(u)}</div>
          <div class="small text-muted">@${C.esc(u.username)} · ${C.timeAgo(p.created)} · <i class="ti ti-world"></i> Công khai</div></div>
        <span class="cm-tag">${C.esc(p.type || 'post')}</span>
      </div>
      ${p.title ? `<h6 class="fw-bold">${C.esc(p.title)}</h6>` : ''}
      <div class="mb-3" style="white-space:pre-wrap;line-height:1.6">${C.esc(p.content)}</div>
      ${p.image ? `<img src="${C.esc(p.image)}" class="img-fluid rounded mb-3" alt="">` : ''}
      <div class="d-flex gap-3 border-top border-bottom py-2 small text-muted">
        <span><i class="ti ti-thumb-up text-primary"></i> ${p.likeCount}</span>
        <span><i class="ti ti-message-circle text-success"></i> ${p.commentCount}</span>
        <span><i class="ti ti-share text-warning"></i> ${p.shareCount}</span>
      </div>
      <div class="d-flex gap-2 mt-2">
        <button class="btn btn-sm btn-light flex-grow-1 react" data-t="post:${p.id}" data-k="${p.liked ? 'unlike' : 'like'}">
          <i class="ti ti-thumb-up ${p.liked ? 'text-primary' : ''}"></i> ${C.t('like')}</button>
        <button class="btn btn-sm btn-light flex-grow-1 cmtToggle" data-id="${p.id}"><i class="ti ti-message-circle"></i> ${C.t('comment')}</button>
        <button class="btn btn-sm btn-light flex-grow-1 react" data-t="post:${p.id}" data-k="share"><i class="ti ti-share"></i> ${C.t('share')}</button>
      </div>
      <div class="d-none mt-3" id="cmts-${p.id}">
        <div class="mb-2" id="cmtList-${p.id}"></div>
        <div class="input-group input-group-sm"><input class="form-control" placeholder="Viết bình luận..." id="cmtIn-${p.id}">
          <button class="btn cm-btn-orange cmtSend" data-t="post:${p.id}" data-id="${p.id}">${C.t('send')}</button></div>
      </div>
    </div>`;
  };

  async function load() {
    document.getElementById('feed').innerHTML = C.skeleton(3, 220);
    const d = await C.api('feed?type=' + encodeURIComponent(type));
    posts = d.posts || [];
    document.getElementById('feed').innerHTML = posts.length
      ? posts.map(postHtml).join('') : `<div class="cm-post-card p-5 text-center text-muted">Chưa có bài đăng. Hãy là người đầu tiên!</div>`;
    bindFeed(d.comments || []);
    if (window.AOS) AOS.refreshHard();
  }

  function bindFeed(comments) {
    document.querySelectorAll('.cmtToggle').forEach((b) => b.addEventListener('click', () => {
      const box = document.getElementById('cmts-' + b.dataset.id);
      box.classList.toggle('d-none');
      if (!box.classList.contains('d-none')) renderComments(b.dataset.id, comments);
    }));
    document.querySelectorAll('.react').forEach((b) => b.addEventListener('click', async () => {
      if (!user) return Swal.fire('Cần đăng nhập', 'Đăng nhập để tương tác', 'info').then(() => location.href = '/dang-nhap');
      try { await C.api('react', { method: 'POST', body: { target: b.dataset.t, kind: b.dataset.k } }); load(); }
      catch (e) { C.toast(e.message, 'error'); }
    }));
    document.querySelectorAll('.cmtSend').forEach((b) => b.addEventListener('click', async () => {
      if (!user) return location.href = '/dang-nhap';
      const inp = document.getElementById('cmtIn-' + b.dataset.id);
      if (!inp.value.trim()) return;
      try { await C.api('comment/add', { method: 'POST', body: { target: b.dataset.t, text: inp.value } }); inp.value = ''; load(); }
      catch (e) { C.toast(e.message, 'error'); }
    }));
  }

  function renderComments(id, comments) {
    const list = document.getElementById('cmtList-' + id);
    const mine = comments.filter((x) => x.target === 'post:' + id);
    list.innerHTML = mine.map((x) => `<div class="cm-comment d-flex gap-2 mb-2">
      ${C.avatar({ displayName: x.author?.displayName || 'U' }, 28)}
      <div><div class="small fw-bold">${C.esc(x.author?.displayName || 'Thành viên')} ${C.badge(x.author)}
        <span class="text-muted fw-normal">· ${C.timeAgo(x.created)}</span></div>
        <div class="small">${C.esc(x.text)}</div></div></div>`).join('') || '<div class="small text-muted mb-2">Chưa có bình luận</div>';
  }

  async function init() {
    const boot = await S.mountAuth(document.getElementById('navAuth'));
    user = boot.user;
    document.getElementById('heroStats').innerHTML = `<div class="d-flex gap-2 justify-content-lg-end flex-wrap">
      <span class="cm-stat-pill"><b>${boot.counts?.users || 0}</b> thành viên</span>
      <span class="cm-stat-pill"><b>${boot.counts?.posts || 0}</b> bài đăng</span>
      <span class="cm-stat-pill"><b>${boot.counts?.themes || 0}</b> giao diện</span></div>`;
    document.getElementById('meBox').innerHTML = user
      ? `<div class="d-flex align-items-center gap-2 mb-2">${C.avatar(user, 46)}<div><div class="fw-bold">${C.esc(user.displayName)} ${C.badge(user)}</div>
          <div class="small text-muted">${C.money(user.balance)}</div></div></div>
         <a href="/ho-so" class="btn btn-sm btn-outline-secondary w-100">Xem trang cá nhân</a>`
      : `<div class="fw-bold mb-1">Tham gia CODEMMO</div><div class="small text-muted mb-3">Đăng bài, like, bình luận & bán source của bạn.</div>
         <a href="/dang-ky" class="btn cm-btn-orange btn-sm w-100">Đăng ký miễn phí</a>`;
    const d = await C.api('feed');
    document.getElementById('memberBox').innerHTML = `<div class="fw-bold mb-3">Thành viên mới</div>` +
      (d.users || []).slice(0, 5).map((u) => `<a href="/u/${C.esc(u.username)}" class="d-flex align-items-center gap-2 mb-2 text-decoration-none text-dark">
        ${C.avatar(u, 30)}<div class="small fw-semibold">${C.esc(u.displayName)} ${C.badge(u)}</div></a>`).join('');
    document.getElementById('suggestBox').innerHTML = (d.users || []).slice(0, 4).map((u) =>
      `<a href="/u/${C.esc(u.username)}" class="d-flex align-items-center gap-2 mb-2 text-decoration-none text-dark">${C.avatar(u, 32)}
        <div class="small"><div class="fw-semibold">${C.esc(u.displayName)} ${C.badge(u)}</div><div class="text-muted">@${C.esc(u.username)}</div></div></a>`).join('');

    document.getElementById('composer').innerHTML = user
      ? `<div class="d-flex gap-2 mb-3">${C.avatar(user, 40)}<input class="form-control rounded-pill" id="postIn" placeholder="${C.t('writeSomething')}"></div>
         <div class="d-flex gap-2"><button class="btn btn-sm cm-btn-orange" id="doPost"><i class="ti ti-send"></i> ${C.t('post')}</button>
         <button class="btn btn-sm btn-light" id="postWithImg"><i class="ti ti-photo"></i> Ảnh</button>
         <button class="btn btn-sm btn-light" id="postAsTheme"><i class="ti ti-palette"></i> Giao diện</button>
         <button class="btn btn-sm btn-light" id="postAsSource"><i class="ti ti-code"></i> Bán Source</button></div>`
      : `<div class="text-center py-2"><div class="fw-semibold mb-1">Chia sẻ điều gì đó với cộng đồng</div>
         <a href="/dang-nhap" class="btn btn-sm cm-btn-orange">Đăng nhập để đăng bài</a></div>`;
    document.getElementById('doPost')?.addEventListener('click', async () => {
      const inp = document.getElementById('postIn');
      if (!inp.value.trim()) return;
      try { await C.api('post/create', { method: 'POST', body: { content: inp.value, type: 'post' } }); inp.value = ''; C.toast('Đã đăng bài'); load(); }
      catch (e) { C.toast(e.message, 'error'); }
    });
    document.getElementById('postAsTheme')?.addEventListener('click', () => submitListing('theme'));
    document.getElementById('postAsSource')?.addEventListener('click', () => submitListing('source'));
    document.getElementById('postWithImg')?.addEventListener('click', () => Swal.fire({
      title: 'Đăng bài có ảnh', html: `<textarea id="pwText" class="form-control mb-2" rows="3" placeholder="Nội dung"></textarea>
        <input id="pwImg" class="form-control" placeholder="URL ảnh (https://...)">`, showCancelButton: true, confirmButtonColor: '#fd8438',
      preConfirm: async () => { try { return await C.api('post/create', { method: 'POST', body: { content: document.getElementById('pwText').value, image: document.getElementById('pwImg').value } }); } catch (e) { Swal.showValidationMessage(e.message); } }
    }).then((r) => { if (r.isConfirmed) { C.toast('Đã đăng'); load(); } }));

    document.querySelectorAll('#feedTabs button').forEach((b) => b.addEventListener('click', () => {
      type = b.dataset.type;
      document.querySelectorAll('#feedTabs button').forEach((x) => x.classList.toggle('cm-btn-orange', x === b));
      load();
    }));
    await load();
  }

  function submitListing(kind) {
    Swal.fire({
      title: kind === 'theme' ? 'Đăng giao diện website lên chợ' : 'Đăng bán mã nguồn của bạn', width: 620,
      html: `<div class="text-start">
        <label class="form-label small">Tên ${kind === 'theme' ? 'giao diện' : 'mã nguồn'}</label><input id="slTitle" class="form-control mb-2">
        <label class="form-label small">Giá bán (VNĐ)</label><input id="slPrice" type="number" class="form-control mb-2" value="0">
        <label class="form-label small">Mô tả</label><textarea id="slDesc" class="form-control mb-2" rows="4"></textarea>
        <label class="form-label small">Link demo giao diện</label><input id="slDemo" class="form-control mb-2" placeholder="https://...">
        <label class="form-label small">Link ảnh bìa</label><input id="slCover" class="form-control mb-2" placeholder="https://...">
        <label class="form-label small">Link file tải (tuỳ chọn)</label><input id="slFile" class="form-control" placeholder="https://...">
      </div>`, showCancelButton: true, confirmButtonText: 'Gửi duyệt', confirmButtonColor: '#fd8438',
      preConfirm: async () => {
        try { return await C.api('listing/create', { method: 'POST', body: {
          kind, title: document.getElementById('slTitle').value, price: document.getElementById('slPrice').value,
          description: document.getElementById('slDesc').value, demoUrl: document.getElementById('slDemo').value,
          cover: document.getElementById('slCover').value, fileUrl: document.getElementById('slFile').value } }); }
        catch (e) { Swal.showValidationMessage(e.message); }
      }
    }).then((r) => { if (r.isConfirmed) Swal.fire('Đã gửi duyệt!', 'Admin sẽ kiểm tra và đăng lên danh mục.', 'success'); });
  }
  init();
})();
