'use strict';
// Kasa hızlı bağlantı: kasadaki QR'ı okutan telefon, giriş yapmadan yalnızca o kasaya barkod gönderebilir.
// Telefonun yetkisi tek bir eşleşmeyle sınırlıdır (12 saat); başka veri okuyamaz, satış yapamaz.
const crypto = require('crypto'), os = require('os');

module.exports = function (X) {
  const { DOCS, CFG, send, body, ctx, serverAudit } = X;
  const SURE = 12 * 3600e3, ES = new Map(), HIT = new Map(); // ES: id -> {th, uid, email, exp, kod:[], seq, tel, sepet}
  const sha = t => crypto.createHash('sha256').update(String(t)).digest();
  const bul = t => { if (!/^[a-f0-9]{48}$/.test(String(t || ''))) return null; const h = sha(t); for (const [id, e] of ES) if (e.exp > Date.now() && crypto.timingSafeEqual(h, e.th)) return [id, e]; return null; };
  const cok = (k, n) => { const t = Date.now(), a = (HIT.get(k) || []).filter(z => t - z < 60e3); a.push(t); HIT.set(k, a); return a.length > n; };
  setInterval(() => { HIT.clear(); const n = Date.now(); for (const [id, e] of ES) if (n > e.exp) ES.delete(id); }, 10 * 60e3);
  function adresler(req) {
    const port = CFG.httpsPort || 8443, out = [];
    if (CFG.publicUrl) out.push(String(CFG.publicUrl).replace(/\/+$/, ''));
    if (CFG.behindProxy) { const h = String((req && (req.headers['x-forwarded-host'] || req.headers.host)) || '').split(',')[0].trim(); if (/^[a-z0-9.-]+(:\d+)?$/i.test(h) && !out.includes('https://' + h)) out.push('https://' + h); return out; } // ters vekil arkasında doğrudan IP:port erişilmez
    let NI = {}; try { NI = os.networkInterfaces(); } catch (e) {} // kısıtlı systemd ortamında ağ arayüzleri okunamayabilir
    for (const i of Object.values(NI).flat()) if (i && i.family === 'IPv4' && !i.internal) out.push('https://' + i.address + ':' + port);
    return out;
  }
  function urunBul(kod) {
    for (const [p, x] of DOCS) if (p.startsWith('products/')) { const d = x.d || {}; if ([d.bc, d.tyBc, ...(Array.isArray(d.kodlar) ? d.kodlar : [])].some(b => b && String(b).trim().toUpperCase() === kod.toUpperCase())) return { ad: String(d.name || '').slice(0, 80), v: [d.color, d.size].filter(Boolean).join(' · ').slice(0, 60), fiyatK: d.priceK || 0, metre: d.unit === 'metre' }; }
    return null;
  }
  const magaza = () => ((DOCS.get('settings/main') || {}).d || {}).name || 'MARİFA';

  X.hook(async (req, res, u, se) => {
    const p = u.pathname, M = req.method, ip = req.socket.remoteAddress || '';
    const kasa = () => { const y = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; return y && y.isStaff ? y : null; };
    /* ---- Telefondan giriş adresleri (aynı Wi-Fi) ---- */
    if (p === '/api/okut/adres' && M === 'GET') { if (!kasa()) return send(res, 403, { error: 'Yetkiniz yok' }); return send(res, 200, { adresler: adresler(req), guvenli: X.secure() }); }
    /* ---- Kasa: yeni eşleşme QR'ı ---- */
    if (p === '/api/okut/yeni' && M === 'POST') {
      if (!kasa()) return send(res, 403, { error: 'Yetkiniz yok' });
      const b = await body(req, 1024); if (b.eski && ES.has(String(b.eski)) && ES.get(String(b.eski)).uid === se.uid) ES.delete(String(b.eski));
      for (const [id, e] of ES) if (e.uid === se.uid && ES.size > 50) ES.delete(id);
      const t = crypto.randomBytes(24).toString('hex'), id = crypto.randomBytes(6).toString('hex');
      ES.set(id, { th: sha(t), uid: se.uid, email: se.email || '', exp: Date.now() + SURE, kod: [], seq: 0, tel: null, sepet: null, foto: [], fseq: 0, fsay: [] });
      serverAudit('Telefon okuyucu bağlantısı oluşturuldu', 'kasa', se.uid, se.email);
      return send(res, 200, { id, t, adresler: adresler(req), guvenli: X.secure() });
    }
    /* ---- Kasa: telefondan gelen barkodları al, sepet özetini telefona ilet ---- */
    if (p === '/api/okut/al' && M === 'POST') {
      if (!kasa()) return send(res, 403, { error: 'Yetkiniz yok' });
      const b = await body(req, 4096), e = ES.get(String(b.id || ''));
      if (!e || e.uid !== se.uid || e.exp < Date.now()) return send(res, 404, { error: 'Bağlantı bitti', bitti: true });
      const son = +b.son || 0, kodlar = e.kod.filter(k => k.n > son);
      e.kod = e.kod.filter(k => k.n > son - 0 && Date.now() - k.at < 120e3).slice(-50);
      if (b.sepet && typeof b.sepet === 'object') e.sepet = { adet: Math.max(0, Math.min(9999, +b.sepet.adet || 0)), tutarK: Math.max(0, Math.round(+b.sepet.tutarK || 0)), son: String(b.sepet.son || '').slice(0, 80), at: Date.now() };
      const sonF = +b.sonF || 0, fotolar = (e.foto || []).filter(f => f.n > sonF); e.foto = fotolar.slice(-20);
      return send(res, 200, { fotolar: fotolar.map(f => ({ n: f.n, img: f.img })), kodlar: kodlar.map(k => ({ n: k.n, kod: k.kod })), bagli: !!(e.tel && Date.now() - e.tel.at < 45e3), cihaz: e.tel ? e.tel.cihaz : '' });
    }
    if (p === '/api/okut/kapat' && M === 'POST') {
      if (!kasa()) return send(res, 403, { error: 'Yetkiniz yok' });
      const b = await body(req, 1024), e = ES.get(String(b.id || '')); if (e && e.uid === se.uid) ES.delete(String(b.id));
      return send(res, 200, { ok: true });
    }
    /* ---- Telefon (giriş yok, yalnızca QR'daki anahtar) ---- */
    /* ---- Telefon: fatura/irsaliye fotoğrafı ---- */
    if (p === '/api/okut/foto' && M === 'POST') {
      if (cok('f' + ip, 30)) return send(res, 429, { error: 'Çok fazla fotoğraf, biraz bekleyin' });
      let b; try { b = await body(req, 7e6); } catch (er) { return send(res, 413, { error: 'Fotoğraf çok büyük' }); }
      const r = bul(b.t); if (!r) return send(res, 404, { error: 'Bağlantının süresi doldu. Kasadaki QR kodu yeniden okutun.', bitti: true });
      const [, e] = r, img = String(b.img || '');
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(img) || img.length > 6e6) return send(res, 400, { error: 'Fotoğraf okunamadı' });
      const t = Date.now(); e.fsay = (e.fsay || []).filter(z => t - z < 3600e3); if (e.fsay.length >= 40) return send(res, 429, { error: 'Bir saatte en fazla 40 sayfa' });
      e.fsay.push(t); e.fseq = (e.fseq || 0) + 1; e.foto = e.foto || []; e.foto.push({ n: e.fseq, img, at: t }); e.tel = { at: t, cihaz: e.tel ? e.tel.cihaz : 'Telefon' };
      return send(res, 200, { ok: true, n: e.fseq });
    }
    if (p === '/api/okut/durum' || p === '/api/okut/gonder') {
      if (cok(ip, 240)) return send(res, 429, { error: 'Çok hızlı, biraz bekleyin' });
      const b = M === 'POST' ? await body(req, 2048) : { t: u.searchParams.get('t') }, r = bul(b.t);
      if (!r) return send(res, 404, { error: 'Bağlantının süresi doldu. Kasadaki QR kodu yeniden okutun.', bitti: true });
      const [, e] = r; e.tel = { at: Date.now(), cihaz: /iPhone|iPad/.test(req.headers['user-agent'] || '') ? 'iPhone' : /Android/.test(req.headers['user-agent'] || '') ? 'Android' : 'Telefon' };
      const sepet = e.sepet && Date.now() - e.sepet.at < 60e3 ? { adet: e.sepet.adet, tutarK: e.sepet.tutarK, son: e.sepet.son } : null;
      if (p === '/api/okut/durum') return send(res, 200, { magaza: magaza(), sepet, kasaAcik: !!(e.sepet && Date.now() - e.sepet.at < 10e3) });
      if (M !== 'POST') return send(res, 405, { error: 'method' });
      const kod = String(b.kod || '').trim();
      if (!/^[\x21-\x7e]{1,64}$/.test(kod)) return send(res, 400, { error: 'Barkod okunamadı' });
      e.seq++; e.kod.push({ n: e.seq, kod, at: Date.now() });
      return send(res, 200, { ok: true, urun: urunBul(kod), sepet });
    }
    return send(res, 404, { error: 'not-found' });
  });
};
