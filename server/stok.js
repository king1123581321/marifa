'use strict';
// MARİFA ortak stok hesabı (tek kaynak). İstemcideki calc() ile aynı kuralı uygular:
//   stok = başlangıç (stock0) + düzeltmeler (adj) − satılan (iptal edilmemiş satışlarda qty − iade) − çeyiz rezervi − toptan sipariş rezervi
//   (toptan: onaylı/kısmi sevkte sevk edilmemiş miktar; sevk edilen kısım adj ile düşer)
// Birimler: adet ürünlerde adet, metre ürünlerde SANTİMETRE (tam sayı). Ondalık kullanılmaz.
// Şube kırılımı istemcide (app7.js) yapılır; burada toplam stok hesaplanır (site ve Trendyol toplamı kullanır).
// Testler: testler/birim/stok.test.js (istemcideki calc() ile aynı sonucu verdiği denetlenir)

/** @param {{products:Iterable<[string,object]>, adj:Iterable<[string,object]>, orders:Iterable<[string,object]>, dowry:Iterable<[string,object]>, wh_orders?:Iterable<[string,object]>}} k
 *  @returns {{st:Object<string,number>, res:Object<string,number>, prod:Object<string,object>}} */
function stokHesapla(k) {
  const st = {}, res = {}, prod = {};
  for (const [id, p] of k.products || []) { prod[id] = p; st[id] = (p && p.stock0) || 0; }
  for (const [, a] of k.adj || []) if (a && a.pid in st) st[a.pid] += a.qty || 0;
  for (const [, o] of k.orders || []) if (o && o.status !== 'cancel') for (const l of o.lines || []) if (l.pid in st) st[l.pid] -= (l.qty - (l.ret || 0));
  for (const [, d] of k.dowry || []) for (const it of (d && d.items) || []) if (it.st === 'rez' && it.pid in st) { st[it.pid] -= it.qty; res[it.pid] = (res[it.pid] || 0) + it.qty; }
  for (const [, w] of k.wh_orders || []) if (w && w.tip !== 'iade' && (w.durum === 'onayli' || w.durum === 'kismi_sevk')) for (const l of w.lines || []) { const q = (l.qty || 0) - (l.sevk || 0); if (q > 0 && l.pid in st) { st[l.pid] -= q; res[l.pid] = (res[l.pid] || 0) + q; } }
  return { st, res, prod };
}
/** Sunucu belge deposundan (Map 'koleksiyon/id' -> {d}) stok hesabı */
function stokDepodan(DOCS) {
  const k = { products: [], adj: [], orders: [], dowry: [], wh_orders: [] };
  for (const [p, x] of DOCS) { const i = p.indexOf('/'), c = p.slice(0, i); if (k[c]) k[c].push([p.slice(i + 1), x.d]); }
  return stokHesapla(k);
}
module.exports = { stokHesapla, stokDepodan };
