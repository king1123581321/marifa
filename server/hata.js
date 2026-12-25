'use strict';
// Teknik hata → anlaşılır Türkçe mesaj. Kendi yazdığımız Türkçe mesajlar olduğu gibi geçer.
// Testler: testler/birim/hata.test.js
const AG = { ENOTFOUND: 'Sunucu bulunamadı; internet bağlantısını ya da adresi kontrol edin', EAI_AGAIN: 'İnternet bağlantısı yok ya da DNS yanıt vermiyor', ECONNREFUSED: 'Karşı sunucu bağlantıyı reddetti; servis kapalı olabilir', ECONNRESET: 'Bağlantı yarıda kesildi; tekrar deneyin', ETIMEDOUT: 'Bağlantı zaman aşımına uğradı; internet yavaş ya da servis yanıt vermiyor', EHOSTUNREACH: 'Sunucuya ulaşılamıyor; ağ bağlantısını kontrol edin', ENETUNREACH: 'İnternet bağlantısı yok', CERT_HAS_EXPIRED: 'Karşı sunucunun güvenlik sertifikasının süresi dolmuş', DEPTH_ZERO_SELF_SIGNED_CERT: 'Karşı sunucunun güvenlik sertifikası doğrulanamadı', UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'Karşı sunucunun güvenlik sertifikası doğrulanamadı' };
function httpTR(kod) {
  kod = Number(kod);
  if (kod === 400) return 'Gönderilen bilgi kabul edilmedi (eksik ya da hatalı alan)';
  if (kod === 401) return 'Kullanıcı adı, şifre ya da API anahtarı hatalı';
  if (kod === 403) return 'Bu işlem için yetki yok; hesabınızda API izni açık mı kontrol edin';
  if (kod === 404) return 'Adres ya da kayıt bulunamadı';
  if (kod === 409) return 'Kayıt şu an başka bir işlemle çakışıyor; tekrar deneyin';
  if (kod === 413) return 'Gönderilen dosya çok büyük';
  if (kod === 429) return 'Çok fazla istek; birkaç dakika sonra tekrar deneyin';
  if (kod >= 500 && kod < 600) return 'Karşı servis şu an yanıt vermiyor (' + kod + '); biraz sonra tekrar deneyin';
  return null;
}
/** @param {any} e hata nesnesi ya da metni  @param {string} [kaynak] örn. 'Trendyol' */
function hataTR(e, kaynak) {
  const on = kaynak ? kaynak + ': ' : '';
  if (e == null) return on + 'Bilinmeyen hata';
  const kod = e.code || (e.cause && e.cause.code), msg = String((e && e.message) || e);
  if (kod && AG[kod]) return on + AG[kod];
  for (const k of Object.keys(AG)) if (msg.includes(k)) return on + AG[k];
  if (/zaman aşımı|timeout|aborted|AbortError/i.test(msg) || e.name === 'TimeoutError' || e.name === 'AbortError') return on + AG.ETIMEDOUT;
  const h = msg.match(/^(?:[A-Za-zİıÖöÜüÇçŞşĞğ ]+ )?(\d{3})\b/) || msg.match(/\b(?:HTTP|status|hata)\s*(\d{3})\b/i);
  if (h && httpTR(h[1])) return on + httpTR(h[1]);
  if (/fetch failed|socket hang up|network/i.test(msg)) return on + 'Ağ hatası; internet bağlantısını kontrol edin';
  if (/Unexpected token|JSON/i.test(msg)) return on + 'Karşı servisten beklenmeyen yanıt geldi';
  if (/[çğıöşüÇĞİÖŞÜ]/.test(msg) && !/\n\s+at /.test(msg)) return on + msg.split('\n')[0].slice(0, 200); // zaten Türkçe
  return on + 'Beklenmeyen bir hata oluştu; ayrıntı sunucu günlüğünde';
}
module.exports = { hataTR, httpTR };
