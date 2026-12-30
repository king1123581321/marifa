/* ================= Modül 69 — Sepet etiketi (yüksek kaliteli fiyat kartı) =================
   - Ürün listesinde her satırın yanında 🧺 düğmesi ve ürün kartında "Sepet etiketi yazdır".
   - Düzen: krem kâğıt dokusu + yumuşak ışık gölgesi, çift çerçeve, mağaza adı, çizgi, marka (ya da marka logosu),
     açıklama, fiyat hapı, alt bilgi satırı. 300 dpi; 15×10 cm (ya da 10×7 cm).
   - Çıktı: PNG (tek etiket) ya da A4 PDF (kesim çizgili, 2 ya da 6 adet).
   - Marka adı ürüne (`products.marka`), varsayılan mağaza adı/alt yazı ayarlara (yalnızca yönetici) kaydedilir.
   - Marka logosu isteğe bağlı: kullanıcının yüklediği dosya `media/mlogo-<marka>` (PNG, saydamlık korunur). Program logo çizmez.
   - Fiyat kuruştan yazılır; maliyet yazılmaz. Müşteri ekranı ve fiyat izni olmayan terzi kullanamaz. */
const SE_IZIN=()=>!['screen'].includes(ROLE)&&(ROLE!=='tailor'||!!SET().tailorPrice);
const SE_BOY={b:{ad:'15 × 10 cm',w:1772,h:1181,mmW:150,mmH:100,a4:2},k:{ad:'10 × 7 cm',w:1181,h:827,mmW:100,mmH:70,a4:6},t:{ad:'10 × 10 cm etiket yazıcısı',w:800,h:800,mmW:100,mmH:100,a4:0,termal:1},t6:{ad:'10 × 10 cm · 6’lı küçük etiket',w:800,h:800,mmW:100,mmH:100,a4:0,termal:1,alti:1},r6:{ad:'10 × 10 cm · 6’lı renkli (Epson)',w:2362,h:2362,mmW:100,mmH:100,a4:0,renkli6:1,alti:1}};
/* t: termal etiket yazıcısı (ör. Argox OS-2140D, 203 dpi = 8 nokta/mm). Yalnızca siyah-beyaz: doku, gölge ve gri dolgu yok; fiyat hapı çerçeveli. */
const seSlug=t=>String(t||'').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
const seFiyat=(k,u)=>{if(!Number.isInteger(k)||k<=0)return '';const tl=Math.floor(k/100),kr=k%100;return '₺'+tl.toLocaleString('tr-TR')+(kr?','+String(kr).padStart(2,'0'):'')+(u==='m'?' / metre':'')};
function seVarsayilan(p){const m=(p.marka||'').trim();let ac=p.etiketAciklama||[p.size,String(p.name||'').replace(new RegExp('^'+m.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*','i'),'')].filter(Boolean).join(' ');
  return {magaza:SET().sepetMagaza||SET().name||'MARİFA',marka:m,aciklama:ac.trim(),fiyatK:p.priceK||0,u:U(p),alt:SET().sepetAlt||('Sipariş & Bilgi: WhatsApp'+(SET().ig?' / Instagram @'+String(SET().ig).replace(/^@/,''):'')),boy:UI.seBoy||'b',logo:seLogoTercih(),bc:p.bc||'',barkod:seBarkodTercih()}}
let SE=null;
const seBarkodTercih=()=>{try{return localStorage.getItem('marifa.etiketBarkod')==='1'}catch(e){return !!UI.seBarkod}};
const seLogoTercih=()=>{try{return localStorage.getItem('marifa.etiketLogo')!=='0'}catch(e){return UI.seLogoT!==false}};
const seLogoTercihYaz=v=>{UI.seLogoT=v;try{localStorage.setItem('marifa.etiketLogo',v?'1':'0')}catch(e){}};
/* logoyu termal için siyah-beyaz küçük tuvale çevir */
function seLogoSB(img,mw,mh){const o=Math.min(mw/img.width,mh/img.height),w=Math.max(1,Math.round(img.width*o)),h=Math.max(1,Math.round(img.height*o)),t=document.createElement('canvas');t.width=w;t.height=h;const tx=t.getContext('2d');tx.fillStyle='#fff';tx.fillRect(0,0,w,h);tx.drawImage(img,0,0,w,h);const id=tx.getImageData(0,0,w,h),pp=id.data;for(let i=0;i<pp.length;i+=4){const v=(pp[i]*.299+pp[i+1]*.587+pp[i+2]*.114)<160?0:255;pp[i]=pp[i+1]=pp[i+2]=v;pp[i+3]=255}tx.putImageData(id,0,0);return t}
const seBarkodYaz=v=>{UI.seBarkod=v;try{localStorage.setItem('marifa.etiketBarkod',v?'1':'0')}catch(e){}};
/* --- çizim --- */
const SE_SERIF='"Cormorant Garamond","Cormorant","Cinzel","Trajan Pro","Libre Baskerville","Times New Roman",Georgia,serif',SE_SANS='"Avenir Next","Segoe UI",system-ui,sans-serif';
function seAralik(x,t,px,yy,ara,hiza){/* harf aralıklı yazı (canvas letterSpacing yoksa elle) */
  if('letterSpacing' in x){x.letterSpacing=ara+'px';const w=x.measureText(t).width-ara;x.textAlign='left';x.fillText(t,hiza==='c'?px-w/2:px,yy);x.letterSpacing='0px';return w}
  const ws=[...t].map(c=>x.measureText(c).width),w=ws.reduce((a,b)=>a+b,0)+ara*(ws.length-1);let cx=hiza==='c'?px-w/2:px;x.textAlign='left';[...t].forEach((c,i)=>{x.fillText(c,cx,yy);cx+=ws[i]+ara});return w}
/* --- Barkod: geçerli EAN-13 ise EAN-13, değilse Code 128 (rakam çiftlerinde C, diğerlerinde B) --- */
const SE_C128=['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
function seC128Bits(t){t=String(t);const sayi=/^\d+$/.test(t)&&t.length%2===0&&t.length>=4;const kod=[];if(sayi){kod.push(105);for(let i=0;i<t.length;i+=2)kod.push(+t.slice(i,i+2))}else{kod.push(104);for(const ch of t){const c=ch.charCodeAt(0);if(c<32||c>126)return '';kod.push(c-32)}}
  let top=kod[0];for(let i=1;i<kod.length;i++)top+=kod[i]*i;kod.push(top%103,106);let b='';for(const k of kod){const w=SE_C128[k];for(let i=0;i<w.length;i++)b+=(i%2?'0':'1').repeat(+w[i])}return b}
function seBarkodBits(bc){bc=String(bc||'').trim();if(!bc)return '';if(typeof eanOk==='function'&&eanOk(bc))return eanBits(bc);return /^[\x20-\x7e]{1,40}$/.test(bc)?seC128Bits(bc):''}
/* ortası cx, üstü y; genişlik en çok maxW (modül tam sayı piksel), yükseklik h; altına kod yazısı */
function seBarkod(x,bc,cx,y,maxW,h,fs,ink){const bits=seBarkodBits(bc);if(!bits)return 0;const sessiz=10,m=Math.max(1,Math.floor(maxW/(bits.length+2*sessiz))),w=m*bits.length,x0=Math.round(cx-w/2);
  x.fillStyle='#fff';x.fillRect(x0-sessiz*m,y-m*2,w+2*sessiz*m,h+fs*1.4+m*4);x.fillStyle=ink||'#000';for(let i=0;i<bits.length;i++)if(bits[i]==='1')x.fillRect(x0+i*m,y,m,h);
  x.font=`600 ${fs}px ${SE_SANS}`;x.textAlign='center';x.fillText(String(bc).trim(),cx,y+h+fs*1.1);x.textAlign='left';return h+fs*1.4}
/* Uzun yazı: önce aynı boyutta 2 satıra böl (ortaya en yakın boşluktan); yine sığmazsa küçült */
function seIkiSatir(x,t,w,fam,max,size){t=String(t||'').trim();const olc=(s2,a)=>{x.font=`${w} ${s2}px ${fam}`;return Math.max(...a.map(l=>x.measureText(l).width))};
  if(olc(size,[t])<=max)return {sat:[t],fs:size};const sp=[...t.matchAll(/ /g)].map(m=>m.index);
  if(!sp.length){let s2=size;while(s2>12&&olc(s2,[t])>max)s2-=2;return {sat:[t],fs:s2}}
  const i=sp.reduce((a,b)=>Math.abs(b-t.length/2)<Math.abs(a-t.length/2)?b:a),sat=[t.slice(0,i),t.slice(i+1)];let s2=size;while(s2>12&&olc(s2,sat)>max)s2-=2;return {sat,fs:s2}}
function seYazSatir(x,r,w,fam,ic,y){x.font=`${w} ${r.fs}px ${fam}`;x.textAlign='center';r.sat.forEach((l,i)=>x.fillText(l,ic,y+i*Math.round(r.fs*1.15)));return y+(r.sat.length-1)*Math.round(r.fs*1.15)}
function seSigdir(x,t,font,max,start,ara){let s=start;for(;s>16;s-=2){x.font=font.replace('§',s);const w=('letterSpacing' in x)?(x.letterSpacing=ara(s)+'px',x.measureText(t).width):x.measureText(t).width+ara(s)*(t.length-1);if('letterSpacing' in x)x.letterSpacing='0px';if(w<=max)break}return s}
async function seCiz(d,logoImg){const B=SE_BOY[d.boy]||SE_BOY.b;if(B.termal)return seCizTermal(d,logoImg,B);if(B.renkli6)return seCizRenkli6(d,B);const W=B.w,H=B.h,k=W/1772,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  /* kâğıt */
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#F7F2EA');g.addColorStop(1,'#EFE8DC');x.fillStyle=g;x.fillRect(0,0,W,H);
  /* ışık-gölge bantları (pencere ışığı) */
  x.save();x.filter=`blur(${Math.round(60*k)}px)`;x.globalAlpha=d.mini?.05:.10;x.fillStyle='#6b5a44';x.translate(W*.1,-H*.2);x.rotate(.42);
  for(let i=0;i<5;i++){x.fillRect(i*W*.26,-H*.3,W*.07,H*2.2)}x.restore();x.filter='none';
  x.save();x.filter=`blur(${Math.round(90*k)}px)`;x.globalAlpha=.10;const rg=x.createRadialGradient(W*.85,H*.15,10,W*.85,H*.15,W*.6);rg.addColorStop(0,'#fff');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.fillRect(0,0,W,H);x.restore();x.filter='none';
  /* doku: ince gren + birkaç lif */
  if(!d.mini){const id=x.getImageData(0,0,W,H),p=id.data;let s=1234567;for(let i=0;i<p.length;i+=4){s=(s*1103515245+12345)&0x7fffffff;const n=((s>>16)&15)-7;p[i]+=n;p[i+1]+=n;p[i+2]+=n}x.putImageData(id,0,0)}
  if(!d.mini){x.save();x.globalAlpha=.08;x.strokeStyle='#8a7a66';x.lineWidth=1.2*k;let s2=99;const rnd=()=>(s2=(s2*16807)%2147483647)/2147483647;for(let i=0;i<70;i++){const px=rnd()*W,py=rnd()*H,a=rnd()*6.28,l=(6+rnd()*14)*k;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+Math.cos(a)*l*.6,py+Math.sin(a+.5)*l*.6,px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}x.restore()}
  /* çift çerçeve */
  const C=d.mini?'#9C8A6E':'#B9A88F';x.strokeStyle=C;x.lineWidth=(d.mini?5:3)*k;const m1=Math.round(52*k),m2=Math.round(66*k);x.strokeRect(m1,m1,W-2*m1,H-2*m1);x.lineWidth=1.6*k;x.strokeRect(m2,m2,W-2*m2,H-2*m2);
  const bcV=d.barkod&&seBarkodBits(d.bc)?d.bc:'',sk=bcV&&d.mini;const ink=d.mini?'#1A120D':'#2B211B',ic=W/2,max=W-2*m2-120*k;x.fillStyle=ink;x.textBaseline='alphabetic';
  /* mağaza adı */
  const mag=String(d.magaza||'').toLocaleUpperCase('tr');const wM=d.mini?'700':'500';let fs=seSigdir(x,mag,wM+' §px '+SE_SERIF,max*.8,Math.round((d.mini?118:84)*k),s=>s*.28);x.font=`${wM} ${fs}px ${SE_SERIF}`;
  const yMag=Math.round(H*(d.mini?.17:.205)+fs*.35);const wMag=seAralik(x,mag,ic,yMag,fs*.28,'c');
  const lw=Math.max(wMag*1.05,W*.48),yL=yMag+Math.round(42*k);x.fillStyle='#A8977D';x.fillRect(ic-lw/2,yL,lw,Math.max(2,2*k));x.fillStyle=ink;
  /* marka: logo ya da yazı */
  let yAlt;const yMarkaOrta=H*(sk?.36:d.mini?.40:.455);
  if(logoImg&&d.logo){const mh=H*.2,mw=W*.55,o=Math.min(mw/logoImg.width,mh/logoImg.height);const lw2=logoImg.width*o,lh=logoImg.height*o;x.drawImage(logoImg,ic-lw2/2,yMarkaOrta-lh/2-10*k,lw2,lh);yAlt=yMarkaOrta+lh/2+Math.round(58*k)}
  else{const mk=String(d.marka||'').toLocaleUpperCase('tr');if(mk){fs=seSigdir(x,mk,(d.mini?'600':'500')+' §px '+SE_SERIF,max,Math.round((sk?105:d.mini?130:96)*k),s=>s*.2);x.font=`500 ${fs}px ${SE_SERIF}`;seAralik(x,mk,ic,Math.round(yMarkaOrta+fs*.35),fs*.2,'c');yAlt=Math.round(yMarkaOrta+fs*.35+(sk?70:84)*k)}else yAlt=Math.round(yMarkaOrta+20*k)}
  /* açıklama */
  if(d.aciklama){const wt=d.mini?'700':'400',r=seIkiSatir(x,d.aciklama,wt,SE_SANS,max,Math.round((sk?82:d.mini?100:50)*k));yAlt=seYazSatir(x,r,wt,SE_SANS,ic,yAlt)+Math.round(30*k)}
  /* fiyat hapı */
  const fy=seFiyat(d.fiyatK,d.u);if(fy){const yP=bcV?Math.max(yAlt+Math.round(22*k),H*(d.mini?.47:.53)):d.mini?Math.max(yAlt+Math.round(62*k),H*.62):Math.max(yAlt+Math.round(40*k),H*.66);const fF=bcV?(d.mini?125:88):d.mini?205:98;x.font=`${d.mini?800:700} ${Math.round(fF*k)}px ${SE_SERIF}`;x.textAlign='center';const tw=x.measureText(fy).width,ph=Math.round((bcV?(d.mini?155:130):d.mini?270:150)*k),pw=Math.min(W-2*m2-40*k,tw+Math.round(150*k)),px=ic-pw/2,py=yP;
    x.fillStyle='#D9CCB7';x.beginPath();if(x.roundRect)x.roundRect(px,py,pw,ph,ph/2);else x.rect(px,py,pw,ph);x.fill();x.fillStyle=ink;x.fillText(fy,ic,py+ph/2+Math.round((bcV?(d.mini?44:30):d.mini?72:34)*k));if(bcV)seBarkod(x,bcV,ic,py+ph+Math.round(22*k),W*(d.mini?.62:.5),Math.round((d.mini?100:110)*k),Math.round((d.mini?34:34)*k),'#000')}
  /* alt bilgi */
  if(d.alt&&!d.mini){fs=seSigdir(x,d.alt,'400 §px '+SE_SANS,max,Math.round(36*k),()=>0);x.font=`400 ${fs}px ${SE_SANS}`;x.fillStyle=ink;x.textAlign='center';x.fillText(d.alt,ic,H-m2-Math.round(62*k))}
  x.textAlign='left';return cv}
/* 6'lı: 10×10 cm etiket 2 sütun × 3 satır küçük fiyat etiketine bölünür (her biri ~50 × 33 mm); kesim çizgileri kesikli */
async function seCizAlti(d,B){const W=B.w,H=B.h,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#000';x.strokeStyle='#000';
  const cw=W/2,ch=H/3,ids=(d.slots&&d.slots.length?d.slots:[d.id]).slice(0,6);
  x.setLineDash([10,8]);x.lineWidth=2;x.beginPath();x.moveTo(cw,6);x.lineTo(cw,H-6);[1,2].forEach(r=>{x.moveTo(6,ch*r);x.lineTo(W-6,ch*r)});x.stroke();x.setLineDash([]);
  for(let i=0;i<6;i++){const pid=ids[i];if(!pid)continue;const p=S.products[pid];if(!p)continue;const v=pid===d.id?d:{...seVarsayilan(p),magaza:d.magaza,logo:d.logo};const lg=v.logo!==false&&v.marka?await seLogo(v.marka):null;
    const ox=(i%2)*cw,oy=Math.floor(i/2)*ch,ic=ox+cw/2,max=cw-36;x.textAlign='left';x.textBaseline='alphabetic';
    x.lineWidth=2;x.strokeRect(ox+12,oy+12,cw-24,ch-24);
    const mag=String(v.magaza||'').toLocaleUpperCase('tr');let fs=seSigdir(x,mag,'700 §px '+SE_SERIF,max*.8,22,s=>s*.2);x.font=`700 ${fs}px ${SE_SERIF}`;seAralik(x,mag,ic,oy+44,fs*.2,'c');x.fillRect(ic-max*.32,oy+52,max*.64,2);
    let y=oy+52;const mk=String(v.marka||'').toLocaleUpperCase('tr');
    if(lg){const t=seLogoSB(lg,max*.7,40);x.drawImage(t,ic-t.width/2,y+8);y+=t.height+8}else if(mk){fs=seSigdir(x,mk,'700 §px '+SE_SERIF,max,34,s=>s*.08);x.font=`700 ${fs}px ${SE_SERIF}`;y+=fs+12;seAralik(x,mk,ic,y,fs*.08,'c')}
    const bc6=d.barkod&&seBarkodBits(p.bc)?p.bc:'';const ac=v.aciklama||(mk?'':p.name);if(ac){const L=oy+ch-(bc6?122:96);let f=32,r;for(;f>=14;f-=2){r=seIkiSatir(x,ac,'700',SE_SANS,max,f);if(y+r.fs+8+(r.sat.length-1)*Math.round(r.fs*1.15)+r.fs*.25<=L)break}y+=r.fs+8;y=seYazSatir(x,r,'700',SE_SANS,ic,y)}
    const fy=seFiyat(v.fiyatK,v.u);if(fy){const fp=bc6?46:62;x.font=`900 ${fp}px ${SE_SERIF}`;x.textAlign='center';let tw=x.measureText(fy).width;if(tw>max-10){x.font=`900 ${Math.floor(fp*(max-10)/tw)}px ${SE_SERIF}`}x.fillText(fy,ic,oy+ch-(bc6?82:30))}if(bc6)seBarkod(x,bc6,ic,oy+ch-72,max*.9,30,13,'#000');x.textAlign='left'}
  const id=x.getImageData(0,0,W,H),pp=id.data;for(let i=0;i<pp.length;i+=4){const q=pp[i]<150?0:255;pp[i]=pp[i+1]=pp[i+2]=q;pp[i+3]=255}x.putImageData(id,0,0);return cv}
/* Renkli 6'lı: 10×10 cm sayfa (300 dpi) 2×3 küçük renkli etiket; her biri büyük çizilip yumuşak küçültülür (keskin yazı) */
async function seCizRenkli6(d,B){const W=B.w,H=B.h,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const cw=Math.floor(W/2),ch=Math.floor(H/3),ids=(d.slots&&d.slots.length?d.slots:[d.id]).slice(0,6);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  for(let i=0;i<6;i++){const pid=ids[i];if(!pid||!S.products[pid])continue;const p=S.products[pid],v=pid===d.id?{...d}:{...seVarsayilan(p),magaza:d.magaza,barkod:d.barkod,logo:d.logo};
    const big=await seCiz({...v,boy:'b',mini:1},v.logo!==false?await seLogo(v.marka):null);x.drawImage(big,(i%2)*cw+1,Math.floor(i/2)*ch+1,cw-2,ch-2)}
  x.strokeStyle='#bbb';x.lineWidth=1;x.setLineDash([8,8]);x.beginPath();x.moveTo(cw,0);x.lineTo(cw,H);[1,2].forEach(r=>{x.moveTo(0,ch*r);x.lineTo(W,ch*r)});x.stroke();x.setLineDash([]);return cv}
async function seCizTermal(d,logoImg,B){if(B.alti)return seCizAlti(d,B);const W=B.w,H=B.h,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const ink='#000',ic=W/2,m1=24,m2=34,max=W-2*m2-40;x.strokeStyle=ink;x.lineWidth=4;x.strokeRect(m1,m1,W-2*m1,H-2*m1);x.lineWidth=2;x.strokeRect(m2,m2,W-2*m2,H-2*m2);x.fillStyle=ink;x.textBaseline='alphabetic';
  const mag=String(d.magaza||'').toLocaleUpperCase('tr');let fs=seSigdir(x,mag,'600 §px '+SE_SERIF,max*.86,52,s=>s*.24);x.font=`600 ${fs}px ${SE_SERIF}`;const yMag=118;const wMag=seAralik(x,mag,ic,yMag,fs*.24,'c');
  x.fillRect(ic-Math.max(wMag*1.05,W*.5)/2,yMag+26,Math.max(wMag*1.05,W*.5),3);
  let y=yMag+26+40;
  if(logoImg&&d.logo){const mh=150,mw=W*.62,o=Math.min(mw/logoImg.width,mh/logoImg.height),lw=logoImg.width*o,lh=logoImg.height*o;
    const t=document.createElement('canvas');t.width=Math.max(1,Math.round(lw));t.height=Math.max(1,Math.round(lh));const tx=t.getContext('2d');tx.fillStyle='#fff';tx.fillRect(0,0,t.width,t.height);tx.drawImage(logoImg,0,0,t.width,t.height);
    const id=tx.getImageData(0,0,t.width,t.height),pp=id.data;for(let i=0;i<pp.length;i+=4){const v=(pp[i]*.299+pp[i+1]*.587+pp[i+2]*.114)<160?0:255;pp[i]=pp[i+1]=pp[i+2]=v;pp[i+3]=255}tx.putImageData(id,0,0);
    x.drawImage(t,ic-lw/2,y+10,lw,lh);y+=lh+70}
  else{const mk=String(d.marka||'').toLocaleUpperCase('tr');if(mk){fs=seSigdir(x,mk,'600 §px '+SE_SERIF,max,66,s=>s*.16);x.font=`600 ${fs}px ${SE_SERIF}`;y+=fs+30;seAralik(x,mk,ic,y,fs*.16,'c');y+=60}else y+=40}
  if(d.aciklama){const r=seIkiSatir(x,d.aciklama,'500',SE_SANS,max,40);y=seYazSatir(x,r,'500',SE_SANS,ic,y)+24}
  const fy=seFiyat(d.fiyatK,d.u);if(fy){x.font=`800 76px ${SE_SERIF}`;x.textAlign='center';let tw=x.measureText(fy).width;if(tw>max-60){x.font=`800 ${Math.floor(76*(max-60)/tw)}px ${SE_SERIF}`;tw=x.measureText(fy).width}
    const bcT=d.barkod&&seBarkodBits(d.bc)?d.bc:'';const ph=118,pw=Math.min(max,tw+90),py=Math.max(y+26,H-m2-ph-96-(bcT?150:0));x.lineWidth=5;x.beginPath();if(x.roundRect)x.roundRect(ic-pw/2,py,pw,ph,ph/2);else x.rect(ic-pw/2,py,pw,ph);x.stroke();x.fillText(fy,ic,py+ph/2+26);if(bcT)seBarkod(x,bcT,ic,py+ph+18,W*.7,100,24,'#000')}
  if(d.alt){fs=seSigdir(x,d.alt,'500 §px '+SE_SANS,max,26,()=>0);x.font=`500 ${fs}px ${SE_SANS}`;x.textAlign='center';x.fillText(d.alt,ic,H-m2-30)}
  /* termal yazıcı gri basamaz: tamamen siyah/beyaza çevir */
  const id=x.getImageData(0,0,W,H),pp=id.data;for(let i=0;i<pp.length;i+=4){const v=pp[i]<150?0:255;pp[i]=pp[i+1]=pp[i+2]=v;pp[i+3]=255}x.putImageData(id,0,0);x.textAlign='left';return cv}
/* Etiket yazıcısına doğrudan yazdır: sayfa boyutu etiket kadar (yazıcı sürücüsünde de 100×100 mm kâğıt seçilmeli) */
async function seYazdir(cv,B){const url=cv.toDataURL('image/png'),f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const dc=f.contentDocument;dc.open();dc.write(`<!doctype html><html><head><title>Sepet etiketi</title><style>@page{size:${B.mmW}mm ${B.mmH}mm;margin:0}html,body{margin:0;padding:0}img{width:${B.mmW}mm;height:${B.mmH}mm;display:block;${B.termal?'image-rendering:pixelated':''}}</style></head><body><img alt=""></body></html>`);dc.close();
  const im=dc.querySelector('img');await new Promise(ok=>{im.onload=ok;im.onerror=ok;im.src=url});f.contentWindow.focus();f.contentWindow.print();setTimeout(()=>f.remove(),60e3)}
/* Birden çok sayfayı doğrudan yazdırma penceresine gönder (PDF indirmeden). sayfalar: [{cv, x, y}] mm konumlarıyla; boyut mm */
async function seYazdirSayfa(sayfalar,pw,ph,renkli){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const dc=f.contentDocument;dc.open();dc.write(`<!doctype html><html><head><title>Etiketler</title><style>@page{size:${pw}mm ${ph}mm;margin:0}html,body{margin:0;padding:0}.s{position:relative;width:${pw}mm;height:${ph}mm;overflow:hidden;page-break-after:always;break-after:page}.s:last-child{page-break-after:auto;break-after:auto}img{position:absolute;display:block}</style></head><body></body></html>`);dc.close();
  const yuk=[];for(const sy of sayfalar){const d=dc.createElement('div');d.className='s';for(const it of sy){const im=dc.createElement('img');im.style.cssText=`left:${it.x}mm;top:${it.y}mm;width:${it.w}mm;height:${it.h}mm`;yuk.push(new Promise(ok=>{im.onload=ok;im.onerror=ok}));im.src=it.cv.toDataURL('image/png');d.appendChild(im)}dc.body.appendChild(d)}
  await Promise.all(yuk);await new Promise(r=>setTimeout(r,150));f.contentWindow.focus();f.contentWindow.print();setTimeout(()=>f.remove(),120e3)}
const seDogrudanYazdir=()=>window.MARIFA_DESKTOP||!/claude\.ai|claudeusercontent/.test(location.host);
A.seYaz=async()=>{if(!SE)return;const B=SE_BOY[SE.boy]||SE_BOY.b,cv=await seCiz(SE,await seLogo(SE.marka));await seKaydetMarka();
  if(window.MARIFA_DESKTOP||!/claude\.ai|claudeusercontent/.test(location.host))return seYazdir(cv,B);
  return A.sePdf()};
async function seLogo(marka){const r=S.media&&S.media['mlogo-'+seSlug(marka)];if(!r||!r.img)return null;return await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=r.img})}
/* --- pencere --- */
A.sepetEtiket=async b=>{if(!SE_IZIN())return toast('Bu rolde etiket yazdırılamaz.',1);const id=b.dataset.id,p=S.products[id];if(!p)return;
  SE={id,...seVarsayilan(p)};seAc()};
function seSlotHtml(){const sl=SE.slots||(SE.slots=Array(6).fill(SE.id));const q=String(UI.seQ||'').toLocaleLowerCase('tr');
  const aday=q.length>1?vals('products').filter(p=>String(p.name+' '+(p.color||'')+' '+(p.bc||'')).toLocaleLowerCase('tr').includes(q)).slice(0,6):[];
  return `<div class="field"><span>Etiketteki 6 ürün</span><div class="list">${sl.map((id,i)=>{const p=S.products[id];return `<div class="row"><div class="m"><div class="t">${i+1}. ${esc(p?p.name:'(boş)')}</div><div class="d">${p?esc(seFiyat(p.priceK,U(p))):''}</div></div>${sl.length>1?`<button type="button" class="btn s" data-a="seSlotSil" data-i="${i}" aria-label="${i+1}. etiketi boşalt">×</button>`:''}</div>`}).join('')}</div>
   <div class="bar" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn s" data-a="seSlotHepsi">Hepsi bu ürün</button><button type="button" class="btn s" data-a="seSlotBos">Yalnızca 1. dolu</button></div>
   <label class="field" style="margin-top:8px"><span>Başka ürün ekle (boş ya da son kutuya)</span><input id="seAra" type="search" value="${esc(UI.seQ||'')}" placeholder="Ürün adı ya da barkod"></label>
   <div class="list" id="seAday">${aday.map(p=>`<button type="button" class="row" data-a="seSlotEkle" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(seFiyat(p.priceK,U(p)))}</div></div><span class="btn s">+</span></button>`).join('')}</div>
   <small class="muted">Marka ve açıklama her ürünün kendi kaydından gelir; yukarıdaki alanlar yalnızca bu ürünün kutularını değiştirir.</small></div>`}
A.seSlotSil=b=>{SE.slots[+b.dataset.i]='';seAc()};
A.seSlotHepsi=()=>{SE.slots=Array(6).fill(SE.id);seAc()};
A.seSlotBos=()=>{SE.slots=[SE.id,'','','','',''];seAc()};
A.seSlotEkle=b=>{const sl=SE.slots;let i=sl.indexOf('');if(i<0)i=sl.lastIndexOf(SE.id)>0?sl.lastIndexOf(SE.id):5;sl[i]=b.dataset.id;UI.seQ='';seAc()};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='seAra'){UI.seQ=e.target.value;const l=$('#seAday');if(!l)return;const q=UI.seQ.toLocaleLowerCase('tr');
  l.innerHTML=q.length>1?vals('products').filter(p=>String(p.name+' '+(p.color||'')+' '+(p.bc||'')).toLocaleLowerCase('tr').includes(q)).slice(0,6).map(p=>`<button type="button" class="row" data-a="seSlotEkle" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(seFiyat(p.priceK,U(p)))}</div></div><span class="btn s">+</span></button>`).join(''):''}});
function seLogoHtml(){const d=SE,logoVar=!!(S.media&&S.media['mlogo-'+seSlug(d.marka)]);return `<div class="field"><span>Marka logosu (isteğe bağlı)</span><div class="bar" style="flex-wrap:wrap;gap:8px">
     ${ADMIN?`<button type="button" class="btn" data-a="seLogoYukle">${logoVar?'Logoyu değiştir':'Logo yükle (PNG)'}</button>`:(logoVar?'':'<span class="muted">Logo yalnızca yönetici yükleyebilir.</span>')}
     ${logoVar?`<label class="chk" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="seLogoKul" ${d.logo?'checked':''}> Logoyu kullan</label>${ADMIN?'<button type="button" class="btn d" data-a="seLogoSil">Logoyu kaldır</button>':''}`:''}</div>
     <small class="muted">Markanın kendi logo dosyasını yükleyin; saydam PNG en iyi sonucu verir. Logo bu marka için kaydedilir. <a href="#markalogo" data-a="closeSheet">Tüm marka logoları</a></small></div>`}
function seLogoBagla(){$('#seLogoKul')?.addEventListener('change',e=>{SE.logo=e.target.checked;seLogoTercihYaz(SE.logo);seOnizle()})}
function seAc(){const d=SE,p=S.products[d.id];if(!p)return;
  sheet('Sepet etiketi',`<canvas id="seOn" style="width:100%;height:auto;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.12);background:#f4efe6" aria-label="Etiket önizlemesi"></canvas>
   <label class="field"><span>Mağaza adı</span><input id="seMag" value="${esc(d.magaza)}"></label>
   <label class="field"><span>Marka</span><input id="seMarka" value="${esc(d.marka)}" placeholder="ör. Maisonette, Özdilek"></label>
   <div id="seLogoAlan">${seLogoHtml()}</div>
   <label class="field"><span>Açıklama</span><input id="seAc" value="${esc(d.aciklama)}" placeholder="ör. 50x90 Kadife Havlu"></label>
   <label class="field"><span>Fiyat (₺)</span><input id="seFy" inputmode="decimal" value="${esc(d.fiyatK?(d.fiyatK/100).toFixed(2).replace('.',','):'')}"><small class="muted">Yalnızca etikete yazılır; ürün fiyatı değişmez.</small></label>
   <label class="field"><span>Alt satır</span><input id="seAlt" value="${esc(d.alt)}"></label>
   <label class="chk" style="display:flex;gap:8px;align-items:center;margin:6px 0 10px"><input type="checkbox" id="seBk" ${d.barkod?'checked':''} ${p.bc?'':'disabled'}> Barkodlu etiket${p.bc?` <span class="muted">(${esc(p.bc)})</span>`:' <span class="muted">— bu üründe barkod yok</span>'}</label>
   <div class="field"><span>Boyut</span>${SEG('seBoy',Object.entries(SE_BOY).map(([k,v])=>[k,v.ad]),d.boy,1)}</div>
   ${(SE_BOY[d.boy]||SE_BOY.b).alti?seSlotHtml():''}
   <div class="acts" style="margin-top:12px;flex-wrap:wrap">${(SE_BOY[d.boy]||SE_BOY.b).renkli6?'<button type="button" class="btn p" data-a="seYaz">🖨 Yazdır (100×100 mm)</button><button type="button" class="btn" data-a="sePdf">PDF (100×100 mm)</button>':(SE_BOY[d.boy]||SE_BOY.b).termal?'<button type="button" class="btn p" data-a="seYaz">🖨 Etiket yazıcısına yazdır</button><button type="button" class="btn" data-a="sePdf">PDF (10×10 cm)</button>':`<button type="button" class="btn p" data-a="sePdf">A4 PDF (${(SE_BOY[d.boy]||SE_BOY.b).a4} adet)</button>`}<button type="button" class="btn" data-a="sePng">PNG indir</button>${ADMIN?'<button type="button" class="btn" data-a="seVars">Mağaza adı / alt satırı varsayılan yap</button>':''}</div>
   ${(SE_BOY[d.boy]||SE_BOY.b).renkli6?'<p class="muted" style="font-size:13px">Mürekkepli yazıcı (Epson vb.): yazdırma penceresinde kâğıt boyutu 100 × 100 mm (yoksa yazıcı ayarlarından “Kullanıcı tanımlı” 100 × 100 mm ekleyin), kâğıt türü fotoğraf/etiket, kalite “Yüksek”, ölçek %100, kenar boşluğu Yok seçin.</p>':''}
   ${(SE_BOY[d.boy]||SE_BOY.b).termal?'<p class="muted" style="font-size:13px">Etiket yazıcısı siyah-beyaz basar. Bilgisayarda yazıcının sürücüsü kurulu olmalı; yazdırma penceresinde kâğıt boyutu 100 × 100 mm, kenar boşluğu “Yok”, ölçek “%100” seçin.</p>':''}
   <input type="file" id="seLogoIn" accept="image/png,image/webp,image/jpeg,image/svg+xml" hidden>`);
  setTimeout(()=>{const bag=(sel,k,f)=>{const e=$(sel);if(e)e.addEventListener('input',()=>{SE[k]=f?f(e.value):e.value;seOnizle()})};
    bag('#seMag','magaza');bag('#seAc','aciklama');bag('#seAlt','alt');bag('#seFy','fiyatK',v=>{const m=String(v).trim().replace(/\./g,'').match(/^(\d{1,7})(?:,(\d{1,2}))?$/);return m?parseInt(m[1],10)*100+parseInt((m[2]||'0').padEnd(2,'0'),10):0});
    const mk=$('#seMarka');if(mk){mk.addEventListener('input',()=>{SE.marka=mk.value;seOnizle()});mk.addEventListener('change',()=>{const al=$('#seLogoAlan');if(al){al.innerHTML=seLogoHtml();seLogoBagla()}})}
    seLogoBagla();
    $('#seBk')?.addEventListener('change',e=>{SE.barkod=e.target.checked;seBarkodYaz(SE.barkod);seOnizle()});
    $('#seLogoIn')?.addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!SE.marka.trim())return toast('Önce marka adını yazın.',1);
      try{const img=await seLogoHazirla(f);await put('media','mlogo-'+seSlug(SE.marka),{img,marka:SE.marka.trim(),at:nowISO()});SE.logo=true;toast('Logo kaydedildi');seAc()}catch(x){toast('Logo işlenemedi.',1)}});
    seOnizle()},0)}
async function seLogoHazirla(f){if(f.size>3e6)throw new Error('büyük');const b=await createImageBitmap(f),s=Math.min(1,900/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/png')}
let seZam=0;function seOnizle(){clearTimeout(seZam);seZam=setTimeout(async()=>{const on=$('#seOn');if(!on||!SE)return;const B0=SE_BOY[SE.boy]||{},cv=await seCiz({...SE,boy:B0.termal||B0.renkli6?SE.boy:'k'},await seLogo(SE.marka));on.width=cv.width;on.height=cv.height;on.getContext('2d').drawImage(cv,0,0)},120)}
A.seLogoYukle=()=>{if(ADMIN)$('#seLogoIn')?.click()};
A.seLogoSil=async()=>{if(!ADMIN||!SE)return;const k='mlogo-'+seSlug(SE.marka);if(!S.media||!S.media[k])return;await del('media',k);SE.logo=false;toast('Logo kaldırıldı');seAc()};
const seSeg=A.seg;A.seg=function(b,...r){if(b&&b.dataset&&b.dataset.k==='seBoy'){SE.boy=UI.seBoy=b.dataset.v;seAc();return}return seSeg.call(this,b,...r)};
async function seKaydetMarka(){const p=S.products[SE.id];if(!p)return;const m=SE.marka.trim();if((p.marka||'')!==m){const x={...clone(p),marka:m};delete x.id;try{await put('products',SE.id,x)}catch(e){}}}
const seAd=ext=>'MARIFA_SepetEtiketi_'+(String(S.products[SE.id]?.name||'urun').replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/g,'_').slice(0,40))+'.'+ext;
A.sePng=async()=>{if(!SE)return;const cv=await seCiz(SE,await seLogo(SE.marka));const bl=await new Promise(ok=>cv.toBlob(ok,'image/png'));await seKaydetMarka();await saveOk(seAd('png'),await bl.arrayBuffer())};
A.sePdf=async()=>{if(!SE)return;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  toast('PDF hazırlanıyor…');const B=SE_BOY[SE.boy]||SE_BOY.b,cv=await seCiz(SE,await seLogo(SE.marka)),url=cv.toDataURL(B.termal?'image/png':'image/jpeg',.95),{jsPDF}=window.jspdf;
  if(B.termal||B.renkli6){const pdf=new jsPDF({unit:'mm',format:[B.mmW,B.mmH]});pdf.addImage(cv.toDataURL('image/png'),'PNG',0,0,B.mmW,B.mmH,undefined,'FAST');await seKaydetMarka();return saveOk(seAd('pdf'),pdf.output('arraybuffer'))}
  const pdf=new jsPDF({unit:'mm',format:'a4'});
  const sut=B.a4===6?2:1,sat=B.a4===6?3:2,gx=(210-sut*B.mmW)/(sut+1),gy=(297-sat*B.mmH)/(sat+1);pdf.setDrawColor(180);pdf.setLineWidth(.2);
  for(let r=0;r<sat;r++)for(let c=0;c<sut;c++){const px=gx+c*(B.mmW+gx),py=gy+r*(B.mmH+gy);pdf.addImage(url,'JPEG',px,py,B.mmW,B.mmH);
    [[px,py],[px+B.mmW,py],[px,py+B.mmH],[px+B.mmW,py+B.mmH]].forEach(([a,b2])=>{const sx=a===px?-1:1,sy=b2===py?-1:1;pdf.line(a+sx*1.5,b2,a+sx*5,b2);pdf.line(a,b2+sy*1.5,a,b2+sy*5)})}
  await seKaydetMarka();await saveOk(seAd('pdf'),pdf.output('arraybuffer'))};
A.seVars=async()=>{if(!ADMIN||!SE)return;await put('settings','main',{...clone(SET()),sepetMagaza:SE.magaza.trim(),sepetAlt:SE.alt.trim()}).catch(()=>{});toast('Varsayılan kaydedildi')};
/* --- düğmeler: ürün listesi satırları ve ürün kartı --- */
(()=>{const st=document.createElement('style');st.textContent=`.seSat{display:flex;align-items:stretch;gap:6px}.seSat>button.row{flex:1;min-width:0}.seSat>.seBtn{flex:0 0 auto;width:48px;border-radius:12px;background:var(--fill);border:0;font-size:20px;cursor:pointer}.seSat>.seBtn:hover{filter:brightness(.96)}`;document.head.appendChild(st)})();
const render69=render;render=function(...a){const r=render69.apply(this,a);try{const v=$('#view');if(v&&route()==='urunler'&&SE_IZIN())v.querySelectorAll('.list>button.row[data-a="prod"][data-id]').forEach(rw=>{if(rw.parentElement.classList.contains('seSat'))return;const w=document.createElement('div');w.className='seSat';rw.before(w);w.appendChild(rw);const b=document.createElement('button');b.type='button';b.className='seBtn';b.dataset.a='sepetEtiket';b.dataset.id=rw.dataset.id;b.title='Sepet etiketi yazdır';b.setAttribute('aria-label','Sepet etiketi yazdır: '+(S.products[rw.dataset.id]?.name||''));b.textContent='🧺';w.appendChild(b)})}catch(e){console.error(e)}return r};
const prodSheet69=prodSheet;prodSheet=function(id,...r){const x=prodSheet69.call(this,id,...r);try{if(id&&S.products[id]&&SE_IZIN()){const sb=$('#shB');if(sb&&!sb.querySelector('[data-a="sepetEtiket"]')){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.a='sepetEtiket';b.dataset.id=id;b.textContent='🧺 Sepet etiketi yazdır';b.style.marginBottom='10px';sb.prepend(b)}}}catch(e){console.error(e)}return x};
/* --- Etiket sepeti: ürün listesindeki 🧺 ürünü sepete ekler; 6 ürün olunca 10×10 cm 6'lı etiket yazdırma penceresi açılır.
   Sepet bu cihazda tutulur (tarayıcı belleği); fiyatlar yazdırma anında ürün kaydından okunur. */
const ES_ANAHTAR='marifa.etiketSepeti';
const esAl=()=>{try{const a=JSON.parse(localStorage.getItem(ES_ANAHTAR)||'[]');return Array.isArray(a)?a.filter(id=>S.products[id]).slice(0,60):[]}catch(e){return UI.esBellek||[]}};
const esYaz=a=>{UI.esBellek=a;try{localStorage.setItem(ES_ANAHTAR,JSON.stringify(a))}catch(e){}};
A.esEkle=b=>{if(!SE_IZIN())return;const id=b.dataset.id;if(!S.products[id])return;const a=esAl();a.push(id);esYaz(a);const n=a.length;
  if(n%6===0){toast('Etiket sepeti doldu: '+n+' ürün · yazdırma açılıyor');esAc()}else{toast('Etiket sepetine eklendi · '+(n%6)+'/6');esRozet()}};
function esRozet(){const v=$('#view');if(!v||route()!=='urunler')return;let r=$('#esRozet');const n=esAl().length;
  if(!n){r&&r.remove();return}
  if(!r){r=document.createElement('button');r.type='button';r.id='esRozet';r.className='btn p';r.dataset.a='esAc';r.style.cssText='position:sticky;top:8px;z-index:20;margin:0 0 10px;display:inline-flex;gap:8px;align-items:center';v.prepend(r)}
  r.textContent=`🧺 Etiket sepeti: ${n} ürün${n>=6?' · Yazdır':' · '+(n%6)+'/6'}`;r.setAttribute('aria-label','Etiket sepeti, '+n+' ürün')}
A.esAc=()=>esAc();
function esAc(){setTimeout(()=>{$('#esBk')?.addEventListener('change',e=>seBarkodYaz(e.target.checked));$('#esLg')?.addEventListener('change',e=>seLogoTercihYaz(e.target.checked))},0);const a=esAl(),n=a.length,tam=Math.floor(n/6);
  sheet('Etiket sepeti',`<p class="muted" style="margin-top:0">Her 10 × 10 cm etikete 6 küçük fiyat etiketi basılır. ${n<6?`Yazdırmak için ${6-n} ürün daha ekleyin (ürün listesindeki 🧺).`:`${tam} etiket (${tam*6} ürün) yazdırılmaya hazır.`}</p>
   <div class="list">${a.map((id,i)=>{const p=S.products[id];return `<div class="row"><div class="m"><div class="t">${i+1}. ${esc(p.name)}</div><div class="d">${esc(pvar(p))} · ${esc(seFiyat(p.priceK,U(p)))}</div></div><button type="button" class="btn s" data-a="esSil" data-i="${i}" aria-label="${esc(p.name)} çıkar">×</button></div>${(i+1)%6===0&&i<n-1?'<hr style="border:0;border-top:1px dashed var(--line);margin:6px 0">':''}`}).join('')||'<p class="empty">Sepet boş.</p>'}</div>
   ${n?`<label class="chk" style="display:flex;gap:8px;align-items:center;margin:10px 0 0"><input type="checkbox" id="esBk" ${seBarkodTercih()?'checked':''}> Barkodlu etiket</label><label class="chk" style="display:flex;gap:8px;align-items:center;margin:6px 0 0"><input type="checkbox" id="esLg" ${seLogoTercih()?'checked':''}> Marka logosu (yüklenmiş markalarda) <a href="#markalogo" class="muted" data-a="closeSheet" style="margin-left:6px">Logolar</a></label>`:''}
   <div class="acts" style="margin-top:12px;flex-wrap:wrap">${n>=6?`<button type="button" class="btn p" data-a="esYazdir">🖨 İlk 6'yı yazdır (etiket yazıcısı)</button><button type="button" class="btn" data-a="esPdf">PDF 10×10 (${tam} etiket)</button>`:''}${n?`<button type="button" class="btn p" data-a="esRenkli">🖨 Renkli 10×10 yazdır (Epson) · ${Math.ceil(n/6)} sayfa</button><button type="button" class="btn" data-a="esA4">🖨 A4'e yazdır · ${Math.ceil(n/6)} sayfa</button><button type="button" class="btn s" data-a="esRenkliPdf">PDF olarak indir</button>`:''}${n?'<button type="button" class="btn d" data-a="esBosalt">Sepeti boşalt</button>':''}</div>
   ${n>=6?'<p class="muted" style="font-size:13px">Etiket yazıcısı: Argox yazıcısını seçin; kâğıt 100 × 100 mm, ölçek %100, kenar boşluğu Yok.</p>':''}
   ${n?'<p class="muted" style="font-size:13px">Renkli 10×10: Epson’da kâğıt boyutu 100 × 100 mm (Kullanıcı tanımlı), kalite Yüksek, ölçek %100, kenar boşluğu Yok. Her sayfaya 6 renkli etiket.</p>':''}
   ${n?'<p class="muted" style="font-size:13px">A4 yazıcı: A4 yapışkanlı etiket kâğıdına her sayfaya 6 renkli etiket (10 × 7 cm) basılır. Yazdırırken kâğıt A4, ölçek %100 (“Gerçek boyut”) seçin; kesim çizgilerinden kesin.</p>':''}`)}
A.esSil=b=>{const a=esAl();a.splice(+b.dataset.i,1);esYaz(a);esAc();esRozet()};
A.esBosalt=async()=>{if(!(await ask('Etiket sepeti boşaltılsın mı?','Boşalt',1)))return;esYaz([]);esAc();esRozet()};
const esVeri=ids=>({...seVarsayilan(S.products[ids[0]]),id:ids[0],slots:ids,boy:'t6',logo:seLogoTercih(),barkod:seBarkodTercih()});
A.esYazdir=async()=>{const a=esAl();if(a.length<6)return;const ids=a.slice(0,6),cv=await seCiz(esVeri(ids)),B=SE_BOY.t6;
  if(window.MARIFA_DESKTOP||!/claude\.ai|claudeusercontent/.test(location.host))await seYazdir(cv,B);else{await A.esPdf();}
  setTimeout(async()=>{if(await ask('Etiket düzgün basıldı mı? Basılan 6 ürün sepetten çıkarılsın.','Evet, çıkar')){esYaz(esAl().slice(6));esAc();esRozet()}},1500)};
A.esPdf=async()=>{const a=esAl(),tam=Math.floor(a.length/6);if(!tam)return;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:[100,100]});for(let i=0;i<tam;i++){if(i)pdf.addPage([100,100]);const cv=await seCiz(esVeri(a.slice(i*6,i*6+6)));pdf.addImage(cv.toDataURL('image/png'),'PNG',0,0,100,100)}
  await saveOk('MARIFA_EtiketSepeti_'+today().replace(/-/g,'')+'.pdf',pdf.output('arraybuffer'))};
/* Renkli 10×10 cm (Epson): her sayfa 100×100 mm, 6 renkli küçük etiket; 300 dpi */
A.esRenkli=async()=>{const a=esAl();if(!a.length)return;if(!seDogrudanYazdir())return A.esRenkliPdf();toast('Yazdırma hazırlanıyor…');
  const sy=[];for(let i=0;i*6<a.length;i++){const ids=a.slice(i*6,i*6+6);sy.push([{cv:await seCiz({...seVarsayilan(S.products[ids[0]]),id:ids[0],slots:ids,boy:'r6',logo:seLogoTercih()}),x:0,y:0,w:100,h:100}])}
  await seYazdirSayfa(sy,100,100,1);setTimeout(async()=>{if(await ask('Etiketler basıldı mı? Basılan ürünler sepetten çıkarılsın.','Evet, çıkar')){esYaz([]);esAc();esRozet()}},2000)};
A.esRenkliPdf=async()=>{const a=esAl();if(!a.length)return;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  toast('Renkli etiketler hazırlanıyor…');const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:[100,100]});
  for(let i=0;i*6<a.length;i++){if(i)pdf.addPage([100,100]);const ids=a.slice(i*6,i*6+6),cv=await seCiz({...seVarsayilan(S.products[ids[0]]),id:ids[0],slots:ids,boy:'r6',logo:seLogoTercih()});pdf.addImage(cv.toDataURL('image/png'),'PNG',0,0,100,100,undefined,'FAST')}
  await saveOk('MARIFA_Etiketler_10x10_renkli_'+today().replace(/-/g,'')+'.pdf',pdf.output('arraybuffer'));
  setTimeout(async()=>{if(await ask('Etiketler basıldı mı? Basılan ürünler sepetten çıkarılsın.','Evet, çıkar')){esYaz([]);esAc();esRozet()}},1500)};
/* A4 (mürekkepli/lazer yazıcı): sepetteki ürünler 10×7 cm renkli etiket olarak her A4'e 6 adet; kesim işaretli */
A.esA4=async()=>{const a=esAl();if(!a.length)return;if(!seDogrudanYazdir())return A.esA4Pdf();toast('Yazdırma hazırlanıyor…');const B=SE_BOY.k,gx=(210-2*B.mmW)/3,gy=(297-3*B.mmH)/4,sy=[];
  for(let i=0;i<a.length;i++){if(i%6===0)sy.push([]);const k=i%6,p=S.products[a[i]],d={...seVarsayilan(p),id:a[i],boy:'k',logo:seLogoTercih()};sy[sy.length-1].push({cv:await seCiz(d,await seLogo(d.marka)),x:gx+(k%2)*(B.mmW+gx),y:gy+Math.floor(k/2)*(B.mmH+gy),w:B.mmW,h:B.mmH})}
  await seYazdirSayfa(sy,210,297,1);setTimeout(async()=>{if(await ask('Etiketler basıldı mı? Basılan ürünler sepetten çıkarılsın.','Evet, çıkar')){esYaz([]);esAc();esRozet()}},2000)};
A.esA4Pdf=async()=>{const a=esAl();if(!a.length)return;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  toast('A4 etiketler hazırlanıyor…');const B=SE_BOY.k,{jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'}),gx=(210-2*B.mmW)/3,gy=(297-3*B.mmH)/4;pdf.setDrawColor(180);pdf.setLineWidth(.2);
  for(let i=0;i<a.length;i++){if(i&&i%6===0)pdf.addPage();const k=i%6,c=k%2,r=Math.floor(k/2),px=gx+c*(B.mmW+gx),py=gy+r*(B.mmH+gy),p=S.products[a[i]];
    const d={...seVarsayilan(p),id:a[i],boy:'k',logo:seLogoTercih()},cv=await seCiz(d,await seLogo(d.marka));pdf.addImage(cv.toDataURL('image/png'),'PNG',px,py,B.mmW,B.mmH,undefined,'FAST');
    [[px,py],[px+B.mmW,py],[px,py+B.mmH],[px+B.mmW,py+B.mmH]].forEach(([x0,y0])=>{const sx=x0===px?-1:1,sy=y0===py?-1:1;pdf.line(x0+sx*1.5,y0,x0+sx*5,y0);pdf.line(x0,y0+sy*1.5,x0,y0+sy*5)})}
  await saveOk('MARIFA_Etiketler_A4_'+today().replace(/-/g,'')+'.pdf',pdf.output('arraybuffer'));
  setTimeout(async()=>{if(await ask('Etiketler basıldı mı? Basılan ürünler sepetten çıkarılsın.','Evet, çıkar')){esYaz([]);esAc();esRozet()}},1500)};
/* ürün listesi düğmesi artık etiket sepetine ekler; tek ürün etiketi ürün kartındaki düğmeyle */
const render70=render;render=function(...a){const r=render70.apply(this,a);try{if(route()==='urunler'){document.querySelectorAll('#view .seSat>.seBtn[data-a="sepetEtiket"]').forEach(b=>{b.dataset.a='esEkle';b.title='Etiket sepetine ekle';b.setAttribute('aria-label','Etiket sepetine ekle: '+(S.products[b.dataset.id]?.name||''))});esRozet()}}catch(e){console.error(e)}return r};
