'use strict';
// Toptan alış / toptan satış / çift yönlü cari çekirdeği (kaynak/moduller/cari.js) + stok rezervi + rol kuralları
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../../kaynak/moduller/cari.js');
const { stokHesapla } = require('../../server/stok.js');
const { istemciCalc } = require('./_yukle.js');
const ent = o => Object.entries(o);

test('satır ve fatura: kuruş/cm, iskonto, KDV hariç ve dahil', () => {
  // 2,40 m × 250,00 ₺/m = 600,00 ₺; %10 KDV hariç → 660,00
  const m = C.satir({ qty: 240, u: 'm', unitK: 25000, kdv: 10 }, false);
  assert.deepEqual([m.brutK, m.matrahK, m.kdvK, m.totalK], [60000, 60000, 6000, 66000]);
  // 12 adet × 45,90 ₺, satır iskontosu 10,80 ₺, %20 KDV hariç
  const a = C.satir({ qty: 12, u: 'a', unitK: 4590, discK: 1080, kdv: 20 }, false);
  assert.equal(a.brutK, 55080); assert.equal(a.matrahK, 54000); assert.equal(a.kdvK, 10800); assert.equal(a.totalK, 64800);
  // KDV dahil 120,00 ₺, %20 → matrah 100,00, KDV 20,00
  const d = C.satir({ qty: 1, u: 'a', unitK: 12000, kdv: 20 }, true);
  assert.deepEqual([d.matrahK, d.kdvK, d.totalK], [10000, 2000, 12000]);
  // Genel iskonto matraha orantılı dağıtılır; kuruş kaybı yok
  const f = C.fatura([{ qty: 1, u: 'a', unitK: 10000, kdv: 20 }, { qty: 1, u: 'a', unitK: 20000, kdv: 10 }], false, 1000);
  assert.equal(f.satirlar.reduce((s, r) => s + r.genelK, 0), 1000);
  assert.equal(f.discK, 1000);
  for (const v of [f.subK, f.discK, f.kdvK, f.totalK]) assert.ok(Number.isInteger(v));
  assert.equal(f.totalK, (10000 - 333) + Math.round((10000 - 333) * 0.2) + (20000 - 667) + Math.round((20000 - 667) * 0.1));
});

test('koli/asorti dönüşümü', () => {
  assert.equal(C.koliAdet(3, 12, 5), 41);
  assert.equal(C.koliAdet(0, 12, 7), 7);
  assert.equal(C.koliAdet(2, 0, 0), 2); // koli içi tanımsızsa 1 sayılır
});

test('mükerrer alış faturası: aynı firma + fatura no ya da aynı ETTN; iptal edilen sayılmaz', () => {
  const fs = [{ id: 'f1', firmId: 'oz', faturaNo: 'ABC2026000001', durum: 'onayli', ettn: '1111-AAAA' }, { id: 'f2', firmId: 'oz', faturaNo: 'X9', durum: 'iptal' }];
  assert.equal(C.mukerrer(fs, 'oz', 'abc2026000001', '').id, 'f1');
  assert.equal(C.mukerrer(fs, 'baska', 'ABC2026000001', ''), null);
  assert.equal(C.mukerrer(fs, 'baska', 'YENI', '1111-aaaa').id, 'f1');
  assert.equal(C.mukerrer(fs, 'oz', 'X9', ''), null);
  assert.equal(C.mukerrer(fs, 'oz', 'ABC2026000001', '', 'f1'), null, 'faturanın kendisi düzenlenirken engellenmez');
});

const D0 = () => ({
  pur_invoices: [{ id: 'p1', firmId: 'oz', tip: 'alis', durum: 'onayli', totalK: 10000000, tarih: '2026-12-01' }],
  wh_orders: [{ id: 'w1', firmId: 'oz', tip: 'satis', durum: 'faturalandi', totalK: 3500000, tarih: '2026-12-05', lines: [] }],
  cari_hareket: []
});

test('çift yönlü bakiye ve mahsuplaşma: 100.000 borç + 35.000 alacak → 35.000 mahsup → net 65.000 borç', () => {
  const D = D0();
  let b = C.bakiye('oz', D);
  assert.equal(b.alisBorcumuzK, 10000000); assert.equal(b.satisAlacagimizK, 3500000); assert.equal(b.netBakiyeK, -6500000); assert.equal(b.durum, 'borc');
  assert.equal(C.mahsupOneri(b), 3500000);
  D.cari_hareket.push({ firmId: 'oz', tur: 'mahsup', tutarK: 3500000, tarih: '2026-12-06' });
  b = C.bakiye('oz', D);
  assert.equal(b.alisBorcumuzK, 6500000); assert.equal(b.satisAlacagimizK, 0); assert.equal(b.netBakiyeK, -6500000);
  const e = C.ekstre('oz', D); assert.equal(e[e.length - 1].net, -6500000);
});

test('alış → borç; ödeme → borç düşer; iade → borç düşer; iptal → etkisiz', () => {
  const D = D0(); D.wh_orders = [];
  D.cari_hareket.push({ firmId: 'oz', tur: 'odeme', yontem: 'eft', tutarK: 4000000 });
  D.pur_invoices.push({ firmId: 'oz', tip: 'iade', durum: 'onayli', totalK: 500000 });
  D.pur_invoices.push({ firmId: 'oz', tip: 'alis', durum: 'iptal', totalK: 999999 });
  D.cari_hareket.push({ firmId: 'oz', tur: 'odeme', yontem: 'nakit', tutarK: 100000, durum: 'iptal' });
  assert.equal(C.bakiye('oz', D).alisBorcumuzK, 10000000 - 4000000 - 500000);
});

test('verilen çek: bekliyor (borç düşmez, ayrı izlenir) → ödendi (kesin) / karşılıksız (borç geri)', () => {
  const D = D0(); D.wh_orders = [];
  const h = { firmId: 'oz', tur: 'odeme', yontem: 'cek', tutarK: 2500000, cek: { no: '1', durum: 'bekliyor' } }; D.cari_hareket.push(h);
  let b = C.bakiye('oz', D); assert.equal(b.alisBorcumuzK, 10000000); assert.equal(b.verilenCekK, 2500000);
  h.cek.durum = 'odendi'; b = C.bakiye('oz', D); assert.equal(b.alisBorcumuzK, 7500000); assert.equal(b.verilenCekK, 0);
  h.cek.durum = 'karsiliksiz'; b = C.bakiye('oz', D); assert.equal(b.alisBorcumuzK, 10000000); assert.equal(b.verilenCekK, 0);
});

test('alınan çek portföyde → tedarikçiye ciro: müşteri alacağı ve tedarikçi borcu birlikte düşer', () => {
  const D = { pur_invoices: [{ firmId: 'tedarikci', tip: 'alis', durum: 'onayli', totalK: 5000000 }], wh_orders: [{ firmId: 'musteri', tip: 'satis', durum: 'faturalandi', totalK: 3000000 }], cari_hareket: [] };
  const t = { firmId: 'musteri', tur: 'tahsilat', yontem: 'cek', tutarK: 2000000, cek: { no: 'C1', durum: 'portfoy' } }; D.cari_hareket.push(t);
  let m = C.bakiye('musteri', D); assert.equal(m.satisAlacagimizK, 3000000); assert.equal(m.alinanCekK, 2000000);
  // Ciro: çek tedarikçiye verilir
  t.cek.durum = 'ciro_edildi'; t.cek.ciroFirmId = 'tedarikci';
  D.cari_hareket.push({ firmId: 'tedarikci', tur: 'odeme', yontem: 'ciro', tutarK: 2000000, cek: { no: 'C1', kaynak: 'musteri' } });
  m = C.bakiye('musteri', D); const s = C.bakiye('tedarikci', D);
  assert.equal(m.satisAlacagimizK, 1000000); assert.equal(m.alinanCekK, 0);
  assert.equal(s.alisBorcumuzK, 3000000);
});

test('satıştan iade alacağı düşürür; iptal edilen satış ve faturalanmamış sipariş alacak doğurmaz', () => {
  const D = { pur_invoices: [], cari_hareket: [], wh_orders: [
    { firmId: 'f', tip: 'satis', durum: 'faturalandi', totalK: 100000 }, { firmId: 'f', tip: 'iade', durum: 'onayli', totalK: 20000 },
    { firmId: 'f', tip: 'satis', durum: 'iptal', totalK: 777 }, { firmId: 'f', tip: 'satis', durum: 'sevk_edildi', totalK: 555 }] };
  assert.equal(C.bakiye('f', D).satisAlacagimizK, 80000);
});

test('kısmi sevk + ortak stok: rezerv istemci calc() ve sunucu stokHesapla() aynı', () => {
  const S = {
    products: { a: { name: 'Havlu', unit: 'adet', stock0: 100 }, m: { name: 'Kadife', unit: 'metre', stock0: 10000 } },
    adj: { s1: { pid: 'a', qty: -10, why: 'Toptan sevk TS-1' }, s2: { pid: 'm', qty: -1500, why: 'Toptan sevk TS-1' } },
    orders: {}, dowry: {},
    wh_orders: {
      w1: { tip: 'satis', durum: 'kismi_sevk', lines: [{ pid: 'a', qty: 24, sevk: 10 }, { pid: 'm', qty: 4000, sevk: 1500 }] },
      w2: { tip: 'satis', durum: 'taslak', lines: [{ pid: 'a', qty: 50 }] },
      w3: { tip: 'satis', durum: 'iptal', lines: [{ pid: 'a', qty: 50 }] },
      w4: { tip: 'satis', durum: 'onayli', lines: [{ pid: 'a', qty: 6 }] }
    }
  };
  const sun = stokHesapla({ products: ent(S.products), adj: ent(S.adj), orders: [], dowry: [], wh_orders: ent(S.wh_orders) });
  assert.equal(sun.st.a, 100 - 10 - 14 - 6); // sevk edilen 10 adj ile, kalan 14 + onaylı 6 rezerv
  assert.equal(sun.st.m, 10000 - 1500 - 2500);
  assert.equal(sun.res.a, 20); assert.equal(sun.res.m, 2500);
  assert.deepEqual(C.rezerv(Object.values(S.wh_orders)), sun.res);
  const ist = istemciCalc(JSON.parse(JSON.stringify(S)));
  assert.deepEqual(ist.st, sun.st); assert.deepEqual(ist.res, sun.res);
  assert.equal(C.sevkDurum(S.wh_orders.w1), 'kismi_sevk');
  assert.equal(C.sevkDurum({ durum: 'onayli', lines: [{ pid: 'a', qty: 2, sevk: 2 }] }), 'sevk_edildi');
});

test('firma eşleştirme: VKN birebir, ad Türkçe normalleştirilerek', () => {
  const fs = [{ id: 'oz', name: 'Özdilek Damgacı Tekstil San. ve Tic. Ltd. Şti.', vkn: '6540012345' }, { id: 'ak', name: 'Akın Perde' }];
  assert.equal(C.firmaBul(fs, 'Bambaşka', '654 001 2345').firma.id, 'oz');
  assert.equal(C.firmaBul(fs, 'OZDILEK DAMGACI', '').firma.id, 'oz');
  assert.equal(C.firmaBul(fs, 'Akin Perde Ltd', '').firma.id, 'ak');
  assert.equal(C.firmaBul(fs, 'Yıldız Züccaciye', ''), null);
});

test('toptan fiyat ve kredi riski; ağırlıklı ortalama maliyet', () => {
  const p = { priceK: 20000, whPriceK: 15000 };
  assert.equal(C.toptanFiyat(p, { grup: 'bayi' }), 12750);
  assert.equal(C.toptanFiyat(p, { grup: 'bayi', iskBps: 500 }), 14250, 'firmaya özel iskonto grubu ezer');
  assert.equal(C.toptanFiyat({ priceK: 20000 }, null), 20000, 'toptan fiyat yoksa perakende');
  const K = require('../../server/kurallar.js')({ DOCS: new Map(), AUTH: () => ({ users: {} }) });
  for (const f of [null, { grup: 'bayi' }, { grup: 'alt' }, { iskBps: 333 }]) assert.equal(K.toptanFiyat(p, f), C.toptanFiyat(p, f), 'sunucu kuralı ile istemci aynı fiyatı hesaplar');
  const r = C.risk({ satisAlacagimizK: 800000, alinanCekK: 150000 }, 1000000, 100000);
  assert.equal(r.asim, true); assert.equal(r.asimK, 50000);
  assert.equal(C.ortalamaMaliyet(10000, 100, 13000, 50), 11000);
  assert.equal(C.ortalamaMaliyet(null, 0, 13000, 50), 13000);
});

test('rol kuralları: personel maliyet/cari/mahsup göremez; taslak dışında toptan sipariş yazamaz; terzi erişemez', () => {
  const DOCS = new Map(), AUTH = { users: {} };
  for (const [u, role] of Object.entries({ own: 'owner', adm: 'admin', per: 'staff', ter: 'tailor' })) DOCS.set('users/' + u, { d: { role }, v: 1 });
  DOCS.set('products/p', { d: { name: 'Havlu', priceK: 20000, whPriceK: 15000 }, v: 1 });
  DOCS.set('firms/oz', { d: { name: 'Özdilek', grup: 'bayi' }, v: 1 });
  const K = require('../../server/kurallar.js')({ DOCS, AUTH: () => AUTH });
  const se = u => ({ uid: u, key: 'k' }), get = q => (DOCS.get(q) || {}).d;
  const oku = (u, p) => K.canRead(se(u), p, {}), yaz = (u, p, b, a) => K.canWrite(se(u), p, b, a, get, q => q === p ? a : get(q), 1);
  assert.equal(oku('per', 'firms/oz'), true, 'personel firma kartını okur (sipariş için)'); assert.equal(oku('ter', 'firms/oz'), false);
  assert.equal(yaz('per', 'firms/oz', get('firms/oz'), { ...get('firms/oz'), iskBps: 9000 }), false, 'personel firma iskontosunu değiştiremez');
  assert.equal(yaz('per', 'firms/yeni', null, { name: 'X' }), false);
  for (const c of ['pur_invoices', 'cari_hareket', 'costs']) {
    assert.equal(oku('per', c + '/x'), false, 'personel ' + c); assert.equal(oku('ter', c + '/x'), false, 'terzi ' + c);
    assert.equal(yaz('per', c + '/x', null, { tur: 'mahsup', tutarK: 1 }), false); assert.equal(oku('adm', c + '/x'), true);
  }
  assert.equal(oku('ter', 'wh_orders/w'), false); assert.equal(yaz('ter', 'wh_orders/w', null, { durum: 'taslak', lines: [] }), false);
  const tas = { firmId: 'oz', durum: 'taslak', lines: [{ pid: 'p', qty: 10, u: 'a', unitK: 12750 }] };
  assert.equal(yaz('per', 'wh_orders/w', null, tas), true, 'personel grup fiyatıyla taslak hazırlar');
  assert.equal(yaz('per', 'wh_orders/w', null, { ...tas, lines: [{ ...tas.lines[0], unitK: 12000 }] }), false, 'grup fiyatının altına inemez');
  assert.equal(yaz('per', 'wh_orders/w', null, { ...tas, lines: [{ ...tas.lines[0], discK: 100 }] }), false, 'iskonto giremez');
  assert.equal(yaz('per', 'wh_orders/w', tas, { ...tas, durum: 'onayli' }), false, 'onaylayamaz (stok rezervi yönetimde)');
  assert.equal(yaz('per', 'wh_orders/w', tas, null), false, 'silemez');
  assert.equal(yaz('adm', 'wh_orders/w', tas, { ...tas, durum: 'onayli' }), true);
  const p = get('products/p');
  assert.equal(yaz('per', 'products/p', p, { ...p, whPriceK: 10000 }), false, 'personel toptan fiyatı değiştiremez');
  assert.equal(yaz('adm', 'products/p', p, { ...p, whPriceK: 10000 }), true);
});

test('site/Trendyol stoğu (stokDepodan) toptan rezervi düşer', () => {
  const { stokDepodan } = require('../../server/stok.js'), D = new Map();
  D.set('products/a', { d: { stock0: 10 } }); D.set('wh_orders/w', { d: { tip: 'satis', durum: 'onayli', lines: [{ pid: 'a', qty: 4 }] } });
  assert.equal(stokDepodan(D).st.a, 6);
});
