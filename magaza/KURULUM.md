# MARİFA – kurulum

İki parça var; ikisi de aynı programdır:

| | Nerede | Ne işe yarar |
|---|---|---|
| **Bulut sunucu** | Kiraladığınız sunucu (VDS) | Her yerden erişim: `https://...` adresi. Siz dışarıdayken telefondan bakarsınız |
| **Mağaza bilgisayarı** | Dükkândaki Windows bilgisayar | Mağazadaki cihazlar buna bağlanır. **İnternet kesilse de satış, barkod, kasa çalışır.** İnternet gelince değişiklikler buluta kendiliğinden gönderilir. Yapay zekâ okuması da bu bilgisayarda yapılır |

Önce mağaza bilgisayarını kurun (aşağıdaki "Mağaza bilgisayarı" bölümü), sonra bulut sunucusunu.

---

## Bulut sunucusu

### 1. Sunucu kiralayın

- **İşletim sistemi:** Ubuntu 24.04 (ya da 22.04, Debian 12)
- **Boyut:** Yalnızca uygulama için 2 çekirdek, 4 GB RAM, 40 GB disk yeter. Sunucuda yapay zekâ da çalışacaksa **4 çekirdek, 8 GB RAM, 60 GB disk** (16 GB RAM varsa daha doğru model kurulur)
- **Konum:** Türkiye lokasyonlu bir sunucu seçerseniz müşteri verisi yurt dışına çıkmaz; KVKK açısından en kolayı budur
- Kiralayınca firma size **IP adresi** ve **root şifresi** gönderir

### Oracle Cloud kullanıyorsanız (1. adımın yerine)

1. Önce bu bilgisayarda **`bulut-kur.bat`**'ı açın ve **1) Oracle Cloud**'u seçin. SSH anahtarınız panoya kopyalanır. Pencereyi kapatmayın.
2. Oracle konsolunda **Compute › Instances › Create instance**:
   - **Name:** `marifa`
   - **Image:** Canonical Ubuntu 24.04 (Minimal olmayan)
   - **Shape:** Ampere › `VM.Standard.A1.Flex`
     - Ücretsiz hesapta **2 OCPU, 12 GB RAM**.
     - Kullandıkça öde (PAYG) hesabında **4 OCPU, 24 GB RAM**.
     - İkisi de ücretsiz kotanın içinde.
   - **Networking:** Yeni VCN ve public subnet. "Assign a public IPv4 address" açık olsun.
   - **Add SSH keys › Paste public keys:** Ctrl+V ile anahtarı yapıştırın.
   - **Boot volume:** 100 GB (ücretsiz kota toplam 200 GB).
   - **Create**'e basın. "Out of capacity" hatası alırsanız başka bir Availability Domain seçin ya da birkaç saat sonra tekrar deneyin.
3. Sunucu **Running** olunca **Instance details › Primary VNIC › Subnet › Security Lists › Default Security List › Add Ingress Rules** bölümüne gidip iki kural ekleyin:
   - Source CIDR `0.0.0.0/0`, IP Protocol TCP, Destination Port `80`
   - Source CIDR `0.0.0.0/0`, IP Protocol TCP, Destination Port `443`
4. Instance sayfasındaki **Public IP address**'i `bulut-kur.bat` penceresine yazın ve devam edin. Şifre sorulmaz.

Oracle'a özel notlar:

- **Ücretsiz hesapta boşta kalan sunucu kapatılabilir.** Oracle, bir hafta boyunca işlemci, ağ ve bellek kullanımı düşük kalan ücretsiz sunucuları geri alabiliyor.
  - MARİFA, sunucudaki yapay zekâ modelini sürekli bellekte tutar. Bu bellek kullanımı sunucunun "boşta" sayılmasını önlemeye yardım eder.
  - Kesin çözüm, hesabı **Pay As You Go**'ya yükseltmektir. Ücretsiz kota içinde kaldığınız sürece ücret çıkmaz.
- **Bölge:** Ücretsiz sunucu, hesabınızın ana bölgesinde (home region) açılır. Bu bölge Türkiye dışındaysa müşteri verileriniz yurt dışında durur. KVKK yükümlülükleri için bir hukukçuya danışın.
- Sunucu içindeki Oracle güvenlik duvarı ayarını kurulum programı kendisi yapar. Konsoldaki "Security List" ayarını (3. adım) ise sizin yapmanız gerekir.

### 2. Tek tıkla kurun

1. Mağaza bilgisayarında bu klasördeki **`bulut-kur.bat`**'a çift tıklayın, sunucu türünü seçin.
2. Sunucunun IP adresini yazın. Alan adınız yoksa Enter'a basın; ücretsiz bir adres kullanılır (ör. `https://85-10-20-30.sslip.io`).
3. Root şifresi iki kez sorulur. Yazarken ekranda görünmez; bu normaldir.
4. 3–6 dakika bekleyin. Program şunları yapar:
   - Sunucuyu günceller, MARİFA'yı kurar.
   - Ücretsiz HTTPS sertifikasını otomatik alır ve yeniler.
   - Güvenlik duvarını açar: yalnızca 22, 80 ve 443 portları açık kalır.
   - Saldırı engellemeyi (fail2ban) ve otomatik güvenlik güncellemelerini açar.
   - SSH girişini yalnızca bu bilgisayardaki anahtara açar; şifreyle giriş kapanır.
5. Sonunda **adres**, **ilk kurulum kodu** ve **eşitleme anahtarı** gösterilir. Bunlar `bulut-bilgileri.txt` dosyasına da kaydedilir; kimseyle paylaşmayın.
6. "Bu bilgisayar mağazadaki MARİFA bilgisayarı mı?" sorusuna **E** deyin. Mağaza bilgisayarı buluta bağlanır.
7. Açılan adreste ilk kurulum kodunu, e-postanızı ve şifrenizi girin.

Program güncellemesi için `bulut-kur.bat`'ı yeniden çalıştırın. Veriler korunur.

### Hangi cihaz hangi adresi kullanır?

- **Mağazadaki telefon, tablet ve kasa:** mağaza bilgisayarının adresi (`https://192.168.x.x:8443`). İnternet kesilse de çalışır.
- **Siz dışarıdayken:** bulut adresi.

### İnternet kesilince ne olur?

- Mağaza çalışmaya devam eder. Sağ üstte "İnternet yok · yerelde (N bekliyor)" yazar.
- Bu sırada açılan satışlar `MRF-2026-M0001` gibi ayrı numara alır, böylece buluttaki numaralarla karışmaz.
- İnternet gelince bekleyen her şey kendiliğinden buluta gider.
- Aynı kayıt o sırada hem mağazada hem dışarıda değiştirildiyse (ör. siz dışarıdan bir ürünün fiyatını değiştirdiniz, mağazada da aynı ürün düzenlendi):
  - mağazadaki hâl geçerli olur;
  - buluttaki hâl kaybolmaz, **Ayarlar › Eşitleme › Çakışmalar** listesine düşer ve bildirim gelir;
  - isterseniz tek tuşla buluttakini geri yüklersiniz.
- Hesap açma, şifre değiştirme ve iki adımlı doğrulama işlemleri **bulut adresinden** yapılır; mağaza bilgisayarına kendiliğinden gelir.

### Yapay zekâ (fatura ve etiket okuma)

Yapay zekâ iki yerde çalışır:

1. **Mağaza bilgisayarı** açıksa okuma orada yapılır. Ekran kartı olduğu için daha hızlıdır.
2. Mağaza bilgisayarı kapalıysa ya da okuyamazsa, **sunucunun kendi modeli** okur.

İkisi de sizin makinelerinizdir; fotoğraf üçüncü bir firmaya gitmez.

`bulut-kur.bat` kurulumda "Sunucuya da yapay zekâ kurulsun mu?" diye sorar. Evet derseniz model, sunucunun belleğine göre seçilir:

| Sunucu RAM | Model | Bir okuma (tahmini) |
|---|---|---|
| 4–6 GB | qwen3-vl 2B | 1–2 dk, basit etiketler için |
| 8–12 GB | qwen3-vl 4B | 1–3 dk, önerilen en düşük |
| 16 GB ve üzeri | qwen3-vl 8B | 2–4 dk, en doğru |

Sunucularda ekran kartı olmadığı için okuma işlemciyle yapılır; mağaza bilgisayarından yavaştır. Faturaları okumak için en az **8 GB RAM**'li sunucu öneririm. Sunucuyu sonradan büyütürseniz `bulut-kur.bat`'ı yeniden çalıştırın; daha büyük model kendiliğinden kurulur.

Durum ekranı: **Ayarlar › Yapay zekâ**.

(İsteğe bağlı) Daha hızlı okuma için Anthropic API anahtarı da kullanılabilir. Okuma başına birkaç kuruş ödenir ve fotoğraflar yurt dışına gider:

1. Sunucuda `/opt/marifa/ayar.json` dosyasına `"anthropicKey":"..."` ekleyin.
2. `systemctl restart marifa` komutunu çalıştırın.

### Yedekler

Veriler iki ayrı yerde durur:

- Bulut sunucusu her gün yedek alır (`/opt/marifa/veri/yedekler`, son 30 gün).
- Mağaza bilgisayarı tüm verinin canlı bir kopyasını tutar ve o da her gün yedek alır.

Sunucu firmanızın "otomatik yedek / snapshot" seçeneğini de açmanızı öneririm.

---

## Mağaza bilgisayarı

Bu sürüm Claude aboneliği, Firebase ya da internet **gerektirmez**. Program ve tüm veriler dükkândaki Windows bilgisayarınızda çalışır. Fatura ve kumaş etiketi okuyan yapay zekâ da bu bilgisayarda çalışır; fotoğraflar dışarı gönderilmez.

- **Bilgisayarda:** masaüstündeki **MARIFA** simgesi.
- **Telefon ve tabletlerde:** aynı Wi‑Fi'ye bağlıyken tarayıcıdan `https://BILGISAYARIN-IP:8443`. Modemin interneti kesilse de Wi‑Fi açık olduğu sürece çalışır.

İnternet yalnızca **bir kez, kurulum sırasında** gerekir (yaklaşık 7 GB indirilir; çoğu yapay zekâ modelidir).

---

## Kurulum (yaklaşık 20–40 dakika)

1. Bu klasörü kalıcı bir yere kopyalayın, örneğin `C:\MARIFA`. Masaüstüne ya da İndirilenler'e koymayın.
2. **`kur.bat`** dosyasına çift tıklayın, "Evet" ile yönetici izni verin.
3. Kurulum sırasıyla şunları yapar:
   1. Node.js'i kurar (MARİFA sunucusunu çalıştıran ücretsiz araç).
   2. Ollama'yı ve yapay zekâ modelini kurar. Model seçimi sorulur:
      - **1 – qwen3-vl:8b-instruct** (6 GB): daha doğru okur, önerilen. Sizin 32 GB RAM'li bilgisayarınızda bir fatura ya da etiket okuması 30–90 saniye sürebilir.
      - **2 – qwen3-vl:4b-instruct** (3 GB): yaklaşık iki kat hızlı, biraz daha az doğru.
      - **3**: yapay zekâyı kurmaz. Barkod, satış ve stok her durumda çalışır.
   3. Barkod, QR ve PDF kitaplıklarını indirir.
   4. Telefonlar için şifreli bağlantı sertifikasını **bu bilgisayarda** oluşturur.
   5. Güvenlik duvarında yalnızca 8443 portunu, yalnızca özel (ev/iş) ağ için açar.
   6. Bilgisayar açılınca MARİFA'nın kendiliğinden başlamasını ayarlar ve masaüstüne kısayol koyar.
4. Uygulama açılınca **İlk kurulum** ekranında mağaza sahibinin e-postasını ve şifresini belirleyin. Bu ekran yalnızca bu bilgisayarda çıkar.

## Eski verilerinizi taşıyın

**Ayarlar › Yedekten geri yükle** › `MARIFA_Yedek_Claude_20261217.json`

Bu dosya Claude içindeki uygulamanın 17 Aralık yedeğidir. O tarihten sonra veri girdiyseniz Claude'daki uygulamadan **Ayarlar › Şifreli yedek indir** ile yeni yedek alıp onu yükleyin.

Yükledikten sonra yedek dosyasını silin; içinde müşteri telefonları var.

## Çalışanlar

**Ayarlar › Kullanıcılar › Hesap aç**: ad, e-posta (gerçek olması gerekmez, ör. `ayse@magaza.local`) ve geçici şifre. Sonra rolünü seçin:

| Rol | Görebildikleri |
|---|---|
| **Yönetici** | Her şey |
| **Personel** | Satış, müşteri, stok, kasa (yalnızca kendi şubesi). Maliyet, kâr, finans **görünmez**; silme ve fiyat değiştirme **yapamaz** |
| **Terzi** | Yalnızca atölye işleri (fiyat, telefon, adres yok) |
| **Müşteri ekranı** | Yalnızca kasa yanı müşteri ekranı |

Bu kısıtlamalar ekranda gizlemekle kalmaz; sunucu da izin vermez.

İşten ayrılan çalışanı **Ayarlar › Hesap güvenliği › Devre dışı bırak** ile kapatın; tüm cihazlardaki oturumu anında kapanır.

## Telefon ve tablet

1. Telefon mağaza Wi‑Fi'sine bağlı olsun.
2. Kurulumun sonunda yazan adresi açın (ör. `https://192.168.1.20:8443`).
3. "Bağlantınız gizli değil" uyarısı çıkar. Bunun nedeni sertifikanın bir şirket yerine sizin bilgisayarınızda üretilmiş olmasıdır. **Gelişmiş › Devam et** deyin. Bağlantı yine şifrelidir.
4. Paylaş menüsünden **Ana ekrana ekle** deyin.

İpucu: Modem ayarlarından bu bilgisayara **sabit IP** (DHCP rezervasyonu) verin; adres hiç değişmez.

## Yedekler

- MARİFA her gün kendiliğinden yedek alır, son 30 günü `veri\yedekler` klasöründe saklar.
- **Haftada bir bu klasörü USB belleğe kopyalayın.** Bilgisayar çalınır ya da bozulursa verileriniz oradan geri gelir.
- Ayrıca **Ayarlar › Şifreli yedek indir** ile şifreli yedek alabilirsiniz.

## Güvenlik

- **Windows hesabınıza şifre koyun.** Ayarlar › Hesaplar › Oturum açma seçenekleri.
- **BitLocker'ı açın** (Windows Pro'da Denetim Masası › BitLocker; Home'da Ayarlar › Gizlilik ve güvenlik › Cihaz şifreleme). Bilgisayar çalınsa bile disk okunamaz.
- Şifreler bilgisayarda düz metin olarak değil, PBKDF2 (310.000 tur) ile özetlenerek saklanır. 5 hatalı girişte hesap giderek uzayan sürelerle kilitlenir.
- **İki adımlı doğrulama:** Ayarlar › Güvenlik › Aç. Google Authenticator internetsiz çalışır. Sahip ve yöneticiler için önerilir.
- Dışarıdan (internetten) erişim **yoktur**: sunucu yalnızca bu bilgisayara ve aynı yerel ağa açıktır. Modemde port yönlendirme yapmayın.
- Denetim kaydı (Ayarlar › Güvenlik) giriş, silme, iptal, fiyat, kasa ve kullanıcı işlemlerini tutar. Uygulama içinden değiştirilemez.
- Misafirler için ayrı bir Wi‑Fi (misafir ağı) kullanın; mağaza bilgisayarı ile aynı ağda olmasınlar.

## İnternet olmadan çalışmayanlar

- WhatsApp mesajları (mesaj hazırlanır, gönderim internet ister)
- Sesli komut (tarayıcının konuşma tanıma özelliği internet ister; yazılı komut çalışır)
- Kargo takip bağlantıları ve online katalog (katalog yalnızca mağaza Wi‑Fi'sinde açılır)

## Günlük kullanım

| İş | Nasıl |
|---|---|
| Açmak | Masaüstündeki **MARIFA** (bilgisayar açılınca sunucu kendiliğinden başlar) |
| Durdurmak | `durdur.bat` |
| Elle başlatmak | `ac.bat` |
| Yapay zekâ modelini değiştirmek | `ayar.json` içinde `"aiModel"` değeri, sonra `durdur.bat` ve `ac.bat` |
| Güncelleme | Yeni gönderdiğim `public` klasörünü ve `server.js`'i değiştirin; `veri` klasörüne dokunmayın |

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| Telefon bağlanmıyor | Aynı Wi‑Fi'de mi? Windows ağ profili "Özel" mi? Bilgisayar uykuda mı? (Güç ayarlarında uykuyu kapatın) |
| "MARİFA bilgisayarına ulaşılamıyor" | Bilgisayar kapalı ya da uyku modunda; `ac.bat` |
| "Ollama çalışmıyor" | Başlat menüsünden Ollama'yı açın |
| Yapay zekâ çok yavaş | `ayar.json`'da modeli `qwen3-vl:4b-instruct` yapın (önce internet varken `ollama pull qwen3-vl:4b-instruct`) |
| Kayıtlar | `veri\sunucu.log` |
