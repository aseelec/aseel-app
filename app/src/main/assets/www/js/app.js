/* ASEEL EC — الهيكل، التنقل، الأحداث */
(function (window, document) {
  'use strict';
  var A = window.A;

  A.actions = A.actions || {};
  A.forms = A.forms || {};

  /* ---------- أدوات مساعدة ---------- */
  function $(id) { return document.getElementById(id); }

  A.go = function (hash) {
    if (window.location.hash === hash) render();
    else window.location.hash = hash;
  };

  A.rerender = function (keepScroll) {
    var y = window.scrollY || 0;
    render();
    if (keepScroll) window.scrollTo(0, y);
  };

  /* ---------- نوافذ ---------- */
  A.openModal = function (title, inner, onMount) {
    var root = $('modalRoot');
    root.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h2>' + A.esc(title) + '</h2>' +
      '<button type="button" class="icon-btn" data-act="close-modal" aria-label="إغلاق">✕</button></div>' +
      inner + '</div>';
    root.hidden = false;
    root.onclick = function (ev) { if (ev.target === root) A.closeModal(); };
    if (onMount) onMount(root);
  };

  A.closeModal = function () {
    var root = $('modalRoot');
    if (!root) return;
    root.hidden = true;
    root.innerHTML = '';
  };

  A.confirm = function (message, onYes) {
    A.openModal('تأكيد', '<p>' + A.esc(message) + '</p>' +
      '<div class="row-actions"><button type="button" class="btn danger" id="confirmYes">تأكيد</button>' +
      '<button type="button" class="btn ghost" data-act="close-modal">إلغاء</button></div>', function (root) {
        var btn = root.querySelector('#confirmYes');
        if (btn) btn.onclick = function () { A.closeModal(); onYes(); };
      });
  };

  /* ---------- القائمة ---------- */
  var NAV = [
    ['#/home', 'الرئيسية'],
    ['#/teams', 'الفرق'],
    ['#/players', 'اللاعبون'],
    ['#/news', 'الأخبار والإعلانات'],
    ['#/matches', 'البطولات والمباريات'],
    ['#/achievements', 'الإنجازات'],
    ['#/hof', 'قاعة المشاهير'],
    ['#/gallery', 'معرض النادي'],
    ['#/join', 'الانضمام للنادي'],
    ['#/about', 'عن النادي'],
    ['#/search', 'بحث']
  ];

  function buildDrawer() {
    var h = '<div class="drawer-head"><img class="brand-logo" src="img/logo-plate.png" alt="ASEEL EC"/>' +
      '<button type="button" class="icon-btn" data-act="drawer-close" aria-label="إغلاق">✕</button></div>';
    h += NAV.map(function (n) {
      return '<a class="drawer-link" data-nav="' + n[0] + '" href="' + n[0] + '">' + A.esc(n[1]) + '</a>';
    }).join('');
    h += '<div class="drawer-sep"></div>';
    h += '<a class="drawer-link" data-nav="#/admin" href="#/admin">لوحة الإدارة</a>';
    h += '<div class="drawer-tag">' + A.esc(A.CLUB.name) + '</div>';
    $('drawer').innerHTML = h;
  }

  function openDrawer() {
    $('drawer').hidden = false;
    $('scrim').hidden = false;
  }
  function closeDrawer() {
    if ($('drawer') && !$('drawer').hidden) {
      $('drawer').hidden = true;
      $('scrim').hidden = true;
    }
  }

  function markActive(name) {
    var links = document.querySelectorAll('#drawer [data-nav]');
    Array.prototype.forEach.call(links, function (a) {
      var target = a.getAttribute('data-nav').replace('#/', '').split('/')[0];
      if (target === name) a.classList.add('active');
      else a.classList.remove('active');
    });
  }

  /* ---------- التوجيه ---------- */
  function parseHash() {
    var raw = String(window.location.hash || '').replace(/^#\/?/, '');
    var qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var qs = qi >= 0 ? raw.slice(qi + 1) : '';
    var q = {};
    qs.split('&').forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf('=');
      var k = decodeURIComponent(i < 0 ? pair : pair.slice(0, i));
      var v = decodeURIComponent(i < 0 ? '' : pair.slice(i + 1));
      if (k) q[k] = v;
    });
    var seg = path.split('/').filter(function (s) { return s !== ''; });
    return { seg: seg, q: q };
  }

  function render() {
    var r = parseHash();
    var name = r.seg[0] || 'home';
    var html;

    switch (name) {
      case 'home': html = A.views.home(); break;
      case 'teams': html = r.seg[1] ? A.views.game(r.seg[1]) : A.views.teams(); break;
      case 'players': html = r.seg[1] ? A.views.player(r.seg[1]) : A.views.players(r.q); break;
      case 'news': html = A.views.news(r.q); break;
      case 'post': html = A.views.post(r.seg[1]); break;
      case 'matches': html = A.views.matches(r.q); break;
      case 'tournament': html = A.views.tournament(r.seg[1]); break;
      case 'achievements': html = A.views.achievements(); break;
      case 'hof': html = A.views.hof(); break;
      case 'gallery': html = A.views.gallery(); break;
      case 'join': html = (r.q.ok && A._joinResult) ? A.views.joinSuccess(A._joinResult) : A.views.join(); break;
      case 'about': html = A.views.about(); break;
      case 'search': html = A.views.search(r.q); break;
      case 'admin': html = A.admin.view(r.q); break;
      default: html = A.views.notFound();
    }

    $('view').innerHTML = html;
    A.hydrateMedia($('view'));
    markActive(name);
    closeDrawer();
    window.scrollTo(0, 0);
  }

  /* ---------- أزرار عامة ---------- */
  A.actions['drawer'] = function () { openDrawer(); };
  A.actions['drawer-close'] = function () { closeDrawer(); };
  A.actions['close-modal'] = function () { A.closeModal(); };

  A.actions['instagram'] = function (el, ev) {
    if (ev) ev.preventDefault();
    A.openUrl(A.instagramUrl());
  };

  A.actions['bell'] = function (el) {
    var id = el.getAttribute('data-id');
    var on = A.toggleReminder(id);
    A.toast(on ? 'سيصلك تذكير قبل ساعة من المباراة' : 'تم إلغاء التذكير');
    A.rerender(true);
  };

  /* ---------- النماذج ---------- */
  A.forms['join'] = function (form) {
    var data = {};
    ['fullName', 'age', 'country', 'contact', 'game', 'ign', 'level', 'notes'].forEach(function (k) {
      data[k] = form.elements[k] ? A.trim(form.elements[k].value) : '';
    });
    var missing = [];
    if (!data.fullName) missing.push('الاسم الكامل');
    if (!data.age || A.num(data.age) < 8 || A.num(data.age) > 80) missing.push('عمر صحيح (8-80)');
    if (!data.country) missing.push('الدولة');
    if (!data.contact) missing.push('وسيلة التواصل');
    if (!data.ign) missing.push('اسم اللاعب داخل اللعبة');
    var err = $('joinErr');
    if (missing.length) {
      if (err) { err.hidden = false; err.textContent = 'يرجى إكمال: ' + missing.join('، '); }
      return;
    }
    if (err) err.hidden = true;
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'جارٍ الإرسال...'; }

    A.submitApplication(data).then(function (app) {
      A._joinResult = app;
      A.go('#/join?ok=1');
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.textContent = 'إرسال الطلب'; }
      A.toast('تعذر إرسال الطلب، حاول مرة أخرى');
    });
  };

  A.forms['search'] = function (form) {
    var q = A.trim(form.elements.q ? form.elements.q.value : '');
    A.go('#/search?q=' + encodeURIComponent(q));
  };

  /* ---------- التفويض العام للأحداث ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (A.actions[act]) {
      if (el.tagName === 'A' || el.tagName === 'BUTTON') e.preventDefault();
      A.actions[act](el, e);
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target && e.target.closest ? e.target.closest('form[data-form]') : null;
    if (!form) return;
    e.preventDefault();
    var key = form.getAttribute('data-form');
    if (A.forms[key]) A.forms[key](form);
  });

  /* ---------- زر الرجوع في أندرويد ---------- */
  window.__aseelBack = function () {
    var modal = $('modalRoot');
    if (modal && !modal.hidden) { A.closeModal(); return true; }
    var drawer = $('drawer');
    if (drawer && !drawer.hidden) { closeDrawer(); return true; }
    return false;
  };

  /* ---------- الإقلاع ---------- */
  function init() {
    var yearEl = $('year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    buildDrawer();
    window.addEventListener('hashchange', render);
    if (!window.location.hash) {
      try { window.location.replace('#/home'); } catch (e) { window.location.hash = '#/home'; }
    }
    render();
    A.syncReminders();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})(window, document);
