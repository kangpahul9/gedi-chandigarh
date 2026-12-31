// Anonymous play counts for PB Life. A visitor is one browser. No names and no IP addresses are stored.
const KIND = /^[a-z]{2,12}$/;
const OK = [/^https:\/\/((www\.)?playpblife\.com|gedi\.kangpos\.com|gedi-chandigarh\.pages\.dev)$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
let made = 0;
const memo = new Map(); // one minute of answers kept, so leaving the page open does not use up the free database reads
const SQL = [
  `CREATE TABLE IF NOT EXISTS s(id TEXT PRIMARY KEY, v TEXT, t0 INTEGER, t1 INTEGER, dur INTEGER DEFAULT 0, dev TEXT, tier TEXT, ref TEXT, cc TEXT, mi INTEGER DEFAULT 0, fps REAL DEFAULT 0, load REAL DEFAULT 0, played INTEGER DEFAULT 0, back INTEGER DEFAULT 0, app INTEGER DEFAULT 0, ver TEXT, br TEXT, cl INTEGER DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS s_t0 ON s(t0)`, `CREATE TABLE IF NOT EXISTS e(t INTEGER, id TEXT, k TEXT, a TEXT, n REAL)`, `CREATE INDEX IF NOT EXISTS e_t ON e(t)`, `CREATE INDEX IF NOT EXISTS e_id ON e(id)`];
const cut = (x, n) => String(x ?? '').replace(/[^\p{L}\p{N} .,:;'()/_+-]/gu, '').slice(0, n), num = (x, hi) => Math.max(0, Math.min(hi, Number(x) || 0)), idOk = x => /^[a-z0-9]{8,24}$/.test(x || '');
async function same(a, b) { const h = async x => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x))), [p, q] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < 32; i++) d |= p[i] ^ q[i]; return d === 0 }

export default {
  async fetch(req, env) {
    const u = new URL(req.url), or = req.headers.get('origin') || '', good = OK.some(r => r.test(or)), H = { 'access-control-allow-origin': good ? or : 'https://gedi.kangpos.com', 'access-control-allow-headers': 'content-type,x-key', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: H });
    const js = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...H, 'content-type': 'application/json' } });
    try {
      if (!made) { await env.DB.batch(SQL.map(q => env.DB.prepare(q))); made = 1 }
      if (u.pathname === '/e' && req.method === 'POST') {
        if (!good) return js({ ok: 0 }, 403); const tx = await req.text(); if (tx.length > 6000) return js({ ok: 0 }, 413); let b; try { b = JSON.parse(tx) } catch { return js({ ok: 0 }, 400) } if (!idOk(b.v) || !idOk(b.s) || !Array.isArray(b.e)) return js({ ok: 0 }, 400);
        const now = Date.now(), cc = cut(req.cf?.country || '', 2), Q = [], ev = b.e.slice(0, 40).filter(x => Array.isArray(x) && KIND.test(x[0]));
        Q.push(env.DB.prepare(`INSERT INTO s(id,v,t0,t1,dev,tier,ref,cc,back,app,ver,br,cl) VALUES(?1,?2,?3,?3,?4,?5,?6,?7,?8,?9,?10,?16,?17) ON CONFLICT(id) DO UPDATE SET t1=?3, dur=MAX(dur,?11), tier=?5, mi=MAX(mi,?12), fps=CASE WHEN ?13>0 THEN ?13 ELSE fps END, load=CASE WHEN ?14>0 THEN ?14 ELSE load END, played=MAX(played,?15), cl=cl+?17`).bind(b.s, b.v, now, cut(b.dev, 12), cut(b.tier, 8), cut(b.ref, 40), cc, b.back ? 1 : 0, b.app ? 1 : 0, cut(b.ver, 14), num(b.dur, 86400), num(b.mi, 99), num(b.fps, 240), num(b.load, 600), b.played ? 1 : 0, cut(b.br, 12), num(b.cl, 5000)));
        for (const x of ev) if (x[0] !== 'beat' && x[0] !== 'start' && x[0] !== 'end') Q.push(env.DB.prepare('INSERT INTO e(t,id,k,a,n) VALUES(?,?,?,?,?)').bind(now, b.s, x[0], cut(x[1], 48), num(x[2], 1e9))); await env.DB.batch(Q); return js({ ok: 1 })
      }
      if (['/data', '/list', '/raw'].includes(u.pathname)) {
        const k = req.headers.get('x-key') || ''; if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 8) return js({ error: 'Set ADMIN_KEY (8 letters or more) in the Worker settings first' }, 503); if (!(await same(k, env.ADMIN_KEY))) return js({ error: 'Wrong key' }, 401);
        const r = num(u.searchParams.get('r') ?? 7, 3650), now = Date.now(), T = r ? now - r * 864e5 : 0, P = r ? T - r * 864e5 : 0, tz = Math.max(-840, Math.min(840, Number(u.searchParams.get('tz')) || 0)) * 6e4, all = async (q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results;
        const mk = u.pathname + u.search, hit = memo.get(mk); if (hit && now - hit[0] < 6e4) return js(hit[1]); const out = o => { if (memo.size > 40) memo.clear(); memo.set(mk, [now, o]); return js(o) };
        if (u.pathname === '/list') return out({ list: await all('SELECT id, v, t0, dur, dev, br, tier, ref, cc, mi, fps, load, played, back, app, cl FROM s WHERE t0>=? ORDER BY t0 DESC LIMIT 200', T) });
        if (u.pathname === '/raw') { const id = u.searchParams.get('id'), n = Math.max(1, num(u.searchParams.get('n') || 200, 5000)); if (id && !idOk(id)) return js({ error: 'Bad id' }, 400); return out({ raw: id ? await all('SELECT t, id, k, a, n FROM e WHERE id=? ORDER BY t LIMIT 500', id) : await all('SELECT e.t, e.id, e.k, e.a, e.n, s.v, s.dev, s.cc, s.ref FROM e LEFT JOIN s ON s.id=e.id WHERE e.t>=? ORDER BY e.t DESC LIMIT ?', T, n) }) }
        const tot = `SELECT COUNT(DISTINCT v) v, COUNT(*) s, SUM(played) p, AVG(CASE WHEN played=1 THEN dur END) d, COUNT(DISTINCT CASE WHEN back=1 THEN v END) b, SUM(dur) td, SUM(app) app, SUM(cl) cl, SUM(CASE WHEN played=0 AND dur<15 THEN 1 ELSE 0 END) bo FROM s WHERE t0>=? AND t0<?`;
        const by = (c, n = 40) => all(`SELECT ${c} k, COUNT(DISTINCT v) n, COUNT(*) s, SUM(played) p, AVG(CASE WHEN played=1 THEN dur END) d, AVG(CASE WHEN played=1 THEN mi END) m, AVG(CASE WHEN fps>0 THEN fps END) f, AVG(CASE WHEN load>0 THEN load END) l, SUM(cl) c FROM s WHERE t0>=? GROUP BY ${c} ORDER BY n DESC LIMIT ${n}`, T);
        const [t, pv, live, day, hour, dev, tier, cc, ref, br, mi, evs, clicks, fun, slow, ver] = await Promise.all([all(tot, T, now + 1), all(tot, P, T || 1), all('SELECT COUNT(*) n FROM s WHERE t1>=?', now - 15e4), all(`SELECT CAST((t0+?1)/86400000 AS INTEGER) d, COUNT(DISTINCT v) v, COUNT(*) s, SUM(played) p, SUM(cl) c, SUM(dur) t, COUNT(DISTINCT CASE WHEN back=1 THEN v END) b FROM s WHERE t0>=?2 GROUP BY d ORDER BY d`, tz, T), all(`SELECT CAST(((t0+?1)%86400000)/3600000 AS INTEGER) h, COUNT(*) n FROM s WHERE t0>=?2 GROUP BY h`, tz, T), by('dev'), by('tier'), by('cc'), by('ref'), by('br'),
          all('SELECT m k, COUNT(*) n FROM (SELECT v, MAX(mi) m FROM s WHERE t0>=? AND played=1 GROUP BY v) GROUP BY m ORDER BY m', T), all(`SELECT k, a, COUNT(DISTINCT id) p, COUNT(*) n, SUM(n) x FROM e WHERE t>=? AND k<>'click' GROUP BY k, a ORDER BY n DESC LIMIT 500`, T), all(`SELECT a, SUM(n) n, COUNT(DISTINCT id) p FROM e WHERE t>=? AND k='click' GROUP BY a ORDER BY n DESC LIMIT 200`, T),
          all(`SELECT COUNT(DISTINCT CASE WHEN dur>=60 THEN v END) m1, COUNT(DISTINCT CASE WHEN dur>=300 THEN v END) m5, COUNT(DISTINCT CASE WHEN dur>=900 THEN v END) m15, COUNT(DISTINCT CASE WHEN dur>=1800 THEN v END) m30 FROM s WHERE t0>=? AND played=1`, T), all('SELECT COUNT(*) n, SUM(CASE WHEN fps<28 THEN 1 ELSE 0 END) b FROM s WHERE t0>=? AND fps>0', T), all('SELECT ver k, COUNT(*) n FROM s WHERE t0>=? GROUP BY ver ORDER BY MAX(t0) DESC LIMIT 6', T)]);
        return out({ r, now, tot: t[0], prev: r ? pv[0] : null, live: live[0].n, day, hour, dev, tier, cc, ref, br, mi, evs, clicks, fun: fun[0], slow: slow[0], ver })
      }
      return js({ name: 'gedi-stats', ok: 1 })
    } catch (e) { return js({ error: 'Something went wrong' }, 500) }
  }
};
