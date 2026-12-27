'use strict';
// Fotoğraf stüdyosu — sunucu eklentisi (bağımlılıksız). YALNIZCA sahip/yönetici.
// 1) Yapay zekâ anahtarları: veri/anahtarlar.json (mode 600; depoya ve sohbete yazılmaz, arayüze maskeli döner). Yalnızca SAHİP değiştirir.
//    anthropicKey (fatura okuma, piyasa, fotoğraf bulma) ve geminiKey (Google Gemini görüntü modeli: iyileştirme, farklı açılar).
// 2) /api/studyo/uret: ürün fotoğrafını Gemini görüntü modeline gönderir — "iyilestir" (aynı ürün, yüksek çözünürlük, ayrıntı korunur)
//    ya da "aci" (aynı ürün, 5 açıdan biri). Sonuç istemciye döner; KAYDEDİLMEZ. Yalnızca ürün fotoğrafı ve sabit yönerge gider (ad/fiyat/müşteri gitmez).
// 3) /api/studyo/galeri: onaylanan yüksek çözünürlüklü ana fotoğraf ve açı fotoğrafları 'galeri/<pid>' belgesinde (yalnızca sunucu okur/yazar;
//    istemcilere eşitlenmez, telefonlar şişmez). İnternet sitesi /api/site/foto/<pid> ve /api/site/foto/<pid>/<n> ile buradan sunar.
const fs = require('fs'), path = require('path'), https = require('https'), GEM = require('./gemini.js');
function istek(url, headers, data, sure) {
  return new Promise((ok, no) => { const u = new URL(url), r = https.request({ hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: 'POST', headers: { ...headers, 'content-length': Buffer.byteLength(data) }, timeout: sure || 180e3, rejectUnauthorized: !process.env.MARIFA_TEST_INSECURE },
    res => { const p = []; res.on('data', c => p.push(c)); res.on('end', () => { const b = Buffer.concat(p).toString('utf8'); ok({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, body: b }); }); });
    r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no); r.end(data); });
}
const IMG = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
/** Yanıtın neresinde olursa olsun ilk/son görüntü verisini bulur (Interactions ve generateContent biçimleri) */
function gorselBul(j) {
  const bulunan = [];
  const gez = (o, d) => { if (!o || typeof o !== 'object' || d > 12) return; if (Array.isArray(o)) { o.forEach(x => gez(x, d + 1)); return; }
    const mt = o.mime_type || o.mimeType || (o.inlineData && o.inlineData.mimeType) || (o.inline_data && o.inline_data.mime_type) || '';
    const veri = typeof o.data === 'string' ? o.data : o.inlineData && o.inlineData.data || o.inline_data && o.inline_data.data;
    if (typeof veri === 'string' && veri.length > 200 && (/^image\//.test(mt) || o.type === 'image')) bulunan.push({ mt: /^image\/(jpeg|png|webp)$/.test(mt) ? mt : 'image/png', data: veri.replace(/\s+/g, '') });
    for (const k of Object.keys(o)) if (k !== 'data') gez(o[k], d + 1); };
  if (j && j.output_image && typeof j.output_image.data === 'string') return { mt: j.output_image.mime_type || 'image/png', data: j.output_image.data };
  gez(j, 0); return bulunan.length ? bulunan[bulunan.length - 1] : null;
}
const ACILAR = [
  'tam karşıdan (ön görünüş)',
  'sol önden 45 derece açıyla',
  'sağ önden 45 derece açıyla',
  'yandan ya da arkadan (ürünün diğer yüzünü gösterecek şekilde)',
  'yakın çekim ayrıntı (kumaş dokusu, dikiş, desen ya da malzeme yüzeyi)'];
function yonerge(is, aci) {
  const ortak = 'Bu bir e-ticaret ürün fotoğrafı. ÜRÜNÜ DEĞİŞTİRME: renk, desen, doku, ölçü oranları, etiket, logo, yazı, dikiş ve bütün ayrıntılar birebir aynı kalsın; yeni parça, aksesuar ya da yazı ekleme. ';
  if (is === 'iyilestir') return ortak + 'Fotoğrafı yüksek kaliteli stüdyo ürün fotoğrafına çevir: keskinlik ve çözünürlüğü artır, gürültüyü ve bulanıklığı gider, ışığı dengeli ve doğal yap, renkleri gerçeğe sadık tut, arka planı düz beyaz yap. Kadraj ve ürünün duruşu aynı kalsın.';
  return ortak + 'Aynı ürünün ' + ACILAR[aci] + ' çekilmiş yeni bir stüdyo fotoğrafını oluştur: düz beyaz arka plan, yumuşak doğal ışık, ürün kadrajın ortasında ve tamamı görünür (ayrıntı çekiminde yakın plan). Fotoğrafta görünmeyen yüzleri tahmin ederken ürünün görünen tasarımıyla tutarlı ve sade kal.';
}

module.exports = function (X) {
  const { DOCS, DATA, CFG, send, body, ctx, serverAudit, serverWrite, log } = X;
  const F = path.join(DATA, 'anahtarlar.json');
  let C = {}; try { C = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { C = {}; }
  if (C.anthropicKey && !CFG.anthropicKey) CFG.anthropicKey = C.anthropicKey; // ayar.json'da yoksa buradaki kullanılır
  const cfgYay = () => { CFG.geminiKey = C.geminiKey || ''; CFG.aiSaglayici = C.saglayici || ''; CFG.geminiTextModel = C.geminiTextModel || ''; }; cfgYay(); // gemini.js (fatura okuma, asistan, piyasa, fotoğraf bulma) buradan okur
  const kaydet = () => { const t = F + '.tmp'; fs.writeFileSync(t, JSON.stringify(C, null, 1), { mode: 0o600 }); fs.renameSync(t, F); try { fs.chmodSync(F, 0o600); } catch (e) {} };
  const maske = s => s ? '••••' + String(s).slice(-4) : '';
  const SON = new Map(), cok = (k, n) => { const t = Date.now(), a = (SON.get(k) || []).filter(z => t - z < 60e3); a.push(t); SON.set(k, a); return a.length > n; };
  const model = () => C.geminiModel || 'gemini-nano-banana-2.1';

  async function gemini(img, is, aci) {
    const m = String(img).match(IMG); if (!m) throw new Error('Fotoğraf okunamadı');
    const url = process.env.MARIFA_GEMINI_URL || 'https://generativelanguage.googleapis.com/v1beta/interactions';
    const r = await istek(url, { 'x-goog-api-key': C.geminiKey, 'content-type': 'application/json' }, JSON.stringify({
      model: model(), input: [{ type: 'text', text: yonerge(is, aci) }, { type: 'image', mime_type: m[1], data: m[2] }],
      response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: '1:1', image_size: '2K' } }));
    let j = {}; try { j = JSON.parse(r.body || '{}'); } catch (e) {}
    if (!r.ok) throw new Error((j.error && (j.error.message || j.error.status)) || ('Görüntü modeli yanıt vermedi (' + r.status + ')'));
    const g = gorselBul(j); if (!g) throw new Error('Görüntü modeli fotoğraf döndürmedi');
    if (Buffer.byteLength(g.data, 'base64') > 12 * 1024 * 1024) throw new Error('Fotoğraf çok büyük geldi');
    return 'data:' + g.mt + ';base64,' + g.data;
  }

  X.hook(async (req, res, u, se) => {
    const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null, p = u.pathname, M = req.method;
    if (!x || !x.active) return send(res, 401, { error: 'Giriş gerekli' });
    if (p === '/api/anahtar') {
      if (!x.isOwner) return send(res, 403, { error: 'Yapay zekâ anahtarlarını yalnızca mağaza sahibi değiştirir' });
      if (M === 'GET') return send(res, 200, { anthropicKey: maske(C.anthropicKey || CFG.anthropicKey), anthropicDosyada: !!(CFG.anthropicKey && !C.anthropicKey), geminiKey: maske(C.geminiKey), geminiModel: model(), saglayici: C.saglayici || '', geminiTextModel: C.geminiTextModel || '', etkin: GEM.saglayici(CFG) });
      if (M === 'POST') {
        let b; try { b = await body(req, 8192); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
        const temiz = v => String(v || '').trim().replace(/\s+/g, '').slice(0, 300), deg = [];
        if (b.anthropicKey && !/^•/.test(b.anthropicKey)) { C.anthropicKey = temiz(b.anthropicKey); CFG.anthropicKey = C.anthropicKey; deg.push('Anthropic'); }
        if (b.anthropicSil) { delete C.anthropicKey; CFG.anthropicKey = ''; deg.push('Anthropic silindi'); }
        if (b.geminiKey && !/^•/.test(b.geminiKey)) { C.geminiKey = temiz(b.geminiKey); deg.push('Gemini'); }
        if (b.geminiSil) { delete C.geminiKey; deg.push('Gemini silindi'); }
        if (b.geminiModel && /^[a-z0-9.\-]{3,60}$/.test(String(b.geminiModel))) C.geminiModel = String(b.geminiModel);
        if ('geminiTextModel' in b) { const m = String(b.geminiTextModel || '').trim(); if (!m) delete C.geminiTextModel; else if (/^[a-z0-9.\-]{3,60}$/.test(m)) C.geminiTextModel = m; }
        if ('saglayici' in b) { if (['anthropic', 'gemini'].includes(b.saglayici)) { if (C.saglayici !== b.saglayici) deg.push('sağlayıcı: ' + b.saglayici); C.saglayici = b.saglayici; } else delete C.saglayici; }
        kaydet(); cfgYay(); serverAudit('Yapay zekâ anahtarı değişti', deg.join(', ') || 'model', se.uid, se.email);
        return send(res, 200, { ok: true });
      }
      return send(res, 405, { error: 'Yöntem yok' });
    }
    if (!x.isAdmin) return send(res, 403, { error: 'Fotoğraf stüdyosu yalnızca sahip/yönetici içindir' });
    if (p === '/api/studyo/durum') return send(res, 200, { hazir: !!C.geminiKey, model: model() });
    if (p === '/api/studyo/uret' && M === 'POST') {
      if (!C.geminiKey) return send(res, 503, { error: 'Fotoğraf stüdyosu için Ayarlar › Yapay Zekâ › Google Gemini anahtarı girin' });
      if (cok('u:' + se.uid, 20)) return send(res, 429, { error: 'Çok sık istek, bir dakika sonra deneyin' });
      let b; try { b = await body(req, 16e6); } catch (e) { return send(res, 413, { error: 'Fotoğraf çok büyük (en fazla 10 MB)' }); }
      const pid = String(b.pid || ''), pr = (DOCS.get('products/' + pid) || {}).d, is = b.is === 'aci' ? 'aci' : 'iyilestir', aci = Math.max(0, Math.min(4, b.aci | 0));
      if (!pr) return send(res, 404, { error: 'Ürün bulunamadı' });
      try { const img = await gemini(b.img, is, aci); serverAudit('Fotoğraf stüdyosu', (pr.name || pid) + ' · ' + (is === 'aci' ? 'açı ' + (aci + 1) : 'iyileştirme'), se.uid, se.email); return send(res, 200, { img }); }
      catch (e) { log('Fotoğraf stüdyosu: ' + e.message); return send(res, 502, { error: 'Fotoğraf üretilemedi: ' + String(e.message || e).slice(0, 160) }); }
    }
    if (p === '/api/studyo/galeri') {
      if (M === 'GET') { const pid = u.searchParams.get('pid') || '', g = (DOCS.get('galeri/' + pid) || {}).d || {}; return send(res, 200, { ana: g.ana || '', acilar: g.acilar || [], at: g.at || '' }); }
      if (M === 'POST') {
        let b; try { b = await body(req, 60e6); } catch (e) { return send(res, 413, { error: 'Fotoğraflar çok büyük' }); }
        const pid = String(b.pid || ''), pr = (DOCS.get('products/' + pid) || {}).d; if (!pr) return send(res, 404, { error: 'Ürün bulunamadı' });
        if (b.sil) { serverWrite('galeri/' + pid, null); serverAudit('Ürün galerisi silindi', pr.name || pid, se.uid, se.email); return send(res, 200, { ok: true }); }
        const eski = (DOCS.get('galeri/' + pid) || {}).d || {}, ok = s => typeof s === 'string' && IMG.test(s) && s.length < 16e6;
        const ana = b.ana === '' ? '' : ok(b.ana) ? b.ana : eski.ana || '';
        const acilar = Array.isArray(b.acilar) ? b.acilar.filter(ok).slice(0, 8) : eski.acilar || [];
        serverWrite('galeri/' + pid, { ana, acilar, at: new Date().toISOString(), by: se.uid });
        serverAudit('Ürün galerisi kaydedildi', (pr.name || pid) + ' · ' + (ana ? 'yüksek kalite ana fotoğraf · ' : '') + acilar.length + ' açı', se.uid, se.email);
        return send(res, 200, { ok: true });
      }
    }
    return send(res, 404, { error: 'Yok' });
  });
};
module.exports.gorselBul = gorselBul;
module.exports.yonerge = yonerge;
