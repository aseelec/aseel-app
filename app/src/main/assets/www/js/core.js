/* ASEEL EC — النواة: البيانات، التخزين، الأدوات المشتركة */
(function (window, document) {
  'use strict';
  var A = (window.A = window.A || {});

  /* ---------- ثوابت النادي (حقائق فقط) ---------- */
  A.CLUB = {
    name: 'نادي أصيل للرياضات الإلكترونية',
    latin: 'ASEEL EC',
    founder: 'همام علي حماد بله',
    founded: '2026-11-23',
    instagram: 'aseel_ec',
    formspree: 'https://formspree.io/f/xljbonwo'
  };
  A.NO_DATA = 'لا توجد بيانات بعد';
  A.CATEGORIES = ['إعلان رسمي', 'لاعب جديد', 'أخبار النادي', 'بطولات', 'نتائج', 'تحديثات'];
  A.ACH_TYPES = ['بطولة', 'إنجاز فردي', 'جائزة', 'محطة بارزة'];
  A.LEVELS = ['مبتدئ', 'متوسط', 'متقدم', 'محترف'];
  A.GAMES_SEED = [
    { id: 'g-efootball', name: 'eFootball', order: 1 },
    { id: 'g-mlbb', name: 'Mobile Legends', order: 2 },
    { id: 'g-chess', name: 'Chess', order: 3 }
  ];
  A.T_UPCOMING = 'upcoming';
  A.T_ONGOING = 'ongoing';
  A.T_DONE = 'finished';
  A.T_LABEL = { upcoming: 'قادمة', ongoing: 'جارية', finished: 'منتهية' };

  var DB_KEY = 'aseel.db.v1';
  var REM_KEY = 'aseel.reminders.v1';

  /* ---------- أدوات عامة ---------- */
  A.uid = function (prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  };
  A.now = function () { return new Date().toISOString(); };
  A.today = function () { return new Date().toISOString().slice(0, 10); };
  A.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  A.nl = function (s) { return A.esc(s).replace(/\n/g, '<br>'); };
  A.arr = function (v) { return Array.isArray(v) ? v : []; };
  A.trim = function (v) { return String(v == null ? '' : v).trim(); };
  A.num = function (v) { var n = parseInt(v, 10); return isNaN(n) ? 0 : n; };

  /* ---------- قاعدة البيانات المحلية ---------- */
  A.defaultDB = function () {
    return {
      version: 1,
      meta: { adminSalt: '', adminHash: '', createdAt: A.now() },
      games: A.GAMES_SEED.map(function (g) { return { id: g.id, name: g.name, order: g.order }; }),
      teams: [],
      players: [],
      posts: [],
      tournaments: [],
      matches: [],
      achievements: [],
      applications: [],
      gallery: [],
      hallOfFame: [],
      playerOfMonth: [],
      settings: {
        instagram: A.CLUB.instagram,
        formspree: A.CLUB.formspree,
        aboutIntro: '',
        vision: '',
        mission: '',
        goals: ''
      }
    };
  };

  var _db = null;

  A.migrate = function (raw) {
    var d = A.defaultDB();
    if (!raw || typeof raw !== 'object') return d;
    ['teams', 'players', 'posts', 'tournaments', 'matches', 'achievements', 'applications', 'gallery', 'hallOfFame', 'playerOfMonth'].forEach(function (k) {
      d[k] = Array.isArray(raw[k]) ? raw[k] : [];
    });
    d.games = Array.isArray(raw.games) && raw.games.length ? raw.games : d.games;
    d.meta = Object.assign(d.meta, raw.meta || {});
    d.settings = Object.assign(d.settings, raw.settings || {});
    d.version = 1;
    return d;
  };

  A.db = function () {
    if (_db) return _db;
    try {
      var raw = window.localStorage.getItem(DB_KEY);
      if (raw) _db = A.migrate(JSON.parse(raw));
    } catch (e) { _db = null; }
    if (!_db) _db = A.defaultDB();
    return _db;
  };

  A.save = function () {
    try {
      window.localStorage.setItem(DB_KEY, JSON.stringify(A.db()));
      return true;
    } catch (e) {
      A.toast('تعذر الحفظ: مساحة التخزين على الجهاز ممتلئة. جرّب حذف بعض الصور.');
      return false;
    }
  };

  A.reload = function () { _db = null; return A.db(); };

  A.replaceDB = function (obj) {
    _db = A.migrate(obj);
    return A.save();
  };

  A.resetDB = function () {
    _db = A.defaultDB();
    try { window.localStorage.removeItem(REM_KEY); } catch (e) {}
    return A.save();
  };

  A.find = function (coll, id) {
    var list = A.arr(A.db()[coll]);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };

  A.remove = function (coll, id) {
    var d = A.db();
    d[coll] = A.arr(d[coll]).filter(function (x) { return x.id !== id; });
    A.save();
  };

  /* ---------- مراجع سريعة ---------- */
  A.game = function (id) { return A.find('games', id); };
  A.gameName = function (id) { var g = A.find('games', id); return g ? g.name : ''; };
  A.team = function (id) { return A.find('teams', id); };
  A.teamName = function (id) { var t = A.find('teams', id); return t ? t.name : '—'; };
  A.player = function (id) { return A.find('players', id); };
  A.playerName = function (id) { var p = A.find('players', id); return p ? p.fullName : '—'; };
  A.tournament = function (id) { return A.find('tournaments', id); };

  A.teamsOfGame = function (gameId) {
    return A.arr(A.db().teams).filter(function (t) { return t.gameId === gameId; });
  };
  A.playersOfTeam = function (teamId) {
    return A.arr(A.db().players).filter(function (p) { return p.teamId === teamId; });
  };

  /* ---------- التواريخ ---------- */
  function toDate(v) {
    if (!v) return null;
    var d = new Date(v);
    if (isNaN(d.getTime()) && typeof v === 'string' && v.length === 10) d = new Date(v + 'T00:00:00');
    return isNaN(d.getTime()) ? null : d;
  }
  A.toDate = toDate;

  var dayFmt = null, timeFmt = null;
  try {
    dayFmt = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory', numberingSystem: 'latn' });
    timeFmt = new Intl.DateTimeFormat('ar', { hour: '2-digit', minute: '2-digit', hour12: false, numberingSystem: 'latn' });
  } catch (e) { dayFmt = null; }

  A.fmtDate = function (v) {
    var d = toDate(v);
    if (!d) return '';
    if (dayFmt) return dayFmt.format(d);
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
  };
  A.fmtTime = function (v) {
    var d = toDate(v);
    if (!d) return '';
    if (timeFmt) return timeFmt.format(d);
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  };
  A.fmtDateTime = function (v) {
    var d = toDate(v);
    if (!d) return '';
    var h = d.getHours() + d.getMinutes();
    if (!h) return A.fmtDate(d);
    return A.fmtDate(d) + ' — ' + A.fmtTime(d);
  };
  A.inputDate = function (v) { var d = toDate(v); return d ? d.toISOString().slice(0, 10) : ''; };

  A.daysTo = function (v) {
    var d = toDate(v);
    if (!d) return null;
    var a = new Date(); a.setHours(0, 0, 0, 0);
    var b = new Date(d); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / 86400000);
  };
  A.relText = function (v) {
    var n = A.daysTo(v);
    if (n === null) return '';
    if (n === 0) return 'اليوم';
    if (n === 1) return 'غداً';
    if (n === -1) return 'أمس';
    if (n > 1 && n <= 14) return 'بعد ' + n + ' أيام';
    if (n < -1 && n >= -14) return 'قبل ' + Math.abs(n) + ' أيام';
    return '';
  };
  A.isFuture = function (v) { var d = toDate(v); return !!d && d.getTime() > Date.now(); };

  /* ---------- تجزئة كلمة المرور ---------- */
  A.sha256 = function (text) {
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
        var bytes = new Uint8Array(buf), out = '';
        for (var i = 0; i < bytes.length; i++) out += ('0' + bytes[i].toString(16)).slice(-2);
        return out;
      });
    }
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    for (var j = 0; j < text.length; j++) {
      h1 ^= text.charCodeAt(j); h1 = (h1 * 16777619) >>> 0;
      h2 = ((h2 << 5) + h2 + text.charCodeAt(j)) >>> 0;
    }
    return Promise.resolve('fb' + h1.toString(16) + h2.toString(16));
  };

  A.hasPasscode = function () { return !!A.db().meta.adminHash; };

  A.setPasscode = function (pass) {
    var salt = A.uid('salt');
    return A.sha256(salt + '::' + pass).then(function (hash) {
      var d = A.db();
      d.meta.adminSalt = salt;
      d.meta.adminHash = hash;
      A.save();
      return true;
    });
  };

  A.checkPasscode = function (pass) {
    var m = A.db().meta;
    if (!m.adminHash) return Promise.resolve(false);
    return A.sha256((m.adminSalt || '') + '::' + pass).then(function (h) { return h === m.adminHash; });
  };

  /* ---------- الصور والفيديو ---------- */
  A.readImageFile = function (file, maxSize) {
    var limit = maxSize || 1280;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { resolve(reader.result); };
        img.onload = function () {
          try {
            var scale = Math.min(1, limit / Math.max(img.width, img.height));
            var c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * scale));
            c.height = Math.max(1, Math.round(img.height * scale));
            var ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', 0.82));
          } catch (e) { resolve(reader.result); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  var idb = null;
  function idbOpen() {
    return new Promise(function (resolve, reject) {
      if (idb) return resolve(idb);
      if (!window.indexedDB) return reject(new Error('no-idb'));
      var req = window.indexedDB.open('aseel-media', 1);
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains('media')) d.createObjectStore('media');
      };
      req.onsuccess = function () { idb = req.result; resolve(idb); };
      req.onerror = function () { reject(req.error || new Error('idb')); };
    });
  }

  A.mediaPut = function (key, blob) {
    return idbOpen().then(function (d) {
      return new Promise(function (resolve, reject) {
        var tx = d.transaction('media', 'readwrite');
        tx.objectStore('media').put(blob, key);
        tx.oncomplete = function () { resolve(key); };
        tx.onerror = function () { reject(tx.error || new Error('idb-put')); };
      });
    });
  };
  A.mediaGet = function (key) {
    return idbOpen().then(function (d) {
      return new Promise(function (resolve, reject) {
        var tx = d.transaction('media', 'readonly');
        var rq = tx.objectStore('media').get(key);
        rq.onsuccess = function () { resolve(rq.result || null); };
        rq.onerror = function () { reject(rq.error || new Error('idb-get')); };
      });
    });
  };
  A.mediaDel = function (key) {
    return idbOpen().then(function (d) {
      return new Promise(function (resolve) {
        var tx = d.transaction('media', 'readwrite');
        tx.objectStore('media').delete(key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      });
    });
  };

  var urlCache = {};
  A.hydrateMedia = function (root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll('[data-media]');
    Array.prototype.forEach.call(nodes, function (el) {
      var ref = el.getAttribute('data-media');
      if (!ref || ref.indexOf('idb:') !== 0) return;
      var key = ref.slice(4);
      if (urlCache[key]) { el.src = urlCache[key]; return; }
      A.mediaGet(key).then(function (blob) {
        if (!blob) return;
        var url = URL.createObjectURL(blob);
        urlCache[key] = url;
        el.src = url;
      }).catch(function () {});
    });
  };

  /* ---------- حفظ وتصدير ملفات ---------- */
  A.saveTextFile = function (name, text) {
    if (window.AndroidApp && window.AndroidApp.saveExport) {
      try {
        var dest = window.AndroidApp.saveExport(name, text);
        if (dest) { A.toast('تم حفظ النسخة في: ' + dest); return true; }
      } catch (e) {}
    }
    try {
      var a = document.createElement('a');
      a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(text);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      A.toast('تم إنشاء النسخة الاحتياطية');
      return true;
    } catch (e2) {
      A.toast('تعذر إنشاء الملف');
      return false;
    }
  };

  A.exportJSON = function () {
    var data = JSON.parse(JSON.stringify(A.db()));
    data.app = 'aseel-ec';
    data.exportedAt = A.now();
    A.saveTextFile('aseel-ec-' + A.today() + '.json', JSON.stringify(data, null, 2));
  };

  A.importJSONText = function (text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { A.toast('الملف غير صالح'); return false; }
    if (!obj || typeof obj !== 'object' || (!obj.meta && !obj.players && !obj.posts)) {
      A.toast('الملف ليس نسخة احتياطية من التطبيق');
      return false;
    }
    A.replaceDB(obj);
    return true;
  };

  A.readTextFile = function (file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result || '')); };
      r.onerror = function () { reject(new Error('read')); };
      r.readAsText(file);
    });
  };

  /* ---------- تنبيه سريع ---------- */
  var toastTimer = null;
  A.toast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.hidden = true; }, 260);
    }, 2600);
  };

  A.openUrl = function (url) {
    if (!url) return;
    if (window.AndroidApp && window.AndroidApp.openUrl) {
      try { window.AndroidApp.openUrl(url); return; } catch (e) {}
    }
    window.open(url, '_blank');
  };

  A.instagramUrl = function () {
    var s = A.db().settings.instagram || A.CLUB.instagram;
    s = String(s).replace(/^@/, '');
    return /^https?:/i.test(s) ? s : 'https://instagram.com/' + s;
  };

  /* ---------- المباريات ---------- */
  A.byStartAsc = function (a, b) {
    var da = toDate(a.datetime), db2 = toDate(b.datetime);
    return (da ? da.getTime() : 0) - (db2 ? db2.getTime() : 0);
  };
  A.byDateDesc = function (a, b) {
    var da = toDate(a.date || a.datetime), db2 = toDate(b.date || b.datetime);
    return (db2 ? db2.getTime() : 0) - (da ? da.getTime() : 0);
  };

  A.matchesByStatus = function (status) {
    return A.arr(A.db().matches).filter(function (m) { return m.status === status; }).sort(A.byStartAsc);
  };
  A.finishedMatches = function () { return A.matchesByStatus('finished').reverse(); };

  A.teamMatches = function (teamId) {
    return A.arr(A.db().matches).filter(function (m) { return m.homeTeamId === teamId || m.awayTeamId === teamId; });
  };
  A.teamRecord = function (teamId) {
    var r = { p: 0, w: 0, d: 0, l: 0 };
    A.teamMatches(teamId).forEach(function (m) {
      if (m.status !== 'finished') return;
      r.p++;
      var mine = m.homeTeamId === teamId ? A.num(m.scoreHome) : A.num(m.scoreAway);
      var theirs = m.homeTeamId === teamId ? A.num(m.scoreAway) : A.num(m.scoreHome);
      if (mine > theirs) r.w++; else if (mine === theirs) r.d++; else r.l++;
    });
    return r;
  };

  A.clubStats = function () {
    var d = A.db();
    var played = A.arr(d.matches).filter(function (m) { return m.status === 'finished'; }).length;
    var trophies = A.arr(d.achievements).filter(function (a) { return a.type === 'بطولة'; }).length;
    return {
      teams: A.arr(d.teams).length,
      players: A.arr(d.players).length,
      matches: played,
      trophies: trophies
    };
  };

  /* ---------- تذكير المباريات (إشعارات محلية) ---------- */
  A.reminderIds = function () {
    try {
      var raw = window.localStorage.getItem(REM_KEY);
      var ids = raw ? JSON.parse(raw) : [];
      return Array.isArray(ids) ? ids : [];
    } catch (e) { return []; }
  };
  A.setReminderIds = function (ids) {
    try { window.localStorage.setItem(REM_KEY, JSON.stringify(ids)); } catch (e) {}
  };
  A.toggleReminder = function (matchId) {
    var ids = A.reminderIds();
    var i = ids.indexOf(matchId);
    if (i >= 0) ids.splice(i, 1); else ids.push(matchId);
    A.setReminderIds(ids);
    A.syncReminders();
    return i < 0;
  };

  A.syncReminders = function () {
    if (!(window.AndroidApp && window.AndroidApp.syncMatchReminders)) return;
    var ids = A.reminderIds();
    var now = Date.now();
    var list = [];
    ids.forEach(function (id) {
      var m = A.find('matches', id);
      if (!m || m.status !== 'upcoming') return;
      var d = toDate(m.datetime);
      if (!d) return;
      var at = d.getTime() - 60 * 60 * 1000;
      if (at < now + 5000) at = d.getTime();
      if (at < now + 5000) return;
      list.push({
        id: m.id,
        title: 'مباراة قادمة — ASEEL EC',
        body: A.teamName(m.homeTeamId) + ' ضد ' + A.teamName(m.awayTeamId) + ' — ' + A.fmtTime(m.datetime),
        time: at
      });
    });
    try { window.AndroidApp.syncMatchReminders(JSON.stringify(list)); } catch (e) {}
  };

  /* ---------- نموذج الانضمام ---------- */
  A.submitApplication = function (data) {
    var d = A.db();
    var app = {
      id: A.uid('app'),
      fullName: A.trim(data.fullName),
      age: A.trim(data.age),
      country: A.trim(data.country),
      contact: A.trim(data.contact),
      game: A.trim(data.game),
      ign: A.trim(data.ign),
      level: A.trim(data.level),
      notes: A.trim(data.notes),
      createdAt: A.now(),
      status: 'pending',
      emailed: false
    };
    d.applications.unshift(app);
    A.save();

    var endpoint = A.db().settings.formspree || A.CLUB.formspree;
    var payload = {
      _subject: 'طلب انضمام — ' + app.fullName,
      'الاسم الكامل': app.fullName,
      'العمر': app.age,
      'الدولة': app.country,
      'التواصل': app.contact,
      'اللعبة': app.game,
      'اسم اللاعب داخل اللعبة': app.ign,
      'المستوى': app.level,
      'ملاحظات': app.notes,
      'تاريخ الطلب': app.createdAt
    };
    if (!endpoint) return Promise.resolve(app);

    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      app.emailed = !!res && res.ok;
      A.save();
      return app;
    }).catch(function () {
      app.emailed = false;
      A.save();
      return app;
    });
  };

  /* ---------- البحث ---------- */
  A.searchAll = function (q) {
    var term = A.trim(q).toLowerCase();
    if (!term) return [];
    var out = [];
    function hit(s) { return String(s == null ? '' : s).toLowerCase().indexOf(term) >= 0; }
    var d = A.db();

    A.arr(d.posts).forEach(function (p) {
      if (hit(p.title) || hit(p.body) || hit(p.category)) out.push({ kind: 'خبر', title: p.title, sub: p.category + ' · ' + A.fmtDate(p.date), href: '#/post/' + p.id });
    });
    A.arr(d.players).forEach(function (p) {
      if (hit(p.fullName) || hit(p.ign) || hit(p.role)) out.push({ kind: 'لاعب', title: p.fullName, sub: [A.gameName(p.gameId), p.ign].filter(Boolean).join(' · '), href: '#/player/' + p.id });
    });
    A.arr(d.teams).forEach(function (t) {
      if (hit(t.name)) out.push({ kind: 'فريق', title: t.name, sub: A.gameName(t.gameId), href: '#/teams/' + t.gameId });
    });
    A.arr(d.tournaments).forEach(function (t) {
      if (hit(t.name)) out.push({ kind: 'بطولة', title: t.name, sub: A.T_LABEL[t.status] || '', href: '#/tournament/' + t.id });
    });
    A.arr(d.achievements).forEach(function (a) {
      if (hit(a.title) || hit(a.description)) out.push({ kind: 'إنجاز', title: a.title, sub: a.type || '', href: '#/achievements' });
    });
    A.arr(d.matches).forEach(function (m) {
      var label = A.teamName(m.homeTeamId) + ' ضد ' + A.teamName(m.awayTeamId);
      if (hit(label) || hit(m.venue) || hit(m.competition)) out.push({ kind: 'مباراة', title: label, sub: A.fmtDateTime(m.datetime), href: '#/matches' });
    });
    return out.slice(0, 40);
  };

})(window, document);
