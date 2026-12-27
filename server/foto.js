'use strict';
// Ürün fotoğrafı bulma — sunucu eklentisi (bağımlılıksız). YALNIZCA sahip/yönetici.
// Anthropic Messages API + web_search ile ürünün internetteki fotoğraflarının doğrudan görsel adresleri istenir; sunucu adayları
// indirir (yalnızca https, yerel/özel ağ adresleri yasak, en çok 4 MB, yalnızca jpeg/png/webp) ve istemciye data: adresi olarak döner.
// Hiçbir şey kaydedilmez: istemcide sahip/yönetici bir adayı seçip ONAYLAYINCA photos/<pid> yazılır (internet sitesi oradan okur).
// Yapay zekâya yalnızca ürünü tanıtan alanlar gider (ad, marka, kategori, renk, ölçü, barkod) — maliyet, tedarikçi, müşteri, telefon GİTMEZ.
const https = require('https');
const GEM = require('./gemini.js');
const dns = require('dns');
const net = require('net');
function istek(url, headers, data) {
  return new Promise((ok, no) => { const u = new URL(url), r = https.request({ hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: 'POST', headers: { ...headers, 'content-length': Buffer.byteLength(data) }, timeout: 150e3, rejectUnauthorized: !process.env.MARIFA_TEST_INSECURE },
    res => { let b = ''; res.setEncoding('utf8'); res.on('data', c => b += c); res.on('end', () => ok({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, body: b })); });
    r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no); r.end(data); });
}
// Özel/yerel ağ adresi mi? (SSRF koruması: model ya da web sayfası iç ağdaki bir adrese yönlendiremesin)
function ozelIP(ip) {
  if (net.isIPv4(ip)) { const [a, b] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224; }
  const x = ip.toLowerCase(); return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe80') || x.startsWith('::ffff:') && ozelIP(x.slice(7));
}
const MAX = 4 * 1024 * 1024, TURLER = /^image\/(jpeg|png|webp)$/;
function gorselIndir(url, kalan = 2) {
  return new Promise((ok, no) => {
    let u; try { u = new URL(url); } catch (e) { return no(new Error('adres')); }
    if (u.protocol !== 'https:') return no(new Error('yalnızca https'));
    const izinliYerel = !!process.env.MARIFA_TEST_INSECURE;
    const lookup = (h, o, cb) => { if (typeof o === 'function') { cb = o; o = {}; }
      dns.lookup(h, o, (e, a, f) => { if (e) return cb(e); const xs = Array.isArray(a) ? a.map(z => z.address) : [a];
        if (!izinliYerel && xs.some(ozelIP)) return cb(new Error('özel ağ adresi')); cb(null, a, f); }); };
    const r = https.get({ hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, timeout: 15e3, lookup, rejectUnauthorized: !izinliYerel, headers: { 'user-agent': 'Mozilla/5.0 (MARIFA urun fotografi)', accept: 'image/jpeg,image/png,image/webp' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && kalan > 0) { res.resume(); return gorselIndir(new URL(res.headers.location, u).href, kalan - 1).then(ok, no); }
      const tur = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (res.statusCode !== 200 || !TURLER.test(tur)) { res.resume(); return no(new Error('görsel değil')); }
      const parca = []; let n = 0;
      res.on('data', c => { n += c.length; if (n > MAX) { r.destroy(new Error('çok büyük')); return; } parca.push(c); });
      res.on('end', () => { if (n > MAX) return; const buf = Buffer.concat(parca); if (buf.length < 500) return no(new Error('çok küçük')); ok('data:' + tur + ';base64,' + buf.toString('base64')); });
      res.on('error', no);
    });
    r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no);
  });
}
function istem(p) {
  return 'FOTOĞRAF ARA. İnternette şu ürünün ya da birebir aynısının ürün fotoğraflarını bul (üretici, marka, toptancı ya da online mağaza ürün sayfaları): ' +
    JSON.stringify({ ad: p.name || '', marka: p.brand || '', kategori: p.cat || '', renk: p.color || '', olcu: p.size || '', barkod: p.bc || '' }) +
    '. Yalnızca beyaz ya da sade arka planlı, ürünü net gösteren fotoğraflar. Her biri için görselin DOĞRUDAN adresi (https, .jpg/.jpeg/.png/.webp dosyası) gerekli; sayfa adresi değil. ' +
    'En fazla 6 aday. YALNIZCA şu JSON ile yanıt ver: {"gorseller":[{"gorsel":"https://…/x.jpg","sayfa":"https://…","site":"site adı","baslik":"ürün başlığı"}],"not":"kısa not"}';
}

module.exports = function (X) {
  const { DOCS, CFG, send, body, ctx, serverAudit, log } = X;
  const SON = new Map();
  const cok = uid => { const t = Date.now(), a = (SON.get(uid) || []).filter(z => t - z < 60e3); a.push(t); SON.set(uid, a); return a.length > 6; };
  async function ara(p) {
    if (GEM.saglayici(CFG) === 'gemini') return GEM.sor(CFG, { prompt: istem(p), json: true, search: true, maxTokens: 3000 }); // Google Arama destekli
    const url = process.env.MARIFA_ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages';
    const r = await istek(url, { 'x-api-key': CFG.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      JSON.stringify({ model: CFG.anthropicModel, max_tokens: 2500, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5, user_location: { type: 'approximate', country: 'TR', timezone: 'Europe/Istanbul' } }],
        messages: [{ role: 'user', content: istem(p) }] }));
    let j = {}; try { j = JSON.parse(r.body || '{}'); } catch (e) {}
    if (!r.ok) throw new Error((j.error && j.error.message) || 'Yapay zekâ yanıt vermedi');
    const t = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('Okunabilir yanıt gelmedi');
    return JSON.parse(t.slice(a, b + 1));
  }
  X.hook(async (req, res, u, se) => {
    const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null;
    if (!x || !x.active) return send(res, 401, { error: 'Giriş gerekli' });
    if (!x.isAdmin) return send(res, 403, { error: 'Ürün fotoğrafı aramayı yalnızca sahip/yönetici yapar' });
    if (u.pathname === '/api/foto/durum') return send(res, 200, { hazir: !!(CFG.anthropicKey || CFG.geminiKey) });
    if (u.pathname !== '/api/foto/ara' || req.method !== 'POST') return send(res, 404, { error: 'Yok' });
    if (!CFG.anthropicKey && !CFG.geminiKey) return send(res, 503, { error: 'İnternette fotoğraf aramak için yapay zekâ anahtarı gerekli (Anthropic ya da Gemini): Ayarlar › Yapay zekâ anahtarları' });
    if (cok(se.uid)) return send(res, 429, { error: 'Çok sık arama, bir dakika sonra deneyin' });
    let b; try { b = await body(req, 2048); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
    const pid = String(b.pid || ''), p = (DOCS.get('products/' + pid) || {}).d;
    if (!p) return send(res, 404, { error: 'Ürün bulunamadı' });
    try {
      const o = await ara(p), xs = (Array.isArray(o.gorseller) ? o.gorseller : []).slice(0, 6);
      const adaylar = (await Promise.all(xs.map(async g => {
        try { const img = await gorselIndir(String(g.gorsel || '')); return { img, sayfa: /^https:\/\//.test(String(g.sayfa || '')) ? String(g.sayfa).slice(0, 400) : '', site: String(g.site || '').slice(0, 60), baslik: String(g.baslik || '').slice(0, 140) }; }
        catch (e) { return null; }
      }))).filter(Boolean).slice(0, 4);
      serverAudit('Ürün fotoğrafı arandı', (p.name || pid) + ' · ' + adaylar.length + ' aday', se.uid, se.email);
      return send(res, 200, { adaylar, not: String(o.not || '').slice(0, 300) });
    } catch (e) { log('Fotoğraf araması: ' + e.message); return send(res, 502, { error: 'Fotoğraf aranamadı: ' + String(e.message || e).slice(0, 120) }); }
  });
};
module.exports.ozelIP = ozelIP;
