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
test('yoğunlukta (503) yeniden dener, günlük kota dolunca açık Türkçe hata verir', async () => {
  const https = require('https'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gem-')), k = path.join(d, 'k.pem'), c = path.join(d, 'c.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '1', '-subj', '/CN=localhost'], { stdio: 'ignore' });
  let n = 0, mod = '503';
  const srv = https.createServer({ key: fs.readFileSync(k), cert: fs.readFileSync(c) }, (q, s) => { q.resume(); q.on('end', () => { n++;
    if (mod === '503' && n < 3) { s.writeHead(503); return s.end(JSON.stringify({ error: { message: 'high demand' } })); }
    if (mod === 'gun') { s.writeHead(429); return s.end(JSON.stringify({ error: { message: 'quota', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }, { retryDelay: '20s' }] } })); }
    s.writeHead(200); s.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"lines":[]}' }] } }] })); }); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const eski = { b: process.env.MARIFA_GEMINI_BASE, i: process.env.MARIFA_TEST_INSECURE };
  process.env.MARIFA_GEMINI_BASE = 'https://127.0.0.1:' + srv.address().port + '/v1beta'; process.env.MARIFA_TEST_INSECURE = '1';
  try {
    assert.deepEqual(await G.sor({ geminiKey: 'x' }, { prompt: 'p', json: true }), { lines: [] }); assert.equal(n, 3);
    mod = 'gun'; n = 0;
    await assert.rejects(G.sor({ geminiKey: 'x' }, { prompt: 'p', json: true }), /günlük ücretsiz kotası/); assert.equal(n, 1);
  } finally { srv.close(); process.env.MARIFA_GEMINI_BASE = eski.b || ''; if (!eski.b) delete process.env.MARIFA_GEMINI_BASE; if (eski.i === undefined) delete process.env.MARIFA_TEST_INSECURE; }
});
