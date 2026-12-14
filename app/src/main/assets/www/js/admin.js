/* ASEEL EC — لوحة الإدارة */
(function (window) {
  'use strict';
  var A = window.A;
  var AD = (A.admin = A.admin || {});
  A.actions = A.actions || {};
  A.forms = A.forms || {};

  /* ---------- حالة الجلسة ---------- */
  function isAuthed() {
    try { return window.sessionStorage.getItem('aseel.admin') === '1'; } catch (e) { return !!AD._authed; }
  }
  function setAuthed(v) {
    AD._authed = v;
    try {
      if (v) window.sessionStorage.setItem('aseel.admin', '1');
      else window.sessionStorage.removeItem('aseel.admin');
    } catch (e) {}
  }

  /* ---------- مخططات المحتوى ---------- */
  function gameOpts() {
    return A.arr(A.db().games).map(function (g) { return { v: g.id, l: g.name }; });
  }
  function teamOpts() {
    return A.arr(A.db().teams).map(function (t) { return { v: t.id, l: t.name + ' — ' + A.gameName(t.gameId) }; });
  }
  function playerOpts() {
    return A.arr(A.db().players).map(function (p) { return { v: p.id, l: p.fullName }; });
  }
  function tourOpts() {
    return [{ v: '', l: '— بدون بطولة —' }].concat(A.arr(A.db().tournaments).map(function (t) { return { v: t.id, l: t.name }; }));
  }

  var COLLS = {
    posts: {
      label: 'الأخبار',
      add: 'خبر / إعلان جديد',
      title: function (p) { return p.title || '(بلا عنوان)'; },
      sub: function (p) { return [p.category, A.fmtDate(p.date)].filter(Boolean).join(' · '); },
      fields: [
        { k: 'title', l: 'العنوان', t: 'text', req: true },
        { k: 'category', l: 'التصنيف', t: 'select', opts: function () { return A.CATEGORIES; } },
        { k: 'date', l: 'تاريخ النشر', t: 'date' },
        { k: 'image', l: 'صورة', t: 'image' },
        { k: 'pinned', l: 'تثبيت في الرئيسية', t: 'bool' },
        { k: 'body', l: 'النص', t: 'textarea', req: true }
      ]
    },
    games: {
      label: 'الألعاب',
      add: 'لعبة جديدة',
      title: function (g) { return g.name || '(بلا اسم)'; },
      sub: function (g) { return 'الترتيب: ' + (g.order || ''); },
      fields: [
        { k: 'name', l: 'اسم اللعبة', t: 'text', req: true },
        { k: 'order', l: 'الترتيب', t: 'number' }
      ]
    },
    teams: {
      label: 'الفرق',
      add: 'فريق جديد',
      title: function (t) { return t.name || '(بلا اسم)'; },
      sub: function (t) { return A.gameName(t.gameId) || ''; },
      fields: [
        { k: 'name', l: 'اسم الفريق', t: 'text', req: true },
        { k: 'gameId', l: 'اللعبة', t: 'select', opts: gameOpts, req: true },
        { k: 'image', l: 'صورة الفريق', t: 'image' },
        { k: 'captainId', l: 'القائد', t: 'select', opts: playerOpts },
        { k: 'description', l: 'وصف', t: 'textarea' }
      ]
    },
    players: {
      label: 'اللاعبون',
      add: 'لاعب جديد',
      title: function (p) { return p.fullName || '(بلا اسم)'; },
      sub: function (p) { return [A.gameName(p.gameId), p.role].filter(Boolean).join(' · '); },
      fields: [
        { k: 'fullName', l: 'الاسم الكامل', t: 'text', req: true },
        { k: 'ign', l: 'اسم اللاعب داخل اللعبة', t: 'text' },
        { k: 'photo', l: 'الصورة', t: 'image' },
        { k: 'gameId', l: 'اللعبة', t: 'select', opts: gameOpts },
        { k: 'teamId', l: 'الفريق', t: 'select', opts: teamOpts },
        { k: 'role', l: 'الدور', t: 'text' },
        { k: 'joinDate', l: 'تاريخ الانضمام', t: 'date' },
        { k: 'featured', l: 'لاعب مميز في الرئيسية', t: 'bool' },
        { k: 'stats', l: 'الإحصائيات', t: 'stats', hint: 'سطر لكل إحصائية بالشكل: الاسم: الرقم' }
      ]
    },
    tournaments: {
      label: 'البطولات',
      add: 'بطولة جديدة',
      title: function (t) { return t.name || '(بلا اسم)'; },
      sub: function (t) { return [A.gameName(t.gameId), A.T_LABEL[t.status]].filter(Boolean).join(' · '); },
      fields: [
        { k: 'name', l: 'اسم البطولة', t: 'text', req: true },
        { k: 'gameId', l: 'اللعبة', t: 'select', opts: gameOpts },
        { k: 'status', l: 'الحالة', t: 'select', opts: [{ v: 'upcoming', l: 'قادمة' }, { v: 'ongoing', l: 'جارية' }, { v: 'finished', l: 'منتهية' }] },
        { k: 'startDate', l: 'تاريخ البداية', t: 'date' },
        { k: 'endDate', l: 'تاريخ النهاية', t: 'date' },
        { k: 'format', l: 'نظام البطولة', t: 'text' },
        { k: 'description', l: 'وصف', t: 'textarea' },
        { k: 'standings', l: 'الترتيب', t: 'standings', hint: 'سطر لكل فريق: الاسم | لعب | فاز | تعادل | خسر | له | عليه' }
      ]
    },
    matches: {
      label: 'المباريات',
      add: 'مباراة جديدة',
      title: function (m) { return A.teamName(m.homeTeamId) + ' ضد ' + A.teamName(m.awayTeamId); },
      sub: function (m) { return [A.fmtDateTime(m.datetime), A.T_LABEL[m.status]].filter(Boolean).join(' · '); },
      fields: [
        { k: 'gameId', l: 'اللعبة', t: 'select', opts: gameOpts },
        { k: 'tournamentId', l: 'البطولة', t: 'select', opts: tourOpts },
        { k: 'homeTeamId', l: 'الفريق الأول', t: 'select', opts: teamOpts, req: true },
        { k: 'awayTeamId', l: 'الفريق الثاني', t: 'select', opts: teamOpts, req: true },
        { k: 'datetime', l: 'التاريخ والوقت', t: 'datetime' },
        { k: 'status', l: 'الحالة', t: 'select', opts: [{ v: 'upcoming', l: 'قادمة' }, { v: 'ongoing', l: 'جارية' }, { v: 'finished', l: 'منتهية' }] },
        { k: 'scoreHome', l: 'نتيجة الأول', t: 'number' },
        { k: 'scoreAway', l: 'نتيجة الثاني', t: 'number' },
        { k: 'venue', l: 'المكان / المنصة', t: 'text' },
        { k: 'competition', l: 'اسم المنافسة', t: 'text' }
      ]
    },
    achievements: {
      label: 'الإنجازات',
      add: 'إنجاز جديد',
      title: function (a) { return a.title || '(بلا عنوان)'; },
      sub: function (a) { return [a.type, A.fmtDate(a.date)].filter(Boolean).join(' · '); },
      fields: [
        { k: 'title', l: 'العنوان', t: 'text', req: true },
        { k: 'type', l: 'النوع', t: 'select', opts: function () { return A.ACH_TYPES; } },
        { k: 'date', l: 'التاريخ', t: 'date' },
        { k: 'playerId', l: 'لاعب (اختياري)', t: 'select', opts: playerOpts },
        { k: 'teamId', l: 'فريق (اختياري)', t: 'select', opts: teamOpts },
        { k: 'description', l: 'وصف', t: 'textarea' }
      ]
    },
    gallery: {
      label: 'المعرض',
      add: 'عنصر جديد',
      title: function (g) { return g.caption || (g.type === 'video' ? 'مقطع' : 'صورة'); },
      sub: function (g) { return g.type === 'video' ? 'فيديو' : 'صورة'; },
      fields: [
        { k: 'type', l: 'النوع', t: 'select', opts: [{ v: 'photo', l: 'صورة' }, { v: 'video', l: 'فيديو' }] },
        { k: 'src', l: 'الملف', t: 'media' },
        { k: 'caption', l: 'التعليق', t: 'text' }
      ]
    },
    hallOfFame: {
      label: 'قاعة المشاهير',
      add: 'اسم جديد',
      title: function (h) { return h.name || '(بلا اسم)'; },
      sub: function (h) { return [h.year, h.note].filter(Boolean).join(' · '); },
      fields: [
        { k: 'name', l: 'الاسم', t: 'text', req: true },
        { k: 'year', l: 'السنة', t: 'text' },
        { k: 'photo', l: 'الصورة', t: 'image' },
        { k: 'note', l: 'سبب التقدير', t: 'textarea' }
      ]
    },
    playerOfMonth: {
      label: 'لاعب الشهر',
      add: 'شهر جديد',
      title: function (p) { return p.month || '(بلا شهر)'; },
      sub: function (p) { var x = A.player(p.playerId); return x ? x.fullName : ''; },
      fields: [
        { k: 'month', l: 'الشهر', t: 'text', hint: 'مثال: ديسمبر 2026' },
        { k: 'playerId', l: 'اللاعب', t: 'select', opts: playerOpts, req: true },
        { k: 'note', l: 'ملاحظة', t: 'text' }
      ]
    }
  };

  var TABS = [
    { k: 'posts', l: 'الأخبار' },
    { k: 'games', l: 'الألعاب' },
    { k: 'teams', l: 'الفرق' },
    { k: 'players', l: 'اللاعبون' },
    { k: 'matches', l: 'المباريات' },
    { k: 'tournaments', l: 'البطولات' },
    { k: 'achievements', l: 'الإنجازات' },
    { k: 'applications', l: 'الطلبات' },
    { k: 'gallery', l: 'المعرض' },
    { k: 'hallOfFame', l: 'المشاهير' },
    { k: 'playerOfMonth', l: 'لاعب الشهر' },
    { k: 'settings', l: 'الإعدادات' },
    { k: 'tools', l: 'النسخ' }
  ];

  /* ---------- بناء الحقول ---------- */
  function normalizeOpts(o) {
    if (typeof o === 'function') o = o();
    return A.arr(o).map(function (x) {
      return typeof x === 'string' ? { v: x, l: x } : { v: String(x.v == null ? '' : x.v), l: String(x.l == null ? x.v : x.l) };
    });
  }

  function fieldHTML(f, value) {
    var v = value == null ? '' : value;
    var id = 'f_' + f.k;
    var out = '<div class="field"><label for="' + id + '">' + A.esc(f.l) + '</label>';
    if (f.t === 'text' || f.t === 'number' || f.t === 'date') {
      out += '<input class="input" id="' + id + '" name="' + f.k + '" type="' + (f.t === 'number' ? 'number' : f.t === 'date' ? 'date' : 'text') + '" value="' + A.esc(v) + '"' + (f.t === 'number' ? ' inputmode="numeric"' : '') + '/>';
    } else if (f.t === 'datetime') {
      var dv = String(v || '').slice(0, 16);
      out += '<input class="input" id="' + id + '" name="' + f.k + '" type="datetime-local" value="' + A.esc(dv) + '"/>';
    } else if (f.t === 'textarea') {
      out += '<textarea class="input" id="' + id + '" name="' + f.k + '">' + A.esc(v) + '</textarea>';
    } else if (f.t === 'bool') {
      out += '<label class="check"><input id="' + id + '" name="' + f.k + '" type="checkbox"' + (v ? ' checked' : '') + '/> نعم</label>';
    } else if (f.t === 'select') {
      var opts = normalizeOpts(f.opts || []);
      out += '<select class="input" id="' + id + '" name="' + f.k + '">';
      if (!f.req) out += '<option value="">— لا شيء —</option>';
      opts.forEach(function (o) {
        out += '<option value="' + A.esc(o.v) + '"' + (String(v) === o.v ? ' selected' : '') + '>' + A.esc(o.l) + '</option>';
      });
      out += '</select>';
    } else if (f.t === 'image') {
      out += '<input type="file" accept="image/*" data-img="' + f.k + '" style="margin-bottom:6px"/>' +
        '<input type="hidden" id="' + id + '" name="' + f.k + '" value="' + A.esc(v) + '"/>' +
        '<div class="img-prev-wrap">' + (v ? '<img class="img-prev" src="' + A.esc(v) + '" alt=""/>' : '') + '</div>' +
        '<div class="hint">تُضغط الصورة وتُحفظ داخل التطبيق.</div>';
    } else if (f.t === 'media') {
      out += '<input type="file" accept="image/*,video/*" data-media-pick="' + f.k + '" style="margin-bottom:6px"/>' +
        '<input type="hidden" id="' + id + '" name="' + f.k + '" value="' + A.esc(v) + '"/>' +
        '<div class="hint">صورة أو مقطع من الجهاز. تُحفظ المقاطع داخل مساحة التطبيق.</div>';
    } else if (f.t === 'stats') {
      var lines = '';
      if (v && typeof v === 'object') {
        lines = Object.keys(v).map(function (k) { return k + ': ' + v[k]; }).join('\n');
      }
      out += '<textarea class="input" id="' + id + '" name="' + f.k + '">' + A.esc(lines) + '</textarea>';
    } else if (f.t === 'standings') {
      var sl = '';
      if (Array.isArray(v)) {
        sl = v.map(function (s) {
          return [s.team || s.name, s.p, s.w, s.d, s.l, s.gf, s.ga].map(function (x) { return x == null ? '' : x; }).join(' | ');
        }).join('\n');
      }
      out += '<textarea class="input" id="' + id + '" name="' + f.k + '">' + A.esc(sl) + '</textarea>';
    }
    if (f.hint) out += '<div class="hint">' + A.esc(f.hint) + '</div>';
    out += '</div>';
    return out;
  }

  function formHTML(collKey, item) {
    var meta = COLLS[collKey];
    var data = item || {};
    var h = '<form data-form="admin:save" data-coll="' + collKey + '">';
    if (item && item.id) h += '<input type="hidden" name="__id" value="' + A.esc(item.id) + '"/>';
    meta.fields.forEach(function (f) { h += fieldHTML(f, data[f.k]); });
    h += '<div class="row-actions"><button class="btn" type="submit">حفظ</button>' +
      '<button class="btn ghost" type="button" data-act="close-modal">إلغاء</button></div></form>';
    return h;
  }

  /* ---------- الصفحة ---------- */
  AD.view = function (q) {
    if (!A.hasPasscode()) return setupScreen();
    if (!isAuthed()) return loginScreen();
    return panel(q);
  };

  function setupScreen() {
    return '<div class="page-head"><h1>لوحة الإدارة</h1><p>أول مرة: أنشئ رمز الدخول الخاص بالنادي.</p></div>' +
      '<section class="card"><form data-form="admin:setpass">' +
      '<div class="field"><label>رمز الدخول (4 أرقام أو أكثر)</label>' +
      '<input class="input" name="p1" type="password" inputmode="numeric" autocomplete="new-password"/></div>' +
      '<div class="field"><label>تأكيد الرمز</label>' +
      '<input class="input" name="p2" type="password" inputmode="numeric" autocomplete="new-password"/></div>' +
      '<div class="err" id="passErr" hidden></div>' +
      '<button class="btn block" type="submit">حفظ الرمز</button></form></section>' +
      '<section class="card"><p class="muted small">الرمز يُخزَّن مشفّراً (تجزئة SHA-256) داخل التطبيق. لا يمكن استعادته إن نسيته إلا بإعادة تعيين بيانات التطبيق.</p></section>';
  }

  function loginScreen() {
    return '<div class="page-head"><h1>لوحة الإدارة</h1><p>أدخل رمز الدخول.</p></div>' +
      '<section class="card"><form data-form="admin:login">' +
      '<div class="field"><label>رمز الدخول</label>' +
      '<input class="input" name="pass" type="password" inputmode="numeric" autocomplete="current-password"/></div>' +
      '<div class="err" id="loginErr" hidden></div>' +
      '<button class="btn block" type="submit">دخول</button></form></section>';
  }

  function panel(q) {
    var tab = q.tab || 'posts';
    var h = '<div class="page-head"><h1>لوحة الإدارة</h1><p>كل المحتوى يُدار من هنا دون تحديث التطبيق.</p></div>';
    h += '<div class="tabs">' + TABS.map(function (t) {
      return '<a class="tab' + (t.k === tab ? ' active' : '') + '" href="#/admin?tab=' + t.k + '">' + A.esc(t.l) + '</a>';
    }).join('') + '</div>';

    if (tab === 'applications') h += applicationsPanel();
    else if (tab === 'settings') h += settingsPanel();
    else if (tab === 'tools') h += toolsPanel();
    else h += listPanel(tab);

    h += '<section class="card"><button class="btn ghost block" data-act="admin:logout">خروج من لوحة الإدارة</button></section>';
    return h;
  }

  function listPanel(collKey) {
    var meta = COLLS[collKey];
    if (!meta) return '<section class="card"><div class="empty">قسم غير معروف</div></section>';
    var list = A.arr(A.db()[collKey]);
    var h = '<section class="card">' +
      '<div class="card-head"><h2>' + A.esc(meta.label) + ' (' + list.length + ')</h2>' +
      '<button class="btn sm" data-act="admin:add" data-coll="' + collKey + '">+ ' + A.esc(meta.add) + '</button></div>';
    if (!list.length) h += '<div class="empty">' + A.NO_DATA + '</div>';
    else {
      h += list.map(function (item) {
        return '<div class="admin-item"><div class="grow">' +
          '<p class="item-title">' + A.esc(meta.title(item)) + '</p>' +
          '<p class="item-sub">' + A.esc(meta.sub ? meta.sub(item) : '') + '</p></div>' +
          '<div class="admin-tools">' +
          '<button class="mini" data-act="admin:edit" data-coll="' + collKey + '" data-id="' + A.esc(item.id) + '">تعديل</button>' +
          '<button class="mini del" data-act="admin:del" data-coll="' + collKey + '" data-id="' + A.esc(item.id) + '">حذف</button>' +
          '</div></div>';
      }).join('');
    }
    h += '</section>';
    return h;
  }

  function applicationsPanel() {
    var list = A.arr(A.db().applications).slice();
    var pending = list.filter(function (a) { return a.status === 'pending'; });
    var h = '<section class="card"><div class="card-head"><h2>طلبات الانضمام (' + pending.length + ' جديد)</h2></div>';
    if (!list.length) h += '<div class="empty">' + A.NO_DATA + '</div>';
    else {
      h += list.map(function (a) {
        var badge = a.status === 'accepted' ? '<span class="badge">مقبول</span>' :
          a.status === 'rejected' ? '<span class="badge red">مرفوض</span>' : '<span class="badge gray">قيد المراجعة</span>';
        return '<div class="admin-item"><div class="grow">' +
          '<p class="item-title">' + A.esc(a.fullName) + ' ' + badge + '</p>' +
          '<p class="item-sub">' + A.esc([a.game, a.ign ? '@' + a.ign : '', a.age ? a.age + ' سنة' : '', a.country, a.level].filter(Boolean).join(' · ')) + '</p>' +
          '<p class="item-sub">' + A.esc(a.contact) + ' · ' + A.esc(A.fmtDate(a.createdAt)) + (a.emailed ? ' · أُرسل بالبريد' : ' · لم يُرسل بالبريد') + '</p>' +
          (a.notes ? '<p class="item-sub">' + A.esc(a.notes) + '</p>' : '') +
          '</div><div class="admin-tools">' +
          (a.status === 'pending' ? '<button class="mini ok" data-act="admin:app-accept" data-id="' + A.esc(a.id) + '">قبول</button>' +
            '<button class="mini del" data-act="admin:app-reject" data-id="' + A.esc(a.id) + '">رفض</button>' : '') +
          '<button class="mini del" data-act="admin:del" data-coll="applications" data-id="' + A.esc(a.id) + '">حذف</button>' +
          '</div></div>';
      }).join('');
    }
    h += '</section>';
    return h;
  }

  function settingsPanel() {
    var s = A.db().settings;
    var h = '<section class="card"><div class="card-head"><h2>الإعدادات</h2></div>' +
      '<form data-form="admin:settings">' +
      '<div class="field"><label>حساب إنستغرام</label><input class="input" name="instagram" value="' + A.esc(s.instagram || '') + '"/></div>' +
      '<div class="field"><label>رابط نموذج الانضمام (Formspree)</label><input class="input" name="formspree" value="' + A.esc(s.formspree || '') + '"/>' +
      '<div class="hint">يُرسل كل طلب انضمام إلى هذا الرابط حتى يصل النادي بالبريد.</div></div>' +
      '<div class="field"><label>اللاعب المميز في الرئيسية</label><select class="input" name="featuredPlayerId">' +
      '<option value="">— لا شيء —</option>' +
      A.arr(A.db().players).map(function (p) {
        return '<option value="' + A.esc(p.id) + '"' + (s.featuredPlayerId === p.id ? ' selected' : '') + '>' + A.esc(p.fullName) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>نبذة عن النادي</label><textarea class="input" name="aboutIntro">' + A.esc(s.aboutIntro || '') + '</textarea></div>' +
      '<div class="field"><label>الرؤية</label><textarea class="input" name="vision">' + A.esc(s.vision || '') + '</textarea></div>' +
      '<div class="field"><label>المهمة</label><textarea class="input" name="mission">' + A.esc(s.mission || '') + '</textarea></div>' +
      '<div class="field"><label>الأهداف</label><textarea class="input" name="goals">' + A.esc(s.goals || '') + '</textarea></div>' +
      '<button class="btn block" type="submit">حفظ الإعدادات</button></form></section>';

    h += '<section class="card"><div class="card-head"><h2>الرمز</h2></div>' +
      '<form data-form="admin:setpass">' +
      '<div class="field"><label>رمز جديد</label><input class="input" name="p1" type="password" inputmode="numeric"/></div>' +
      '<div class="field"><label>تأكيد الرمز</label><input class="input" name="p2" type="password" inputmode="numeric"/></div>' +
      '<button class="btn soft block" type="submit">تغيير الرمز</button></form></section>';
    return h;
  }

  function toolsPanel() {
    return '<section class="card"><div class="card-head"><h2>نسخة احتياطية</h2></div>' +
      '<p class="muted small">كل البيانات تُحفظ على هذا الجهاز. صدّر نسخة بشكل دوري، واستوردها عند تغيير الجهاز.</p>' +
      '<div class="row-actions"><button class="btn" data-act="admin:export">تصدير نسخة JSON</button></div>' +
      '<div class="field" style="margin-top:14px"><label>استيراد نسخة</label>' +
      '<input type="file" accept="application/json,.json" data-import="1"/></div>' +
      '</section>' +
      '<section class="card"><div class="card-head"><h2>إعادة تعيين</h2></div>' +
      '<p class="muted small">يمسح كل المحتوى المحلي في التطبيق. لا يمكن التراجع.</p>' +
      '<div class="row-actions"><button class="btn danger" data-act="admin:reset">حذف كل البيانات</button></div></section>';
  }

  /* ---------- العمليات ---------- */
  A.actions['admin:add'] = function (el) {
    var coll = el.getAttribute('data-coll');
    A.openModal('إضافة — ' + COLLS[coll].label, formHTML(coll, null));
  };

  A.actions['admin:edit'] = function (el) {
    var coll = el.getAttribute('data-coll');
    var item = A.find(coll, el.getAttribute('data-id'));
    if (!item) return;
    A.openModal('تعديل — ' + COLLS[coll].label, formHTML(coll, item));
  };

  A.actions['admin:del'] = function (el) {
    var coll = el.getAttribute('data-coll');
    var id = el.getAttribute('data-id');
    A.confirm('حذف هذا العنصر نهائياً؟', function () {
      if (coll === 'gallery') {
        var g = A.find('gallery', id);
        if (g && g.type === 'video' && String(g.src).indexOf('idb:') === 0) A.mediaDel(String(g.src).slice(4));
      }
      A.remove(coll, id);
      A.toast('تم الحذف');
      A.rerender();
    });
  };

  A.actions['admin:app-accept'] = function (el) {
    var app = A.find('applications', el.getAttribute('data-id'));
    if (!app) return;
    app.status = 'accepted';
    var gameMatch = A.arr(A.db().games).filter(function (g) { return g.name === app.game; })[0];
    var d = A.db();
    d.players.unshift({
      id: A.uid('pl'),
      fullName: app.fullName,
      ign: app.ign,
      gameId: gameMatch ? gameMatch.id : '',
      teamId: '',
      role: '',
      joinDate: A.today(),
      photo: '',
      stats: {},
      createdAt: A.now(),
      fromApplication: app.id
    });
    A.save();
    A.toast('تم القبول وإضافة اللاعب');
    A.rerender();
  };

  A.actions['admin:app-reject'] = function (el) {
    var app = A.find('applications', el.getAttribute('data-id'));
    if (!app) return;
    app.status = 'rejected';
    A.save();
    A.toast('تم الرفض');
    A.rerender();
  };

  A.actions['admin:logout'] = function () {
    setAuthed(false);
    A.toast('تم الخروج');
    A.rerender();
  };

  A.actions['admin:export'] = function () { A.exportJSON(); };

  A.actions['admin:reset'] = function () {
    A.confirm('سيتم حذف كل المحتوى المحلي. متابعة؟', function () {
      A.resetDB();
      A.toast('تمت إعادة التعيين');
      A.rerender();
    });
  };

  A.forms['admin:setpass'] = function (form) {
    var p1 = A.trim(form.elements.p1.value);
    var p2 = A.trim(form.elements.p2.value);
    var err = document.getElementById('passErr');
    if (p1.length < 4) { if (err) { err.hidden = false; err.textContent = 'الرمز 4 خانات على الأقل'; } return; }
    if (p1 !== p2) { if (err) { err.hidden = false; err.textContent = 'الرمزان غير متطابقين'; } return; }
    A.setPasscode(p1).then(function () {
      setAuthed(true);
      A.toast('تم حفظ الرمز');
      A.rerender();
    });
  };

  A.forms['admin:login'] = function (form) {
    var pass = A.trim(form.elements.pass.value);
    A.checkPasscode(pass).then(function (ok) {
      if (ok) { setAuthed(true); A.rerender(); }
      else {
        var err = document.getElementById('loginErr');
        if (err) { err.hidden = false; err.textContent = 'رمز غير صحيح'; }
      }
    });
  };

  A.forms['admin:save'] = function (form) {
    var collKey = form.getAttribute('data-coll');
    var meta = COLLS[collKey];
    var data = {};
    var missing = null;

    meta.fields.forEach(function (f) {
      var el = form.elements[f.k];
      if (!el) return;
      var val;
      if (f.t === 'bool') val = !!el.checked;
      else if (f.t === 'stats') {
        var o = {};
        String(el.value || '').split('\n').forEach(function (line) {
          var i = line.indexOf(':');
          if (i > 0) {
            var k = line.slice(0, i).trim();
            var v = line.slice(i + 1).trim();
            if (k) o[k] = v;
          }
        });
        val = o;
      } else if (f.t === 'standings') {
        var rows = [];
        String(el.value || '').split('\n').forEach(function (line) {
          var parts = line.split('|').map(function (x) { return x.trim(); });
          if (!parts[0]) return;
          rows.push({ team: parts[0], p: parts[1] || 0, w: parts[2] || 0, d: parts[3] || 0, l: parts[4] || 0, gf: parts[5] || 0, ga: parts[6] || 0 });
        });
        val = rows;
      } else {
        val = A.trim(el.value);
      }
      if (f.req && (val === '' || val == null)) missing = f.l;
      data[f.k] = val;
    });

    if (missing) { A.toast('الحقل مطلوب: ' + missing); return; }

    var d = A.db();
    var list = d[collKey];
    var idEl = form.elements['__id'];
    var id = idEl ? idEl.value : '';
    if (id) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) { list[i] = Object.assign({}, list[i], data); break; }
      }
    } else {
      data.id = A.uid(collKey);
      data.createdAt = A.now();
      list.unshift(data);
    }
    if (A.save()) {
      A.closeModal();
      A.toast('تم الحفظ');
      A.syncReminders();
      A.rerender();
    }
  };

  A.forms['admin:settings'] = function (form) {
    var s = A.db().settings;
    ['instagram', 'formspree', 'featuredPlayerId', 'aboutIntro', 'vision', 'mission', 'goals'].forEach(function (k) {
      if (form.elements[k]) s[k] = A.trim(form.elements[k].value);
    });
    A.save();
    A.toast('تم حفظ الإعدادات');
    A.rerender();
  };

  AD._formHTML = formHTML; /* للاختبار الآلي فقط */

  /* ---------- اختيار الصور والفيديو ---------- */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var form = (t.closest ? t.closest('form') : null) || t.parentNode;

    var imgKey = t.getAttribute('data-img');
    if (imgKey && t.files && t.files[0]) {
      A.readImageFile(t.files[0], 1280).then(function (dataUrl) {
        var hidden = form.querySelector('input[name="' + imgKey + '"]');
        var wrap = form.querySelector('.img-prev-wrap');
        if (hidden) hidden.value = dataUrl;
        if (wrap) wrap.innerHTML = '<img class="img-prev" src="' + dataUrl + '" alt=""/>';
        A.toast('تم اختيار الصورة');
      });
      return;
    }

    var mediaKey = t.getAttribute('data-media-pick');
    if (mediaKey && t.files && t.files[0]) {
      var file = t.files[0];
      var hidden2 = form.querySelector('input[name="' + mediaKey + '"]');
      var isVideo = file.type.indexOf('video') === 0;
      if (!isVideo) {
        A.readImageFile(file, 1280).then(function (dataUrl) {
          if (hidden2) hidden2.value = dataUrl;
          A.toast('تم اختيار الصورة');
        });
        return;
      }
      var key = A.uid('vid');
      A.mediaPut(key, file).then(function () {
        if (hidden2) hidden2.value = 'idb:' + key;
        var sel = form.querySelector('select[name="type"]');
        if (sel) sel.value = 'video';
        A.toast('تم حفظ المقطع على الجهاز');
      }).catch(function () { A.toast('تعذر حفظ المقطع'); });
      return;
    }

    if (t.getAttribute('data-import')) {
      if (!t.files || !t.files[0]) return;
      A.readTextFile(t.files[0]).then(function (text) {
        if (A.importJSONText(text)) {
          A.toast('تم استيراد النسخة');
          A.rerender();
        }
      });
    }
  });

})(window);
