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
    var h = hd(C.church, '平安', dateText(now) + (commKind(now) === 'sun' ? '・聖餐主日' : ''));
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
          if (list[k].getMonth() === m) { rows.push('聖餐　週六 ' + md(addDays(list[k], -1)) + '、主日 ' + md(list[k])); }
        }
        for (k = 0; k < D.events2027.length; k++) {
          e = D.events2027[k];
          if (e.m === m + 1) { rows.push(e.label + '　' + e.t); }
        }
        if (rows.length) {
          h += '<div class="mo"><div class="m">' + (m + 1) + '月</div><div>' + rows.join('<br>') + '</div></div>';
        }
      }
      h += '</div><div class="note">聖餐日期依「每月第一週，二、六、八月提前一週」推算，仍以教會公告為準。</div>';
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
      h = hd(C.church, '認識新埔') + '<div class="card navy"><div class="lab">2027 年度主題</div><div class="t1" style="font-size:1.5rem">' + esc(C.theme) + '</div><div class="mut">' + esc(C.themeSub) + '</div><div class="mut" style="margin-top:6px">' + esc(C.themeVerse) + '</div></div>';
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
    if (sub === 'offering') {
      return hd(C.church, '奉獻') + '<div class="card"><div style="white-space:pre-line">' + esc(C.offering || '奉獻方式請洽教會。') + '</div></div>';
    }
    if (sub === 'apps') {
      h = hd(C.church, '延伸閱讀與操練') + '<div class="card">';
      for (i = 0; i < D.apps.length; i++) { h += '<a class="li" href="' + esc(D.apps[i].u) + '" target="_blank" rel="noopener"><span><b>' + esc(D.apps[i].n) + '</b><br><span class="mut" style="font-size:.9rem">' + esc(D.apps[i].d) + '</span></span><span class="ch">›</span></a>'; }
      return h + '</div>';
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
      h += '</div><div class="card"><div class="lab">這支手機上的資料</div><p class="mut" style="margin-top:0">小家長資料、旅程進度都只存在這支手機。</p><div class="row"><button class="btn sm" data-act="clear">清除這支手機上的全部資料</button></div></div>';
      return h;
    }
    h = hd(C.church, '更多') + '<div class="card">';
    var items = [['about', '認識新埔'], ['first', '第一次來教會'], ['offering', '奉獻'], ['apps', '延伸閱讀與操練'], ['settings', '設定']];
    for (i = 0; i < items.length; i++) { h += '<a class="li" href="#/more/' + items[i][0] + '"><span style="font-size:1.1rem">' + items[i][1] + '</span><span class="ch">›</span></a>'; }
    h += '</div><div class="note">即將推出：代禱牆、小家聊天室、同工台、受洗報名。</div>';
    return h;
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
    if (act === 'clear') { if (window.confirm('確定要清除這支手機上的全部資料嗎？')) { try { localStorage.clear(); } catch (x) {} applyFont(); route(true); toast('已清除'); } return; }
    if (act === 'stn') { n = el.getAttribute('data-n'); J = lsGet('xp_journey', {}); J[n] = !J[n]; lsSet('xp_journey', J); route(true); return; }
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
  route(false);
  if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); }
})();
