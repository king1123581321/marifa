# Uçtan uca testler (Playwright)

Gerçek MARİFA sunucusunu geçici bir veri klasörüyle başlatır. Dış servisler (iyzico, Trendyol, Netgsm, WhatsApp, Meilisearch, whisper.cpp) `sahte-servisler.js` ile taklit edilir; gerçek hesaplara hiçbir istek gitmez.

```bash
pip install playwright            # bir kez
npm i --no-save axe-core          # erişilebilirlik senaryosu için (isteğe bağlı)
AXE_JS=node_modules/axe-core/axe.min.js testler/e2e/calistir.sh      # hepsi
testler/e2e/calistir.sh pos_klavye                                    # tek senaryo
```
Chrome/Chromium yolu farklıysa `CHROME=/yol/chrome` verin. 8080 ve 9444 portları boş olmalı.

| Senaryo | Ne denetlenir |
|---|---|
| `pos_klavye` | Sanal Türkçe klavye, metre numara kutusu (cm), para üstü, okuyucunun başka kutudan yakalanması |
| `siparis_masasi` | Trendyol siparişi → uyarı kartı → toplu paketleme → toplu kargo |
| `musteri_sayfalari` | QR kayıt formu denetimi, uzaktan imza (yeniden çizim, boyut), imza bağlantısı iptali |
| `kumas_studyosu` | 4 adımlı akış, önce/sonra kaydırıcısı, geri al |
| `toptan_cari` | Özdilek Damgacı: 100.000 ₺ alış → 35.000 ₺ toptan satış → rol her_ikisi → mahsup → 65.000 ₺ net borç → EFT/nakit/çek ödemeleri, mükerrer fatura, stok ve kasa |
| `toptan_iptal` | Grup fiyatı, kısmi sevk rezervi, satış iptali, çek cirosu ve iptali, alış faturası iptali, nakit tahsilat iptali |
| `akilli_arama` | Kasada eş anlamlı/yazım hatası, öneri, Ctrl+K, eş anlamlı ekleme, sahte Meilisearch ile "Akıllı arama", düşünce yerel motora geçiş |
| `sesli_komut` | Mikrofon → sahte whisper.cpp → onay çubuğu → sepet (adet ve cm), arama niyeti, iptal, not alanına dikte |
| `gorsel_araclar` | Tesseract ile internetsiz fatura okuma (önizleme, güven, kuruş/cm, onaysız yazma yok), U²-Netp ile kumaş arka planı kaldırma (ilerleme, 1600 px sınırı, geri al), axe. `web/vendor` gerekir (`node scripts/vendor.js`) |
| `paket_sihirbazi` | Yönetici şablonu arayüzden kurar (kuruş/cm, baz puan indirim) → 4 adım → sepet (yalnızca stoktakiler, indirim yalnızca onlara) ve çeyiz listesi; stoksuz kalem ön siparişe; axe |
| `hatirlatma` | Kuyruk KVKK’ya göre üretilir (telefon yazılmaz) → tek/toplu onay → zamanı gelenler sahte Meta’ya WhatsApp şablonuyla gider; erken/iptal/onayı geri çekilen gitmez; ayarlar; axe |
| `a4_fis` | Perakende satış sonrası ve toptan faturada A4 fiş (metre/fiyat/KDV/imza, maliyet yok), faturalandırınca otomatik açılma ve ayarı, PDF sayfa çizimi (A4, çok sayfa), axe |
| `coklu_dikim` | Ayarlar › Dikim ücretleri (kuruş, özel ölçü varsayılanı) → üç ürün aynı siparişte (ekle, başka ürün diktir), kalem çıkarma, satışa geçiş; axe |
| `sifirla` | Verileri sıfırla: yedek kutusu ve SIFIRLA onayı şartı; yalnızca hareketler (kartlar kalır) ve her şey; ayarlar ve dikim ücretleri korunur; axe |
| `musteri_once` | Önce müşteri: satışta perakende seçeneği, ölçüye dikim/taksitte kayıtlı müşteri zorunlu; yeni kayıtta telefon ve aydınlatma onayı zorunlu; tablet (kiosk) kaydı ve işleme kaldığı yerden devam; aynı telefon tekrar açılmaz; axe |
| `online_magaza` | Online mağaza 2.0 + piyasa fiyatı: siteye çıkarma (metin, kısa adres, site fiyatı), metre ürün ve güvenlik stoğu, SEO (ürün sayfası JSON-LD, site haritası, robots), "Ayırt, mağazadan al" (KVKK zorunlu, stok rezervi, müşteri kaydı), kodla satışa alma → teslim, piyasa araştırması (sahte Anthropic web_search) → tek tuşla fiyat ve geri alma |
| `excel_yeni_urun` | Excel/CSV alış listesinden yeni ürün + mal kabul (Modül 60): uydurma 128 satırlık liste, Adet/Kategori sütunları, maliyet, stok hareketi, %50 kâr ve 10 TL yuvarlamalı fiyat; aynı listeyi alış faturası olarak girince tedarikçiye borç yazılır, stok ikinci kez eklenmez |
| `fatura_firma` | Fatura okumada tedarikçiyi baştan seçme (Modül 61): firma listesi, yeni firma açma, son seçimin hatırlanması |
| `fatura_devam` | Faturadan stoğa alma bağlantı kesilince yarıda kalır; “Kaldığı yerden devam et” ile tamamlanır, ürün ve stok hareketi iki kez yazılmaz |
| `finans_cari_mobil` | Telefonda Finans sekmeleri üst üste binmez; Toptancı cari, alış faturalarından doğan borcu gösterir |
| `personel_gorunumu` | Yönetici “Personel gözüyle bak”: maliyet ve yönetici bölümleri gizlenir; “Yöneticiye dön” geri getirir |
| `personel_qr` | QR ile personel kaydı: davet QR, çalışan telefondan hesap açar (onay bekler), tek kullanımlık davet, rolü baştan verme, yeni hesapla giriş |
| `personel_telefon` | Telefonla kayıt: QR'dan cep numarasıyla hesap, 05../5../+90.. yazımlarıyla giriş, aynı numara ikinci kez açılamaz, sabit hat reddi, yönetici numarayla hesap açar, listede 0532 111 22 33 biçimi |
| `kullanislik` | Bölüm gizleme/geri açma, gruplu Daha menüsü, seçilebilir alt çubuk, satışta katlanan araçlar, ürün süzgeçleri, tedarikçi kartı, Özet toptancı borcu (telefon boyutu) |
| `piyasa_toplu` | Toplu piyasa araştırması: bütün ürünler sırayla araştırılır (429’da yeniden dener), süzgeçler, maliyetin altı seçilemez, seçilenler 10 TL’ye yukarı güncellenir, pricelog + denetim |
| `urun_foto` | Ürün fotoğrafları: eksik uyarısı, internette bul (http/görsel olmayan aday atılır), onaysız siteye gitmez, seçilen aday ürün fotoğrafı olur, galeriden ekleme, denetim kaydı |
| `foto_studyo` | Fotoğraf stüdyosu: sahip Gemini anahtarını girer (maskeli, denetim kaydında anahtar yok), iyileştirme + 5 açı, seçilenler galeriye, galeri istemciye eşitlenmez, site açıları ve yapay zekâ notunu gösterir, oturumsuz istek reddedilir |
| `site_vitrin` | İnternet sitesi vitrini (perde hesaplayıcı 300 cm → 6,5 m, ürün akışı feed.xml maliyetsiz): karşılama + güven şeridi, WhatsApp, Türkçe harf duyarsız arama, sıralama, stokta süzgeci, favoriler, adet seçimi, paylaşılabilir ürün adresi, benzer ürünler, son baktıklarınız |
| `gemini_saglayici` | Yapay zekâ sağlayıcısı Gemini: anahtar kartı (Anthropic kutusuna Google anahtarı yazılamaz), durum, asistan, fatura görsel okuma, piyasa fiyatı ve fotoğraf bulma Gemini + Google Arama ile; Anthropic’e istek gitmez |
| `erisilebilirlik` | 15 ekran × (açık/masaüstü, koyu/telefon) axe WCAG 2.1 AA + yatay taşma |

## Nasıl çalışır
- `calistir.sh` arayüzü derler, `web/` klasörünün **kopyasına** test kancası (`window.__x`) ekler ve CSP hash'ini kopya için yeniden hesaplar (`kanca.py`). Depodaki derleme çıktısı değişmez.
- Her senaryo boş veriyle başlar (ilk kurulum + gerekirse örnek veri).
- Günlükler: senaryo sonunda yazılan geçici klasör (`sunucu.log`, `sahte.log`).

## Yeni senaryo eklemek
`senaryolar/ad.py` dosyası açın, `from ortak import *` yazın; `kurulum(pg)`, `api(pg, yol, gövde)` ve `bekle(koşul, mesaj)` yardımcılarını kullanın, sonunda `calistir(senaryo)` çağırın.

## Henüz yapılmadı (öneri)
- GitHub Actions'ta ayrı bir iş olarak çalıştırma (Linux + Chrome hazır; ~4 dakika).
- Rol senaryoları: personel (maliyet görünmez, kredi limiti PIN onayı) ve terzi (telefon görünmez) hesaplarıyla giriş.
