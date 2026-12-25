'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { trGun, trDakika, tyNormal, tyYeniMi } = require('../../server/tarih.js');

test('Türkiye günü UTC+3 ile değişir', () => {
  assert.equal(trGun(Date.UTC(2026, 11, 24, 20, 59)), '2026-12-24'); // 23:59 TR
  assert.equal(trGun(Date.UTC(2026, 11, 24, 21, 0)), '2026-12-25');  // 00:00 TR
  assert.equal(trDakika(Date.UTC(2026, 11, 25, 6, 0)), 9 * 60);       // 09:00 TR
});
test('Trendyol tarihi: sayı, sayı metni, ISO metni ve boş değer', () => {
  const t = Date.UTC(2026, 11, 25, 9, 0);
  assert.equal(tyNormal(t), t); assert.equal(tyNormal(String(t)), t); assert.equal(tyNormal('2026-12-25T09:00:00Z'), t);
  assert.equal(tyNormal(null), null); assert.equal(tyNormal('çöp'), null); assert.equal(tyNormal(0), null);
  assert.equal(tyNormal(t, 180), t - 3 * 3600e3, '+3 saat kayık hesaplarda düzeltme');
});
test('ilk açılıştan önceki siparişler alınmaz, sonrakiler alınır, tarihsiz sipariş kaçırılmaz', () => {
  const ilk = Date.UTC(2026, 11, 25, 12, 0);
  assert.equal(tyYeniMi(ilk - 60e3, ilk), false);
  assert.equal(tyYeniMi(ilk, ilk), true);
  assert.equal(tyYeniMi(ilk + 60e3, ilk), true);
  assert.equal(tyYeniMi(undefined, ilk), true);
  assert.equal(tyYeniMi(ilk - 60e3, 0), true, 'ilk tarih yoksa hepsi yeni');
  // İstanbul saatiyle kayık gelen (+3 sa) eski sipariş, düzeltme açıkken eski sayılır
  assert.equal(tyYeniMi(ilk - 60e3 + 3 * 3600e3, ilk, 180), false);
  assert.equal(tyYeniMi(ilk - 60e3 + 3 * 3600e3, ilk, 0), true, 'düzeltme kapalıyken kayık değer yeni görünür (bilinen risk)');
});
