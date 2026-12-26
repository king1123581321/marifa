'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { stokHesapla, stokDepodan } = require('../../server/stok.js');
const { istemciCalc } = require('./_yukle.js');
const ent = o => Object.entries(o);

// Örnek veri: adet, metre (cm), iade, iptal, çeyiz rezervi, silinmiş ürün satırı
const S = {
  products: { a: { name: 'Havlu', unit: 'adet', stock0: 10 }, m: { name: 'Kadife', unit: 'metre', stock0: 5000 }, z: { name: 'Stoksuz', unit: 'adet' } },
  adj: { j1: { pid: 'a', qty: 5 }, j2: { pid: 'm', qty: -250 }, j3: { pid: 'yok', qty: 9 } },
  orders: {
    o1: { status: 'ok', type: 'cash', lines: [{ pid: 'a', qty: 3, ret: 1 }, { pid: 'm', qty: 375 }, { pid: '', qty: 1 }] },
    o2: { status: 'cancel', type: 'cash', lines: [{ pid: 'a', qty: 100 }] },
    o3: { status: 'ok', type: 'inst', cid: 'c1', lines: [{ pid: 'z', qty: 2 }], inst: [{ due: '2026-12-01', amt: 1000, paid: 0 }] }
  },
  dowry: { d1: { items: [{ pid: 'a', qty: 2, st: 'rez' }, { pid: 'a', qty: 7, st: 'teslim' }] } }
};

test('ortak stok hesabı beklenen değerleri verir (adet, cm, iade, iptal, çeyiz)', () => {
  const r = stokHesapla({ products: ent(S.products), adj: ent(S.adj), orders: ent(S.orders), dowry: ent(S.dowry) });
  assert.equal(r.st.a, 10 + 5 - (3 - 1) - 2); // 11
  assert.equal(r.st.m, 5000 - 250 - 375);    // 4375 cm
  assert.equal(r.st.z, -2);                   // stoksuz ürün eksiye düşer (uyarı istemcide)
  assert.equal(r.res.a, 2);
  assert.ok(Number.isInteger(r.st.m), 'metre stoğu tam sayı santimetre olmalı');
});

test('istemcideki calc() ile sunucu stok hesabı aynı sonucu verir', () => {
  const ist = istemciCalc(JSON.parse(JSON.stringify(S)));
  const sun = stokHesapla({ products: ent(S.products), adj: ent(S.adj), orders: ent(S.orders), dowry: ent(S.dowry) });
  assert.deepEqual(ist.st, sun.st);
  assert.deepEqual(ist.res, sun.res);
});

test('sunucu belge deposundan (Map) hesaplama aynı', () => {
  const D = new Map();
  for (const c of ['products', 'adj', 'orders', 'dowry']) for (const [id, d] of ent(S[c])) D.set(c + '/' + id, { d, v: 1 });
  D.set('customers/c1', { d: { name: 'x' }, v: 1 });
  assert.deepEqual(stokDepodan(D).st, stokHesapla({ products: ent(S.products), adj: ent(S.adj), orders: ent(S.orders), dowry: ent(S.dowry) }).st);
});

test('rastgele 200 senaryoda istemci ve sunucu eşit', () => {
  let tohum = 7; const r = n => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum % n; };
  for (let k = 0; k < 200; k++) {
    const T = { products: {}, adj: {}, orders: {}, dowry: {} };
    for (let i = 0; i < 6; i++) T.products['p' + i] = { unit: r(2) ? 'metre' : 'adet', stock0: r(3) ? r(5000) : undefined };
    for (let i = 0; i < 10; i++) T.adj['j' + i] = { pid: 'p' + r(8), qty: r(400) - 150 };
    for (let i = 0; i < 8; i++) T.orders['o' + i] = { status: r(5) ? 'ok' : 'cancel', lines: [{ pid: 'p' + r(8), qty: r(300), ret: r(3) ? 0 : r(2) }] };
    for (let i = 0; i < 3; i++) T.dowry['d' + i] = { items: [{ pid: 'p' + r(8), qty: r(5), st: r(2) ? 'rez' : 'teslim' }] };
    const ist = istemciCalc(JSON.parse(JSON.stringify(T)));
    const sun = stokHesapla({ products: ent(T.products), adj: ent(T.adj), orders: ent(T.orders), dowry: ent(T.dowry) });
    assert.deepEqual(ist.st, sun.st, 'senaryo ' + k);
  }
});

test('online ayırtma rezervi: etkin olanlar düşer, teslim/iptal/süresi dolan düşmez; istemci ve sunucu aynı', () => {
  const T = JSON.parse(JSON.stringify(S));
  T.online = { y1: { tip: 'ayirt', durum: 'yeni', satirlar: [{ pid: 'a', q: 2 }, { pid: 'm', q: 150 }] }, y2: { tip: 'ayirt', durum: 'hazir', satirlar: [{ pid: 'a', q: 1 }] },
    y3: { tip: 'ayirt', durum: 'teslim', satirlar: [{ pid: 'a', q: 5 }] }, y4: { tip: 'ayirt', durum: 'suresi_doldu', satirlar: [{ pid: 'a', q: 5 }] }, k1: { kanal: 'site', durum: 'yeni', satirlar: [{ pid: 'a', q: 9 }] } };
  const sun = stokHesapla({ products: ent(T.products), adj: ent(T.adj), orders: ent(T.orders), dowry: ent(T.dowry), online: ent(T.online) });
  assert.equal(sun.st.a, 11 - 3); assert.equal(sun.st.m, 4375 - 150); assert.equal(sun.res.a, 2 + 3);
  assert.deepEqual(istemciCalc(JSON.parse(JSON.stringify(T))).st, sun.st);
  const D = new Map(); for (const c of ['products', 'adj', 'orders', 'dowry', 'online']) for (const [id, d] of ent(T[c])) D.set(c + '/' + id, { d, v: 1 });
  assert.deepEqual(stokDepodan(D).st, sun.st);
});
