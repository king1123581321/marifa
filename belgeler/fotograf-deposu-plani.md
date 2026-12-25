# Ürün fotoğraflarını dosya deposuna taşıma planı

**Durum:** plan (uygulanmadı). Karar ve onay: Yasir.

## Bugün nasıl
- Fotoğraflar `photos/{ürünId}` belgesinde **dataURL** (base64 JPEG) olarak duruyor; kumaş karosu `photos/sw-{ürünId}`.
- Her fotoğraf ~100–300 KB. 1.000 ürünlü bir mağazada `db.json` ve her yedek 150–300 MB büyür.
- Eşitleme (bulut ↔ mağaza) ve her yeni cihazın ilk açılışı bütün fotoğrafları da indirir.
- İnternet sitesi fotoğrafı zaten ayrı bir adresten veriyor (`/api/site/foto/:id`), ama kaynağı yine veritabanı.

## Hedef
1. Sunucuda içerik adresli dosya deposu: `veri/dosyalar/<ilk2>/<sha256>.jpg`. Aynı fotoğraf iki kez kaydedilmez.
2. `photos/{id}` belgesi küçülür: `{ ref: 'sha256:…', w, h, at }` (dataURL yok).
3. Okuma: `GET /api/dosya/<sha256>`. Giriş gerekir, okuma yetkisi `photos` koleksiyonununkiyle aynıdır (personel, terzi, müşteri ekranı). `Cache-Control: immutable` ile uzun süre önbelleğe alınır.
4. Yazma: `POST /api/dosya`. Yalnızca personel ve üstü; en fazla 4 MB; yalnızca JPEG/PNG/WebP (dosya imzası denetlenir); `X-MRF` başlığı zorunlu.
5. Firebase sürümü: Cloud Storage (`magaza/fotograflar/<sha256>.jpg`) ve aynı `ref` biçimi.

## Adımlar (her biri ayrı dal ve ayrı sürüm)
| # | İş | Geri dönüş |
|---|---|---|
| 1 | Sunucuya `/api/dosya` (yaz/oku) ekle, birim testi ve `kurallar.js` + `roller.test.js` | Uç noktayı kaldır |
| 2 | İstemci `photo(id)` yardımcısı: `ref` varsa `/api/dosya/…`, yoksa eski `img` (ikisi birlikte çalışır) | Eski yol hep çalışır |
| 3 | Yeni fotoğraflar dosyaya yazılır (`put('photos')` sarmalayıcısı) | Ayarla kapatılabilir |
| 4 | Taşıma: sahip "Fotoğrafları taşı" der; sunucu arka planda her `img`'i dosyaya yazar, `ref` ekler, **`img`'yi silmeden** bırakır | Hiçbir veri silinmedi |
| 5 | Yedek: şifreli yedek `dosyalar/` klasörünü de içerir (ayrı arşiv, aynı şifre); yedek doğrulama dosya sayısını da karşılaştırır | — |
| 6 | Doğrulamadan 2 hafta sonra, sahip onayıyla `img` alanları temizlenir (denetim kaydına yazılır) | Son yedekten geri yükleme |

## Riskler ve önlemler
- **Eşitleme:** mağaza ve bulut sunucuları dosyaları da eşitlemeli. `esitleme.js` belge eşitlemesinden sonra eksik `ref` dosyalarını ister (çekme yöntemi).
- **Çevrimdışı kasa:** dosya henüz inmemişse eski `img`'ye ya da gri yer tutucuya düşülür; satış hiç etkilenmez.
- **KVKK:** fotoğraflarda kişisel veri yok (ürün fotoğrafı). Teslim fotoğraflarında müşteri evi görünebilir; bunlar ayrı klasörde tutulur ve yalnızca yönetici okur.
- **CSP:** `img-src 'self'` yeterli; dış adres eklenmez.
- **Disk:** sahip panelinde depo boyutu ve en büyük 20 dosya gösterilir.

## Kabul ölçütleri
- 1.000 fotoğraflı deneme verisinde `db.json` en az %90 küçülür; ilk eşitleme süresi yarıya iner.
- Taşıma yarıda kesilirse kaldığı yerden sürer; iki kez çalıştırılınca kopya oluşmaz.
- `testler/e2e`'ye "fotoğraf ekle → başka cihazda görünür → yedekten geri yükle" senaryosu eklenir.
