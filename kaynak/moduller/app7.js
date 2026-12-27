/* ================= MODÜL 18–20 ================= */
['gifttix','credits','referrals','feedback','display','transfers'].forEach(c=>{if(!COLS.includes(c))COLS.push(c);if(!S[c])S[c]={}});
MET.bal='Hediye kartı';
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function rcode(n){const a=new Uint8Array(n);crypto.getRandomValues(a);return Array.from(a,b=>ALPH[b%32]).join('')}
const LOY=()=>({ref:10000,gDays:30,gUrl:'',...(SET().loy||{})});
const wbal=w=>vals('credits').filter(c=>c.w===w).reduce((a,c)=>a+(c.amt||0),0);
const trUp=s=>String(s||'').toLocaleUpperCase('tr').replace(/Ç/g,'C').replace(/Ğ/g,'G').replace(/İ/g,'I').replace(/Ö/g,'O').replace(/Ş/g,'S').replace(/Ü/g,'U').replace(/[^A-Z0-9]/g,'');
const F7='-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Roboto,Arial,sans-serif';
async function qrCanvas(text,px){await qrReady();if(!window.QRCode)return null;const d=document.createElement('div');new QRCode(d,{text,width:px,height:px,correctLevel:QRCode.CorrectLevel.M});const o=d.querySelector('canvas');if(!o)return null;
  // qrcodejs kendi tuvalini kısa süre sonra gizler (yerine <img> koyar); bu yüzden çizimin kopyası döndürülür, ekranda boş kutu kalmaz
  const c=document.createElement('canvas');c.width=o.width;c.height=o.height;c.getContext('2d').drawImage(o,0,0);c.style.cssText='display:block;max-width:100%;height:auto';return c}
function wrapText(x,t,X,Y,mw,lh,max){const ws=String(t||'').split(/\s+/);let l='',n=0;for(const w of ws){if(x.measureText(l+w).width>mw&&l){x.fillText(l.trim(),X,Y+n*lh);n++;l='';if(max&&n>=max)return Y+n*lh}l+=w+' '}if(l.trim()){x.fillText(l.trim(),X,Y+n*lh);n++}return Y+n*lh}
/* Özel etiketler (hediye kartı, kargo, koli) Modül 13 yazıcılarından basılır */
const drawTpl0=drawTpl;drawTpl=function(t,d,dpm,o){return t&&t.canvasFn?t.canvasFn(dpm):drawTpl0(t,d,dpm,o)};
function printPick(title,groups,note){const ps=prns();
  sheet(title,`${note?`<p class="muted">${note}</p>`:''}<div class="list">${Object.values(ps).map(p=>`<button type="button" class="row" data-a="pp7" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${p.lang==='pdf'?'PDF dosyası':p.lang.toUpperCase()+' komut dosyası'}</div></div><span style="color:var(--blue)">Bas</span></button>`).join('')}</div>`,null);PP7=groups}
let PP7=null;A.pp7=async b=>{if(PP7)await printGroups(PP7,b.dataset.id,1)};

/* ---------- M18.2 Kumaş ve oda önizleyici ---------- */
const PV={pid:'',scene:'bed',room:null,rect:null,sw:null,split:50};
const SCN=[['bed','Yatak odası'],['curtain','Salon perde'],['crib','Bebek odası'],['photo','Kendi odanız']];
function swatchTile(){const p=S.products[PV.pid];return new Promise(res=>{const src=PV.sw||(p?photo(p.id):'');if(src){const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;return}
  const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),hx=(p?.colors||[]).find(k=>/^#[0-9a-f]{6}$/i.test(k.hex||''))?.hex||'#c9b9a6';x.fillStyle=hx;x.fillRect(0,0,160,160);x.globalAlpha=.08;for(let i=0;i<160;i+=4){x.fillStyle=i%8?'#000':'#fff';x.fillRect(0,i,160,2)}res(c)})}
function pat(x,img,scale,rot){const p=x.createPattern(img,'repeat');if(p&&p.setTransform){const m=new DOMMatrix();m.rotateSelf(rot||0);m.scaleSelf(scale,scale);p.setTransform(m)}return p}
function shade(x,path,stops,op){x.save();x.clip(path);x.globalCompositeOperation=op||'multiply';stops();x.restore()}
function sceneBed(x,W,H,fill){
  const g=x.createLinearGradient(0,0,0,H*.62);g.addColorStop(0,'#efe9e1');g.addColorStop(1,'#ddd4c8');x.fillStyle=g;x.fillRect(0,0,W,H*.62);
  const f=x.createLinearGradient(0,H*.62,0,H);f.addColorStop(0,'#b69a7c');f.addColorStop(1,'#8f7358');x.fillStyle=f;x.fillRect(0,H*.62,W,H*.38);x.strokeStyle='rgba(0,0,0,.08)';for(let i=0;i<14;i++){x.beginPath();x.moveTo(i*W/10-200,H);x.lineTo(W/2+(i-7)*20,H*.62);x.stroke()}
  const L=x.createRadialGradient(W*.15,H*.2,10,W*.15,H*.2,W*.7);L.addColorStop(0,'rgba(255,250,235,.55)');L.addColorStop(1,'rgba(255,250,235,0)');x.fillStyle=L;x.fillRect(0,0,W,H);
  x.fillStyle='#7d6754';x.beginPath();x.roundRect(W*.2,H*.16,W*.6,H*.34,28);x.fill();x.fillStyle='rgba(255,255,255,.08)';x.beginPath();x.roundRect(W*.22,H*.18,W*.56,H*.3,22);x.fill();
  x.fillStyle='#d9cfc3';x.beginPath();x.roundRect(W*.25,H*.47,W*.5,H*.08,10);x.fill();
  const pl=(px)=>{const p=new Path2D();p.roundRect(px,H*.36,W*.2,H*.12,26);return p};
  const duvet=new Path2D();duvet.moveTo(W*.23,H*.46);duvet.bezierCurveTo(W*.4,H*.44,W*.6,H*.44,W*.77,H*.46);duvet.lineTo(W*.86,H*.86);duvet.bezierCurveTo(W*.6,H*.9,W*.4,H*.9,W*.14,H*.86);duvet.closePath();
  for(const p of [pl(W*.27),pl(W*.53)]){x.fillStyle=fill;x.fill(p);shade(x,p,()=>{const s=x.createLinearGradient(0,H*.36,0,H*.48);s.addColorStop(0,'#fff');s.addColorStop(1,'#b8b0a6');x.fillStyle=s;x.fillRect(0,0,W,H)})}
  x.fillStyle=fill;x.fill(duvet);
  shade(x,duvet,()=>{const s=x.createLinearGradient(0,H*.45,0,H*.9);s.addColorStop(0,'#ffffff');s.addColorStop(.5,'#eeeae4');s.addColorStop(1,'#a99f93');x.fillStyle=s;x.fillRect(0,0,W,H);x.strokeStyle='rgba(80,70,60,.35)';x.lineWidth=10;x.filter='blur(6px)';[[.35,.5,.3,.85],[.52,.48,.55,.88],[.68,.5,.74,.86]].forEach(([a,b,c,d])=>{x.beginPath();x.moveTo(W*a,H*b);x.quadraticCurveTo(W*(a+c)/2+30,H*(b+d)/2,W*c,H*d);x.stroke()});x.filter='none'});
  shade(x,duvet,()=>{x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=6;[[.4,.5,.37,.86],[.6,.5,.63,.87]].forEach(([a,b,c,d])=>{x.beginPath();x.moveTo(W*a,H*b);x.quadraticCurveTo(W*(a+c)/2-20,H*(b+d)/2,W*c,H*d);x.stroke()})},'screen');
  x.fillStyle='rgba(0,0,0,.18)';x.beginPath();x.ellipse(W*.5,H*.9,W*.38,H*.025,0,0,7);x.fill();
  x.fillStyle='#a58d73';x.fillRect(W*.04,H*.52,W*.11,H*.2);x.fillStyle='#f6e7c8';x.beginPath();x.moveTo(W*.06,H*.4);x.lineTo(W*.13,H*.4);x.lineTo(W*.12,H*.47);x.lineTo(W*.07,H*.47);x.fill();x.fillStyle='#6b5a49';x.fillRect(W*.093,H*.47,4,H*.05)}
function sceneCurtain(x,W,H,fill){
  x.fillStyle='#ece7df';x.fillRect(0,0,W,H);const f=x.createLinearGradient(0,H*.8,0,H);f.addColorStop(0,'#c8b59c');f.addColorStop(1,'#a8927a');x.fillStyle=f;x.fillRect(0,H*.8,W,H*.2);
  const sky=x.createLinearGradient(0,H*.1,0,H*.75);sky.addColorStop(0,'#bcd8f0');sky.addColorStop(1,'#eaf3fa');x.fillStyle='#fff';x.fillRect(W*.27,H*.08,W*.46,H*.68);x.fillStyle=sky;x.fillRect(W*.29,H*.1,W*.42,H*.64);x.fillStyle='#fff';x.fillRect(W*.495,H*.1,W*.01,H*.64);x.fillRect(W*.29,H*.41,W*.42,H*.01);
  x.fillStyle='#57534e';x.fillRect(W*.12,H*.05,W*.76,10);
  const panel=(x0,x1,inward)=>{const p=new Path2D();p.moveTo(x0,H*.06);p.lineTo(x1,H*.06);p.bezierCurveTo(x1+(inward?30:-30),H*.4,x1+(inward?-10:10),H*.7,x1+(inward?20:-20),H*.8);p.lineTo(x0,H*.8);p.closePath();return p};
  for(const [a,b,i] of [[W*.13,W*.34,1],[W*.87,W*.66,0]]){const p=panel(a,b,i);x.fillStyle=fill;x.fill(p);
    shade(x,p,()=>{const s=x.createLinearGradient(Math.min(a,b),0,Math.max(a,b),0);const n=9;for(let k=0;k<=n;k++){s.addColorStop(k/n,k%2?'#a79e94':'#ffffff')}x.fillStyle=s;x.fillRect(0,0,W,H);const v=x.createLinearGradient(0,0,0,H*.8);v.addColorStop(0,'#fff');v.addColorStop(1,'#d9d2ca');x.fillStyle=v;x.fillRect(0,0,W,H)})}
  x.fillStyle='#8d7c6a';x.beginPath();x.roundRect(W*.18,H*.66,W*.64,H*.16,24);x.fill();x.fillStyle='#a08f7c';x.beginPath();x.roundRect(W*.2,H*.6,W*.6,H*.1,20);x.fill()}
function sceneCrib(x,W,H,fill){
  x.fillStyle='#f3ece6';x.fillRect(0,0,W,H*.7);x.fillStyle='#e5f0f5';for(let i=0;i<9;i++){x.beginPath();x.arc(W*(.08+i*.11),H*.12+(i%2)*30,14,0,7);x.fill()}
  x.fillStyle='#d8c4ad';x.fillRect(0,H*.7,W,H*.3);
  const mat=new Path2D();mat.roundRect(W*.2,H*.5,W*.6,H*.16,14);const bump=new Path2D();bump.roundRect(W*.2,H*.3,W*.6,H*.2,20);
  for(const p of [bump,mat]){x.fillStyle=fill;x.fill(p);shade(x,p,()=>{const s=x.createLinearGradient(0,H*.3,0,H*.66);s.addColorStop(0,'#fff');s.addColorStop(1,'#bfb6ab');x.fillStyle=s;x.fillRect(0,0,W,H)})}
  x.strokeStyle='#fdfdfb';x.lineWidth=14;x.lineCap='round';x.beginPath();x.moveTo(W*.18,H*.18);x.lineTo(W*.18,H*.82);x.moveTo(W*.82,H*.18);x.lineTo(W*.82,H*.82);x.moveTo(W*.18,H*.24);x.lineTo(W*.82,H*.24);x.moveTo(W*.18,H*.72);x.lineTo(W*.82,H*.72);x.stroke();
  x.lineWidth=8;for(let i=1;i<12;i++){const px=W*.18+i*W*.64/12;x.beginPath();x.moveTo(px,H*.24);x.lineTo(px,H*.72);x.stroke()}
  x.fillStyle='rgba(0,0,0,.12)';x.beginPath();x.ellipse(W*.5,H*.86,W*.36,H*.025,0,0,7);x.fill()}
function scenePhoto(x,W,H,fill,after){const r=PV.room;if(!r){x.fillStyle='#f2f2f4';x.fillRect(0,0,W,H);x.fillStyle='#86868b';x.font=`500 34px ${F7}`;x.textAlign='center';x.fillText('Oda fotoğrafı seçin',W/2,H/2);x.textAlign='left';return}
  const s=Math.max(W/r.width,H/r.height),dw=r.width*s,dh=r.height*s;x.drawImage(r,(W-dw)/2,(H-dh)/2,dw,dh);
  const R=PV.rect;if(!R)return;const rx=R.x*W,ry=R.y*H,rw=R.w*W,rh=R.h*H;if(rw<8||rh<8)return;
  if(after){const o=document.createElement('canvas');o.width=Math.round(rw);o.height=Math.round(rh);const ox=o.getContext('2d');ox.fillStyle=fill;ox.translate(-rx,-ry);ox.fillRect(rx,ry,rw,rh);ox.setTransform(1,0,0,1,0,0);
    const src=x.getImageData(Math.round(rx),Math.round(ry),o.width,o.height),d=src.data;let lo=255,hi=0;for(let i=0;i<d.length;i+=16){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;if(l<lo)lo=l;if(l>hi)hi=l}const rg=Math.max(30,hi-lo);
    const sh=ox.createImageData(o.width,o.height);for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11,v=Math.max(0,Math.min(255,70+185*(l-lo)/rg));sh.data[i]=sh.data[i+1]=sh.data[i+2]=v;sh.data[i+3]=255}
    const sc=document.createElement('canvas');sc.width=o.width;sc.height=o.height;sc.getContext('2d').putImageData(sh,0,0);ox.globalCompositeOperation='multiply';ox.drawImage(sc,0,0);
    x.save();const p=new Path2D();p.roundRect(rx,ry,rw,rh,Math.min(rw,rh)*.06);x.clip(p);x.drawImage(o,rx,ry);x.restore()}
  else{x.save();x.strokeStyle='#0A84FF';x.lineWidth=4;x.setLineDash([14,10]);x.strokeRect(rx,ry,rw,rh);x.restore()}}
async function pvRender(){const A0=$('#pvA'),B0=$('#pvB');if(!A0||!B0)return;const W=1080,H=810;const img=await swatchTile();
  for(const [cv,after] of [[A0,true],[B0,false]]){cv.width=W;cv.height=H;const x=cv.getContext('2d');const fill=after&&img?pat(x,img,PV.scene==='curtain'?1.1:PV.scene==='crib'?.7:.9,PV.scene==='bed'?-4:0):'#f6f4f1';
    if(PV.scene==='bed')sceneBed(x,W,H,fill);else if(PV.scene==='curtain')sceneCurtain(x,W,H,fill);else if(PV.scene==='crib')sceneCrib(x,W,H,fill);else scenePhoto(x,W,H,fill,after)}
  const p=S.products[PV.pid],x=A0.getContext('2d');const bw=Math.min(W-48,560),bx=W-24-bw;x.fillStyle='rgba(255,255,255,.88)';x.beginPath();x.roundRect(bx,H-92,bw,68,18);x.fill();x.fillStyle='#1d1d1f';x.font=`600 26px ${F7}`;x.fillText(((p?[p.name,pvar(p)].filter(Boolean).join(' · '):'Kumaş')).slice(0,40),bx+20,H-52);x.fillStyle='#86868b';x.font=`500 18px ${F7}`;x.fillText((SET().name||'MARİFA')+' · önizlemedir, gerçek renk farklı olabilir',bx+20,H-28)}
function pvSheet(pid){if(pid)PV.pid=pid;if(!PV.pid){const f=vals('products').find(p=>U(p)==='m'&&photo(p.id))||vals('products').find(p=>U(p)==='m');PV.pid=f?f.id:''}
  const ms=vals('products').filter(p=>U(p)==='m').sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  sheet('Odada gör',`${!ms.length&&!PV.sw?'<p class="muted">Metre ile satılan kumaş yok. “Kumaş fotoğrafı çek” ile herhangi bir kumaşı deneyebilirsiniz.</p>':''}<div class="field" ${ms.length?'':'hidden'}><span>Kumaş</span><select id="pvP">${ms.map(p=>`<option value="${esc(p.id)}" ${p.id===PV.pid?'selected':''}>${esc(p.name)}${p.color?' · '+esc(p.color):''}${photo(p.id)?'':' (fotoğrafsız)'}</option>`).join('')}</select></div>
   <div class="acts" style="margin:-4px 0 10px"><button type="button" class="btn s" data-a="pvSw">${PV.sw?'Kumaş fotoğrafını değiştir':'Kumaş fotoğrafı çek'}</button>${PV.scene==='photo'?`<button type="button" class="btn s" data-a="pvRoom">${PV.room?'Oda fotoğrafını değiştir':'Oda fotoğrafı seç'}</button>`:''}</div>
   <div class="field">${SEG('pvS',SCN,PV.scene,1)}</div>
   ${PV.scene==='photo'?`<p class="muted" style="margin:0 0 8px">${PV.room?'Fotoğrafta yatak örtüsünün ya da perdenin olduğu alanı parmağınızla çerçeveleyin.':'Müşterinin telefonundaki oda fotoğrafını seçin.'}</p>`:''}
   <div id="pvBox" style="position:relative;border-radius:16px;overflow:hidden;background:var(--fill);touch-action:${PV.scene==='photo'?'none':'auto'};aspect-ratio:4/3"><canvas id="pvA" style="width:100%;height:100%;display:block"></canvas><canvas id="pvB" style="position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 ${100-PV.split}% 0 0)"></canvas>
    <div id="pvLine" style="position:absolute;top:0;bottom:0;left:${PV.split}%;width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.12)"></div><span class="badge" style="position:absolute;top:10px;left:10px;background:rgba(0,0,0,.55);color:#fff">Önce</span><span class="badge" style="position:absolute;top:10px;right:10px;background:rgba(0,0,0,.55);color:#fff">Sonra</span></div>
   <input id="pvR" type="range" min="0" max="100" value="${PV.split}" aria-label="Önce / sonra" style="width:100%;margin:12px 0 4px">
   <div class="acts"><button type="button" class="btn p" data-a="pvSave">Görseli kaydet</button><button type="button" class="btn g" data-a="pvWa">WhatsApp ile gönder</button></div>
   <p class="muted" style="font-size:13px">Bu önizleme cihazda hazırlanır, ücretsizdir. Renk ve desen ölçeği ekrana göre farklı görünebilir.</p>`,null,null,'pv');setTimeout(pvRender,30)}
let pvDrag=null;
document.addEventListener('pointerdown',e=>{const bx=e.target.closest&&e.target.closest('#pvBox');if(!bx||PV.scene!=='photo'||!PV.room)return;const r=bx.getBoundingClientRect();pvDrag={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,r};PV.rect={x:pvDrag.x,y:pvDrag.y,w:0,h:0};PV.split=100;e.preventDefault()});
document.addEventListener('pointermove',e=>{if(!pvDrag)return;const r=pvDrag.r,cx=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),cy=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));PV.rect={x:Math.min(cx,pvDrag.x),y:Math.min(cy,pvDrag.y),w:Math.abs(cx-pvDrag.x),h:Math.abs(cy-pvDrag.y)};pvRender()});
document.addEventListener('pointerup',()=>{if(pvDrag){pvDrag=null;PV.split=50;const b=$('#pvB'),l=$('#pvLine'),rg=$('#pvR');if(b)b.style.clipPath='inset(0 50% 0 0)';if(l)l.style.left='50%';if(rg)rg.value=50;pvRender()}});
document.addEventListener('input',e=>{if(e.target.id==='pvR'){PV.split=+e.target.value;$('#pvB').style.clipPath=`inset(0 ${100-PV.split}% 0 0)`;$('#pvLine').style.left=PV.split+'%'}});
document.addEventListener('change',e=>{if(e.target.id==='pvP'){PV.pid=e.target.value;PV.sw=null;pvSheet()}});
function pickFile(accept,cb){const i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>{const f=i.files[0];if(f)cb(f)};i.click()}
async function pvBlob(){await pvRender();return new Promise(r=>$('#pvA').toBlob(r,'image/jpeg',.9))}
Object.assign(A,{pv:b=>pvSheet(b.dataset.id||PV.pid),
  pvSw:()=>pickFile('image/*',async f=>{PV.sw=await thumb(f,700);pvSheet()}),
  pvRoom:()=>pickFile('image/*',async f=>{PV.room=await createImageBitmap(f);PV.rect=null;pvSheet()}),
  pvSave:async()=>{const bl=await pvBlob();await saveOk('MARIFA_Onizleme_'+today().replace(/-/g,'')+'.jpg',bl)},
  pvWa:async()=>{const bl=await pvBlob();const p=S.products[PV.pid]||{};await saveOk('MARIFA_Onizleme.jpg',bl);const t=`${SET().name||'MARİFA'} · ${p.name||'kumaş'}${pvar(p)?' ('+pvar(p)+')':''} odanızda böyle görünür. Görseli ekliyorum.`;window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')}});
const seg7=A.seg;A.seg=b=>{if(b.dataset.k==='pvS'){PV.scene=b.dataset.v;PV.split=50;pvSheet();return}return seg7(b)};
const katalog7=V.katalog;V.katalog=()=>katalog7().replace('<div class="bar">','<div class="bar"><button class="btn" data-a="pv">Odada gör</button>');
const prodSheet7=prodSheet;prodSheet=function(id,bc){prodSheet7(id,bc);if(id&&S.products[id]&&U(S.products[id])==='m'){const a=$('#shB .acts');(a||$('#shB')).insertAdjacentHTML('beforeend',`<button type="button" class="btn s" data-a="pv" data-id="${esc(id)}">Odada gör</button>`)}};

/* ---------- M18.3 Fiyatsız hediye değişim kartı ---------- */
function giftCardCanvas(t,dpm,wmm,hmm,qr){const W=Math.round(wmm*dpm),H=Math.round(hmm*dpm),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),u=dpm,o=S.orders[t.oid],l=o&&o.lines[t.idx]||{};
  x.fillStyle='#fff';x.fillRect(0,0,W,H);x.strokeStyle='#1d1d1f';x.lineWidth=Math.max(2,u*.35);x.strokeRect(u*2,u*2,W-u*4,H-u*4);
  x.fillStyle='#1d1d1f';x.textAlign='center';x.font=`700 ${u*7}px ${F7}`;const nm=(SET().name||'MARİFA').toLocaleUpperCase('tr');x.fillText(nm.split('').join(String.fromCharCode(8202)),W/2,u*13);
  x.font=`500 ${u*3.6}px ${F7}`;x.fillText('HEDİYE DEĞİŞİM KARTI',W/2,u*19.5);x.fillRect(W/2-u*10,u*22,u*20,Math.max(1,u*.3));
  x.font=`600 ${u*4.2}px ${F7}`;let y=wrapText(x,l.name||'',W/2,u*30,W-u*12,u*5.2,2);if(l.var){x.font=`400 ${u*3.2}px ${F7}`;y=wrapText(x,l.var,W/2,y,W-u*12,u*4,1)}
  if(t.note){x.font=`italic 400 ${u*3.6}px Georgia,serif`;y=wrapText(x,'“'+t.note+'”',W/2,y+u*3,W-u*14,u*4.6,3)}
  const qs=Math.min(W*.46,H-y-u*26);if(qr&&qs>u*12){x.imageSmoothingEnabled=false;x.drawImage(qr,W/2-qs/2,y+u*3,qs,qs);y+=qs+u*3}
  x.font=`700 ${u*4.4}px ui-monospace,Menlo,monospace`;x.fillText(t.id,W/2,y+u*6);x.font=`500 ${u*3.3}px ${F7}`;x.fillText('Son değişim tarihi: '+fD(t.until),W/2,y+u*11.5);
  x.font=`400 ${u*2.6}px ${F7}`;x.fillStyle='#6e6e73';wrapText(x,'Bu kartla ürünü son değişim tarihine kadar bir kez değiştirebilirsiniz. Kartı ve ürünü mağazamıza getirin.',W/2,H-u*9,W-u*12,u*3.2,2);x.textAlign='left';
  return c}
function giftCardText(t){const o=S.orders[t.oid],l=o&&o.lines[t.idx]||{};return [SET().name||'MARİFA','HEDİYE DEĞİŞİM KARTI',l.name||'',l.var||'',t.note||'',t.id,'Son değişim tarihi: '+fD(t.until)].join('\n')}
function giftTicketSheet(oid){const o=S.orders[oid],L=LOY();
  const ls=o.lines.map((l,k)=>({l,k})).filter(({l})=>!l.svc&&l.qty-(l.ret||0)>0);
  sheet('Hediye değişim kartı',`<p class="muted">Kartta fiyat yazmaz. Hediyeyi alan kişi ürünü kartla mağazaya getirip bir kez değiştirebilir.</p>
   <div class="list">${ls.map(({l,k})=>`<label class="row chk" style="margin:0"><input type="checkbox" name="l${k}" checked><div class="m"><div class="t">${esc(l.name)}</div><div class="d">${esc(l.var||'')} · ${lq(l,l.qty-(l.ret||0))}</div></div></label>`).join('')||'<p class="empty">Karta uygun ürün yok.</p>'}</div>
   <label class="field"><span>Hediye notu</span><input name="note" value="Güzel günlerde kullanmanız dileğiyle" maxlength="90"></label>
   <label class="field"><span>Değişim süresi (gün)</span><input name="days" inputmode="numeric" value="${L.gDays}"></label>`,'Kartı oluştur',async f=>{
    const days=Math.max(1,Math.min(365,parseInt(f.days)||L.gDays)),until=addDays(today(),days),made=[];
    for(const {l,k} of ls){if(!f['l'+k])continue;let code;for(let i=0;i<5;i++){code='MRF-H-'+rcode(6);if(!S.gifttix[code])break}
      const t={oid,idx:k,qty:l.qty-(l.ret||0),note:f.note.trim(),until,at:nowISO(),by:SELLER||''};if(await put('gifttix',code,t))made.push(code)}
    if(!made.length)return toast('Ürün seçin.',1);giftOut(made);return false});}
async function giftOut(codes){const ts=codes.map(c=>({...S.gifttix[c],id:c}));const qrs={};for(const t of ts)qrs[t.id]=await qrCanvas(t.id,240);
  window.__giftText=ts.map(giftCardText).join('\n---\n');
  GQ=qrs;const pv=giftCardCanvas(ts[0],5,80,120,qrs[ts[0].id]);
  sheet('Kart hazır',`<div style="text-align:center"><img src="${pv.toDataURL()}" alt="Hediye değişim kartı" style="width:min(260px,70%);border-radius:10px;box-shadow:var(--shadow)"></div><p class="muted" style="text-align:center">${ts.map(t=>esc(t.id)).join(' · ')}</p>
   <div class="acts"><button type="button" class="btn p" data-a="gtPrint" data-v="${esc(codes.join(','))}">Yazıcıdan bas</button><button type="button" class="btn" data-a="gtPng" data-v="${esc(codes.join(','))}">Görsel olarak kaydet</button></div>`,null)}
let GQ={};
Object.assign(A,{gtNew:b=>giftTicketSheet(b.dataset.id),
  gtPrint:b=>{const cs=b.dataset.v.split(',');printPick('Hediye kartını bas',cs.map(c=>({t:{w:80,h:120,canvasFn:dpm=>giftCardCanvasSync(c,dpm)},d:{},n:1})),'80×120 mm kart. A4 kâğıtta birden fazla kart yan yana basılır.')},
  gtPng:async b=>{for(const c of b.dataset.v.split(',')){const cv=giftCardCanvasSync(c,10);const bl=await new Promise(r=>cv.toBlob(r,'image/png'));await saveOk('MARIFA_Hediye_Karti_'+c+'.png',bl)}}});
function giftCardCanvasSync(code,dpm){return giftCardCanvas({...S.gifttix[code],id:code},dpm,80,120,GQ[code])}
function giftValue(t){const o=S.orders[t.oid];if(!o)return 0;const l=o.lines[t.idx];return l?netLine(o,l,Math.min(t.qty,l.qty-(l.ret||0)||t.qty)):0}
function giftRedeemSheet(code){const t=S.gifttix[code];if(!t){toast('Kart bulunamadı: '+code,1);return}
  const o=S.orders[t.oid],l=o&&o.lines[t.idx],bal=wbal('k:'+code),exp=t.until<today();
  if(t.red){sheet('Hediye kartı',`<div style="text-align:center"><div class="big" style="color:var(--orange)">Kullanılmış kart</div><p>Bu kart ${tm(t.red.at)} tarihinde ${esc(t.red.by||'')} tarafından değişimde kullanıldı.</p>${bal>0?`<p>Kartta kalan bakiye: <b class="num">${TL(bal)}</b></p><button type="button" class="btn p" data-a="gcUse" data-id="${esc(code)}">Bakiyeyi satışta kullan</button>`:'<p class="muted">Kartta bakiye kalmadı.</p>'}</div>`,null);return}
  if(!l){toast('Kartın bağlı olduğu satış bulunamadı.',1);return}
  const left=l.qty-(l.ret||0),val=giftValue(t);
  sheet('Hediye değişim kartı',`<div class="row" style="border:0">${l.pid&&photo(l.pid)?`<img src="${photo(l.pid)}" alt="" style="width:64px;height:64px;border-radius:12px;object-fit:cover">`:''}<div class="m"><div class="t">${esc(l.name)}</div><div class="d">${esc(l.var||'')} · ${lq(l,Math.min(t.qty,left))} · satış ${esc(t.oid)} · ${fD(o.date)}</div></div></div>
   <div class="tot b"><span>Değişim değeri</span><span class="num">${TL(val)}</span></div>
   <p class="muted">${exp?'<b style="color:var(--red)">Süresi '+fD(t.until)+' tarihinde doldu.</b> '+(ADMIN?'Yönetici olarak yine de değişim yapabilirsiniz.':'Değişim için yöneticiye danışın.'):'Son değişim tarihi '+fD(t.until)+' · '+dayDiff(t.until)+' gün kaldı.'}${t.note?' · Not: “'+esc(t.note)+'”':''}</p>
   <p class="muted">Değişim yapılınca ürün stoğa döner ve değeri bu karta bakiye olarak yazılır. Yeni ürünleri okutun; fark nakit ya da kartla alınır, artan bakiye aynı kodla sonra kullanılır.</p>`,!exp||ADMIN?'Değişim yap':null,async()=>{await giftRedeem(code);return false})}
async function giftRedeem(code){let val=0;
  const ok=await withLease('gifttix',code,async cur=>{if(!cur)return false;if(cur.red){toast('Bu kart daha önce kullanıldı ('+tm(cur.red.at)+').',1);return false}
    const o=clone(S.orders[cur.oid]);if(!o)return false;const l=o.lines[cur.idx],q=Math.min(cur.qty,l.qty-(l.ret||0));if(!(q>0)){toast('Bu ürün zaten iade edilmiş.',1);return false}
    const at=nowISO();val=netLine(o,l,q);l.ret=(l.ret||0)+q;l.del=Math.min(l.del||0,l.qty-l.ret);o.returns=[...(o.returns||[]),{at,date:today(),idx:cur.idx,qty:q,credit:val,refund:val,gx:code}];o.pays=[...(o.pays||[]),{at,date:today(),amt:-val,method:'bal',kind:'refund',gx:code}];
    const oid=cur.oid;delete o.id;if(!(await put('orders',oid,o)))return false;if(l.rem&&S.parca[l.rem])await put('parca',l.rem,{...clone(S.parca[l.rem]),st:'stok'});
    const t2={...cur};delete t2.id;t2.red={at,by:SELLER||''};t2.val=val;await put('gifttix',code,t2);
    await put('credits','gx_'+code,{w:'k:'+code,amt:val,why:'Hediye değişimi',ref:oid,at,by:SELLER||''});return true});
  if(!ok)return;closeSheet();UI.gc=code;UI.pay=UI.pay==='inst'?'cash':UI.pay;toast('Değişim kaydedildi · kart bakiyesi '+TL(val));if(route()!=='satis')location.hash='satis';else schedule()}
A.gcUse=b=>{UI.gc=b.dataset.id;closeSheet();if(UI.pay==='inst')UI.pay='cash';if(route()!=='satis')location.hash='satis';else schedule()};
A.gcOff=()=>{UI.gc='';schedule()};
A.gcScan=()=>sheet('Hediye kartı / çek okut',`<p class="muted">Kartın QR kodunu okutun ya da kodu yazın.</p><label class="field"><span>Kod</span><input name="c" autocomplete="off" placeholder="MRF-H-…" style="text-transform:uppercase"></label><button type="button" class="btn s" data-a="photo" data-m="sale">Fotoğraftan oku</button>`,'Aç',f=>{const c=String(f.c||'').trim().toUpperCase();if(!c)return toast('Kodu yazın.',1);closeSheet();scanCode(c);return false});
const scan7=scanCode;scanCode=function(c){const s=String(c).trim().toUpperCase();if(/^MRF-H-[A-Z0-9]{6}$/.test(s)){beep();giftRedeemSheet(s);return}if(/^MRF-C-[A-Z0-9]{6}$/.test(s)&&window.voucherSheet){beep();voucherSheet(s);return}return scan7(c)};

/* ---------- M18.4 Arkadaşını getir ---------- */
function refCodeFor(c){if(c.rc)return c.rc;const base=(trUp((c.name||'').split(' ')[0])||'MARIFA').slice(0,8);const used=new Set(vals('customers').map(x=>x.rc).filter(Boolean));for(let i=0;i<200;i++){const k=base+String(10+Math.floor(Math.random()*90));if(!used.has(k))return k}return base+rcode(3)}
const custByRef=code=>{code=trUp(code).replace(/^MARIFA/,'');return code?vals('customers').find(c=>c.rc&&(c.rc===code||trUp(c.rc)===code)):null};
async function ensureRef(cid){const c=S.customers[cid];if(!c)return '';if(c.rc)return c.rc;const rc=refCodeFor(c),o=clone(c);delete o.id;o.rc=rc;await put('customers',cid,o);return rc}
function refMsg(c){const st=SET(),L=LOY(),ig=IG().handle;return `Merhaba! ${st.name||'MARİFA'}'dan alışveriş yapıyorum, çok memnunum. İlk alışverişinde davet kodumu söylersen ikimize de ${TL(L.ref)} hediye bakiyesi tanımlanıyor: ${c.rc}${safeUrl(st.mapUrl)?'\nKonum: '+safeUrl(st.mapUrl):''}${ig?'\nInstagram: @'+ig.replace(/^@/,''):''}`}
A.refCard=async b=>{const cid=b.dataset.id,rc=await ensureRef(cid),c=S.customers[cid],bal=wbal('c:'+cid),L=LOY();
  const refs=vals('referrals').filter(r=>r.by===cid);const t=refMsg({...c,rc});
  sheet('Davet kartı',`<div style="text-align:center;padding:6px 0 10px"><div class="muted">${esc(c.name)} için davet kodu</div><div class="big num" style="letter-spacing:.06em">${esc(rc)}</div><p class="muted">Kodla gelen yeni müşterinin ilk alışverişinde ikisine de ${TL(L.ref)} hediye bakiyesi yazılır.</p></div>
   <div class="tot"><span>Hediye bakiyesi</span><span class="num">${TL(bal)}</span></div><div class="tot"><span>Getirdiği müşteri</span><span class="num">${refs.length}</span></div>
   <div class="acts" style="margin-top:12px">${wa(c.phone)?`<a class="btn g" target="_blank" rel="noopener" href="${esc('https://wa.me/?text='+encodeURIComponent(t))}">WhatsApp'ta arkadaşına öner</a>`:''}<button type="button" class="btn" data-a="copy" data-t="${esc(t)}">Mesajı kopyala</button></div>
   <p class="muted" style="font-size:13px">Mesajı müşteri kendi telefonundan arkadaşlarına iletir. Mağaza, müşterinin rehberine mesaj göndermez.</p>`,null)};
const custDetail7=custDetail;custDetail=function(id){let h=custDetail7(id);const c=S.customers[id];if(!c)return h;const bal=wbal('c:'+id),ref=c.refBy&&S.customers[c.refBy];
  const box=`<div class="card" style="margin-top:16px"><h2>Sadakat<button class="r btn s" data-a="refCard" data-id="${esc(id)}">Davet kartı</button></h2><div class="tot"><span>Hediye bakiyesi</span><span class="num">${TL(bal)}</span></div>${c.rc?`<div class="tot"><span>Davet kodu</span><span class="num">${esc(c.rc)}</span></div>`:''}${ref?`<p class="muted">${esc(ref.name)} davet etti${S.referrals[id]?' · ödül verildi':' · ilk alışverişte ödül verilecek'}</p>`:''}</div>`;
  return h+box};
/* Yeni müşteride davet kodu alanı */
const custSheet7=custSheet;custSheet=function(id,after){custSheet7(id,after);if(id)return;const n=$('#shB [name=note]');if(n)n.closest('label').insertAdjacentHTML('afterend',`<label class="field"><span>Davet kodu (varsa)</span><input name="refc" autocomplete="off" placeholder="Örn. AYSE42" style="text-transform:uppercase"></label>`)};
const kiosk7=kiosk;kiosk=function(){kiosk7();const m=$('#kf [name=mkt]');if(m)m.closest('label').insertAdjacentHTML('beforebegin',`<label class="field"><span>Davet kodu (arkadaşınız verdiyse)</span><input name="refc" autocomplete="off" style="text-transform:uppercase"></label>`)};
function pendingRef(){const v=$('#shB [name=refc]')?.value||$('#kf [name=refc]')?.value||'';if(v)return v;const m=($('#shB textarea[name=msg]')?.value||'').match(/Davet kodu[^:\n]*:\s*([A-Za-zÇĞİÖŞÜçğıöşü0-9-]{3,})/i);return m?m[1]:''}
const put7=put;put=async function(c,id,o){
  if(c==='customers'&&!S.customers[id]&&!o.refBy){const code=pendingRef();if(code){const r=custByRef(code);if(r&&r.id!==id)o={...o,refBy:r.id};else toast('Davet kodu bulunamadı: '+code,1)}}
  return put7(c,id,o)};
async function rewardRef(oid){const o=S.orders[oid];if(!o||!o.cid)return;const c=S.customers[o.cid];if(!c||!c.refBy||S.referrals[o.cid]||!S.customers[c.refBy])return;const R=LOY().ref;if(!(R>0))return;
  const done=await withLease('referrals',o.cid,async cur=>{if(cur)return false;const at=nowISO();
    if(!(await put('referrals',o.cid,{by:c.refBy,code:S.customers[c.refBy].rc||'',rewardK:R,oid,at,st:'odul'})))return false;
    await put('credits','rf_'+o.cid+'_y',{w:'c:'+o.cid,amt:R,why:'Davet ödülü (yeni müşteri)',ref:oid,at,by:SELLER||''});
    await put('credits','rf_'+o.cid+'_d',{w:'c:'+c.refBy,amt:R,why:'Davet ödülü ('+c.name+')',ref:oid,at,by:SELLER||''});return true});
  if(done){const b=S.customers[c.refBy],m1=`Merhaba ${c.name.split(' ')[0]}, ${SET().name||'MARİFA'} ailesine hoş geldiniz! Davetle geldiğiniz için hesabınıza ${TL(R)} hediye bakiyesi tanımlandı; bir sonraki alışverişinizde kullanabilirsiniz.`,m2=`Merhaba ${b.name.split(' ')[0]}, davet ettiğiniz ${c.name.split(' ')[0]} ilk alışverişini yaptı. Teşekkür olarak hesabınıza ${TL(R)} hediye bakiyesi tanımlandı.`;
    setTimeout(()=>{$('#shB')?.insertAdjacentHTML('beforeend',`<div class="card" style="margin-top:12px;background:color-mix(in srgb,var(--green) 10%,var(--card))"><b>Davet ödülü verildi</b><p class="muted">${esc(c.name)} ve ${esc(b.name)} için ${TL(R)} hediye bakiyesi.</p><div class="acts">${c.kvkk?.wa&&wa(c.phone)?`<a class="btn s g" target="_blank" rel="noopener" href="${esc(waLink(c.phone,m1))}">${esc(c.name.split(' ')[0])}'a bildir</a>`:''}${b.kvkk?.wa&&wa(b.phone)?`<a class="btn s g" target="_blank" rel="noopener" href="${esc(waLink(b.phone,m2))}">${esc(b.name.split(' ')[0])}'a bildir</a>`:''}</div></div>`)},400)}}

/* ---------- Satış: hediye bakiyesi, hediye kartı ---------- */
const satis7=V.satis;V.satis=()=>{let h=satis7();const cu=S.customers[UI.cid];
  const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.max(0,parseTL(UI.disc)||0),tot=Math.max(0,sub-disc);
  h=h.replace('<span class="sp"></span>','<button class="btn" data-a="gcScan">Kart / çek okut</button><span class="sp"></span>');
  if(UI.pay==='inst'){if(UI.gc||UI.rwOn)h=h.replace('<div class="tot b"><span>Toplam</span>','<p class="muted">Hediye bakiyesi ve hediye kartı taksitli satışta kullanılamaz.</p><div class="tot b"><span>Toplam</span>');return h}
  const rb=cu?wbal('c:'+UI.cid):0,rw=UI.rwOn&&rb>0?Math.min(rb,tot):0,gb=UI.gc?wbal('k:'+UI.gc):0,gu=UI.gc?Math.min(gb,tot-rw):0;
  let ex='';if(rb>0)ex+=`<label class="chk"><input type="checkbox" id="rwOn" data-u7="rwOn" ${UI.rwOn?'checked':''}> Hediye bakiyesini kullan (${TL(rb)})</label>`;
  if(UI.gc)ex+=`<div class="row" style="background:var(--fill);border-radius:12px;padding:8px 12px;margin:6px 0"><div class="m"><div class="t">Hediye kartı ${esc(UI.gc)}</div><div class="d">Bakiye ${TL(gb)}</div></div><button type="button" class="btn s d" data-a="gcOff">Kaldır</button></div>`;
  const after=(rw?`<div class="tot"><span>Hediye bakiyesi</span><span class="num">−${TL(rw)}</span></div>`:'')+(gu?`<div class="tot"><span>Hediye kartından</span><span class="num">−${TL(gu)}</span></div>`:'')+(rw||gu?`<div class="tot b"><span>Ödenecek</span><span class="num">${TL(tot-rw-gu)}</span></div>`:'');
  h=h.replace(/(<div class="tot b"><span>Toplam<\/span><span class="num">[^<]*<\/span><\/div>)/,ex+'$1'+after);return h};
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.u7==='rwOn'){UI.rwOn=e.target.checked;schedule()}});
const sell7=sell;sell=async function(){
  const had=new Set(Object.keys(S.orders)),gc=UI.gc,rwOn=UI.rwOn&&UI.pay!=='inst',cid=UI.cid,inst=UI.pay==='inst';
  const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.max(0,parseTL(UI.disc)||0),tot=Math.max(0,sub-disc);
  let rw=0;if(rwOn&&cid){rw=Math.min(wbal('c:'+cid),tot);if(rw>0)UI.disc=nf.format((disc+rw)/100)}
  await sell7();const nid=Object.keys(S.orders).find(k=>!had.has(k));
  if(!nid){if(rw)UI.disc=disc?nf.format(disc/100):'';return}
  UI.gc='';UI.rwOn=false;let o=clone(S.orders[nid]);delete o.id;let ch=false;
  if(rw){o.rwK=rw;ch=true;await put('credits','rs_'+nid,{w:'c:'+cid,amt:-rw,why:'Satışta kullanıldı',ref:nid,at:nowISO(),by:SELLER||''})}
  if(gc&&!inst){await withLease('gifttix',gc,async()=>{const gb=wbal('k:'+gc),use=Math.min(gb,o.totalK);if(use>0){const sp=o.pays.find(p=>p.kind==='sale');if(sp){sp.amt-=use;if(sp.amt<=0)o.pays.splice(o.pays.indexOf(sp),1)}o.pays.push({at:nowISO(),date:today(),amt:use,method:'bal',kind:'sale',gc});o.gcK=use;ch=true;
    await put('credits','sp_'+nid,{w:'k:'+gc,amt:-use,why:'Satışta kullanıldı',ref:nid,at:nowISO(),by:SELLER||''})}return true})}
  if(ch){await put('orders',nid,o);receipt(nid,{...o,id:nid})}
  await rewardRef(nid);
  if(window.dispSold)dispSold(nid)};
A.sell=()=>sell();
const cancel7=A.cancel;A.cancel=async b=>{const id=b.dataset.id,o=S.orders[id];const before=o&&o.status;await cancel7(b);const n=S.orders[id];if(!n||before==='cancel'||n.status!=='cancel')return;
  const g=(o.pays||[]).find(p=>p.method==='bal'&&p.kind==='sale');if(g&&g.gc)await put('credits','cx_'+id,{w:'k:'+g.gc,amt:g.amt,why:'Satış iptali',ref:id,at:nowISO(),by:SELLER||''});
  if(o.rwK&&o.cid)await put('credits','cr_'+id,{w:'c:'+o.cid,amt:o.rwK,why:'Satış iptali',ref:id,at:nowISO(),by:SELLER||''})};
const receipt7=receipt;receipt=function(id,o){receipt7(id,o);const a=$('#shB .acts');if(a&&(o.lines||[]).some(l=>!l.svc))a.insertAdjacentHTML('beforeend',`<button type="button" class="btn" data-a="gtNew" data-id="${esc(id)}">Hediye değişim kartı</button>`)};
const cashDay7=cashDay;cashDay=function(d){const r=cashDay7(d);return r};
const kasa7=V.kasa;V.kasa=()=>{let h=kasa7();const d=UI.kd||today(),r=cashDay(d);if(r.bal)h=h.replace('<div class="card kpi"><div class="l">Havale ile alınan</div>',`<div class="card kpi"><div class="l">Hediye kartıyla (nakit değil)</div><div class="v num">${TL(r.bal)}</div></div><div class="card kpi"><div class="l">Havale ile alınan</div>`);return h};

/* ---------- M18.5 Memnuniyet ve Google yorumu ---------- */
function delivDate(o){if(o.status==='cancel')return '';if(o.st&&o.st.teslim)return (o.st.teslim.at||'').slice(0,10);if(delStat(o)[0]==='Teslim edildi'){const d=(o.dels||[]).slice(-1)[0];return d?d.date:o.date}return ''}
function fbDue(){const t=today(),out=[];vals('orders').forEach(o=>{const cu=S.customers[o.cid];if(!cu||!cu.kvkk?.wa||!wa(cu.phone))return;const d=delivDate(o);if(!d||d>addDays(t,-3)||d<addDays(t,-60))return;const f=S.feedback[o.id];if(f&&(f.rating||f.asked))return;out.push({o,cu,d})});return out.sort((a,b)=>a.d<b.d?1:-1)}
function fbMsg(o,cu){return `Merhaba ${cu.name.split(' ')[0]}, ${SET().name||'MARİFA'} siparişinizi (${o.id}) teslim alalı birkaç gün oldu. Memnun kaldınız mı? 1'den 5'e kadar bir puan yazmanız yeterli (5 = çok memnunum). Görüşünüz bizim için çok değerli, teşekkür ederiz.`}
const ozet7=V.ozet;V.ozet=()=>{let h=ozet7();const due=fbDue();if(due.length)h+=`<div class="card" style="margin-top:16px"><h2>Memnuniyet sorulacaklar <span class="badge b-blue">${due.length}</span></h2><p class="muted">Teslimden 3 gün geçti. Tek mesajla puan isteyin; gelen cevabı “Puan gir” ile kaydedin.</p><div class="list">${due.slice(0,8).map(({o,cu,d})=>`<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 180px"><div class="t">${esc(cu.name)}</div><div class="d">${esc(o.id)} · teslim ${fD(d)}</div></div><a class="btn s g" target="_blank" rel="noopener" data-a="fbAsk" data-id="${esc(o.id)}" href="${esc(waLink(cu.phone,fbMsg(o,cu)))}">WhatsApp'tan sor</a><button class="btn s" data-a="fbEnter" data-id="${esc(o.id)}">Puan gir</button></div>`).join('')}</div></div>`;
  const low=ADMIN?vals('feedback').filter(f=>f.rating&&f.rating<=3&&!f.rev):[];if(low.length)h=`<div class="card" style="margin-bottom:16px;border-color:color-mix(in srgb,var(--red) 45%,transparent)"><h2 style="color:var(--red)">Düşük memnuniyet <span class="badge b-bad">${low.length}</span></h2><div class="list">${low.map(f=>`<button class="row" data-a="order" data-id="${esc(f.id)}"><div class="m"><div class="t">${'★'.repeat(f.rating)}${'☆'.repeat(5-f.rating)} · ${esc(cname(f.cid))}</div><div class="d">${esc(f.comment||'Not yazılmadı')}</div></div></button>`).join('')}</div></div>`+h;return h};
A.fbAsk=async b=>{const id=b.dataset.id,f=S.feedback[id];await put('feedback',id,{...(f?clone(f):{}),cid:S.orders[id]?.cid||'',asked:nowISO(),by:SELLER||''})};
function stars(n,act){return `<div style="display:flex;gap:6px;justify-content:center;margin:10px 0">${[1,2,3,4,5].map(i=>`<button type="button" data-a="${act}" data-v="${i}" aria-label="${i} yıldız" style="border:0;background:none;font-size:44px;line-height:1;cursor:pointer;color:${i<=n?'#FF9F0A':'var(--line)'}">★</button>`).join('')}</div>`}
let FB={oid:'',n:0};
A.fbEnter=b=>{FB={oid:b.dataset.id,n:0};fbSheet()};
function fbSheet(){const o=S.orders[FB.oid],cu=S.customers[o.cid]||{},g=safeUrl(LOY().gUrl);
  sheet('Müşteri puanı',`<p class="muted" style="text-align:center">${esc(cu.name||'')} · ${esc(o.id)}</p>${stars(FB.n,'fbN')}
   ${FB.n&&FB.n<=3?`<label class="field"><span>Deneyimini nasıl iyileştirebiliriz?</span><textarea name="c" rows="3" placeholder="Müşterinin söyledikleri"></textarea></label><p class="muted">Bu puan Google'a yönlendirilmez; yalnızca yöneticiye bildirilir.</p>`:''}
   ${FB.n>=4?`<label class="field"><span>Yorum (isteğe bağlı)</span><input name="c"></label>${g?'<p class="muted">Kaydedince müşteriye Google yorum bağlantısını gönderebilirsiniz.</p>':'<p class="muted">Ayarlar › Sadakat ve yorum bölümüne Google yorum bağlantınızı girin.</p>'}`:''}`,FB.n?'Kaydet':null,async f=>{await fbSave(FB.oid,FB.n,(f.c||'').trim());
    if(FB.n>=4&&g&&cu.kvkk?.wa&&wa(cu.phone)){sheet('Teşekkürler',`<div style="text-align:center"><div class="big" style="color:var(--green)">${'★'.repeat(FB.n)}</div><p>Memnun kaldığı için müşteriden Google'da kısa bir yorum rica edin.</p><a class="btn g w" target="_blank" rel="noopener" href="${esc(waLink(cu.phone,`Güzel sözleriniz için çok teşekkür ederiz ${cu.name.split(' ')[0]} Hanım/Bey! Deneyiminizi Google'da paylaşırsanız bizi çok mutlu edersiniz: ${g}`))}">Google yorum bağlantısını gönder</a></div>`,null);return false}return true})}
A.fbN=b=>{FB.n=+b.dataset.v;fbSheet()};
async function fbSave(oid,n,c){const o=S.orders[oid],f=S.feedback[oid];return put('feedback',oid,{...(f?clone(f):{}),cid:o?.cid||'',rating:n,comment:c||'',g:n>=4,at:nowISO(),by:SELLER||''})}
A.fbRev=async b=>{const f=clone(S.feedback[b.dataset.id]);delete f.id;f.rev={at:nowISO(),by:SELLER||''};await put('feedback',b.dataset.id,f);orderSheet(b.dataset.id)};
/* Müşteriye puanlat: tam ekran */
let RT={oid:'',n:0,sent:false};
function rateOpen(oid){RT={oid,n:0,sent:false};let r=$('#rate');if(!r){r=document.createElement('div');r.id='rate';document.body.appendChild(r)}closeSheet();rateDraw()}
async function rateDraw(){const r=$('#rate');if(!r)return;const o=S.orders[RT.oid],cu=S.customers[o?.cid]||{},g=safeUrl(LOY().gUrl),st=SET();
  r.innerHTML=`<style>#rate{position:fixed;inset:0;z-index:80;background:linear-gradient(180deg,#fbfbfd,#f0f0f5);overflow:auto;display:grid;place-items:center;padding:24px}#rate .in{width:min(560px,100%);text-align:center}#rate h1{font-size:clamp(28px,5vw,40px);margin:8px 0}#rate .st button{font-size:clamp(46px,10vw,64px)}#rate .ok{width:120px;height:120px;margin:0 auto;border-radius:50%;background:var(--green);display:grid;place-items:center;animation:rp .5s var(--ease) both}#rate .ok svg{width:64px;height:64px;fill:none;stroke:#fff;stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:30;animation:ckd .5s .2s var(--ease) both}@keyframes rp{from{transform:scale(.4);opacity:0}}@keyframes ckd{from{stroke-dashoffset:30}}</style>
  <div class="in"><div style="display:flex;justify-content:space-between"><b style="letter-spacing:.05em">${esc(st.name||'MARİFA')}</b><button class="back" type="button" data-a="rateX">Kapat</button></div>
  ${RT.sent?(RT.n>=4?`<div class="ok" style="margin-top:30px"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h1>Teşekkür ederiz${cu.name?', '+esc(cu.name.split(' ')[0]):''}!</h1>${g?`<p class="muted">Deneyiminizi Google'da paylaşır mısınız? Kodu telefonunuzla okutun.</p><div id="rateQ" style="background:#fff;border-radius:20px;padding:14px;width:244px;height:244px;margin:16px auto"></div><a class="btn p" target="_blank" rel="noopener" href="${esc(g)}">Google'da yorum yaz</a>`:''}`:`<div class="ok" style="margin-top:30px;background:var(--blue)"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h1>Görüşünüz bize ulaştı</h1><p class="muted">Mağaza sahibimiz notunuzu okuyacak. Bizi geliştirdiğiniz için teşekkür ederiz.</p>`)
   :`<h1>Alışverişinizden memnun kaldınız mı?</h1><p class="muted">Bir yıldıza dokunun</p><div class="st">${stars(RT.n,'rateN')}</div>${RT.n&&RT.n<=3?`<label class="field" style="text-align:left"><span>Deneyiminizi nasıl iyileştirebiliriz?</span><textarea id="rateC" rows="4"></textarea></label><button class="btn p w" data-a="rateSend">Gönder</button>`:''}`}</div>`;
  if(RT.sent&&RT.n>=4&&g){const q=await qrCanvas(g,216);const b=$('#rateQ');if(q&&b){q.style.width='216px';b.appendChild(q)}}}
A.rate=b=>rateOpen(b.dataset.id);
A.rateN=async b=>{RT.n=+b.dataset.v;if(RT.n>=4){await fbSave(RT.oid,RT.n,'');RT.sent=true}rateDraw()};
A.rateSend=async()=>{await fbSave(RT.oid,RT.n,($('#rateC')?.value||'').trim());RT.sent=true;rateDraw()};
A.rateX=()=>{$('#rate')?.remove()};
const notifs7=notifs;notifs=function(){const out=notifs7();if(ADMIN)vals('feedback').forEach(f=>{if(f.rating&&f.rating<=3&&!f.rev)out.push({at:f.at,type:'Düşük memnuniyet',t:cname(f.cid)+' · '+f.rating+' yıldız',d:f.comment||'',oid:f.id,c:'b-bad'})});return out.sort((a,b)=>a.at<b.at?1:-1).slice(0,60)};

/* ================= MODÜL 19: komut asistanı ================= */
const DOW={pazartesi:1,'salı':2,'çarşamba':3,'perşembe':4,cuma:5,cumartesi:6,pazar:7};
const AYLAR=['ocak','şubat','mart','nisan','mayıs','haziran','temmuz','ağustos','eylül','ekim','kasım','aralık'];
const NUMW={sıfır:0,bir:1,iki:2,'üç':3,'dört':4,'beş':5,altı:6,yedi:7,sekiz:8,dokuz:9,on:10,yirmi:20,otuz:30,kırk:40,elli:50,altmış:60,yetmiş:70,seksen:80,doksan:90};
function wordsToNum(t){return t.replace(/((?:(?:sıfır|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz|bin)\s*)+)/g,m=>{const ws=m.trim().split(/\s+/);let tot=0,cur=0,any=false;for(const w of ws){if(w==='yüz'){cur=(cur||1)*100;any=true}else if(w==='bin'){tot+=(cur||1)*1000;cur=0;any=true}else if(w in NUMW){cur+=NUMW[w];any=true}}return any?' '+(tot+cur)+' ':m})}
const isoDow=d=>{const x=new Date(d+'T12:00').getDay();return x===0?7:x};
function parseDate(t){const T=today();
  if(/\bbugün\b/.test(t))return T;if(/\byarın\b/.test(t))return addDays(T,1);if(/\b(öbür gün|ertesi gün)\b/.test(t))return addDays(T,2);
  let m=t.match(/(\d+)\s*gün sonra/);if(m)return addDays(T,+m[1]);m=t.match(/(\d+)\s*hafta sonra/);if(m)return addDays(T,7*m[1]);
  m=t.match(/\b(\d{1,2})\s*(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\b/);if(m){const mo=AYLAR.indexOf(m[2])+1;let y=+T.slice(0,4);let d=`${y}-${p2(mo)}-${p2(+m[1])}`;if(d<T)d=`${y+1}-${p2(mo)}-${p2(+m[1])}`;return d}
  m=t.match(/\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b/);if(m&&+m[2]<=12){let y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):+T.slice(0,4);let d=`${y}-${p2(+m[2])}-${p2(+m[1])}`;if(!m[3]&&d<T)d=`${y+1}-${p2(+m[2])}-${p2(+m[1])}`;return d}
  const days=Object.keys(DOW).sort((a,b)=>b.length-a.length);
  for(const w of days){const re=new RegExp('(haftaya|gelecek hafta|önümüzdeki hafta|bu)?\\s*'+w+'(?:ya|ye|a|e|ı|i|u|ü)?\\b');m=t.match(re);if(m&&t.indexOf(w)>=0){const g=DOW[w],dw=isoDow(T);if(m[1]&&m[1]!=='bu'){const mon=addDays(T,8-dw);return addDays(mon,g-1)}let k=(g-dw+7)%7;if(k===0)k=7;return addDays(T,k)}}
  if(/\bhaftaya\b/.test(t))return addDays(T,7);if(/\bay sonu/.test(t)){const d=new Date(+T.slice(0,4),+T.slice(5,7),0);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`}
  return ''}
const tnorm=s=>' '+wordsToNum(String(s||'').toLocaleLowerCase('tr').replace(/[’'`]/g,"'").replace(/[,;!?]/g,' ').replace(/\s+/g,' '))+' ';
const stem=w=>w.replace(/'.*$/,'').replace(/(ya|ye|ın|in|un|ün|nın|nin|a|e)$/,'');
function matchCust(t){const toks=t.split(/[\s.]+/).filter(Boolean).map(w=>w.replace(/'.*$/,''));let best=null;
  for(const c of vals('customers')){const ns=String(c.name||'').toLocaleLowerCase('tr').split(/\s+/).filter(Boolean);if(!ns.length)continue;let hit=0;for(const n of ns)if(toks.some(w=>w===n||(w.startsWith(n)&&w.length-n.length<=3)||stem(w)===n))hit++;
    const sc=hit/ns.length+(hit===ns.length?.5:0);if(hit&&(!best||sc>best.sc))best={id:c.id,name:c.name,sc,full:hit===ns.length}}
  return best}
const CATKW=[['lastikli','Lastikli çarşaf'],['nevresim','Nevresim'],['yastık kılıf','Yastık kılıfı'],['kılıf','Yastık kılıfı'],['takım','Takım'],['döşek yüz','Döşek yüzü'],['döşek','Döşek mitili'],['yorgan','Yorgan mitili'],['yastık','Yastık mitili'],['çarşaf','Düz çarşaf']];
function matchPreset(t){const P=Object.values(presets()).filter(p=>p.active!==false);let cat='';for(const [k,c] of CATKW)if(t.includes(k)){cat=c;break}
  const dm=t.match(/(\d{2,3})\s*(?:x|×|\*|e|'?ye|çarpı)\s*(\d{2,3})/);let best=null;
  for(const p of P){let sc=0;if(cat&&p.cat===cat)sc+=3;else if(cat)continue;const nm=String(p.name).toLocaleLowerCase('tr');
    for(const w of ['tek','çift','king','bebek','french','queen','ekstra','beşik','park','genç','standart'])if(t.includes(w)&&nm.includes(w))sc+=2;
    if(dm&&p.w&&((+dm[1]===p.w&&+dm[2]===p.l)||(+dm[2]===p.w&&+dm[1]===p.l)))sc+=4;if(sc&&(!best||sc>best.sc))best={id:p.id,name:p.name,sc,dims:!!dm}}
  return best&&best.sc>=3?best:null}
function matchProd(t,metreOnly){const code=t.match(/\b([a-zçğıöşü]{1,4})[\s-]?(\d{2,5})\b/);const ps=vals('products').filter(p=>!metreOnly||U(p)==='m');
  if(code){const k=(code[1]+code[2]).toLocaleLowerCase('tr');const h=ps.find(p=>[p.bc,p.name,p.color,p.size,p.var,p.vno].some(x=>String(x||'').toLocaleLowerCase('tr').replace(/[\s-]/g,'').includes(k)));if(h)return {id:h.id,name:h.name,sc:1,q:code[0].trim()}}
  const bc=t.match(/\b(\d{8,13})\b/);if(bc){const h=byBC(bc[1]);if(h)return {id:h[0],name:h[1].name,sc:1}}
  let best=null;for(const p of ps){const ws=String(p.name+' '+(p.color||'')).toLocaleLowerCase('tr').split(/\s+/).filter(w=>w.length>2);const hit=ws.filter(w=>t.includes(' '+w)).length;if(hit&&(!best||hit/ws.length>best.sc))best={id:p.id,name:p.name,sc:hit/ws.length}}
  return best&&best.sc>=.5?best:null}
function parseCmd(raw){const t=tnorm(raw),u=new Set(),r={raw,intent:'order'};
  if(/(taksit hesap|kaç taksit|aylık ne kadar|taksite böl|hesapla)/.test(t))r.intent='calc';
  else if(/(stoğa ekle|stoka ekle|stok gir|mal geldi|mal kabul|geldi|stoğa gir|giriş yap)/.test(t))r.intent='in';
  else if(/(stoktan düş|stoktan çıkar|fire|hasar|zayi|kırıldı|stok çıkış)/.test(t))r.intent='out';
  r.custQ='';const c=matchCust(t);if(c){r.cust=c;if(!c.full)u.add('cust')}else if(r.intent==='order')u.add('cust');
  let m=t.match(/(\d[\d.]*)\s*(?:tl|lira|₺)?\s*(?:peşinat|kapora|ön ödeme|kaparo)/)||t.match(/(?:peşinat|kapora|ön ödeme|kaparo)\s*(?:olarak)?\s*(\d[\d.]*)/);if(m)r.downK=Math.round(parseFloat(m[1].replace(/\./g,''))*100);
  m=t.match(/(\d{1,2})\s*(?:taksit|ay\b|aya\b)/);if(m)r.n=Math.min(36,+m[1]);
  m=t.match(/(\d+(?:[.,]\d+)?)\s*(metre|m\b|adet|tane|top)/);if(m)r.qty={v:parseFloat(m[1].replace(',','.')),u:/metre|m/.test(m[2])?'m':'a'};
  const amts=[...t.matchAll(/(\d[\d.]*)\s*(?:tl|lira|₺)/g)].map(x=>Math.round(parseFloat(x[1].replace(/\./g,''))*100));r.amountK=amts.filter(a=>a!==r.downK).sort((a,b)=>b-a)[0]||0;
  r.due=parseDate(t);if(r.intent==='order'&&!r.due)u.add('due');
  if(r.intent==='order'){r.preset=matchPreset(t);if(r.preset){const f=matchProd(t,true);if(f)r.fab=f;else u.add('fab');if(!r.preset.dims&&!/(tek|çift|bebek|king|french)/.test(t))u.add('preset')}else{const p=matchProd(t,false);if(p)r.prod=p;else u.add('preset')}
    r.pq=(()=>{const x=t.match(/(\d+)\s*(?:adet|tane|takım)/);return x?+x[1]:1})()}
  if(r.intent==='in'||r.intent==='out'){const p=matchProd(t,false);if(p)r.prod=p;else u.add('prod');if(!r.qty)u.add('qty')}
  if(r.intent==='calc'){if(!r.amountK)u.add('amount');if(!r.n)u.add('n')}
  r.unsure=[...u];return r}
let VC=null,REC=null;
function vcSheet(txt){VC=VC||{text:'',r:null};if(txt!=null){VC.text=txt;VC.r=txt.trim()?parseCmd(txt):null}const r=VC.r,SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const yl=k=>r&&r.unsure.includes(k)?'background:color-mix(in srgb,var(--orange) 16%,var(--card));border-color:color-mix(in srgb,var(--orange) 55%,transparent)':'';
  const card=(k,l,inner)=>`<div class="card" style="padding:12px 14px;margin:0;${yl(k)}"><div class="muted" style="font-size:12.5px">${l}${r&&r.unsure.includes(k)?' · kontrol edin':''}</div>${inner}</div>`;
  const CS=vals('customers').sort((a,b)=>a.name.localeCompare(b.name,'tr')),P=Object.values(presets()).filter(p=>p.active!==false),MP=vals('products').filter(p=>U(p)==='m').sort((a,b)=>a.name.localeCompare(b.name,'tr')),AP=vals('products').sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  let body='';
  if(r){const it={order:'Sipariş taslağı',in:'Stok girişi',out:'Stok çıkışı / fire',calc:'Taksit hesabı'}[r.intent];
    body+=`<div class="field">${SEG('vcI',[['order','Sipariş'],['in','Stok girişi'],['out','Stok çıkışı'],['calc','Taksit hesabı']],r.intent,1)}</div><div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr))">`;
    if(r.intent==='order'){
      body+=card('cust','Müşteri',`<select id="vcC"><option value="">Seçin</option>${CS.map(c=>`<option value="${esc(c.id)}" ${r.cust&&r.cust.id===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>`);
      body+=card('preset','Ürün / ölçü',`<select id="vcP"><option value="">Ölçüsüz ürün</option>${P.map(p=>`<option value="${esc(p.id)}" ${r.preset&&r.preset.id===p.id?'selected':''}>${esc(p.cat)} · ${esc(p.name)}</option>`).join('')}</select>${!r.preset?`<select id="vcAP" style="margin-top:6px"><option value="">Ürün seçin</option>${AP.map(p=>`<option value="${esc(p.id)}" ${r.prod&&r.prod.id===p.id?'selected':''}>${esc(p.name)}${p.color?' · '+esc(p.color):''}</option>`).join('')}</select>`:''}`);
      if(r.preset)body+=card('fab','Kumaş',`<select id="vcF"><option value="">Seçin</option>${MP.map(p=>`<option value="${esc(p.id)}" ${r.fab&&r.fab.id===p.id?'selected':''}>${esc(p.name)}${p.color?' · '+esc(p.color):''} · ${fq(calc().st[p.id]??0,'m')}</option>`).join('')}</select>${r.preset&&r.fab?`<div class="muted" style="margin-top:4px">${fq(need(presets()[r.preset.id],r.pq||1).use,'m')} kumaş</div>`:''}`);
      body+=card('qty','Adet',`<input id="vcQ" inputmode="numeric" value="${r.pq||1}">`);
      body+=card('due','Teslim tarihi',`<input id="vcD" type="date" value="${esc(r.due||'')}">${r.due?`<div class="muted" style="margin-top:4px">${fD(r.due)} · ${dayDiff(r.due)} gün sonra</div>`:''}`);
      body+=card('down','Peşinat (₺)',`<input id="vcDn" inputmode="decimal" value="${r.downK?esc(nf.format(r.downK/100)):''}" placeholder="Yok">${r.downK?'<div class="muted" style="margin-top:4px">Kalan tutar teslim gününde tek taksit olarak planlanır.</div>':''}`);
    }else if(r.intent==='calc'){const tot=r.amountK||0,n=r.n||6,rb=SET().rateBps||0;const pl=tot>0?plan(tot,Math.min(tot,r.downK||0),n,rb,addMonths(today(),1,+today().slice(8))):null;
      body+=card('amount','Tutar (₺)',`<input id="vcA" inputmode="decimal" value="${tot?esc(nf.format(tot/100)):''}">`)+card('n','Taksit sayısı',`<input id="vcN" inputmode="numeric" value="${n}">`)+card('down','Peşinat (₺)',`<input id="vcDn" inputmode="decimal" value="${r.downK?esc(nf.format(r.downK/100)):''}">`);
      body+=`</div>${pl?`<div class="card" style="background:var(--fill);border:0;box-shadow:none;margin-top:10px"><div class="muted">${pl.inst.length} × aylık taksit${rb?' · vade farkı %'+(rb/100):''}</div><div class="big num">${TL(pl.inst[pl.inst.length-1].amt)}</div><div class="muted">Taksitli toplam ${TL(pl.grand)}</div></div><p class="muted">Bu bir hesaptır; hiçbir kayıt oluşturulmaz.</p>`:''}<div>`;
    }else{body+=card('prod','Ürün',`<select id="vcAP"><option value="">Seçin</option>${AP.map(p=>`<option value="${esc(p.id)}" ${r.prod&&r.prod.id===p.id?'selected':''}>${esc(p.name)}${p.color?' · '+esc(p.color):''} · stok ${fq(calc().st[p.id]??0,U(p))}</option>`).join('')}</select>`)+card('qty',r.qty&&r.qty.u==='m'?'Metre':'Miktar',`<input id="vcQ" inputmode="decimal" value="${r.qty?esc(String(r.qty.v).replace('.',',')):''}">`)}
    body+='</div>'}
  sheet('Komutla işlem',`<div id="vcWave" class="${REC?'on':''}" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="--d:${(i%6)*.09}s"></i>`).join('')}</div>
   <style>#vcWave{display:flex;gap:4px;justify-content:center;align-items:center;height:${REC?56:0}px;transition:height .3s var(--ease);overflow:hidden}#vcWave i{width:5px;height:12px;border-radius:3px;background:var(--blue);animation:vw .9s var(--d) ease-in-out infinite}@keyframes vw{50%{height:46px}}</style>
   <div class="field"><span>Söyleyin ya da yazın</span><textarea id="vcT" rows="3" placeholder="Ayşe Yılmaz'a X-204 modelinden çift kişilik nevresim, teslim haftaya cuma, 500 lira peşinat">${esc(VC.text)}</textarea></div>
   <div class="acts" style="margin-bottom:12px">${SR?`<button type="button" class="btn ${REC?'d':'p'}" data-a="vcMic">${REC?'Dinlemeyi bitir':'Mikrofonla söyle'}</button>`:''}<button type="button" class="btn" data-a="vcParse">Çözümle</button>${SM&&SMI&&ADMIN?'<button type="button" class="btn" data-a="vcAI">Yapay zekâyla çözümle</button>':''}</div>
   ${SR?'':'<p class="muted" style="margin-top:-6px">Bu tarayıcıda doğrudan dinleme yok; telefon klavyesindeki mikrofon tuşuyla söyleyebilirsiniz.</p>'}
   ${body}${r?'<p class="muted" style="margin-top:12px">Onayladığınızda yalnızca ekran doldurulur; kayıt için yine “Satışı tamamla” ya da “Kaydet” demeniz gerekir.</p>':''}`,r&&r.intent!=='calc'?{order:'Satış ekranını doldur',in:'Mal kabul ekranını aç',out:'Stok çıkışını hazırla'}[r.intent]:null,()=>vcApply(),'vc')}
function vcRead(){const r=VC.r;if(!r)return;const g=id=>$('#'+id);if(g('vcC'))r.cust=g('vcC').value?{id:g('vcC').value,name:cname(g('vcC').value),full:true}:null;if(g('vcP')){const v=g('vcP').value;r.preset=v?{id:v,name:presets()[v]?.name}:null}if(g('vcF'))r.fab=g('vcF').value?{id:g('vcF').value}:null;if(g('vcAP'))r.prod=g('vcAP').value?{id:g('vcAP').value}:null;
  if(g('vcQ')){const v=parseFloat(String(g('vcQ').value).replace(',','.'))||0;if(r.intent==='order')r.pq=Math.max(1,Math.round(v)||1);else r.qty={v,u:r.prod&&U(S.products[r.prod.id])==='m'?'m':'a'}}if(g('vcD'))r.due=g('vcD').value;if(g('vcDn'))r.downK=parseTL(g('vcDn').value)||0;if(g('vcA'))r.amountK=parseTL(g('vcA').value)||0;if(g('vcN'))r.n=Math.max(1,Math.min(36,parseInt(g('vcN').value)||6))}
function vcApply(){vcRead();const r=VC.r;
  if(r.intent==='order'){
    if(r.preset){if(!r.fab)return toast('Kumaş seçin.',1);const p=presets()[r.preset.id],f=S.products[r.fab.id],q=r.pq||1,n=need(p,q);
      UI.cart.push({pid:f.id,name:f.name,var:[pvar(f),p.name].filter(Boolean).join(' · '),priceK:f.priceK,qty:n.use,u:'m',roll:''});
      UI.cart.push({pid:'',name:'Dikim: '+p.name+(q>1?' × '+q:''),var:fq(n.use,'m')+' '+f.name,priceK:(p.sew||0)*q,qty:1,u:'a',svc:true,kdv:KDV('Ev Tekstili'),meas:{pid:r.preset.id,name:p.name+(q>1?' × '+q:''),w:p.w||0,l:p.l||0,h:p.h||0,cm:n.use,fab:f.id}})}
    else if(r.prod){const p=S.products[r.prod.id];if(U(p)==='m'){const v=r.qty&&r.qty.u==='m'?Math.round(r.qty.v*100):100;UI.cart.push({pid:p.id,name:p.name,var:pvar(p),priceK:p.priceK,qty:v,u:'m'})}else for(let i=0;i<(r.pq||1);i++)addToCart(p.id)}
    else return toast('Ürün seçin.',1);
    if(r.cust)UI.cid=r.cust.id;UI.later=true;UI.due=r.due||'';
    if(r.downK>0){if(!r.cust){toast('Peşinatlı sipariş için müşteri seçin.',1);return false}UI.pay='inst';UI.down=nf.format(r.downK/100);UI.downM='cash';UI.n='x';UI.nn=String(r.n||1);UI.first=r.due||addDays(today(),7)}
    VC=null;toast('Sepet hazır · kontrol edip “Satışı tamamla”ya basın');if(route()!=='satis')location.hash='satis';else schedule();return true}
  if(r.intent==='in'){if(!r.prod||!(r.qty&&r.qty.v>0))return toast('Ürün ve miktarı girin.',1);const p=S.products[r.prod.id];UI.scan={mode:'recv',lines:[{pid:p.id,qty:U(p)==='m'?Math.round(r.qty.v*100):Math.round(r.qty.v)}]};VC=null;closeSheet();setTimeout(scanSheet,50);return false}
  if(r.intent==='out'){if(!r.prod)return toast('Ürün seçin.',1);const p=S.products[r.prod.id];VC=null;closeSheet();setTimeout(()=>fireSheet(p.id,r.qty?(U(p)==='m'?Math.round(r.qty.v*100):Math.round(r.qty.v)):0),50);return false}}
function fireSheet(pid,q){const p=S.products[pid],u=U(p);sheet('Stok çıkışı / fire',`<p class="muted">${esc(p.name)} · sistemde ${fq(calc().st[pid]??0,u)}</p><label class="field"><span>Miktar (${u==='m'?'metre':'adet'})</span><input name="q" inputmode="decimal" value="${q?esc(q2in(q,u)):''}" required></label><label class="field"><span>Neden</span><select name="w"><option>Fire / hasar</option><option>Kırık / kusurlu</option><option>Kayıp</option><option>Numune / kullanım</option></select></label><label class="field"><span>Not</span><input name="n"></label>`,'Stoktan düş',async f=>{const v=parseQ(f.q,u);if(!(v>0))return toast('Miktarı girin.',1);await put('adj',rid(),{pid,qty:-v,why:'Fire / hasar',kind:'fire',reason:f.w,note:f.n.trim(),at:nowISO(),date:today(),by:SELLER||''});toast('Stoktan düşüldü');return true})}
Object.assign(A,{vc:()=>{VC=null;vcSheet('')},vcParse:()=>vcSheet($('#vcT').value),
  vcMic:()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(REC){try{REC.stop()}catch(e){}return}try{const r=new SR();r.lang='tr-TR';r.interimResults=true;r.continuous=false;let fin='';
    r.onresult=e=>{let s='';for(const x of e.results)s+=x[0].transcript;fin=s;const t=$('#vcT');if(t)t.value=s};r.onerror=e=>{REC=null;toast(e.error==='not-allowed'||e.error==='service-not-allowed'?'Mikrofon izni yok; klavyenin mikrofon tuşunu kullanın.':'Ses anlaşılamadı, tekrar deneyin.',1);vcSheet(null)};r.onend=()=>{REC=null;vcSheet(fin||$('#vcT')?.value||'')};REC=r;r.start();vcSheet(null)}catch(e){REC=null;toast('Mikrofon başlatılamadı.',1)}},
  vcAI:async()=>{const txt=$('#vcT').value.trim();if(!txt)return;toast('Çözümleniyor…');const P=Object.values(presets()).filter(p=>p.active!==false).map(p=>({id:p.id,ad:p.cat+' '+p.name})),C=vals('customers').slice(0,300).map(c=>({id:c.id,ad:c.name})),F=vals('products').slice(0,300).map(p=>({id:p.id,ad:p.name+(p.color?' '+p.color:'')+(p.bc?' '+p.bc:'')}));
    try{const j=await SM.json(`Bugün ${today()}. Mağaza satıcısının Türkçe komutunu çözümle: "${txt}". Müşteriler: ${JSON.stringify(C)}. Ölçüler: ${JSON.stringify(P)}. Ürünler: ${JSON.stringify(F)}. YALNIZCA şu JSON'u döndür: {"intent":"order|in|out|calc","customerId":"","presetId":"","fabricId":"","productId":"","qty":0,"unit":"m|a","due":"YYYY-MM-DD","downTL":0,"n":0,"amountTL":0}. Bilmediğin alanı boş bırak.`,{modelTier:'default'});
      const r=parseCmd(txt);r.intent=['order','in','out','calc'].includes(j.intent)?j.intent:r.intent;if(S.customers[j.customerId])r.cust={id:j.customerId,name:cname(j.customerId),full:true};if(presets()[j.presetId])r.preset={id:j.presetId,name:presets()[j.presetId].name};if(S.products[j.fabricId])r.fab={id:j.fabricId};if(S.products[j.productId])r.prod={id:j.productId};
      if(j.qty>0){r.pq=Math.round(j.qty);r.qty={v:j.qty,u:j.unit==='m'?'m':'a'}}if(/^\d{4}-\d\d-\d\d$/.test(j.due||''))r.due=j.due;if(j.downTL>0)r.downK=Math.round(j.downTL*100);if(j.n>0)r.n=j.n;if(j.amountTL>0)r.amountK=Math.round(j.amountTL*100);r.unsure=[];VC.r=r;VC.text=txt;vcSheet(null)}catch(e){toast('Yapay zekâ yanıt vermedi; kural tabanlı sonucu kullanın.',1)}},
  fire:b=>fireSheet(b.dataset.id,0)});
const seg19=A.seg;A.seg=b=>{if(b.dataset.k==='vcI'&&VC&&VC.r){vcRead();VC.r.intent=b.dataset.v;vcSheet(null);return}return seg19(b)};
document.addEventListener('change',e=>{if(VC&&VC.r&&['vcC','vcP','vcF','vcAP','vcQ','vcD','vcDn','vcA','vcN'].includes(e.target.id)){vcRead();VC.r.unsure=VC.r.unsure.filter(k=>!({vcC:'cust',vcP:'preset',vcF:'fab',vcAP:'prod',vcQ:'qty',vcD:'due',vcDn:'down',vcA:'amount',vcN:'n'}[e.target.id]===k));VC.text=$('#vcT').value;vcSheet(null)}});
const MIC='<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;vertical-align:-3px"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const satis19=V.satis;V.satis=()=>{const h=satis19();dispQueue();return h.replace('<div class="bar">',`<div class="bar"><button class="btn" data-a="vc" aria-label="Sesli komut">${MIC} Komut</button><button class="btn" data-a="dispPair">${DREG()?'Müşteri ekranı bağlı':'Müşteri ekranı bağla'}</button>`)};
const urun19=V.urunler;V.urunler=()=>urun19().replace('<div class="bar">',`<div class="bar"><button class="btn" data-a="vc">${MIC} Komut</button>`);

/* ================= MODÜL 19: kasa yanı müşteri ekranı ================= */
R.ekran='Müşteri ekranı';
const DREG=()=>{try{const c=localStorage.getItem('marifa.disp.reg')||'';return c&&S.display[c]?c:''}catch(e){return ''}};
let DSIG='',DT=0;
function dispState(mode,extra){const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.min(sub,Math.max(0,parseTL(UI.disc)||0)),cu=S.customers[UI.cid];
  return {st:mode||(UI.cart.length?'cart':'idle'),lines:UI.cart.map(l=>({n:l.name,v:l.var||'',q:l.u==='m'?fq(l.qty,'m'):l.u==='p'?'1 parça':l.qty+' adet',pk:l.priceK,u:l.u==='m'?'/m':'',a:lineAmt(l),pid:l.pid||''})),sub,disc,tot:sub-disc,first:cu?cu.name.split(' ')[0]:'',...(extra||{})}}
function dispPush(state){const c=DREG();if(!c)return;const cur=S.display[c]||{};const sig=JSON.stringify(state);if(sig===DSIG)return;DSIG=sig;put('display',c,{...state,paired:true,code:c,by:SELLER||'',at:nowISO(),pairedAt:cur.pairedAt||nowISO()})}
function dispQueue(){if(!DREG())return;clearTimeout(DT);DT=setTimeout(()=>{if(route()==='satis'&&!$('#shB')?.dataset.dq)dispPush(dispState())},150)}
window.dispSold=nid=>{const o=S.orders[nid];if(!o||!DREG())return;dispPush({st:'thanks',lines:[],sub:o.subK,disc:o.discK,tot:o.totalK,first:(cname(o.cid)||'').split(' ')[0],oid:nid,tAt:nowISO()})};
A.dispPair=()=>{const c=DREG();sheet('Müşteri ekranı',`${c?`<p>Bu kasa <b class="num">${esc(c.slice(0,3)+' '+c.slice(3))}</b> kodlu ekrana bağlı. Sepet değiştikçe müşteri ekranı kendiliğinden güncellenir.</p><button type="button" class="btn d" data-a="dispUnpair">Bağlantıyı kaldır</button>`:`<p class="muted">Kasa yanındaki tablette MARİFA'yı açıp Diğer › Müşteri ekranı › “Bu cihazı müşteri ekranı yap” deyin. Ekranda görünen 6 haneli kodu buraya yazın.</p><label class="field"><span>Eşleştirme kodu</span><input name="c" inputmode="numeric" autocomplete="off" placeholder="482 910" style="font-size:24px;letter-spacing:.1em"></label>`}<p class="muted" style="font-size:13px">Müşteri ekranında yalnızca ürün adı, miktar, satış fiyatı ve toplam görünür; maliyet ya da başka müşteri bilgisi gitmez.</p>`,c?null:'Bağla',async f=>{const k=String(f.c||'').replace(/\D/g,'');if(k.length!==6)return toast('6 haneli kodu yazın.',1);if(!S.display[k])return toast('Bu kodla bekleyen ekran bulunamadı.',1);try{localStorage.setItem('marifa.disp.reg',k)}catch(e){}DSIG='';dispPush(dispState());toast('Müşteri ekranı bağlandı');return true})};
A.dispUnpair=()=>{const c=DREG();if(c)put('display',c,{...clone(S.display[c]),paired:false,st:'idle'});try{localStorage.removeItem('marifa.disp.reg')}catch(e){}closeSheet();schedule()};
const qr19=A.qr;A.qr=async b=>{await qr19(b);const c=DREG(),u=window.qrUrl?qrUrl():'';if(c&&u)dispPush(dispState('qr',{qr:u}))};
const close19=closeSheet;closeSheet=function(){const wasQr=$('#shT')?.textContent==='QR ile müşteri bilgisi';close19();if(wasQr&&DREG())dispPush(dispState())};
V.ekran=()=>`<div class="card" style="max-width:640px"><h2>Kasa yanı müşteri ekranı</h2><p>Bu cihazı (tablet ya da eski bir telefon) müşteriye dönük kasa ekranı yapın. Satıcı sepete ürün okuttukça burada canlı görünür; satış bitince teşekkür ekranı çıkar.</p><button class="btn p" data-a="dispStart">Bu cihazı müşteri ekranı yap</button><p class="muted" style="margin-top:12px">Ekrandan çıkmak için sol üst köşedeki küçük düğmeye iki kez dokunun.</p></div>`;
let DSP=null,DSPI=0,DSPslide=0;
function dispCode(){let c='';try{c=localStorage.getItem('marifa.disp.code')||''}catch(e){}return c}
A.dispStart=async()=>{let c=dispCode();if(!c||!S.display[c]){c=String(100000+(crypto.getRandomValues(new Uint32Array(1))[0]%900000));await put('display',c,{st:'idle',paired:false,code:c,at:nowISO(),lines:[]});try{localStorage.setItem('marifa.disp.code',c)}catch(e){}}dispOpen()};
function dispOpen(){let d=$('#disp');if(!d){d=document.createElement('div');d.id='disp';document.body.appendChild(d)}try{document.documentElement.requestFullscreen?.()}catch(e){}DSP={};clearInterval(DSPI);DSPI=setInterval(dispDraw,1000);dispDraw()}
const DCSS=`<style>#disp{position:fixed;inset:0;z-index:95;background:#fbfbfd;color:#1d1d1f;overflow:hidden;font-family:${F7}}#disp .x{position:absolute;top:8px;left:8px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(0,0,0,.04);color:transparent;cursor:pointer}#disp .c{height:100%;display:flex;flex-direction:column;padding:clamp(20px,4vw,48px)}
#disp .brand{font-weight:700;letter-spacing:.18em;font-size:clamp(20px,3vw,28px)}#disp .idle{flex:1;display:grid;place-items:center;text-align:center}#disp .logo{font-weight:700;letter-spacing:.14em;font-size:clamp(56px,11vw,140px);line-height:1;background:linear-gradient(180deg,#1d1d1f,#6e6e73);-webkit-background-clip:text;background-clip:text;color:transparent}
#disp .slide{position:relative;width:min(900px,100%);aspect-ratio:16/7;border-radius:28px;overflow:hidden;background:#e8e8ed;margin:28px auto 0;box-shadow:0 20px 60px rgba(0,0,0,.12)}#disp .slide img{width:100%;height:100%;object-fit:cover;animation:df 1s ease both}#disp .slide .t{position:absolute;inset:auto 0 0 0;padding:24px 28px;background:linear-gradient(transparent,rgba(0,0,0,.6));color:#fff;text-align:left}#disp .slide b{font-size:clamp(22px,3vw,34px);display:block}
#disp .lines{flex:1;overflow:auto;margin-top:16px}#disp .li{display:flex;align-items:center;gap:16px;padding:16px 4px;border-bottom:1px solid rgba(0,0,0,.08);animation:dl .45s cubic-bezier(.2,.8,.2,1) both}#disp .li img,#disp .li .ph{width:64px;height:64px;border-radius:14px;object-fit:cover;background:#e8e8ed;flex:none}#disp .li .n{font-size:clamp(18px,2.4vw,24px);font-weight:600}#disp .li .d{color:#6e6e73;font-size:clamp(14px,1.8vw,17px)}#disp .li .a{margin-left:auto;font-size:clamp(18px,2.4vw,24px);font-weight:600;font-variant-numeric:tabular-nums}
#disp .tot{display:flex;justify-content:space-between;align-items:baseline;padding-top:18px;border-top:2px solid #1d1d1f}#disp .tot b{font-size:clamp(44px,8vw,88px);font-variant-numeric:tabular-nums;letter-spacing:-.02em;transition:all .3s}#disp .qrw{flex:1;display:grid;place-items:center;text-align:center}#disp .qrb{background:#fff;padding:22px;border-radius:32px;box-shadow:0 20px 60px rgba(0,0,0,.12)}
#disp .ok{width:180px;height:180px;border-radius:50%;background:#34C759;display:grid;place-items:center;margin:0 auto;animation:dp .6s cubic-bezier(.2,.8,.2,1) both}#disp .ok svg{width:96px;height:96px;fill:none;stroke:#fff;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:30;animation:ck .6s .25s ease both}
@keyframes dl{from{opacity:0;transform:translateY(14px)}}@keyframes df{from{opacity:0}}@keyframes dp{from{transform:scale(.3);opacity:0}}@keyframes ck{from{stroke-dashoffset:30}}#disp .code{font-size:clamp(64px,14vw,160px);font-weight:700;letter-spacing:.08em;font-variant-numeric:tabular-nums}</style>`;
async function dispDraw(){const d=$('#disp');if(!d){clearInterval(DSPI);return}const c=dispCode(),s=S.display[c]||{},st=SET();let mode=s.st||'idle';
  if(mode==='thanks'&&s.tAt&&Date.now()-new Date(s.tAt)>10000)mode='idle';if(!s.paired)mode='pair';
  const key=mode+'|'+JSON.stringify(s.lines||[])+'|'+s.tot+'|'+s.qr+'|'+(mode==='idle'?Math.floor(Date.now()/6000):'');if(DSP.key===key)return;const prevN=DSP.n||0;DSP.key=key;
  let h=DCSS+'<button class="x" type="button" data-a="dispX" aria-label="Müşteri ekranından çık">×</button><div class="c">';
  if(mode==='pair')h+=`<div class="idle"><div><div class="brand">${esc(st.name||'MARİFA')}</div><p style="color:#6e6e73;font-size:22px;margin-top:40px">Kasadaki cihazda “Müşteri ekranı bağla” deyip bu kodu yazın</p><div class="code">${esc(c.slice(0,3))} ${esc(c.slice(3))}</div></div></div>`;
  else if(mode==='idle'){const cs=vals('camps').filter(x=>x.on!==false&&(!x.until||x.until>=today())&&media('camp-'+x.id)),cp=cs.length?cs[Math.floor(Date.now()/6000)%cs.length]:null,igu=igUrl(IG().handle);
    h+=`<div class="idle"><div style="width:100%"><div class="logo">${esc((st.name||'MARİFA').toLocaleUpperCase('tr'))}</div>${cp?`<div class="slide"><img src="${media('camp-'+cp.id)}" alt=""><div class="t"><b>${esc(cp.title)}</b>${esc(cp.sub||'')}</div></div>`:'<p style="color:#6e6e73;font-size:24px;margin-top:18px">Hoş geldiniz</p>'}${igu?`<div style="display:flex;align-items:center;gap:16px;justify-content:center;margin-top:28px"><div id="dIg" style="background:#fff;border-radius:16px;padding:8px;width:120px;height:120px"></div><div style="text-align:left"><b style="font-size:20px">@${esc(IG().handle.replace(/^@/,''))}</b><div style="color:#6e6e73">Instagram'da bizi takip edin</div></div></div>`:''}</div></div>`}
  else if(mode==='cart'){const ls=s.lines||[];h+=`<div class="brand">${esc(st.name||'MARİFA')}${s.first?`<span style="font-weight:400;letter-spacing:0;color:#6e6e73;font-size:.75em"> · Hoş geldiniz ${esc(s.first)}</span>`:''}</div><div class="lines">${ls.map((l,i)=>`<div class="li" style="${i<prevN?'animation:none':''}">${l.pid&&photo(l.pid)?`<img src="${photo(l.pid)}" alt="">`:'<div class="ph"></div>'}<div><div class="n">${esc(l.n)}</div><div class="d">${esc(l.q)} × ${TL(l.pk)}${esc(l.u)}${l.v?' · '+esc(l.v):''}</div></div><div class="a">${TL(l.a)}</div></div>`).join('')}</div>${s.disc?`<div style="display:flex;justify-content:space-between;color:#6e6e73;font-size:22px;padding:8px 0"><span>İndirim</span><span>−${TL(s.disc)}</span></div>`:''}<div class="tot"><span style="font-size:26px;color:#6e6e73">Toplam</span><b>${TL(s.tot)}</b></div>`;DSP.n=ls.length}
  else if(mode==='qr')h+=`<div class="qrw"><div><h1 style="font-size:clamp(30px,5vw,48px);margin:0 0 10px">Bilgilerinizi telefonunuzla gönderin</h1><p style="color:#6e6e73;font-size:22px;margin:0 0 26px">Kameranızı kodun üzerine tutun, WhatsApp'ta açılan mesajı doldurup gönderin.</p><div class="qrb"><div id="dQr" style="width:360px;height:360px"></div></div></div></div>`;
  else h+=`<div class="qrw"><div><div class="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h1 style="font-size:clamp(32px,6vw,60px);margin:30px 0 8px">Teşekkür ederiz${s.first?', '+esc(s.first):''}!</h1><p style="color:#6e6e73;font-size:clamp(20px,3vw,28px)">Güzel günlerde kullanın.</p></div></div>`;
  d.innerHTML=h+'</div>';
  if(mode==='qr'&&s.qr){const q=await qrCanvas(s.qr,360),b=$('#dQr');if(q&&b)b.appendChild(q)}if(mode==='idle'&&igUrl(IG().handle)){const q=await qrCanvas(igUrl(IG().handle),104),b=$('#dIg');if(q&&b)b.appendChild(q)}}
let dxT=0;A.dispX=()=>{if(Date.now()-dxT<600){clearInterval(DSPI);$('#disp')?.remove();try{document.exitFullscreen?.()}catch(e){}}else{dxT=Date.now();toast('Çıkmak için bir kez daha dokunun')}};
const more19=A.more;A.more=()=>{more19();const l=$('#shB .list');if(l)l.insertAdjacentHTML('beforeend','<a class="row" href="#ekran" style="color:inherit"><div class="m"><div class="t">Müşteri ekranı</div></div><span style="color:var(--sub)">›</span></a><a class="row" href="#transfer" style="color:inherit"><div class="m"><div class="t">Şubeler ve transfer</div></div><span style="color:var(--sub)">›</span></a>')};

/* ================= MODÜL 20: kargo / kurye ================= */
const CARR={YURTICI:'Yurtiçi Kargo',MNG:'MNG / DHL eCommerce',ARAS:'Aras Kargo',SURAT:'Sürat Kargo',HEPSIJET:'HepsiJet',PTT:'PTT Kargo',LOCAL:'Kurye',OTHER:'Diğer'};
const SHST={LABEL:'Etiket hazır',PICKED:'Kargoya verildi',TRANSIT:'Yolda',OUT:'Dağıtımda',DELIVERED:'Teslim edildi',RETURNED:'İade döndü'};
const shipUrl=s=>{if(!s||!s.no||s.carrier==='LOCAL')return '';const tp=(SET().ship||{})[s.carrier]||'https://t.17track.net/tr#nums={no}';return safeUrl(tp.replace('{no}',encodeURIComponent(s.no)))};
function shipMsg(o,cu){const s=o.ship,u=shipUrl(s);return `Merhaba ${cu.name.split(' ')[0]}, ${SET().name||'MARİFA'} siparişiniz (${o.id}) ${CARR[s.carrier]||'kargo'} ile yola çıktı.${s.no?' Takip numarası: '+s.no+'.':''}${u?' Takip: '+u:''} İyi günlerde kullanın.`}
function shipSheet(oid){const o=S.orders[oid],cu=S.customers[o.cid]||{},s=o.ship||{carrier:'YURTICI',paid:'CUSTOMER',st:'LABEL',name:cu.name||'',phone:cu.phone||'',addr:cu.addr||'',frag:o.lines.some(l=>S.products[l.pid]?.cat==='Züccaciye')};
  sheet('Kargo / kurye',`<div class="cols"><label class="field"><span>Firma</span><select name="carrier">${Object.entries(CARR).map(([k,v])=>`<option value="${k}" ${s.carrier===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="field"><span>Takip numarası</span><input name="no" value="${esc(s.no||'')}" autocomplete="off" placeholder="Okutun ya da yazın"></label></div>
   <div class="cols"><label class="field"><span>Kargo ücreti (₺)</span><input name="cost" inputmode="decimal" value="${s.costK?esc(nf.format(s.costK/100)):''}" placeholder="0,00"></label><label class="field"><span>Ücreti kim ödüyor</span><select name="paid"><option value="CUSTOMER" ${s.paid==='CUSTOMER'?'selected':''}>Alıcı</option><option value="STORE" ${s.paid==='STORE'?'selected':''}>Mağaza</option></select></label></div>
   <div class="cols"><label class="field"><span>Alıcı</span><input name="name" value="${esc(s.name||'')}" required></label><label class="field"><span>Alıcı telefonu</span><input name="phone" type="tel" value="${esc(s.phone||'')}"></label></div>
   <label class="field"><span>Gönderim adresi</span><textarea name="addr" rows="3" required>${esc(s.addr||'')}</textarea></label>
   <label class="field"><span>Durum</span><select name="st">${Object.entries(SHST).map(([k,v])=>`<option value="${k}" ${s.st===k?'selected':''}>${v}</option>`).join('')}</select></label>
   <label class="chk"><input type="checkbox" name="frag" ${s.frag?'checked':''}> Etikete “Kırılabilir – Züccaciye” uyarısı ekle</label>`,'Kaydet',async f=>{if(!f.name.trim()||!f.addr.trim())return toast('Alıcı ve adresi yazın.',1);
    const x=clone(o);delete x.id;const was=o.ship||{};const n={carrier:f.carrier,no:f.no.trim(),costK:parseTL(f.cost)||0,paid:f.paid,name:f.name.trim(),phone:f.phone.trim(),addr:f.addr.trim(),st:f.st,frag:!!f.frag,at:was.at||nowISO(),by:SELLER||''};
    if(f.st!=='LABEL'&&!was.shippedAt)n.shippedAt=nowISO();else if(was.shippedAt)n.shippedAt=was.shippedAt;if(f.st==='DELIVERED')n.deliveredAt=was.deliveredAt||nowISO();
    x.ship=n;x.shlog=[...(x.shlog||[]),{st:f.st,at:nowISO(),by:SELLER||''}].slice(-30);if(!(await put('orders',oid,x)))return false;
    const o2={...x,id:oid};if(n.no&&!was.no&&cu.kvkk?.wa&&wa(cu.phone)){sheet('Müşteriye bildir',`<pre style="white-space:pre-wrap;background:var(--fill);border-radius:14px;padding:14px;font:14px/1.5 -apple-system,system-ui,sans-serif">${esc(shipMsg(o2,cu))}</pre><div class="acts"><a class="btn g" target="_blank" rel="noopener" href="${esc(waLink(cu.phone,shipMsg(o2,cu)))}">WhatsApp'ta aç</a><button type="button" class="btn" data-a="shipLbl" data-id="${esc(oid)}">Kargo etiketi bas</button></div>`,null);return false}
    toast('Kargo bilgisi kaydedildi');orderSheet(oid);return false})}
function shipCanvas(oid,dpm,qr){const o=S.orders[oid],s=o.ship||{},st=SET(),W=Math.round(100*dpm),H=Math.round(150*dpm),u=dpm,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#000';x.strokeStyle='#000';x.lineWidth=Math.max(2,u*.4);x.strokeRect(u*2,u*2,W-u*4,H-u*4);
  x.font=`600 ${u*3}px ${F7}`;x.fillText('GÖNDERİCİ',u*5,u*8);x.font=`700 ${u*5}px ${F7}`;x.fillText((st.name||'MARİFA').toLocaleUpperCase('tr'),u*5,u*14);x.font=`400 ${u*3.2}px ${F7}`;let y=wrapText(x,[st.addr||'',st.phone?'Tel: '+st.phone:''].filter(Boolean).join(' · '),u*5,u*19,W-u*10,u*3.8,2);
  x.fillRect(u*2,y+u*1,W-u*4,u*.5);y+=u*7;x.font=`600 ${u*3}px ${F7}`;x.fillText('ALICI',u*5,y);x.font=`700 ${u*6.4}px ${F7}`;y=wrapText(x,s.name||'',u*5,y+u*7,W-u*10,u*7,2);x.font=`600 ${u*4.6}px ${F7}`;x.fillText(s.phone||'',u*5,y+u*1);x.font=`400 ${u*4.2}px ${F7}`;y=wrapText(x,s.addr||'',u*5,y+u*7,W-u*10,u*5,5);
  y=Math.max(y,u*86);x.fillRect(u*2,y,W-u*4,u*.5);
  const qs=u*36;if(qr){x.imageSmoothingEnabled=false;x.drawImage(qr,u*5,y+u*4,qs,qs)}const tx=qr?u*45:u*5;
  x.font=`600 ${u*3}px ${F7}`;x.fillText('KARGO',tx,y+u*9);x.font=`700 ${u*5}px ${F7}`;x.fillText(CARR[s.carrier]||'',tx,y+u*15);x.font=`600 ${u*3}px ${F7}`;x.fillText('TAKİP NO',tx,y+u*22);x.font=`700 ${u*4.6}px ui-monospace,Menlo,monospace`;wrapText(x,s.no||'—',tx,y+u*28,W-tx-u*5,u*5,2);
  x.font=`600 ${u*3}px ${F7}`;x.fillText('SİPARİŞ '+oid,tx,y+u*38);
  const by=H-u*24;if(s.frag){x.lineWidth=u*.8;x.strokeRect(u*5,by,W-u*10,u*16);x.beginPath();const gx=u*13,gy=by+u*3;x.moveTo(gx-u*4,gy);x.lineTo(gx+u*4,gy);x.lineTo(gx+u*3,gy+u*6);x.quadraticCurveTo(gx,gy+u*8,gx-u*3,gy+u*6);x.closePath();x.moveTo(gx,gy+u*7.5);x.lineTo(gx,gy+u*11);x.moveTo(gx-u*3,gy+u*11);x.lineTo(gx+u*3,gy+u*11);x.stroke();
    x.font=`800 ${u*5.2}px ${F7}`;x.fillText('KIRILABİLİR',u*22,by+u*7.5);x.font=`600 ${u*3.6}px ${F7}`;x.fillText('Züccaciye · dikkatli taşıyın',u*22,by+u*12.5)}
  x.font=`400 ${u*2.8}px ${F7}`;x.fillText(fD(today())+(s.paid==='CUSTOMER'?' · Ücreti alıcı öder':' · Ücreti gönderici öder'),u*5,H-u*5);return c}
async function shipLabel(oid){const s=S.orders[oid].ship||{};const q=await qrCanvas(shipUrl(s)||s.no||oid,300);printPick('Kargo etiketi (100×150 mm)',[{t:{w:100,h:150,canvasFn:dpm=>shipCanvas(oid,dpm,q)},d:{},n:1}],'Termal yazıcıda 100×150 mm etiket rulosu kullanın.')}
Object.assign(A,{ship:b=>shipSheet(b.dataset.id),shipLbl:b=>shipLabel(b.dataset.id)});
const orderSheet20=orderSheet;orderSheet=function(id){orderSheet20(id);const o=S.orders[id];if(!o)return;const acts=[...$('#shB').querySelectorAll(':scope > .acts')].pop()||$('#shB');
  let h='';if(o.status!=='cancel'){h+=`<button type="button" class="btn" data-a="ship" data-id="${esc(id)}">${o.ship?'Kargo: '+esc(SHST[o.ship.st]||''):'Kargoya ver'}</button>`;if(o.ship)h+=`<button type="button" class="btn" data-a="shipLbl" data-id="${esc(id)}">Kargo etiketi</button>`;if(o.lines.some(l=>!l.svc&&l.qty-(l.ret||0)>0))h+=`<button type="button" class="btn" data-a="gtNew" data-id="${esc(id)}">Hediye değişim kartı</button>`;if(delivDate(o)&&o.cid)h+=`<button type="button" class="btn" data-a="rate" data-id="${esc(id)}">Müşteriye puanlat</button>`}
  acts.insertAdjacentHTML('beforeend',h);
  const f=S.feedback[id];if(f&&f.rating)$('#shB').insertAdjacentHTML('beforeend',`<div class="card" style="margin-top:12px"><b>${'★'.repeat(f.rating)}${'☆'.repeat(5-f.rating)}</b> <span class="muted">${tm(f.at)}${f.by?' · '+esc(f.by):''}</span>${f.comment?`<p>${esc(f.comment)}</p>`:''}${f.rating<=3&&ADMIN&&!f.rev?`<button type="button" class="btn s" data-a="fbRev" data-id="${esc(id)}">İncelendi olarak işaretle</button>`:f.rev?`<p class="muted">İncelendi · ${tm(f.rev.at)}</p>`:''}</div>`);
  if(o.ship){const s=o.ship,u=shipUrl(s);$('#shB').insertAdjacentHTML('beforeend',`<div class="card" style="margin-top:12px"><h3 style="margin:0 0 6px;font-size:16px">Kargo</h3><p style="margin:0">${esc(CARR[s.carrier]||'')} · ${B(SHST[s.st]||'',s.st==='DELIVERED'?'b-ok':s.st==='RETURNED'?'b-bad':'b-blue')}</p>${s.no?`<p class="num" style="margin:6px 0">${esc(s.no)} <button type="button" class="btn s" data-a="copy" data-t="${esc(s.no)}">Kopyala</button>${u?` <a class="btn s" target="_blank" rel="noopener" href="${esc(u)}">Takip et</a>`:''}</p>`:''}<p class="muted" style="margin:0">${esc(s.name)} · ${esc(s.addr)}${s.costK?' · ücret '+TL(s.costK)+' ('+(s.paid==='STORE'?'mağaza':'alıcı')+')':''}</p></div>`)}};
const openTracker20=openTracker;openTracker=function(id,o){openTracker20(id,o);o=o||S.orders[id];if(!o||!o.ship||o.ship.st==='LABEL')return;const s=o.ship,u=shipUrl(s);
  $('#trk .tk-card')?.insertAdjacentHTML('afterend',`<div class="tk-card" style="margin-top:14px;text-align:left"><div style="display:flex;align-items:center;gap:12px"><div style="width:48px;height:48px;border-radius:14px;background:color-mix(in srgb,var(--blue) 14%,transparent);display:grid;place-items:center"><svg viewBox="0 0 24 24" style="width:28px;height:28px;fill:none;stroke:var(--blue);stroke-width:1.8;stroke-linejoin:round"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg></div><div><b data-i18n="ship">${s.st==='DELIVERED'?'Kargonuz teslim edildi':'Kargoya verildi'}</b><div class="muted">${esc(CARR[s.carrier]||'')}${s.shippedAt?' · '+fD(s.shippedAt.slice(0,10)):''}</div></div></div>
   ${s.no?`<div style="display:flex;align-items:center;gap:8px;margin-top:12px;background:var(--fill);border-radius:12px;padding:10px 12px"><span class="num" style="flex:1;font-weight:600">${esc(s.no)}</span><button type="button" class="btn s" data-a="copy" data-t="${esc(s.no)}">Kopyala</button></div>`:''}${u?`<a class="btn p w" style="margin-top:12px" target="_blank" rel="noopener" href="${esc(u)}">Kargomu canlı takip et</a>`:''}</div>`)};

/* ================= MODÜL 20: şubeler ve depo transferi ================= */
const BRS=()=>{const l=(SET().br||[]).filter(b=>b&&b.code&&b.on!==false);return l.length?l:[{code:'MERKEZ',name:'Ana Mağaza',type:'STORE',def:true}]};
const DEFBR=()=>(BRS().find(b=>b.def)||BRS()[0]).code;
const brName=c=>c==='ALL'?'Tüm şubeler':(BRS().find(b=>b.code===c)||{name:c}).name;
let LOCKBR='';
const BCUR=()=>{if(BRS().length<2)return DEFBR();if(LOCKBR&&BRS().some(b=>b.code===LOCKBR))return LOCKBR;let v='';try{v=localStorage.getItem('marifa.br')||''}catch(e){}if(v==='ALL'&&ADMIN)return 'ALL';return BRS().some(b=>b.code===v)?v:DEFBR()};
const WBR=()=>{const c=BCUR();return c==='ALL'?DEFBR():c};
const brOf=x=>x&&x.br||DEFBR();
const multi=()=>BRS().length>1;
const calc20=calc;calc=function(){if(memo&&memo.sb!==undefined)return memo;const m=calc20();if(!multi()){m.sb=null;return m}
  const D=DEFBR(),sb={},add=(b,p,q)=>{(sb[b]=sb[b]||{})[p]=((sb[b]||{})[p]||0)+q};
  for(const [id,p] of Object.entries(S.products))add(D,id,p.stock0||0);
  for(const a of Object.values(S.adj))if(a.pid in S.products)add(a.br||D,a.pid,a.qty||0);
  for(const o of Object.values(S.orders))if(o.status!=='cancel')for(const l of o.lines||[])if(l.pid in S.products)add(o.br||D,l.pid,-(l.qty-(l.ret||0)));
  for(const [p,q] of Object.entries(m.res||{}))add(D,p,-q);
  m.sb=sb;m.tot=m.st;const c=BCUR();if(c!=='ALL'){const st={};for(const id of Object.keys(S.products))st[id]=(sb[c]||{})[id]||0;m.st=st}return m};
const put20=put;put=async function(c,id,o){if((c==='orders'||c==='adj'||c==='transfers')&&!S[c][id]&&!o.br&&c!=='transfers')o={...o,br:WBR()};return put20(c,id,o)};
const cashId=(d,b)=>!b||b===DEFBR()?d:d+'@'+b;
const cashDay20=cashDay;cashDay=function(d){if(!multi())return cashDay20(d);const c=BCUR();
  const one=b=>{const doc=S.cash[cashId(d,b)]||{},r={cash:0,card:0,iban:0,bal:0,in:0,out:0};Object.values(S.orders).forEach(o=>{if(brOf(o)!==b)return;(o.pays||[]).forEach(p=>{if(p.date===d)r[p.method]=(r[p.method]||0)+p.amt})});(doc.ent||[]).forEach(e=>{if(e.dir>0)r.in+=e.amt;else r.out+=e.amt});r.open=doc.open||0;r.exp=r.open+r.cash+r.in-r.out;r.doc=doc;return r};
  if(c!=='ALL')return one(c);const all=BRS().map(b=>one(b.code)),r={doc:{ent:[]}};['cash','card','iban','bal','in','out','open','exp'].forEach(k=>r[k]=all.reduce((a,x)=>a+(x[k]||0),0));r.doc={ent:all.flatMap(x=>x.doc.ent||[]),...(all.every(x=>x.doc.counted!=null)?{counted:all.reduce((a,x)=>a+x.doc.counted,0)}:{})};return r};
const cashSave20=cashSave;cashSave=function(d,fn){if(!multi())return cashSave20(d,fn);if(BCUR()==='ALL'){toast('Kasa işlemi için bir şube seçin.',1);return Promise.resolve(false)}const b=BCUR();return cashSave20(cashId(d,b),o=>{fn(o);o.br=b})};
A.open=()=>{const d=UI.kd||today();if(multi()&&BCUR()==='ALL')return toast('Kasa işlemi için bir şube seçin.',1);sheet('Kasa açılışı',`<label class="field"><span>Güne başlarken kasadaki nakit (₺)</span><input name="a" inputmode="decimal" value="${esc(nf.format((cashDay(d).doc.open||0)/100))}"></label>`,'Kaydet',async f=>{const a=parseTL(f.a);if(!(a>=0))return toast('Tutarı kontrol edin.',1);await cashSave(d,o=>o.open=a);return true})};
const kasa20=V.kasa;V.kasa=()=>{if(!multi())return kasa20();const c=BCUR(),d=UI.kd||today();const s0=Object.values(S.orders);
  const saved=S.orders;if(c!=='ALL'){const f={};for(const [k,o] of Object.entries(saved))if(brOf(o)===c)f[k]=o;S.orders=f}let h;try{h=kasa20()}finally{S.orders=saved}
  h=`<p class="muted" style="margin:0 0 10px">${B(brName(c),'b-blue')} ${c==='ALL'?'Tüm şubelerin toplamı · salt okunur':'Bu şubenin kasası'}</p>`+h;
  if(c==='ALL')h=h.replace(/<div class="card"><h2>Gün işlemleri<\/h2>[\s\S]*$/,'<div class="card"><h2>Gün işlemleri</h2><p class="muted">Açılış, gider ve gün sonu için üst çubuktan bir şube seçin.</p></div></div>');return h};
const ozet20=V.ozet;V.ozet=()=>{if(!multi()||BCUR()==='ALL')return (multi()?`<p class="muted" style="margin:0 0 10px">${B('Tüm şubeler','b-blue')} konsolide görünüm</p>`:'')+ozet20();calc();const c=BCUR(),saved=S.orders,f={};for(const [k,o] of Object.entries(saved))if(brOf(o)===c)f[k]=o;S.orders=f;let h;try{h=ozet20()}finally{S.orders=saved}return `<p class="muted" style="margin:0 0 10px">${B(brName(c),'b-blue')} şubesinin satışları</p>`+h};
const prodSheet20=prodSheet;prodSheet=function(id,bc){prodSheet20(id,bc);if(!id||!multi())return;const c=calc(),p=S.products[id],u=U(p);if(!c.sb)return;
  $('#shB').insertAdjacentHTML('afterbegin',`<div class="card" style="padding:12px 14px;margin:0 0 12px;background:var(--fill);border:0;box-shadow:none"><div class="muted" style="font-size:12.5px">Şube stok dağılımı</div><div style="font-weight:600">${BRS().map(b=>esc(b.name)+': '+fq((c.sb[b.code]||{})[id]||0,u)).join(' · ')}</div></div>`)};
const urun20=V.urunler;V.urunler=()=>{let h=urun20();if(multi())h=h.replace('<div class="bar">',`<div class="bar"><a class="btn" href="#transfer">Transfer</a>`);return h};
/* Üst çubuk şube seçici */
function brChip(){let b=$('#brChip');if(!multi()){b?.remove();return}if(!b){$('#sync')?.insertAdjacentHTML('beforebegin',`<button id="brChip" data-a="brPick" class="btn s" style="min-height:36px"></button>`);b=$('#brChip')}if(b)b.textContent=brName(BCUR())+(LOCKBR?'':' ▾')}
new MutationObserver(brChip).observe($('#view'),{childList:true});
A.brPick=()=>{if(LOCKBR)return toast('Hesabınız '+brName(LOCKBR)+' şubesine atanmış.');sheet('Şube seçin',`<div class="list">${[...(ADMIN?[{code:'ALL',name:'Tüm şubeler',type:'ALL'}]:[]),...BRS()].map(b=>`<button type="button" class="row" data-a="brSet" data-v="${esc(b.code)}"><div class="m"><div class="t">${esc(b.name)}</div><div class="d">${b.type==='WAREHOUSE'?'Depo':b.type==='ALL'?'Konsolide, salt okunur kasa':'Mağaza'} · ${esc(b.code)}</div></div>${BCUR()===b.code?'<span style="color:var(--blue)">✓</span>':''}</button>`).join('')}</div>`,null)};
A.brSet=b=>{try{localStorage.setItem('marifa.br',b.dataset.v)}catch(e){}closeSheet();memo=null;schedule();toast(brName(b.dataset.v)+' seçildi')};
/* Ayarlar: şubeler, sadakat, kargo */
const ayar20=V.ayarlar;V.ayarlar=()=>{const L=LOY(),dis=ADMIN?'':'disabled',sh=SET().ship||{};return ayar20()+`
 <div class="card" style="margin-top:16px"><h2>Şubeler ve depolar${ADMIN?'<button class="r btn s" data-a="brEdit">Şube / depo ekle</button>':''}</h2><div class="list">${BRS().map(b=>`<button type="button" class="row" data-a="brEdit" data-v="${esc(b.code)}" ${dis}><div class="m"><div class="t">${esc(b.name)} ${b.def?B('Varsayılan','b-blue'):''}</div><div class="d">${esc(b.code)} · ${b.type==='WAREHOUSE'?'Depo':'Mağaza'}${b.addr?' · '+esc(b.addr):''}</div></div></button>`).join('')}</div><p class="muted">Eski kayıtların hepsi varsayılan şubeye (${esc(brName(DEFBR()))}) aittir; ikinci şube ya da depo eklenince stok ve kasa şube bazında ayrılır.</p></div>
 <form class="card" id="loyF" style="margin-top:16px"><h2>Sadakat ve yorum</h2><div class="cols"><label class="field"><span>Davet ödülü (₺, iki tarafa)</span><input name="ref" inputmode="decimal" value="${esc(nf.format(L.ref/100))}" ${dis}></label><label class="field"><span>Hediye kartı değişim süresi (gün)</span><input name="gDays" inputmode="numeric" value="${L.gDays}" ${dis}></label></div><label class="field"><span>Google yorum bağlantısı</span><input name="gUrl" value="${esc(L.gUrl)}" placeholder="https://g.page/r/…/review" ${dis}></label><p class="muted">Google Haritalar'da işletmenizi açıp “Yorum iste” bağlantısını kopyalayın. 4–5 yıldız veren müşteriye bu bağlantı gösterilir.</p>${ADMIN?'<button class="btn p">Kaydet</button>':''}</form>
 <form class="card" id="shipF" style="margin-top:16px"><h2>Kargo takip bağlantıları</h2><p class="muted">Boş bırakılan firmalar 17TRACK üzerinden açılır. Kendi bağlantınızı yazacaksanız takip numarası yerine {no} yazın.</p>${Object.entries(CARR).filter(([k])=>k!=='LOCAL').map(([k,v])=>`<label class="field"><span>${v}</span><input name="${k}" value="${esc(sh[k]||'')}" placeholder="https://…{no}" ${dis}></label>`).join('')}${ADMIN?'<button class="btn p">Kaydet</button>':''}</form>`};
document.addEventListener('submit',async e=>{if(e.target.id==='loyF'){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const g=f.gUrl.trim();if(g&&!safeUrl(g))return toast('Bağlantı https:// ile başlamalı.',1);await put('settings','main',{...clone(SET()),loy:{ref:parseTL(f.ref)||0,gDays:Math.max(1,parseInt(f.gDays)||30),gUrl:g}});toast('Kaydedildi')}
  if(e.target.id==='shipF'){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),o={};for(const [k,v] of Object.entries(f)){const t=v.trim();if(t){if(!safeUrl(t.replace('{no}','x'))||!t.includes('{no}'))return toast(CARR[k]+': bağlantı https:// ile başlamalı ve {no} içermeli.',1);o[k]=t}}await put('settings','main',{...clone(SET()),ship:o});toast('Kaydedildi')}},true);
A.brEdit=b=>{const code=b.dataset.v,x=code?BRS().find(z=>z.code===code):{type:'STORE'};sheet(code?'Şube / depo':'Yeni şube / depo',`<div class="cols"><label class="field"><span>Kod</span><input name="code" value="${esc(x.code||'')}" ${code?'readonly':''} placeholder="DEPO-1" style="text-transform:uppercase" required></label><label class="field"><span>Ad</span><input name="name" value="${esc(x.name||'')}" required placeholder="Depo"></label></div><label class="field"><span>Tür</span><select name="type"><option value="STORE" ${x.type!=='WAREHOUSE'?'selected':''}>Mağaza</option><option value="WAREHOUSE" ${x.type==='WAREHOUSE'?'selected':''}>Depo</option></select></label><label class="field"><span>Adres</span><input name="addr" value="${esc(x.addr||'')}"></label><label class="field"><span>Telefon</span><input name="phone" value="${esc(x.phone||'')}"></label>`,'Kaydet',async f=>{const c=trUp(f.code).slice(0,12)||'';if(!c||!f.name.trim())return toast('Kod ve ad gerekli.',1);
  let l=clone(SET().br||BRS());if(!code&&l.some(z=>z.code===c))return toast('Bu kod kullanılıyor.',1);const n={code:c,name:f.name.trim(),type:f.type,addr:f.addr.trim(),phone:f.phone.trim(),def:x.def||!l.length,on:true};const i=l.findIndex(z=>z.code===c);if(i>=0)l[i]={...l[i],...n};else l.push(n);if(!l.some(z=>z.def))l[0].def=true;await put('settings','main',{...clone(SET()),br:l});memo=null;return true})};
/* Transfer */
R.transfer='Şubeler ve transfer';
const TRS={req:['İstendi','b-warn'],yol:['Yolda','b-blue'],ok:['Teslim alındı','b-ok'],iptal:['İptal','']};
V.transfer=()=>{const c=calc(),ts=vals('transfers').sort((a,b)=>a.at<b.at?1:-1),seg=UI.seg.tr||'acik',xs=ts.filter(t=>seg==='acik'?['req','yol'].includes(t.st):!['req','yol'].includes(t.st));
  if(!multi())return `<div class="card"><h2>Tek şube</h2><p>Transfer için Ayarlar › Şubeler ve depolar bölümünden ikinci bir şube ya da depo ekleyin.</p>${ADMIN?'<button class="btn p" data-a="brEdit">Şube / depo ekle</button>':''}</div>`;
  return `<div class="bar"><button class="btn p" data-a="trNew">Depodan / şubeden iste</button><span class="sp"></span>${SEG('tr',[['acik','Açık'],['kapali','Kapanan']],seg)}</div>
  <div class="card"><div class="list">${xs.map(t=>`<button class="row" data-a="trOpen" data-id="${esc(t.id)}"><div class="m"><div class="t">${esc(t.no)} · ${esc(brName(t.from))} → ${esc(brName(t.to))}</div><div class="d">${t.items.length} kalem · ${tm(t.at)}${t.by?' · '+esc(t.by):''}</div></div>${B(TRS[t.st][0],TRS[t.st][1])}</button>`).join('')||'<p class="empty">Kayıt yok.</p>'}</div></div>
  <div class="card" style="margin-top:16px"><h2>Şube stokları (kritik)</h2><div class="list">${vals('products').filter(p=>BRS().some(b=>((c.sb||{})[b.code]||{})[p.id]<=(p.min||0))).slice(0,30).map(p=>`<div class="row"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${BRS().map(b=>esc(b.name)+': '+fq(((c.sb||{})[b.code]||{})[p.id]||0,U(p))).join(' · ')}</div></div></div>`).join('')||'<p class="empty">Kritik stok yok.</p>'}</div></div>`};
let TRF=null;
async function trNo(){const y=today().slice(0,4),pre='TRF-'+y+'-';let n=vals('transfers').filter(t=>(t.no||'').startsWith(pre)).reduce((a,t)=>Math.max(a,+t.no.slice(pre.length)||0),0)+1;
  for(let k=0;k<30;k++,n++){const no=pre+String(n).padStart(4,'0');if(vals('transfers').some(t=>t.no===no))continue;if(MODE!=='db')return no;try{const r=await DB.doc('transfers/no-'+no).acquire({holder:TAB,ttlMs:10000});if(r.acquired)return no}catch(e){return null}}return null}
function trSheet(){const T=TRF,c=calc(),ps=vals('products').sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  sheet('Transfer talebi',`<div class="cols"><label class="field"><span>Nereden</span><select id="trFrom">${BRS().map(b=>`<option value="${esc(b.code)}" ${T.from===b.code?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label><label class="field"><span>Nereye</span><select id="trTo">${BRS().map(b=>`<option value="${esc(b.code)}" ${T.to===b.code?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label></div>
   <div class="search"><input id="trIn" placeholder="Barkod okutun ve Enter" autocomplete="off" aria-label="Barkod"></div>
   <div class="cols" style="margin-top:8px"><select id="trP" aria-label="Ürün"><option value="">Listeden ürün seçin</option>${ps.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${p.color?' · '+esc(p.color):''} · ${esc(brName(T.from))}: ${fq(((c.sb||{})[T.from]||{})[p.id]||0,U(p))}</option>`).join('')}</select></div>
   <div class="list" style="margin-top:10px">${T.items.map((it,k)=>{const p=S.products[it.pid],u=U(p),have=((c.sb||{})[T.from]||{})[it.pid]||0;return `<div class="row"><div class="m"><div class="t">${esc(p?.name||'?')}</div><div class="d">${esc(brName(T.from))}'da ${fq(have,u)}${it.qty>have?' · <b style="color:var(--red)">yetersiz</b>':''}</div></div><input data-tq="${k}" inputmode="decimal" style="width:90px" value="${esc(q2in(it.qty,u))}" aria-label="Miktar"><button type="button" class="btn s d" data-a="trRm" data-i="${k}" aria-label="Kaldır">×</button></div>`}).join('')||'<p class="empty">Ürün okutun ya da listeden seçin.</p>'}</div>
   <label class="field"><span>Not</span><input id="trNote" value="${esc(T.note||'')}"></label>`,'Talebi oluştur',async()=>{if(T.from===T.to)return toast('Kaynak ve hedef farklı olmalı.',1);if(!T.items.length)return toast('Ürün ekleyin.',1);const no=await trNo();if(!no)return toast('Fiş numarası alınamadı.',1);
    await put('transfers',rid(),{no,from:T.from,to:T.to,st:'req',items:T.items.filter(i=>i.qty>0),note:($('#trNote')?.value||'').trim(),at:nowISO(),by:SELLER||''});TRF=null;toast(no+' oluşturuldu');return true},'trf');setTimeout(()=>$('#trIn')?.focus(),250)}
function trAdd(pid){const p=S.products[pid];if(!p)return;const st=U(p)==='m'?100:1,it=TRF.items.find(x=>x.pid===pid);if(it)it.qty+=st;else TRF.items.push({pid,qty:st});beep();trSheet()}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='trIn'){e.preventDefault();const h=byBC(e.target.value.trim());e.target.value='';if(h)trAdd(h[0]);else toast('Barkod bulunamadı',1)}});
document.addEventListener('change',e=>{if(!TRF)return;const t=e.target;if(t.id==='trFrom'){TRF.from=t.value;trSheet()}else if(t.id==='trTo'){TRF.to=t.value;trSheet()}else if(t.id==='trP'&&t.value)trAdd(t.value);else if(t.dataset.tq!=null){const it=TRF.items[+t.dataset.tq],u=U(S.products[it.pid]);it.qty=Math.max(0,parseQ(t.value,u)||0);trSheet()}else if(t.id==='trNote')TRF.note=t.value});
const scan20=scanCode;scanCode=function(c){if(sheetKind==='trf'&&TRF){const h=byBC(String(c).trim());if(h){trAdd(h[0]);return}}return scan20(c)};
function trOpen(id){const t=S.transfers[id];if(!t)return;const c=calc();
  sheet(t.no,`<div class="acts" style="margin-bottom:10px">${B(TRS[t.st][0],TRS[t.st][1])}${B(brName(t.from)+' → '+brName(t.to),'')}</div>
   <div class="list">${t.items.map(it=>{const p=S.products[it.pid],u=U(p);return `<div class="row"><div class="m"><div class="t">${esc(p?.name||'?')}</div><div class="d">${esc(brName(t.from))}: ${fq(((c.sb||{})[t.from]||{})[it.pid]||0,u)} · ${esc(brName(t.to))}: ${fq(((c.sb||{})[t.to]||{})[it.pid]||0,u)}</div></div><div class="k num">${fq(it.qty,u)}</div></div>`}).join('')}</div>${t.note?`<p class="muted">Not: ${esc(t.note)}</p>`:''}
   <div class="muted" style="font-size:13px;margin-top:8px">İstendi ${tm(t.at)} · ${esc(t.by||'')}${t.ship?'<br>Sevk edildi '+tm(t.ship.at)+' · '+esc(t.ship.by||''):''}${t.recv?'<br>Teslim alındı '+tm(t.recv.at)+' · '+esc(t.recv.by||''):''}${t.cancel?'<br>İptal '+tm(t.cancel.at)+' · '+esc(t.cancel.by||''):''}</div>
   <div class="acts" style="margin-top:14px">${t.st==='req'?`<button type="button" class="btn p" data-a="trGo" data-id="${esc(id)}" data-v="ship">Sevk et</button><button type="button" class="btn d" data-a="trGo" data-id="${esc(id)}" data-v="cancel">Talebi iptal et</button>`:t.st==='yol'?`<button type="button" class="btn g" data-a="trGo" data-id="${esc(id)}" data-v="recv">Teslim al</button><button type="button" class="btn d" data-a="trGo" data-id="${esc(id)}" data-v="cancel">İptal (kaynağa iade)</button>`:''}</div>`,null)}
async function trGo(id,act){const t0=S.transfers[id];if(!t0)return;
  if(act==='ship'){const c=calc(),short=t0.items.filter(it=>(((c.sb||{})[t0.from]||{})[it.pid]||0)<it.qty);if(short.length&&!(await ask(short.map(i=>S.products[i.pid]?.name).join(', ')+' için '+brName(t0.from)+' stoğu yetersiz görünüyor. Yine de sevk edilsin mi?','Sevk et')))return}
  if(act==='cancel'&&!(await ask(t0.st==='yol'?'Transfer iptal edilsin mi? Ürünler '+brName(t0.from)+' stoğuna geri döner.':'Talep iptal edilsin mi?','İptal et',1)))return;
  const ok=await withLease('transfers',id,async cur=>{if(!cur)return false;const at=nowISO(),by=SELLER||'',x={...cur};delete x.id;
    if(act==='ship'){if(cur.st!=='req'){toast('Bu fiş zaten '+TRS[cur.st][0].toLowerCase()+'.',1);return false}for(let i=0;i<cur.items.length;i++){const it=cur.items[i];await put('adj','tr-'+id+'-s-'+i,{pid:it.pid,qty:-it.qty,br:cur.from,why:'Transfer '+cur.no+' sevk',tr:id,at,date:today(),by})}x.st='yol';x.ship={at,by}}
    else if(act==='recv'){if(cur.st!=='yol'){toast('Bu fiş yolda değil.',1);return false}for(let i=0;i<cur.items.length;i++){const it=cur.items[i];await put('adj','tr-'+id+'-r-'+i,{pid:it.pid,qty:it.qty,br:cur.to,why:'Transfer '+cur.no+' teslim',tr:id,at,date:today(),by})}x.st='ok';x.recv={at,by}}
    else{if(!['req','yol'].includes(cur.st))return false;if(cur.st==='yol')for(let i=0;i<cur.items.length;i++){const it=cur.items[i];await put('adj','tr-'+id+'-c-'+i,{pid:it.pid,qty:it.qty,br:cur.from,why:'Transfer '+cur.no+' iptal',tr:id,at,date:today(),by})}x.st='iptal';x.cancel={at,by}}
    return put('transfers',id,x)});
  if(ok){memo=null;toast({ship:'Sevk edildi · '+brName(t0.from)+' stoğundan düştü',recv:'Teslim alındı · '+brName(t0.to)+' stoğuna eklendi',cancel:'İptal edildi'}[act]);trOpen(id)}}
Object.assign(A,{trNew:()=>{const wh=BRS().find(b=>b.type==='WAREHOUSE'&&b.code!==WBR());TRF={from:wh?wh.code:BRS().find(b=>b.code!==WBR()).code,to:WBR(),items:[],note:''};trSheet()},trRm:b=>{TRF.items.splice(+b.dataset.i,1);trSheet()},trOpen:b=>trOpen(b.dataset.id),trGo:b=>trGo(b.dataset.id,b.dataset.v)});
const seg20=A.seg;A.seg=b=>{if(b.dataset.k==='tr'){UI.seg.tr=b.dataset.v;schedule();return}return seg20(b)};
const notifs20=notifs;notifs=function(){const out=notifs20(),c=WBR(),cut=addDays(today(),-3);if(multi())vals('transfers').forEach(t=>{if(t.st==='req'&&(t.from===c||ADMIN)&&(t.at||'')>=cut)out.push({at:t.at,type:'Transfer talebi',t:t.no+' · '+brName(t.from)+' → '+brName(t.to),d:t.items.length+' kalem',c:'b-warn'});if(t.st==='yol'&&t.to===c)out.push({at:t.ship.at,type:'Transfer yolda',t:t.no,d:'Gelince “Teslim al” deyin',c:'b-blue'})});return out.sort((a,b)=>a.at<b.at?1:-1).slice(0,60)};
window.addEventListener('scroll',()=>document.querySelector('.top')?.classList.toggle('sc',scrollY>4),{passive:true});
