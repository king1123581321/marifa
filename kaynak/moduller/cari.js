/* ================= Toptan & Cari çekirdeği (saf hesap; DOM yok) =================
   Tarayıcıda derlemeye girer (CARI nesnesi), Node'da birim testleri aynı dosyayı yükler (testler/birim/toptan.test.js).
   Kurallar: tüm tutarlar KURUŞ tam sayı, metre miktarları CM tam sayı. Ondalık para hesabı yoktur.
   Koleksiyonlar: firms (firma kartı), pur_invoices (alış/iade faturası), wh_orders (toptan satış/iade), cari_hareket (ödeme/tahsilat/mahsup). */
const CARI=(()=>{
  const tutar=(birimK,q,u)=>u==='m'?Math.round(birimK*q/100):birimK*q;
  const tr=s=>String(s||'').toLocaleLowerCase('tr-TR').replace(/[ıi̇]/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/\b(ltd|ltd\.|sti|şti|san|tic|ve|a\.?s\.?|limited|sirketi|şirketi|sanayi|ticaret|ins|insaat|tekstil)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();

  /** Koli/asorti: koli sayısı × koli içi + tek adet. Metre ürünlerde koli yoktur. */
  const koliAdet=(koli,koliIci,tek)=>Math.max(0,Math.trunc(koli||0))*Math.max(1,Math.trunc(koliIci||1))+Math.max(0,Math.trunc(tek||0));

  /** Satır hesabı. l: {qty, u:'a'|'m', unitK (KDV'ye göre: kdvDahil ise KDV dahil birim), discK (satır iskontosu kuruş), kdv (yüzde tam sayı)} */
  function satir(l,kdvDahil){const brut=tutar(l.unitK||0,l.qty||0,l.u),disc=Math.min(brut,Math.max(0,l.discK||0)),net=brut-disc,k=Math.max(0,l.kdv||0);
    const kdvK=kdvDahil?Math.round(net*k/(100+k)):Math.round(net*k/100);return {brutK:brut,discK:disc,matrahK:kdvDahil?net-kdvK:net,kdvK,totalK:kdvDahil?net:net+kdvK}}

  /** Fatura hesabı: satırlar + genel iskonto (matraha orantılı dağıtılır, en büyük kalan yöntemi; kuruş kaybı olmaz). */
  function fatura(lines,kdvDahil,genelIskK){const rs=(lines||[]).map(l=>satir(l,kdvDahil)),g=Math.max(0,genelIskK||0),top=rs.reduce((a,r)=>a+r.matrahK,0);
    let pay=rs.map(r=>top?Math.floor(g*r.matrahK/top):0),kalan=Math.min(g,top)-pay.reduce((a,b)=>a+b,0);
    const sira=rs.map((r,i)=>[i,top?(g*r.matrahK/top)%1:0]).sort((a,b)=>b[1]-a[1]);for(let j=0;kalan>0&&j<sira.length;j++,kalan--)pay[sira[j][0]]++;
    let subK=0,discK=0,kdvK=0,totalK=0;const satirlar=rs.map((r,i)=>{const l=lines[i],k=Math.max(0,l.kdv||0),mat=r.matrahK-pay[i],kv=Math.round(mat*k/100);subK+=r.brutK;discK+=r.discK+pay[i];kdvK+=kv;totalK+=mat+kv;return {...r,genelK:pay[i],matrahK:mat,kdvK:kv,totalK:mat+kv}});
    if(kdvDahil&&!g){kdvK=rs.reduce((a,r)=>a+r.kdvK,0);totalK=rs.reduce((a,r)=>a+r.totalK,0)} // KDV dahil fiyatlarda toplam = satır netleri (yuvarlama sapması olmasın)
    return {subK,discK,kdvK,totalK,satirlar}}

  /** Mükerrer alış faturası: aynı firma + fatura no ya da aynı ETTN, iptal edilmemiş */
  function mukerrer(faturalar,firmId,no,ettn,haric){const n=String(no||'').trim().toUpperCase(),e=String(ettn||'').trim().toLowerCase();
    return (faturalar||[]).find(f=>f.id!==haric&&f.durum!=='iptal'&&((e&&String(f.ettn||'').toLowerCase()===e)||(n&&f.firmId===firmId&&String(f.faturaNo||'').trim().toUpperCase()===n)))||null}

  const CEK=y=>y==='cek'||y==='senet';
  /** Hareket kesin mi (bakiyeyi düşürür mü)? Çek/senette vade ödenince (verilen) ya da tahsil/ciro edilince (alınan) kesinleşir. */
  function kesin(h){if(h.durum==='iptal')return false;if(!CEK(h.yontem))return true;const d=(h.cek||{}).durum;
    return h.tur==='odeme'?d==='odendi':d==='tahsil_edildi'||d==='ciro_edildi'}
  /** Çift yönlü bakiye (tek kaynak). D: {pur_invoices:[], wh_orders:[], cari_hareket:[]} (dizi; id alanı içerebilir) */
  function bakiye(firmId,D){const r={alisK:0,alisIadeK:0,odenenK:0,verilenCekK:0,satisK:0,satisIadeK:0,tahsilK:0,alinanCekK:0,mahsupK:0};
    for(const f of D.pur_invoices||[])if(f.firmId===firmId&&f.durum==='onayli'){if(f.tip==='iade')r.alisIadeK+=f.totalK||0;else r.alisK+=f.totalK||0}
    for(const w of D.wh_orders||[])if(w.firmId===firmId){if(w.tip==='iade'){if(w.durum==='onayli'||w.durum==='faturalandi')r.satisIadeK+=w.totalK||0}else if(w.durum==='faturalandi')r.satisK+=w.totalK||0}
    for(const h of D.cari_hareket||[])if(h.firmId===firmId&&h.durum!=='iptal'){
      if(h.tur==='mahsup'){r.mahsupK+=h.tutarK||0;continue}
      const k=kesin(h),d=(h.cek||{}).durum;
      if(h.tur==='odeme'){if(k)r.odenenK+=h.tutarK||0;else if(CEK(h.yontem)&&d==='bekliyor')r.verilenCekK+=h.tutarK||0}
      if(h.tur==='tahsilat'){if(k)r.tahsilK+=h.tutarK||0;else if(CEK(h.yontem)&&d==='portfoy')r.alinanCekK+=h.tutarK||0}}
    r.alisBorcumuzK=r.alisK-r.alisIadeK-r.odenenK-r.mahsupK;r.satisAlacagimizK=r.satisK-r.satisIadeK-r.tahsilK-r.mahsupK;r.netBakiyeK=r.satisAlacagimizK-r.alisBorcumuzK;
    r.durum=r.netBakiyeK>0?'alacak':r.netBakiyeK<0?'borc':'kapali';return r}
  /** Mahsuplaşma önerisi: iki taraftan da düşülebilecek en büyük tutar */
  const mahsupOneri=b=>Math.max(0,Math.min(b.alisBorcumuzK,b.satisAlacagimizK));

  /** Birleşik ekstre: tarih sıralı satırlar; borc = firmanın bize borcunu artıran, alacak = bizim firmaya borcumuzu artıran. Yürüyen net (+ alacağımız). */
  function ekstre(firmId,D){const rs=[],p=(d,at,t,bize,bizim,tur,ref)=>rs.push({d,at:at||d,t,bize,bizim,tur,ref});
    for(const f of D.pur_invoices||[])if(f.firmId===firmId&&f.durum==='onayli')f.tip==='iade'?p(f.tarih,f.at,'Alıştan iade '+(f.faturaNo||''),f.totalK,0,'alis_iade',f.id):p(f.tarih,f.at,'Alış faturası '+(f.faturaNo||''),0,f.totalK,'alis',f.id);
    for(const w of D.wh_orders||[])if(w.firmId===firmId){if(w.tip==='iade'&&(w.durum==='onayli'||w.durum==='faturalandi'))p(w.tarih,w.at,'Satıştan iade '+(w.no||''),0,w.totalK,'satis_iade',w.id);else if(w.tip!=='iade'&&w.durum==='faturalandi')p(w.faturaTarih||w.tarih,w.faturaAt||w.at,'Toptan satış '+(w.faturaNo||w.no||''),w.totalK,0,'satis',w.id)}
    for(const h of D.cari_hareket||[])if(h.firmId===firmId&&h.durum!=='iptal'){const yt={nakit:'Nakit',havale:'Havale',eft:'EFT',kart:'Kart',cek:'Çek',senet:'Senet',ciro:'Ciro çek',mahsup:'Mahsup'}[h.yontem]||h.yontem||'';
      if(h.tur==='mahsup'){p(h.tarih,h.at,'Mahsuplaşma',0,0,'mahsup',h.id);rs[rs.length-1].mahsup=h.tutarK;continue}
      if(!kesin(h))continue;
      if(h.tur==='odeme')p(h.tarih,h.at,'Ödeme · '+yt+(h.dekontNo?' '+h.dekontNo:''),h.tutarK,0,'odeme',h.id);else p(h.tarih,h.at,'Tahsilat · '+yt+(h.dekontNo?' '+h.dekontNo:''),0,h.tutarK,'tahsilat',h.id)}
    rs.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:String(a.at)<String(b.at)?-1:1);let net=0;for(const r of rs){net+=r.bize-r.bizim;r.net=net}return rs}

  /** Firma eşleştirme: VKN birebir, yoksa Türkçe normalleştirilmiş ad benzerliği (bigram Dice ≥ 0,82) */
  function benzerlik(a,b){a=tr(a);b=tr(b);if(!a||!b)return 0;if(a===b)return 1;const g=s=>{const m=new Map();for(let i=0;i<s.length-1;i++){const k=s.slice(i,i+2);m.set(k,(m.get(k)||0)+1)}return m};
    const A=g(a),B=g(b);let k=0;for(const [x,n] of A)k+=Math.min(n,B.get(x)||0);return 2*k/((a.length-1)+(b.length-1)||1)}
  function firmaBul(firms,ad,vkn){const v=String(vkn||'').replace(/\D/g,'');if(v.length>=10){const f=(firms||[]).find(x=>String(x.vkn||'').replace(/\D/g,'')===v);if(f)return {firma:f,neden:'vkn',puan:1}}
    let en=null,p=0;for(const f of firms||[])for(const n of [f.name,...(f.aliases||[])]){const s=benzerlik(ad,n);if(s>p){p=s;en=f}}return p>=0.82?{firma:en,neden:'ad',puan:p}:null}

  /** Toptan fiyat: ürün toptan baz fiyatı (yoksa perakende) − firma iskontosu (baz puan, 100 = %1) */
  const ISK_GRUP={bayi:1500,alt:1000,ozel:0,yok:0};
  function toptanFiyat(p,firma,gruplar){const baz=(p&&(p.whPriceK||p.priceK))||0,g=gruplar||ISK_GRUP,isk=firma&&firma.iskBps!=null&&firma.iskBps!==''?+firma.iskBps:(g[(firma&&firma.grup)||'yok']||0);
    return Math.round(baz*(10000-Math.max(0,Math.min(9000,isk)))/10000)}

  /** Toptan sipariş rezervi (onaylı ve kısmi sevkte, sevk edilmemiş miktar). Stok hesabına (calc / server/stok.js) eklenir. */
  function rezerv(wh){const r={};for(const w of wh||[])if(w&&w.tip!=='iade'&&(w.durum==='onayli'||w.durum==='kismi_sevk'))for(const l of w.lines||[]){const k=(l.qty||0)-(l.sevk||0);if(k>0&&l.pid)r[l.pid]=(r[l.pid]||0)+k}return r}
  /** Sevk sonrası durum */
  const sevkDurum=w=>{const ls=(w.lines||[]).filter(l=>l.pid);if(!ls.length)return w.durum;const top=ls.reduce((a,l)=>a+(l.sevk||0),0);return ls.every(l=>(l.sevk||0)>=(l.qty||0))?'sevk_edildi':top>0?'kismi_sevk':'onayli'};

  /** Kredi riski: alacak + portföydeki çek + yeni fatura > limit */
  function risk(b,limitK,yeniK){const top=Math.max(0,b.satisAlacagimizK)+b.alinanCekK+Math.max(0,yeniK||0);return {toplamK:top,limitK:limitK||0,asimK:limitK?Math.max(0,top-limitK):0,asim:!!limitK&&top>limitK}}

  /** Ağırlıklı ortalama maliyet (birim; metre ürünlerde 1 m maliyeti, miktar cm) */
  const ortalamaMaliyet=(eskiK,eskiQ,yeniK,yeniQ)=>{const q0=Math.max(0,eskiQ||0),q1=Math.max(0,yeniQ||0);if(eskiK==null||!q0)return yeniK;return Math.round((eskiK*q0+yeniK*q1)/(q0+q1))};

  return {tutar,koliAdet,satir,fatura,mukerrer,kesin,bakiye,mahsupOneri,ekstre,benzerlik,firmaBul,toptanFiyat,ISK_GRUP,rezerv,sevkDurum,risk,ortalamaMaliyet,tr};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CARI;
