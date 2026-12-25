/* ================= Paket (çeyiz/bebek/oda) sihirbazı çekirdeği — saf, DOM yok =================
   Şablon (bundles): {ad, kategori:'ceyiz'|'bebek'|'oda'|'ozel', kalemler:[{pid, qty, u:'a'|'m', zorunlu, alternatifler:[pid], etiket}], hedefButceK, indirim:{tip:'yok'|'yuzde'|'tutar', deger}, aktif}
   Birimler: tutar kuruş (tam sayı); metre kalemlerde qty santimetre (u:'m'); yüzde indirim baz puan (1500 = %15). Ondalık saklanmaz.
   Maliyet alanı okunmaz ve sonuçta yer almaz (personel de kullanır). Testler: testler/birim/paket.test.js */
const PAKET=(()=>{
  const KAT=['ceyiz','bebek','oda','ozel'],KAT_AD={ceyiz:'Çeyiz',bebek:'Bebek',oda:'Oda',ozel:'Özel'},TERCIH=['dengeli','ekonomik','premium'];
  const tamsay=v=>Number.isInteger(v);
  const norm=s=>String(s||'').toLocaleLowerCase('tr').replace(/[çğıöşü]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u'}[c])).replace(/\s+/g,' ').trim();
  const tutar=(priceK,qty,u)=>u==='m'?Math.round(priceK*qty/100):priceK*qty;
  /** Şablon denetimi → hata iletileri (boşsa geçerli) */
  function dogrula(b){const h=[];if(!b||typeof b!=='object')return ['Şablon yok'];
    if(!String(b.ad||'').trim())h.push('Paket adı gerekli');if(String(b.ad||'').length>80)h.push('Paket adı en fazla 80 karakter');
    if(!KAT.includes(b.kategori))h.push('Kategori çeyiz, bebek, oda ya da özel olmalı');
    if(!Array.isArray(b.kalemler)||!b.kalemler.length)h.push('En az bir kalem gerekli');else if(b.kalemler.length>40)h.push('En fazla 40 kalem');
    (b.kalemler||[]).forEach((k,i)=>{const n=(i+1)+'. kalem: ';if(!k||!k.pid)h.push(n+'ürün seçin');if(!tamsay(k&&k.qty)||k.qty<=0)h.push(n+'miktar pozitif tam sayı olmalı (metre ürünlerde santimetre)');
      if(k&&!['a','m'].includes(k.u))h.push(n+'birim adet ya da metre olmalı');if(k&&k.alternatifler!=null&&(!Array.isArray(k.alternatifler)||k.alternatifler.length>8))h.push(n+'en fazla 8 alternatif');});
    if(b.hedefButceK!=null&&(!tamsay(b.hedefButceK)||b.hedefButceK<0))h.push('Hedef bütçe kuruş cinsinden tam sayı olmalı');
    const d=b.indirim||{tip:'yok'};if(!['yok','yuzde','tutar'].includes(d.tip))h.push('İndirim türü geçersiz');
    else if(d.tip!=='yok'&&(!tamsay(d.deger)||d.deger<0||(d.tip==='yuzde'&&d.deger>5000)))h.push(d.tip==='yuzde'?'İndirim %0–50 arası olmalı':'İndirim tutarı kuruş cinsinden tam sayı olmalı');
    return h}
  /** Paket indirimi: yalnızca tüm zorunlu kalemler pakette ise uygulanır */
  function indirimK(b,araK,tamMi){const d=(b&&b.indirim)||{tip:'yok'};if(!tamMi||!araK)return 0;if(d.tip==='yuzde')return Math.floor(araK*d.deger/10000);if(d.tip==='tutar')return Math.min(araK,d.deger|0);return 0}
  /** Bir kalemin aday ürünleri: {pid, ad, priceK, tutarK, stok, stokVar, eslesme} */
  function adaylar(k,urunler,stok,anahtar){const n=norm(anahtar);return [k.pid,...(k.alternatifler||[])].filter((p,i,a)=>p&&a.indexOf(p)===i&&urunler[p]&&!urunler[p].pasif&&!urunler[p].deleted)
    .map(p=>{const u=urunler[p],st=stok&&p in stok?stok[p]:null,pr=u.priceK|0;return {pid:p,ad:u.name||'',priceK:pr,tutarK:tutar(pr,k.qty,k.u),stok:st,stokVar:st==null||st>=k.qty,eslesme:!!n&&norm(u.name).includes(n)}})}
  function sec(ad,tercih){if(!ad.length)return null;const st=ad.filter(a=>a.stokVar),h=(st.length?st:ad).slice();
    if(h.some(a=>a.eslesme))return h.filter(a=>a.eslesme).sort((a,b)=>tercih==='premium'?b.tutarK-a.tutarK:tercih==='ekonomik'?a.tutarK-b.tutarK:0)[0];
    if(tercih==='ekonomik')return h.sort((a,b)=>a.tutarK-b.tutarK)[0];if(tercih==='premium')return h.sort((a,b)=>b.tutarK-a.tutarK)[0];return h[0]}
  /** Satırlardan toplamlar */
  function hesapla(b,satirlar,butceK){const dahil=satirlar.filter(s=>s.dahil&&s.secilen),araK=dahil.reduce((t,s)=>t+s.secilen.tutarK,0);
    const tam=satirlar.every(s=>!s.zorunlu||(s.dahil&&s.secilen)),ind=indirimK(b,araK,tam),top=araK-ind,bt=butceK!=null?butceK:(b&&b.hedefButceK)||0;
    return {araK,indirimK:ind,toplamK:top,butceK:bt,butceFarkK:bt?bt-top:0,tam,stoksuz:dahil.filter(s=>!s.secilen.stokVar).length}}
  /** Öneri: tercih (dengeli|ekonomik|premium), anahtar (profil sözcüğü), butceK. Bütçe aşılırsa önce isteğe bağlı kalemleri ucuz alternatife indirir, sonra en pahalı isteğe bağlıyı çıkarır. */
  function oner(b,urunler,stok,o){o=o||{};const tercih=TERCIH.includes(o.tercih)?o.tercih:'dengeli',bt=o.butceK!=null?o.butceK:(b.hedefButceK||0),uyari=[];
    const satirlar=(b.kalemler||[]).map((k,i)=>{const ad=adaylar(k,urunler,stok,o.anahtar),s=sec(ad,tercih);if(!ad.length)uyari.push((i+1)+'. kalemin ürünü artık yok');
      return {i,u:k.u,qty:k.qty,zorunlu:!!k.zorunlu,etiket:k.etiket||'',adaylar:ad,secilen:s,dahil:!!s}});
    if(bt>0){let t=hesapla(b,satirlar,bt);
      for(const s of satirlar.filter(x=>x.dahil).sort((a,c)=>(a.zorunlu-c.zorunlu)||(c.secilen.tutarK-a.secilen.tutarK))){if(t.toplamK<=bt)break;
        const ucuz=s.adaylar.filter(a=>a.stokVar&&a.tutarK<s.secilen.tutarK).sort((a,c)=>a.tutarK-c.tutarK)[0];if(ucuz){s.secilen=ucuz;t=hesapla(b,satirlar,bt)}}
      for(const s of satirlar.filter(x=>x.dahil&&!x.zorunlu).sort((a,c)=>c.secilen.tutarK-a.secilen.tutarK)){if(t.toplamK<=bt)break;s.dahil=false;t=hesapla(b,satirlar,bt);uyari.push('Bütçe için çıkarıldı: '+s.secilen.ad)}
      if(t.toplamK>bt)uyari.push('Zorunlu kalemler bütçeyi aşıyor')}
    return {satirlar,uyari,...hesapla(b,satirlar,bt)}}
  /** Kullanıcı bir satırda başka ürün seçti / satırı çıkardı */
  function degistir(b,oneri,i,pid,dahil){const s=oneri.satirlar[i];if(!s)return oneri;if(pid){const a=s.adaylar.find(x=>x.pid===pid);if(a){s.secilen=a;s.dahil=true}}if(dahil!=null)s.dahil=!!dahil&&!!s.secilen;
    return {...oneri,...hesapla(b,oneri.satirlar,oneri.butceK)}}
  /** Sepete/teklife/çeyize aktarılacak satırlar (fiyat ürün kartından; maliyet yok) */
  function aktarim(oneri){return oneri.satirlar.filter(s=>s.dahil&&s.secilen).map(s=>({pid:s.secilen.pid,qty:s.qty,u:s.u,priceK:s.secilen.priceK,tutarK:s.secilen.tutarK,stokVar:s.secilen.stokVar}))}
  /** Sepete aktarımda indirim: yalnızca stokta olup aktarılan kalemlere; zorunlu kalemlerden biri stokta yoksa uygulanmaz */
  function sepetIndirimK(b,oneri){const ls=aktarim(oneri).filter(l=>l.stokVar),tam=oneri.satirlar.every(s=>!s.zorunlu||(s.dahil&&s.secilen&&s.secilen.stokVar));return indirimK(b,ls.reduce((t,l)=>t+l.tutarK,0),tam)}
  return {sepetIndirimK,KAT,KAT_AD,TERCIH,dogrula,indirimK,adaylar,oner,degistir,hesapla,aktarim,tutar,norm};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PAKET;
