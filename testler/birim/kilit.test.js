'use strict';
// İki sunucu (bulut + mağaza) aynı eşitlenmiş belgeyi paylaşır: entegrasyon yalnızca birinde çalışmalı
const test = require('node:test'), assert = require('node:assert/strict');
const DOCS = new Map(), yaz = (p, d) => { if (d === null) DOCS.delete(p); else DOCS.set(p, { d, v: 1 }); return { v: 1 }; };
const kur = mode => require('../../server/kilit.js')({ DOCS, CFG: { mode }, serverWrite: yaz, log: () => {} });
const bulut = kur('bulut'), magaza = kur('magaza');
test('ilk alan kilidi tutar, ikinci sunucu reddedilir', () => {
  bulut.al('trendyol');
  assert.equal(bulut.bizde('trendyol'), true); assert.equal(magaza.bizde('trendyol'), false);
  assert.throws(() => magaza.al('trendyol'), e => e.kilit && /Bulut sunucu/.test(e.message));
  assert.equal(magaza.durum('trendyol').bizde, false);
});
test('sahibin onayıyla (zorla) kilit devralınır; eski sahip artık çalışmaz', () => {
  magaza.al('trendyol', true);
  assert.equal(magaza.bizde('trendyol'), true); assert.equal(bulut.bizde('trendyol'), false);
});
test('bırakılan ya da 20 dakikadır sinyal vermeyen kilit boşta sayılır', () => {
  magaza.birak('trendyol'); assert.equal(bulut.bizde('trendyol'), true);
  bulut.al('online'); const d = DOCS.get('meta/entegrasyon').d; d.online.at = Date.now() - 21 * 60e3;
  assert.equal(magaza.bizde('online'), true); magaza.al('online'); assert.equal(bulut.bizde('online'), false);
});
test('entegrasyonlar birbirinden bağımsız', () => {
  bulut.al('trendyol'); assert.equal(bulut.bizde('trendyol'), true); assert.equal(magaza.bizde('online'), true); assert.equal(bulut.bizde('online'), false);
});
