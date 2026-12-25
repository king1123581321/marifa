'use strict';
// Paket sihirbazı çekirdeği (kaynak/moduller/paket.js): doğrulama, stok/tercih seçimi, bütçe, indirim, kuruş/cm, maliyet sızmaz
const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../../kaynak/moduller/paket.js');
const U = {
  n1: { name: 'Ranforce nevresim çift kişilik', priceK: 120000 }, n2: { name: 'Pamuk saten nevresim çift kişilik', priceK: 250000 }, n3: { name: 'Nevresim tek kişilik', priceK: 80000 },
  h1: { name: 'Havlu seti', priceK: 60000 }, h2: { name: 'Bambu havlu seti', priceK: 90000 },
  t1: { name: 'Tül perdelik', priceK: 30000 }, b1: { name: 'Battaniye', priceK: 150000, costK: 90000 }
};
const ST = { n1: 5, n2: 0, n3: 2, h1: 10, h2: 3, t1: 1000, b1: 1 };
const B = { ad: 'Çeyiz temel', kategori: 'ceyiz', hedefButceK: 0, indirim: { tip: 'yuzde', deger: 1000 }, aktif: true,
  kalemler: [{ pid: 'n1', qty: 2, u: 'a', zorunlu: true, alternatifler: ['n2', 'n3'] }, { pid: 'h1', qty: 1, u: 'a', zorunlu: true, alternatifler: ['h2'] },
    { pid: 't1', qty: 350, u: 'm', zorunlu: false }, { pid: 'b1', qty: 1, u: 'a', zorunlu: false }] };

test('şablon doğrulama: kuruş/cm tam sayı, kategori, indirim sınırı', () => {
  assert.deepEqual(P.dogrula(B), []);
  assert.ok(P.dogrula({ ...B, kalemler: [{ pid: 't1', qty: 3.5, u: 'm' }] }).some(h => /tam sayı/.test(h)), 'ondalık metre reddedilir');
  assert.ok(P.dogrula({ ...B, hedefButceK: 100.5 }).length);
  assert.ok(P.dogrula({ ...B, kategori: 'x' }).length);
  assert.ok(P.dogrula({ ...B, indirim: { tip: 'yuzde', deger: 6000 } }).length, '%50 üstü indirim reddedilir');
  assert.ok(P.dogrula({ ...B, kalemler: [] }).length);
});

test('metre kalemi cm ile tutara çevrilir (350 cm × 300,00 TL = 1.050,00 TL)', () => {
  assert.equal(P.tutar(30000, 350, 'm'), 105000); assert.equal(P.tutar(120000, 2, 'a'), 240000);
});

test('dengeli öneri: stokta olan ilk ürün; tam paket indirimi; maliyet alanı sonuçta yok', () => {
  const o = P.oner(B, U, ST, {});
  assert.deepEqual(o.satirlar.map(s => s.secilen.pid), ['n1', 'h1', 't1', 'b1']);
  assert.equal(o.araK, 240000 + 60000 + 105000 + 150000); assert.equal(o.indirimK, Math.floor(o.araK / 10)); assert.equal(o.toplamK, o.araK - o.indirimK);
  assert.ok(Number.isInteger(o.toplamK) && Number.isInteger(o.indirimK));
  assert.ok(!JSON.stringify(o).includes('costK'), 'maliyet sızmamalı');
});

test('stokta olmayan alternatif seçilmez; premium/ekonomik tercih ve profil anahtarı', () => {
  assert.equal(P.oner(B, U, ST, { tercih: 'premium' }).satirlar[0].secilen.pid, 'n1', 'n2 stokta yok');
  assert.equal(P.oner(B, U, { ...ST, n2: 4 }, { tercih: 'premium' }).satirlar[0].secilen.pid, 'n2');
  assert.equal(P.oner(B, U, ST, { tercih: 'ekonomik' }).satirlar[0].secilen.pid, 'n3');
  assert.equal(P.oner(B, U, ST, { tercih: 'ekonomik', anahtar: 'çift kişilik' }).satirlar[0].secilen.pid, 'n1', 'profil anahtarı ucuz ama uymayanı eler');
});

test('bütçe: önce ucuz alternatife iner, sonra isteğe bağlı kalemleri çıkarır; zorunlular kalır', () => {
  const o = P.oner(B, U, ST, { butceK: 400000 });
  assert.ok(o.toplamK <= 400000, o.toplamK);
  assert.ok(o.satirlar.filter(s => s.zorunlu).every(s => s.dahil));
  assert.ok(o.uyari.some(u => /çıkarıldı/.test(u)));
  const z = P.oner(B, U, ST, { butceK: 1000 });
  assert.ok(z.uyari.some(u => /Zorunlu kalemler bütçeyi aşıyor/.test(u)));
});

test('zorunlu kalem çıkarılırsa paket indirimi düşer; değiştir ve aktarım', () => {
  let o = P.oner(B, U, ST, {}); o = P.degistir(B, o, 0, null, false);
  assert.equal(o.tam, false); assert.equal(o.indirimK, 0);
  o = P.degistir(B, o, 0, 'n3'); assert.equal(o.tam, true); assert.equal(o.satirlar[0].secilen.pid, 'n3');
  const a = P.aktarim(o); assert.deepEqual(a[2], { pid: 't1', qty: 350, u: 'm', priceK: 30000, tutarK: 105000, stokVar: true });
  assert.ok(a.every(l => !('costK' in l)));
});

test('stok bilinmeyen (sınırsız/hizmet) ürün stokta sayılır; silinmiş ürün atlanır', () => {
  const o = P.oner({ ...B, kalemler: [{ pid: 'x', qty: 1, u: 'a', alternatifler: ['h1'] }] }, U, {}, {});
  assert.equal(o.satirlar[0].secilen.pid, 'h1'); assert.equal(o.satirlar[0].secilen.stokVar, true);
});

test('sepete aktarım indirimi yalnızca stokta olan kalemlere; zorunlu kalem stokta yoksa indirim yok', () => {
  const o = P.oner(B, U, { ...ST, b1: 0 }, {});
  assert.equal(P.sepetIndirimK(B, o), Math.floor((240000 + 60000 + 105000) / 10));
  const z = P.oner(B, U, { ...ST, h1: 0, h2: 0 }, {});
  assert.equal(P.sepetIndirimK(B, z), 0);
});
