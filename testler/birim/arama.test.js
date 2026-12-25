'use strict';
// Akıllı arama: yerel motor (server/arama.js) + sunucu eklentisi (server/ai_satis.js): rol, maliyet gizliliği, Meilisearch düşünce yerel motora geçiş
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path');
const A = require('../../server/arama.js');

const motor = () => {
  const m = new A.Motor([['kirlent', 'yastık kılıfı']]);
  m.ekle({ id: 'u:p1', tur: 'urun', baslik: 'Yatak örtüsü çift kişilik', alt: 'Beyaz', kod: ['8691234567890'] });
  m.ekle({ id: 'u:p2', tur: 'urun', baslik: 'Ranforce nevresim takımı', alt: 'Gri · Çift' });
  m.ekle({ id: 'u:p3', tur: 'urun', baslik: 'Zıbın 3lü set', alt: '0-3 ay' });
  m.ekle({ id: 'u:p4', tur: 'urun', baslik: 'Çelik tencere seti 7 parça' });
  m.ekle({ id: 'u:p5', tur: 'urun', baslik: 'Kadife kırlent', alt: 'Hardal' });
  m.ekle({ id: 'm:c1', tur: 'musteri', baslik: 'Şükrü Öztürk', kod: ['05321234567'] });
  return m;
};
const ids = r => r.sonuc.map(s => s.id);

test('Türkçe karakter duyarsız: İ/ı/i, ş/s, ğ/g, ü/u, ö/o, ç/c', () => {
  assert.equal(A.norm('İĞNE ışık ŞÖYLE çük'), 'igne isik soyle cuk');
  const m = motor();
  assert.deepEqual(ids(m.ara('NEVRESİM')), ['u:p2']);
  assert.deepEqual(ids(m.ara('sukru ozturk')), ['m:c1']);
  assert.deepEqual(ids(m.ara('celik')), ['u:p4']);
});

test('eş anlamlılar: hazır sözlük ve mağazanın eklediği', () => {
  const m = motor();
  assert.deepEqual(ids(m.ara('pike')), ['u:p1'], 'pike ↔ yatak örtüsü');
  assert.deepEqual(ids(m.ara('bebe body')), ['u:p3'], 'bebe body ↔ zıbın');
  assert.deepEqual(ids(m.ara('çarşaf takımı')), ['u:p2'], 'çarşaf takımı ↔ nevresim');
  assert.deepEqual(ids(m.ara('yastık kılıfı')), ['u:p5'], 'mağaza sözlüğü: kırlent ↔ yastık kılıfı');
});

test('yazım hatası toleransı ve "Bunu mu demek istediniz?"', () => {
  const m = motor();
  assert.deepEqual(ids(m.ara('nevresm')), ['u:p2']);
  assert.equal(m.ara('nevresm').oneri, 'nevresim');
  assert.deepEqual(ids(m.ara('yatak ortsu')), ['u:p1']);
  assert.equal(m.ara('nevresim').oneri, undefined, 'doğru yazımda öneri yok');
  assert.deepEqual(ids(m.ara('xyzq')), []);
});

test('barkod birebir, telefon parçası, tür süzgeci, artımlı ekle/sil', () => {
  const m = motor();
  assert.deepEqual(ids(m.ara('8691234567890')), ['u:p1']);
  assert.deepEqual(ids(m.ara('3212345')), ['m:c1']);
  assert.deepEqual(ids(m.ara('öztürk', { turler: ['urun'] })), []);
  m.ekle({ id: 'u:p2', tur: 'urun', baslik: 'Saten nevresim', alt: '' }); // güncelleme
  assert.deepEqual(ids(m.ara('ranforce')), []); assert.deepEqual(ids(m.ara('saten')), ['u:p2']);
  m.sil('u:p2'); assert.deepEqual(ids(m.ara('saten')), []); assert.equal(m.boyut(), 5);
});

// ---- Sunucu eklentisi: sahte X ile ----
function eklenti(docs, ayar) {
  const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ara-'));
  if (ayar) fs.writeFileSync(path.join(DATA, 'ai_satis.json'), JSON.stringify(ayar));
  const DOCS = new Map(Object.entries(docs).map(([p, d]) => [p, { d, v: 1 }])), dinleyici = [];
  let api = null; const yanit = {};
  const send = (res, code, j) => { res.code = code; res.j = j; };
  const body = async req => req.b || {};
  const K = require('../../server/kurallar.js')({ DOCS, AUTH: () => ({ users: {} }) });
  const P = require('../../server/ai_satis.js')({ DOCS, DATA, CFG: {}, send, body, ctx: K.ctx, serverAudit: () => {}, log: () => {}, dinle: f => dinleyici.push(f), hook: h => { api = h; } });
  const iste = async (uid, yol, b, M = 'POST') => { const res = {}; await api({ method: M, b }, res, new URL('http://x' + yol), uid ? { uid, key: 'k' } : null); return res; };
  const yaz = (p, d) => { if (d) DOCS.set(p, { d, v: 2 }); else DOCS.delete(p); dinleyici.forEach(f => f([{ p, d, v: 2 }])); };
  return { P, iste, yaz, DATA };
}
const VERI = {
  'users/own': { role: 'owner' }, 'users/per': { role: 'staff' }, 'users/ter': { role: 'tailor' }, 'users/ekr': { role: 'ekran' },
  'products/p1': { name: 'Pike takımı tek kişilik', priceK: 89900, bc: '8690000000017', unit: 'adet' },
  'costs/p1': { costK: 40000 },
  'customers/c1': { name: 'Ayşe Yılmaz', phone: '0532 111 22 33', addr: 'Gizli Mah. No:1' },
  'orders/MRF-2026-0001': { cid: 'c1', totalK: 89900, date: '2026-12-20', lines: [] }
};

test('eklenti: personel arar, terzi ve müşteri ekranı arayamaz; oturumsuz 401', async () => {
  const { iste } = eklenti(VERI);
  const r = await iste('per', '/api/arama/sorgu', { q: 'yatak ortusu' });
  assert.equal(r.code, 200); assert.equal(r.j.motor, 'yerel'); assert.equal(r.j.sonuc[0].veri.pid, 'p1');
  assert.equal((await iste('ter', '/api/arama/sorgu', { q: 'pike' })).code, 403);
  assert.equal((await iste('ekr', '/api/arama/sorgu', { q: 'pike' })).code, 403);
  assert.equal((await iste(null, '/api/arama/sorgu', { q: 'pike' })).code, 401);
  assert.equal((await iste('per', '/api/arama/yeniden-indeksle', {})).code, 403, 'yeniden indeksleme yalnızca yönetici');
});

test('eklenti: sonuçlarda maliyet, adres ve telefon yok', async () => {
  const { iste } = eklenti(VERI);
  const metin = JSON.stringify((await iste('per', '/api/arama/sorgu', { q: 'ayse' })).j) + JSON.stringify((await iste('per', '/api/arama/sorgu', { q: 'pike' })).j);
  for (const yasak of ['costK', '40000', 'Gizli Mah', '0532', '111 22 33', 'addr']) assert.ok(!metin.includes(yasak), yasak + ' sonuçta olmamalı');
  const r = await iste('per', '/api/arama/sorgu', { q: '1112233' }); assert.equal(r.j.sonuc[0].veri.cid, 'c1', 'telefonla bulunur ama telefon dönmez');
});

test('eklenti: yazımda artımlı güncelleme ve eş anlamlı sözlüğün ayardan okunması', async () => {
  const { iste, yaz } = eklenti(VERI);
  yaz('products/p9', { name: 'Bambu bornoz', priceK: 120000 });
  assert.equal((await iste('per', '/api/arama/sorgu', { q: 'bambu' })).j.sonuc[0].veri.pid, 'p9');
  yaz('products/p9', null);
  assert.equal((await iste('per', '/api/arama/sorgu', { q: 'bambu' })).j.sonuc.length, 0);
  yaz('settings/main', { esAnlam: [['kilim', 'pike']] });
  assert.equal((await iste('per', '/api/arama/sorgu', { q: 'kilim' })).j.sonuc[0].veri.pid, 'p1');
});

test('eklenti: Meilisearch erişilemezse çökmeden yerel motora geçer; anahtar maskeli, dosya 600', async () => {
  const { iste, DATA } = eklenti(VERI, { meiliUrl: 'http://127.0.0.1:9', meiliKey: 'gizli-anahtar-1234' });
  const r = await iste('per', '/api/arama/sorgu', { q: 'pike' });
  assert.equal(r.code, 200); assert.equal(r.j.motor, 'yerel'); assert.equal(r.j.sonuc[0].veri.pid, 'p1');
  const d = await iste('per', '/api/arama/durum', null, 'GET'); assert.equal(d.j.motor, 'yerel'); assert.ok(d.j.meili.hata);
  const a = await iste('own', '/api/ai-satis/ayar', null, 'GET'); assert.equal(a.j.meiliKey, '••••1234');
  assert.equal((await iste('per', '/api/ai-satis/ayar', null, 'GET')).code, 403);
  await iste('own', '/api/ai-satis/ayar', { meiliUrl: '' });
  if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(DATA, 'ai_satis.json')).mode & 0o777, 0o600);
  assert.equal((await iste('own', '/api/ai-satis/ayar', { meiliUrl: 'ftp://x' })).code, 400);
});
