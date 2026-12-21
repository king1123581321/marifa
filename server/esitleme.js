'use strict';
// MARİFA eşitleme: bulut sunucu (mode: "bulut") ile mağaza bilgisayarı (mode: "magaza") arasında iki yönlü eşitleme.
// Mağaza internetsiz kaldığında yerelde çalışmaya devam eder; bağlantı gelince bekleyen değişiklikler buluta gönderilir.
// Aynı kayıt iki tarafta da değiştiyse mağazadaki hâli geçerli olur, buluttaki hâli "çakışmalar" listesine kaydedilir.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

module.exports = function (X) {
  const { CFG, DOCS, TOMB, serverWrite, send, headers, body, sha, log, now, clone } = X;
  const DATA = path.join(__dirname, 'veri');
  const write = (f, s) => { const t = f + '.tmp'; const fd = fs.openSync(t, 'w'); fs.writeSync(fd, s); fs.fsyncSync(fd); fs.closeSync(fd); fs.renameSync(t, f); };
  const same = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
  const curV = p => (DOCS.get(p) || {}).v || TOMB.get(p) || 0;

  /* ======================= BULUT TARAFI ======================= */
  if (CFG.mode === 'bulut') {
    const REPLS = new Set(), JOBS = new Map();
    const authed = req => { const t = String(req.headers['x-repl'] || ''); return !!t && !!CFG.replTokenHash && crypto.timingSafeEqual(Buffer.from(sha(t)), Buffer.from(CFG.replTokenHash)); };
    const toRepl = (ev, data) => { const s = (ev ? 'event: ' + ev + '\n' : '') + 'data: ' + JSON.stringify(data) + '\n\n'; for (const r of REPLS) r.res.write(s); };
    setInterval(() => { for (const r of REPLS) r.res.write(': canlı\n\n'); }, 20e3);
    X.hooks({
      afterLocal: ops => toRepl('', ops.map(o => ({ p: o.p, d: o.d, v: o.v }))),
      authChanged: () => toRepl('auth', {}),
      syncState: () => ({ mode: 'bulut', storeOnline: REPLS.size > 0, stores: [...REPLS].map(r => ({ who: r.who, since: r.since })) }),
      relayAI: (prompt, images, ms, chat) => new Promise(ok => {
        if (!REPLS.size) return ok([503, { error: 'Mağaza bilgisayarı kapalı ya da internete bağlı değil. Yapay zekâ okuması o bilgisayarda çalışır.' }]);
        const id = crypto.randomBytes(8).toString('hex'); const t = setTimeout(() => { JOBS.delete(id); ok([504, { error: 'Mağaza bilgisayarı zamanında yanıt vermedi' }]); }, ms || 300e3);
        JOBS.set(id, r => { clearTimeout(t); ok(r); }); toRepl('ai', chat ? { id, chat } : { id, body: { prompt, images } });
      }),
      repl: async (req, res, u) => {
        if (!authed(req)) { await new Promise(r => setTimeout(r, 500)); return send(res, 401, { error: 'eşitleme anahtarı geçersiz' }); }
        const p = u.pathname, M = req.method;
        if (p === '/api/repl/pull' && M === 'GET') {
          const since = +u.searchParams.get('since') || 0, ops = [];
          for (const [k, x] of DOCS) if (x.v > since) ops.push({ p: k, d: x.d, v: x.v });
          for (const [k, v] of TOMB) if (v > since) ops.push({ p: k, d: null, v });
          ops.sort((a, b) => a.v - b.v); return send(res, 200, { ver: X.getVer(), ops });
        }
        if (p === '/api/repl/stream' && M === 'GET') {
          headers(res, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.writeHead(200); res.write(': merhaba\n\n');
          const r = { res, who: String(req.headers['x-store'] || 'Mağaza').slice(0, 60), since: now() }; REPLS.add(r); log('Mağaza bağlandı:', r.who);
          req.on('close', () => { REPLS.delete(r); log('Mağaza ayrıldı:', r.who); }); return;
        }
        if (p === '/api/repl/push' && M === 'POST') {
          const b = await body(req, 60e6), out = [];
          for (const o of (b.ops || [])) {
            if (typeof o.p !== 'string' || !/^[A-Za-z0-9_]+\/[A-Za-z0-9_@.\-]{1,200}$/.test(o.p)) continue;
            const cv = curV(o.p), cur = (DOCS.get(o.p) || {}).d;
            if (cv !== (o.base || 0) && !same(cur, o.d)) {
              const cid = Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
              serverWrite('conflicts/' + cid, { p: o.p, cloud: cur == null ? null : cur, local: o.d, at: now(), store: String(b.who || 'Mağaza').slice(0, 60) });
              log('Çakışma:', o.p);
            }
            if (same(cur, o.d)) { out.push({ p: o.p, v: cv }); continue; }
            const w = serverWrite(o.p, o.d === null ? null : o.d); out.push({ p: o.p, v: w.v });
          }
          return send(res, 200, { res: out });
        }
        if (p === '/api/repl/hesaplar' && M === 'GET') return send(res, 200, X.AUTH());
        if (p === '/api/repl/ai' && M === 'POST') { const b = await body(req, 1e6); const f = JOBS.get(b.id); if (f) { JOBS.delete(b.id); f([b.code || 200, b.data || {}]); } return send(res, 200, { ok: true }); }
        return send(res, 404, { error: 'not-found' });
      }
    });
    return;
  }

  /* ======================= MAĞAZA TARAFI ======================= */
  if (CFG.mode !== 'magaza') return;
  if (!CFG.cloud || !CFG.replToken) { log('Eşitleme ayarı eksik (cloud / replToken). Yalnızca yerel çalışılıyor.'); return; }
  const STF = path.join(DATA, 'esitleme.json'), OUTF = path.join(DATA, 'giden.json');
  const ST = (() => { try { return JSON.parse(fs.readFileSync(STF, 'utf8')); } catch (e) { return { cursor: 0, base: {}, inited: false }; } })();
  const OUT = new Map(Object.entries((() => { try { return JSON.parse(fs.readFileSync(OUTF, 'utf8')); } catch (e) { return {}; } })()));
  let stT = null; const saveST = () => { clearTimeout(stT); stT = setTimeout(() => write(STF, JSON.stringify(ST)), 300); };
  const saveOUT = () => write(OUTF, JSON.stringify(Object.fromEntries(OUT)));
  const H = { 'x-repl': CFG.replToken, 'x-store': CFG.storeName || require('os').hostname(), 'content-type': 'application/json', 'x-mrf': '1' };
  const base = CFG.cloud.replace(/\/+$/, '');
  let online = false, lastOk = null, pushing = false, wait = 2000;

  const applyRemote = o => {
    if (OUT.has(o.p)) return;                         // yerelde gönderilmeyi bekleyen değişiklik var: o geçerli
    if ((ST.base[o.p] || 0) >= o.v) return;
    const cur = (DOCS.get(o.p) || {}).d;
    if (!same(cur, o.d)) serverWrite(o.p, o.d, true);
    ST.base[o.p] = o.v; if (o.v > ST.cursor) ST.cursor = o.v; saveST();
  };
  X.hooks({
    afterLocal: ops => { for (const o of ops) { const prev = OUT.get(o.p); OUT.set(o.p, { d: o.d, base: prev ? prev.base : (ST.base[o.p] || 0) }); } saveOUT(); setTimeout(push, 50); },
    syncState: () => ({ mode: 'magaza', online, pending: OUT.size, last: lastOk, cloud: base }),
  });

  async function push() {
    if (pushing || !OUT.size || !online) return; pushing = true;
    try {
      while (OUT.size) {
        const batch = []; let size = 0;
        for (const [p, x] of OUT) { const s = JSON.stringify(x.d || '').length; if (batch.length && (batch.length >= 200 || size + s > 8e6)) break; batch.push({ p, d: x.d, base: x.base, ref: x }); size += s; }
        const r = await fetch(base + '/api/repl/push', { method: 'POST', headers: H, body: JSON.stringify({ who: H['x-store'], ops: batch.map(({ p, d, base }) => ({ p, d, base })) }), signal: AbortSignal.timeout(120e3) });
        if (!r.ok) throw new Error('push ' + r.status);
        const j = await r.json();
        for (const x of j.res) { ST.base[x.p] = x.v; const sent = batch.find(b => b.p === x.p); const cur = OUT.get(x.p); if (cur === sent.ref) OUT.delete(x.p); else if (cur) cur.base = x.v; }
        saveOUT(); saveST(); lastOk = now();
      }
    } catch (e) { log('Gönderim bekliyor:', e.message); }
    finally { pushing = false; }
  }

  async function pull() {
    const r = await fetch(base + '/api/repl/pull?since=' + ST.cursor, { headers: H, signal: AbortSignal.timeout(300e3) });
    if (r.status === 401) throw new Error('Eşitleme anahtarı geçersiz');
    if (!r.ok) throw new Error('pull ' + r.status);
    const j = await r.json();
    if (!ST.inited) await firstSync(j);
    for (const o of j.ops) applyRemote(o);
    ST.cursor = Math.max(ST.cursor, j.ver); ST.inited = true; saveST();
  }
  async function firstSync(j) {
    const cloudPaths = new Set(j.ops.filter(o => o.d !== null).map(o => o.p));
    if (!cloudPaths.size && DOCS.size) {               // bulut boş: mevcut mağaza verisi buluta gönderilir
      log('İlk eşitleme: mağazadaki', DOCS.size, 'kayıt buluta gönderiliyor');
      for (const [p, x] of DOCS) OUT.set(p, { d: x.d, base: 0 }); saveOUT();
    } else if (DOCS.size) {                            // iki tarafta da veri var: bulut esas alınır, yerel veri yedeklenir
      const f = path.join(DATA, 'yedekler', 'esitleme-oncesi-' + now().replace(/[:.]/g, '-') + '.json');
      write(f, JSON.stringify({ at: now(), docs: Object.fromEntries(DOCS) })); log('İlk eşitleme: yerel veri yedeklendi →', f);
      for (const p of [...DOCS.keys()]) if (!cloudPaths.has(p)) serverWrite(p, null, true);
    }
  }
  async function syncAuth() {
    try { const r = await fetch(base + '/api/repl/hesaplar', { headers: H, signal: AbortSignal.timeout(20e3) }); if (r.ok) { const a = await r.json(); if (JSON.stringify(a) !== JSON.stringify(X.AUTH())) X.setAuth(a); } } catch (e) {}
  }
  async function runAI(job) {
    let code = 500, data = { error: 'Yerel yapay zekâ hatası' };
    try { [code, data] = job.chat ? await X.aiChat(job.chat) : await X.ai(job.body); } catch (e) {}
    try { await fetch(base + '/api/repl/ai', { method: 'POST', headers: H, body: JSON.stringify({ id: job.id, code, data }), signal: AbortSignal.timeout(30e3) }); } catch (e) {}
  }

  async function loop() {
    for (;;) {
      try {
        await pull(); await syncAuth();
        const ctl = new AbortController(); let last = Date.now();
        const wd = setInterval(() => { if (Date.now() - last > 60e3) ctl.abort(); }, 10e3);
        const r = await fetch(base + '/api/repl/stream', { headers: H, signal: ctl.signal });
        if (!r.ok) { clearInterval(wd); throw new Error('stream ' + r.status); }
        online = true; wait = 2000; lastOk = now(); log('Bulutla eşitleniyor:', base); push();
        const authT = setInterval(syncAuth, 60e3);
        const dec = new TextDecoder(); let buf = '';
        try {
          for await (const chunk of r.body) {
            last = Date.now(); buf += dec.decode(chunk, { stream: true });
            let i; while ((i = buf.indexOf('\n\n')) >= 0) {
              const blk = buf.slice(0, i); buf = buf.slice(i + 2); let ev = '', data = '';
              for (const line of blk.split('\n')) { if (line.startsWith('event: ')) ev = line.slice(7); else if (line.startsWith('data: ')) data += line.slice(6); }
              if (!data) continue; let j; try { j = JSON.parse(data); } catch (e) { continue; }
              if (ev === 'ai') runAI(j); else if (ev === 'auth') syncAuth(); else { for (const o of j) applyRemote(o); lastOk = now(); }
            }
          }
        } finally { clearInterval(wd); clearInterval(authT); }
        throw new Error('bağlantı kapandı');
      } catch (e) {
        if (online) log('Bulut bağlantısı kesildi, yerelde devam ediliyor:', e.message);
        online = false; await new Promise(r => setTimeout(r, wait)); wait = Math.min(60e3, wait * 2);
      }
    }
  }
  setInterval(() => { if (online) push(); }, 15e3);
  loop();
};
