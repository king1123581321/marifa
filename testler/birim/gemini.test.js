'use strict';
// Yapay zekâ sağlayıcısı seçimi ve Gemini yanıt ayrıştırma
const test = require('node:test'), assert = require('node:assert/strict');
const G = require('../../server/gemini.js');
test('sağlayıcı: seçili olanın anahtarı varsa o, yoksa anahtarı olan', () => {
  assert.equal(G.saglayici({ aiSaglayici: 'gemini', geminiKey: 'g', anthropicKey: 'a' }), 'gemini');
  assert.equal(G.saglayici({ aiSaglayici: 'gemini', anthropicKey: 'a' }), 'anthropic');
  assert.equal(G.saglayici({ aiSaglayici: 'anthropic', geminiKey: 'g' }), 'gemini');
  assert.equal(G.saglayici({ geminiKey: 'g', anthropicKey: 'a' }), 'anthropic');
  assert.equal(G.saglayici({}), '');
});
test('yanıt metni ve JSON', () => {
  const j = { candidates: [{ content: { parts: [{ text: 'düşünce', thought: true }, { text: 'Sonuç: {"a":1}' }] } }] };
  assert.equal(G.metin(j), 'Sonuç: {"a":1}'); assert.deepEqual(G.jsonAl(G.metin(j)), { a: 1 });
  assert.equal(G.metin({}), ''); assert.throws(() => G.jsonAl('yok'));
});
test('varsayılan model', () => { assert.equal(G.model({}), 'gemini-3.5-flash'); assert.equal(G.model({ geminiTextModel: 'gemini-3.8-flash' }), 'gemini-3.8-flash'); });
