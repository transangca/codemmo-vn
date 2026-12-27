/* CODEMMO.VN — Direct messaging between community members */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('/cong-dong');
  const root = document.getElementById('chatRoot');
  let me = null, users = [], messages = [], active = null;

  async function load() {
    const d = await C.api('feed');
    users = (d.users || []).filter((u) => u.id !== me.id);
    active = active || (new URLSearchParams(location.search).get('with') || users[0]?.id || null);
    messages = (await C.api('messages')).messages || [];
    render();
  }
  function render() {
    const u = users.find((x) => x.id === active);
    root.innerHTML = `<div class="chat-wrap row g-0">
      <div class="col-md-4 chat-list p-3"><div class="fw-bold mb-3"><i class="ti ti-messages"></i> Đội thoại (${users.length})</div>
        ${users.length ? users.map((x) => {
          const last = messages.filter((m) => (m.from === me.id && m.to === x.id) || (m.from === x.id && m.to === me.id)).slice(-1)[0];
          return `<div class="chat-list-item d-flex align-items-center gap-2 p-2 mb-1 ${x.id === active ? 'active' : ''}" data-uid="${x.id}">
            ${C.avatar(x, 42)}<div class="flex-grow-1 overflow-hidden"><div class="fw-semibold small">${C.esc(x.displayName)} ${C.badge(x)}</div>
              <div class="small text-muted text-truncate">${C.esc(last ? last.text : '@' + x.username)}</div></div></div>`;
        }).join('') : '<div class="small text-muted">Chưa có thành viên khác</div>'}
      </div>
      <div class="col-md-8 chat-body">
        ${u ? `<div class="p-3 bg-white border-bottom d-flex align-items-center gap-2">${C.avatar(u, 38)}
            <div><div class="fw-bold">${C.esc(u.displayName)} ${C.badge(u)}</div><div class="small text-muted">@${C.esc(u.username)}</div></div>
            <a href="/u/${C.esc(u.username)}" class="btn btn-sm btn-outline-secondary ms-auto">Hồ sơ</a></div>
          <div class="chat-msgs" id="msgs">
            ${messages.filter((m) => (m.from === me.id && m.to === u.id) || (m.from === u.id && m.to === me.id))
              .map((m) => `<div class="mb-2"><div class="bubble ${m.from === me.id ? 'me' : 'them'}">${C.esc(m.text)}</div>
                <div class="small text-muted mt-1 ${m.from === me.id ? 'text-end' : ''}">${C.timeAgo(m.created)}</div></div>`).join('')
              || '<div class="text-center text-muted py-5 small">Bắt đầu cuộc trò chuyện 👋</div>'}
          </div>
          <form class="p-3 bg-white border-top d-flex gap-2" id="chatForm">
            <input class="form-control" id="chatIn" placeholder="Nhắn tin cho ${C.esc(u.displayName)}..." required autocomplete="off">
            <button class="btn cm-btn-orange" type="submit"><i class="ti ti-send"></i></button>
          </form>`
          : '<div class="text-center text-muted my-auto p-5">Chọn một thành viên để nhắn tin</div>'}
      </div>
    </div>`;
    root.querySelectorAll('[data-uid]').forEach((el) => el.addEventListener('click', async () => {
      active = el.dataset.uid; await C.api('messages/read', { method: 'POST', body: { with: active } }); load();
    }));
    document.getElementById('chatForm')?.addEventListener('submit', async (e) => {
      e.preventDefault(); const inp = document.getElementById('chatIn');
      if (!inp.value.trim()) return;
      try { await C.api('messages/send', { method: 'POST', body: { to: active, text: inp.value } }); load(); }
      catch (ex) { C.toast(ex.message, 'error'); }
    });
    const ms = document.getElementById('msgs'); if (ms) ms.scrollTop = ms.scrollHeight;
  }
  S.mountAuth(document.getElementById('navAuth')).then(async (boot) => {
    if (!boot.user) return location.href = '/dang-nhap?next=/tin-nhan';
    me = boot.user; await C.api('messages/read', { method: 'POST', body: { with: active || '' } }); await load();
  });
})();
