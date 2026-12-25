/* MARİFA veri şemaları (JSDoc). Derlemeye girmez; editörlerde (VS Code) tür ipucu ve yeni geliştiriciler için başvuru belgesidir.
 * Kurallar: tutarlar KURUŞ (tam sayı, …K sonekli alanlar), metre ürünlerde miktar CM (tam sayı), tarihler 'YYYY-AA-GG', zamanlar ISO 8601.
 * Koleksiyon okuma/yazma yetkileri: server/kurallar.js ve kaynak/firebase/firestore.rules. Belgenin kimliği (id) yol anahtarıdır; belgede `id` saklanmaz.
 * Bu dosyadaki alanlar koddan çıkarılmıştır; "?" ile işaretli alanlar her belgede bulunmayabilir. */

/** @typedef {'adet'|'metre'} Birim  metre ise miktarlar cm, fiyat ₺/m (kuruş) */

/**
 * products/{id} — ürün ve varyant (her renk/beden ayrı ürün belgesidir)
 * @typedef {Object} Urun
 * @property {string} name
 * @property {string} [cat]        Kategori (Ev Tekstili, Züccaciye, Bebe Giyim, Perde…)
 * @property {Birim}  [unit]       Yoksa 'adet'
 * @property {string} [bc]         EAN-13 barkod (boşsa kayıtta üretilir)
 * @property {number} priceK       Satış fiyatı, kuruş (metre üründe 1 m fiyatı). Personel değiştiremez.
 * @property {string} [vno]        Varyant no (kumaşta zorunlu)
 * @property {string} [color]
 * @property {string} [size]       Beden / ölçü / en (kumaşta "En 280" gibi)
 * @property {number} [stock0]     Açılış stoku (adet ya da cm)
 * @property {number} [min]        Kritik stok eşiği
 * @property {number} [kdv]        KDV yüzdesi
 * @property {string} [sup]        Tedarikçi
 * @property {'duz'|'desen'} [ptype] Kumaş stüdyosu türü
 * @property {boolean} [svc]       Hizmet (stok tutulmaz)
 * @property {boolean} [web]       İnternet sitesinde göster
 */

/**
 * costs/{pid | 'o-'+siparişId | 'p-'+parçaId} — maliyetler (yalnızca yönetici okur)
 * @typedef {Object} Maliyet
 * @property {number} [costK]  Birim alış maliyeti, kuruş (KDV hariç)
 * @property {Array<number|null>} [c]  'o-' belgelerinde satış anındaki satır maliyetleri (kâr raporu sabit kalsın)
 * @property {string} [sup]
 */

/**
 * adj/{id} — stok hareketi (sayım, mal kabul, transfer, fire)
 * @typedef {Object} StokHareketi
 * @property {string} pid
 * @property {number} qty    + giriş, − çıkış (adet ya da cm)
 * @property {string} why    'Sayım düzeltmesi' | 'Mal kabul' | 'Transfer …' | …
 * @property {string} date
 * @property {string} at
 * @property {string} [br]   Şube
 */

/**
 * orders/{MRF-YYYY-NNNN} — satış
 * @typedef {Object} Satis
 * @property {string} date
 * @property {string} at
 * @property {'cash'|'card'|'iban'|'inst'|'online'|'trendyol'|string} type  Ödeme türü; 'inst' taksitli
 * @property {SatisSatiri[]} lines
 * @property {number} totalK
 * @property {number} [discK]
 * @property {string} [cid]       Müşteri
 * @property {number} [downK]     Peşinat
 * @property {Taksit[]} [inst]
 * @property {Odeme[]} [pays]
 * @property {'cancel'|string} [status]
 * @property {'alindi'|'kesildi'|'dikildi'|'hazir'|'teslim'} [stage]  Atölye aşaması
 * @property {string} [due]       Teslim tarihi
 * @property {{name:string,phone:string}} [guar]  Kefil
 * @property {string} [curtain]   Bağlı perde işi
 */
/** @typedef {Object} SatisSatiri
 * @property {string} pid  Boşsa parça kumaş (rem) ya da hizmet
 * @property {string} name
 * @property {string} [var]
 * @property {number} priceK
 * @property {number} qty  adet ya da cm
 * @property {'a'|'m'|'p'} u  adet / metre / parça
 * @property {number} [ret]   İade edilen miktar
 * @property {string} [roll]  Kesilen top
 * @property {string} [rem]   Parça kumaş kimliği
 */
/** @typedef {{no:number,due:string,amt:number,paid:number,off?:boolean}} Taksit  amt/paid kuruş */
/** @typedef {{amt:number,method:'cash'|'card'|'iban'|string,date:string,at:string,kind?:'inst'|string}} Odeme */

/**
 * customers/{id}
 * @typedef {Object} Musteri
 * @property {string} name
 * @property {string} [phone]   Terziye gösterilmez; yapay zekâya gönderilmez (M1.. takma adı)
 * @property {string} [addr]
 * @property {{wa?:string,mkt?:string,aydinlatma?:string}} [kvkk]  Onay zamanları; pazarlama için mkt şart
 * @property {number} [limitK]  Kredi (taksit) limiti; boşsa mağaza varsayılanı
 * @property {boolean} [black]  Kara liste
 * @property {{at:string,by:string}} [anon]  Kişisel verisi silinmiş
 */

/** rolls/{id} — top kumaş
 * @typedef {{pid:string,no:string,len:number,cuts:Array<{cm:number,at:string,oid?:string}>,st?:'bitti'|string,bc?:string}} Top  len ve cm: santimetre */
/** parca/{id} — parça kumaş
 * @typedef {{pid:string,name:string,cm:number,priceK:number,st:'stok'|'satildi'|string,bc:string,roll?:string}} Parca */

/** quotes/{id} — fiyat teklifi
 * @typedef {{no:string,at:string,until:string,cid?:string,gn?:string,gp?:string,lines:SatisSatiri[],subK:number,discK?:number,totK:number,st?:'ok'|string,oid?:string}} Teklif */
/** preorders/{id} — ön sipariş / kapora (qid: kaporası alınan teklif)
 * @typedef {{cid:string,pid?:string,desc?:string,sup?:string,depK:number,depM:'cash'|'card'|'iban',st:'wait'|'arr'|'conv'|'ref',at:string,qid?:string}} OnSiparis */

/** pricelog/{id} — toplu fiyat değişikliği (geri alınabilir; denetim kaydına da yazılır)
 * @typedef {{at:string,by:string,type:'pct'|'excel'|string,val:number|string,rnd:string,n:number,prev:Object<string,number>,next:Object<string,number>,filter?:Object,undo?:{at:string,by:string}}} FiyatGecmisi */

/** wjobs/{siparişId} — terzinin gördüğü fiyatsız iş kopyası (telefon yok; tot yalnızca "Terzi fiyatları görebilsin" açıksa)
 * @typedef {{no:string,first:string,due:string,note:string,items:Array<{title:string,dims:string,cm:number,fab:string,fid?:string,priceK?:number}>,stage:string,st:Object,tby:string,tot:number|null}} TerziIsi */

/** online/{id} — internet sitesi / Trendyol siparişi (yalnızca sunucu yazar)
 * @typedef {{no:string,kanal:'site'|'trendyol',durum:'yeni'|'paket'|'kargo'|'iptal',at:string,ad:string,tel?:string,il?:string,ilce?:string,adres?:string,satirlar:Array<{n:string,q:number,pid?:string,var?:string}>,tutarK:number,kargoK?:number,firma?:string,takip?:string,log:Array<{d:string,at:string,by?:string}>}} OnlineSiparis */

/** labelq/{id} — etiket kuyruğu
 * @typedef {{kind:'urun'|'top'|'parca'|string,ref:string,qty:number,st:'bekle'|'basildi',at:string,pat?:string}} EtiketIsi */

/** audit/{id} — denetim kaydı (değiştirilemez, silinemez)
 * @typedef {{ev:string,d:string,at:string,by?:string,email?:string,uid?:string}} DenetimKaydi */

/** photos/{pid | 'sw-'+pid} — ürün fotoğrafı (şimdilik dataURL; dosya deposuna taşıma planı: belgeler/fotograf-deposu-plani.md)
 * @typedef {{img:string,at:string}} Fotograf */

/** settings/main — mağaza ayarları (önemli alanlar)
 * @typedef {Object} Ayarlar
 * @property {string} [name]
 * @property {string} [phone]
 * @property {string} [address]
 * @property {number} [rateBps]       Taksit vade farkı, baz puan
 * @property {{def?:number}} [credit] Varsayılan kredi limiti (kuruş)
 * @property {{staff:Object<string,boolean>,users:Object<string,Object<string,boolean>>}} [ff]  Personel ekranı anahtarları (FEAT)
 * @property {boolean} [tailorPrice]  Terzi fiyatları görebilsin
 */

/* ---------- Toptan & cari (Modül 46; hesap kuralları kaynak/moduller/cari.js) ---------- */
/** firms/{id} — ticari firma kartı (tedarikçi / toptan müşteri / her ikisi). Personel okur, yönetici yazar.
 * @typedef {{name:string,vkn?:string,vd?:string,rol:'tedarikci'|'musteri'|'her_ikisi',phone?:string,email?:string,addr?:string,iban?:string,yetkili?:string,vadeGun?:number,limitK?:number,grup?:'yok'|'bayi'|'alt'|'ozel',iskBps?:number|'',not?:string,aktif?:boolean,aliases?:string[]}} Firma */
/** pur_invoices/{id} — alış / alıştan iade faturası (ADMIN_C). Onayda her satır adj (ref 'pi:'+id) ve maliyet güncellemesi; iptal ters adj yazar, silinmez.
 * @typedef {{firmId:string,tip:'alis'|'iade',faturaNo:string,ettn?:string,tarih:string,vadeTarihi?:string,kdvDahil:boolean,subK:number,discK:number,kdvK:number,totalK:number,durum:'onayli'|'iptal',costMode?:'son'|'ort'|'yok',kaynak?:'fatura-okuma',lines:Array<{pid:string,name:string,bc?:string,var?:string,qty:number,u:'a'|'m',unitCostK:number,discK:number,kdv:number,lineTotalK:number,newProd?:boolean}>}} AlisFaturasi */
/** wh_orders/{id} — toptan satış ya da satıştan iade. taslak → onayli (stok rezervi) → kismi_sevk/sevk_edildi (adj 'ws:'+id) → faturalandi (alacak) | iptal.
 * @typedef {{no:string,firmId:string,tip:'satis'|'iade',durum:'taslak'|'onayli'|'kismi_sevk'|'sevk_edildi'|'faturalandi'|'iptal',tarih:string,kdvDahil:boolean,genelIskK?:number,subK:number,discK:number,kdvK:number,totalK:number,faturaNo?:string,faturaTarih?:string,vadeTarihi?:string,qid?:string,
 *   lines:Array<{pid:string,name:string,qty:number,u:'a'|'m',unitK:number,discK:number,kdv:number,lineK:number,sevk:number}>,sevkler?:Array<{no:string,tarih:string,lines:Array<{i:number,qty:number}>,firma?:string,takip?:string,koli?:number}>}} ToptanSatis */
/** cari_hareket/{id} — ödeme (biz → firma), tahsilat (firma → biz) ya da mahsup (ADMIN_C). Çek/senet: verilen bekliyor→odendi|karsiliksiz; alınan portfoy→tahsil_edildi|ciro_edildi|karsiliksiz.
 * @typedef {{firmId:string,tur:'odeme'|'tahsilat'|'mahsup',yontem:'nakit'|'havale'|'eft'|'kart'|'cek'|'senet'|'ciro'|'mahsup',tarih:string,tutarK:number,durum:'onayli'|'iptal',dekontNo?:string,aciklama?:string,invoiceId?:string,kasa?:boolean,
 *   cek?:{no:string,banka:string,vade:string,durum:string,ciroFirmId?:string,ciroHareket?:string,kaynakHareket?:string}}} CariHareket */
/** products ek alanları: whPriceK (toptan baz fiyat; yalnızca yönetici değiştirir), koliAdet, asorti */
/** bundles/{id} — paket şablonu (çeyiz/bebek/oda sihirbazı). Personel okur, yalnızca yönetici yazar. Maliyet alanı yazılamaz.
 * qty: adet ya da santimetre (u:'m'); hedefButceK kuruş; indirim yüzde ise baz puan (1000 = %10, en fazla 5000), tutar ise kuruş. İndirim yalnızca tüm zorunlu kalemler stokta alınırsa uygulanır.
 * @typedef {{ad:string,kategori:'ceyiz'|'bebek'|'oda'|'ozel',kalemler:Array<{pid:string,qty:number,u:'a'|'m',zorunlu?:boolean,alternatifler?:string[],etiket?:string}>,
 *   hedefButceK?:number,indirim?:{tip:'yok'|'yuzde'|'tutar',deger:number},aktif?:boolean}} Bundle */
/** care_reminders/{id} — bakım/beden geçişi/mevsimsel yenileme hatırlatması (ADMIN_C). Kimlik: b_<sipariş> | z_<sipariş> | m_<müşteri>_<sezon>; aynı kimlik yeniden üretilmez.
 * Telefon YAZILMAZ (gönderimde müşteri kartından okunur). pazarlama:true ise kvkk.wa + kvkk.mkt şart; gönderim anında yeniden denetlenir. metin tek satır.
 * @typedef {{cid:string,tur:'bakim'|'beden'|'mevsim',oid?:string,pids:string[],planlanan:string,durum:'bekliyor'|'onaylandi'|'gonderildi'|'iptal',metin:string,pazarlama:boolean,at:string,kaynak:'otomatik'|string,
 *   onayBy?:string,onayAt?:string,kanal?:'wa'|'sms'|'elle',gonderAt?:string}} BakimHatirlatma */
/** settings/main.bakim — hatırlatma ayarları (varsayılanlar: server/bakim-cekirdek.js VARSAYILAN; otoGonder varsayılan false) */
