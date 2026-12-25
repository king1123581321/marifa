'use strict';
// Çevrimdışı OCR ayrıştırıcısı (kaynak/moduller/ocr-ayris.js): Türkçe para → kuruş, metre/adet, barkod, toplamlar, tutarlılık ve güven
const test = require('node:test'), assert = require('node:assert/strict');
const O = require('../../kaynak/moduller/ocr-ayris.js');
const S = t => t.split('\n').map(x => ({ text: x, conf: 90 }));

test('Türkçe para biçimi kuruşa çevrilir (ondalık yok)', () => {
  assert.equal(O.kurus('1.250,50'), 125050); assert.equal(O.kurus('89,90'), 8990); assert.equal(O.kurus('12.345.678,00'), 1234567800);
});

test('fatura satırları, birim, barkod, belge bilgileri ve toplamlar', () => {
  const r = O.ayristir(S(`ÖZDİLEK DAMGACI TEKSTİL LTD. ŞTİ.
VKN: 6540012345
Fatura No: OZD2026000123
Tarih: 24.12.2026
1 8691234567890 Ranforce nevresim takımı 12 ADET 450,00 %10 5.400,00
2 KDF-280 Kadife perdelik bej 25,5 MT 185,00 4.717,50
3 Bambu havlu 50x90 6 AD 89,90 539,40
ARA TOPLAM 10.656,90
HESAPLANAN KDV %10 1.065,69
GENEL TOPLAM 11.722,59`));
  assert.equal(r.supplier.taxNo, '6540012345'); assert.equal(r.documentNo, 'OZD2026000123'); assert.equal(r.date, '2026-12-24');
  assert.match(r.supplier.name, /ÖZDİLEK DAMGACI/);
  assert.equal(r.lines.length, 3);
  const [a, m, h] = r.lines;
  assert.equal(a.barcode, '8691234567890'); assert.equal(a.qty, 12); assert.equal(a.unit, 'ADET'); assert.equal(a.unitPrice, 450); assert.equal(a.lineTotal, 5400); assert.equal(a.vatRate, 10); assert.equal(a.tutarli, true);
  assert.match(a.description, /Ranforce nevresim/);
  assert.equal(m.unit, 'METRE'); assert.equal(m.qty, 25.5); assert.equal(m.supplierCode, 'KDF-280'); assert.equal(m.tutarli, true);
  assert.equal(Math.round(m.qty * 100), 2550, 'metre → cm tam sayı');
  assert.equal(h.unit, 'ADET'); assert.equal(h.tutarli, true);
  assert.deepEqual(r.totals, { net: 1065690, vat: 106569, gross: 1172259 });
});

test('tutarsız satır işaretlenir; güven korunur; başlık satırları ürün sayılmaz', () => {
  const r = O.ayristir([{ text: 'Pike tek kişilik 3 ADET 199,90 999,00', conf: 54 }, { text: 'TESLİM ALAN İMZA', conf: 80 }, { text: 'Sayfa 1/1', conf: 90 }]);
  assert.equal(r.lines.length, 1); assert.equal(r.lines[0].tutarli, false); assert.equal(r.lines[0].guven, 54); assert.ok(r.lines[0].not);
});
