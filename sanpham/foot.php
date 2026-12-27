<div class='scroll-load'></div>
            <footer class='has-bestsellers' id='footer-wrapper'>
                <div class='row'>
                    <div class='container'>
                        <div class='footer-section'>
                            <div class='footer-widget widget-4'>
                                <div class='content content-1'>
                                    <div class='footer-logo'>
                                        <a class='logo-link' href='https://www.vioggy.com/' title='VIOGGY.COM | THIẾT KẾ WEBSITE MMO'>
                                        <img src='https://i.imgur.com/1VbkRL0.png' />
                                        </a>
                                        <p class='footer-text'>Thiết kế website cho công việc kiếm tiền online của quý khách.</p>
                                    </div>
                                </div>
                                <div class='content content-2'>
                                    <div class='social-footer'>
                                        <a class='facebook' href='https://www.facebook.com/' rel='noopener' target='_blank' title='Facebook'><i class='fab fa-facebook-f'></i></a>
                                    </div>
                                </div>
                            </div>
                            <div class='footer-widget widget-3'>
                                <h3 class='title'>Đối tác của chúng tôi</h3>
                                <div class='content'>
                                    <ul class='list'>
                                        <li><a href='https://thegiatot.vn' target='_blank'>THEGIATOT.VN</a>
                                        </li>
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
                                <p>&#169; 2022 - 2023 <span>&#8226;</span><b> VIOGGY.COM</b> - TỰ ĐỘNG HOÁ QUY TRÌNH KIẾM TIỀN ONLINE CỦA BẠN</p>
                            </div>
                            <span class='copyright'></span>
                        </div>
                    </div>
                </div>
            </footer>
            <!-- end outer-wrapper -->
        </div>
        <style>
            .hotline-phone-ring-wrap {
            position: fixed;
            bottom: 0;
            left: 0;
            z-index: 999999;
            }
            .hotline-phone-ring {
            position: relative;
            visibility: visible;
            background-color: transparent;
            width: 110px;
            height: 110px;
            cursor: pointer;
            z-index: 11;
            -webkit-backface-visibility: hidden;
            -webkit-transform: translateZ(0);
            transition: visibility .5s;
            left: 0;
            bottom: 0;
            display: block;
            }
            .hotline-phone-ring-circle {
            width: 85px;
            height: 85px;
            top: 10px;
            left: 10px;
            position: absolute;
            background-color: transparent;
            border-radius: 100%;
            border: 2px solid #e60808;
            -webkit-animation: phonering-alo-circle-anim 1.2s infinite ease-in-out;
            animation: phonering-alo-circle-anim 1.2s infinite ease-in-out;
            transition: all .5s;
            -webkit-transform-origin: 50% 50%;
            -ms-transform-origin: 50% 50%;
            transform-origin: 50% 50%;
            opacity: 0.5;
            }
            .hotline-phone-ring-circle-fill {
            width: 55px;
            height: 55px;
            top: 25px;
            left: 25px;
            position: absolute;
            background-color: rgba(230, 8, 8, 0.7);
            border-radius: 100%;
            border: 2px solid transparent;
            -webkit-animation: phonering-alo-circle-fill-anim 2.3s infinite ease-in-out;
            animation: phonering-alo-circle-fill-anim 2.3s infinite ease-in-out;
            transition: all .5s;
            -webkit-transform-origin: 50% 50%;
            -ms-transform-origin: 50% 50%;
            transform-origin: 50% 50%;
            }
            .hotline-phone-ring-img-circle {
            background-color: #e60808;
            width: 33px;
            height: 33px;
            top: 37px;
            left: 37px;
            position: absolute;
            background-size: 20px;
            border-radius: 100%;
            border: 2px solid transparent;
            -webkit-animation: phonering-alo-circle-img-anim 1s infinite ease-in-out;
            animation: phonering-alo-circle-img-anim 1s infinite ease-in-out;
            -webkit-transform-origin: 50% 50%;
            -ms-transform-origin: 50% 50%;
            transform-origin: 50% 50%;
            display: -webkit-box;
            display: -webkit-flex;
            display: -ms-flexbox;
            display: flex;
            align-items: center;
            justify-content: center;
            }
            .hotline-phone-ring-img-circle .pps-btn-img {
            display: -webkit-box;
            display: -webkit-flex;
            display: -ms-flexbox;
            display: flex;
            }
            .hotline-phone-ring-img-circle .pps-btn-img img {
            width: 20px;
            height: 20px;
            }
            .hotline-bar {
            position: absolute;
            background: rgba(230, 8, 8, 0.75);
            height: 40px;
            width: 160px;
            line-height: 40px;
            border-radius: 3px;
            padding: 0 10px;
            background-size: 100%;
            cursor: pointer;
            transition: all 0.8s;
            -webkit-transition: all 0.8s;
            z-index: 9;
            box-shadow: 0 14px 28px rgba(0, 0, 0, 0.25), 0 10px 10px rgba(0, 0, 0, 0.1);
            border-radius: 50px !important;
            /* width: 175px !important; */
            left: 33px;
            bottom: 37px;
            }
            .hotline-bar > a {
            color: #fff;
            text-decoration: none;
            font-size: 15px;
            font-weight: bold;
            text-indent: 50px;
            display: block;
            letter-spacing: 1px;
            line-height: 40px;
            font-family: Arial;
            }
            .hotline-bar > a:hover,
            .hotline-bar > a:active {
            color: #fff;
            }
            @-webkit-keyframes phonering-alo-circle-anim {
            0% {
            -webkit-transform: rotate(0) scale(0.5) skew(1deg);
            -webkit-opacity: 0.1;
            }
            30% {
            -webkit-transform: rotate(0) scale(0.7) skew(1deg);
            -webkit-opacity: 0.5;
            }
            100% {
            -webkit-transform: rotate(0) scale(1) skew(1deg);
            -webkit-opacity: 0.1;
            }
            }
            @-webkit-keyframes phonering-alo-circle-fill-anim {
            0% {
            -webkit-transform: rotate(0) scale(0.7) skew(1deg);
            opacity: 0.6;
            }
            50% {
            -webkit-transform: rotate(0) scale(1) skew(1deg);
            opacity: 0.6;
            }
            100% {
            -webkit-transform: rotate(0) scale(0.7) skew(1deg);
            opacity: 0.6;
            }
            }
            @-webkit-keyframes phonering-alo-circle-img-anim {
            0% {
            -webkit-transform: rotate(0) scale(1) skew(1deg);
            }
            10% {
            -webkit-transform: rotate(-25deg) scale(1) skew(1deg);
            }
            20% {
            -webkit-transform: rotate(25deg) scale(1) skew(1deg);
            }
            30% {
            -webkit-transform: rotate(-25deg) scale(1) skew(1deg);
            }
            40% {
            -webkit-transform: rotate(25deg) scale(1) skew(1deg);
            }
            50% {
            -webkit-transform: rotate(0) scale(1) skew(1deg);
            }
            100% {
            -webkit-transform: rotate(0) scale(1) skew(1deg);
            }
            }
            @media (max-width: 768px) {
            .hotline-bar {
            display: none;
            }
            }
        </style>
        <div class='hotline-phone-ring-wrap'>
            <div class='hotline-phone-ring'>
                <div class='hotline-phone-ring-circle'></div>
                <div class='hotline-phone-ring-circle-fill'></div>
                <div class='hotline-phone-ring-img-circle'>
                    <a class='pps-btn-img' href='https://zalo.me/0358504065' target='_blank'>
                    <img alt='Gọi điện thoại' src='https://hanoimobile.vn/themes/template/images/icon-zalo-chat-white.png' width='50' />
                    </a>
                </div>
            </div>
            <div class='hotline-bar'>
                <a href='https://zalo.me/0358504065' target='_blank'>
                <span class='text-hotline'>Liên Hệ</span>
                </a>
            </div>
        </div>
        <div aria-hidden='true' class='snowflakes'>
            <div class='snowflake'>&#10053;</div>
            <div class='snowflake'>&#10054;</div>
            <div class='snowflake'>&#10053;</div>
            <div class='snowflake'>&#10054;</div>
            <div class='snowflake'>&#10053;</div>
            <div class='snowflake'>&#10054;</div>
            <div class='snowflake'>&#10053;</div>
            <div class='snowflake'>&#10054;</div>
            <div class='snowflake'>&#10053;</div>
            <div class='snowflake'>&#10054;</div>
            <div class='snowflake'>&#10053;</div>
            <div class='snowflake'>&#10054;</div>
        </div>
        <style>
            @-webkit-keyframes snowflakes-fall {
            0% {
            top: -10%
            }
            100% {
            top: 100%
            }
            }
            @-webkit-keyframes snowflakes-shake {
            0%, 100% {
            -webkit-transform: translateX(0);
            transform: translateX(0)
            }
            50% {
            -webkit-transform: translateX(80px);
            transform: translateX(80px)
            }
            }
            @keyframes snowflakes-fall {
            0% {
            top: -10%
            }
            100% {
            top: 100%
            }
            }
            @keyframes snowflakes-shake {
            0%, 100% {
            transform: translateX(0)
            }
            50% {
            transform: translateX(80px)
            }
            }
            .snowflake {
            color: #fff;
            font-size: 1em;
            font-family: Arial, sans-serif;
            text-shadow: 0 0 5px #000;
            position: fixed;
            top: -10%;
            z-index: 9999;
            -webkit-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            user-select: none;
            cursor: default;
            -webkit-animation-name: snowflakes-fall, snowflakes-shake;
            -webkit-animation-duration: 10s, 3s;
            -webkit-animation-timing-function: linear, ease-in-out;
            -webkit-animation-iteration-count: infinite, infinite;
            -webkit-animation-play-state: running, running;
            animation-name: snowflakes-fall, snowflakes-shake;
            animation-duration: 10s, 3s;
            animation-timing-function: linear, ease-in-out;
            animation-iteration-count: infinite, infinite;
            animation-play-state: running, running;
            }
            .snowflake:nth-of-type(0) {
            left: 1%;
            -webkit-animation-delay: 0s, 0s;
            animation-delay: 0s, 0s
            }
            .snowflake:nth-of-type(1) {
            left: 10%;
            -webkit-animation-delay: 1s, 1s;
            animation-delay: 1s, 1s
            }
            .snowflake:nth-of-type(2) {
            left: 20%;
            -webkit-animation-delay: 6s, .5s;
            animation-delay: 6s, .5s
            }
            .snowflake:nth-of-type(3) {
            left: 30%;
            -webkit-animation-delay: 4s, 2s;
            animation-delay: 4s, 2s
            }
            .snowflake:nth-of-type(4) {
            left: 40%;
            -webkit-animation-delay: 2s, 2s;
            animation-delay: 2s, 2s
            }
            .snowflake:nth-of-type(5) {
            left: 50%;
            -webkit-animation-delay: 8s, 3s;
            animation-delay: 8s, 3s
            }
            .snowflake:nth-of-type(6) {
            left: 60%;
            -webkit-animation-delay: 6s, 2s;
            animation-delay: 6s, 2s
            }
            .snowflake:nth-of-type(7) {
            left: 70%;
            -webkit-animation-delay: 2.5s, 1s;
            animation-delay: 2.5s, 1s
            }
            .snowflake:nth-of-type(8) {
            left: 80%;
            -webkit-animation-delay: 1s, 0s;
            animation-delay: 1s, 0s
            }
            .snowflake:nth-of-type(9) {
            left: 90%;
            -webkit-animation-delay: 3s, 1.5s;
            animation-delay: 3s, 1.5s
            }
            .snowflake:nth-of-type(10) {
            left: 25%;
            -webkit-animation-delay: 2s, 0s;
            animation-delay: 2s, 0s
            }
            .snowflake:nth-of-type(11) {
            left: 65%;
            -webkit-animation-delay: 4s, 2.5s;
            animation-delay: 4s, 2.5s
            }
        </style>
        <!-- Messenger Plugin chat Code -->
        <div id='fb-root'></div>
        <!-- Your Plugin chat code -->
        <div class='fb-customerchat' id='fb-customer-chat'>
        </div>
        <script>
            var chatbox = document.getElementById('fb-customer-chat');
            chatbox.setAttribute("page_id", "101939031161934");
            chatbox.setAttribute("attribution", "page_inbox");
            
            window.fbAsyncInit = function() {
                FB.init({
                    xfbml: true,
                    version: 'v11.0'
                });
            };
            
            (function(d, s, id) {
                var js, fjs = d.getElementsByTagName(s)[0];
                if (d.getElementById(id)) return;
                js = d.createElement(s);
                js.id = id;
                js.src = 'https://connect.facebook.net/vi_VN/sdk/xfbml.customerchat.js';
                fjs.parentNode.insertBefore(js, fjs);
            }(document, 'script', 'facebook-jssdk'));
        </script>
        <!-- Global site tag (gtag.js) - Google Analytics -->
        <script async='async' src='https://www.googletagmanager.com/gtag/js?id=UA-194074639-1'></script>
        <script>
            window.dataLayer = window.dataLayer || [];
            
            function gtag() {
                dataLayer.push(arguments);
            }
            gtag('js', new Date());
            
            gtag('config', 'UA-194074639-1');
        </script>
        <script>
            var data = {
                view: {
                    isHomepage: "",
                    isMultipleItems: "",
                    isPost: "true"
                }
            }
        </script>
        <script>
            //<![CDATA[
            var url = window.location.href,
                uri = window.location.toString(),
                rel = document.querySelector('link[rel="canonical"]').getAttribute('href'),
                fb1 = url.substring(0, url.indexOf('?fbclid')),
                fb2 = url.substring(0, url.indexOf('&fbclid')),
                gi1 = url.substring(0, url.indexOf('?gidzl')),
                gi2 = url.substring(0, url.indexOf('&gidzl')),
                m1 = url.substring(0, url.indexOf('?m=1')),
                m2 = url.substring(0, url.indexOf('&m=1'))
            if ((uri.length - fb1.length) > 0) window.history.replaceState({}, document.title, fb1)
            if ((uri.length - fb2.length) > 0) window.history.replaceState({}, document.title, fb2)
            if ((uri.length - gi1.length) > 0) window.history.replaceState({}, document.title, gi1)
            if ((uri.length - gi2.length) > 0) window.history.replaceState({}, document.title, gi2)
            if ((uri.length - m1.length) > 0) window.history.replaceState({}, document.title, m1)
            if ((uri.length - m2.length) > 0) window.history.replaceState({}, document.title, m2)
            window.addEventListener("load", function() {
                $(function() {
                    function e(e) {
                        e.find("article.index-card").sort(function(e, t) {
                            return -$(e).data("price") - -$(t).data("price")
                        }).appendTo(e), e.addClass("sort-by-sales")
                    }
                    $(".mobile-menu").prepend($(".menu-top").clone()), $(".menu-toggle,.mobile-menu-toggle,.mobile-menu-overlay").on("click", function() {
                        $("body").toggleClass("show-menu"), $(".overlay").fadeToggle(170)
                    }), $(".nav-menu-mobile").each(function() {
                        var e = $(this);
                        $("#nav-menu ul.menu").clone().appendTo(e)
                    }), $(".top-menu-mobile").each(function() {
                        var e = $(this),
                            t = $(".menu-top").clone();
                        t.attr("class", "top-menu-ul"), t.appendTo(e)
                    }), $(".expand-content-toggle").on("click", function() {
                        $(".entry-content").toggleClass("content-expanded")
                    }), $(".bt-bestsellers.bt-label-page .bt-items").each(function() {
                        e($(this))
                    }), $(".bt-bestsellers.bt-error-page .bt-items").each(function() {
                        var t = $(this);
                        $.ajax({
                            url: "/search/label/" + labelname,
                            success: function(n) {
                                var a, l = $(n).find(".bt-items").clone();
                                e(l), a = l.find("article.index-card"), t.html(a)
                            },
                            complete: function() {
                                $(t).addClass("sort-by-sales")
                            }
                        })
                    });
                    if (data.view.isPost != 'true') {
                        var t = !1;
                        $(document).on("scroll", function() {
                            $(this).scrollTop() >= $(".scroll-load").position().top - 1e3 && (t || (t = !0, $(".bt-bestsellers.bt-footer .bt-items").each(function() {
                                var t = $(this);
                                $.ajax({
                                    url: "/search/label/" + labelname + "?max-results=100",
                                    success: function(n) {
                                        var a, l = $(n).find(".bt-items").clone();
                                        if (data.view.isHomepage != 'true') {
                                            var i = l.find('.index-card:last-child').attr('data-i'),
                                                x = Math.floor(Math.random() * i),
                                                y = Math.floor(Math.random() * i),
                                                z = Math.floor(Math.random() * i);
                                            if (x == y) {
                                                x = x - 1
                                            }
                                            if (x == z) {
                                                x = x + 1
                                            }
                                            if (y == z) {
                                                y = y + 1
                                            }
                                            if (x == y == z) {
                                                z = z + 1, y = y - 1
                                            }
                                            var ran = 'article.index-card:eq(' + x + '),article.index-card:eq(' + y + '),article.index-card:eq(' + z + ')';
                                        } else {
                                            var ran = 'article.index-card:eq(0),article.index-card:eq(1),article.index-card:eq(2)'
                                        }
                                        e(l), a = l.find(ran), t.html(a)
                                    },
                                    complete: function() {
                                        $(".bt-bestsellers-header").append('<a class="view-all" href="/search/label/' + labelname + '?max-results=9">Xem tất cả</a>'), t.find("article.index-card").each(function() {
                                            var e = $(this);
                                            e.data("template-id") == $(".Blog .bt-item article.entry").data("template-id") && (e.find(".feat").length || e.find(".card-content").prepend('<div class= "feat"/>'), e.addClass("is-current"))
                                        }), t.addClass("sort-by-sales")
                                    }
                                })
                            })))
                        })
                    }
                    $("#load-more-link").each(function() {
                        var e = $(this).data("load");
                        e && $("#load-more-link").show(), $("#load-more-link").on("click", function(t) {
                            $("#load-more-link").hide(), $.ajax({
                                url: e,
                                success: function(t) {
                                    var n = $(t).find(".Blog .bt-wrapper:not(.bt-error-page) .bt-items");
                                    n.find(".index-card").addClass("post-animated post-fadeInUp"), $(".Blog .bt-wrapper .bt-items").append(n.html()), (e = $(t).find("#load-more-link").data("load")) ? $("#load-more-link").show() : ($("#load-more-link").hide(), $("#blog-pager .no-more").addClass("show"))
                                },
                                beforeSend: function() {
                                    $("#blog-pager .loading").show()
                                },
                                complete: function() {
                                    $("#blog-pager .loading").hide()
                                }
                            }), t.preventDefault()
                        })
                    })
                })
            });
            //]]>
        </script>
        <script async='async' defer='defer' src='https://cdnjs.cloudflare.com/ajax/libs/jquery/3.5.0/jquery.min.js'></script>
        <script async='async' defer='defer' src='https://cdnjs.cloudflare.com/ajax/libs/fancybox/3.5.7/jquery.fancybox.min.js'></script>
        <script>
            //<![CDATA[
            window.addEventListener("load", function() {
                var e = !1;
                $(document).on("scroll", function() {
                    $(this).scrollTop() >= $(".comments").position().top - 1e3 && (e || (e = !0, $(".comment-form").append('<iframe class="blogger-iframe-colorize blogger-comment-from-post" id="comment-editor" name="comment-editor" src="" title="comment iframe" width="100%" height="88px" data-resized="true"></iframe>'), $.getScript("https://www.blogger.com/static/v1/jsbin/2567313873-comment_from_post_iframe.js").done(function() {
                        BLOG_CMT_createIframe("https://www.blogger.com/rpc_relay.html")
                    }), $.fn.reverseChildren = function() {
                        return this.each(function() {
                            var e = $(this);
                            e.children().each(function() {
                                e.prepend(this)
                            })
                        })
                    }, $(".comments-content ol").reverseChildren(), $(".sort-option").on("change", function() {
                        $(".comments-content ol").reverseChildren()
                    }), $(function() {
                        function e(e, o) {
                            $(e).each(function() {
                                var e = $(this);
                                e.on("click", function(n) {
                                    $(".comment-actions").show(), n.preventDefault();
                                    let r = e.parents(o).attr("id").substr(1),
                                        c = t.split("?");
                                    $("#comment-editor")[0].src = c[0] + "?parentID=" + r + "&" + c[1], $("#comment-editor").appendTo(".commentForm"), e.parent().hide(), e.parents("li").append($(".comment-form")[0])
                                })
                            })
                        }
                        $(".avatar-image-container img").attr("src", function(e, t) {
                            return t.replace("//lh3.googleusercontent.com/zFdxGE77vvD2w5xHy6jkVuElKv-U9_9qLkRYK8OnbDeJPtjSZ82UPq5w6hJ-SA=s35", "//1.bp.blogspot.com/-xtXTGY9Uw2w/X7TLbko9IFI/AAAAAAAADYA/BHnzNG4hiIYJm9DYXRD71BGZAz3bIMPAQCLcBGAsYHQ/s35/blogger.png")
                        });
                        $(".avatar-image-container img").attr("src", function(e, t) {
                            return t.replace("//resources.blogblog.com/img/blank.gif", "//lh4.ggpht.com/-ntdKjBQECcg/W1anAMHdApI/AAAAAAAAHAU/33XLL1zWB48qhyaufndHFjWU5VRkFUrHACLcBGAs/s70-c/anonymous.png")
                        });
                        const t = $("#comment-editor-src").attr("href");
                        $(".comment-block[id]").length ? e("a[o='r']", ".comment-block") : e(".comment-reply", "li")
                    }), setTimeout(function() {
                        $(".comments .loader").removeClass("loader"), $(".comments .loading-comment").removeClass("hidden")
                    }, 1e3)))
                }), $(".window-share").on("click", function() {
                    var e = $(this),
                        t = e.data("url"),
                        o = e.data("width"),
                        n = e.data("height"),
                        r = window.screen.width,
                        c = window.screen.height,
                        i = Math.round(r / 2 - o / 2),
                        m = Math.round(c / 2 - n / 2);
                    window.open(t, "_blank", "scrollbars=yes,resizable=yes,toolbar=no,location=yes,width=" + o + ",height=" + n + ",left=" + i + ",top=" + m).focus()
                }), $('[data-fancybox="gallery"]').fancybox({
                    thumbs: {
                        autoStart: true
                    }
                })
            });
            //]]>
        </script>
        <script>
            //<![CDATA[
            window.addEventListener("load", function() {
                    var t = !1;
                    $(document).on("scroll", function() {
                        $(this).scrollTop() >= $(".scroll-load").position().top - 1e3 && (t || (t = !0, $(".bt-bestsellers.bt-footer .bt-items").each(function() {
                            $.get('/search/label/' + labelname + '?max-results=200', function(e) {
                                var a = $(e).find('.Blog .blogger-templates'),
                                    random_item = ''
                                if (a.length) {
                                    var b = a.length,
                                        r = 16,
                                        random_html = document.querySelector('.bt-footer .blogger-templates')
                                    if (a.length < r) r = a.length
                                    let arr = []
                                    do {
                                        let num = Math.floor(Math.random() * b)
                                        arr.push(num)
                                        arr = arr.filter((item, index) => {
                                            return arr.indexOf(item) === index
                                        })
                                    } while (arr.length < r)
                                    arr.forEach(function(i) {
                                        $(random_html).addClass('sort-by-sales');
                                        random_item += $(a[i]).html();
                                        random_html.innerHTML = random_item;
                                        $(".bt-bestsellers-header").append('<a class="view-all" href="/search/label/' + labelname + '?max-results=9">Xem tất cả</a>')
                                    })
                                }
                            })
                        })))
                    })
                })
                //]]>
        </script>
        <script async='async' defer='defer' src='https://cdnjs.cloudflare.com/ajax/libs/lazysizes/5.1.2/lazysizes.min.js'></script>
        <script>
            //<![CDATA[
            window.addEventListener("load", function() {
                ! function(e, t, n) {
                    "use strict";
                    var a = window.document.createElement("link"),
                        l = t || window.document.getElementsByTagName("script")[0];
                    a.rel = "stylesheet", a.href = e, a.media = "only x", l.parentNode.insertBefore(a, l), setTimeout(function() {
                        a.media = n || "all"
                    })
                }("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.7.2/css/all.min.css");
                var e = 0;
            
                function n() {
                    if (0 == e) {
                        e = 1;
                        var n = document.createElement("script");
                        n.async = !0, n.src = "https://www.googletagmanager.com/gtag/js?id=UA-1562616732-1";
                        var t = document.getElementsByTagName("script")[0];
            
                        function a() {
                            dataLayer.push(arguments)
                        }
                        t.parentNode.insertBefore(n, t), window.dataLayer = window.dataLayer || [], a("js", new Date), a("config", "UA-1562616732-1")
                    }
                }
                window.addEventListener("scroll", function() {
                    n()
                }), $(window).mousemove(function() {
                    n()
                }), setTimeout(function() {
                    n()
                }, 3e3)
            });
            //]]>
        </script>
        <script>
            //<![CDATA[
            document.addEventListener("DOMContentLoaded", function() {
                    var e = "dmca-badge";
                    var t = "refurl";
                    var n = document.querySelectorAll('a.' + e);
                    if (n[0].getAttribute("href").indexOf("refurl") < 0) {
                        for (var r = 0; r < n.length; r++) {
                            var i = n[r];
                            i.href = i.href + (i.href.indexOf("?") === -1 ? "?" : "&") + t + "=" + document.location
                        }
                    }
                }, false)
                //eval(function(p,a,c,k,e,r){e=String;if(!''.replace(/^/,String)){while(c--)r[c]=k[c]||c;k=[function(e){return r[e]}];e=function(){return'\\w+'};c=1};while(c--)if(k[c])p=p.replace(new RegExp('\\b'+e(c)+'\\b','g'),k[c]);return p}('0(2(){3},1);',4,4,'setInterval||function|debugger'.split('|'),0,{}))
                //]]>
        </script>
        <div id='mobile-menu'>
            <div class='mobile-menu-header'>
                <div class='mobile-logo'>
                    <a class='logo-link' href='https://www.vioggy.com/' title='VIOGGY.COM | THIẾT KẾ WEBSITE MMO'>VIOGGY<small>.COM</small></a>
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
    </body>
</html>