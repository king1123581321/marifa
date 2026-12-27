'use strict';
// MARİFA yetki kuralları: rol ve koleksiyon bazlı okuma/yazma denetimi.
// server.js'ten birebir taşındı (davranış aynı); birim testleri testler/birim/roller.test.js
// Roller: owner (sahip), admin (yönetici), staff (personel), tailor (terzi), ekran (müşteri ekranı)
module.exports = function (X) {
  const DOCS = X.DOCS, AUTH = X.AUTH; // AUTH: () => hesaplar nesnesi
  const ADMIN_C = ['costs', 'alerts', 'invoices', 'smap', 'payables', 'acc', 'recipes', 'expenses', 'pricelog', 'conflicts', 'pur_invoices', 'cari_hareket', 'care_reminders', 'ai_ornekler', 'piyasa'];
  // Toptan fiyat: kaynak/moduller/cari.js toptanFiyat() ile aynı kural (birim testi eşitliği denetler)
  const ISK_GRUP = { bayi: 1500, alt: 1000, ozel: 0, yok: 0 };
  const toptanFiyat = (p, f) => { const baz = (p && (p.whPriceK || p.priceK)) || 0, isk = f && f.iskBps != null && f.iskBps !== '' ? +f.iskBps : (ISK_GRUP[(f && f.grup) || 'yok'] || 0); return Math.round(baz * (10000 - Math.max(0, Math.min(9000, isk))) / 10000); };
  const SET_C = ['settings', 'presets', 'ltpl', 'printers', 'camps', 'media'];
  const DAILY_C = ['customers', 'orders', 'adj', 'dowry', 'rolls', 'parca', 'curtain', 'labelq', 'receipts', 'feedback', 'transfers', 'shifts', 'spares', 'supplies', 'quotes', 'preorders', 'parked'];
  const eq = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  const changedKeys = (a, b) => { const ks = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]); return [...ks].filter(k => !eq((a || {})[k], (b || {})[k])); };
  const onlyKeys = (a, b, allow) => changedKeys(a, b).every(k => allow.includes(k));

  function ctx(se, view) {
    // view(p): okunacak belge verisi (önce/sonra durumuna göre)
    const ud = () => se ? view('users/' + se.uid) : null;
    const mfaOk = () => { const u = ud(); return !u || !u.mfa || se.second; };
    const role = () => { if (!se) return 'none'; const u = ud(); return u && mfaOk() ? (u.role || 'none') : 'none'; };
    const r = role();
    return { toptanFiyat, se, r, isOwner: r === 'owner', isAdmin: r === 'owner' || r === 'admin', isStaff: ['owner', 'admin', 'staff'].includes(r), isTailor: r === 'tailor', isScreen: r === 'ekran', active: r !== 'none', myBr: () => (ud() || {}).br || 'MERKEZ', ud };
  }
  function canRead(se, p, d) {
    const [c, id] = p.split('/'); const x = ctx(se, q => (DOCS.get(q) || {}).d);
    if (c === 'pub') return true;
    if (c === 'meta') return !!se;
    if (c === 'users') return !!se && (se.uid === id || x.isAdmin);
    if (c === 'audit') return x.isAdmin;
    if (c === 'wjobs') return x.isStaff || x.isTailor;
    if (c === 'photos') return x.isStaff || x.isTailor || x.isScreen;
    if (c === 'galeri') return false; // yüksek çözünürlüklü ürün galerisi: yalnızca sunucu (studyo.js) okur/yazar, istemcilere eşitlenmez
    if (c === 'leases') return x.isStaff;
    if (c === 'basvuru') return x.isStaff;
    if (c === 'online') return x.isStaff; // yalnızca sunucu yazar (online.js)
    if (c === 'bundles') return x.isStaff; // paket şablonları (maliyet içermez): personel sihirbazda kullanır, yalnızca yönetici yazar
    if (c === 'wh_orders' || c === 'firms') return x.isStaff; // firma kartı ve toptan sipariş (maliyet ve bakiye içermez); yazma: firms yalnızca yönetici // toptan sipariş/irsaliye (maliyet içermez); bakiye ve ödemeler ADMIN_C'de
    if (ADMIN_C.includes(c)) return x.isAdmin;
    if (SET_C.includes(c)) return x.isStaff || (x.isScreen && ['settings', 'camps', 'media'].includes(c));
    if (DAILY_C.includes(c) || ['products', 'gifttix', 'credits', 'referrals', 'proofs', 'vouchers', 'coupons'].includes(c)) return x.isStaff;
    if (c === 'cash') return x.isAdmin || (x.isStaff && d && d.br === x.myBr());
    if (c === 'display') return x.isStaff || x.isScreen;
    return false;
  }
  // before: mevcut veri (yoksa null), after: yeni veri (silmede null), getB/getA: önce/sonra durumundan okuma
  function canWrite(se, p, before, after, getB, getA, reqTime) {
    const [c, id] = p.split('/'), op = after == null ? 'delete' : before == null ? 'create' : 'update';
    const x = ctx(se, getB), A = after || {}, B = before || {};
    if (!se) return false;
    switch (c) {
      case 'meta':
        if (id !== 'owner' || op !== 'create') return false;
        return !Object.values(AUTH().users).some(u => u.owner) && false; // sahip kurulumu sunucu tarafından yapılır (/api/setup)
      case 'users': {
        if (op === 'create') return se.uid === id && onlyKeys({}, A, ['role', 'email', 'name', 'at']) && A.role === 'none';
        if (op === 'update' && id === se.uid && onlyKeys(B, A, ['name', 'mfa', 'at']) && (A.mfa === true || !B.mfa || se.second)) return true;
        if (op === 'update') return x.isAdmin && id !== se.uid && A.role !== 'owner' && B.role !== 'owner' && (!!A.mfa === !!B.mfa || x.isOwner);
        return x.isAdmin && id !== se.uid && B.role !== 'owner';
      }
      case 'audit': return op === 'create' && x.active && A.uid === se.uid && A.ts === reqTime;
      case 'wjobs':
        if (op === 'update') return x.isStaff || (x.isTailor && onlyKeys(B, A, ['stage', 'st', 'tby']) && ['kesildi', 'dikildi'].includes(A.stage))
          || (x.isTailor && onlyKeys(B, A, ['tnot', 'tnotAt', 'tnotBy']) && A.tnotBy === se.uid && typeof A.tnot === 'string' && A.tnot.length <= 1000); // terzi notu (sesli dikte)
        return x.isStaff;
      case 'photos': return op === 'delete' ? x.isAdmin : x.isStaff;
      case 'galeri': return false; // yalnızca sunucu yazar (/api/studyo/galeri, yönetici)
      case 'leases': return x.isStaff;
      case 'basvuru': return x.isStaff && op !== 'create' && (op === 'delete' || onlyKeys(B, A, ['st', 'cid', 'form']));
      case 'pub': return x.isAdmin;
      case 'display': return x.isStaff || x.isScreen;
      case 'proofs': return op === 'create' && x.isStaff && A.uid === se.uid;
      case 'gifttix': return op === 'delete' ? x.isAdmin : op === 'update' ? x.isStaff && !('red' in B) : x.isStaff;
      case 'referrals': case 'vouchers': return op === 'create' ? x.isStaff : x.isAdmin;
      case 'firms': return x.isAdmin;
      case 'bundles': // Paket şablonu: yalnızca yönetici; tutar kuruş, metre kalem cm (tam sayı); maliyet alanı yazılamaz
        if (!x.isAdmin) return false; if (op === 'delete') return true;
        return ['ceyiz', 'bebek', 'oda', 'ozel'].includes(A.kategori) && typeof A.ad === 'string' && A.ad.trim().length > 0 && A.ad.length <= 80
          && Array.isArray(A.kalemler) && A.kalemler.length > 0 && A.kalemler.length <= 40
          && A.kalemler.every(k => k && typeof k.pid === 'string' && Number.isInteger(k.qty) && k.qty > 0 && ['a', 'm'].includes(k.u) && !('costK' in k) && (k.alternatifler == null || (Array.isArray(k.alternatifler) && k.alternatifler.length <= 8)))
          && (A.hedefButceK == null || (Number.isInteger(A.hedefButceK) && A.hedefButceK >= 0))
          && (!A.indirim || A.indirim.tip === 'yok' || (['yuzde', 'tutar'].includes(A.indirim.tip) && Number.isInteger(A.indirim.deger) && A.indirim.deger >= 0 && (A.indirim.tip !== 'yuzde' || A.indirim.deger <= 5000)));
      case 'wh_orders': {
        // Personel yalnızca taslak hazırlar: onay, sevk, fatura, iptal ve silme yönetimde. Fiyat, firma grubunun toptan fiyatının altına inemez; iskonto giremez.
        if (x.isAdmin) return true; if (!x.isStaff || op === 'delete') return false;
        if (A.durum !== 'taslak' || (op === 'update' && B.durum !== 'taslak')) return false;
        if ((A.genelIskK || 0) > 0 || A.tip === 'iade') return false;
        const firma = getB('firms/' + A.firmId) || {};
        return (A.lines || []).every(l => !(l.discK > 0) && Number.isInteger(l.unitK) && (!l.pid || l.unitK >= toptanFiyat(getB('products/' + l.pid), firma)));
      }
      case 'products':
        { // online mağaza: siteye çıkarmak (web, webPriceK, webBilgi.durum 'yayinda') yalnızca sahip/yönetici; personel taslak hazırlar
          const yay = o => !!o && (o.web === true || ((o.webBilgi || {}).durum === 'yayinda'));
          if (op === 'create') return x.isAdmin || (x.isStaff && !yay(A) && !A.webPriceK); if (op === 'delete') return x.isAdmin;
          return x.isAdmin || (x.isStaff && (A.priceK || 0) === (B.priceK || 0) && (A.whPriceK || 0) === (B.whPriceK || 0) && eq(A.tp, B.tp)
            && (A.web === true) === (B.web === true) && (A.webPriceK || 0) === (B.webPriceK || 0) && (((A.webBilgi || {}).durum === 'yayinda') === ((B.webBilgi || {}).durum === 'yayinda')));
        }
      case 'cash':
        if (op === 'delete') return x.isAdmin;
        return x.isAdmin || (x.isStaff && A.br === x.myBr() && (op === 'create' || B.br === x.myBr()));
      case 'coupons':
        if (op !== 'update') return x.isAdmin;
        return x.isAdmin || (x.isStaff && onlyKeys(B, A, ['used']) && Math.abs((A.used || 0) - (B.used || 0)) === 1 && (!B.max || (A.used || 0) <= B.max));
      case 'credits': {
        if (op !== 'create') return x.isAdmin; if (!x.isStaff || !Number.isInteger(A.amt)) return false;
        if (A.amt <= 0) return true; const k = id.split('_')[1] || '';
        if (/^vs_/.test(id)) return ((getA('vouchers/' + k) || {}).amtK) === A.amt;
        if (/^gx_/.test(id)) return ((getA('gifttix/' + k) || {}).val) === A.amt;
        if (/^rf_/.test(id)) return ((getA('referrals/' + k) || {}).rewardK) === A.amt;
        const o = getA('orders/' + k) || {};
        if (/^cx_/.test(id)) return o.status === 'cancel' && (o.gcK || 0) === A.amt;
        if (/^cr_/.test(id)) return o.status === 'cancel' && (o.rwK || 0) === A.amt;
        return false;
      }
    }
    if (ADMIN_C.includes(c)) return x.isAdmin;
    if (SET_C.includes(c)) return x.isAdmin;
    if (DAILY_C.includes(c)) return op === 'delete' ? x.isAdmin : x.isStaff;
    return false;
  }
  return { ADMIN_C, SET_C, DAILY_C, eq, changedKeys, onlyKeys, ctx, canRead, canWrite, toptanFiyat };
};
