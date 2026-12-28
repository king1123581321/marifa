# MARİFA – geliştirme kuralları (Claude Code + Ruflo)

MARİFA; ev tekstili, züccaciye ve bebe giyim mağazası (Arnavutköy/İstanbul) için mağaza yönetim uygulamasıdır.
Sahibi Yasir. **Kullanıcıyla her zaman Türkçe, kısa ve telefondan okunur biçimde konuş.**

## Yapı
| Klasör | İçerik |
|---|---|
| `kaynak/moduller/` | Arayüz modülleri: `lib.js`, `app.js` … `app45.js` (+ yeni modüller; 37 çakışma/kilit, 38 tasarım dili ve tema, 39 menü/Ayarlar Merkezi/Ctrl+K, 40 POS + sanal klavye, 41 sipariş masası/Excel eşleme/mesaj sayacı/imza iptali, 42 sekmeli ürün formu/perde çizimi/atölye panosu/etiket denetimi, 43 özet göstergeleri/teklif-kapora-satış/kredi limiti PIN onayı/ekstre paylaşımı, 44 denetim süzgeci/kilit ve kullanıcı değiştirme/şifre gücü/personel profilleri/yedek doğrulama/kurulum listesi, 45 kumaş stüdyosu adımları/önce-sonra/geri al, 46 Toptan ve cari: firma kartı, alış/iade faturası, toptan satış-sevk-fatura, ödeme/tahsilat/çek/ciro, mahsuplaşma; hesap çekirdeği `cari.js` (saf, birim testli), 47 akıllı arama (motor `server/arama.js` hem sunucuda hem pakette), 48 sesli komut/not (whisper.cpp; metin önce onaya gelir, ses saklanmaz; terzi yalnızca `wjobs.tnot`), 49 çevrimdışı görsel araçlar: Tesseract OCR (ayrıştırıcı `ocr-ayris.js`, saf, birim testli; sonuç önizleme+güven+kuruş/cm onayından geçer, doğrudan yazmaz) ve U²-Netp arka plan kaldırma (onnxruntime-web); dosyalar `web/vendor/{tesseract,ort,modeller}`, `scripts/vendor.js` indirir, mobil pakete girmez), 50 çeyiz/bebek paket sihirbazı (çekirdek `paket.js` saf, birim testli; şablon `bundles`, aktarım sepete/teklife/çeyize/ön siparişe, satış yine kasada onaylanır), 51 onaylı bakım/beden geçişi/mevsimsel yenileme hatırlatmaları (çekirdek `server/bakim-cekirdek.js` hem sunucuda hem pakette; kuyruk `care_reminders`; mesaj onaysız gitmez, KVKK gönderim anında yeniden denetlenir), 52 A4 fiş (perakende ve toptan; bilgisayarda yazıcı penceresi, telefonda/claude.ai sayfasında PDF; maliyet yazılmaz), 53 ölçüye dikimde tek siparişte çok ürün + Ayarlar › Dikim ücretleri (ölçü başı `presets.sew`, özel ölçü `settings.sewCat`), 54 deneme verilerini sıfırla (yalnızca sahip; SIFIRLA onayı; ayarlar/ölçüler/denetim korunur), 55 telefon alt menüsü Satış · Sipariş (teklif/ön sipariş + ölçüye dikim kısayolu) · Fiyat gör · Müşteriler · Daha; açılış ekranı Satış), 56 Fiyat gör ekranında kamerayla okutma ve barkod numarası yazma), 57 önce müşteri: satış/sipariş öncesi müşteri seçimi (sipariş, taksit ve dikimde kayıtlı müşteri zorunlu; kısa satışta perakende), yeni kayıtta ad soyad + cep telefonu + aydınlatma onayı zorunlu, WA/kampanya isteğe bağlı; personel/tablet (kiosk)/QR ile kayıt, kayıt bitince işlem kaldığı yerden sürer), 58 yapay zekâ destekli online mağaza (çekirdek `server/vitrin-cekirdek.js`; vitrin asistanı metni, onaylı örnekler `ai_ornekler`; siteye çıkarma yalnızca sahip/yönetici; metre ürün sitede; "Ayırt, mağazadan al" `online` tip `ayirt`, stok rezervi; SEO), 59 piyasa fiyatı (yalnızca sahip/yönetici; `piyasa`; internetten araştırma `server/piyasa.js`/Claude sayfasında webSearch; tek tuşla mağaza+site fiyatı, pricelog+audit, geri al), 60 Excel/CSV listesinden yeni ürün + mal kabul (Adet/Kategori sütunları; yalnızca sahip/yönetici; maliyet costs'a, stok "Mal kabul" hareketiyle; aynı liste alış faturası olarak da girilir, Excel'den girilmiş stok yinelenmez), 61 fatura okumada tedarikçi baştan seçilir (TOP_OKU; yeni firma açılabilir), 62 "Personel gözüyle bak" (yalnızca yönetici; yalnızca görünüm, yönetici kayıtları ekrandan çekilir, çıkışta sayfa yenilenir), 63 kullanışlılık: bölüm gizleme `settings.main.gizli` (yalnızca görünüm, veri silinmez), gruplu Daha menüsü, seçilebilir alt çubuk `settings.main.altNav`, satışta katlanan araçlar, ürün süzgeçleri ve tek ekleme düğmesi, tedarikçi kartı sadeleşmesi, Özet'te toptancı borcu, 64 toplu piyasa araştırması (`#piyasa`, yalnızca sahip/yönetici; sırayla 2 eşzamanlı, dakikada en çok 5, hata/429'da yeniden dener; `settings.main.piyasaArka` açıkken dakikada bir ürün; maliyetin altına inen fiyat seçilemez; seçilenler tek pricelog + audit; yeni ürün araştırmaları kuyrukla 15 sn'de bir), 65 ürün fotoğrafları (`#fotolar`; eksik fotoğraf Özet uyarısı; çek/galeriden herkes; internette bul yalnızca sahip/yönetici: sunucuda `server/foto.js` adayları indirir — yalnızca https, özel ağ adresi yasak, en çok 4 MB, jpeg/png/webp — claude.ai sayfasında yalnızca sayfa bağlantısı; adaylar `photos/aday-<pid>` onay bekler, onaylanan `photos/<pid>` olur ve site oradan okur; yeni ürün `settings.main.fotoOto` (varsayılan açık) ve `fotoArka` ile kuyrukta), 67 satış ekranı düzeni `app50.js` (yalnızca görünüm: sepet Ürün ekle altında, bilgisayarda tek satır araçlar + ⋯ Diğer, yapışkan ödeme), 66 fotoğraf stüdyosu (yalnızca sahip/yönetici, yalnızca sunucuya bağlı sürüm: Google Gemini görüntü modeliyle ayrıntıyı koruyarak iyileştirme + 5 açı; sonuçlar önizlenir, seçilenler onayla `galeri/<pid>` — yalnızca sunucu okur/yazar, istemcilere eşitlenmez; site yüksek kalite ana fotoğrafı ve açıları “yapay zekâ ile oluşturulmuştur” notuyla sunar; anahtarlar `server/studyo.js` › `veri/anahtarlar.json` 600, yalnızca sahip, maskeli). Veri şemaları: `kaynak/sema.js` (JSDoc), `fb.js` (çok kullanıcılı katman), `*head.html` |
| `kaynak/yerel/` | Yerel/bulut sunucuya bağlanan katman (`yerel.js`, `yerel-sdk.js`) |
| `kaynak/firebase/` | Firebase sürümü: `firestore.rules`, `functions/index.js`, vitrin/fiyat sayfaları |
| `server/` | Node.js sunucusu (bağımlılıksız): `server.js`, `kurallar.js` (rol/yetki kuralları), `stok.js` (ortak stok hesabı), `tarih.js` (TR saati, Trendyol tarihi), `esitleme.js` (bulut↔mağaza), `yedek.js` (şifreli yedek, Drive, güncelleme), `araclar.js` (TCMB, Trendyol), `basvuru.js` (müşteri QR öz-kayıt), `katil.js` (QR ile personel kaydı: yönetici daveti, tek kullanımlık 30 dk, varsayılan “Onay bekliyor”; sayfa `kaynak/yerel/personel.html`), `sms.js` (Netgsm), `online.js` (internet sitesi, iyzico, Trendyol siparişleri, bildirimler; `/feed.xml` Google/Meta ürün akışı — maliyet yazılmaz; site arayüzü `kaynak/yerel/site.js`: vitrin, favoriler, sıralama, perde kumaş hesaplayıcı cm tam sayı, karanlık mod), `okut.js` (telefonla barkod okutma), `foto.js` (ürün fotoğrafı bulma, yalnızca yönetici; SSRF korumalı indirme), `studyo.js` (yapay zekâ anahtarları — yalnızca sahip — ve fotoğraf stüdyosu/galeri, Gemini), `gemini.js` (Gemini metin/görsel istemcisi; Ayarlar'dan sağlayıcı seçimi `aiSaglayici`: fatura okuma, asistan, piyasa ve fotoğraf bulma Anthropic ya da Gemini+Google Arama ile), `arama.js` (yerel akıllı arama motoru), `ai_satis.js` (yapay zekâ satış eklentisi: arama, Meilisearch, ses; ayar/sır `veri/ai_satis.json` 600), `bakim.js` (hatırlatma kuyruğu üretimi ve onaylı toplu gönderim; WhatsApp `online.js` hesabıyla, yoksa Netgsm; `bakim` kilidiyle tek sunucuda) |
| `electron/` | Windows/Mac uygulaması |
| `scripts/` | `derle.py` (arayüzü derler), `mobil-hazirla.js`, `android-yama.js`, `surum.js`, `vendor.js` |
| `web/` | **Derleme çıktısı – elle düzenleme.** `python3 scripts/derle.py` üretir |
| `sunucu/`, `magaza/` | Bulut (Oracle) ve mağaza bilgisayarı kurulum betikleri |

## Çalışma kuralları
1. Arayüz değişikliği = yeni modül `kaynak/moduller/appNN.js` (var olan işlevleri sarmalayarak: `const eski=V.satis; V.satis=()=>eski()+…`). Yeni modülü `scripts/derle.py` içindeki `SIRA` listesinin sonuna ekle.
2. Her değişiklikten sonra: `python3 scripts/derle.py` (sözdizimi denetimi dahil) ve `node scripts/kontrol.js` (sözdizimi + `testler/birim` birim testleri; yalnızca sözdizimi için `--hizli`).
   Arayüzü etkileyen büyük değişikliklerde uçtan uca testleri de çalıştır: `testler/e2e/calistir.sh` (Playwright; ayrıntı `testler/e2e/README.md`).
3. Yeni veri koleksiyonu eklersen kuralları **üç yerde** tanımla: `server/kurallar.js` (canRead/canWrite; personelin günlük okuyup yazdığı koleksiyonlar `DAILY_C` yetki grubundadır), `kaynak/firebase/firestore.rules` ve `testler/birim/roller.test.js`. Yedek her zaman tüm veriyi alır (`db.json`); ayrı bir yedek listesi yoktur.
   Toptan & cari koleksiyonları: `firms` (personel okur, yönetici yazar), `pur_invoices` ve `cari_hareket` (ADMIN_C), `wh_orders` (personel yalnızca taslak; fiyat grup fiyatının altına inemez). Bakiye saklanmaz, `CARI.bakiye()` ile türetilir.
   Hatırlatma kuyruğu: `care_reminders` (ADMIN_C; telefon yazılmaz; durum bekliyor→onaylandi→gonderildi|iptal; otomatik gönderim varsayılan kapalı).
   Online mağaza: `ai_ornekler` ve `piyasa` ADMIN_C; ürünlerde `web`, `webPriceK`, `webBilgi.durum='yayinda'` yalnızca sahip/yönetici değiştirir. Ayırtma rezervi `stok.js` + `calc()` içinde.
   Paket şablonları: `bundles` (personel okur, yalnızca yönetici yazar; kuruş/cm tam sayı, maliyet alanı yasak).
   Stok hesabını değiştirirsen `server/stok.js` ile istemcideki `calc()` birlikte değişir; `testler/birim/stok.test.js` ikisinin eşitliğini denetler.
4. Sürüm çıkarmak: `surum.txt` numarasını büyüt (2.0.1 gibi), commit + push. GitHub Actions Windows/Mac/Android/sunucu paketlerini üretir. Etiket (tag) göndermek gerekmez.
5. `main` dalına doğrudan büyük değişiklik gönderme: dal aç, test et, sonra birleştir.

## Değişmez güvenlik kuralları
- Roller: sahip, yönetici, personel, terzi, müşteri ekranı. **Personel maliyet/kâr görmez; terzi telefon görmez, fiyatı yalnızca sahip Ayarlar'da "Terzi fiyatları görebilsin"i açarsa görür.** Bu kural arayüzde, sunucu kurallarında ve yapay zekâ özetlerinde (`digest`) birlikte korunur.
- Tutarlar **kuruş** (tam sayı), metre ürünler **cm**. Para hesabında ondalık sayı kullanma.
- Kişisel veri: pazarlama için KVKK onayı şart; telefon numarası yapay zekâya gönderilmez (M1.. takma adları).
- Kritik işlemler (silme, fiyat toplu değişim, yedek geri yükleme, kullanıcı rolü) yalnızca sahip/yönetici ve denetim kaydına (`audit`) yazılır.
- İçerik güvenliği (CSP) satır içi betikleri hash ile izinler; `derle.py` hash'leri kendisi üretir. `eval`, dış CDN eklemeden önce sor.
- Sırları (API anahtarı, şifre, `ANDROID_IMZA_SIFRE`) asla depoya yazma; depo herkese açıktır.

## Ajan ekibi (`.claude/agents/`)
| Ajan | Görevi |
|---|---|
| `marifa-mimar` | İşi parçalara böler, doğru ajana dağıtır, sonucu birleştirir |
| `marifa-satis` | Satış ekranı, kasa, taksit, sözleşme, indirim, kampanya |
| `marifa-stok` | Ürün/varyant, kumaş-top, perde, atölye, etiket, sayım |
| `marifa-musteri` | Müşteri, vade/tahsilat, ihtar, kefil, KVKK, cari ekstre |
| `marifa-sunucu` | `server/`, eşitleme, yedek, bulut kurulumu, Oracle |
| `marifa-surum` | Electron, Capacitor, GitHub Actions, imza, güncelleme |
| `marifa-guvenlik` | Her değişikliği rol/izin/CSP/KVKK açısından denetler (yalnızca okur) |
| `marifa-test` | Playwright ile tarayıcı testleri, gerileme denetimi |
| `marifa-muadil` | Rakip POS/mağaza programlarını inceler, özellik önerir |

Ruflo ile çok ajanlı çalışma örneği:
> "Ruflo sürüsüyle: marifa-mimar planlasın, marifa-satis ve marifa-musteri 'taksitte otomatik SMS hatırlatma' özelliğini yazsın, marifa-guvenlik ve marifa-test denetlesin."

## Ruflo notları
- Kurulum: `magaza/ruflo-kur.bat` (Windows) ya da `claude plugin install ruflo-core@ruflo --marketplace ruvnet/ruflo`. MCP sunucusu `.mcp.json` içinde tanımlı.
- `npx ruflo init` bu dosyayı ve `.claude/` klasörünü değiştirebilir; çalıştırmadan önce yedek al, sonra farkları geri birleştir.
- Ağ, harcama ve silme işlemleri her zaman kullanıcı onayıyla yapılır.
