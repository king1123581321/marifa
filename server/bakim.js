'use strict';
// Onaylı bakım / beden geçişi / mevsimsel yenileme hatırlatmaları — sunucu eklentisi (bağımlılıksız).
// Kuyruk: care_reminders (ADMIN_C). Sunucu adayları üretir (durum 'bekliyor'); HİÇBİR mesaj sahibinin/yöneticinin onayı olmadan gitmez.
// Gönderim: onaylanmış + zamanı gelmiş + KVKK izni (gönderim anında yeniden denetlenir). WhatsApp şablonu (online.js hesabı) yoksa Netgsm SMS.
// Çift sunucu: üretim ve gönderim yalnızca 'bakim' kilidi bu sunucudaysa (kilit.js) — aynı mesaj iki kez gitmez. Otomatik toplu gönderim varsayılan KAPALI.
// Telefon numarası kuyruk belgesine yazılmaz; yapay zekâya hiçbir şey gönderilmez. Toplu gönderim ve tarama denetim kaydına (audit) yazılır.
const BK = require('./bakim-cekirdek.js');
const { trGun } = require('./tarih.js');

module.exports = function (X) {
  const { DOCS, send, body, ctx, serverWrite, serverAudit, log } = X, KL = X.kilit;
  const ayarlar = () => (DOCS.get('settings/main') || {}).d || {};
  const A = () => BK.ayarBirlestir(ayarlar().bakim);
  const kol = c => { const o = {}, on = c + '/'; for (const [k, v] of DOCS) if (k.startsWith(on) && v && v.d) o[k.slice(on.length)] = v.d; return o; };
  const bizde = () => !KL || KL.bizde('bakim');
  const kanal = () => { const o = X.online && X.online(); return { wa: !!(o && o.waHazir()), sms: !!(o && o.smsHazir() && X.sms && X.sms()) }; };

  function tara(kim) {
    if (!bizde()) return { eklenen: 0, kilit: false };
    const yeni = BK.adaylar({ orders: kol('orders'), customers: kol('customers'), products: kol('products'), care_reminders: kol('care_reminders') }, trGun(), ayarlar().bakim, ayarlar().name || 'MARİFA');
    for (const x of yeni) serverWrite('care_reminders/' + x.id, x.d);
    if (yeni.length) { log('Bakım hatırlatma kuyruğuna ' + yeni.length + ' kayıt eklendi'); if (kim) serverAudit('Hatırlatma kuyruğu tarandı', yeni.length + ' yeni kayıt', kim.uid, kim.email); }
    return { eklenen: yeni.length, kilit: true };
  }

  async function tekGonder(id, r) {
    const c = (DOCS.get('customers/' + r.cid) || {}).d, g = BK.gonderilebilir(r, c, trGun());
    if (!g.ok) return { id, ok: false, neden: g.neden };
    const o = X.online && X.online(), metin = String(r.metin || '').replace(/[\r\n\t]+/g, ' · ').slice(0, 900); let k = '';
    if (o && o.waHazir()) { try { await o.waGonder(c.phone, A().waSablon, metin); k = 'wa'; } catch (e) { if (!(o.smsHazir())) return { id, ok: false, neden: String(e.message || e).slice(0, 160) }; } }
    if (!k) { const sms = X.sms && X.sms(); if (!sms || !o || !o.smsHazir()) return { id, ok: false, neden: 'WhatsApp ya da Netgsm bağlı değil' }; try { await sms(c.phone, metin, r.pazarlama ? 'pazarlama' : 'bilgi'); k = 'sms'; } catch (e) { return { id, ok: false, neden: String(e.message || e).slice(0, 160) }; } }
    const son = (DOCS.get('care_reminders/' + id) || {}).d || r; // arada iptal edildiyse üzerine yazma
    if (son.durum === 'onaylandi') serverWrite('care_reminders/' + id, { ...son, durum: 'gonderildi', kanal: k, gonderAt: new Date().toISOString() });
    return { id, ok: true, kanal: k };
  }
  let mesgul = false;
  async function gonder(ids, kim) {
    if (mesgul) { const e = new Error('Gönderim zaten sürüyor'); e.kod = 409; throw e; }
    if (KL) KL.al('bakim', false); // başka sunucuda açıksa hata verir (iki kez gönderim olmasın)
    mesgul = true; const sonuc = [];
    try {
      const hepsi = kol('care_reminders'), liste = Object.entries(hepsi).filter(([id, r]) => (!ids || ids.includes(id)) && r.durum === 'onaylandi').slice(0, 300);
      for (const [id, r] of liste) { sonuc.push(await tekGonder(id, r)); await new Promise(z => setTimeout(z, 250)); }
    } finally { mesgul = false; }
    const n = sonuc.filter(x => x.ok).length;
    serverAudit('Bakım hatırlatmaları gönderildi', n + ' gönderildi, ' + (sonuc.length - n) + ' atlandı' + (kim ? '' : ' (otomatik)'), kim ? kim.uid : 'sunucu', kim ? kim.email : '');
    return { gonderilen: n, atlanan: sonuc.filter(x => !x.ok), toplam: sonuc.length };
  }

  if (KL) KL.kaydet('bakim', () => A().acik && A().otoGonder);
  const zaman = setInterval(async () => {
    try { if (!A().acik) return; tara(null); if (A().otoGonder && bizde()) { const r = await gonder(null, null); if (r.toplam) log('Otomatik bakım hatırlatması: ' + r.gonderilen + '/' + r.toplam); } }
    catch (e) { log('Bakım hatırlatma: ' + String(e.message || e).slice(0, 200)); }
  }, 60 * 60e3); if (zaman.unref) zaman.unref();

  X.hook(async (req, res, u, se) => {
    const p = u.pathname, M = req.method, x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null;
    if (!x || !x.active) return send(res, 401, { error: 'Oturum gerekli' });
    if (!x.isAdmin) return send(res, 403, { error: 'Hatırlatma kuyruğu yalnızca sahip ve yöneticidedir' });
    if (p === '/api/bakim/durum' && M === 'GET') return send(res, 200, { ...kanal(), kilit: KL ? KL.durum('bakim') : null, bizde: bizde(), otoGonder: A().otoGonder, acik: A().acik });
    if (p === '/api/bakim/tara' && M === 'POST') { const r = tara({ uid: se.uid, email: se.email }); return send(res, 200, r.kilit ? r : { ...r, uyari: 'Hatırlatmalar başka sunucuda çalışıyor; tarama orada yapılır.' }); }
    if (p === '/api/bakim/gonder' && M === 'POST') {
      const b = await body(req, 65536), ids = Array.isArray(b.ids) ? b.ids.map(String).slice(0, 300) : null;
      const k = kanal(); if (!k.wa && !k.sms) return send(res, 501, { error: 'WhatsApp ya da Netgsm bağlı değil. Mesajları tek tek elle gönderebilirsiniz.', yedek: 'elle' });
      try { return send(res, 200, await gonder(ids, { uid: se.uid, email: se.email })); } catch (e) { return send(res, e.kod || 409, { error: String(e.message || e) }); }
    }
    return send(res, 404, { error: 'Bulunamadı' });
  });
  return { tara, gonder };
};
