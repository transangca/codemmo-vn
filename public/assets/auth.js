/* CODEMMO.VN — User registration & login */
(function () {
  const C = window.CM, S = window.CMSite;
  document.getElementById('navSlot').innerHTML = S.nav('/dang-nhap');
  S.mountAuth(document.getElementById('navAuth'));
  let mode = location.pathname === '/dang-ky' ? 'register' : 'login';
  const next = new URLSearchParams(location.search).get('next') || '/cong-dong';

  function render() {
    document.getElementById('title').textContent = mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản';
    document.getElementById('toggleMode').textContent = mode === 'login'
      ? 'Chưa có tài khoản? Đăng ký ngay →' : 'Đã có tài khoản? Đăng nhập →';
    document.getElementById('toggleMode').onclick = (e) => {
      e.preventDefault(); mode = mode === 'login' ? 'register' : 'login'; render();
    };
    document.getElementById('authForm').innerHTML = `<form id="f">
      ${mode === 'register' ? `<label class="form-label small fw-semibold">Tên hiển thị</label>
        <input class="form-control mb-3" name="displayName" placeholder="Tên của bạn" required>` : ''}
      <label class="form-label small fw-semibold">Tên đăng nhập</label>
      <div class="input-group mb-3"><span class="input-group-text"><i class="ti ti-user"></i></span>
        <input class="form-control" name="username" placeholder="username" required autocomplete="username"></div>
      <label class="form-label small fw-semibold">Mật khẩu</label>
      <div class="input-group mb-3"><span class="input-group-text"><i class="ti ti-lock"></i></span>
        <input class="form-control" name="password" type="password" minlength="6" placeholder="≥ 6 ký tự" required autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"></div>
      <button class="btn cm-btn-orange w-100 py-2" type="submit">${mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
    </form>`;
    document.getElementById('f').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      try {
        await C.api(mode === 'login' ? 'auth/login' : 'auth/register', { method: 'POST', body: {
          username: f.username.value, password: f.password.value, displayName: f.displayName?.value || '' } });
        C.toast(mode === 'login' ? 'Chào mừng quay lại!' : 'Đăng ký thành công!');
        setTimeout(() => location.href = next, 600);
      } catch (ex) { Swal.fire('Thông báo', ex.message, 'error'); }
    });
  }
  render();
})();
