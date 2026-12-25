'use strict';
/* ================= Bakım / beden geçişi / mevsimsel yenileme hatırlatmaları — saf çekirdek (sunucu + arayüz) =================
   care_reminders/{id}: {cid, tur:'bakim'|'beden'|'mevsim', oid?, pids, planlanan:'YYYY-MM-DD', durum:'bekliyor'|'onaylandi'|'gonderildi'|'iptal', metin, pazarlama, at, kaynak}
   KVKK: bakım (hizmet bilgisi) için kvkk.wa; beden geçişi ve mevsimsel yenileme pazarlamadır → kvkk.wa VE kvkk.mkt. Kişisel verisi silinen (anon) müşteriye asla.
   Telefon numarası belgeye yazılmaz; gönderimde müşteri kartından okunur. Metin tek satırdır (WhatsApp şablon parametresi satır sonu kabul etmez; " · " ile birleşir).
   Testler: testler/birim/bakim.test.js */
(function (kok) {
  const VARSAYILAN = {
    acik: true, otoGonder: false, waSablon: 'marifa_bakim_hatirlatma',
    bakim: { acik: true, gun: 3, kat: 'nevresim|havlu|perde|pike|yorgan|battaniye|carsaf|tul|kadife|ortu|bornoz' },
    beden: { acik: true, min: 90, max: 120, kat: 'bebe|bebek|zibin|tulum|body' },
    mevsim: { acik: false, tarihler: ['03-15', '09-15'], pencere: 14, gecmisGun: 730, kat: 'nevresim|perde|tul|yorgan|battaniye|pike' },
    metin: {
      bakim: 'Merhaba {ad}, {magaza} mağazasından aldığınız {urun} için kısa bir bakım hatırlatması: ilk yıkamayı ters çevirip 30°C’de yapın, ağartıcı kullanmayın. Sorunuz olursa bize yazabilirsiniz.',
      beden: 'Merhaba {ad}, {magaza} olarak bebeğinizin büyüdüğünü düşündük: {urun} alışverişinizin üzerinden 3 ay geçti. Bir üst beden ürünlerimiz mağazamızda sizi bekliyor.',
      mevsim: 'Merhaba {ad}, {magaza} mevsim yenileme zamanı: yeni sezon nevresim, perde ve battaniyelerimiz geldi. Uğramanızı bekleriz.'
    }
  };
  const TUR_AD = { bakim: 'Yıkama/bakım', beden: 'Beden geçişi', mevsim: 'Mevsimsel yenileme' };
  const norm = s => String(s || '').toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c])).replace(/\s+/g, ' ').trim();
  const gunEkle = (t, n) => { const d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const gunFark = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  function ayarBirlestir(a) {
    a = a || {}; const V = VARSAYILAN, o = { ...V, ...a };
    for (const k of ['bakim', 'beden', 'mevsim']) o[k] = { ...V[k], ...(a[k] || {}) };
    o.metin = { ...V.metin, ...(a.metin || {}) }; return o;
  }
  const rx = kat => { try { return new RegExp('(^|[^a-z])(' + norm(kat).split('|').map(x => x.trim()).filter(Boolean).map(x => x.replace(/[.*+?^${}()[\]\\]/g, '\\$&')).join('|') + ')'); } catch (e) { return /$^/; } };
  const eslesir = (p, r) => !!p && r.test(norm((p.cat || '') + ' ' + (p.name || '')));
  /** İzin denetimi: bakım = kvkk.wa; beden/mevsim (pazarlama) = kvkk.wa + kvkk.mkt */
  function izin(c, tur) {
    if (!c || c.anon || !String(c.phone || '').replace(/\D/g, '')) return { ok: false, neden: 'telefon yok' };
    if (!(c.kvkk && c.kvkk.wa)) return { ok: false, neden: 'WhatsApp/SMS bilgilendirme onayı yok' };
    if (tur !== 'bakim' && !c.kvkk.mkt) return { ok: false, neden: 'pazarlama (KVKK) onayı yok' };
    return { ok: true };
  }
  /** Tek satır mesaj (satır sonu yok; şablon parametresi kuralı) */
  function metin(tur, c, urunler, magaza, a) {
    const ad = String((c && c.name) || '').trim().split(/\s+/)[0] || 'değerli müşterimiz', u = (urunler || []).filter(Boolean);
    const urun = u.length ? u.slice(0, 3).join(', ') + (u.length > 3 ? ' ve diğer ürünler' : '') : 'ürünleriniz';
    return String(ayarBirlestir(a).metin[tur] || '').replace(/\{ad\}/g, ad).replace(/\{magaza\}/g, magaza || 'MARİFA').replace(/\{urun\}/g, urun)
      .replace(/[\r\n\t]+/g, ' · ').replace(/\s{2,}/g, ' ').trim().slice(0, 900);
  }
  /** Yeni kuyruk adayları (var olan kimlikler — hangi durumda olursa olsun — yeniden üretilmez). D: {orders, customers, products, care_reminders} nesne haritaları */
  function adaylar(D, bugun, a, magaza, simdi) {
    const A = ayarBirlestir(a), out = [], var_ = D.care_reminders || {}, ps = D.products || {}, cs = D.customers || {}, at = simdi || new Date().toISOString();
    if (!A.acik) return out;
    const ekle = (id, cid, tur, oid, pids, planlanan) => {
      if (var_[id] || out.some(x => x.id === id)) return; const c = cs[cid]; if (!izin(c, tur).ok) return;
      const adlar = pids.map(p => (ps[p] || {}).name).filter(Boolean);
      out.push({ id, d: { cid, tur, ...(oid ? { oid } : {}), pids, planlanan, durum: 'bekliyor', metin: metin(tur, c, adlar, magaza, A), pazarlama: tur !== 'bakim', at, kaynak: 'otomatik' } });
    };
    const rB = rx(A.bakim.kat), rZ = rx(A.beden.kat), rM = rx(A.mevsim.kat);
    for (const [oid, o] of Object.entries(D.orders || {})) {
      if (!o || !o.cid || o.status === 'cancel' || !o.date) continue; const yas = gunFark(o.date, bugun); if (yas < 0) continue;
      const net = (o.lines || []).filter(l => l.pid && (l.qty - (l.ret || 0)) > 0);
      if (A.bakim.acik) { const p = net.filter(l => eslesir(ps[l.pid], rB)).map(l => l.pid); if (p.length && yas <= A.bakim.gun + 14) ekle('b_' + oid, o.cid, 'bakim', oid, [...new Set(p)], gunEkle(o.date, A.bakim.gun)); }
      if (A.beden.acik) { const p = net.filter(l => eslesir(ps[l.pid], rZ)).map(l => l.pid); if (p.length && yas >= A.beden.min - 14 && yas <= A.beden.max) ekle('z_' + oid, o.cid, 'beden', oid, [...new Set(p)], gunEkle(o.date, A.beden.min)); }
    }
    if (A.mevsim.acik) {
      const yil = +bugun.slice(0, 4);
      for (const y of [yil - 1, yil, yil + 1]) for (const md of A.mevsim.tarihler || []) {
        const s = y + '-' + md; if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Math.abs(gunFark(s, bugun)) > A.mevsim.pencere) continue;
        const son = {}; // müşteri → sezondan önceki son uygun alışveriş
        for (const o of Object.values(D.orders || {})) {
          if (!o || !o.cid || o.status === 'cancel' || !o.date) continue; const f = gunFark(o.date, s); if (f < 0 || f > A.mevsim.gecmisGun) continue;
          const p = (o.lines || []).filter(l => l.pid && eslesir(ps[l.pid], rM)).map(l => l.pid); if (p.length) son[o.cid] = [...new Set([...(son[o.cid] || []), ...p])];
        }
        for (const [cid, p] of Object.entries(son)) ekle('m_' + cid + '_' + s.replace(/-/g, ''), cid, 'mevsim', '', p.slice(0, 5), s);
      }
    }
    return out;
  }
  /** Gönderim anında yeniden denetim: onaylı, zamanı gelmiş, izin hâlâ var */
  function gonderilebilir(r, c, bugun) {
    if (!r || r.durum !== 'onaylandi') return { ok: false, neden: 'onaylı değil' };
    if (r.planlanan > bugun) return { ok: false, neden: 'zamanı gelmedi (' + r.planlanan + ')' };
    return izin(c, r.tur);
  }
  const API = { VARSAYILAN, TUR_AD, ayarBirlestir, izin, metin, adaylar, gonderilebilir, gunEkle, gunFark, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else kok.BAKIM = API;
})(typeof window !== 'undefined' ? window : globalThis);
