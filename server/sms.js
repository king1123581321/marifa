'use strict';
// Netgsm SMS gönderimi (REST v2). Anahtarlar yalnızca bu sunucuda (veri/sms.json, yalnızca okunabilir izinle) tutulur.
// Bilgilendirme mesajları (taksit, ödeme, kayıt bağlantısı) İYS "bilgilendirme" olarak gönderilir; kampanya mesajı bu yoldan gönderilmez.
const fs = require('fs'), path = require('path'), https = require('https');

module.exports = function (X) {
  const { DATA, DOCS, send, body, ctx, serverAudit } = X;
  const F = path.join(DATA, 'sms.json');
  const rd = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { return {}; } };
  const wr = o => { const t = F + '.tmp'; fs.writeFileSync(t, JSON.stringify(o), { mode: 0o600 }); fs.renameSync(t, F); };
  let C = rd();
  const tel = p => { let s = String(p || '').replace(/\D/g, ''); if (s.startsWith('90') && s.length === 12) s = s.slice(2); if (s.startsWith('0') && s.length === 11) s = s.slice(1); return /^5\d{9}$/.test(s) ? s : null; };
  const HATA = { '20': 'Mesaj metni hatalı ya da çok uzun', '30': 'Kullanıcı adı/şifre hatalı ya da API izni yok (IP kısıtı olabilir)', '40': 'Gönderici adı (başlık) tanımlı değil', '50': 'Hesap İYS kontrollü gönderime uygun değil', '51': 'İYS marka bilgisi yok', '70': 'Eksik ya da hatalı parametre', '80': 'Gönderim sınırı aşıldı', '85': 'Aynı numaraya 1 dakikada çok fazla mesaj' };
  const SAY = new Map(); // kullanıcı başına saatlik sınır
  function post(data) {
    return new Promise((ok, no) => {
      const u = new URL((process.env.MARIFA_SMS_URL || 'https://api.netgsm.com.tr') + '/sms/rest/v2/send'), b = JSON.stringify(data);
      const r = https.request({ hostname: u.hostname, port: u.port || 443, path: u.pathname, method: 'POST', timeout: 20000, rejectUnauthorized: !process.env.MARIFA_TEST_INSECURE,
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(b), Authorization: 'Basic ' + Buffer.from(C.user + ':' + C.pass).toString('base64') } }, res => {
        let s = ''; res.setEncoding('utf8'); res.on('data', c => s += c); res.on('end', () => { let j = {}; try { j = JSON.parse(s); } catch (e) { j = { code: s.trim().slice(0, 4) }; } ok({ status: res.statusCode, j }); });
      });
      r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no); r.write(b); r.end();
    });
  }
  async function gonder(no, msg) {
    if (!C.user || !C.pass || !C.header) throw new Error('Netgsm bağlı değil');
    const n = tel(no); if (!n) throw new Error('Telefon numarası geçersiz');
    const m = String(msg || '').trim().slice(0, 900); if (!m) throw new Error('Mesaj boş');
    const r = await post({ msgheader: C.header, encoding: 'TR', iysfilter: '0', appname: 'MARIFA', messages: [{ msg: m, no: n }] });
    const code = String(r.j.code || ''); if (code !== '00') throw new Error('Netgsm: ' + (HATA[code] || 'hata ' + (code || r.status)));
    return { jobid: r.j.jobid || '' };
  }
  X.expose(gonder, () => C);

  X.hook(async (req, res, u, se) => {
    const p = u.pathname, M = req.method, x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null;
    if (!x || !x.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
    if (p === '/api/sms/durum') return send(res, 200, { bagli: !!(C.user && C.pass && C.header), header: C.header || '', user: x.isAdmin ? (C.user || '') : '' });
    if (p === '/api/sms/gonder' && M === 'POST') {
      const b = await body(req, 8192), k = se.uid, now = Date.now(), a = (SAY.get(k) || []).filter(t => now - t < 3600e3);
      if (a.length >= 100) return send(res, 429, { error: 'Saatlik SMS sınırına ulaşıldı (100).' }); a.push(now); SAY.set(k, a);
      try { const r = await gonder(b.to, b.msg); serverAudit('SMS gönderildi', String(b.tur || 'bilgi') + ' · ' + String(b.to || '').replace(/\d(?=\d{2})/g, '*'), se.uid, se.email); return send(res, 200, r); }
      catch (e) { return send(res, 400, { error: require('./hata.js').hataTR(e, 'Netgsm') }); }
    }
    if (p === '/api/sms/ayar' && M === 'POST') {
      if (!x.isOwner) return send(res, 403, { error: 'Yalnızca mağaza sahibi' });
      const b = await body(req, 4096);
      if (b.kaldir) { C = {}; wr(C); serverAudit('Netgsm bağlantısı kaldırıldı', ''); return send(res, 200, { ok: true }); }
      const user = String(b.user || C.user || '').trim(), header = String(b.header || '').trim();
      if (!/^\d{8,12}$/.test(user)) return send(res, 400, { error: 'Kullanıcı adı (abone numarası) yalnızca rakam olmalı' });
      if (!header || header.length > 11) return send(res, 400, { error: 'Gönderici adı (başlık) 1–11 karakter olmalı' });
      C = { user, pass: b.pass ? String(b.pass) : C.pass, header }; if (!C.pass) return send(res, 400, { error: 'API şifresi gerekli' });
      wr(C); serverAudit('Netgsm bağlantısı kaydedildi', header);
      if (b.test) { try { await gonder(b.test, (b.magaza || 'MARİFA') + ' SMS bağlantı denemesi başarılı.'); } catch (e) { return send(res, 400, { error: 'Kaydedildi ama deneme mesajı gitmedi: ' + e.message }); } }
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not-found' });
  });
};
