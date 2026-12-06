(function () {
  'use strict';
  var C = XP_CONFIG, D = XP_DATA;
  var view = document.getElementById('view');
  var tabnav = document.getElementById('tabnav');
  var deferredPrompt = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function toast(t) {
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = t; document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2200);
  }

  /* ---------- dates ---------- */
  var WD = ['日', '一', '二', '三', '四', '五', '六'];
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function md(d) { return (d.getMonth() + 1) + '/' + d.getDate(); }
  function dateText(d) { return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日　週' + WD[d.getDay()]; }
  function dayOfYear(d) { return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); }
  function firstSunday(y, m) { var d = new Date(y, m, 1); while (d.getDay() !== 0) { d = addDays(d, 1); } return d; }
  /* 聖餐：每月第一週的週六晚與主日；二、六、八月提前一週 */
  function communionSundays(y) {
    var out = [], m, d;
    for (m = 0; m < 12; m++) {
      d = firstSunday(y, m);
      if (m === 1 || m === 5 || m === 7) { d = addDays(d, -7); }
      out.push(d);
    }
    return out;
  }
  function commKind(d) {
    var s = iso(d), ys = [d.getFullYear(), d.getFullYear() + 1], i, j, list;
    for (i = 0; i < ys.length; i++) {
      list = communionSundays(ys[i]);
      for (j = 0; j < list.length; j++) {
        if (iso(list[j]) === s) { return 'sun'; }
        if (iso(addDays(list[j], -1)) === s) { return 'sat'; }
      }
    }
    return null;
  }
  function nextGather(now) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate()), w = d.getDay();
    if (w === 6) { return { date: d, kind: 'sat' }; }
    if (w === 0) { return { date: d, kind: 'sun' }; }
    return { date: addDays(d, 6 - w), kind: 'sat' };
  }

  /* ---------- small view helpers ---------- */
  function hd(s, h, d) {
    return '<div class="hd"><div class="s">' + esc(s) + '</div><h1>' + esc(h) + '</h1>' + (d ? '<div class="d">' + esc(d) + '</div>' : '') + '</div>';
  }
  function mapHref() {
    if (C.mapUrl) { return C.mapUrl; }
    if (C.address) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(C.address); }
    return '';
  }
  function telHref() { return C.phone ? 'tel:' + String(C.phone).replace(/[^0-9+]/g, '') : ''; }
  function timeOf(kind) { return (C.times && C.times[kind === 'sat' ? 'saturday' : 'sunday']) || ''; }
  function linkBtn(label, href, fill, ext) {
    if (!href) { return '<span class="btn sm" style="opacity:.45">' + esc(label) + '</span>'; }
    return '<a class="btn sm' + (fill ? ' fill' : '') + '" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(label) + '</a>';
  }
  function seg(items, cur, base) {
    var h = '<div class="seg">', i;
    for (i = 0; i < items.length; i++) {
      h += '<a href="#/' + base + '/' + items[i][0] + '" class="' + (items[i][0] === cur ? 'on' : '') + '">' + esc(items[i][1]) + '</a>';
    }
    return h + '</div>';
  }

  /* ---------- 今天 ---------- */
  function vToday() {
    var now = new Date(), ng = nextGather(now), ck = commKind(ng.date), i;
    var v = D.verses[dayOfYear(now) % D.verses.length];
    var h = hd(C.church, '平安', dateText(now) + (commKind(now) === 'sun' ? '・聖餐主日' : '')) + '<img class="hero" src="img/cover.jpg" alt="貴格會新埔教會" width="900" height="506">';
    h += '<div class="card navy"><div class="lab">最新消息</div>';
    if (ck) { h += '<div class="t1">' + (commKind(now) ? '今天有聖餐，請安靜預備心' : '這個週末有聖餐，請安靜預備心') + '</div><div class="mut">每月第一週的週六晚與主日，我們一起擘餅</div><div class="hr"></div>'; }
    h += '<div class="t1">' + esc(new Date().getFullYear() >= 2027 ? '年度主題：' + C.theme : '2027 年度主題：' + C.theme) + '</div><div class="mut">' + esc(C.themeSub) + '</div>';
    for (i = 0; i < C.news.length; i++) {
      h += '<div class="hr"></div><div class="t1" style="font-size:1.05rem">' + esc(C.news[i].title) + '</div>' + (C.news[i].body ? '<div class="mut">' + esc(C.news[i].body) + '</div>' : '');
    }
    h += '</div>';
    h += '<div class="card"><div class="lab">今日經文　' + esc(v.ref) + '</div><div class="verse">' + esc(v.text) + '</div>' +
      '<div class="row"><button class="btn fill" data-act="speak" data-t="' + esc(v.ref + '。' + v.text) + '">聽這段經文</button></div></div>';
    h += '<div class="card"><div class="row" style="align-items:center;margin-bottom:12px"><div class="num on" style="min-width:64px;height:64px;border-radius:16px;font-size:1.1rem">' +
      (ng.kind === 'sat' ? '週六' : '主日') + '</div><div><div class="t1">' + (ng.kind === 'sat' ? '週六晚崇拜' : '主日禮拜') + (ck ? '　<span class="chip">聖餐</span>' : '') +
      '</div><div class="mut">' + md(ng.date) + '　' + esc(timeOf(ng.kind) || '時間請洽教會') + '</div></div></div>' +
      '<div class="row">' + linkBtn('一鍵導航', mapHref(), false, true) + linkBtn('線上直播', C.liveUrl, true, true) + '</div></div>';
    h += '<div class="card tint"><div class="t1">第一次來教會？</div><p>三個步驟，帶你認識新埔：怎麼來、來了做什麼、想不想有人陪你。</p><div class="row"><a class="btn" href="#/more/first">從這裡開始</a></div></div>';
    h += '<div style="font-weight:700;margin:4px 4px 10px">延伸閱讀與操練</div><div class="tiles">';
    for (i = 0; i < D.apps.length; i++) {
      h += '<a class="tile" href="' + esc(D.apps[i].u) + '" target="_blank" rel="noopener"><b>' + esc(D.apps[i].n) + '</b><span>' + esc(D.apps[i].d) + '</span></a>';
    }
    return h + '</div>';
  }

  /* ---------- 聚會 ---------- */
  function buildICS() {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//321Xinpu//ZH', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:新埔教會 2027'], n = 0, i, j, list, e;
    function ev(date, title) {
      n++;
      L.push('BEGIN:VEVENT', 'UID:xp2027-' + n + '@321xinpu', 'DTSTAMP:20261201T000000Z',
        'DTSTART;VALUE=DATE:' + date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + iso(addDays(parse(date), 1)).replace(/-/g, ''),
        'SUMMARY:' + title, 'END:VEVENT');
    }
    list = communionSundays(2027);
    for (i = 0; i < list.length; i++) { ev(iso(addDays(list[i], -1)), '聖餐（週六晚崇拜）'); ev(iso(list[i]), '聖餐主日'); }
    for (i = 0; i < D.events2027.length; i++) {
      e = D.events2027[i];
      if (e.dates) { for (j = 0; j < e.dates.length; j++) { ev(e.dates[j], e.t); } }
    }
    L.push('END:VCALENDAR');
    return L.join('\r\n');
  }
  function downloadICS() {
    var blob = new Blob([buildICS()], { type: 'text/calendar' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'xinpu-2027.ics'; document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
  }
  function vGather(sub) {
    sub = sub || 'now';
    var h = hd(C.church, '聚會') + seg([['now', '本週'], ['serm', '講道庫'], ['cal', '行事曆']], sub, 'gather'), i;
    if (sub === 'now') {
      var now = new Date(), ng = nextGather(now), sat, sun, ks, ksun;
      sat = ng.kind === 'sat' ? ng.date : addDays(ng.date, -1);
      sun = addDays(sat, 1);
      ks = commKind(sat); ksun = commKind(sun);
      h += '<div class="card"><div class="lab">週六晚崇拜</div><div class="t1">' + md(sat) + '　' + esc(timeOf('sat') || '時間請洽教會') + '</div>' + (ks ? '<p><span class="chip">聖餐</span></p>' : '') + '</div>';
      h += '<div class="card"><div class="lab">主日禮拜</div><div class="t1">' + md(sun) + '　' + esc(timeOf('sun') || '時間請洽教會') + '</div>' + (ksun ? '<p><span class="chip">聖餐</span></p>' : '') +
        '<div class="row">' + linkBtn('一鍵導航', mapHref(), false, true) + linkBtn('線上直播', C.liveUrl, true, true) + '</div></div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:6px">聚會程序</div>';
      for (i = 0; i < D.program.length; i++) { h += '<div class="li"><div class="row" style="align-items:center"><div class="num">' + (i + 1) + '</div><div>' + esc(D.program[i]) + '</div></div></div>'; }
      h += '</div>';
    } else if (sub === 'serm') {
      if (!C.sermons.length) {
        h += '<div class="card"><div class="t1">講道庫</div><p class="mut">講道的逐字稿、投影片與音檔，會陸續放在這裡。</p></div>';
      } else {
        h += '<div class="card">';
        for (i = 0; i < C.sermons.length; i++) {
          var s = C.sermons[i];
          h += '<div style="padding:12px 0;border-top:1px solid var(--line2)"><div class="t1" style="font-size:1.05rem">' + esc(s.title) + '</div><div class="mut" style="font-size:.9rem">' + esc((s.date || '') + '　' + (s.speaker || '') + '　' + (s.verse || '')) + '</div><div class="row" style="margin-top:8px">' +
            (s.textUrl ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(s.textUrl) + '">逐字稿</a>' : '') +
            (s.slidesUrl ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(s.slidesUrl) + '">投影片</a>' : '') +
            (s.audioUrl ? '<a class="btn sm fill" target="_blank" rel="noopener" href="' + esc(s.audioUrl) + '">聽</a>' : '') + '</div></div>';
        }
        h += '</div>';
      }
    } else {
      var list = communionSundays(2027), m, k, e, rows;
      h += '<div class="card"><div class="t1" style="margin-bottom:6px">2027　' + esc(C.theme) + '</div>';
      for (m = 0; m < 12; m++) {
        rows = [];
        for (k = 0; k < list.length; k++) {
          if (list[k].getMonth() === m) { rows.push({ s: (m + 1) * 100 + addDays(list[k], -1).getDate(), x: '聖餐　週六 ' + md(addDays(list[k], -1)) + '、主日 ' + md(list[k]) }); }
        }
        for (k = 0; k < D.events2027.length; k++) {
          e = D.events2027[k];
          if (e.m === m + 1) { rows.push({ s: e.s || (e.m * 100), x: e.label + '　' + e.t }); }
        }
        rows.sort(function (a, b) { return a.s - b.s; });
        if (rows.length) {
          h += '<div class="mo"><div class="m">' + (m + 1) + '月</div><div>' + rows.map(function (r) { return esc(r.x); }).join('<br>') + '</div></div>';
        }
      }
      h += '</div><div class="note">聖餐日期依「每月第一週，二、六、八月提前一週」推算；標「暫定」或「日期請看公告」的項目還沒定案。一切以教會公告為準。</div>';
      h += '<div class="card tint"><div class="t1">放進你的手機行事曆</div><p>下載後用行事曆開啟。有確切日期的項目與聖餐日會一起加入。</p><div class="row"><button class="btn fill" data-act="ics">下載行事曆</button></div></div>';
    }
    return h;
  }

  /* ---------- 小家 ---------- */
  function weekNo(d) { return Math.floor(dayOfYear(d) / 7); }
  function getL() { return lsGet('xp_leader', null); }
  function absentIds(L, dateStr) { var r = [], i, a = L.att[dateStr] || {}; for (i = 0; i < L.members.length; i++) { if (a[L.members[i].id] === false) { r.push(L.members[i]); } } return r; }
  function careList(L) {
    var dates = [], k, i, out = [], last2;
    for (k in L.att) { if (L.att.hasOwnProperty(k)) { dates.push(k); } }
    dates.sort();
    if (dates.length < 2) { return out; }
    last2 = dates.slice(dates.length - 2);
    for (i = 0; i < L.members.length; i++) {
      if ((L.att[last2[0]] || {})[L.members[i].id] === false && (L.att[last2[1]] || {})[L.members[i].id] === false) { out.push(L.members[i]); }
    }
    return out;
  }
  function vHome() {
    var L = getL(), h = hd(C.church, '小家');
    if (!L) {
      h += '<div class="card"><div class="t1">我想找一個小家</div><p>小家是屬靈的家人，彼此交接、禱告。請聯絡教會，牧者會陪你找到適合的小家。</p><div class="row">' + linkBtn(C.phone ? '打電話給教會' : '請洽教會', telHref(), true) + '</div></div>';
      h += '<div class="card tint"><div class="t1">我是小家長</div><p>點名、問候、每週兩題、一鍵回報，在這裡一頁完成。資料只存在這支手機。</p><div class="row"><button class="btn fill" data-act="leaderOn">開啟小家長工作台</button></div></div>';
      return h;
    }
    var today = iso(new Date()), date = L.date || today, att = L.att[date] || {}, i, yes = 0, cl = careList(L);
    for (i = 0; i < L.members.length; i++) { if (att[L.members[i].id] === true) { yes++; } }
    h += '<div class="card"><div class="lab">小家名稱</div><input type="text" id="lname" data-ch="lname" value="' + esc(L.name || '') + '" placeholder="例如：平安小家"></div>';
    h += '<div class="card"><div class="lab">本週點名</div><input type="date" id="ldate" data-ch="ldate" value="' + esc(date) + '"><div class="mut" style="margin:10px 0 4px">到 ' + yes + ' / ' + L.members.length + '　點一下就好</div>';
    for (i = 0; i < L.members.length; i++) {
      var m = L.members[i], st = att[m.id];
      h += '<div class="mrow"><div style="font-size:1.1rem">' + esc(m.name) + '</div><div class="row" style="align-items:center;gap:4px"><button class="tg' + (st === true ? ' on' : '') + '" data-act="att" data-id="' + m.id + '">' + (st === true ? '到' : (st === false ? '未到' : '點名')) + '</button><button class="x" aria-label="移除 ' + esc(m.name) + '" data-act="delMember" data-id="' + m.id + '">×</button></div></div>';
    }
    h += '<div class="row" style="margin-top:12px"><input type="text" id="newm" placeholder="新增成員姓名" style="flex:1"><button class="btn fill" style="flex:0 0 88px" data-act="addMember">加入</button></div></div>';
    if (cl.length) {
      h += '<div class="card"><div class="lab">這週可以問候</div><div class="mut" style="margin-bottom:6px">只是提醒，不下判斷。問候是陪伴，不是追蹤。</div>';
      for (i = 0; i < cl.length; i++) { h += '<div class="li"><div><b>' + esc(cl[i].name) + '</b><div class="mut" style="font-size:.9rem">這陣子沒有見面，可以問候一下</div></div></div>'; }
      h += '</div>';
    }
    var q = D.questions[weekNo(new Date()) % D.questions.length];
    h += '<div class="card"><div class="row" style="justify-content:space-between"><div class="t1">本週兩題</div><span class="mut" style="font-size:.85rem">範例</span></div>' +
      '<div class="q"><b>1. ' + esc(q.q1) + '</b><div class="a">' + esc(q.a1) + '</div>→ ' + esc(q.x1) + '</div><div class="hr"></div>' +
      '<div class="q"><b>2. ' + esc(q.q2) + '</b><div class="a">' + esc(q.a2) + '</div>→ ' + esc(q.x2) + '</div></div>';
    h += '<div class="card tint"><div class="t1">回報給陪伴你的牧者</div><p>按一下，產生這週的簡短回報，再用 LINE 或簡訊傳出。</p><div class="row"><button class="btn fill" data-act="report">一鍵回報</button></div></div>';
    h += '<div class="note">這一頁的資料只存在這支手機，不會上傳。換手機或清除資料就會消失。</div>';
    h += '<div class="row"><button class="btn sm" data-act="leaderOff">關閉並清除小家長資料</button></div>';
    return h;
  }
  function leaderAct(act, el) {
    var L = getL(), id, i, d;
    if (act === 'leaderOn') { lsSet('xp_leader', { name: '', date: iso(new Date()), members: [], att: {}, seq: 1 }); return true; }
    if (!L) { return false; }
    if (act === 'leaderOff') { if (window.confirm('確定要清除小家長資料嗎？')) { try { localStorage.removeItem('xp_leader'); } catch (e) {} return true; } return false; }
    if (act === 'addMember') {
      var inp = document.getElementById('newm'), nm = inp ? inp.value.replace(/^\s+|\s+$/g, '') : '';
      if (!nm) { toast('請先輸入姓名'); return false; }
      L.members.push({ id: 'm' + L.seq, name: nm }); L.seq++; lsSet('xp_leader', L); return true;
    }
    if (act === 'delMember') {
      id = el.getAttribute('data-id');
      if (!window.confirm('要移除這位成員嗎？')) { return false; }
      for (i = L.members.length - 1; i >= 0; i--) { if (L.members[i].id === id) { L.members.splice(i, 1); } }
      lsSet('xp_leader', L); return true;
    }
    if (act === 'att') {
      id = el.getAttribute('data-id'); d = L.date || iso(new Date());
      if (!L.att[d]) { L.att[d] = {}; }
      L.att[d][id] = (L.att[d][id] === true) ? false : true;
      lsSet('xp_leader', L); return true;
    }
    if (act === 'report') {
      d = L.date || iso(new Date());
      var a = L.att[d] || {}, y = 0, ab = absentIds(L, d), cl = careList(L), names = [], t;
      for (i = 0; i < L.members.length; i++) { if (a[L.members[i].id] === true) { y++; } }
      t = (L.name || '小家') + '　' + md(parse(d)) + ' 聚會\n到 ' + y + ' / ' + L.members.length;
      if (ab.length) { for (i = 0; i < ab.length; i++) { names.push(ab[i].name); } t += '\n未到：' + names.join('、'); }
      if (cl.length) { names = []; for (i = 0; i < cl.length; i++) { names.push(cl[i].name); } t += '\n可以問候：' + names.join('、'); }
      if (navigator.share) { navigator.share({ text: t }).catch(function () {}); }
      else if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { toast('已複製，可貼到 LINE'); }); }
      else { window.prompt('複製回報內容', t); }
      return false;
    }
    return false;
  }

  /* ---------- 旅程 ---------- */
  function vJourney() {
    var J = lsGet('xp_journey', {}), cur = 0, i, s, h = hd(C.church, '我的旅程', '沒有分數，也不排名。只是看看，今天走到哪裡了。');
    for (i = 0; i < D.stations.length; i++) { if (!J[D.stations[i].n]) { cur = D.stations[i].n; break; } }
    h += '<div class="card"><div class="verse" style="font-size:1.1rem;margin:0 0 6px">我是葡萄樹，你們是枝子；常在我裡面的，我也常在他裡面，這人就多結果子。</div><div class="mut" style="font-size:.9rem">約翰福音 15:5</div></div>';
    for (i = 0; i < D.stations.length; i++) {
      s = D.stations[i];
      var done = !!J[s.n], isCur = s.n === cur;
      h += '<div class="card"' + (isCur ? ' style="border:2px solid var(--navy)"' : '') + '><div class="row" style="align-items:center"><div class="num ' + (done ? 'done' : (isCur ? 'on' : '')) + '">' + (done ? '✓' : s.n) + '</div><div><div class="t1">' + esc(s.t) + (isCur ? '　<span class="chip">我正在這一站</span>' : '') + '</div><div class="mut">' + esc(s.d) + '</div></div></div>';
      if (isCur || s.n === 2) { h += stationLinks(s.n); }
      if (isCur) { h += '<div class="row" style="margin-top:12px"><button class="btn fill" data-act="stn" data-n="' + s.n + '">這一站我走完了</button></div>'; }
      else if (done) { h += '<div style="margin-top:8px"><button class="x" style="font-size:.9rem;min-width:0;text-decoration:underline" data-act="stn" data-n="' + s.n + '">改回還沒走完</button></div>'; }
      h += '</div>';
    }
    h += '<div class="note">這一頁只存在這支手機，只有你看得到。</div>';
    return h;
  }
  function stationLinks(n) {
    var h = '<div style="margin-top:8px">';
    function li(t, href, ext) { return '<a class="li" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><span>' + esc(t) + '</span><span class="ch">›</span></a>'; }
    if (n === 1) { h += li('第一次來教會', '#/more/first'); }
    if (n === 2) { h += li('今日經文與朗讀', '#/today') + li('讀經：321互動聖經', D.apps[1].u, true) + li('春季裝備課程', '#/gather/cal') + (telHref() ? li('受洗報名：打電話給教會', telHref()) : '<div class="li"><span>受洗報名：請洽牧者</span></div>'); }
    if (n === 3) { h += li('找一個小家', '#/home'); }
    if (n === 4) { h += (telHref() ? li('探索恩賜：與牧者聊聊', telHref()) : '<div class="li"><span>探索恩賜：請與牧者聊聊</span></div>'); }
    if (n === 5) { h += '<div class="li"><span>屬靈同伴（2）、屬靈父母（3）、屬靈戰友（5）</span></div>'; }
    return h + '</div>';
  }

  /* ---------- 更多 ---------- */
  function vMore(sub) {
    var h, i;
    if (sub === 'about') {
      h = hd(C.church, '認識新埔') + '<img class="hero" src="img/cover.jpg" alt="貴格會新埔教會" width="900" height="506"><div class="card navy"><div class="lab">2027 年度主題</div><div class="t1" style="font-size:1.5rem">' + esc(C.theme) + '</div><div class="mut">' + esc(C.themeSub) + '</div><div class="mut" style="margin-top:6px">' + esc(C.themeVerse) + '</div></div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:6px">五個團隊</div>';
      for (i = 0; i < D.teams.length; i++) { h += '<div class="li"><div class="row" style="align-items:center"><div class="num on">' + esc(D.teams[i].n) + '</div><div><b>' + esc(D.teams[i].t) + '</b><div class="mut" style="font-size:.9rem">' + esc(D.teams[i].line) + '：' + esc(D.teams[i].d.join('、')) + '</div></div></div></div>'; }
      h += '</div><div class="card"><div class="t1" style="margin-bottom:6px">四個牧區</div><div>' + esc(D.areas.join('　')) + '</div></div>';
      return h;
    }
    if (sub === 'first') {
      h = hd(C.church, '第一次來教會？', '三步帶你認識新埔');
      h += '<div class="card"><div class="lab">1　怎麼來</div><div>' + esc(C.address || '地址請洽教會') + '</div><div class="row" style="margin-top:12px">' + linkBtn('一鍵導航', mapHref(), true, true) + '</div></div>';
      h += '<div class="card"><div class="lab">2　來了做什麼</div><div>週六晚崇拜：' + esc(timeOf('sat') || '時間請洽教會') + '<br>主日禮拜：' + esc(timeOf('sun') || '時間請洽教會') + '</div><p class="mut">每月第一週有聖餐。到了教會，直接坐下來就好。</p></div>';
      h += '<div class="card tint"><div class="lab">3　想不想有人陪你</div><p>讓牧者或小家長陪你走一段。</p><div class="row">' + linkBtn(C.phone ? '打電話給教會' : '請洽教會', telHref(), true) + '</div></div>';
      return h;
    }
    if (sub === 'prayer') { return vPrayer(); }
    if (sub === 'staff') { return vStaff(); }
    if (sub === 'offering') {
      return hd(C.church, '奉獻') + '<div class="card"><div style="white-space:pre-line">' + esc(C.offering || '奉獻方式請洽教會。') + '</div></div>';
    }
    if (sub === 'apps') {
      h = hd(C.church, '延伸閱讀與操練') + '<div class="card">';
      for (i = 0; i < D.apps.length; i++) { h += '<a class="li" href="' + esc(D.apps[i].u) + '" target="_blank" rel="noopener"><span><b>' + esc(D.apps[i].n) + '</b><br><span class="mut" style="font-size:.9rem">' + esc(D.apps[i].d) + '</span></span><span class="ch">›</span></a>'; }
      return h + '</div>';
    }
    if (sub === 'guide') {
      var SH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 12v7h12v-7"/></svg>', PL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
      function st(n, t) { return '<div class="step"><div class="n">' + n + '</div><div>' + t + '</div></div>'; }
      h = hd(C.church, '使用說明', '一步一步，跟著做就會了');
      h += '<div class="card"><div class="t1" style="margin-bottom:4px">一、把新埔家放到手機主畫面</div><div class="lab">iPhone（用 Safari 開啟）</div>' +
        st(1, '打開 Safari，進入新埔家的網址。') + st(2, '點畫面最下方的「分享」圖示 ' + SH + '。') + st(3, '往上滑，找到「加入主畫面」 ' + PL + '，點一下。') + st(4, '名稱維持「新埔家」，按右上角「加入」。') + st(5, '回到手機桌面，點「新埔家」圖示，就能像 App 一樣開啟。') +
        '<div class="lab" style="margin-top:14px">Android（用 Chrome 開啟）</div>' +
        st(1, '打開 Chrome，進入新埔家的網址。') + st(2, '點右上角「⋮」選單。') + st(3, '點「安裝應用程式」或「加到主畫面」。') + st(4, '按「安裝」，桌面就會出現新埔家。') + '</div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:4px">二、調整字的大小</div>' + st(1, '點下方「更多」。') + st(2, '點「設定」。') + st(3, '在「字級」選「標準」、「大」或「特大」，畫面馬上變大變小。') + '</div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:4px">三、聽經文</div>' + st(1, '點下方「今天」。') + st(2, '找到「今日經文」，按「聽這段經文」。') + st(3, '想停下來，再按一次同一個按鈕。') + '<p class="mut">如果沒有聲音，請確認手機沒有靜音，音量有打開。</p></div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:4px">四、把 2027 行事曆放進手機</div>' + st(1, '點下方「聚會」，再點上方「行事曆」。') + st(2, '往下滑到「放進你的手機行事曆」，按「下載行事曆」。') + st(3, '下載完成後，點開檔案，選「加入全部」。') + '</div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:4px">五、小家長怎麼點名</div>' + st(1, '點下方「小家」，按「開啟小家長工作台」。') + st(2, '在「新增成員姓名」輸入名字，按「新增」，一個一個加進來。') + st(3, '每次聚會，確認上方日期，再點每位成員旁的按鈕，標示「到」或「沒到」。') + st(4, '連續兩次沒到的成員，會出現在「需要關心」，提醒你問候他。') + st(5, '最後按「一鍵回報」，用 LINE 或簡訊傳給陪伴你的牧者。') + '<p class="mut">名單只存在這支手機，教會不會收到。換手機前，請先做「備份」。</p></div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:4px">六、備份與還原</div>' + st(1, '點「更多」→「設定」，往下找到「備份與還原」。') + st(2, '按「備份」，會存下一個檔案，請傳給自己保存。') + st(3, '換新手機後，開啟新埔家，按「還原」，選剛才的檔案就回來了。') + '</div>';
      h += '<div class="card"><div class="t1" style="margin-bottom:4px">七、更新到最新版</div><p style="margin:0">平常不用做什麼，打開 App 時會自動換成新版。想確認的話：「更多」→「設定」→「檢查更新」。</p></div>';
      return h;
    }
    if (sub === 'settings') {
      var f = lsGet('xp_font', 0), ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      h = hd(C.church, '設定') + '<div class="card"><div class="lab">字級</div><div class="seg" style="margin-bottom:0">';
      var names = ['標準', '大', '特大'];
      for (i = 0; i < 3; i++) { h += '<button class="' + (f === i ? 'on' : '') + '" data-act="font" data-n="' + i + '">' + names[i] + '</button>'; }
      h += '</div></div><div class="card"><div class="lab">安裝到手機</div>';
      if (deferredPrompt) { h += '<div class="row"><button class="btn fill" data-act="install">安裝新埔家</button></div>'; }
      else if (ios) { h += '<p style="margin:0">用 Safari 開啟，點下方「分享」，再點「加入主畫面」。</p>'; }
      else { h += '<p style="margin:0">用瀏覽器選單的「安裝應用程式」或「加到主畫面」。</p>'; }
      h += '</div><div class="card"><div class="lab">備份與還原</div><p class="mut" style="margin-top:0">小家長名單、點名紀錄、旅程進度只存在這支手機。換手機或清除資料前，請先備份。</p><div class="row"><button class="btn fill" data-act="backup">備份</button><button class="btn" data-act="restore">還原</button></div></div>';
      h += '<div class="card"><div class="lab">版本與更新</div><p class="mut" style="margin-top:0">目前版本：' + esc(APPVER) + '</p><div class="row"><button class="btn" data-act="chkupd">檢查更新</button><button class="btn sm" data-act="hardupd">強制更新</button></div></div>';
      h += '<div class="card"><div class="lab">清除</div><div class="row"><button class="btn sm" data-act="clear">清除這支手機上的全部資料</button></div></div>';
      return h;
    }
    h = hd(C.church, '更多') + '<div class="card">';
    var items = [['about', '認識新埔'], ['first', '第一次來教會'], ['prayer', '代禱牆'], ['offering', '奉獻'], ['apps', '延伸閱讀與操練'], ['guide', '使用說明'], ['staff', '同工台'], ['settings', '設定']];
    for (i = 0; i < items.length; i++) { h += '<a class="li" href="#/more/' + items[i][0] + '"><span style="font-size:1.1rem">' + items[i][1] + '</span><span class="ch">›</span></a>'; }
    h += '</div><div class="note">即將推出：小家聊天室、受洗報名。</div>';
    return h;
  }


  /* ---------- 代禱牆與同工公告（後端：worker/xinpu-api.js） ---------- */
  var NS = { items: null, mine: [], staff: false, notes: null };
  function devId() { var d = lsGet('xp_dev', ''); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); lsSet('xp_dev', d); } return d; }
  function staffKey() { return lsGet('xp_staffkey', ''); }
  function api(method, path, body, cb) {
    var x = new XMLHttpRequest(), k = staffKey();
    x.open(method, C.apiUrl.replace(/\/+$/, '') + path); x.timeout = 12000;
    x.setRequestHeader('content-type', 'application/json'); if (k) { x.setRequestHeader('x-key', k); }
    x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} cb(j || { ok: false, err: 'bad' }); };
    x.onerror = x.ontimeout = function () { cb({ ok: false, err: 'net' }); };
    x.send(body ? JSON.stringify(body) : null);
  }
  function errText(j) { return j.err === 'net' ? '目前連不上網路，請稍後再試' : j.err === 'toomany' ? '今天送得有點多，明天再來' : j.err === 'auth' ? '同工密碼不對' : '沒有成功，請再試一次'; }
  function ago(ts) { var m = Math.floor((Date.now() - ts) / 60000); return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : Math.floor(m / 1440) + ' 天前'; }
  function prayerList() {
    var h = '', i, it, on;
    if (NS.items === null) { return '<p class="mut">讀取中…</p>'; }
    if (!NS.items.length) { return '<p class="mut">還沒有代禱事項。你可以是第一位。</p>'; }
    for (i = 0; i < NS.items.length; i++) {
      it = NS.items[i]; on = NS.mine.indexOf(it.id) >= 0;
      h += '<div class="li" style="display:block"><div style="white-space:pre-line">' + esc(it.body) + '</div><div class="mut" style="font-size:.9rem;margin-top:4px">' + esc(it.name || '一位家人') + '　' + ago(it.ts) + (it.scope === 'staff' ? '　（只給牧者與同工）' : '') + (it.answered ? '　已蒙應允' : '') + '</div>' +
        '<div class="row" style="margin-top:8px"><button class="btn sm' + (on ? ' fill' : '') + '" data-act="amen" data-id="' + it.id + '">' + (on ? '已為你禱告' : '我為你禱告') + '　' + it.amen + '</button>' +
        (NS.staff ? '<button class="btn sm" data-act="pans" data-id="' + it.id + '" data-on="' + (it.answered ? 0 : 1) + '">' + (it.answered ? '取消應允' : '標示已蒙應允') + '</button><button class="btn sm" data-act="pdel" data-id="' + it.id + '">刪除</button>' : '') + '</div></div>';
    }
    return h;
  }
  function prayerLoad() {
    api('GET', '/prayers?dev=' + encodeURIComponent(devId()), null, function (j) {
      var el = document.getElementById('plist');
      if (j.ok) { NS.items = j.items; NS.mine = j.mine || []; NS.staff = !!j.staff; } else if (NS.items === null) { NS.items = []; if (el) { el.innerHTML = '<p class="mut">' + esc(errText(j)) + '</p>'; return; } }
      el = document.getElementById('plist'); if (el) { el.innerHTML = prayerList(); }
    });
  }
  function noteList() {
    var h = '', i, it;
    if (NS.notes === null) { return '<p class="mut">讀取中…</p>'; }
    if (!NS.notes.length) { return '<p class="mut">目前沒有公告。</p>'; }
    for (i = 0; i < NS.notes.length; i++) {
      it = NS.notes[i];
      h += '<div class="li" style="display:block"><b>' + (it.pin ? '置頂　' : '') + esc(it.title) + '</b><div style="white-space:pre-line;margin-top:4px">' + esc(it.body) + '</div><div class="mut" style="font-size:.9rem;margin-top:4px">' + ago(it.ts) + '</div><div class="row" style="margin-top:8px"><button class="btn sm" data-act="ndel" data-id="' + it.id + '">刪除</button></div></div>';
    }
    return h;
  }
  function noteLoad() {
    api('GET', '/notices', null, function (j) {
      var el = document.getElementById('nlist');
      if (j.ok) { NS.notes = j.items; } else { NS.notes = null; if (j.err === 'auth') { lsSet('xp_staffkey', ''); route(true); toast('同工密碼不對'); return; } if (el) { el.innerHTML = '<p class="mut">' + esc(errText(j)) + '</p>'; } return; }
      el = document.getElementById('nlist'); if (el) { el.innerHTML = noteList(); }
    });
  }
  function soon(title, sub) { return hd(C.church, title, sub) + '<div class="card"><p style="margin:0">這個功能還在預備中，開通後會直接出現在這裡。</p></div>'; }
  function vPrayer() {
    if (!C.apiUrl) { return soon('代禱牆', '一起為彼此禱告'); }
    setTimeout(prayerLoad, 0);
    return hd(C.church, '代禱牆', '把重擔交給神，也讓家人為你禱告') +
      '<div class="card"><div class="lab">寫下代禱事項</div><input class="inp" id="pname" maxlength="20" placeholder="你的稱呼（可以不填）" style="width:100%;margin-bottom:8px"><textarea class="inp" id="pbody" maxlength="500" rows="4" placeholder="想請大家為什麼事禱告？" style="width:100%"></textarea>' +
      '<label style="display:block;margin:10px 0"><input type="checkbox" id="pstaff"> 只給牧者與同工看</label><div class="row"><button class="btn fill" data-act="psend">送出</button></div><p class="mut" style="margin-bottom:0">請不要寫別人的隱私或身分證、帳號等資料。</p></div>' +
      '<div class="card"><div class="lab">大家的代禱</div><div id="plist">' + prayerList() + '</div></div>';
  }
  function vStaff() {
    if (!C.apiUrl) { return soon('同工台', '同工公告'); }
    if (!staffKey()) {
      return hd(C.church, '同工台', '只有同工可以進來') + '<div class="card"><input class="inp" id="skey" type="password" placeholder="同工密碼" style="width:100%" autocomplete="off"><div class="row" style="margin-top:10px"><button class="btn fill" data-act="slogin">進入</button></div></div>';
    }
    setTimeout(function () { noteLoad(); prayerLoad(); }, 0);
    return hd(C.church, '同工台', '同工公告') +
      '<div class="card"><div class="lab">發一則公告</div><input class="inp" id="ntitle" maxlength="60" placeholder="標題" style="width:100%;margin-bottom:8px"><textarea class="inp" id="nbody" maxlength="1500" rows="4" placeholder="內容" style="width:100%"></textarea><label style="display:block;margin:10px 0"><input type="checkbox" id="npin"> 置頂</label><div class="row"><button class="btn fill" data-act="nsend">發佈</button></div></div>' +
      '<div class="card"><div class="lab">同工公告</div><div id="nlist">' + noteList() + '</div></div>' +
      '<div class="card"><div class="lab">代禱（含只給同工看的）</div><div id="plist">' + prayerList() + '</div></div>' +
      '<div class="row"><button class="btn sm" data-act="slogout">登出同工台</button></div>';
  }
  function netAct(act, el) {
    var v = function (id) { var e = document.getElementById(id); return e ? e.value : ''; }, id = +el.getAttribute('data-id');
    if (act === 'psend') {
      if (v('pbody').replace(/\s/g, '').length < 2) { toast('請先寫下代禱事項'); return true; }
      api('POST', '/prayer', { body: v('pbody'), name: v('pname'), scope: document.getElementById('pstaff').checked ? 'staff' : 'all', dev: devId() }, function (j) {
        if (j.ok) { document.getElementById('pbody').value = ''; toast('已送出，謝謝你'); prayerLoad(); } else { toast(errText(j)); }
      }); return true;
    }
    if (act === 'amen') { api('POST', '/amen', { id: id, dev: devId() }, function (j) { if (j.ok) { prayerLoad(); } else { toast(errText(j)); } }); return true; }
    if (act === 'pdel') { if (window.confirm('確定刪除這則代禱？')) { api('POST', '/prayer/del', { id: id }, function (j) { if (j.ok) { prayerLoad(); } else { toast(errText(j)); } }); } return true; }
    if (act === 'pans') { api('POST', '/prayer/answered', { id: id, on: el.getAttribute('data-on') === '1' }, function (j) { if (j.ok) { prayerLoad(); } else { toast(errText(j)); } }); return true; }
    if (act === 'slogin') { lsSet('xp_staffkey', v('skey')); api('GET', '/auth', null, function (j) { if (j.ok) { route(false); } else { lsSet('xp_staffkey', ''); toast(j.err === 'net' ? errText(j) : '同工密碼不對'); } }); return true; }
    if (act === 'slogout') { lsSet('xp_staffkey', ''); NS.notes = null; NS.staff = false; NS.items = null; route(false); return true; }
    if (act === 'nsend') {
      if (!v('ntitle').replace(/\s/g, '')) { toast('請先寫標題'); return true; }
      api('POST', '/notice', { title: v('ntitle'), body: v('nbody'), pin: document.getElementById('npin').checked }, function (j) {
        if (j.ok) { document.getElementById('ntitle').value = ''; document.getElementById('nbody').value = ''; toast('已發佈'); noteLoad(); } else { toast(errText(j)); }
      }); return true;
    }
    if (act === 'ndel') { if (window.confirm('確定刪除這則公告？')) { api('POST', '/notice/del', { id: id }, function (j) { if (j.ok) { noteLoad(); } else { toast(errText(j)); } }); } return true; }
    return false;
  }

  /* ---------- 備份與還原 ---------- */
  var BK = ['xp_leader', 'xp_journey', 'xp_font'];
  function backupNow() {
    var o = { app: 'xinpu', v: 1, at: iso(new Date()), data: {} }, i, v;
    for (i = 0; i < BK.length; i++) { v = lsGet(BK[i], null); if (v !== null) { o.data[BK[i]] = v; } }
    var blob = new Blob([JSON.stringify(o)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'xinpu-backup-' + o.at + '.json'; document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
    toast('已產生備份檔，請保存好');
  }
  function restorePick() {
    var inp = document.getElementById('bkfile');
    if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.id = 'bkfile'; inp.accept = '.json,application/json'; inp.style.display = 'none'; document.body.appendChild(inp); }
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; inp.value = '';
      if (!f) { return; }
      var r = new FileReader();
      r.onload = function () {
        var o = null, i, n = 0;
        try { o = JSON.parse(String(r.result)); } catch (e) { o = null; }
        if (!o || o.app !== 'xinpu' || !o.data) { toast('這不是新埔家的備份檔'); return; }
        if (!window.confirm('還原會用備份檔取代這支手機上的小家長資料與旅程進度，確定嗎？')) { return; }
        for (i = 0; i < BK.length; i++) { if (o.data.hasOwnProperty(BK[i])) { lsSet(BK[i], o.data[BK[i]]); n++; } }
        applyFont(); route(true); toast('已還原 ' + n + ' 項資料');
      };
      r.onerror = function () { toast('檔案讀不進來'); };
      r.readAsText(f);
    };
    inp.click();
  }

  /* ---------- 自動更新（照 321 App 的規格）---------- */
  var APPVER = (function () { var m = document.querySelector('meta[name="xp-ver"]'); return m ? m.getAttribute('content') : '0'; })();
  var UPD = { reg: null, target: '', pending: false };
  function isBusy() {
    var a = document.activeElement;
    try { if (window.speechSynthesis && window.speechSynthesis.speaking) { return true; } } catch (e) {}
    return !!(a && a.tagName === 'INPUT' && a.value);
  }
  function ssGet(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function verFetch(ok, fail) {
    var x = new XMLHttpRequest();
    x.open('GET', 'version.json?t=' + Date.now(), true);
    try { x.setRequestHeader('Cache-Control', 'no-cache'); } catch (e) {}
    x.timeout = 15000;
    x.onload = function () { if (x.status >= 200 && x.status < 300) { try { ok(JSON.parse(x.responseText)); return; } catch (e) {} } if (fail) { fail(); } };
    x.onerror = x.ontimeout = function () { if (fail) { fail(); } };
    x.send();
  }
  function updBar(on) {
    var b = document.getElementById('updbar');
    if (!on) { if (b) { b.parentNode.removeChild(b); } return; }
    if (!b) { b = document.createElement('div'); b.id = 'updbar'; b.className = 'updbar'; b.onclick = function () { applyUpdate(false); }; document.body.appendChild(b); }
    b.textContent = '已有新版本，點這裡立即更新';
  }
  function reloadFresh() { if (window.__reloading) { return; } window.__reloading = 1; location.replace(location.pathname + '?u=' + Date.now() + location.hash); }
  function applyUpdate(hard) {
    updBar(false); toast('更新中…');
    ssSet('updTry', UPD.target || 'x');
    if (!hard && navigator.serviceWorker && UPD.reg) {
      try { if (UPD.reg.waiting) { UPD.reg.waiting.postMessage('skip'); } UPD.reg.update(); } catch (e) {}
      setTimeout(reloadFresh, 900); return;
    }
    ssSet('updHard', UPD.target || 'x');
    var done = 0, fin = function () { if (!done) { done = 1; reloadFresh(); } };
    try {
      if (window.caches && caches.keys) {
        caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('xinpu-') === 0; }).map(function (k) { return caches['delete'](k); })); })['catch'](function () {});
      }
      if (UPD.reg) { UPD.reg.unregister().then(function () { setTimeout(fin, 300); }, fin); }
    } catch (e) {}
    setTimeout(fin, 1500);
  }
  function onNewVersion(v) {
    if (!v || v === APPVER) { return; }
    UPD.target = v;
    if (isBusy()) { UPD.pending = true; updBar(true); return; }
    if (ssGet('updHard') === v) { updBar(true); return; }
    applyUpdate(ssGet('updTry') === v);
  }
  function updIdle() { if (UPD.pending && !isBusy()) { UPD.pending = false; onNewVersion(UPD.target); } }
  function checkUpdate(manual) {
    if (navigator.onLine === false) { if (manual) { toast('目前沒有網路'); } return; }
    try { if (UPD.reg) { UPD.reg.update(); } } catch (e) {}
    verFetch(function (j) {
      if (j && j.v && j.v !== APPVER) { onNewVersion(j.v); } else if (manual) { toast('已是最新版本'); }
    }, function () { if (manual) { toast('目前沒有網路'); } });
  }
  function initUpdate() {
    if (!/^https?:/.test(location.protocol)) { return; }
    if (/[?&]u=\d+/.test(location.search) && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }
    if ('serviceWorker' in navigator) {
      var sw = navigator.serviceWorker;
      sw.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        UPD.reg = reg;
        var track = function (w) { if (w) { w.addEventListener('statechange', function () { if (w.state === 'installed' && sw.controller) { checkUpdate(0); } }); } };
        track(reg.installing); track(reg.waiting);
        reg.addEventListener('updatefound', function () { track(reg.installing); });
      })['catch'](function () {});
      sw.addEventListener('message', function (e) { var d = e.data || {}; if (d.t === 'sw-updated' && d.v && d.v !== APPVER) { onNewVersion(d.v); } });
      sw.addEventListener('controllerchange', function () { if (UPD.target && !isBusy()) { reloadFresh(); } });
    }
    setTimeout(function () { checkUpdate(0); }, 2500);
    setInterval(function () { checkUpdate(0); }, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { checkUpdate(0); } });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { checkUpdate(0); } });
    window.addEventListener('online', function () { checkUpdate(0); });
  }

  /* ---------- 遠端內容（content.json）：只改內容，不用改程式、不用升版 ---------- */
  var FEED_KEYS = ['news', 'sermons', 'times', 'address', 'mapUrl', 'phone', 'liveUrl', 'offering', 'events'];
  function applyFeed(f) {
    var i, k, v;
    if (!f || typeof f !== 'object') { return false; }
    for (i = 0; i < FEED_KEYS.length; i++) {
      k = FEED_KEYS[i]; v = f[k];
      if (v === undefined || v === null || v === '') { continue; }
      if (k === 'times') { if (v.saturday) { C.times.saturday = v.saturday; } if (v.sunday) { C.times.sunday = v.sunday; } continue; }
      if (k === 'events') { if (v.length) { D.events2027 = v; } continue; }
      if ((k === 'news' || k === 'sermons') && !v.length) { continue; }
      C[k] = v;
    }
    return true;
  }
  function loadFeed() {
    var url = C.feedUrl;
    if (!url) { return; }
    applyFeed(lsGet('xp_feed', null));
    if (!window.fetch) { return; }
    var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) { ctl.abort(); } }, 8000);
    fetch(url + (url.indexOf('?') < 0 ? '?t=' + Date.now() : ''), { cache: 'no-cache', signal: ctl ? ctl.signal : undefined }).then(function (r) {
      clearTimeout(tm); if (!r.ok) { throw new Error('http'); } return r.json();
    }).then(function (f) { if (applyFeed(f)) { lsSet('xp_feed', f); route(true); } })['catch'](function () { clearTimeout(tm); });
  }

  /* ---------- router ---------- */
  var ICON = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>',
    gather: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    home: '<path d="M4 11l8-6 8 6v9H4z"/><path d="M10 20v-5h4v5"/>',
    journey: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 000-8h-4a4 4 0 010-8h6"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
  };
  var TABS = [['today', '今天'], ['gather', '聚會'], ['home', '小家'], ['journey', '旅程'], ['more', '更多']];
  var VIEWS = { today: vToday, gather: vGather, home: vHome, journey: vJourney, more: vMore };
  function setTab(cur) {
    var h = '', i;
    for (i = 0; i < TABS.length; i++) {
      h += '<a href="#/' + TABS[i][0] + '" class="' + (TABS[i][0] === cur ? 'on' : '') + '"' + (TABS[i][0] === cur ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[TABS[i][0]] + '</svg><span>' + TABS[i][1] + '</span></a>';
    }
    tabnav.innerHTML = h;
  }
  function route(keep) {
    var p = location.hash.replace(/^#\/?/, '').split('/'), tab = VIEWS[p[0]] ? p[0] : 'today', y = window.pageYOffset;
    view.innerHTML = VIEWS[tab](p[1] || '');
    updIdle();
    setTab(tab);
    window.scrollTo(0, keep ? y : 0);
  }
  function applyFont() { var f = lsGet('xp_font', 0); document.documentElement.style.setProperty('--fs', [17, 19.5, 22][f] + 'px'); }

  document.addEventListener('click', function (e) {
    var el = e.target, act, n, J;
    while (el && el !== document && !(el.getAttribute && el.getAttribute('data-act'))) { el = el.parentNode; }
    if (!el || el === document) { return; }
    act = el.getAttribute('data-act');
    if (act === 'speak') {
      if (!window.speechSynthesis) { toast('這支手機不支援朗讀'); return; }
      if (window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); return; }
      var u = new SpeechSynthesisUtterance(el.getAttribute('data-t')); u.lang = 'zh-TW'; u.rate = 0.9; window.speechSynthesis.speak(u); return;
    }
    if (act === 'ics') { downloadICS(); return; }
    if (act === 'font') { lsSet('xp_font', +el.getAttribute('data-n')); applyFont(); route(true); return; }
    if (act === 'install') { if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; route(true); } return; }
    if (act === 'backup') { backupNow(); return; }
    if (act === 'restore') { restorePick(); return; }
    if (act === 'chkupd') { checkUpdate(1); return; }
    if (act === 'hardupd') { UPD.target = UPD.target || 'x'; applyUpdate(true); return; }
    if (act === 'clear') { if (window.confirm('確定要清除這支手機上的全部資料嗎？')) { try { localStorage.clear(); } catch (x) {} applyFont(); route(true); toast('已清除'); } return; }
    if (act === 'stn') { n = el.getAttribute('data-n'); J = lsGet('xp_journey', {}); J[n] = !J[n]; lsSet('xp_journey', J); route(true); return; }
    if (netAct(act, el)) { return; }
    if (leaderAct(act, el)) { route(true); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target, c = el.getAttribute && el.getAttribute('data-ch'), L = getL();
    if (!c || !L) { return; }
    if (c === 'lname') { L.name = el.value; lsSet('xp_leader', L); }
    if (c === 'ldate') { L.date = el.value || iso(new Date()); lsSet('xp_leader', L); route(true); }
  });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; });
  window.addEventListener('hashchange', function () { route(false); });
  applyFont();
  loadFeed();
  route(false);
  initUpdate();
})();
