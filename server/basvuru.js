'use strict';
// Müşteri öz-kayıt (elden taksit): personel QR kod açar, müşteri kendi telefonundan formu doldurur,
// telefon numarası doğrulama koduyla kanıtlanır. Bağlantı tek kullanımlıktır ve 30 dakikada geçersiz olur.
// Kişisel veriler müşteri kartına aktarıldıktan sonra başvuru kaydından silinir (KVKK: veri en aza indirme).
const crypto = require('crypto'), os = require('os');

module.exports = function (X) {
  const { DOCS, CFG, send, body, ctx, serverWrite, serverAudit } = X;
  const SURE = 30 * 60e3, TUT = 24 * 3600e3;
  const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
  const docs = () => { const o = []; for (const [p, x] of DOCS) if (p.startsWith('basvuru/')) o.push([p.slice(8), x.d]); return o; };
  const byToken = t => { if (!/^[a-f0-9]{48}$/.test(String(t || ''))) return null; const h = sha(t); return docs().find(([, d]) => d.th === h) || null; };
  const ayar = () => (DOCS.get('settings/main') || {}).d || {};
  const temiz = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const tcOk = t => { if (!/^[1-9]\d{10}$/.test(t)) return false; const d = t.split('').map(Number), a = d[0] + d[2] + d[4] + d[6] + d[8], b = d[1] + d[3] + d[5] + d[7]; return ((a * 7 - b) % 10 + 10) % 10 === d[9] && d.slice(0, 10).reduce((x, y) => x + y, 0) % 10 === d[10]; };
  const telNorm = p => { let s = String(p || '').replace(/\D/g, ''); if (s.startsWith('90') && s.length === 12) s = '0' + s.slice(2); if (s.length === 10 && s[0] === '5') s = '0' + s; return /^05\d{9}$/.test(s) ? s : null; };

  // Kaba kuvvete karşı: IP başına dakikada en fazla 30 genel istek
  const HIT = new Map();
  const limit = ip => { const n = Date.now(), a = (HIT.get(ip) || []).filter(t => n - t < 60e3); a.push(n); HIT.set(ip, a); return a.length > 30; };
  setInterval(() => { HIT.clear(); const n = Date.now(); for (const [id, d] of docs()) if (d.tur !== 'kalici' && n > Date.parse(d.exp || d.at || 0) + TUT) serverWrite('basvuru/' + id, null); }, 15 * 60e3);

  function adresler(req) {
    const port = CFG.httpsPort || 8443, out = [];
    if (CFG.publicUrl) out.push(String(CFG.publicUrl).replace(/\/+$/, ''));
    if (CFG.behindProxy) { const h = String((req && (req.headers['x-forwarded-host'] || req.headers.host)) || '').split(',')[0].trim(); if (/^[a-z0-9.-]+(:\d+)?$/i.test(h) && !out.includes('https://' + h)) out.push('https://' + h); return out; } // ters vekil arkasında doğrudan IP:port erişilmez
    let NI = {}; try { NI = os.networkInterfaces(); } catch (e) {} // kısıtlı systemd ortamında ağ arayüzleri okunamayabilir
    for (const i of Object.values(NI).flat()) if (i && i.family === 'IPv4' && !i.internal) out.push('https://' + i.address + ':' + port);
    return out;
  }

  X.hook(async (req, res, u, se) => {
    const p = u.pathname, M = req.method, ip = req.socket.remoteAddress || '';
    /* ---- Personel: yeni başvuru bağlantısı ---- */
    if (p === '/api/basvuru/yeni' && M === 'POST') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
      const t = crypto.randomBytes(24).toString('hex'), id = crypto.randomBytes(6).toString('hex'), at = new Date().toISOString();
      serverWrite('basvuru/' + id, { th: sha(t), st: 'bekle', at, exp: new Date(Date.now() + SURE).toISOString(), by: se.email || '', form: null, kod: '', deneme: 0 });
      return send(res, 200, { id, t, adresler: adresler(req), guvenli: X.secure() });
    }
    /* ---- Yönetici: kalıcı kayıt QR'ı (fiyat listesi, afiş). Bağlantı açılınca 24 saatlik tek kullanımlık başvuru üretilir. ---- */
    if (p === '/api/basvuru/kalici-yeni' && M === 'POST') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isAdmin) return send(res, 403, { error: 'Kalıcı kayıt QR’ını yalnızca sahip/yönetici oluşturur' });
      const k = crypto.randomBytes(24).toString('hex'); serverWrite('basvuru/kalici', { tur: 'kalici', kh: sha(k), at: new Date().toISOString(), by: se.email || '' });
      serverAudit('Kalıcı müşteri kayıt QR’ı oluşturuldu', 'Eski basılı QR’lar geçersiz', se.uid, se.email);
      return send(res, 200, { k, adresler: adresler(req), guvenli: X.secure() });
    }
    if (p === '/api/basvuru/kalici-kapat' && M === 'POST') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isAdmin) return send(res, 403, { error: 'Yetkiniz yok' });
      serverWrite('basvuru/kalici', null); serverAudit('Kalıcı müşteri kayıt QR’ı kapatıldı', '', se.uid, se.email); return send(res, 200, { ok: true });
    }
    /* ---- Personel: sözleşme için uzaktan imza bağlantısı ---- */
    if (p === '/api/basvuru/imza-yeni' && M === 'POST') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
      const b = await body(req, 32768), o = (DOCS.get('orders/' + String(b.oid || '')) || {}).d; if (!o || o.type !== 'inst') return send(res, 404, { error: 'Taksitli satış bulunamadı' });
      const kind = b.kind === 'imza-kefil' ? 'imza-kefil' : 'imza';
      const t = crypto.randomBytes(24).toString('hex'), id = crypto.randomBytes(6).toString('hex');
      serverWrite('basvuru/' + id, { tur: 'imza', th: sha(t), st: 'bekle', at: new Date().toISOString(), exp: new Date(Date.now() + 3 * 24 * 3600e3).toISOString(), oid: String(b.oid), kind, metin: temiz(b.metin, 6000), by: se.email || '',
        satirlar: (Array.isArray(b.satirlar) ? b.satirlar : []).slice(0, 200).map(l => ({ ad: temiz(l.n, 160), mik: temiz(l.q, 30), tutar: Math.round(+l.t || 0) })) });
      return send(res, 200, { id, t, adresler: adresler(req), guvenli: X.secure() });
    }
    /* ---- Personel: bir satışın imza bağlantıları (durum) ve iptal ---- */
    if (p === '/api/basvuru/imza-liste' && M === 'GET') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
      const oid = String(u.searchParams.get('oid') || ''), n = Date.now();
      return send(res, 200, { liste: docs().filter(([, d]) => d.tur === 'imza' && d.oid === oid).map(([id, d]) => ({ id, kind: d.kind, at: d.at, exp: d.exp, st: d.st === 'bekle' && n > Date.parse(d.exp) ? 'sure' : d.st, by: d.by || '' })).sort((a, b) => String(b.at).localeCompare(String(a.at))) });
    }
    if (p === '/api/basvuru/imza-iptal' && M === 'POST') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
      const b = await body(req, 1024), id = String(b.id || ''), d = (DOCS.get('basvuru/' + id) || {}).d;
      if (!/^[a-f0-9]{12}$/.test(id) || !d || d.tur !== 'imza') return send(res, 404, { error: 'Bağlantı bulunamadı' });
      if (d.st !== 'bekle') return send(res, 409, { error: d.st === 'imzali' ? 'Sözleşme zaten imzalandı; bağlantı iptal edilemez.' : 'Bağlantı zaten kapalı.' });
      serverWrite('basvuru/' + id, { ...d, st: 'iptal', iptalAt: new Date().toISOString(), iptalBy: se.email || '', metin: '', satirlar: [] });
      serverAudit('Uzaktan imza bağlantısı iptal edildi', d.oid, se.uid, se.email);
      return send(res, 200, { ok: true });
    }
    /* ---- Müşteri (girişsiz, yalnızca bağlantıdaki anahtarla) ---- */
    if (limit(ip)) return send(res, 429, { error: 'Çok fazla deneme. Bir dakika sonra tekrar deneyin.' });
    if (p === '/api/basvuru/kalici-ac' && M === 'GET') {
      const k = String(u.searchParams.get('k') || ''), kd = (DOCS.get('basvuru/kalici') || {}).d;
      if (!/^[a-f0-9]{48}$/.test(k) || !kd || !kd.kh || !crypto.timingSafeEqual(Buffer.from(sha(k)), Buffer.from(kd.kh))) return send(res, 404, { error: 'Bu kayıt QR’ı artık geçerli değil. Mağazadan güncel QR’ı isteyin.' });
      const n = Date.now(), son = docs().filter(([, d]) => d.kaynak === 'kalici' && d.st === 'bekle' && n - Date.parse(d.at) < 3600e3).length;
      if (son >= 60) return send(res, 429, { error: 'Şu anda çok fazla kayıt açıldı. Biraz sonra tekrar deneyin.' });
      const t = crypto.randomBytes(24).toString('hex'), id = crypto.randomBytes(6).toString('hex'), at = new Date().toISOString();
      serverWrite('basvuru/' + id, { th: sha(t), st: 'bekle', at, exp: new Date(n + TUT).toISOString(), by: 'Kalıcı QR', kaynak: 'kalici', form: null, kod: '', deneme: 0 });
      return send(res, 200, { t });
    }
    if (p === '/api/basvuru/ac' && M === 'GET') {
      const h = byToken(u.searchParams.get('t')); if (!h) return send(res, 404, { error: 'Bağlantı geçersiz.' });
      const [, d] = h, s = ayar(); if (Date.now() > Date.parse(d.exp) && d.st === 'bekle') return send(res, 410, { error: 'Bağlantının süresi doldu. Mağazadan yeni QR kod isteyin.' });
      if (d.tur === 'imza') {
        if (d.st === 'iptal') return send(res, 410, { error: 'Bu bağlantı mağaza tarafından iptal edildi. Gerekirse mağazadan yeni bağlantı isteyin.' });
        if (Date.now() > Date.parse(d.exp)) return send(res, 410, { error: 'Bağlantının süresi doldu. Mağazadan yeni bağlantı isteyin.' });
        const o = (DOCS.get('orders/' + d.oid) || {}).d || {}, c = (DOCS.get('customers/' + o.cid) || {}).d || {};
        return send(res, 200, { tur: 'imza', st: d.st, kind: d.kind, magaza: s.name || 'Mağaza', belge: { no: d.oid, tarih: o.date || '', musteri: c.name || '', kefil: o.guar ? o.guar.name : '', metin: d.metin,
          satirlar: d.satirlar || [],
          toplam: o.totalK || 0, pesinat: o.downK || 0, taksit: (o.inst || []).map(i => ({ vade: i.due, tutar: i.amt })) } });
      }
      return send(res, 200, { st: d.st, kalici: d.kaynak === 'kalici', magaza: s.name || 'Mağaza', metin: s.kvkkMetin || '', tel: d.form ? d.form.tel.slice(0, 4) + ' *** ** ' + d.form.tel.slice(-2) : '' });
    }
    if (p === '/api/basvuru/gonder' && M === 'POST') {
      const b = await body(req, 16384), h = byToken(b.t); if (!h) return send(res, 404, { error: 'Bağlantı geçersiz.' });
      const [id, d] = h; if (d.st !== 'bekle') return send(res, 409, { error: 'Bu form zaten gönderildi.' }); if (Date.now() > Date.parse(d.exp)) return send(res, 410, { error: 'Bağlantının süresi doldu.' });
      const f = b.form || {}, e = [];
      const ad = temiz(f.ad, 80), tel = telNorm(f.tel), tc = String(f.tc || '').replace(/\D/g, ''), il = temiz(f.il, 40), ilce = temiz(f.ilce, 40), mah = temiz(f.mah, 80), adres = temiz(f.adres, 300), eposta = temiz(f.eposta, 120), dogum = temiz(f.dogum, 10), is = temiz(f.is, 120);
      if (ad.split(' ').filter(Boolean).length < 2) e.push('Adınızı ve soyadınızı yazın.');
      if (!tel) e.push('Cep telefonu 05XX XXX XX XX biçiminde olmalı.');
      if (tc && !tcOk(tc)) e.push('T.C. kimlik numarası geçersiz.');
      if (!il || !ilce || !adres) e.push('İl, ilçe ve açık adres gerekli.');
      if (eposta && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta)) e.push('E-posta adresi geçersiz.');
      if (dogum && !/^\d{4}-\d{2}-\d{2}$/.test(dogum)) e.push('Doğum tarihi geçersiz.');
      if (!f.aydinlatma) e.push('Aydınlatma metnini okuduğunuzu onaylayın.');
      if (e.length) return send(res, 400, { error: e.join(' ') });
      const now = new Date().toISOString(), kod = String(crypto.randomInt(100000, 1000000));
      serverWrite('basvuru/' + id, { ...d, st: 'dolu', kod, deneme: 0, form: { ad, tel, tc, il, ilce, mah, adres, eposta, dogum, is, onay: { aydinlatma: now, wa: f.wa ? now : '', mkt: f.mkt ? now : '' }, ip: ip.replace(/^::ffff:/, ''), cihaz: temiz(req.headers['user-agent'], 160) } });
      return send(res, 200, { ok: true });
    }
    if (p === '/api/basvuru/imzala' && M === 'POST') {
      const b = await body(req, 600000), h = byToken(b.t); if (!h) return send(res, 404, { error: 'Bağlantı geçersiz.' });
      const [id, d] = h; if (d.tur !== 'imza') return send(res, 400, { error: 'Geçersiz istek' }); if (d.st !== 'bekle') return send(res, 409, { error: d.st === 'iptal' ? 'Bu bağlantı iptal edildi.' : 'Sözleşme zaten imzalandı.' });
      if (Date.now() > Date.parse(d.exp)) return send(res, 410, { error: 'Bağlantının süresi doldu.' });
      const img = String(b.img || ''), ad = temiz(b.ad, 80);
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 500000 || img.length < 2000) return send(res, 400, { error: 'İmza alınamadı. Lütfen tekrar imzalayın.' });
      if (ad.split(' ').filter(Boolean).length < 2) return send(res, 400, { error: 'Adınızı ve soyadınızı yazın.' });
      if (!b.onay) return send(res, 400, { error: 'Sözleşmeyi okuduğunuzu onaylayın.' });
      const at = new Date().toISOString();
      serverWrite('proofs/' + crypto.randomBytes(8).toString('hex'), { oid: d.oid, kind: d.kind, img, at, by: 'Uzaktan imza: ' + ad, uid: '', uzak: { ad, ip: ip.replace(/^::ffff:/, ''), cihaz: temiz(req.headers['user-agent'], 160) } });
      serverWrite('basvuru/' + id, { ...d, st: 'imzali', imzaAt: at, metin: '', satirlar: [] });
      serverAudit(d.kind === 'imza-kefil' ? 'Kefil sözleşmeyi uzaktan imzaladı' : 'Taksit sözleşmesi uzaktan imzalandı', d.oid + ' · ' + ad);
      return send(res, 200, { ok: true });
    }
    if (p === '/api/basvuru/dogrula' && M === 'POST') {
      const b = await body(req, 1024), h = byToken(b.t); if (!h) return send(res, 404, { error: 'Bağlantı geçersiz.' });
      const [id, d] = h; if (d.st === 'dogru' || d.st === 'kayit') return send(res, 200, { ok: true });
      if (d.st !== 'dolu') return send(res, 409, { error: 'Önce formu gönderin.' });
      if ((d.deneme || 0) >= 5) return send(res, 429, { error: 'Çok fazla hatalı deneme. Mağaza görevlisinden yeni kod isteyin.' });
      const ok = d.kod && crypto.timingSafeEqual(Buffer.from(sha(String(b.kod || '').trim())), Buffer.from(sha(d.kod)));
      if (!ok) { serverWrite('basvuru/' + id, { ...d, deneme: (d.deneme || 0) + 1 }); return send(res, 400, { error: 'Kod hatalı. Kalan deneme: ' + (4 - (d.deneme || 0)) }); }
      serverWrite('basvuru/' + id, { ...d, st: 'dogru', kod: '', dogrulandi: new Date().toISOString() });
      serverAudit('Müşteri telefonu doğrulandı (QR kayıt)', d.form.ad);
      return send(res, 200, { ok: true });
    }
    if (p === '/api/basvuru/yenikod' && M === 'POST') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
      const b = await body(req, 1024), d = (DOCS.get('basvuru/' + String(b.id || '')) || {}).d; if (!d || d.st !== 'dolu') return send(res, 404, { error: 'Başvuru bulunamadı' });
      serverWrite('basvuru/' + b.id, { ...d, kod: String(crypto.randomInt(100000, 1000000)), deneme: 0 }); return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not-found' });
  });
};
