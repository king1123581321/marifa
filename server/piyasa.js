'use strict';
// Piyasa fiyatı araştırması — sunucu eklentisi (bağımlılıksız). YALNIZCA sahip/yönetici.
// Anthropic Messages API + web_search aracıyla Türkiye'deki internet mağazalarından güncel satış fiyatları toplanır;
// vitrin-cekirdek.js piyasaOzet() aykırıları atar, medyan ve ,90 önerisi üretir. Sonuç istemciye döner; istemci 'piyasa' (ADMIN_C) koleksiyonuna yazar.
// Yapay zekâya yalnızca ürünü tanıtan alanlar gider (ad, marka, kategori, renk, ölçü, barkod) — maliyet, tedarikçi, müşteri, telefon GİTMEZ.
// Fiyatı uygulamak ayrı adımdır (istemcide, sahip onayıyla, pricelog + denetim kaydı); bu eklenti hiçbir fiyatı değiştirmez.
const VT = require('./vitrin-cekirdek.js');
const https = require('https');
const GEM = require('./gemini.js');
// Bağımlılıksız HTTPS POST (deneme sertifikası yalnızca MARIFA_TEST_INSECURE ile kabul edilir)
function istek(url, headers, data) {
  return new Promise((ok, no) => { const u = new URL(url), r = https.request({ hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: 'POST', headers: { ...headers, 'content-length': Buffer.byteLength(data) }, timeout: 150e3, rejectUnauthorized: !process.env.MARIFA_TEST_INSECURE },
    res => { let b = ''; res.setEncoding('utf8'); res.on('data', c => b += c); res.on('end', () => ok({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, body: b })); });
    r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no); r.end(data); });
}

module.exports = function (X) {
  const { DOCS, CFG, send, body, ctx, serverAudit, log } = X;
  const SON = new Map(); // kullanıcı başına dakikada en fazla 6 araştırma (ücretli arama)
  const cok = uid => { const t = Date.now(), a = (SON.get(uid) || []).filter(z => t - z < 60e3); a.push(t); SON.set(uid, a); return a.length > 6; };

  async function ara(p) {
    if (GEM.saglayici(CFG) === 'gemini') return GEM.sor(CFG, { prompt: VT.piyasaIstem(p), json: true, search: true, maxTokens: 3000 }); // Google Arama destekli
    const url = process.env.MARIFA_ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages';
    const r = await istek(url, { 'x-api-key': CFG.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      JSON.stringify({ model: CFG.anthropicModel, max_tokens: 3000, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5, user_location: { type: 'approximate', country: 'TR', timezone: 'Europe/Istanbul' } }],
        messages: [{ role: 'user', content: VT.piyasaIstem(p) }] }));
    let j = {}; try { j = JSON.parse(r.body || '{}'); } catch (e) {}
    if (!r.ok) throw new Error((j.error && j.error.message) || 'Yapay zekâ yanıt vermedi');
    const t = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('Okunabilir yanıt gelmedi');
    return JSON.parse(t.slice(a, b + 1));
  }

  X.hook(async (req, res, u, se) => {
    const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null;
    if (!x || !x.active) return send(res, 401, { error: 'Giriş gerekli' });
    if (!x.isAdmin) return send(res, 403, { error: 'Piyasa fiyatını yalnızca sahip/yönetici görür' });
    if (u.pathname === '/api/piyasa/durum') return send(res, 200, { hazir: !!(CFG.anthropicKey || CFG.geminiKey) });
    if (u.pathname !== '/api/piyasa/ara' || req.method !== 'POST') return send(res, 404, { error: 'Yok' });
    if (!CFG.anthropicKey && !CFG.geminiKey) return send(res, 503, { error: 'İnternette fiyat araştırması için yapay zekâ anahtarı gerekli (Anthropic ya da Gemini): Ayarlar › Yapay zekâ anahtarları' });
    if (cok(se.uid)) return send(res, 429, { error: 'Çok sık araştırma, bir dakika sonra deneyin' });
    let b; try { b = await body(req, 2048); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
    const pid = String(b.pid || ''), p = (DOCS.get('products/' + pid) || {}).d;
    if (!p) return send(res, 404, { error: 'Ürün bulunamadı' });
    try {
      const o = await ara(p), oz = VT.piyasaOzet(Array.isArray(o.teklifler) ? o.teklifler.slice(0, 12).map(t => ({ site: String(t.site || '').slice(0, 60), url: String(t.url || '').slice(0, 400), fiyat: t.fiyat, baslik: String(t.baslik || '').slice(0, 140) })) : []);
      serverAudit('Piyasa fiyatı araştırıldı', (p.name || pid) + ' · ' + oz.n + ' satıcı' + (oz.medyanK ? ' · medyan ' + (oz.medyanK / 100).toFixed(2) + ' TL' : ''), se.uid, se.email);
      return send(res, 200, { ...oz, not: String(o.not || '').slice(0, 300) });
    } catch (e) { log('Piyasa araştırması: ' + e.message); return send(res, 502, { error: 'Fiyat araştırması yapılamadı: ' + String(e.message || e).slice(0, 120) }); }
  });
};
