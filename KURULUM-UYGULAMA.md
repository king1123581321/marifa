# MARİFA 2.0 – Windows, Mac, Android ve iPhone uygulaması

MARİFA artık kurulabilir bir uygulamadır. Kurulum dosyalarını GitHub sizin için ücretsiz üretir; her yeni sürümde bilgisayarlar, telefonlar ve bulut sunucusu önce yedek alır, sonra güncellenir.

## Yapı (tek bakışta)

| Parça | Ne yapar |
|---|---|
| **Windows / Mac uygulaması** (Electron) | "Mağaza bilgisayarı" seçilirse verileri kendisinde tutar, internetsiz çalışır, telefonlar Wi-Fi ile bağlanır, bulut sunucusuyla eşitlenir. "Ek bilgisayar" seçilirse sunucuya bağlanır. |
| **Android uygulaması** (Capacitor, .apk) | Bulut sunucusuna ya da mağaza bilgisayarına bağlanır. Kamera ile barkod, yedeği telefona kaydetme, yeni sürüm bildirimi. |
| **iPhone / iPad** | Apple Developer hesabı (yıllık ücretli) eklenirse TestFlight/App Store'a otomatik gider. Hesap yoksa: Safari'de bulut adresini açıp **Paylaş › Ana Ekrana Ekle**. |
| **Bulut sunucusu** (Oracle) | Her gece 04:00'te yeni sürüm denetler; yedek alır, günceller, açılmazsa eski sürüme döner. |

Programlama dili: **JavaScript (Node.js)** – tek kod hem sunucuda, hem masaüstünde, hem telefonda çalışır; ek kurulum istemez.

## 1. GitHub'ı bir kez hazırlayın (yaklaşık 15 dakika)

1. github.com'da ücretsiz hesap açın.
2. **Gizli** bir depo oluşturun: `marifa` → bu paketin tüm dosyalarını yükleyin (Add file › Upload files; `.github` klasörü de dahil).
3. **Herkese açık** ikinci bir depo oluşturun: `marifa-surumler` (yalnızca kurulum dosyaları burada durur, kaynak kod gizli kalır; uygulamalar güncellemeyi buradan indirir).
4. Profil › Settings › Developer settings › **Fine-grained token**: yalnızca `marifa-surumler` deposu için *Contents: Read and write* izni verin, oluşan anahtarı kopyalayın.
5. `marifa` deposu › Settings › Secrets and variables › Actions:
   - **Secrets** › `RELEASE_TOKEN` = 4. adımdaki anahtar
   - **Variables** › `RELEASE_REPO` = `kullaniciadiniz/marifa-surumler`

## 2. Sürüm yayınlama

`marifa` deposu › **Actions › Surum › Run workflow** › sürüm: `v2.0.0` › Run.
Yaklaşık 20 dakika sonra `marifa-surumler` › Releases sayfasında şunlar olur:

- `MARİFA-Setup-2.0.0.exe` – Windows
- `MARİFA-2.0.0-universal.dmg` – Mac
- `MARIFA-2.0.0-android.apk` – Android
- `marifa-sunucu.tgz` – bulut sunucusu

Sonraki her sürümde numarayı büyütün (`v2.0.1`, `v2.1.0` …).

### Android imza anahtarı (ilk sürümde bir kez)
İlk derlemede anahtar yoksa geçici anahtar üretilir ve Actions sayfasında **android-imza-anahtari** dosyası olarak 3 gün durur. İndirin, güvenli yerde saklayın ve şu sırları ekleyin:
`ANDROID_KEYSTORE_B64` (marifa.jks dosyasının base64 hâli; Windows'ta `certutil -encode marifa.jks x.txt`, başı-sonu satırları silinir), `ANDROID_KEYSTORE_PASS`, `ANDROID_KEY_ALIAS`.
**Bu anahtar kaybolursa telefonlardaki uygulama güncellenemez, silip yeniden kurmak gerekir.**

## 3. Kurulum

**Mağaza bilgisayarı (Windows):** .exe'yi çalıştırın › "Mağaza bilgisayarı" › Başla. İlk açılışta kurulum kodu ile sahip hesabı oluşturulur. Windows SmartScreen uyarısında *Ek bilgi › Yine de çalıştır* (imza sertifikası alınana kadar görünür).
Yapay zekâ için ayrıca Ollama kurulumu: önceki `MARIFA_Bulut_ve_Magaza` paketindeki `kur.bat` gibi.

**Bulut bağlantısı:** Ayarlar › Yedek ve güncelleme › **Bulut sunucusu › Bağla** › bulut kurulumunun verdiği adres ve eşitleme anahtarı › uygulamayı yeniden başlatın.

**Mac:** .dmg'yi açıp uygulamayı Uygulamalar'a sürükleyin; ilk açılışta sağ tık › Aç. *Not:* Mac'te otomatik güncelleme için Apple Developer imzası gerekir; imzasız sürümde yeni .dmg'yi elle kurarsınız (veriler korunur).

**Android:** .apk'yi telefona indirip açın (bilinmeyen kaynaklara izin). Adres olarak bulut adresi ya da bilgisayardaki simge › *Telefon bağlantı adresleri* ekranındaki adres (ör. `https://192.168.1.20:8443`). Mağaza bilgisayarının sertifikası ilk bağlantıda kaydedilir; sonra yalnızca o bilgisayara güvenilir.

**Bulut sunucusu:** Yeni kurulumlarda `MARIFA_REPO=kullaniciadiniz/marifa-surumler` ile `sunucu-kur.sh` çalıştırılır. Var olan sunucuda bir kez:
```
echo kullaniciadiniz/marifa-surumler | sudo tee /opt/marifa/surum-deposu
```
ve yeni `sunucu-kur.sh` ile kurulumu tekrarlayın (veriler korunur).

## 4. Yedek ve güncelleme nasıl çalışır

1. Ayarlar › **Yedek ve güncelleme** › otomatik yedek şifresi (en az 10 karakter, harf+rakam). **Bu şifre olmadan yedek açılamaz; kâğıda yazıp saklayın.**
2. **Google Drive'a bağla:** Google Cloud Console › yeni proje › *Google Drive API*'yi etkinleştirin › OAuth izin ekranı (Harici, kendi e-postanızı test kullanıcısı ekleyin) › Kimlik bilgileri › *OAuth istemci kimliği* › tür **TV ve Sınırlı Giriş cihazları** › kimlik ve gizli anahtarı MARİFA'ya yazın › ekranda çıkan kodu google.com/device adresine girin. Yedekler Drive'da "MARİFA Yedekler" klasörüne gider (son 30 tutulur).
3. Her gün otomatik şifreli yedek: sunucuda/bilgisayarda son 60, Drive'da son 30.
4. Yeni sürüm gelince: **önce yedek** (bilgisayar: Belgeler › MARIFA Yedekler + Drive; telefon: Belgeler › MARIFA) › güncelleme › açılışta veriler sayılır › **eksik varsa yedek kendiliğinden geri yüklenir.** Güncellemeden sonra yapılan yeni satışların üzerine yazılmaz; yalnızca kaybolan kayıtlar geri gelir.

## 5. Personel ekranları ve bölüm asistanları

- Ayarlar › **Personel ekranları:** her bölümü, satış ekranındaki her düğmeyi (taksit, indirim, beklet, kısayollar…) tüm personel için ya da kişi bazında açıp kapatın.
- Ayarlar › **Bölüm asistanları:** her bölümün kendi yapay zekâsı vardır (Satış, Tahsilat, Stok, Finans, Perde, Atölye, Pazarlama…). Her birini açıp kapatabilir, "mağazamıza özel bilgiler" kutusuyla eğitebilirsiniz. Özet ekranında asistanların günlük görevleri listelenir. Personelin asistanı maliyet, kâr ve telefon numarası görmez.

## Bilinen sınırlar
- Kurulum dosyaları GitHub'da üretilir; ilk sürümde Actions kayıtlarına bakıp hata varsa bana gönderin.
- Windows imza sertifikası (yıllık ücretli) olmadan SmartScreen uyarısı çıkar; uygulama yine çalışır.
- iPhone'a App Store dışından uygulama kurulamaz: Apple Developer hesabı ya da Ana Ekrana Ekle yöntemi.
