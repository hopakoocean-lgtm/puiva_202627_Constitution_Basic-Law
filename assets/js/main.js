/* ==========================================================
   《憲法》與《基本法》校園推廣計劃比賽 — 互動腳本
   澳門培華中學 · 原生 JavaScript，無框架
   ========================================================== */
(function () {
  'use strict';

  /* ---------------------- 相片圖集資料 ---------------------- */
  // P = 資產路徑前綴；size 只影響宮格大小，不加任何說明文字
  var P = 'assets/img/photos/';
  var PHOTOS = [
    { src: P + 'p03-campus-building.jpg',          size: 'big' },
    { src: P + 'p12-law-competition-group.jpg',    size: 'wide' },
    { src: P + 'p13-constitution-wall.jpg',        size: 'tall' },
    { src: P + 'p02-flag-speech.jpg' },
    { src: P + 'p10-sports-ground.jpg' },
    { src: P + 'p04-sports-day.jpg' },
    { src: P + 'p23-stage-award.jpg' },
    { src: P + 'p05-cards-classroom.jpg' },
    { src: P + 'p16-basic-law-discussion.jpg' },
    { src: P + 'p11-classroom-activity.jpg' },
    { src: P + 'p01-classroom-qr.jpg' },
    { src: P + 'p07-classroom-wide.jpg' },
    { src: P + 'p09-classroom-homeland.jpg' },
    { src: P + 'p17-quiz-laptop.jpg' },
    { src: P + 'p18-laptop-pairs.jpg' },
    { src: P + 'p21-student-laptop.jpg' },
    { src: P + 'p06-tablet-study.jpg' },
    { src: P + 'p15-laptop-group.jpg' },
    { src: P + 'p22-writing-desk.jpg' },
    { src: P + 'p08-scan-corridor.jpg' },
    { src: P + 'p14-scan-qr.jpg' },
    { src: P + 'p19-scan-hall.jpg' },
    { src: P + 'p20-exit-sign.jpg' }
  ];

  var GALLERY_STEP = 8;      // 「載入更多」每次增加的數量
  var galleryShown = 8;      // 目前顯示的相片數

  /* ==========================================================
     工具
     ========================================================== */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var ICON_ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>';

  /* ==========================================================
     1. 頂部導覽
     ========================================================== */
  function initNav() {
    var toggle = $('#navToggle');
    var menu = $('#navMenu');

    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var open = menu.classList.toggle('is-open');
        toggle.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
      });

      // 點擊選單項目後收合
      $$('#navMenu a').forEach(function (a) {
        a.addEventListener('click', function () {
          menu.classList.remove('is-open');
          toggle.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });

      // 點擊選單外部收合
      document.addEventListener('click', function (e) {
        if (!menu.contains(e.target) && !toggle.contains(e.target)) {
          menu.classList.remove('is-open');
          toggle.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });

      // 視窗放大時復原
      window.addEventListener('resize', function () {
        if (window.innerWidth > 780) {
          menu.classList.remove('is-open');
          toggle.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // 滾動陰影
    var header = $('.header');
    var toTop = $('#toTop');
    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle('is-stuck', y > 10);
      if (toTop) toTop.classList.toggle('is-show', y > 460);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (toTop) {
      toTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // 導覽高亮（捲動監聽）
    var links = $$('#navMenu a');
    var sections = links
      .map(function (a) {
        var id = a.getAttribute('href');
        return id && id.charAt(0) === '#' ? document.querySelector(id) : null;
      })
      .filter(Boolean);

    if (sections.length && 'IntersectionObserver' in window) {
      var navObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = '#' + en.target.id;
          links.forEach(function (a) {
            a.classList.toggle('is-active', a.getAttribute('href') === id);
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      sections.forEach(function (s) { navObs.observe(s); });
    }
  }

  /* ==========================================================
     2. 首頁輪播
     ========================================================== */
  function initHero() {
    var track = $('#heroTrack');
    if (!track) return;

    var slides = $$('.hero__slide', track);
    var dotsBox = $('#heroDots');
    var prev = $('#heroPrev');
    var next = $('#heroNext');
    var index = 0;
    var timer = null;
    var DURATION = 5600;

    // 建立圓點
    var dots = slides.map(function (_, i) {
      var b = document.createElement('button');
      b.className = 'hero__dot' + (i === 0 ? ' is-active' : '');
      b.setAttribute('aria-label', '前往第 ' + (i + 1) + ' 張');
      b.addEventListener('click', function () { goTo(i); restart(); });
      dotsBox.appendChild(b);
      return b;
    });

    function goTo(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === index); });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === index); });
    }

    function start() { timer = setInterval(function () { goTo(index + 1); }, DURATION); }
    function restart() { clearInterval(timer); start(); }

    if (prev) prev.addEventListener('click', function () { goTo(index - 1); restart(); });
    if (next) next.addEventListener('click', function () { goTo(index + 1); restart(); });

    // 滑鼠移入暫停
    var hero = $('#hero');
    if (hero) {
      hero.addEventListener('mouseenter', function () { clearInterval(timer); });
      hero.addEventListener('mouseleave', start);
    }

    // 觸控滑動
    var startX = 0, startY = 0, deltaX = 0, deltaY = 0;
    track.addEventListener('touchstart', function (e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      deltaX = 0;
      deltaY = 0;
      clearInterval(timer);
    }, { passive: true });

    track.addEventListener('touchmove', function (e) {
      deltaX = e.touches[0].clientX - startX;
      deltaY = e.touches[0].clientY - startY;
    }, { passive: true });

    track.addEventListener('touchend', function () {
      // 只有水平位移明顯大於垂直位移時才切換幻燈片
      if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
        goTo(index + (deltaX < 0 ? 1 : -1));
      }
      start();
    });

    // 鍵盤操作
    document.addEventListener('keydown', function (e) {
      if (!hero) return;
      if (e.key === 'ArrowLeft')  { goTo(index - 1); restart(); }
      if (e.key === 'ArrowRight') { goTo(index + 1); restart(); }
    });

    start();
  }

  /* ==========================================================
     3. 活動影片（單一影片播放器）
     ========================================================== */
  function initFeatureVideo() {
    var wrap = $('#featurePlay');
    var video = $('#featureVideo');
    if (!wrap || !video) return;

    function syncState() {
      wrap.classList.toggle('is-playing', !video.paused);
    }

    wrap.addEventListener('click', function () {
      if (video.paused) {
        var p = video.play();
        // 部分瀏覽器 play() 回傳 Promise，失敗時靜默處理
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } else {
        video.pause();
      }
    });

    video.addEventListener('play', syncState);
    video.addEventListener('pause', syncState);
    video.addEventListener('ended', syncState);

    // 播放時不使用預覽遮罩，避免擋住原生控制列
    video.addEventListener('play', function () { video.setAttribute('controls', 'controls'); });
  }

  /* ==========================================================
     4. 相片圖集 + 燈箱
     ========================================================== */
  function initGallery() {
    var grid = $('#galleryGrid');
    if (!grid) return;

    var moreBtn = $('#galMore');

    function card(p, i) {
      var sizeCls = p.size ? ' gitem--' + p.size : '';
      return '' +
        '<button class="gitem' + sizeCls + ' reveal" data-i="' + i + '" style="transition-delay:' + (i % 8) * 60 + 'ms" aria-label="放大檢視第 ' + (i + 1) + ' 張相片">' +
          '<img src="' + esc(p.src) + '" alt="" loading="lazy">' +
          '<span class="gitem__zoom">' + ICON_ZOOM + '</span>' +
        '</button>';
    }

    function draw() {
      var visible = PHOTOS.slice(0, galleryShown);
      grid.innerHTML = visible.map(card).join('');
      observeReveal(grid);

      if (moreBtn) {
        if (galleryShown >= PHOTOS.length) {
          moreBtn.style.display = 'none';
        } else {
          moreBtn.style.display = '';
          moreBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="m5 12 7 7 7-7"/></svg>載入更多相片（尚餘 ' + (PHOTOS.length - galleryShown) + ' 張）';
        }
      }
    }

    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        galleryShown = Math.min(galleryShown + GALLERY_STEP, PHOTOS.length);
        draw();
      });
    }

    draw();

    /* ---- 燈箱 ---- */
    var lb = $('#lightbox');
    var lbImg = $('#lbImg');
    var lbCap = $('#lbCap');
    var lbPrev = $('#lbPrev');
    var lbNext = $('#lbNext');
    var lbClose = $('#lbClose');
    var idx = 0;

    function show(i) {
      idx = (i + PHOTOS.length) % PHOTOS.length;
      lbImg.src = PHOTOS[idx].src;
      lbImg.alt = '';
      lbCap.textContent = (idx + 1) + ' / ' + PHOTOS.length;
    }

    function openLb(i) {
      show(i);
      lb.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeLb() {
      lb.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    grid.addEventListener('click', function (e) {
      var item = e.target.closest('.gitem');
      if (!item) return;
      openLb(parseInt(item.getAttribute('data-i'), 10));
    });

    if (lbPrev) lbPrev.addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
    if (lbNext) lbNext.addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
    if (lbClose) lbClose.addEventListener('click', closeLb);
    if (lb) {
      lb.addEventListener('click', function (e) {
        if (e.target === lb) closeLb();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });

    // 觸控滑動切換
    var sx = 0;
    lbImg.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lbImg.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    });
  }

  /* ==========================================================
     5. 進場動畫
     ========================================================== */
  var revealObserver = null;

  function observeReveal(scope) {
    var nodes = $$('.reveal:not(.is-in)', scope || document);
    if (!nodes.length) return;

    if (!('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('is-in'); });
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            revealObserver.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    }

    nodes.forEach(function (n) { revealObserver.observe(n); });
  }

  /* ==========================================================
     啟動
     ========================================================== */
  document.addEventListener('DOMContentLoaded', function () {
    initNav();
    initHero();
    initFeatureVideo();
    initGallery();
    observeReveal(document);
  });

})();
