# MARİFA – araç kurulum görevleri (Claude Code + Ruflo ekibi için)

Bu liste, 27 aracın MARİFA'ya eklenmesi için iş sırasıdır. Her madde **ayrı dalda** yapılır, `python3 scripts/derle.py` + `node scripts/kontrol.js` + `npx playwright test -c testler/playwright.config.js` geçmeden `main`'e birleştirilmez. CLAUDE.md'deki güvenlik kuralları geçerlidir. Kullanıcıya sormadan yayımlama (surum.txt değiştirme) yapılmaz.

## 0. Önce (inceleme bulguları)
- [ ] Eşitleme hatası düzeltmesi (marifa-sunucu) – ayrı dal, test.
- [ ] Gizlilik: sohbete elle yazılan telefon numarası yapay zekâya gitmesin (app15.js `AIQ` öncesi telefon maskeleme); terzi iş notunda fiyat/telefon maskeleme (fb.js); "fotoğraflar üçüncü firmaya gönderilmez" metnini Anthropic anahtarı girilince doğru metne çevir (server.js).
- [ ] Personele gereksiz "Bazı veriler okunamadı" uyarısı (fb.js).
- [ ] Atölye asistanı iş adlarını görebilsin (fiyat/telefon olmadan) (app15.js digest).

## ✅ Kuruldu ve denendi (Claude, app16.js + server/araclar.js)
zxing-wasm (fotoğraftan barkod), DOMPurify (ekran/pencere HTML koruması), Chart.js (Özet 14 gün grafiği, yönetici), libphonenumber-js (telefon uyarısı), SheetJS (Excel/CSV fiyat listesi içe aktarma, geri alınabilir), WebUSB fiş yazıcı (sipariş ekranında "Fiş yazdır", Ayarlar'da deneme fişi), TCMB kurları (Özet kartı, /api/kur), Trendyol stok/fiyat eşitleme (Ayarlar › Trendyol, 5 dakikada bir). Kitaplıklar scripts/vendor.js ile npm'den.

## 1. Hemen (risksiz, MARİFA içine) — her biri `scripts/vendor.js` LIBS listesine eklenir, CSP'ye dış adres eklenmez
| # | Araç | Nerede | Kabul kriteri |
|---|---|---|---|
| 1 | **zxing-wasm** (Sec-ant/zxing-wasm) | barkod okuma (kamera+fotoğraf), eski @zxing/library yerine | Kumaş etiketi fotoğrafı okunur; wasm dosyası web/vendor'dan yüklenir |
| 25 | **DOMPurify** | yapay zekâ cevapları, içe aktarılan metinler | `esc()` korunur; HTML gösterilen her yer `DOMPurify.sanitize` |
| 27 | **Chart.js** | Özet (hedef), Finans (kâr/zarar), Vade (tahsilat) | Personel kâr grafiğini görmez |
| 22 | **libphonenumber-js** (min) | müşteri/kefil telefon alanı | Geçersiz numara uyarısı, E.164 biçiminde kayıt |
| 23 | **TCMB kurları** (kütüphane yok, `https://www.tcmb.gov.tr/kurlar/today.xml`) | server.js günlük çekme + Ayarlar'da döviz bazlı ürün fiyat uyarısı | İnternet yokken son kur kullanılır |
| 12 | **Tesseract.js** (+ `tur` dil verisi yerelde) | yapay zekâ kapalıyken fatura/etiket okuma | Dil verisi ilk kullanımda indirilir, sonra internetsiz |

## 2. Donanıma bağlı (kullanıcıya marka/model sor)
| 2 | **WebUSBReceiptPrinter** + receipt-printer-encoder | fiş yazdırma | Türkçe karakter kod sayfası doğru |
| 13 | **zpl-js / zebra-browser-print-wrapper** | yalnızca etiket yazıcısı Zebra ise | |

## 3. Hesap gerektirenler (kullanıcı hesabı açınca; anahtarlar asla depoya yazılmaz, Ayarlar'dan şifreli saklanır)
| 3 | **fatura.js** (f/fatura) | e-Arşiv | Önce GİB TEST ortamı; muhasebeci onayı |
| 18 | **iyzipay** | online katalog ödemesi | Kart bilgisi MARİFA'ya hiç gelmez; sandbox |
| 21 | **WhatsApp Cloud API** | otomatik taksit hatırlatması | Yalnızca KVKK onaylı müşteri; gayriresmî WhatsApp Web otomasyonu YASAK |
| 9 | **cloudflared** | mağaza bilgisayarını dışarı açma | Cloudflare hesabı + alan adı |

## 4. Sunucu araçları (Oracle, Docker) — `sunucu/araclar-kur.sh` yazılacak, her biri ayrı seçenek
| 10 | **Uptime Kuma** | MARİFA'yı izle, Telegram bildirimi |
| 15 | **GlitchTip** | arayüz + sunucu hata raporları (Sentry SDK, yalnızca hata; kişisel veri göndermez) |
| 11 | **restic** | yedek klasörünü ikinci yere (ör. Oracle Object Storage) şifreli kopyala |
| 17 | **n8n** | isteğe bağlı otomasyonlar (fair-code lisans) |
| 19 | **Meilisearch** | yalnızca ürün sayısı çok büyürse; yoksa tarayıcı içi bulanık arama yeterli |
Bellek: Oracle'da yapay zekâ modeli de çalışıyor; araçları kurmadan önce `free -m` ile yer kontrolü.

## 5. Yapay zekâ / görsel (büyük dosyalar, isteğe bağlı)
| 16 | **Transformers.js** | cihaz içi benzer kumaş/ürün önerisi | Model ilk kullanımda indirilir |
| 5 | **background-removal-js** | kumaş stüdyosu | AGPL-3.0: depo zaten açık; README'ye lisans notu |

## 6. Depo otomasyonu (Claude tarafından eklendi — çalışıyor)
- 4 Gitleaks → `.github/workflows/guvenlik.yml`
- 26 ZAP Baseline → aynı dosya; `MARIFA_URL` değişkeni tanımlanınca haftalık
- 14 Renovate → `renovate.json` (kullanıcı github.com/apps/renovate uygulamasını depoya eklemeli)
- 24 Playwright + axe-core → `.github/workflows/test.yml`, `testler/`

## 7. Bilerek eklenmeyenler
- 20 **RxDB**: MARİFA'nın kendi eşitlemesi var; geçiş büyük yeniden yazım. Yalnızca eşitleme sorunları sürerse değerlendirilir.
- 6–8 **Posnic, FinOpenPOS, Frappe Books**: kod kopyalanmaz (AGPL/lisans), yalnızca fikir için incelenir (marifa-muadil).

## 8. Ek araçlar (ikinci tarama)
| # | Araç | Nerede | Not |
|---|---|---|---|
| 28 | **trendyol-api** (myazarc/trendyol-api) veya doğrudan Trendyol Satıcı API | Ürün/stok: mağazada satılınca Trendyol stoğu düşsün | Satıcı ID + API anahtarı Ayarlar'da şifreli; Trendyol fiyat güncellemesi barkod başına günde 1 kez |
| 29 | **SheetJS (xlsx)** | Toptancı fiyat listesi (.xlsx/.xls/.csv) içe aktarma, toplu ürün girişi | Önizleme + onay ekranı; mevcut ürünle barkoddan eşleştir |
| 30 | **whisper.cpp** | İnternetsiz Türkçe sesli komut (mevcut sesli komutun yerel yedeği) | Mağaza bilgisayarında; küçük model (base/small) |

- ✅ Modül 33: WhatsApp + Netgsm SMS gönderimi, kayıt formu bağlantısını telefona gönderme, taksitli satış bilgi fişi, telefondan uzaktan sözleşme imzası (imza.html). Netgsm bilgileri Ayarlar › Netgsm SMS'ten girilir.
- ✅ Modül 34: İnternet sitesi (site.html, iyzico ile kartla ödeme), ürünleri siteye ekleme (yeni üründe sorulur, toplu seçim), Online siparişler bölümü (site + Trendyol), WhatsApp/SMS + Netgsm sesli arama bildirimi, Paketlendi/Kargoya teslim edildi, kapanmayan uyarı, her sabah 09:00 kargo listesi.
- ✅ Modül 35: Kasa hızlı bağlantı QR — telefon kamerasıyla barkod okutup kasadaki sepete ekleme (okut.html, server/okut.js), giriş gerektirmez, 12 saat geçerli.
- ✅ Telefonla okut düğmesi tüm barkod ekranlarında (sayım/mal kabul, transfer, çeyiz hediye listesi, hediye çeki, kargo takip, hızlı satış düzenleme); QR ayrı katmanda açılır, açık pencere kapanmaz.
- ✅ Modül 36: Fatura/irsaliyeden ekle — QR ile telefon kamerasından çok sayfa, yapay zekâ sayfa sayfa okur, satış fiyatı tek tek ya da toplu (maliyet + %), sonra toplu barkod (tümü/seçili, barkodsuzlara EAN-13) ve yazıcıya gönderme.
