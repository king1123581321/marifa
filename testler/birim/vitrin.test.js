'use strict';
// Online mağaza çekirdeği (server/vitrin-cekirdek.js): slug, site fiyatı, metre/cm miktarı, görünen stok, ayırtma rezervi, kapora, numara, yapay zekâ istemi (maliyet/müşteri sızmaz)
const test = require('node:test'), assert = require('node:assert/strict');
const V = require('../../server/vitrin-cekirdek.js');

test('Türkçe slug ve benzersizlik', () => {
  assert.equal(V.slugla('Ranforce Nevresim Takımı – Çift Kişilik'), 'ranforce-nevresim-takimi-cift-kisilik');
  assert.equal(V.slugla('İpek Şal Ğüö'), 'ipek-sal-guo');
  assert.equal(V.slugBenzersiz('Havlu', ['havlu', 'havlu-2']), 'havlu-3');
  assert.ok(V.slugla('a'.repeat(200)).length <= 70);
});

test('site fiyatı, satır tutarı (kuruş, metre cm) ve geçerli miktar', () => {
  assert.equal(V.siteFiyatK({ priceK: 89900 }), 89900); assert.equal(V.siteFiyatK({ priceK: 89900, webPriceK: 84900 }), 84900);
  assert.equal(V.satirTutarK(30000, 350, 'm'), 105000); assert.equal(V.satirTutarK(89900, 2, 'a'), 179800);
  assert.ok(V.miktarGecerli(150, 'm')); assert.ok(!V.miktarGecerli(75, 'm')); assert.ok(!V.miktarGecerli(120, 'm')); assert.ok(!V.miktarGecerli(1.5, 'a')); assert.ok(V.miktarGecerli(3, 'a'));
  assert.ok(V.satilir({ web: true, priceK: 100 })); assert.ok(!V.satilir({ web: true, priceK: 100, svc: true })); assert.ok(!V.satilir({ web: false, priceK: 100 })); assert.ok(V.satilir({ web: true, unit: 'metre', priceK: 30000 }));
});

test('görünen stok güvenlik payı (adet / metre)', () => {
  assert.equal(V.gorunenStok(10, { unit: 'adet' }, 2), 8); assert.equal(V.gorunenStok(1, { unit: 'adet' }, 2), 0);
  assert.equal(V.gorunenStok(1000, { unit: 'metre' }, 2), 800);
});

test('ayırtma rezervi, süre, kapora ve numara', () => {
  const r = V.ayirtRezerv([['a', { tip: 'ayirt', durum: 'yeni', satirlar: [{ pid: 'x', q: 2 }] }], ['b', { tip: 'ayirt', durum: 'teslim', satirlar: [{ pid: 'x', q: 9 }] }], ['c', { durum: 'yeni', satirlar: [{ pid: 'x', q: 9 }] }]]);
  assert.deepEqual(r, { x: 2 });
  assert.equal(V.sonTarih(Date.parse('2026-12-26T10:00:00Z'), 48), '2026-12-28T10:00:00.000Z');
  assert.equal(V.kaporaK(179900, 10), 17990); assert.equal(V.kaporaK(179900, 90), 89950); assert.equal(V.kaporaK(179900, 0), 0);
  assert.ok(Number.isInteger(V.kaporaK(99999, 33)));
  assert.equal(V.ayirtNo(['AY-2026-0007', 'AY-2025-0099'], 2026), 'AY-2026-0008');
});

test('yapay zekâ istemi yalnızca ürün bilgisi içerir; çıktı sınırlara oturur', () => {
  const p = { name: 'Bambu havlu', cat: 'Havlu', color: 'Krem', costK: 12345, supplier: 'Özdilek', priceK: 50000, cid: 'c1', phone: '05551112233' };
  const s = V.aiIstem(p, { ton: 'samimi', yasak: ['en ucuz'] }, [{ ad: 'Pike', sonra: { baslik: 'Pamuk pike' } }]);
  assert.ok(!/12345|Özdilek|05551112233|50000/.test(s), 'maliyet, tedarikçi, fiyat ve telefon isteme girmemeli');
  assert.match(s, /Bambu havlu/); assert.match(s, /en ucuz/); assert.match(s, /Pamuk pike/);
  const b = V.bilgiDuzelt({ baslik: 'x'.repeat(120), aciklama: '<b>Yumuşak</b>\n\n\n\nhavlu', ozellik: ['a', '', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'], etiket: 'Banyo, HAVLU' }, p);
  assert.equal(b.baslik.length, 70); assert.ok(!/[<>]/.test(b.aciklama)); assert.ok(!/\n{3}/.test(b.aciklama));
  assert.equal(b.ozellik.length, 8); assert.deepEqual(b.etiket, ['banyo', 'havlu']); assert.ok(b.slug.length > 0 && b.seo.t.length <= 60);
});

test('piyasa: fiyat okuma, aykırı değer, medyan ve ,90 önerisi; istemde maliyet yok', () => {
  assert.equal(V.fiyatKurus('1.249,90 TL'), 124990); assert.equal(V.fiyatKurus('₺899'), 89900); assert.equal(V.fiyatKurus('1249.9'), 124990); assert.equal(V.fiyatKurus(749.5), 74950); assert.equal(V.fiyatKurus('yok'), 0);
  const o = V.piyasaOzet([{ site: 'A', url: 'https://a.com/x', fiyat: '1.200,00' }, { site: 'B', url: 'https://b.com/x', fiyat: '1.300,00' }, { site: 'C', url: 'https://c.com/x', fiyat: '1.250,00' },
    { site: 'D', url: 'https://d.com/x', fiyat: '9.999,00' }, { site: 'E', url: 'http://e.com/x', fiyat: '1.100,00' }, { site: 'F', url: 'https://f.com/x', fiyat: '' }]);
  assert.equal(o.n, 3); assert.equal(o.atilan, 1); assert.equal(o.minK, 120000); assert.equal(o.maxK, 130000); assert.equal(o.medyanK, 125000); assert.equal(o.onerilenK, 125090);
  assert.equal(o.teklifler[0].site, 'A');
  assert.ok(!/4444|Tedarik/.test(V.piyasaIstem({ name: 'Havlu', costK: 4444, supplier: 'Tedarik AŞ', bc: '869' }))); assert.match(V.piyasaIstem({ name: 'Havlu', bc: '869' }), /869/);
  assert.deepEqual(V.piyasaOzet([]).n, 0);
});
