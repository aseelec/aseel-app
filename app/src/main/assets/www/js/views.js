/* ASEEL EC — صفحات التطبيق العامة */
(function (window) {
  'use strict';
  var A = window.A;
  var V = (A.views = A.views || {});

  function esc(s) { return A.esc(s); }
  function nd() { return '<div class="empty">' + A.NO_DATA + '</div>'; }

  function pageHead(title, sub, backHref) {
    return '<div class="page-head">' +
      (backHref ? '<div class="crumbs"><a href="' + esc(backHref) + '">رجوع ←</a></div>' : '') +
      '<h1>' + esc(title) + '</h1>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') +
      '</div>';
  }

  function cardHead(title, moreHref, moreLabel) {
    return '<div class="card-head"><h2>' + esc(title) + '</h2>' +
      (moreHref ? '<a class="more" href="' + esc(moreHref) + '">' + esc(moreLabel || 'الكل') + '</a>' : '') +
      '</div>';
  }

  function avatar(p, large) {
    var cls = 'avatar ph' + (large ? ' lg' : '');
    if (p && p.photo) return '<img class="' + cls + '" src="' + esc(p.photo) + '" alt=""/>';
    var initial = p && p.fullName ? String(p.fullName).trim().charAt(0) : '؟';
    return '<div class="' + cls + '">' + esc(initial) + '</div>';
  }

  function chips(items, active, base) {
    if (!items.length) return '';
    return '<div class="chips">' + items.map(function (it) {
      return '<a class="chip' + (it.key === active ? ' active' : '') + '" href="' + esc(base + encodeURIComponent(it.key)) + '">' + esc(it.label) + '</a>';
    }).join('') + '</div>';
  }

  function postRow(p) {
    return '<a class="list-item" href="#/post/' + esc(p.id) + '">' +
      (p.image ? '<img class="thumb" src="' + esc(p.image) + '" alt=""/>' : '') +
      '<div class="grow"><p class="item-title">' + esc(p.title) + '</p>' +
      '<p class="item-sub">' + esc(p.category || '') + (p.date ? ' · ' + esc(A.fmtDate(p.date)) : '') + '</p></div>' +
      '</a>';
  }

  function matchCard(m) {
    var bell = '';
    if (m.status === 'upcoming') {
      var on = A.reminderIds().indexOf(m.id) >= 0;
      bell = '<button type="button" class="bell' + (on ? ' on' : '') + '" data-act="bell" data-id="' + esc(m.id) + '">' +
        (on ? 'التذكير مفعّل' : 'ذكّرني') + '</button>';
    }
    var middle = m.status === 'finished'
      ? '<div class="score">' + A.num(m.scoreHome) + '-' + A.num(m.scoreAway) + '</div>'
      : '<div class="score vs">' + (m.status === 'ongoing' ? 'جارية' : 'VS') + '</div>';
    var meta = [];
    if (m.datetime) meta.push(A.fmtDateTime(m.datetime));
    if (m.competition) meta.push(m.competition);
    else if (m.tournamentId) { var t = A.tournament(m.tournamentId); if (t) meta.push(t.name); }
    return '<div class="match">' +
      '<div class="match-top"><span>' + esc(A.gameName(m.gameId) || 'مباراة') + '</span>' +
      '<span class="badge' + (m.status === 'finished' ? ' gray' : '') + '">' + esc(A.T_LABEL[m.status] || '') + '</span></div>' +
      '<div class="teams-line">' +
      '<div class="team-name">' + esc(A.teamName(m.homeTeamId)) + '</div>' + middle +
      '<div class="team-name">' + esc(A.teamName(m.awayTeamId)) + '</div>' +
      '</div>' +
      '<div class="match-foot"><span>' + esc(meta.join(' · ')) + '</span>' + bell + '</div>' +
      (m.venue ? '<div class="match-foot"><span>' + esc(m.venue) + '</span></div>' : '') +
      '</div>';
  }

  function teamSummary(t) {
    var rec = A.teamRecord(t.id);
    var players = A.playersOfTeam(t.id);
    var cap = t.captainId ? A.player(t.captainId) : null;
    var next = A.teamMatches(t.id).filter(function (m) { return m.status === 'upcoming'; }).sort(A.byStartAsc)[0];
    return '<a class="list-item" href="#/teams/' + esc(t.gameId) + '">' +
      (t.image ? '<img class="thumb thumb-lg" src="' + esc(t.image) + '" alt=""/>' : '<div class="thumb thumb-lg" style="display:flex;align-items:center;justify-content:center;font-weight:800;color:#317F45;font-size:13px">EC</div>') +
      '<div class="grow">' +
      '<p class="item-title">' + esc(t.name) + '</p>' +
      '<p class="item-sub">' + esc(A.gameName(t.gameId)) + (cap ? ' · القائد: ' + esc(cap.fullName) : '') + '</p>' +
      '<p class="item-sub">' + players.length + ' لاعب · سجل ' + rec.w + ' ف / ' + rec.d + ' ت / ' + rec.l + ' خ' + (next ? ' · القادمة ' + esc(A.relText(next.datetime) || A.fmtDate(next.datetime)) : '') + '</p>' +
      '</div></a>';
  }

  function statRow() {
    var s = A.clubStats();
    return '<div class="stats">' +
      '<div class="stat"><b>' + s.teams + '</b><span>فريق</span></div>' +
      '<div class="stat"><b>' + s.players + '</b><span>لاعب</span></div>' +
      '<div class="stat"><b>' + s.matches + '</b><span>مباراة</span></div>' +
      '<div class="stat"><b>' + s.trophies + '</b><span>بطولة</span></div>' +
      '</div>';
  }

  function featuredPlayer() {
    var d = A.db();
    if (d.settings.featuredPlayerId) {
      var p = A.player(d.settings.featuredPlayerId);
      if (p) return p;
    }
    var marked = A.arr(d.players).filter(function (x) { return x.featured; });
    return marked[0] || null;
  }

  /* ================= الرئيسية ================= */
  V.home = function () {
    var d = A.db();
    var posts = A.arr(d.posts).slice().sort(A.byDateDesc);
    var ann = posts.filter(function (p) { return p.category === 'إعلان رسمي'; }).slice(0, 2);
    var news = posts.filter(function (p) { return p.category !== 'إعلان رسمي'; }).slice(0, 3);
    var up = A.matchesByStatus('upcoming').slice(0, 3);
    var res = A.finishedMatches().slice(0, 3);
    var tours = A.arr(d.tournaments).filter(function (t) { return t.status !== 'finished'; }).slice(0, 3);
    var ach = A.arr(d.achievements).slice().sort(A.byDateDesc).slice(0, 3);
    var feat = featuredPlayer();

    var html = '';
    html += '<section class="hero">' +
      '<div class="mark">ASEEL EC</div>' +
      '<h1>' + esc(A.CLUB.name) + '</h1>' +
      '<p>تأسس في ' + esc(A.fmtDate(A.CLUB.founded)) + ' — المؤسس: ' + esc(A.CLUB.founder) + '</p>' +
      '<div class="hero-chips">' + A.arr(d.games).map(function (g) { return '<span>' + esc(g.name) + '</span>'; }).join('') + '</div>' +
      '</section>';

    html += statRow();

    html += '<section class="card">' + cardHead('الإعلانات', ann.length ? '#/news?cat=' + encodeURIComponent('إعلان رسمي') : null) +
      (ann.length ? ann.map(postRow).join('') : nd()) + '</section>';

    html += '<section class="card">' + cardHead('آخر الأخبار', '#/news') +
      (news.length ? news.map(postRow).join('') : nd()) + '</section>';

    if (feat) {
      html += '<section class="card">' + cardHead('اللاعب المميز', '#/player/' + esc(feat.id), 'الملف') +
        '<div class="card-row">' + avatar(feat) +
        '<div class="grow"><p class="item-title">' + esc(feat.fullName) + '</p>' +
        '<p class="item-sub">' + esc([A.gameName(feat.gameId), feat.role, feat.ign ? '@' + feat.ign : ''].filter(Boolean).join(' · ')) + '</p></div></div>' +
        '</section>';
    }

    html += '<section class="card">' + cardHead('المباريات القادمة', '#/matches') +
      (up.length ? up.map(matchCard).join('') : nd()) + '</section>';

    html += '<section class="card">' + cardHead('آخر النتائج', '#/matches?tab=finished') +
      (res.length ? res.map(matchCard).join('') : nd()) + '</section>';

    html += '<section class="card">' + cardHead('الفرق', '#/teams') +
      (A.arr(d.teams).length ? A.arr(d.teams).slice(0, 5).map(teamSummary).join('') : nd()) + '</section>';

    html += '<section class="card">' + cardHead('البطولات القادمة', '#/matches') +
      (tours.length ? tours.map(function (t) {
        return '<a class="list-item" href="#/tournament/' + esc(t.id) + '">' +
          '<div class="grow"><p class="item-title">' + esc(t.name) + '</p>' +
          '<p class="item-sub">' + esc([A.gameName(t.gameId), A.T_LABEL[t.status], t.startDate ? A.fmtDate(t.startDate) : ''].filter(Boolean).join(' · ')) + '</p></div>' +
          '</a>';
      }).join('') : nd()) + '</section>';

    html += '<section class="card">' + cardHead('الإنجازات', '#/achievements') +
      (ach.length ? ach.map(function (a) {
        return '<div class="trophy"><div class="icon">🏆</div><div><h3>' + esc(a.title) + '</h3>' +
          '<p>' + esc([a.type, a.date ? A.fmtDate(a.date) : ''].filter(Boolean).join(' · ')) + '</p></div></div>';
      }).join('') : nd()) + '</section>';

    return html;
  };

  /* ================= الفرق ================= */
  V.teams = function () {
    var d = A.db();
    var html = pageHead('الفرق', 'فرق النادي حسب اللعبة');
    A.arr(d.games).sort(function (a, b) { return A.num(a.order) - A.num(b.order); }).forEach(function (g) {
      var teams = A.teamsOfGame(g.id);
      html += '<section class="card">' + cardHead(g.name, '#/teams/' + esc(g.id), 'التفاصيل') +
        (teams.length ? teams.map(teamSummary).join('') : nd()) + '</section>';
    });
    return html;
  };

  V.game = function (gameId) {
    var g = A.game(gameId);
    if (!g) return V.notFound();
    var teams = A.teamsOfGame(gameId);
    var html = pageHead(g.name, 'صفحة فريق اللعبة', '#/teams');
    if (!teams.length) {
      html += '<section class="card">' + nd() +
        '<p class="muted small center">تُضاف الفرق من لوحة الإدارة.</p></section>';
      return html;
    }
    teams.forEach(function (t) {
      var rec = A.teamRecord(t.id);
      var players = A.playersOfTeam(t.id);
      var cap = t.captainId ? A.player(t.captainId) : null;
      var ups = A.teamMatches(t.id).filter(function (m) { return m.status === 'upcoming'; }).sort(A.byStartAsc).slice(0, 3);
      var tach = A.arr(A.db().achievements).filter(function (a) { return a.teamId === t.id; });

      html += '<section class="card">' +
        '<div class="card-row" style="margin-bottom:12px">' +
        (t.image ? '<img class="thumb thumb-lg" src="' + esc(t.image) + '" alt=""/>' : '<div class="thumb thumb-lg" style="display:flex;align-items:center;justify-content:center;font-weight:800;color:#317F45">EC</div>') +
        '<div class="grow"><h2 style="margin:0;font-size:17px">' + esc(t.name) + '</h2>' +
        '<p class="item-sub">' + esc(g.name) + (cap ? ' · القائد: ' + esc(cap.fullName) : ' · القائد: ' + A.NO_DATA) + '</p>' +
        '<p class="item-sub">لعب ' + rec.p + ' · فاز ' + rec.w + ' · تعادل ' + rec.d + ' · خسر ' + rec.l + '</p></div></div>' +
        (t.description ? '<p class="muted small">' + A.nl(t.description) + '</p>' : '') +
        '</section>';

      html += '<section class="card">' + cardHead('لاعبو الفريق') +
        (players.length ? players.map(function (p) {
          return '<a class="list-item" href="#/player/' + esc(p.id) + '">' + avatar(p) +
            '<div class="grow"><p class="item-title">' + esc(p.fullName) + '</p>' +
            '<p class="item-sub">' + esc([p.role, p.ign ? '@' + p.ign : ''].filter(Boolean).join(' · ')) + '</p></div></a>';
        }).join('') : nd()) + '</section>';

      html += '<section class="card">' + cardHead('المباريات القادمة') +
        (ups.length ? ups.map(matchCard).join('') : nd()) + '</section>';

      html += '<section class="card">' + cardHead('إنجازات الفريق') +
        (tach.length ? tach.map(function (a) {
          return '<div class="trophy"><div class="icon">🏆</div><div><h3>' + esc(a.title) + '</h3>' +
            '<p>' + esc([a.type, a.date ? A.fmtDate(a.date) : ''].filter(Boolean).join(' · ')) + '</p></div></div>';
        }).join('') : nd()) + '</section>';
    });
    return html;
  };

  /* ================= اللاعبون ================= */
  V.players = function (q) {
    var d = A.db();
    var game = q.g || '';
    var items = [{ key: '', label: 'الكل' }].concat(A.arr(d.games).map(function (g) { return { key: g.id, label: g.name }; }));
    var list = A.arr(d.players).filter(function (p) { return !game || p.gameId === game; });
    var html = pageHead('اللاعبون', 'ملفات لاعبي النادي');
    html += chips(items, game, '#/players?g=');
    html += '<section class="card">';
    if (!list.length) html += nd();
    else {
      list.forEach(function (p) {
        html += '<a class="list-item" href="#/player/' + esc(p.id) + '">' + avatar(p) +
          '<div class="grow"><p class="item-title">' + esc(p.fullName) + '</p>' +
          '<p class="item-sub">' + esc([A.gameName(p.gameId), p.role, p.ign ? '@' + p.ign : ''].filter(Boolean).join(' · ')) + '</p></div></a>';
      });
    }
    html += '</section>';
    return html;
  };

  V.player = function (id) {
    var p = A.player(id);
    if (!p) return V.notFound();
    var team = p.teamId ? A.team(p.teamId) : null;
    var ach = A.arr(A.db().achievements).filter(function (a) { return a.playerId === id; });
    var stats = p.stats && typeof p.stats === 'object' ? p.stats : {};
    var statKeys = Object.keys(stats).filter(function (k) { return String(stats[k]) !== ''; });

    var html = pageHead(p.fullName, [A.gameName(p.gameId), p.role].filter(Boolean).join(' · '), '#/players');
    html += '<section class="card"><div class="card-row">' + avatar(p, true) +
      '<div class="grow"><h2 style="margin:0;font-size:18px">' + esc(p.fullName) + '</h2>' +
      '<p class="item-sub">' + esc(p.ign ? '@' + p.ign : A.NO_DATA) + '</p>' +
      '<p class="item-sub">' + esc(team ? team.name : A.NO_DATA) + '</p></div></div>' +
      '<div class="stack" style="margin-top:14px">' +
      '<p class="item-sub">اللعبة: ' + esc(A.gameName(p.gameId) || A.NO_DATA) + '</p>' +
      '<p class="item-sub">الدور: ' + esc(p.role || A.NO_DATA) + '</p>' +
      '<p class="item-sub">تاريخ الانضمام: ' + esc(p.joinDate ? A.fmtDate(p.joinDate) : A.NO_DATA) + '</p>' +
      '</div></section>';

    html += '<section class="card">' + cardHead('الإحصائيات') +
      (statKeys.length ? '<div class="stats" style="grid-template-columns:repeat(2,1fr)">' + statKeys.map(function (k) {
        return '<div class="stat"><b>' + esc(stats[k]) + '</b><span>' + esc(k) + '</span></div>';
      }).join('') + '</div>' : nd()) + '</section>';

    html += '<section class="card">' + cardHead('الإنجازات') +
      (ach.length ? ach.map(function (a) {
        return '<div class="trophy"><div class="icon">🏅</div><div><h3>' + esc(a.title) + '</h3>' +
          '<p>' + esc([a.type, a.date ? A.fmtDate(a.date) : ''].filter(Boolean).join(' · ')) + '</p></div></div>';
      }).join('') : nd()) + '</section>';

    return html;
  };

  /* ================= الأخبار والإعلانات ================= */
  V.news = function (q) {
    var cat = q.cat || '';
    var items = [{ key: '', label: 'الكل' }].concat(A.CATEGORIES.map(function (c) { return { key: c, label: c }; }));
    var list = A.arr(A.db().posts).slice().sort(A.byDateDesc).filter(function (p) { return !cat || p.category === cat; });
    var html = pageHead('الأخبار والإعلانات', 'كل ما ينشره النادي');
    html += chips(items, cat, '#/news?cat=');
    html += '<section class="card">' + (list.length ? list.map(postRow).join('') : nd()) + '</section>';
    return html;
  };

  V.post = function (id) {
    var p = A.find('posts', id);
    if (!p) return V.notFound();
    var html = pageHead(p.title, [p.category, p.date ? A.fmtDate(p.date) : ''].filter(Boolean).join(' · '), '#/news');
    html += '<section class="card">' +
      (p.image ? '<img src="' + esc(p.image) + '" alt="" style="border-radius:14px;margin-bottom:12px"/>' : '') +
      '<p>' + A.nl(p.body || '') + '</p></section>';
    return html;
  };

  /* ================= البطولات والمباريات ================= */
  V.matches = function (q) {
    var tab = q.tab || 'upcoming';
    var tabs = [
      { key: 'upcoming', label: 'قادمة' },
      { key: 'ongoing', label: 'جارية' },
      { key: 'finished', label: 'منتهية' }
    ];
    var html = pageHead('البطولات والمباريات', 'المباريات والترتيب');
    html += chips(tabs, tab, '#/matches?tab=');

    var list = tab === 'finished' ? A.finishedMatches() : A.matchesByStatus(tab);
    html += '<section class="card">' + (list.length ? list.map(matchCard).join('') : nd()) + '</section>';

    var tours = A.arr(A.db().tournaments).slice().sort(function (a, b) {
      var order = { ongoing: 0, upcoming: 1, finished: 2 };
      return (order[a.status] || 0) - (order[b.status] || 0);
    });
    html += '<section class="card">' + cardHead('البطولات') +
      (tours.length ? tours.map(function (t) {
        return '<a class="list-item" href="#/tournament/' + esc(t.id) + '">' +
          '<div class="grow"><p class="item-title">' + esc(t.name) + '</p>' +
          '<p class="item-sub">' + esc([A.gameName(t.gameId), A.T_LABEL[t.status], t.startDate ? A.fmtDate(t.startDate) : ''].filter(Boolean).join(' · ')) + '</p></div>' +
          '<span class="badge' + (t.status === 'finished' ? ' gray' : '') + '">' + esc(A.T_LABEL[t.status] || '') + '</span></a>';
      }).join('') : nd()) + '</section>';

    html += '<section class="card">' + cardHead('تقويم المباريات') + calendar() + '</section>';
    return html;
  };

  function calendar() {
    var upcoming = A.matchesByStatus('upcoming').concat(A.matchesByStatus('ongoing'));
    if (!upcoming.length) return nd();
    var groups = {};
    upcoming.forEach(function (m) {
      var d = A.toDate(m.datetime);
      if (!d) return;
      var key = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
      groups[key] = groups[key] || [];
      groups[key].push(m);
    });
    var keys = Object.keys(groups).sort();
    if (!keys.length) return nd();
    return keys.map(function (k) {
      var label = A.fmtDate(groups[k][0].datetime).replace(/^\d+\s*/, '');
      return '<div style="margin-bottom:10px"><p class="item-sub" style="font-weight:700">' + esc(label) + '</p>' +
        groups[k].map(function (m) {
          return '<div class="list-item"><span class="badge">' + esc(A.fmtDate(m.datetime).split(' ')[0]) + '</span>' +
            '<div class="grow"><p class="item-title" style="font-size:14px">' + esc(A.teamName(m.homeTeamId) + ' ضد ' + A.teamName(m.awayTeamId)) + '</p>' +
            '<p class="item-sub">' + esc(A.fmtTime(m.datetime)) + '</p></div></div>';
        }).join('') + '</div>';
    }).join('');
  }

  V.tournament = function (id) {
    var t = A.tournament(id);
    if (!t) return V.notFound();
    var html = pageHead(t.name, [A.gameName(t.gameId), A.T_LABEL[t.status]].filter(Boolean).join(' · '), '#/matches');
    html += '<section class="card">' +
      '<div class="stack">' +
      (t.startDate ? '<p class="item-sub">البداية: ' + esc(A.fmtDate(t.startDate)) + '</p>' : '') +
      (t.endDate ? '<p class="item-sub">النهاية: ' + esc(A.fmtDate(t.endDate)) + '</p>' : '') +
      (t.format ? '<p class="item-sub">النظام: ' + esc(t.format) + '</p>' : '') +
      (t.description ? '<p class="muted small">' + A.nl(t.description) + '</p>' : '') +
      '</div></section>';

    var standings = A.arr(t.standings).filter(function (s) { return s && (s.team || s.name); });
    html += '<section class="card">' + cardHead('الترتيب') +
      (standings.length ? '<div class="table-wrap"><table><thead><tr>' +
        '<th>#</th><th>الفريق</th><th>لعب</th><th>فاز</th><th>تعادل</th><th>خسر</th><th>نقاط</th>' +
        '</tr></thead><tbody>' + standings.map(function (s, i) {
          var pts = s.pts != null && s.pts !== '' ? A.num(s.pts) : A.num(s.w) * 3 + A.num(s.d);
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.team || s.name) + '</td><td>' + A.num(s.p) + '</td><td>' + A.num(s.w) + '</td><td>' + A.num(s.d) + '</td><td>' + A.num(s.l) + '</td><td><b>' + pts + '</b></td></tr>';
        }).join('') + '</tbody></table></div>' : nd()) + '</section>';

    var ms = A.arr(A.db().matches).filter(function (m) { return m.tournamentId === id; }).sort(A.byStartAsc);
    html += '<section class="card">' + cardHead('مباريات البطولة') + (ms.length ? ms.map(matchCard).join('') : nd()) + '</section>';
    return html;
  };

  /* ================= الإنجازات ================= */
  V.achievements = function () {
    var list = A.arr(A.db().achievements).slice().sort(A.byDateDesc);
    var html = pageHead('الإنجازات', 'بطولات وجوائز ومحطات');
    if (!list.length) {
      html += '<section class="card">' + nd() + '</section>';
    } else {
      A.ACH_TYPES.forEach(function (type) {
        var group = list.filter(function (a) { return (a.type || 'محطة بارزة') === type; });
        if (!group.length) return;
        html += '<section class="card">' + cardHead(type) + group.map(function (a) {
          var who = a.playerId ? A.player(a.playerId) : null;
          return '<div class="trophy"><div class="icon">🏆</div><div><h3>' + esc(a.title) + '</h3>' +
            '<p>' + esc([who ? who.fullName : '', a.date ? A.fmtDate(a.date) : '', a.description || ''].filter(Boolean).join(' · ')) + '</p></div></div>';
        }).join('') + '</section>';
      });
    }

    var pom = A.arr(A.db().playerOfMonth).slice().sort(A.byDateDesc)[0];
    html += '<section class="card">' + cardHead('لاعب الشهر') +
      (pom ? (function () {
        var p = A.player(pom.playerId);
        return '<div class="card-row">' + avatar(p) + '<div class="grow"><p class="item-title">' + esc(p ? p.fullName : A.NO_DATA) + '</p>' +
          '<p class="item-sub">' + esc([pom.month, pom.note].filter(Boolean).join(' · ')) + '</p></div></div>';
      })() : nd()) + '</section>';

    html += '<section class="card">' + cardHead('قاعة المشاهير', '#/hof', 'افتح') + '<p class="muted small">أسماء تركت أثراً في النادي.</p></section>';
    return html;
  };

  V.hof = function () {
    var list = A.arr(A.db().hallOfFame).slice().sort(function (a, b) { return A.num(b.year) - A.num(a.year); });
    var html = pageHead('قاعة المشاهير', 'تقدير لمن صنعوا الفارق', '#/achievements');
    html += '<section class="card">' + (list.length ? list.map(function (h) {
      return '<div class="list-item">' + (h.photo ? '<img class="thumb thumb-lg" src="' + esc(h.photo) + '" alt=""/>' : '<div class="thumb thumb-lg" style="display:flex;align-items:center;justify-content:center;font-size:20px">🏅</div>') +
        '<div class="grow"><p class="item-title">' + esc(h.name) + '</p>' +
        '<p class="item-sub">' + esc([h.year, h.note].filter(Boolean).join(' · ')) + '</p></div></div>';
    }).join('') : nd()) + '</section>';
    return html;
  };

  /* ================= المعرض ================= */
  V.gallery = function () {
    var list = A.arr(A.db().gallery).slice().sort(A.byDateDesc);
    var html = pageHead('معرض النادي', 'صور ومقاطع');
    html += '<section class="card">';
    if (!list.length) html += nd();
    else {
      html += '<div class="grid-3">' + list.map(function (g) {
        if (g.type === 'video') {
          return '<div class="gal"><video data-media="' + esc(g.src) + '" controls playsinline preload="metadata"></video>' +
            (g.caption ? '<span class="cap">' + esc(g.caption) + '</span>' : '') + '</div>';
        }
        return '<div class="gal"><img src="' + esc(g.src) + '" alt=""/>' +
          (g.caption ? '<span class="cap">' + esc(g.caption) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    html += '</section>';
    return html;
  };

  /* ================= الانضمام ================= */
  V.join = function () {
    var games = A.arr(A.db().games);
    var html = pageHead('الانضمام للنادي', 'املأ النموذج وسيتواصل معك فريق الإدارة');
    html += '<section class="card">' +
      '<div class="note">يُحفظ الطلب في التطبيق ويُرسل إلى بريد النادي. الحقول المعلّمة بـ * مطلوبة.</div>' +
      '<form data-form="join" style="margin-top:14px">' +
      '<div class="form-grid">' +
      field('fullName', 'الاسم الكامل *', 'text', '') +
      field('age', 'العمر *', 'number', '') +
      field('country', 'الدولة *', 'text', '') +
      field('contact', 'وسيلة التواصل (هاتف/بريد) *', 'text', '') +
      '</div>' +
      '<div class="field"><label>اللعبة المفضلة *</label><select class="input" name="game">' +
      games.map(function (g) { return '<option value="' + esc(g.name) + '">' + esc(g.name) + '</option>'; }).join('') +
      '</select></div>' +
      field('ign', 'اسم اللاعب داخل اللعبة *', 'text', '') +
      '<div class="field"><label>مستوى الخبرة</label><select class="input" name="level">' +
      A.LEVELS.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="field"><label>ملاحظات إضافية</label><textarea class="input" name="notes" placeholder="خبرة سابقة، روابط، أوقات متاحة..."></textarea></div>' +
      '<div class="err" id="joinErr" hidden></div>' +
      '<button class="btn block" type="submit">إرسال الطلب</button>' +
      '</form></section>';
    return html;
  };

  function field(name, label, type, value) {
    return '<div class="field"><label>' + esc(label) + '</label>' +
      '<input class="input" type="' + type + '" name="' + name + '" value="' + esc(value || '') + '"' +
      (type === 'number' ? ' inputmode="numeric" min="8" max="80"' : '') + '/></div>';
  }

  V.joinSuccess = function (app) {
    return pageHead('تم استلام طلبك', '') +
      '<section class="card success"><div class="tick">✓</div>' +
      '<h2 style="margin:0 0 6px">شكراً ' + esc(app.fullName) + '</h2>' +
      '<p class="muted">حُفظ طلبك في التطبيق' + (app.emailed ? ' وأُرسل إلى بريد النادي.' : '. لم يتم إرسال البريد الآن (تحقق من الاتصال) — الطلب محفوظ.') + '</p>' +
      '<p class="muted small">سيتم مراجعة الطلب من إدارة النادي.</p>' +
      '<div class="row-actions" style="justify-content:center"><a class="btn" href="#/home">العودة للرئيسية</a></div>' +
      '</section>';
  };

  /* ================= عن النادي ================= */
  V.about = function () {
    var s = A.db().settings;
    var html = pageHead('عن النادي', 'الهوية والرؤية');
    html += '<section class="card">' +
      '<div class="card-row" style="margin-bottom:12px"><div class="thumb thumb-lg" style="display:flex;align-items:center;justify-content:center;font-weight:800;color:#317F45;font-size:13px">ASEEL<br>EC</div>' +
      '<div class="grow"><h2 style="margin:0;font-size:17px">' + esc(A.CLUB.name) + '</h2>' +
      '<p class="item-sub">' + esc(A.CLUB.latin) + '</p></div></div>' +
      '<p class="item-sub">المؤسس: ' + esc(A.CLUB.founder) + '</p>' +
      '<p class="item-sub">تاريخ التأسيس: ' + esc(A.fmtDate(A.CLUB.founded)) + '</p>' +
      '<p class="item-sub">الألعاب: ' + esc(A.arr(A.db().games).map(function (g) { return g.name; }).join(' · ') || A.NO_DATA) + '</p>' +
      '</section>';

    html += '<section class="card">' + cardHead('نبذة') +
      (s.aboutIntro ? '<p>' + A.nl(s.aboutIntro) + '</p>' : nd()) + '</section>';
    html += '<section class="card">' + cardHead('الرؤية') +
      (s.vision ? '<p>' + A.nl(s.vision) + '</p>' : nd()) + '</section>';
    html += '<section class="card">' + cardHead('المهمة') +
      (s.mission ? '<p>' + A.nl(s.mission) + '</p>' : nd()) + '</section>';
    html += '<section class="card">' + cardHead('الأهداف') +
      (s.goals ? '<p>' + A.nl(s.goals) + '</p>' : nd()) + '</section>';

    html += '<section class="card">' + cardHead('تابعنا') +
      '<a class="list-item" href="#" data-act="instagram"><div class="grow"><p class="item-title">إنستغرام</p>' +
      '<p class="item-sub">@' + esc(String(s.instagram || A.CLUB.instagram).replace(/^@/, '')) + '</p></div></a>' +
      '</section>';
    return html;
  };

  /* ================= البحث ================= */
  V.search = function (q) {
    var term = q.q || '';
    var html = pageHead('بحث', 'ابحث في الأخبار واللاعبين والفرق والبطولات');
    html += '<form class="search-box" data-form="search">' +
      '<input class="input" name="q" value="' + esc(term) + '" placeholder="اكتب كلمة..." autocomplete="off"/>' +
      '<button class="btn" type="submit">بحث</button></form>';
    if (term) {
      var res = A.searchAll(term);
      html += '<section class="card">' + (res.length ? res.map(function (r) {
        return '<a class="list-item" href="' + esc(r.href) + '"><div class="grow">' +
          '<p class="item-title">' + esc(r.title) + '</p>' +
          '<p class="item-sub">' + esc([r.kind, r.sub].filter(Boolean).join(' · ')) + '</p></div></a>';
      }).join('') : '<div class="empty">لا نتائج مطابقة</div>') + '</section>';
    }
    return html;
  };

  V.notFound = function () {
    return pageHead('الصفحة غير موجودة', '') +
      '<section class="card center"><p class="muted">لم نجد ما تبحث عنه.</p>' +
      '<a class="btn" href="#/home">الرئيسية</a></section>';
  };

})(window);
