    <div class='scroll-load'></div>
    <footer class='has-bestsellers' id='footer-wrapper'>
        <div class='row'>
            <div class='container'>
                <div class='footer-section'>
                    <div class='footer-widget widget-4'>
                        <div class='content content-1'>
                            <div class='footer-logo'>
                                <a class='logo-link' href='/' title='DICHVU.INFO | THIẾT KẾ WEBSITE MMO'>
                                <img src='https://i.imgur.com/DyQoilV.png' />
                                </a>
                                <p class='footer-text'>Thiết kế website cho công việc kiếm tiền online của quý khách.</p>
                            </div>
                        </div>
                        <div class='content content-2'>
                            <div class='social-footer'>
                                <a class='facebook' href='https://www.facebook.com/bdtvl' rel='noopener' target='_blank' title='Facebook'><i class="fab fa-facebook"></i></a>
                                <a class='telegram' href='https://t.me/BuiDucThanh' rel='noopener' target='_blank' title='Telegram'><i class="fab fa-telegram"></i></a>
                            </div>
                        </div>
                    </div>
                    <div class='footer-widget widget-3'>
                        <h3 class='title'>Đối tác của chúng tôi</h3>
                        <div class='content'>
                            <ul class='list'>
                                <li><a href='https://img.dichvu.site' target='_blank'>Remove Background</a></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class='footer-bar'>
            <div class='row'>
                <div class='container'>
                    <div class='footer-copy'>
                        <p>&#169; 2022 - 2024 <span>&#8226;</span><b> DICHVU.INFO</b> - TỰ ĐỘNG HOÁ QUY TRÌNH KIẾM TIỀN ONLINE CỦA BẠN</p>
                    </div>
                    <span class='copyright'></span>
                </div>
            </div>
        </div>
    </footer>
    </div>
    
  <link href="/assets/footer.css" rel="stylesheet">
    <div id='mobile-menu'>
        <div class='mobile-menu-header'>
            <div class='mobile-logo'>
                <a class='logo-link' href='/' title='DICHVU.INFO | THIẾT KẾ WEBSITE MMO'>DICHVU<small>.INFO</small></a>
            </div>
            <span class='mobile-menu-toggle'><i class='fas fa-times'></i></span>
        </div>
        <div class='mobile-search'>
            <form action='/search' class='sf' method='get'>
                <input autocomplete='off' class='si' name='q' placeholder='Tìm kiếm' spellcheck='false' type='text' />
                <button aria-label='Tìm kiếm' class='sb' type='submit' value=''></button>
            </form>
        </div>
        <div class='mobile-menu-content'>
            <div class='nav-menu-mobile'></div>
            <div class='top-menu-mobile'></div>
        </div>
    </div>
    <div class='mobile-menu-overlay'></div>

    <!-- ADMIN XÁC THỰC -->
    <button class='dichvu-admin-trigger' type='button' id='dv-admin-open' title='Quản trị'><i class='fas fa-user-shield'></i></button>
    <div class='dv-modal' id='dv-login'>
        <div class='dv-box'>
            <button class='dv-close' type='button' data-close>✕</button>
            <h2>Đăng nhập quản trị</h2>
            <p>Xác thực để chỉnh sửa nội dung website</p>
            <form id='dv-login-form'>
                <label>Tài khoản<input name='username' value='admin' required></label>
                <label>Mật khẩu<input name='password' type='password' placeholder='Nhập mật khẩu' required></label>
                <button class='dv-btn' type='submit'>ĐĂNG NHẬP</button>
                <div class='dv-err' id='dv-err'></div>
            </form>
        </div>
    </div>
    <div class='dv-modal' id='dv-panel'>
        <div class='dv-box'>
            <button class='dv-close' type='button' data-close>✕</button>
            <h2>Quản trị nội dung</h2>
            <p>Cập nhật banner, tiêu đề và nội dung hiển thị</p>
            <form id='dv-cfg-form'>
                <label>Tiêu đề hero<input name='heroTitle' required></label>
                <label>Mô tả hero<input name='heroText' required></label>
                <label>Banner khuyến mãi<input name='bannerText' required></label>
                <button class='dv-btn' type='submit'>LƯU THAY ĐỔI</button>
                <div class='dv-err' id='dv-cfg-err'></div>
            </form>
            <button class='dv-btn' type='button' id='dv-logout' style='margin-top:10px;background:#2b2e32;box-shadow:0 3px 0 #111'>ĐĂNG XUẤT</button>
        </div>
    </div>
    <div id='dv-toast' style='display:none'></div>
    <script src='assets/app.js'></script>
</body>
</html>