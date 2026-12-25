'use strict';
// Sesli komut sunucusu (server/ai_satis.js): rol, boyut/süre/hız sınırı, whisper sunucusu ve ikilisi, geçici dosyanın silinmesi, kurulu değilse tarayıcı yedeği
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');

function eklenti(ayar) {
  const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ses-'));
  if (ayar) fs.writeFileSync(path.join(DATA, 'ai_satis.json'), JSON.stringify(ayar));
  const DOCS = new Map(Object.entries({ 'users/own': { role: 'owner' }, 'users/per': { role: 'staff' }, 'users/ter': { role: 'tailor' }, 'users/ekr': { role: 'ekran' } }).map(([p, d]) => [p, { d, v: 1 }]));
  let api = null; const send = (res, code, j) => { res.code = code; res.j = j; };
  const K = require('../../server/kurallar.js')({ DOCS, AUTH: () => ({ users: {} }) });
  require('../../server/ai_satis.js')({ DOCS, DATA, CFG: {}, send, body: async r => { if (r.buyuk) throw new Error('büyük'); return r.b || {}; }, ctx: K.ctx, serverAudit: () => {}, log: () => {}, dinle: () => {}, hook: h => { api = h; } });
  return async (uid, yol, b, M = 'POST', ek = {}) => { const res = {}; await api({ method: M, b, ...ek }, res, new URL('http://x' + yol), uid ? { uid, key: 'k' } : null); return res; };
}
const SES = Buffer.alloc(3000, 7).toString('base64');

test('whisper kurulu değilse 501 + tarayıcı yedeği; terzi ve personel kullanabilir, müşteri ekranı kullanamaz', async () => {
  const iste = eklenti();
  const r = await iste('per', '/api/ses/yaziya-cevir', { ses: SES, mime: 'audio/webm', sure: 2000 });
  assert.equal(r.code, 501); assert.equal(r.j.yedek, 'tarayici');
  assert.equal((await iste('ter', '/api/ses/durum', null, 'GET')).j.sunucu, false);
  assert.equal((await iste('ekr', '/api/ses/yaziya-cevir', { ses: SES })).code, 403);
  assert.equal((await iste(null, '/api/ses/yaziya-cevir', { ses: SES })).code, 401);
});

test('whisper.cpp sunucusu: Türkçe istek, metin döner; süre/boyut/biçim sınırları', async () => {
  let gelen = '';
  const srv = http.createServer((q, r) => { let b = []; q.on('data', c => b.push(c)); q.on('end', () => { gelen = Buffer.concat(b).toString('latin1'); r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ text: ' iki adet beyaz havlu ekle ' })); }); }).listen(0);
  await new Promise(r => srv.once('listening', r));
  const iste = eklenti({ whisperUrl: 'http://127.0.0.1:' + srv.address().port });
  const r = await iste('ter', '/api/ses/yaziya-cevir', { ses: SES, mime: 'audio/webm', sure: 3000 });
  assert.equal(r.code, 200); assert.equal(r.j.metin, 'iki adet beyaz havlu ekle');
  assert.ok(gelen.includes('name="language"') && gelen.includes('\r\ntr\r\n'), 'dil tr gönderilir');
  assert.equal((await iste('per', '/api/ses/yaziya-cevir', { ses: SES, sure: 45000 })).code, 400, '30 sn sınırı');
  assert.equal((await iste('per', '/api/ses/yaziya-cevir', { ses: Buffer.alloc(4.5 * 1024 * 1024).toString('base64'), sure: 1000 })).code, 413, '4 MB sınırı');
  assert.equal((await iste('per', '/api/ses/yaziya-cevir', { ses: 'zz<script>', sure: 1000 })).code, 400);
  assert.equal((await iste('per', '/api/ses/yaziya-cevir', { ses: '', sure: 1000 })).code, 400);
  srv.close();
});

test('dakikalık hız sınırı (kullanıcı başı 12)', async () => {
  const iste = eklenti();
  let son; for (let i = 0; i < 13; i++) son = await iste('own', '/api/ses/yaziya-cevir', { ses: SES, sure: 1000 });
  assert.equal(son.code, 429);
  assert.equal((await iste('per', '/api/ses/yaziya-cevir', { ses: SES, sure: 1000 })).code, 501, 'başka kullanıcı etkilenmez');
});

test('whisper-cli ikilisi: geçici ses dosyası işlem sonunda silinir, dosya izni 600', { skip: process.platform === 'win32' }, async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'whisper-sahte-')), iz = path.join(d, 'iz.json'), bin = path.join(d, 'whisper-cli');
  fs.writeFileSync(bin, `#!/usr/bin/env node\nconst fs=require('fs'),a=process.argv.slice(2),f=a[a.indexOf('-f')+1];fs.writeFileSync(${JSON.stringify(iz)},JSON.stringify({f,mod:fs.statSync(f).mode&0o777,dil:a[a.indexOf('-l')+1]}));process.stdout.write('[00:00.000 --> 00:02.000]  perde notu: boy 260\\n');`, { mode: 0o755 });
  const iste = eklenti({ whisperBin: bin, whisperModel: path.join(d, 'model.bin') });
  const r = await iste('per', '/api/ses/yaziya-cevir', { ses: SES, mime: 'audio/wav', sure: 2000 });
  assert.equal(r.code, 200); assert.equal(r.j.metin, 'perde notu: boy 260');
  const z = JSON.parse(fs.readFileSync(iz, 'utf8'));
  assert.equal(z.dil, 'tr'); assert.equal(z.mod, 0o600); assert.equal(fs.existsSync(z.f), false, 'geçici ses dosyası silindi');
});

test('terzi yalnızca iş emrine kendi notunu yazar (tnot), başka alana ya da başkası adına yazamaz', () => {
  const DOCS = new Map([['users/ter', { d: { role: 'tailor' }, v: 1 }], ['users/per', { d: { role: 'staff' }, v: 1 }]]);
  const K = require('../../server/kurallar.js')({ DOCS, AUTH: () => ({ users: {} }) });
  const w = { no: 'MRF-1', stage: 'alindi', items: [] }, get = p => (DOCS.get(p) || {}).d, yaz = (u, a) => K.canWrite({ uid: u, key: 'k' }, 'wjobs/w', w, a, get, () => a, 1);
  assert.equal(yaz('ter', { ...w, tnot: 'Boy 260, kurşun ağırlık', tnotAt: 'x', tnotBy: 'ter' }), true);
  assert.equal(yaz('ter', { ...w, tnot: 'x', tnotBy: 'per' }), false, 'başkası adına');
  assert.equal(yaz('ter', { ...w, tnot: 'x'.repeat(1001), tnotBy: 'ter' }), false, '1000 karakter sınırı');
  assert.equal(yaz('ter', { ...w, tnot: 'x', tnotBy: 'ter', note: 'fiyat' }), false, 'başka alan');
});
