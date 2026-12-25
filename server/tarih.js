'use strict';
// MARİFA tarih yardımcıları. Türkiye 2016'dan beri yıl boyu UTC+3 (yaz saati yok).
// Testler: testler/birim/tarih.test.js
const TR_MS = 3 * 3600e3;
/** Türkiye saatine göre kaydırılmış Date (UTC alanları Türkiye saatini gösterir) */
const trDate = (ms = Date.now()) => new Date(ms + TR_MS);
/** Türkiye'ye göre bugünün tarihi: 'YYYY-AA-GG' */
const trGun = (ms = Date.now()) => trDate(ms).toISOString().slice(0, 10);
/** Türkiye'ye göre gün içindeki dakika (0–1439) */
const trDakika = (ms = Date.now()) => { const t = trDate(ms); return t.getUTCHours() * 60 + t.getUTCMinutes(); };
/**
 * Trendyol sipariş tarihini (epoch ms) gerçek UTC zamanına çevirir.
 * Trendyol bazı hesaplarda orderDate'i İstanbul yerel saatini UTC gibi yazarak gönderir (+3 saat kayık).
 * kaydirDk: bu kaymanın dakika cinsinden düzeltmesi (varsayılan 0 = olduğu gibi kullan; kayıksa 180).
 * Geçersiz/boş değer için null döner.
 */
function tyNormal(orderDate, kaydirDk = 0) {
  const v = typeof orderDate === 'string' && !/^\d+$/.test(orderDate) ? Date.parse(orderDate) : Number(orderDate);
  if (!Number.isFinite(v) || v <= 0) return null;
  return v - (Number(kaydirDk) || 0) * 60e3;
}
/**
 * Sipariş, entegrasyon açıldıktan (ilk) SONRA mı verildi? Tarihi okunamayan sipariş kaçırılmasın diye "yeni" sayılır.
 * Böylece ilk açılışta eski siparişler stoktan ikinci kez düşülmez, yeni siparişler de asla kaçmaz.
 */
function tyYeniMi(orderDate, ilk, kaydirDk = 0) {
  if (!ilk) return true;
  const t = tyNormal(orderDate, kaydirDk);
  return t === null ? true : t >= ilk;
}
module.exports = { TR_MS, trDate, trGun, trDakika, tyNormal, tyYeniMi };
