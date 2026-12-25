'use strict';
// Bakım / beden / mevsim hatırlatma çekirdeği (server/bakim-cekirdek.js): KVKK kapıları, zamanlama, tekrar üretmeme, tek satır metin, telefon belgeye yazılmaz
const test = require('node:test'), assert = require('node:assert/strict');
const B = require('../../server/bakim-cekirdek.js');
const ps = { n: { name: 'Ranforce nevresim', cat: 'Nevresim' }, z: { name: 'Zıbın 0-3 ay', cat: 'Bebe giyim' }, c: { name: 'Çay bardağı', cat: 'Züccaciye' } };
const cs = {
  a: { name: 'Ayşe Yılmaz', phone: '0555 111 22 33', kvkk: { wa: '2026-01-01', mkt: '2026-01-01' } },
  w: { name: 'Veli Kaya', phone: '05552223344', kvkk: { wa: '2026-01-01' } },
  y: { name: 'Onaysız', phone: '05553334455' },
  s: { name: 'Silinmiş', phone: '05554445566', kvkk: { wa: 'x', mkt: 'x' }, anon: { at: 'x' } }
};
const O = (date, cid, pid, ek = {}) => ({ date, cid, lines: [{ pid, qty: 1 }], ...ek });

test('bakım: 3 gün sonrası planlanır; yalnızca kvkk.wa yeter; telefon belgeye yazılmaz; metin tek satır', () => {
  const r = B.adaylar({ orders: { o1: O('2026-12-20', 'w', 'n'), o2: O('2026-12-20', 'w', 'c') }, customers: cs, products: ps }, '2026-12-21', {}, 'MARİFA');
  assert.equal(r.length, 1); const d = r[0].d;
  assert.equal(r[0].id, 'b_o1'); assert.equal(d.tur, 'bakim'); assert.equal(d.planlanan, '2026-12-23'); assert.equal(d.durum, 'bekliyor'); assert.equal(d.pazarlama, false);
  assert.ok(!/\n/.test(d.metin)); assert.match(d.metin, /^Merhaba Veli, MARİFA/); assert.match(d.metin, /Ranforce nevresim/);
  assert.ok(!JSON.stringify(r).includes('5552223344'), 'telefon kuyruk belgesine yazılmamalı');
});

test('KVKK: onaysız ve kişisel verisi silinmiş müşteriye hiç üretilmez; beden geçişi pazarlama onayı ister', () => {
  const D = { orders: { o1: O('2026-09-20', 'y', 'z'), o2: O('2026-09-20', 's', 'z'), o3: O('2026-09-20', 'w', 'z'), o4: O('2026-09-20', 'a', 'z') }, customers: cs, products: ps };
  const r = B.adaylar(D, '2026-12-21', {}, 'M');
  assert.deepEqual(r.map(x => x.id), ['z_o4']); assert.equal(r[0].d.tur, 'beden'); assert.equal(r[0].d.pazarlama, true); assert.equal(r[0].d.planlanan, '2026-12-19');
});

test('beden geçişi 90–120 gün penceresi; iptal ve iade edilen satır atlanır', () => {
  const D = { orders: { erken: O('2026-11-01', 'a', 'z'), gec: O('2026-06-01', 'a', 'z'), ipt: O('2026-09-20', 'a', 'z', { status: 'cancel' }), iade: { date: '2026-09-20', cid: 'a', lines: [{ pid: 'z', qty: 1, ret: 1 }] } }, customers: cs, products: ps };
  assert.deepEqual(B.adaylar(D, '2026-12-21', {}, 'M'), []);
});

test('var olan kayıt (iptal edilmiş olsa da) yeniden üretilmez', () => {
  const D = { orders: { o1: O('2026-12-20', 'a', 'n') }, customers: cs, products: ps, care_reminders: { b_o1: { durum: 'iptal' } } };
  assert.deepEqual(B.adaylar(D, '2026-12-21', {}, 'M'), []);
});

test('mevsimsel yenileme varsayılan kapalı; açılınca sezon penceresinde müşteri başına bir kez', () => {
  const D = { orders: { o1: O('2026-01-10', 'a', 'n'), o2: O('2026-02-10', 'a', 'n'), o3: O('2026-02-10', 'w', 'n') }, customers: cs, products: ps };
  assert.deepEqual(B.adaylar(D, '2026-03-10', {}, 'M'), []);
  const r = B.adaylar(D, '2026-03-10', { bakim: { acik: false }, mevsim: { acik: true } }, 'M');
  assert.deepEqual(r.map(x => x.id), ['m_a_20260315'], 'pazarlama onayı olmayan w çıkmaz');
  assert.deepEqual(B.adaylar(D, '2026-05-10', { mevsim: { acik: true }, bakim: { acik: false } }, 'M'), [], 'pencere dışı');
});

test('gönderim anında yeniden denetim: onay, zaman ve geri çekilen KVKK onayı', () => {
  const r = { durum: 'onaylandi', tur: 'beden', planlanan: '2026-12-20' };
  assert.equal(B.gonderilebilir(r, cs.a, '2026-12-21').ok, true);
  assert.equal(B.gonderilebilir({ ...r, durum: 'bekliyor' }, cs.a, '2026-12-21').ok, false);
  assert.equal(B.gonderilebilir(r, cs.a, '2026-12-19').ok, false);
  assert.equal(B.gonderilebilir(r, { ...cs.a, kvkk: { wa: 'x' } }, '2026-12-21').ok, false, 'pazarlama onayı geri çekildi');
});

test('özel metin şablonundaki satır sonları " · " ile birleşir; ayar varsayılanları korunur', () => {
  const m = B.metin('bakim', cs.a, ['A', 'B', 'C', 'D'], 'X', { metin: { bakim: 'Merhaba {ad}\n{urun}\r\nX' } });
  assert.equal(m, 'Merhaba Ayşe · A, B, C ve diğer ürünler · X');
  const a = B.ayarBirlestir({ bakim: { gun: 5 } }); assert.equal(a.bakim.gun, 5); assert.equal(a.bakim.acik, true); assert.equal(a.otoGonder, false);
});
