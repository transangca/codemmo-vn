/* CODEMMO.VN — VietQR dynamic deposit & wallet history */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('/nap-tien');
  const body = document.getElementById('walletBody');

  async function load() {
    const user = await S.requireUser(); if (!user) return;
    const d = await C.api('wallet', { method: 'GET' });
    body.innerHTML = `<div class="row g-4">
      <div class="col-lg-4"><div class="cm-post-card p-4">
        <div class="small text-muted">Số dư khả dụng</div><div class="display-6 fw-bold cm-gradient-text">${C.money(d.balance)}</div>
        <div class="small text-muted mt-2">@${C.esc(user.username)} ${C.badge(user)}</div>
        <hr><div class="small fw-bold mb-2">Lịch sử nạp gần đây</div>
        ${d.deposits.length ? d.deposits.slice().reverse().slice(0, 6).map((x) => `<div class="d-flex justify-content-between small border-bottom py-1">
          <span>${C.money(x.amount)} <span class="badge ${x.status === 'approved' ? 'bg-success-lt' : 'bg-warning-lt'}">${C.esc(x.status)}</span></span>
          <span class="text-muted">${C.timeAgo(x.created)}</span></div>`).join('') : '<div class="small text-muted">Chưa có lịch sử</div>'}
      </div></div>
      <div class="col-lg-8"><div class="cm-post-card p-4">
        <h5 class="fw-bold mb-3"><i class="ti ti-qrcode me-2"></i>Tạo mã nạp VietQR</h5>
        <div class="row g-3 mb-3">
          <div class="col-md-5"><label class="form-label small fw-semibold">Số tiền (VNĐ)</label>
            <input id="amt" type="number" class="form-control form-control-lg" min="10000" step="1000" value="100000"></div>
          <div class="col-md-7"><label class="form-label small fw-semibold">Chọn nhanh</label>
            <div class="d-flex flex-wrap gap-2">${[50000,100000,200000,500000,1000000].map((v) =>
              `<button class="btn btn-sm btn-outline-secondary quick" data-v="${v}">${C.money(v)}</button>`).join('')}</div></div>
        </div>
        <button class="btn cm-btn-orange" id="makeQr"><i class="ti ti-qrcode"></i> Tạo mã QR</button>
        <div id="qrResult" class="mt-4"></div>
      </div></div>
    </div>`;
    body.querySelectorAll('.quick').forEach((b) => b.addEventListener('click', () => { document.getElementById('amt').value = b.dataset.v; }));
    document.getElementById('makeQr').addEventListener('click', async () => {
      const amount = Number(document.getElementById('amt').value);
      const r = document.getElementById('qrResult');
      r.innerHTML = C.skeleton(1, 220);
      try {
        const d = await C.api('deposit/create', { method: 'POST', body: { amount } });
        r.innerHTML = `<div class="alert alert-info border-0 p-4">
          <div class="row align-items-center g-3"><div class="col-md-4 text-center">
            <img src="${C.esc(d.qrUrl)}" class="img-thumbnail bg-white rounded" style="max-width:220px" alt="VietQR">
          </div><div class="col-md-8">
            <div class="fw-bold fs-5 mb-2">Chuyển khoản theo thông tin</div>
            <div class="small mb-1">Ngân hàng: <b>${C.esc(d.bank.vietqrBank)}</b></div>
            <div class="small mb-1">Số tài khoản: <b>${C.esc(d.bank.vietqrAccount)}</b></div>
            <div class="small mb-1">Chủ tài khoản: <b>${C.esc(d.bank.vietqrName)}</b></div>
            <div class="small mb-1">Số tiền: <b>${C.money(d.deposit.amount)}</b></div>
            <div class="small mb-3">Nội dung: <code class="user-select-all">${C.esc(d.deposit.note)}</code></div>
            <button class="btn cm-btn-orange btn-sm" id="doneBtn"><i class="ti ti-check"></i> Đã chuyển khoản, báo Admin</button>
          </div></div></div>`;
        document.getElementById('doneBtn').addEventListener('click', async () => {
          await C.api('deposit/confirm', { method: 'POST', body: { id: d.deposit.id } });
          C.toast('Đã gửi yêu cầu xác nhận'); load();
        });
      } catch (e) { r.innerHTML = `<div class="alert alert-danger">${C.esc(e.message)}</div>`; }
    });
  }
  S.mountAuth(document.getElementById('navAuth')).then(load);
})();
