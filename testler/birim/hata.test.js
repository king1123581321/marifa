'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { hataTR } = require('../../server/hata.js');
test('ağ hataları Türkçeye çevrilir', () => {
  assert.match(hataTR(Object.assign(new Error('getaddrinfo ENOTFOUND api.x'), { code: 'ENOTFOUND' }), 'Trendyol'), /^Trendyol: Sunucu bulunamadı/);
  assert.match(hataTR(new Error('connect ECONNREFUSED 1.2.3.4:443')), /reddetti/);
  assert.match(hataTR(new Error('zaman aşımı')), /zaman aşımı/i);
  assert.match(hataTR({ name: 'TimeoutError', message: 'The operation was aborted due to timeout' }), /zaman aşımı/i);
});
test('HTTP durum kodları anlaşılır mesaja çevrilir', () => {
  assert.match(hataTR(new Error('Trendyol 401 {"error":"unauthorized"}'), 'Trendyol'), /API anahtarı hatalı/);
  assert.match(hataTR(new Error('Trendyol 429 too many')), /Çok fazla istek/);
  assert.match(hataTR(new Error('HTTP 503')), /yanıt vermiyor \(503\)/);
});
test('Türkçe mesaj korunur, yığın izi ve İngilizce teknik metin gösterilmez', () => {
  assert.equal(hataTR(new Error('Netgsm: kullanıcı/şifre ya da API izni hatalı')), 'Netgsm: kullanıcı/şifre ya da API izni hatalı');
  const e = new Error('Cannot read properties of undefined (reading x)'); assert.match(hataTR(e), /Beklenmeyen bir hata/);
  assert.doesNotMatch(hataTR(new Error('ğ hata\n    at foo (x.js:1:1)')), /at foo/);
  assert.match(hataTR(null), /Bilinmeyen/);
});
