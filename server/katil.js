'use strict';
// QR ile personel kaydı: sahip/yönetici bir davet QR'ı açar, çalışan kendi telefonundan adını, kullanıcı adını (e-posta) ve şifresini yazar.
// Davet tek kullanımlıktır ve 30 dakikada geçersiz olur; anahtarın yalnızca özeti (sha256) tutulur. Davetler bellekte durur (sunucu yeniden
// başlarsa geçersiz olur). Hesap varsayılan olarak "Onay bekliyor" (rol: none) açılır; yönetici Ayarlar › Kullanıcılar'dan rol verir.
// İsteğe bağlı olarak davette rol baştan verilir (yönetici açıkça seçerse). Mağaza bilgisayarı kipinde hesap açılmaz (bulutta açılır).
const crypto = require('crypto'), os = require('os');

module.exports = function (X) {
  const { DOCS, CFG, send, body, ctx, serverWrite, serverAudit, hesapAc } = X;
  const SURE = 30 * 60e3, DAVET = new Map(); // th -> {exp, rol, br, by, byUid}
  const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
  const temiz = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const ROLLER = { staff: 'Personel', tailor: 'Terzi' };
  const HIT = new Map(), limit = ip => { const n = Date.now(), a = (HIT.get(ip) || []).filter(t => n - t < 60e3); a.push(n); HIT.set(ip, a); return a.length > 20; };
  setInterval(() => { HIT.clear(); const n = Date.now(); for (const [k, d] of DAVET) if (n > d.exp) DAVET.delete(k); }, 5 * 60e3);
  const bul = t => /^[a-f0-9]{48}$/.test(String(t || '')) ? DAVET.get(sha(t)) || null : null;
  function adresler(req) {
    const port = CFG.httpsPort || 8443, out = [];
    if (CFG.publicUrl) out.push(String(CFG.publicUrl).replace(/\/+$/, ''));
    if (CFG.behindProxy) { const h = String((req && (req.headers['x-forwarded-host'] || req.headers.host)) || '').split(',')[0].trim(); if (/^[a-z0-9.-]+(:\d+)?$/i.test(h) && !out.includes('https://' + h)) out.push('https://' + h); return out; } // ters vekil arkasında doğrudan IP:port erişilmez
    let NI = {}; try { NI = os.networkInterfaces(); } catch (e) {} // kısıtlı systemd ortamında ağ arayüzleri okunamayabilir
    for (const i of Object.values(NI).flat()) if (i && i.family === 'IPv4' && !i.internal) out.push('https://' + i.address + ':' + port);
    return out;
  }
  const magaza = () => ((DOCS.get('settings/main') || {}).d || {}).name || 'Mağaza';

  X.hook(async (req, res, u, se) => {
    const p = u.pathname, M = req.method, ip = req.socket.remoteAddress || '';
    if (p === '/api/katil/yeni' && M === 'POST') {
      const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null; if (!x || !x.isAdmin) return send(res, 403, { error: 'Personel davetini yalnızca sahip/yönetici açar' });
      if (X.mode() === 'magaza') return send(res, 409, { error: 'Hesaplar bulut adresinden açılır; bu davetı bulut adresinde oluşturun.' });
      const b = await body(req, 2048), t = crypto.randomBytes(24).toString('hex'), rol = b.dogrudan && ROLLER[b.rol] ? b.rol : '';
      DAVET.set(sha(t), { exp: Date.now() + SURE, rol, br: temiz(b.br, 40), by: se.email || '', byUid: se.uid });
      serverAudit('Personel QR daveti açıldı', rol ? 'Rol: ' + ROLLER[rol] : 'Onay bekleyecek', se.uid, se.email);
      return send(res, 200, { t, adresler: adresler(req), guvenli: X.secure(), sure: SURE });
    }
    if (limit(ip)) return send(res, 429, { error: 'Çok fazla deneme. Bir dakika sonra tekrar deneyin.' });
    if (p === '/api/katil/ac' && M === 'GET') {
      const d = bul(u.searchParams.get('t')); if (!d) return send(res, 404, { error: 'Davet geçersiz ya da kullanılmış. Yöneticiden yeni QR isteyin.' });
      if (Date.now() > d.exp) return send(res, 410, { error: 'Davetin süresi doldu. Yöneticiden yeni QR isteyin.' });
      return send(res, 200, { magaza: magaza(), rol: d.rol ? ROLLER[d.rol] : '', onay: !d.rol });
    }
    if (p === '/api/katil/gonder' && M === 'POST') {
      const b = await body(req, 4096), k = sha(String(b.t || '')), d = /^[a-f0-9]{48}$/.test(String(b.t || '')) ? DAVET.get(k) : null;
      if (!d) return send(res, 404, { error: 'Davet geçersiz ya da kullanılmış. Yöneticiden yeni QR isteyin.' });
      if (Date.now() > d.exp) { DAVET.delete(k); return send(res, 410, { error: 'Davetin süresi doldu. Yöneticiden yeni QR isteyin.' }); }
      const ad = temiz(b.ad, 60); if (ad.length < 3) return send(res, 400, { error: 'Adınızı ve soyadınızı yazın.' });
      if (!b.kvkk) return send(res, 400, { error: 'Aydınlatma metnini onaylayın.' });
      if (String(b.sifre || '') !== String(b.sifre2 || '')) return send(res, 400, { error: 'Şifreler aynı değil.' });
      let r; try { r = hesapAc(b.eposta, String(b.sifre || ''), ad, d.byUid, { kaynak: 'qr-davet', ...(d.rol ? { role: d.rol } : {}), ...(d.br ? { br: d.br } : {}) }); } catch (e) { return send(res, 400, { error: e.message }); }
      DAVET.delete(k); // tek kullanımlık
      serverAudit('Personel QR ile kayıt oldu', ad + ' · ' + r.email + (d.rol ? ' · ' + ROLLER[d.rol] : ' · onay bekliyor'), d.byUid, d.by);
      return send(res, 200, { ok: true, onay: !d.rol });
    }
    return send(res, 404, { error: 'Yok' });
  });
};
