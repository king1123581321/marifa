/* ================= Modül 72 — Renkli A4 fiyat listesi (logolu) =================
   Ürünler › Renkli fiyat listesi (#renkliliste). Örnek: "alez" yazıp tüm alezlerin renkli, logolu A4 listesini almak.
   - Her satırın solunda ürünün marka logosu (Marka logoları ekranından, `media/mlogo-<marka>`); logosu olmayanlarda mağaza logosu
     (`media/magaza-logo`, yalnızca sahip/yönetici yükler), o da yoksa mağaza adı yazı olarak (MARİFA).
   - Süzgeç: ürün adında geçen sözcük(ler), kategori, marka, yalnızca stoktakiler. Fiyat türleri Modül 68 ile aynı (peşin satış/toptan/site).
   - Kampanya indirimi: yalnızca listede gösterilir, ürün fiyatı değişmez. Hesap kuruşta tam sayıyla, isteğe bağlı tam liraya yuvarlanır.
   - Seçenekler: ürün fotoğrafı, barkod numarası, markaya göre grupla, KDV notu, QR kod (bağlantı), başlık ve alt başlık.
   - Çıktı: doğrudan yazdır (A4), PDF indir, telefonda paylaş. Kayıtlı liste ayarları cihazda (localStorage `marifa.renkliListeler`).
   - Maliyet, kâr, stok adedi yazılmaz. Terzi (fiyat izni yoksa) ve müşteri ekranı göremez (FL_IZIN). */
R.renkliliste='Renkli fiyat listesi';
BL_EK.push({r:'renkliliste',t:'Renkli fiyat listesi',d:'A4 renkli, marka logolu fiyat listesi: yazdır, PDF, paylaş'});
BL_BOLUM.push(['renkliliste','Renkli fiyat listesi','urun',1]);
const FLR_VARS={boy:'a4',kayitQr:true,igQr:true,igAd:'',q:'',kat:'',marka:'',stok:false,tur:['p'],ind:0,yuv:true,foto:true,bc:false,grup:true,kdv:true,qr:'',baslik:'',alt:'',sira:'ad'};
let FLR={...FLR_VARS,...(UI.flr||{})};const flrKaydet=()=>{UI.flr={...FLR}};
let flrW=1654,flrH=2339;
/* Kâğıt: t=tasarım boyutu (px, yazılar aynı büyüklükte kalır), mm=basılan kâğıt; iki=A4 yatay kâğıda iki A5 (k: aynı sayfadan iki kopya) */
const FLR_BOY={a4:{ad:'A4 dikey',t:[1654,2339],mm:[210,297]},a4y:{ad:'A4 yatay',t:[2339,1654],mm:[297,210]},a5:{ad:'A5 dikey (A4’ün yarısı)',t:[1300,1838],mm:[148,210]},
  a4x2:{ad:'A4’e 2 A5 (ikiye bölünmüş, sıradaki sayfalar)',t:[1300,1838],mm:[297,210],iki:1},a4x2k:{ad:'A4’e 2 A5 (aynı sayfadan 2 kopya)',t:[1300,1838],mm:[297,210],iki:1,k:1},
  a4s2:{ad:'A4 dikey, 2 sütun (liste sol sütundan sağa devam eder)',t:[900,2546],mm:[210,297],sutun:1},
  a4d2:{ad:'A4 dikey, boyuna ikiye (her yarı ayrı sayfa, sıradaki)',t:[900,2546],mm:[210,297],iki:1},a4d2k:{ad:'A4 dikey, boyuna ikiye (aynı listeden 2 kopya)',t:[900,2546],mm:[210,297],iki:1,k:1},
  a3:{ad:'A3 dikey (vitrin/duvar)',t:[2339,3307],mm:[297,420]}};
const flrBoy=()=>FLR_BOY[FLR.boy]||FLR_BOY.a4;
/* tasarım sayfalarını basılacak kâğıtlara dizer: [{cv,w,h}] (mm) */
function flrKagit(say){const B=flrBoy();if(B.sutun){const [tw,th]=B.t,W=tw*2,me=say.meta||{},n=Math.ceil(say.length/2),C=FLR_RENK,out=[];
    for(let i=0;i<n;i++){const cv=document.createElement('canvas');cv.width=W;cv.height=th;const x=cv.getContext('2d');x.textBaseline='alphabetic';
      x.fillStyle=C.zemin;x.fillRect(0,0,W,th);x.strokeStyle=C.altin;x.lineWidth=4;x.strokeRect(40,40,W-80,th-80);x.lineWidth=1.5;x.strokeRect(54,54,W-108,th-108);
      const ilk=i===0,hh=ilk?300:170;flrUst(x,W,70,ilk,me.bLogo,me.mAd||flrMagazaAdi(),me.tarih||'');x.strokeStyle=C.altin;x.lineWidth=3;x.beginPath();x.moveTo(70,hh);x.lineTo(W-70,hh);x.stroke();
      x.drawImage(say[i*2],0,0);if(say[i*2+1])x.drawImage(say[i*2+1],tw,0);
      x.strokeStyle=C.cizgi;x.lineWidth=2;x.beginPath();x.moveTo(tw,hh+20);x.lineTo(tw,th-270);x.stroke();
      flrAlt(x,W,th,70,i,n,me.qr,me.mAd||flrMagazaAdi(),me.tarih||'');out.push({cv,w:B.mm[0],h:B.mm[1]})}
    return out}
  if(!B.iki)return say.map(cv=>({cv,w:B.mm[0],h:B.mm[1]}));
  const [tw,th]=B.t,out=[],parca=[];if(B.k)say.forEach(c=>parca.push([c,c]));else for(let i=0;i<say.length;i+=2)parca.push([say[i],say[i+1]||null]);
  for(const [a,b] of parca){const cv=document.createElement('canvas');cv.width=tw*2;cv.height=th;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(a,0,0);if(b)x.drawImage(b,tw,0);
    x.strokeStyle='#9C8A6E';x.lineWidth=2;x.setLineDash([18,14]);x.beginPath();x.moveTo(tw,0);x.lineTo(tw,th);x.stroke();x.setLineDash([]);out.push({cv,w:B.mm[0],h:B.mm[1]})}
  return out}
const FLR_RENK={zemin:'#F7F2E8',kart:'#FFFDF8',cizgi:'#D9CBB0',altin:'#9C8A6E',ink:'#231A14',gri:'#6E6257',vurgu:'#7A1E2B',serit:'#EFE6D4'};
function flrSozcuk(){return String(FLR.q||'').toLocaleLowerCase('tr').split(/[,\s]+/).map(s=>s.trim()).filter(s=>s.length>1)}
function flrUrunler(){const c=calc(),sz=flrSozcuk();let ps=vals('products').filter(p=>!p.arsiv&&!p.gizli&&(p.priceK||0)>0);
  if(sz.length)ps=ps.filter(p=>{const t=(String(p.name||'')+' '+String(p.cat||'')+' '+String(p.marka||'')).toLocaleLowerCase('tr');return sz.some(s=>t.includes(s))});
  if(FLR.kat)ps=ps.filter(p=>(p.cat||'Diğer')===FLR.kat);
  if(FLR.marka)ps=ps.filter(p=>FLR.marka==='-'?!String(p.marka||'').trim():String(p.marka||'').trim()===FLR.marka);
  if(FLR.stok)ps=ps.filter(p=>(c.st[p.id]??0)>0);
  const ad=(a,b)=>String(a.name||'').localeCompare(String(b.name||''),'tr',{numeric:true}),mk=p=>String(p.marka||'').trim()||'\uffff';
  const fy=(a,b)=>(a.priceK||0)-(b.priceK||0)||ad(a,b);
  const s=FLR.sira==='fiyat'?fy:FLR.sira==='fiyatA'?(a,b)=>fy(b,a):ad;
  return ps.sort(FLR.grup?(a,b)=>mk(a).localeCompare(mk(b),'tr')||s(a,b):s)}
const flrTurler=()=>FL_TUR.filter(([k])=>FLR.tur.includes(k)&&(k!=='w'||ADMIN||vals('products').some(p=>p.whPriceK>0)));
/* kampanya fiyatı: kuruşta tam sayı; yuvarlamada aşağı tam liraya */
function flrIndirim(k){const y=Math.max(0,Math.min(90,parseInt(FLR.ind,10)||0));if(!y||!Number.isInteger(k))return k;let n=Math.round(k*(100-y)/100);if(FLR.yuv)n=Math.floor(n/100)*100;return Math.max(0,n)}
const flrTL=k=>{const tl=Math.floor(k/100),kr=k%100;return '₺'+tl.toLocaleString('tr-TR')+(kr?','+String(kr).padStart(2,'0'):'')};
const flrMagazaAdi=()=>String(SET().sepetMagaza||SET().name||'MARİFA').trim()||'MARİFA';
const flrBaslik=()=>String(FLR.baslik||'').trim()||((FLR.q?FLR.q.trim().replace(/^./,c=>c.toLocaleUpperCase('tr'))+' ':FLR.kat?FLR.kat+' ':'')+'Fiyat Listesi');
async function flrResim(src){if(!src)return null;return await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src})}
const flrMagazaLogo=()=>flrResim(S.media&&S.media['magaza-logo']&&S.media['magaza-logo'].img);
/* Instagram simgesi: kullanıcının yüklediği resmî dosya (`media/ig-logo`); liste alt bilgisinde @adın yanında */
let FLR_IGL=null;const flrIgLogo=()=>flrResim(S.media&&S.media['ig-logo']&&S.media['ig-logo'].img);
const flrBaslikLogo=()=>flrResim(S.media&&S.media['baslik-logo']&&S.media['baslik-logo'].img);
function flrSigdir(x,img,X,Y,w,h){const o=Math.min(w/img.width,h/img.height),iw=img.width*o,ih=img.height*o;x.drawImage(img,X+(w-iw)/2,Y+(h-ih)/2,iw,ih)}
function flrKisalt(x,t,w){t=String(t||'');if(x.measureText(t).width<=w)return t;while(t.length>1&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'}
function flrAralikli(x,t,cx,y,ls){const ch=[...t],w=ch.reduce((s,c)=>s+x.measureText(c).width,0)+ls*(ch.length-1);let px=cx-w/2;x.textAlign='left';for(const c of ch){x.fillText(c,px,y);px+=x.measureText(c).width+ls}x.textAlign='center'}
function flrYaziLogo(x,ad,X,Y,w,h,renk){x.save();x.fillStyle=renk||FLR_RENK.ink;let fs=Math.min(h*.5,60);x.font=`700 ${fs}px ${SE_SERIF}`;const ls=()=>fs*.12;const gen=()=>[...ad].reduce((s,c)=>s+x.measureText(c).width,0)+ls()*(ad.length-1);
  while(fs>14&&gen()>w*.9){fs-=2;x.font=`700 ${fs}px ${SE_SERIF}`}x.textBaseline='middle';flrAralikli(x,ad,X+w/2,Y+h/2,ls());x.restore()}
function flrUst(x,W,M,ilk,bLogo,mAd,tarih){const C=FLR_RENK;if(bLogo)flrSigdir(x,bLogo,M,82,ilk?380:260,ilk?150:90);else{flrYaziLogo(x,mAd,M,ilk?92:82,ilk?380:260,ilk?110:90);if(ilk){x.strokeStyle=C.altin;x.lineWidth=2;x.beginPath();x.moveTo(M+40,208);x.lineTo(M+340,208);x.stroke();x.fillStyle=C.gri;x.font=`600 20px ${SE_SANS}`;x.textBaseline='middle';flrAralikli(x,'EV TEKSTİLİ · ZÜCCACİYE',M+190,232,3);x.textBaseline='alphabetic'}}
    x.fillStyle=C.ink;x.textAlign='right';x.font=`700 ${ilk?64:44}px ${SE_SERIF}`;x.fillText(flrKisalt(x,flrBaslik(),W-2*M-420),W-M,ilk?150:125);
    x.font=`500 28px ${SE_SANS}`;x.fillStyle=C.gri;const alt=[String(FLR.alt||'').trim(),tarih].filter(Boolean).join(' · ');x.fillText(flrKisalt(x,alt,W-2*M-420),W-M,ilk?200:165);
    if(ilk&&(parseInt(FLR.ind,10)||0)>0){x.fillStyle=C.vurgu;x.font=`800 34px ${SE_SANS}`;x.fillText('Kampanya: %'+(parseInt(FLR.ind,10))+' indirimli fiyatlar',W-M,250)}}
function flrAlt(c,flrW,flrH,M,i,n,qrs,mAd,tarih){qrs=(qrs||[]).filter(q=>q&&q.cv);const fy=flrH-250,q=flrW<1100?124:134;
    const sol=qrs.filter(o=>o.sol),sag=qrs.filter(o=>!o.sol),SW=sol.length?sol.length*(q+26)+14:0,QW=sag.length?sag.length*(q+26)+10:0,TX=M+SW,TW=flrW-2*M-SW-QW;
    c.strokeStyle=FLR_RENK.altin;c.lineWidth=2;c.beginPath();c.moveTo(M,fy);c.lineTo(flrW-M,fy);c.stroke();
    const kutu=(o,x0)=>{c.fillStyle='#fff';c.fillRect(x0-8,fy+6,q+16,q+16);c.drawImage(o.cv,x0,fy+14,q,q);
      if(o.et){c.fillStyle=FLR_RENK.ink;c.textAlign='center';let f=18;c.font=`700 ${f}px ${SE_SANS}`;while(f>12&&c.measureText(o.et).width>q+20){f--;c.font=`700 ${f}px ${SE_SANS}`}c.fillText(o.et,x0+q/2,fy+q+46)}};
    sol.forEach((o,j)=>kutu(o,M+8+j*(q+26)));sag.forEach((o,j)=>kutu(o,flrW-M-(sag.length-j)*(q+26)+18));
    c.textAlign='left';c.fillStyle=FLR_RENK.ink;c.font=`700 28px ${SE_SANS}`;c.fillText(flrKisalt(c,mAd,TW),TX,fy+46);
    c.font=`500 24px ${SE_SANS}`;c.fillStyle=FLR_RENK.gri;const ig=String(FLR.igAd||SET().ig||'').trim().replace(/^@/,''),tel=SET().phone?'Tel: '+SET().phone:'';
    if(ig&&FLR_IGL){const s=34;if(tel)c.fillText(tel,TX,fy+84);let ix=TX+(tel?c.measureText(tel+'   ·   ').width:0),iy=fy+84,f=24;c.font=`700 ${f}px ${SE_SANS}`;
      /* telefonla aynı satıra sığmazsa mağaza adının yanına geçer */
      if(tel&&ix+s+8+c.measureText('@'+ig).width>TX+TW){c.font=`700 28px ${SE_SANS}`;ix=TX+c.measureText(flrKisalt(c,mAd,TW)).width+28;iy=fy+46}
      else if(tel){c.font=`500 24px ${SE_SANS}`;c.fillText('   ·   ',TX+c.measureText(tel).width,fy+84)}
      c.font=`700 ${f}px ${SE_SANS}`;while(f>14&&ix+s+8+c.measureText('@'+ig).width>TX+TW){f--;c.font=`700 ${f}px ${SE_SANS}`}
      flrSigdir(c,FLR_IGL,ix,iy-s+8,s,s);c.fillText('@'+ig,ix+s+8,iy);c.font=`500 24px ${SE_SANS}`}
    else{const il=[tel,ig?'Instagram @'+ig:''].filter(Boolean).join('   ·   ');if(il)c.fillText(flrKisalt(c,il,TW),TX,fy+84)}
    if(SET().address)c.fillText(flrKisalt(c,String(SET().address),TW),TX,fy+118);
    const notlar=[FLR.kdv?'Fiyatlarımıza KDV dahildir.':'','Fiyatlar '+tarih+' tarihlidir; stok ve fiyat değişebilir.'].filter(Boolean).join(' ');c.font=`500 21px ${SE_SANS}`;c.fillText(flrKisalt(c,notlar,TW-150),TX,fy+152);
    c.textAlign='right';c.fillText('Sayfa '+(i+1)+' / '+n,TX+TW,fy+152)}
/* fiyat sütunu başlığı: sütuna sığacak kadar küçülür ("PEŞİN SATIŞ FİYATI") */
function flrTurBas(x,t,cx,y,w){t=t.toLocaleUpperCase('tr');let f=24;x.font=`700 ${f}px ${SE_SANS}`;while(f>14&&x.measureText(t).width>w){f--;x.font=`700 ${f}px ${SE_SANS}`}x.fillText(t,cx,y)}
/* Tüm sayfaları tuvale çizer. Dönen: canvas dizisi (A4, 200 dpi). */
async function flrCiz(ps){[flrW,flrH]=flrBoy().t;const SUT=!!flrBoy().sutun;const ts=flrTurler(),mAd=flrMagazaAdi(),mLogo=await flrMagazaLogo(),bLogo=await flrBaslikLogo(),C=FLR_RENK;FLR_IGL=await flrIgLogo();
  const logolar=new Map();for(const p of ps){const m=String(p.marka||'').trim();if(m&&!logolar.has(m))logolar.set(m,await seLogo(m))}
  const foto=new Map();if(FLR.foto)for(const p of ps){const s=photo(p.id),r=s&&await flrResim(s);if(r)foto.set(p.id,r)}
  const qr=[],qrEkle=async(u,et,sol)=>{try{const c=await qrCanvas(u,300);if(c)qr.push({cv:c,et,sol:!!sol})}catch(e){}};
  if(FLR.kayitQr&&SET().kayitQr)await qrEkle(SET().kayitQr,'Müşteri kaydı',1);
  {const ig=String(FLR.igAd||SET().ig||'').trim().replace(/^@/,'').replace(/[^A-Za-z0-9._]/g,'');if(FLR.igQr&&ig)await qrEkle('https://instagram.com/'+ig,'Instagram');}
  if(String(FLR.qr||'').trim())await qrEkle(String(FLR.qr).trim(),'');
  const dar=flrW<1100,M=dar?70:96,LW=dar?160:236,FW=dar?(ts.length>2?150:210):250,ind=(parseInt(FLR.ind,10)||0)>0;const FOTO=foto.size>0&&!(dar&&ts.length>1);let RH=FOTO?(dar?150:168):(dar?124:136);if(FLR.bc&&ps.some(p=>p.color||p.size||U(p)==='m'))RH=Math.max(RH,dar?150:160);const tarih=new Date().toLocaleDateString('tr-TR');
  const sayfalar=[];let cv,x,y;
  const yeni=()=>{cv=document.createElement('canvas');cv.width=flrW;cv.height=flrH;x=cv.getContext('2d');x.textBaseline='alphabetic';
    if(SUT){const ilkK=sayfalar.length<2;y=(ilkK?300:170)+24;x.font=`700 24px ${SE_SANS}`;x.fillStyle=C.gri;x.textAlign='left';x.fillText('MARKA',M+10,y+26);x.fillText('ÜRÜN',M+LW+24,y+26);x.textAlign='center';ts.forEach(([,t],i)=>flrTurBas(x,t,flrW-M-FW/2-(ts.length-1-i)*FW,y+26,FW-6));y+=46;sayfalar.push(cv);return}
    x.fillStyle=C.zemin;x.fillRect(0,0,flrW,flrH);x.strokeStyle=C.altin;x.lineWidth=4;x.strokeRect(40,40,flrW-80,flrH-80);x.lineWidth=1.5;x.strokeRect(54,54,flrW-108,flrH-108);
    const ilk=!sayfalar.length,hh=dar?(ilk?(ind?410:370):250):(ilk?300:170);
    // başlık bandı
    if(dar){const lw=flrW-2*M-80,lx=M+40;if(bLogo)flrSigdir(x,bLogo,lx,76,lw,ilk?110:80);else{flrYaziLogo(x,mAd,lx,ilk?80:76,lw,ilk?100:80);if(ilk){x.fillStyle=C.gri;x.font=`600 18px ${SE_SANS}`;x.textBaseline='middle';flrAralikli(x,'EV TEKSTİLİ · ZÜCCACİYE',flrW/2,196,3);x.textBaseline='alphabetic'}}
      x.fillStyle=C.ink;x.textAlign='center';x.font=`700 ${ilk?52:38}px ${SE_SERIF}`;const ty=ilk?280:192;x.fillText(flrKisalt(x,flrBaslik(),flrW-2*M),flrW/2,ty);
      x.font=`500 24px ${SE_SANS}`;x.fillStyle=C.gri;x.fillText(flrKisalt(x,[String(FLR.alt||'').trim(),tarih].filter(Boolean).join(' · '),flrW-2*M),flrW/2,ty+40);
      if(ilk&&ind){x.fillStyle=C.vurgu;x.font=`800 28px ${SE_SANS}`;x.fillText(flrKisalt(x,'Kampanya: %'+parseInt(FLR.ind,10)+' indirim',flrW-2*M),flrW/2,ty+82)}}
    else flrUst(x,flrW,M,ilk,bLogo,mAd,tarih);
    x.strokeStyle=C.altin;x.lineWidth=3;x.beginPath();x.moveTo(M,hh);x.lineTo(flrW-M,hh);x.stroke();
    // sütun başlıkları
    y=hh+24;x.font=`700 24px ${SE_SANS}`;x.fillStyle=C.gri;x.textAlign='left';x.fillText('MARKA',M+10,y+26);x.fillText('ÜRÜN',M+LW+24,y+26);
    x.textAlign='center';ts.forEach(([,t],i)=>flrTurBas(x,t,flrW-M-FW/2-(ts.length-1-i)*FW,y+26,FW-6));
    y+=46;sayfalar.push(cv)};
  const altSinir=flrH-270;yeni();let grup=null,sira=0;
  for(const p of ps){const m=String(p.marka||'').trim();
    if(FLR.grup&&m!==grup){grup=m;if(y+64+RH>altSinir)yeni();x.fillStyle=C.serit;x.fillRect(M,y+8,flrW-2*M,52);x.fillStyle=C.ink;x.font=`700 30px ${SE_SERIF}`;x.textAlign='left';x.fillText((m||'Diğer ürünler').toLocaleUpperCase('tr'),M+18,y+45);y+=68}
    if(y+RH>altSinir){yeni();if(FLR.grup){x.fillStyle=C.serit;x.fillRect(M,y+8,flrW-2*M,52);x.fillStyle=C.ink;x.font=`700 30px ${SE_SERIF}`;x.textAlign='left';x.fillText((m||'Diğer ürünler').toLocaleUpperCase('tr')+' (devam)',M+18,y+45);y+=68}}
    // satır kartı
    x.fillStyle=sira++%2?C.kart:'#FBF7EF';x.fillRect(M,y,flrW-2*M,RH-10);x.strokeStyle=C.cizgi;x.lineWidth=1.5;x.strokeRect(M,y,flrW-2*M,RH-10);
    // logo
    const lg=m?logolar.get(m):null,lx=M+14,ly=y+14,lw=LW-28,lh=RH-38;
    if(lg)flrSigdir(x,lg,lx,ly,lw,lh);else if(mLogo)flrSigdir(x,mLogo,lx,ly,lw,lh);else if(m)flrYaziLogo(x,m,lx,ly,lw,lh,C.gri);else flrYaziLogo(x,mAd,lx,ly,lw,lh);
    x.strokeStyle=C.cizgi;x.beginPath();x.moveTo(M+LW,y+12);x.lineTo(M+LW,y+RH-22);x.stroke();
    let tx=M+LW+24;const fo=FOTO&&foto.get(p.id);
    if(fo){/* fotoğrafı olmayan satırda boş kutu bırakılmaz, yazı sola yaslanır */const s=RH-34;x.save();x.beginPath();x.rect(tx,y+12,s,s);x.clip();const o=Math.max(s/fo.width,s/fo.height);x.drawImage(fo,tx+(s-fo.width*o)/2,y+12+(s-fo.height*o)/2,fo.width*o,fo.height*o);x.restore();tx+=s+20}
    const genis=flrW-M-ts.length*FW-tx-10;
    // ad (en çok 2 satır) + renk/ölçü + barkod; barkod hiçbir zaman kısaltılmaz (sığmazsa ayrı satır, sonra küçük yazı)
    const ek=[p.color,p.size,U(p)==='m'?'Metre fiyatı':''].filter(Boolean).join(' · '),bc=FLR.bc&&p.bc?String(p.bc):'';x.textAlign='left';
    const gen=(t,f)=>{x.font=`500 ${f}px ${SE_SANS}`;return x.measureText(t).width};let alt=[];
    if(bc){let b='Barkod '+bc;if(ek&&gen(ek+' · '+b,26)<=genis)alt=[[ek+' · '+b,26]];else{if(gen(b,22)>genis)b=bc;let f=26;while(f>10&&gen(b,f)>genis)f--;alt=[...(ek?[[ek,26]]:[]),[b,f]]}}else if(ek)alt=[[ek,26]];
    x.fillStyle=C.ink;x.font=`700 36px ${SE_SANS}`;let sat=[String(p.name||'')],fs=36;if(x.measureText(sat[0]).width>genis){const r=seIkiSatir(x,p.name,'700',SE_SANS,genis,36);fs=Math.max(18,r.fs);if(alt.length>1)fs=Math.min(fs,30);sat=r.sat.slice(0,2)}
    x.font=`700 ${fs}px ${SE_SANS}`;const lh2=Math.round(fs*1.12),top=y+(RH-10)/2-((sat.length-1)*lh2+alt.length*30)/2+fs*.36;sat.forEach((l,i)=>x.fillText(flrKisalt(x,l,genis),tx,top+i*lh2));
    x.fillStyle=C.gri;alt.forEach(([t,f],i)=>{x.font=`500 ${f}px ${SE_SANS}`;x.fillText(flrKisalt(x,t,genis),tx,top+(sat.length-1)*lh2+34+i*30)});
    // fiyatlar
    ts.forEach(([,,alan],i)=>{const k=flFiyat(p,alan),cx=flrW-M-FW/2-(ts.length-1-i)*FW,cy=y+(RH-10)/2;if(k==null){x.fillStyle=C.gri;x.font=`500 30px ${SE_SANS}`;x.textAlign='center';x.fillText('—',cx,cy+10);return}
      const yk=flrIndirim(k),ind=yk!==k;x.textAlign='center';
      if(ind){x.font=`500 26px ${SE_SANS}`;x.fillStyle=C.gri;const e=flrTL(k);x.fillText(e,cx,cy-22);const w=x.measureText(e).width;x.strokeStyle=C.gri;x.lineWidth=2;x.beginPath();x.moveTo(cx-w/2-4,cy-31);x.lineTo(cx+w/2+4,cy-31);x.stroke()}
      const pw=FW-34,ph=dar?56:62,py=ind?cy-8:cy-34;x.fillStyle=ind?C.vurgu:'#E7DCC6';x.beginPath();x.roundRect?x.roundRect(cx-pw/2,py,pw,ph,31):x.rect(cx-pw/2,py,pw,ph);x.fill();
      x.fillStyle=ind?'#fff':C.ink;let fs=dar?38:42;x.font=`800 ${fs}px ${SE_SERIF}`;const t=flrTL(yk)+(U(p)==='m'?'/m':'');while(fs>22&&x.measureText(t).width>pw-20){fs-=2;x.font=`800 ${fs}px ${SE_SERIF}`}x.fillText(t,cx,py+ph/2+fs*.35)});
    y+=RH}
  // alt bilgi her sayfada
  sayfalar.meta={bLogo,mAd,qr,tarih,M:96};if(!SUT){const n=sayfalar.length;sayfalar.forEach((s,i)=>flrAlt(s.getContext('2d'),flrW,flrH,M,i,n,qr,mAd,tarih))}
  return sayfalar}
const flrDosya=()=>'FiyatListesi_'+(FLR.boy&&FLR.boy!=='a4'?FLR.boy.toUpperCase()+'_':'')+flrBaslik().replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/g,'_').replace(/^_|_$/g,'').slice(0,50);
async function flrHazir(){if(!FL_IZIN()){toast('Bu rolde fiyat listesi alınamaz.',1);return null}const ts=flrTurler();if(!ts.length){toast('En az bir fiyat türü seçin.',1);return null}
  const ps=flrUrunler();if(!ps.length){toast('Listelenecek ürün yok.',1);return null}if(ps.length>600){toast('En çok 600 ürün listelenir; süzgeci daraltın.',1);return null}return ps}
async function flrPdfBlob(say){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');const {jsPDF}=window.jspdf,kg=flrKagit(say),o=k=>k.w>k.h?'l':'p';
  const pdf=new jsPDF({unit:'mm',format:[kg[0].w,kg[0].h],orientation:o(kg[0]),compress:true});
  kg.forEach((k,i)=>{if(i)pdf.addPage([k.w,k.h],o(k));pdf.addImage(k.cv.toDataURL('image/jpeg',.93),'JPEG',0,0,k.w,k.h,undefined,'FAST')});return pdf.output('arraybuffer')}
A.flrYaz=async()=>{const ps=await flrHazir();if(!ps)return;toast('Liste hazırlanıyor…');const say=await flrCiz(ps);
  if(seDogrudanYazdir()){const kg=flrKagit(say);return seYazdirSayfa(kg.map(k=>[{cv:k.cv,x:0,y:0,w:k.w,h:k.h}]),kg[0].w,kg[0].h,1)}
  return saveOk(flrDosya()+'.pdf',await flrPdfBlob(say))};
A.flrPdf=async()=>{const ps=await flrHazir();if(!ps)return;toast('PDF hazırlanıyor…');try{const say=await flrCiz(ps);if(await saveOk(flrDosya()+'.pdf',await flrPdfBlob(say)))toast('PDF kaydedildi')}catch(e){toast('PDF oluşturulamadı.',1)}};
A.flrPaylas=async()=>{const ps=await flrHazir();if(!ps)return;toast('Hazırlanıyor…');try{const say=await flrCiz(ps),ab=await flrPdfBlob(say),f=new File([ab],flrDosya()+'.pdf',{type:'application/pdf'});
  if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:flrBaslik()});else{await saveOk(f.name,ab)}}catch(e){if(!(e&&e.name==='AbortError'))toast('Paylaşılamadı; PDF indir ile deneyin.',1)}};
let FLR_ON=0;async function flrOnizle(){const k=++FLR_ON,el=$('#flrOn');if(!el)return;const ps=flrUrunler(),n=$('#flrSay');
  if(n)n.textContent=ps.length+' ürün'+(ps.length?(()=>{const B=flrBoy(),rh=FLR.foto&&ps.some(p=>photo(p.id))?168:136,per=Math.max(1,Math.floor((B.t[1]-270-260)/(rh+(FLR.grup?6:0)))),n=Math.max(1,Math.ceil(ps.length/per)),k=B.iki?(B.k?n:Math.ceil(n/2)):n;return ' · yaklaşık '+n+' sayfa'+(B.iki?' ('+k+' A4 kâğıt)':'')})():'');
  if(!ps.length||!flrTurler().length){el.innerHTML='<p class="muted">Önizleme için ürün ve fiyat türü seçin.</p>';return}
  const say=flrKagit(await flrCiz(ps.slice(0,40))).map(k=>k.cv);if(k!==FLR_ON)return;el.innerHTML='';const im=new Image();im.alt='İlk sayfa önizlemesi';im.style.cssText='width:100%;max-width:'+(flrBoy().mm[0]>flrBoy().mm[1]?'820':'560')+'px;border-radius:8px;box-shadow:0 2px 14px rgba(0,0,0,.12);display:block;margin:auto';im.src=say[0].toDataURL('image/jpeg',.8);el.appendChild(im)}
let FLR_T=0;const flrTetik=()=>{flrKaydet();clearTimeout(FLR_T);FLR_T=setTimeout(flrOnizle,350)};
const flrKayitlar=()=>{try{return JSON.parse(localStorage.getItem('marifa.renkliListeler')||'{}')||{}}catch(e){return {}}};
const flrKayitYaz=o=>{try{localStorage.setItem('marifa.renkliListeler',JSON.stringify(o))}catch(e){toast('Bu cihazda kaydedilemedi.',1)}};
V.renkliliste=()=>{if(!FL_IZIN())return '<div class="card"><p>Bu rolde fiyat listesi alınamaz.</p></div>';
  const kat=[...new Set(vals('products').map(p=>p.cat||'Diğer'))].sort((a,b)=>a.localeCompare(b,'tr'));
  const mk=[...new Set(vals('products').map(p=>String(p.marka||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
  const kay=Object.keys(flrKayitlar()),ml=S.media&&S.media['magaza-logo']&&S.media['magaza-logo'].img,bl=S.media&&S.media['baslik-logo']&&S.media['baslik-logo'].img,igl=S.media&&S.media['ig-logo']&&S.media['ig-logo'].img;
  const chk=(id,v,t)=>`<label class="chk flrCk"><input type="checkbox" id="${id}" ${v?'checked':''}><span>${t}</span></label>`;
  const ac=UI.flrAc||{},bol=(k,t,d,ic)=>`<details class="flrD" data-flr-d="${k}" ${ac[k]?'open':''}><summary><span><b>${t}</b><small>${d}</small></span></summary><div class="flrDi">${ic}</div></details>`;
  return `<div class="flrEk">
  <section class="card flrA" aria-label="Ne listelensin?">
   ${kay.length?`<div class="bar" style="gap:8px;margin-bottom:10px"><select id="flrKayit" aria-label="Kayıtlı listeler" style="flex:1;min-width:0"><option value="">Kayıtlı listeler…</option>${kay.map(k=>`<option>${esc(k)}</option>`).join('')}</select><button type="button" class="btn s d" data-a="flrKayitSil">Sil</button></div>`:''}
   <label class="field"><span>Ürün adında geçen (virgülle birden çok)</span><input id="flrQ" value="${esc(FLR.q)}" placeholder="ör. alez, yastık"></label>
   <div class="flrIki"><label class="field"><span>Kategori</span><select id="flrKat"><option value="">Tümü</option>${kat.map(k=>`<option ${FLR.kat===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
   <label class="field"><span>Marka</span><select id="flrMarka"><option value="">Tümü</option>${mk.map(k=>`<option ${FLR.marka===k?'selected':''}>${esc(k)}</option>`).join('')}<option value="-" ${FLR.marka==='-'?'selected':''}>Markasız ürünler</option></select></label>
   <label class="field"><span>Kâğıt</span><select id="flrBoy">${Object.entries(FLR_BOY).map(([k,b])=>`<option value="${k}" ${FLR.boy===k?'selected':''}>${b.ad}</option>`).join('')}</select></label>
   <label class="field"><span>Sıralama</span><select id="flrSira"><option value="ad" ${FLR.sira==='ad'?'selected':''}>Ada göre</option><option value="fiyat" ${FLR.sira==='fiyat'?'selected':''}>Ucuzdan pahalıya</option><option value="fiyatA" ${FLR.sira==='fiyatA'?'selected':''}>Pahalıdan ucuza</option></select></label></div>
   <div class="flrCks">${chk('flrBc',FLR.bc,'Barkod numarası')}${chk('flrFoto',FLR.foto,'Ürün fotoğrafı')}${chk('flrGrup',FLR.grup,'Markaya göre grupla')}${chk('flrStok',FLR.stok,'Yalnızca stoktakiler')}</div>
  </section>
  <section class="card flrB" aria-label="Önizleme ve yazdırma">
   <div class="flrYz"><button type="button" class="btn p" data-a="flrYaz">🖨 Yazdır</button><button type="button" class="btn" data-a="flrPdf">PDF indir</button>${navigator.share?'<button type="button" class="btn" data-a="flrPaylas">Paylaş</button>':''}</div>
   <p class="muted" id="flrSay"></p><div id="flrOn"><p class="muted">Hazırlanıyor…</p></div>
  </section>
  <section class="card flrC" aria-label="Diğer ayarlar">
   ${bol('baslik','Başlık ve kampanya','Liste adı, not, yüzde indirim',`<label class="field"><span>Başlık</span><input id="flrBaslik" value="${esc(FLR.baslik)}" placeholder="${esc(flrBaslik())}"></label>
    <label class="field"><span>Alt başlık / not</span><input id="flrAlt" value="${esc(FLR.alt)}" placeholder="ör. Yılbaşı kampanyası"></label>
    <label class="field"><span>Kampanya indirimi % (yalnızca listede gösterilir)</span><input id="flrInd" type="number" inputmode="numeric" min="0" max="90" step="1" value="${parseInt(FLR.ind,10)||0}"></label>
    ${chk('flrYuv',FLR.yuv,'İndirimli fiyatı tam liraya yuvarla')}`)}
   ${bol('fiyat','Fiyatlar','Peşin satış, toptan, site, KDV notu',FL_TUR.filter(([k])=>k!=='w'||ADMIN||vals('products').some(p=>p.whPriceK>0)).map(([k,t])=>`<label class="chk flrCk"><input type="checkbox" data-flr-tur="${k}" ${FLR.tur.includes(k)?'checked':''}><span>${t}</span></label>`).join('')+chk('flrKdv',FLR.kdv,'“Fiyatlarımıza KDV dahildir” notu'))}
   ${bol('qr','Instagram ve QR kodları','Listenin altında çıkar',`<label class="field"><span>Instagram kullanıcı adı</span><input id="flrIg" value="${esc(FLR.igAd||SET().ig||'')}" placeholder="ör. magazaadi" autocapitalize="off" spellcheck="false"></label>
    ${chk('flrIgQr',FLR.igQr,'Instagram QR’ı')}${chk('flrKayitQr',FLR.kayitQr,'Müşteri kayıt QR’ı (kalıcı)'+(SET().kayitQr?'':' — önce <a href="#musteriler">Müşteriler</a> ekranında oluşturun'))}
    <label class="field"><span>Ek QR bağlantısı (isteğe bağlı: site, WhatsApp)</span><input id="flrQr" value="${esc(FLR.qr)}" placeholder="https://…" inputmode="url"></label>`)}
   ${bol('logo','Logolar','Sayfa başı, markasız ürün, Instagram; bir kez yüklenir',`  <div class="row flrLg"><div style="width:120px;height:56px;display:flex;align-items:center;justify-content:center;background:#f4efe6;border-radius:8px;flex:none">${bl?`<img src="${esc(bl)}" alt="Sayfa başı logosu" style="max-width:110px;max-height:48px">`:`<b style="font-family:Georgia,serif;letter-spacing:.12em">${esc(flrMagazaAdi())}</b>`}</div>
   <div class="m"><div class="t">Sayfa başı logosu</div><div class="d">Her sayfanın başında hep bu çıkar. Yüklenmezse “${esc(flrMagazaAdi())}” yazısı basılır.</div></div>
   ${ADMIN?`<div class="bar" style="gap:6px"><button type="button" class="btn s" data-a="flrBLogo">${bl?'Değiştir':'Yükle'}</button>${bl?'<button type="button" class="btn s d" data-a="flrBLogoSil">Kaldır</button>':''}</div>`:''}</div>
  <div class="row flrLg"><div style="width:120px;height:56px;display:flex;align-items:center;justify-content:center;background:#f4efe6;border-radius:8px;flex:none">${ml?`<img src="${esc(ml)}" alt="Mağaza logosu" style="max-width:110px;max-height:48px">`:`<b style="font-family:Georgia,serif;letter-spacing:.12em">${esc(flrMagazaAdi())}</b>`}</div>
   <div class="m"><div class="t">Markasız ürünlerin logosu</div><div class="d">Markası ya da marka logosu olmayan satırlarda çıkar; yoksa mağaza adı yazılır. Ürünlere marka vermek için: <a href="#markalogo">Marka logoları › Ürünlere ata</a></div></div>
   ${ADMIN?`<div class="bar" style="gap:6px"><button type="button" class="btn s" data-a="flrMLogo">${ml?'Değiştir':'Yükle'}</button>${ml?'<button type="button" class="btn s d" data-a="flrMLogoSil">Kaldır</button>':''}</div>`:''}</div>
  <div class="row flrLg"><div style="width:120px;height:56px;display:flex;align-items:center;justify-content:center;background:#f4efe6;border-radius:8px;flex:none">${igl?`<img src="${esc(igl)}" alt="Instagram simgesi" style="max-width:110px;max-height:48px">`:'<span class="muted">Yok</span>'}</div>
   <div class="m"><div class="t">Instagram simgesi</div><div class="d">Listenin altında Instagram adınızın yanında çıkar. Resmî simgeyi (PNG) bir kez yükleyin; yoksa “Instagram” yazılır.</div></div>
   ${ADMIN?`<div class="bar" style="gap:6px"><button type="button" class="btn s" data-a="flrILogo">${igl?'Değiştir':'Yükle'}</button>${igl?'<button type="button" class="btn s d" data-a="flrILogoSil">Kaldır</button>':''}</div>`:''}</div>`)}
  <input type="file" id="flrIIn" accept="image/png,image/webp,image/jpeg,image/svg+xml" hidden><input type="file" id="flrBIn" accept="image/png,image/webp,image/jpeg,image/svg+xml" hidden><input type="file" id="flrMIn" accept="image/png,image/webp,image/jpeg,image/svg+xml" hidden>
   <div class="acts" style="flex-wrap:wrap;gap:8px;margin-top:12px"><button type="button" class="btn s" data-a="flrKayitEkle">Bu ayarları kaydet</button><button type="button" class="btn s" data-a="flrSifirla">Sıfırla</button></div>
  </section></div>`};
const r72=render;render=function(...a){const s=r72.apply(this,a);setTimeout(()=>{const k=$('#flrQ');if(!k||k.dataset.b)return;k.dataset.b=1;
  const txt={flrQ:'q',flrBaslik:'baslik',flrAlt:'alt',flrQr:'qr',flrInd:'ind',flrIg:'igAd'},sel={flrKat:'kat',flrMarka:'marka',flrSira:'sira',flrBoy:'boy'},cb={flrKayitQr:'kayitQr',flrIgQr:'igQr',flrStok:'stok',flrYuv:'yuv',flrFoto:'foto',flrBc:'bc',flrGrup:'grup',flrKdv:'kdv'};
  for(const [id,f] of Object.entries(txt))$('#'+id)?.addEventListener('input',e=>{FLR[f]=f==='ind'?Math.max(0,Math.min(90,parseInt(e.target.value,10)||0)):e.target.value;flrTetik()});
  for(const [id,f] of Object.entries(sel))$('#'+id)?.addEventListener('change',e=>{FLR[f]=e.target.value;flrTetik()});
  for(const [id,f] of Object.entries(cb))$('#'+id)?.addEventListener('change',e=>{FLR[f]=e.target.checked;flrTetik()});
  document.querySelectorAll('[data-flr-tur]').forEach(i=>i.addEventListener('change',()=>{FLR.tur=[...document.querySelectorAll('[data-flr-tur]:checked')].map(x=>x.dataset.flrTur);flrTetik()}));
  $('#flrKayit')?.addEventListener('change',e=>{const o=flrKayitlar()[e.target.value];if(!o)return;FLR={...FLR_VARS,...o};flrKaydet();render()});
  $('#flrMIn')?.addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!ADMIN)return;try{const img=await seLogoHazirla(f);await put('media','magaza-logo',{img,at:nowISO()});audit('Mağaza logosu yüklendi','Fiyat listesi/etiket');toast('Mağaza logosu kaydedildi');render()}catch(x){toast(x&&x.message==='büyük'?'Dosya 3 MB’tan büyük.':'Logo işlenemedi.',1)}});
  $('#flrBIn')?.addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!ADMIN)return;try{const img=await seLogoHazirla(f);await put('media','baslik-logo',{img,at:nowISO()});audit('Sayfa başı logosu yüklendi','Renkli fiyat listesi');toast('Logo kaydedildi');render()}catch(x){toast(x&&x.message==='büyük'?'Dosya 3 MB’tan büyük.':'Logo işlenemedi.',1)}});
  $('#flrIIn')?.addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!ADMIN)return;try{const img=await seLogoHazirla(f);await put('media','ig-logo',{img,at:nowISO()});audit('Instagram simgesi yüklendi','Renkli fiyat listesi');toast('Instagram simgesi kaydedildi');render()}catch(x){toast(x&&x.message==='büyük'?'Dosya 3 MB’tan büyük.':'Simge işlenemedi.',1)}});
  flrOnizle()},0);return s};
A.flrILogo=()=>{if(ADMIN)$('#flrIIn')?.click()};
A.flrILogoSil=async()=>{if(!ADMIN)return;if(!await ask('Instagram simgesi kaldırılsın mı? Yerine “Instagram” yazılır.','Kaldır',1))return;await del('media','ig-logo');audit('Instagram simgesi kaldırıldı','');render()};
A.flrBLogo=()=>{if(ADMIN)$('#flrBIn')?.click()};
A.flrBLogoSil=async()=>{if(!ADMIN)return;if(!await ask('Sayfa başı logosu kaldırılsın mı? Yerine mağaza adı yazılır.','Kaldır',1))return;await del('media','baslik-logo');audit('Sayfa başı logosu kaldırıldı','');render()};
A.flrMLogo=()=>{if(ADMIN)$('#flrMIn')?.click()};
A.flrMLogoSil=async()=>{if(!ADMIN)return;if(!await ask('Markasız ürünlerin logosu kaldırılsın mı? Yerine mağaza adı yazılır.','Kaldır',1))return;await del('media','magaza-logo');audit('Mağaza logosu kaldırıldı','');render()};
A.flrKayitEkle=()=>{sheet('Liste ayarlarını kaydet',`<label class="field"><span>Ad</span><input name="ad" required maxlength="40" value="${esc(flrBaslik())}"></label><p class="muted">Bu cihazda saklanır; sonra tek dokunuşla aynı listeyi alırsınız.</p>`,'Kaydet',f=>{const ad=String(f.ad||'').trim().slice(0,40);if(!ad)return false;const o=flrKayitlar();o[ad]={...FLR};flrKayitYaz(o);toast('Kaydedildi');setTimeout(render,0);return true})};
A.flrKayitSil=async()=>{const v=$('#flrKayit')?.value;if(!v)return toast('Önce kayıtlı listeyi seçin.',1);if(!await ask(v+' silinsin mi?','Sil',1))return;const o=flrKayitlar();delete o[v];flrKayitYaz(o);render()};
A.flrSifirla=()=>{FLR={...FLR_VARS};flrKaydet();render()};
/* Modül 68'deki fiyat listesi penceresine ve Marka logoları ekranına bağlantı */
const flA=A.fiyatListe;A.fiyatListe=function(...a){const r=flA.apply(this,a);setTimeout(()=>{const ac=document.querySelector('[data-a="flXls"]')?.parentElement;if(ac&&!ac.querySelector('[data-a="flrGit"]')){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.a='flrGit';b.textContent='🎨 Renkli logolu A4';ac.appendChild(b)}},0);return r};
A.flrGit=()=>{closeSheet();location.hash='#renkliliste'};
const mlV=V.markalogo;V.markalogo=()=>mlV().replace('<label class="field" style="margin-top:10px"><span>Ara</span>',`<p class="muted" style="margin:10px 0 0">Logosu olmayan markalarda mağaza logosu kullanılır: <a href="#renkliliste">Renkli fiyat listesi</a> ekranından yükleyin.</p><label class="field" style="margin-top:10px"><span>Ara</span>`);
