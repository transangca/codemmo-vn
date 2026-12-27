/* ==========================================================
   CODEMMO.VN — Shared utilities, i18n, 3D icons & UI helpers
   ========================================================== */
window.CM = (function () {
  const API = '/api.php';
  const I18N = {
    vi: {
      home: 'Trang chủ', community: 'Cộng đồng', market: 'Danh mục', themes: 'Giao diện',
      sources: 'Mã nguồn', blog: 'Bài viết', wallet: 'Ví / Nạp tiền', login: 'Đăng nhập',
      register: 'Đăng ký', logout: 'Đăng xuất', profile: 'Trang cá nhân', admin: 'Quản trị',
      search: 'Tìm kiếm...', post: 'Đăng bài', like: 'Thích', comment: 'Bình luận',
      share: 'Chia sẻ', send: 'Gửi', price: 'Giá', buy: 'Mua ngay', demo: 'Xem demo',
      approve: 'Duyệt', reject: 'Từ chối', pending: 'Chờ duyệt', verified: 'Tích xanh',
      balance: 'Số dư', deposit: 'Nạp tiền', amount: 'Số tiền', note: 'Ghi chú',
      whatsNew: 'Bài đăng mới', writeSomething: 'Bạn đang nghĩ gì?', viewDemo: 'Xem giao diện',
      detail: 'Chi tiết', save: 'Lưu thay đổi', cancel: 'Huỷ', delete: 'Xoá', edit: 'Sửa',
    },
    en: {
      home: 'Home', community: 'Community', market: 'Marketplace', themes: 'Themes',
      sources: 'Source Code', blog: 'Blog', wallet: 'Wallet / Top-up', login: 'Sign in',
      register: 'Sign up', logout: 'Sign out', profile: 'Profile', admin: 'Admin',
      search: 'Search...', post: 'Post', like: 'Like', comment: 'Comment',
      share: 'Share', send: 'Send', price: 'Price', buy: 'Buy now', demo: 'Live demo',
      approve: 'Approve', reject: 'Reject', pending: 'Pending', verified: 'Verified',
      balance: 'Balance', deposit: 'Top up', amount: 'Amount', note: 'Note',
      whatsNew: 'Recent posts', writeSomething: "What's on your mind?", viewDemo: 'View theme',
      detail: 'Details', save: 'Save changes', cancel: 'Cancel', delete: 'Delete', edit: 'Edit',
    },
    zh: {
      home: '首页', community: '社区', market: '市场', themes: '主题模板',
      sources: '源码', blog: '文章', wallet: '钱包 / 充值', login: '登录',
      register: '注册', logout: '退出', profile: '个人主页', admin: '管理后台',
      search: '搜索...', post: '发布', like: '点赞', comment: '评论',
      share: '分享', send: '发送', price: '价格', buy: '立即购买', demo: '演示',
      approve: '通过', reject: '拒绝', pending: '待审核', verified: '认证',
      balance: '余额', deposit: '充值', amount: '金额', note: '备注',
      whatsNew: '最新动态', writeSomething: '你在想什么？', viewDemo: '查看演示',
      detail: '详情', save: '保存', cancel: '取消', delete: '删除', edit: '编辑',
    }
  };
  let lang = localStorage.getItem('cm_lang') || 'vi';
  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.vi[k] || k;
  const setLang = (l) => { lang = I18N[l] ? l : 'vi'; localStorage.setItem('cm_lang', lang); document.documentElement.lang = lang; };

  async function api(action, opts = {}) {
    const isForm = opts.body instanceof FormData;
    const r = await fetch(API + (action.startsWith('?') ? action : '?action=' + action), {
      credentials: 'include',
      method: opts.method || 'GET',
      headers: isForm ? {} : { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      body: opts.body ? (isForm ? opts.body : JSON.stringify(opts.body)) : undefined,
    });
    let d = {};
    try { d = await r.json(); } catch {}
    if (!r.ok) throw new Error(d.error || 'Request failed (' + r.status + ')');
    return d;
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';
  const timeAgo = (sec) => {
    if (!sec) return '';
    const d = Math.floor(Date.now() / 1000) - sec;
    if (d < 60) return 'vừa xong';
    if (d < 3600) return Math.floor(d / 60) + ' phút trước';
    if (d < 86400) return Math.floor(d / 3600) + ' giờ trước';
    return new Date(sec * 1000).toLocaleDateString('vi-VN');
  };
  const avatar = (u, size = 40) => u && u.avatar
    ? `<img src="${esc(u.avatar)}" class="cm-avatar" style="width:${size}px;height:${size}px" alt="">`
    : `<span class="cm-avatar cm-avatar-fallback" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .4)}px">${esc((u?.displayName || u?.username || '?').slice(0, 1).toUpperCase())}</span>`;
  const badge = (u) => u && u.verified
    ? `<span class="verified-badge" title="Tích xanh chính thức"><i class="ti ti-badge-check" style="color:#1d9bf0"></i></span>` : '';
  const toast = (msg, icon = 'success') => Swal.fire({ toast: true, position: 'top-end', icon, title: msg, showConfirmButton: false, timer: 2800, timerProgressBar: true });
  const skeleton = (n = 4, h = 90) => Array.from({ length: n }, () => `<div class="skel mb-3" style="height:${h}px"></div>`).join('');

  // 3D icon system — layered depth + glossy highlight (no flat SVG)
  const icon3d = (name, size = 32) => {
    const map = {
      code: { bg: 'linear-gradient(145deg,#fd8438,#e05a20)', glyph: '&lt;/&gt;' },
      theme: { bg: 'linear-gradient(145deg,#6c8cff,#3d5afe)', glyph: '◈' },
      community: { bg: 'linear-gradient(145deg,#26c6da,#00838f)', glyph: '◉' },
      wallet: { bg: 'linear-gradient(145deg,#66bb6a,#2e7d32)', glyph: '₫' },
      admin: { bg: 'linear-gradient(145deg,#8e6bff,#5e35b1)', glyph: '✦' },
      blog: { bg: 'linear-gradient(145deg,#ffa726,#f57c00)', glyph: '✎' },
      shield: { bg: 'linear-gradient(145deg,#48a9f8,#1565c0)', glyph: '⛨' },
      chart: { bg: 'linear-gradient(145deg,#ec407a,#c2185b)', glyph: '▤' },
    };
    const o = map[name] || map.code;
    return `<span class="cm-icon-3d" style="--i3d:${o.bg};width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px">${o.glyph}</span>`;
  };

  function langSwitcher() {
    return `<div class="dropdown"><button class="btn btn-sm btn-ghost dropdown-toggle" data-bs-toggle="dropdown"><i class="ti ti-language"></i> ${lang.toUpperCase()}</button>
      <div class="dropdown-menu dropdown-menu-end"><button class="dropdown-item" data-lang="vi">🇻🇳 Tiếng Việt</button>
      <button class="dropdown-item" data-lang="en">🇬🇧 English</button><button class="dropdown-item" data-lang="zh">🇨🇳 中文</button></div></div>`;
  }
  function bindLang(onChange) {
    document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
      setLang(b.dataset.lang); if (onChange) onChange(); else location.reload();
    }));
    if (window.AOS) AOS.init({ duration: 600, once: true });
  }
  return { API, t, setLang, getLang: () => lang, api, esc, money, timeAgo, avatar, badge, toast, skeleton, icon3d, langSwitcher, bindLang };
})();
