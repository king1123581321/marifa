'use strict';
// Rol matrisi: owner/admin/staff (personel)/tailor (terzi)/ekran (müşteri ekranı). Kurallar: server/kurallar.js
const test = require('node:test'), assert = require('node:assert/strict');
const DOCS = new Map(), AUTH = { users: {} };
const K = require('../../server/kurallar.js')({ DOCS, AUTH: () => AUTH });
const kul = { own: 'owner', adm: 'admin', per: 'staff', ter: 'tailor', ekr: 'ekran', yok: 'none' };
for (const [u, role] of Object.entries(kul)) DOCS.set('users/' + u, { d: { role, br: 'MERKEZ' }, v: 1 });
DOCS.set('users/mfa', { d: { role: 'admin', mfa: true }, v: 1 });
const se = (uid, second = false) => ({ uid, second, key: 'k' + uid });
const get = p => (DOCS.get(p) || {}).d;
const oku = (u, p, d = {}) => K.canRead(se(u), p, d);
const yaz = (u, p, once, sonra, t = 1) => K.canWrite(se(u), p, once, sonra, get, q => q === p ? sonra : get(q), t);

test('maliyet/kâr koleksiyonları (ADMIN_C) personele kapalı', () => {
  for (const c of K.ADMIN_C) {
    assert.equal(oku('per', c + '/x'), false, 'personel ' + c + ' okuyamamalı');
    assert.equal(oku('ter', c + '/x'), false); assert.equal(oku('ekr', c + '/x'), false);
    assert.equal(oku('adm', c + '/x'), true); assert.equal(oku('own', c + '/x'), true);
    assert.equal(yaz('per', c + '/x', null, { a: 1 }), false, 'personel ' + c + ' yazamamalı');
  }
});
test('personel ürün açar/günceller ama satış fiyatını (priceK) değiştiremez, silemez', () => {
  const p = { name: 'Havlu', priceK: 64900 };
  assert.equal(yaz('per', 'products/p1', null, p), true);
  assert.equal(yaz('per', 'products/p1', p, { ...p, name: 'Havlu 4lü' }), true);
  assert.equal(yaz('per', 'products/p1', p, { ...p, priceK: 59900 }), false);
  assert.equal(yaz('per', 'products/p1', p, null), false);
  assert.equal(yaz('adm', 'products/p1', p, { ...p, priceK: 59900 }), true);
});
test('terzi: müşteri, sipariş, ürün, kasa okuyamaz; iş emrinde yalnızca aşama alanları', () => {
  for (const c of ['customers', 'orders', 'products', 'cash', 'costs', 'online', 'basvuru', 'settings']) assert.equal(oku('ter', c + '/x', { br: 'MERKEZ' }), false, 'terzi ' + c);
  assert.equal(oku('ter', 'wjobs/w1'), true);
  const w = { stage: 'olcu', st: 'acik', items: [{ n: 'Perde' }] };
  assert.equal(yaz('ter', 'wjobs/w1', w, { ...w, stage: 'kesildi', st: 'acik', tby: 'ter' }), true);
  assert.equal(yaz('ter', 'wjobs/w1', w, { ...w, stage: 'teslim' }), false, 'terzi yalnızca kesildi/dikildi');
  assert.equal(yaz('ter', 'wjobs/w1', w, { ...w, stage: 'dikildi', items: [] }), false, 'terzi başka alan değiştiremez');
});
test('BİLİNEN DURUM: terzi tüm iş emirlerini okuyabilir (birden çok terzide kişiye özel filtre yok)', () => {
  assert.equal(oku('ter', 'wjobs/baska-terzinin-isi', { tailor: 'baska' }), true);
});
test('müşteri ekranı: yalnızca ekran, ayar, kampanya, medya, fotoğraf', () => {
  for (const c of ['display', 'settings', 'camps', 'media', 'photos']) assert.equal(oku('ekr', c + '/x'), true, c);
  for (const c of ['products', 'customers', 'orders', 'costs', 'cash', 'online', 'audit']) assert.equal(oku('ekr', c + '/x', { br: 'MERKEZ' }), false, c);
});
test('online siparişlere yalnızca sunucu yazar (istemci rolü fark etmez)', () => {
  for (const u of Object.keys(kul)) assert.equal(yaz(u, 'online/web-1', null, { durum: 'yeni' }), false, u);
  assert.equal(oku('per', 'online/web-1'), true); assert.equal(oku('ter', 'online/web-1'), false);
});
test('denetim kaydı: yalnızca yönetici okur, kişi kendi adına ve aynı istek zamanıyla yazar', () => {
  assert.equal(oku('per', 'audit/a'), false); assert.equal(oku('adm', 'audit/a'), true);
  assert.equal(yaz('per', 'audit/a', null, { uid: 'per', ts: 5 }, 5), true);
  assert.equal(yaz('per', 'audit/a', null, { uid: 'adm', ts: 5 }, 5), false);
  assert.equal(yaz('adm', 'audit/a', { uid: 'adm', ts: 5 }, { uid: 'adm', ts: 5, x: 1 }, 5), false, 'denetim kaydı değiştirilemez');
});
test('kasa: personel yalnızca kendi şubesi', () => {
  assert.equal(oku('per', 'cash/c', { br: 'MERKEZ' }), true); assert.equal(oku('per', 'cash/c', { br: 'SUBE2' }), false);
  assert.equal(yaz('per', 'cash/c', null, { br: 'SUBE2', amt: 100 }), false);
});
test('rol yükseltme yok: personel kendi rolünü değiştiremez, kimse sahip yapılamaz', () => {
  assert.equal(yaz('per', 'users/per', { role: 'staff' }, { role: 'admin' }), false);
  assert.equal(yaz('adm', 'users/per', { role: 'staff' }, { role: 'owner' }), false);
  assert.equal(yaz('adm', 'users/per', { role: 'staff' }, { role: 'admin' }), true);
});
test('2FA açık hesap ikinci adım olmadan yetkisiz sayılır', () => {
  assert.equal(K.canRead(se('mfa', false), 'costs/x', {}), false);
  assert.equal(K.canRead(se('mfa', true), 'costs/x', {}), true);
});
test('girişsiz ve rolsüz kullanıcı hiçbir şey okuyamaz (herkese açık katalog hariç)', () => {
  for (const c of ['products', 'customers', 'orders', 'settings', 'costs']) { assert.equal(K.canRead(null, c + '/x', { br: 'MERKEZ' }), false, c); assert.equal(oku('yok', c + '/x', { br: 'MERKEZ' }), false, c); }
  assert.equal(K.canRead(null, 'pub/x', {}), true);
});
test('toptan: firma/alış/cari hareket ADMIN_C içinde; toptan sipariş personel okur, terzi ve ekran okuyamaz', () => {
  for (const c of ['pur_invoices', 'cari_hareket']) assert.ok(K.ADMIN_C.includes(c), c + ' ADMIN_C içinde olmalı');
  assert.equal(oku('per', 'firms/f'), true); assert.equal(oku('ter', 'firms/f'), false); assert.equal(yaz('per', 'firms/f', null, { name: 'x' }), false); assert.equal(yaz('adm', 'firms/f', null, { name: 'x' }), true);
  assert.equal(oku('per', 'wh_orders/w'), true); assert.equal(oku('ter', 'wh_orders/w'), false); assert.equal(oku('ekr', 'wh_orders/w'), false);
});

test('paket şablonları (bundles): personel okur, terzi ve ekran okumaz; yalnızca yönetici yazar; kuruş/cm tam sayı ve maliyet alanı yok', () => {
  const b = { ad: 'Çeyiz', kategori: 'ceyiz', hedefButceK: 5000000, indirim: { tip: 'yuzde', deger: 1000 }, kalemler: [{ pid: 'p1', qty: 2, u: 'a', zorunlu: true }, { pid: 'p2', qty: 350, u: 'm' }], aktif: true };
  assert.equal(oku('per', 'bundles/b'), true); assert.equal(oku('ter', 'bundles/b'), false); assert.equal(oku('ekr', 'bundles/b'), false);
  assert.equal(yaz('per', 'bundles/b', null, b), false); assert.equal(yaz('adm', 'bundles/b', null, b), true);
  assert.equal(yaz('adm', 'bundles/b', null, { ...b, kalemler: [{ pid: 'p2', qty: 3.5, u: 'm' }] }), false, 'ondalık metre');
  assert.equal(yaz('adm', 'bundles/b', null, { ...b, hedefButceK: 10.5 }), false, 'ondalık kuruş');
  assert.equal(yaz('adm', 'bundles/b', null, { ...b, indirim: { tip: 'yuzde', deger: 9000 } }), false, '%50 üstü');
  assert.equal(yaz('adm', 'bundles/b', null, { ...b, kalemler: [{ pid: 'p1', qty: 1, u: 'a', costK: 100 }] }), false, 'maliyet alanı');
  assert.equal(yaz('adm', 'bundles/b', b, null), true);
});

test('bakım hatırlatma kuyruğu (care_reminders) yalnızca sahip/yönetici; personel, terzi ve ekran okuyamaz/yazamaz', () => {
  assert.ok(K.ADMIN_C.includes('care_reminders'));
  const r = { cid: 'c1', tur: 'bakim', durum: 'bekliyor', planlanan: '2026-12-23', metin: 'Merhaba' };
  for (const u of ['per', 'ter', 'ekr']) { assert.equal(oku(u, 'care_reminders/b_o1'), false, u); assert.equal(yaz(u, 'care_reminders/b_o1', null, r), false, u); }
  assert.equal(oku('adm', 'care_reminders/b_o1'), true); assert.equal(yaz('adm', 'care_reminders/b_o1', r, { ...r, durum: 'onaylandi' }), true);
});

test('online mağaza: siteye çıkarma yalnızca sahip/yönetici; ai_ornekler ve piyasa yalnızca yönetici', () => {
  const p = { name: 'Havlu', priceK: 10000, web: false, webBilgi: { durum: 'taslak', baslik: 'Havlu' } };
  assert.equal(yaz('per', 'products/p9', null, p), true, 'personel taslakla ürün açar');
  assert.equal(yaz('per', 'products/p9', null, { ...p, web: true }), false); assert.equal(yaz('per', 'products/p9', null, { ...p, webPriceK: 9000 }), false);
  assert.equal(yaz('per', 'products/p9', p, { ...p, webBilgi: { durum: 'onay', baslik: 'Yeni' } }), true, 'personel taslağı düzenler / onaya yollar');
  assert.equal(yaz('per', 'products/p9', p, { ...p, web: true }), false); assert.equal(yaz('per', 'products/p9', p, { ...p, webBilgi: { durum: 'yayinda' } }), false);
  assert.equal(yaz('per', 'products/p9', p, { ...p, webPriceK: 8000 }), false); assert.equal(yaz('adm', 'products/p9', p, { ...p, web: true, webBilgi: { durum: 'yayinda' } }), true);
  const y = { ...p, web: true, webBilgi: { durum: 'yayinda' } }; assert.equal(yaz('per', 'products/p9', y, { ...y, web: false }), false, 'personel yayından da kaldıramaz');
  for (const c of ['ai_ornekler', 'piyasa']) { assert.ok(K.ADMIN_C.includes(c)); for (const u of ['per', 'ter', 'ekr']) { assert.equal(oku(u, c + '/x'), false, u); assert.equal(yaz(u, c + '/x', null, { medyanK: 1, onerilenK: 1 }), false, u); } assert.equal(oku('adm', c + '/x'), true); }
});

test('maliyet yalnızca sahip/yönetici: personel, terzi ve müşteri ekranı maliyet içeren hiçbir kaydı okuyamaz/yazamaz', () => {
  for (const c of ['costs', 'invoices', 'pur_invoices', 'pricelog', 'piyasa', 'acc', 'recipes', 'expenses', 'payables', 'cari_hareket', 'smap']) {
    for (const u of ['per', 'ter', 'ekr']) { assert.equal(oku(u, c + '/x', { br: 'MERKEZ' }), false, u + ' okur: ' + c); assert.equal(yaz(u, c + '/x', null, { costK: 1 }), false, u + ' yazar: ' + c); }
    assert.equal(oku('adm', c + '/x', { br: 'MERKEZ' }), true, 'yönetici okur: ' + c);
  }
});

test('galeri (fotoğraf stüdyosu): yalnızca sunucu okur/yazar, hiçbir istemciye eşitlenmez', () => {
  for (const u of ['own', 'adm', 'per', 'ter', 'ekr']) {
    assert.equal(oku(u, 'galeri/p1', { ana: 'x' }), false, u + ' galeri okumamalı');
    assert.equal(yaz(u, 'galeri/p1', null, { ana: 'x' }), false, u + ' galeri yazmamalı');
  }
});
