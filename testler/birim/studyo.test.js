'use strict';
// Fotoğraf stüdyosu: görüntü modeli yanıtının farklı biçimlerinden fotoğraf çıkarılır; yönerge ürünü değiştirmemeyi ister
const test = require('node:test'), assert = require('node:assert/strict');
const { gorselBul, yonerge } = require('../../server/studyo.js');
const B = 'A'.repeat(400);
test('Interactions output_image', () => assert.equal(gorselBul({ output_image: { data: B, mime_type: 'image/png' } }).data, B));
test('steps içindeki image bloğu', () => assert.equal(gorselBul({ steps: [{ type: 'model_output', content: [{ type: 'text', text: 'ok' }, { type: 'image', mime_type: 'image/jpeg', data: B }] }] }).mt, 'image/jpeg'));
test('generateContent inlineData', () => assert.equal(gorselBul({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: B } }] } }] }).data, B));
test('görsel yoksa null', () => assert.equal(gorselBul({ steps: [{ content: [{ type: 'text', text: 'yok' }] }] }), null));
test('yönerge: ürün değiştirilmez, açı metni', () => { assert.match(yonerge('iyilestir'), /ÜRÜNÜ DEĞİŞTİRME/); assert.match(yonerge('aci', 1), /sol önden 45/); assert.match(yonerge('aci', 4), /yakın çekim/); });
