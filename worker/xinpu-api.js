/* 新埔家後端（Cloudflare Worker + D1）：代禱牆、同工公告。
   綁定：D1 → 變數名 DB；Secret → STAFF_KEY（同工密碼，自己設定）。 */
var DAY = 86400000;
function cors(h) { h = h || {}; h['Access-Control-Allow-Origin'] = '*'; h['Access-Control-Allow-Headers'] = 'content-type,x-key'; h['Access-Control-Allow-Methods'] = 'GET,POST,OPTIONS'; return h; }
function J(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: cors({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }) }); }
var ready = false;
async function init(DB) {
  if (ready) { return; }
  await DB.batch([
    DB.prepare('CREATE TABLE IF NOT EXISTS prayer(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, name TEXT, body TEXT, scope TEXT, amen INTEGER DEFAULT 0, answered INTEGER DEFAULT 0, dev TEXT)'),
    DB.prepare('CREATE TABLE IF NOT EXISTS amen(pid INTEGER, dev TEXT, PRIMARY KEY(pid,dev))'),
    DB.prepare('CREATE TABLE IF NOT EXISTS notice(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, title TEXT, body TEXT, pin INTEGER DEFAULT 0)')
  ]);
  ready = true;
}
function clip(s, n) { return String(s == null ? '' : s).replace(/\s+$/, '').slice(0, n); }
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') { return new Response(null, { status: 204, headers: cors() }); }
    var u = new URL(req.url), p = u.pathname.replace(/\/+$/, '') || '/', DB = env.DB, now = Date.now();
    if (!DB) { return J({ ok: false, err: 'nodb' }, 500); }
    await init(DB);
    var staff = !!env.STAFF_KEY && req.headers.get('x-key') === env.STAFF_KEY;
    var b = {};
    if (req.method === 'POST') { try { b = await req.json(); } catch (e) { return J({ ok: false, err: 'badjson' }, 400); } }
    if (p === '/') { return J({ ok: true, service: 'xinpu-api', v: 1, staffKey: !!env.STAFF_KEY }); }
    if (p === '/auth') { return J({ ok: staff }); }
    if (p === '/prayers' && req.method === 'GET') {
      var dev = clip(u.searchParams.get('dev'), 60);
      await DB.prepare('DELETE FROM prayer WHERE ts<?').bind(now - 120 * DAY).run();
      var q = staff ? 'SELECT id,ts,name,body,scope,amen,answered FROM prayer ORDER BY id DESC LIMIT 200'
                    : "SELECT id,ts,name,body,scope,amen,answered FROM prayer WHERE scope='all' ORDER BY id DESC LIMIT 100";
      var r = (await DB.prepare(q).all()).results || [];
      var mine = dev ? ((await DB.prepare('SELECT pid FROM amen WHERE dev=?').bind(dev).all()).results || []).map(function (x) { return x.pid; }) : [];
      return J({ ok: true, staff: staff, items: r, mine: mine });
    }
    if (p === '/prayer' && req.method === 'POST') {
      var body = clip(b.body, 500), name = clip(b.name, 20), scope = b.scope === 'staff' ? 'staff' : 'all', d = clip(b.dev, 60);
      if (body.length < 2) { return J({ ok: false, err: 'empty' }, 400); }
      var c = await DB.prepare('SELECT COUNT(*) n FROM prayer WHERE dev=? AND ts>?').bind(d, now - DAY).first();
      if (d && c && c.n >= 5) { return J({ ok: false, err: 'toomany' }, 429); }
      var c2 = await DB.prepare('SELECT COUNT(*) n FROM prayer WHERE ts>?').bind(now - DAY).first();
      if (c2 && c2.n >= 300) { return J({ ok: false, err: 'full' }, 429); }
      await DB.prepare('INSERT INTO prayer(ts,name,body,scope,dev) VALUES(?,?,?,?,?)').bind(now, name, body, scope, d).run();
      return J({ ok: true });
    }
    if (p === '/amen' && req.method === 'POST') {
      var id = +b.id, d2 = clip(b.dev, 60);
      if (!id || !d2) { return J({ ok: false, err: 'bad' }, 400); }
      var had = await DB.prepare('SELECT 1 x FROM amen WHERE pid=? AND dev=?').bind(id, d2).first();
      if (had) { await DB.batch([DB.prepare('DELETE FROM amen WHERE pid=? AND dev=?').bind(id, d2), DB.prepare('UPDATE prayer SET amen=MAX(amen-1,0) WHERE id=?').bind(id)]); }
      else { await DB.batch([DB.prepare('INSERT INTO amen(pid,dev) VALUES(?,?)').bind(id, d2), DB.prepare('UPDATE prayer SET amen=amen+1 WHERE id=?').bind(id)]); }
      return J({ ok: true, on: !had });
    }
    if (p === '/notices' && req.method === 'GET') {
      if (!staff) { return J({ ok: false, err: 'auth' }, 401); }
      await DB.prepare('DELETE FROM notice WHERE ts<? AND pin=0').bind(now - 180 * DAY).run();
      var n = (await DB.prepare('SELECT id,ts,title,body,pin FROM notice ORDER BY pin DESC, id DESC LIMIT 100').all()).results || [];
      return J({ ok: true, items: n });
    }
    /* 以下都要同工密碼 */
    if (!staff) { return J({ ok: false, err: 'auth' }, 401); }
    if (p === '/notice' && req.method === 'POST') {
      var t = clip(b.title, 60), bd = clip(b.body, 1500);
      if (!t) { return J({ ok: false, err: 'empty' }, 400); }
      await DB.prepare('INSERT INTO notice(ts,title,body,pin) VALUES(?,?,?,?)').bind(now, t, bd, b.pin ? 1 : 0).run();
      return J({ ok: true });
    }
    if (p === '/notice/del' && req.method === 'POST') { await DB.prepare('DELETE FROM notice WHERE id=?').bind(+b.id).run(); return J({ ok: true }); }
    if (p === '/prayer/del' && req.method === 'POST') { await DB.batch([DB.prepare('DELETE FROM prayer WHERE id=?').bind(+b.id), DB.prepare('DELETE FROM amen WHERE pid=?').bind(+b.id)]); return J({ ok: true }); }
    if (p === '/prayer/answered' && req.method === 'POST') { await DB.prepare('UPDATE prayer SET answered=? WHERE id=?').bind(b.on ? 1 : 0, +b.id).run(); return J({ ok: true }); }
    return J({ ok: false, err: 'notfound' }, 404);
  }
};
