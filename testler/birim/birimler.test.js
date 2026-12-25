'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('./_yukle.js').lib();

test('parseTL: Türkçe tutarı kuruşa çevirir (tam sayı)', () => {
  const ornek = { '1.250,50': 125050, '1250,5': 125050, '1250.50': 125050, '1.250': 125000, '12': 1200, '0,01': 1, '₺ 99,90': 9990, '': 0, '1.234.567,89': 123456789 };
  for (const [g, b] of Object.entries(ornek)) assert.equal(L.parseTL(g), b, g);
  assert.ok(Number.isNaN(L.parseTL('abc')));
  for (const g of ['0,1', '0,2', '19,99', '1,005']) assert.ok(Number.isInteger(L.parseTL(g)), g);
});
test('TL biçimi: kuruştan Türkçe yazım', () => {
  assert.equal(L.TL(125050).replace(/\s/g, ' '), '1.250,50 ₺');
  assert.equal(L.TL(0).replace(/\s/g, ' '), '0,00 ₺');
  assert.equal(L.TL(undefined).replace(/\s/g, ' '), '0,00 ₺');
});
test('roundEnd ve suggestPrice tam sayı kuruş döndürür', () => {
  for (const k of [1, 999, 12345, 89999, 100000]) for (const r of ['90', '99', '00', '5']) {
    const v = L.roundEnd(k, r); assert.ok(Number.isInteger(v) && v >= k, k + '/' + r + '→' + v);
  }
  const s = L.suggestPrice(45000, 40, '90'); assert.ok(Number.isInteger(s) && s >= 75000, String(s));
  assert.equal(L.suggestPrice(45000, 100, '90'), 0);
});
test('EAN-13 kontrol hanesi ve doğrulama', () => {
  assert.equal(L.eanCheck('869123456789'), 0);
  assert.equal(L.eanCheck('590123412345'), 7);
  assert.ok(L.eanOk('8691234567890')); assert.ok(!L.eanOk('8691234567891')); assert.ok(!L.eanOk('869123'));
});
test('metre ürünlerde miktar santimetre: parseQ ve fq', () => {
  assert.equal(L.parseQ('2,5', 'm'), 250); assert.equal(L.parseQ('3', 'm'), 300); assert.equal(L.parseQ('4', 'a'), 4);
  assert.ok(Number.isInteger(L.parseQ('1,333', 'm')));
  assert.match(L.fq(250, 'm'), /2,5/);
});
test('amt: birim fiyat × miktar (metre cm ile) kuruş', () => {
  assert.equal(L.amt(10000, 3, 'a'), 30000);
  assert.equal(L.amt(10000, 250, 'm'), 25000);
  assert.ok(Number.isInteger(L.amt(3333, 333, 'm')));
});
test('IBAN doğrulama', () => {
  assert.ok(L.ibanOk('TR330006100519786457841326')); assert.ok(!L.ibanOk('TR330006100519786457841327'));
});
