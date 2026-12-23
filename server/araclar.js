'use strict';
// MARİFA sunucu araçları: TCMB döviz kurları ve Trendyol stok/fiyat eşitleme. Dış paket kullanmaz.
const fs = require('fs'), path = require('path'), https = require('https');

module.exports = function (X) {
  const { DOCS, DATA, send, body, ctx, serverAudit, log } = X;
  const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
  const write = (f, s) => { const t = f + '.tmp'; fs.writeFileSync(t, s, { mode: 0o600 }); fs.renameSync(t, f); };
  const KURF = path.join(DATA, 'kur.json'), TYF = path.join(DATA, 'trendyol.json');

  function get(url, opt, data) {
    return new Promise((ok, no) => {
      const u = new URL(url), r = https.request({ hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: opt.method || 'GET', headers: opt.headers || {}, timeout: 20000, rejectUnauthorized: !process.env.MARIFA_TEST_INSECURE }, res => {
        let b = ''; res.setEncoding('utf8'); res.on('data', c => { b += c; if (b.length > 2e6) r.destroy(new Error('yanıt çok büyük')); }); res.on('end', () => ok({ status: res.statusCode, body: b }));
      });
      r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no); if (data) r.write(data); r.end();
    });
  }

  /* ---------- TCMB kurları ---------- */
  let KUR = rd(KURF, null);
  async function kurYenile() {
    try {
      const r = await get(process.env.MARIFA_KUR_URL || 'https://www.tcmb.gov.tr/kurlar/today.xml', { headers: { 'User-Agent': 'MARIFA' } });
      if (r.status !== 200) throw new Error('TCMB ' + r.status);
      const tarih = (r.body.match(/Tarih="([^"]+)"/) || [])[1] || '', o = {};
      for (const m of r.body.matchAll(/<Currency[^>]*CurrencyCode="([A-Z]{3})"[\s\S]*?<\/Currency>/g)) {
        const unit = +((m[0].match(/<Unit>(\d+)<\/Unit>/) || [])[1] || 1), s = (m[0].match(/<ForexSelling>([\d.]+)<\/ForexSelling>/) || [])[1];
        if (s) o[m[1]] = +(+s / unit).toFixed(6);
      }
      if (!o.USD) throw new Error('kur bulunamadı');
      KUR = { tarih, r: o, at: Date.now() }; write(KURF, JSON.stringify(KUR));
    } catch (e) { log('TCMB kuru alınamadı: ' + e.message); }
  }
  setTimeout(kurYenile, 5000); setInterval(kurYenile, 3 * 3600e3);

  /* ---------- Trendyol ---------- */
  let TY = rd(TYF, {}); TY.sent = TY.sent || {}; const saveTY = () => write(TYF, JSON.stringify(TY));
  const col = c => { const o = []; for (const [p, x] of DOCS) if (p.startsWith(c + '/')) o.push([p.slice(c.length + 1), x.d]); return o; };
  function stoklar() {
    // İstemcideki calc() ile aynı: başlangıç + düzeltmeler − satışlar (iadeler hariç) − çeyiz rezervleri
    const st = {}, prod = {};
    for (const [id, p] of col('products')) { prod[id] = p; st[id] = p.stock0 || 0; }
    for (const [, a] of col('adj')) if (a.pid in st) st[a.pid] += a.qty || 0;
    for (const [, o] of col('orders')) if (o.status !== 'cancel') for (const l of o.lines || []) if (l.pid in st) st[l.pid] -= (l.qty - (l.ret || 0));
    for (const [, d] of col('dowry')) for (const it of d.items || []) if (it.st === 'rez' && it.pid in st) st[it.pid] -= it.qty;
    return { st, prod };
  }
  function hazirla() {
    const { st, prod } = stoklar(), today = new Date().toISOString().slice(0, 10), items = [], fark = Number(TY.fark) || 0;
    for (const [id, p] of Object.entries(prod)) {
      if (p.unit === 'm' || p.svc || p.tyOff) continue; const bc = String(p.tyBc || p.bc || '').trim(); if (!bc) continue;
      const qty = Math.max(0, Math.min(20000, Math.floor(st[id] || 0))), price = Math.round((p.priceK || 0) * (1 + fark / 100)) / 100;
      const s = TY.sent[bc] || {}, it = { barcode: bc, quantity: qty };
      if (TY.fiyat !== false && price > 0 && price !== s.price && s.pday !== today) { it.salePrice = price; it.listPrice = price; }
      if (qty !== s.qty || it.salePrice) items.push(it);
    }
    return items;
  }
  const urunSay = () => col('products').filter(([, p]) => p.unit !== 'm' && !p.svc && !p.tyOff && String(p.tyBc || p.bc || '').trim()).length;
  let busy = false;
  async function gonder(elle) {
    if (busy || !TY.sid || !TY.key || !TY.secret) return { n: 0 }; busy = true;
    try {
      const items = hazirla(); if (!items.length) { if (elle) TY.son = { at: Date.now(), n: 0 }; saveTY(); return { n: 0 }; }
      const base = process.env.MARIFA_TY_URL || 'https://apigw.trendyol.com', today = new Date().toISOString().slice(0, 10);
      let n = 0;
      for (let i = 0; i < items.length; i += 1000) {
        const part = items.slice(i, i + 1000), data = JSON.stringify({ items: part });
        const r = await get(base + '/integration/inventory/sellers/' + encodeURIComponent(TY.sid) + '/products/price-and-inventory', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), 'Authorization': 'Basic ' + Buffer.from(TY.key + ':' + TY.secret).toString('base64'), 'User-Agent': TY.sid + ' - SelfIntegration' } }, data);
        if (r.status < 200 || r.status >= 300) throw new Error('Trendyol ' + r.status + ' ' + String(r.body).slice(0, 160));
        let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
        for (const it of part) { const s = TY.sent[it.barcode] = TY.sent[it.barcode] || {}; s.qty = it.quantity; if (it.salePrice) { s.price = it.salePrice; s.pday = today; } }
        n += part.length; TY.son = { at: Date.now(), n, batch: j.batchRequestId || '' };
      }
      saveTY(); if (elle) serverAudit('Trendyol\'a stok/fiyat gönderildi', n + ' ürün'); return { n };
    } catch (e) { TY.son = { at: Date.now(), n: 0, hata: e.message }; saveTY(); log('Trendyol: ' + e.message); throw e; }
    finally { busy = false; }
  }
  setInterval(() => { if (TY.on) gonder(false).catch(() => {}); }, 5 * 60e3);
  // Sipariş modülü (online.js) için: Trendyol'a kimlikli istek
  if (X.expose) X.expose({
    bagli: () => !!(TY.sid && TY.key && TY.secret), sid: () => TY.sid,
    istek: async (method, yol, obj) => {
      const base = process.env.MARIFA_TY_URL || 'https://apigw.trendyol.com', data = obj ? JSON.stringify(obj) : null;
      const h = { 'Authorization': 'Basic ' + Buffer.from(TY.key + ':' + TY.secret).toString('base64'), 'User-Agent': TY.sid + ' - SelfIntegration', 'Accept': 'application/json' };
      if (data) { h['Content-Type'] = 'application/json'; h['Content-Length'] = Buffer.byteLength(data); }
      const r = await get(base + yol, { method, headers: h }, data);
      if (r.status < 200 || r.status >= 300) throw new Error('Trendyol ' + r.status + ' ' + String(r.body).slice(0, 160));
      try { return JSON.parse(r.body || '{}'); } catch (e) { return {}; }
    }
  });

  /* ---------- API ---------- */
  X.hook(async (req, res, u, se) => {
    const p = u.pathname, M = req.method, x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null;
    if (!x || !x.active) return send(res, 401, { error: 'Giriş gerekli' });
    if (p === '/api/kur' && M === 'GET') { if (!KUR || Date.now() - (KUR.at || 0) > 6 * 3600e3) await kurYenile(); return send(res, 200, KUR ? { ...KUR, eski: Date.now() - KUR.at > 24 * 3600e3 } : { r: null }); }
    if (!x.isAdmin) return send(res, 403, { error: 'Yalnızca yönetici' });
    if (p === '/api/trendyol/durum') return send(res, 200, { bagli: !!(TY.sid && TY.key && TY.secret), sid: TY.sid || '', on: !!TY.on, fark: TY.fark || 0, fiyat: TY.fiyat !== false, son: TY.son || null, urun: urunSay() });
    if (p === '/api/trendyol/simdi' && M === 'POST') { try { return send(res, 200, await gonder(true)); } catch (e) { return send(res, 502, { error: 'Trendyol: ' + e.message }); } }
    if (p === '/api/trendyol/ayar' && M === 'POST') {
      if (!x.isOwner) return send(res, 403, { error: 'Yalnızca mağaza sahibi' });
      const b = await body(req, 4096), sid = String(b.sid || '').trim();
      if (sid && !/^\d{3,12}$/.test(sid)) return send(res, 400, { error: 'Satıcı ID yalnızca rakam olmalı' });
      const fark = Number(String(b.fark || 0).replace(',', '.')); if (!(fark >= 0 && fark <= 100)) return send(res, 400, { error: 'Fiyat farkı %0–100 arası olmalı' });
      if (sid !== TY.sid) TY.sent = {};
      TY.sid = sid; if (b.key) TY.key = String(b.key).trim(); if (b.secret) TY.secret = String(b.secret).trim(); TY.fark = fark; TY.fiyat = b.fiyat !== false; TY.on = !!b.on && !!(TY.sid && TY.key && TY.secret);
      if (!sid) { delete TY.key; delete TY.secret; TY.on = false; }
      saveTY(); serverAudit('Trendyol ayarı değişti', sid ? 'satıcı ' + sid + (TY.on ? ' · açık' : ' · kapalı') : 'bağlantı kaldırıldı'); return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not-found' });
  });
};
