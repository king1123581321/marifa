/* ================= Modül 45 (UX Paket 11): Kumaş stüdyosu adım akışı · önce/sonra kaydırıcısı · geri al =================
   Önek: KS*. Görsel işleme cihazda yapılır; fotoğraf hiçbir yere gönderilmez (yapay zekâ kutu önerisi hariç, o da mevcut ayara bağlı). */
const KS_CSS=`.ksKar{position:relative;border-radius:16px;overflow:hidden;background:#fff;margin-top:12px;user-select:none}.ksKar img{display:block;width:100%}
.ksKar .ust{position:absolute;inset:0;overflow:hidden}.ksKar .ust img{width:100%;height:100%;object-fit:cover}.ksKar .cizgi{position:absolute;top:0;bottom:0;width:3px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.25);pointer-events:none}
.ksKar .et{position:absolute;top:8px;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font-size:12px}.ksKar input[type=range]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}`;
(()=>{const s=document.createElement('style');s.textContent=KS_CSS;document.head.appendChild(s)})();
let KS_GEC=[],KS_ON=50;
const ksAnlik=()=>({seed:{...FST.seed},tapped:FST.tapped,tol:FST.tol,scale:FST.scale,kind:FST.kind,kindSet:FST.kindSet,mode:FST.mode});
function ksKaydet(){if(!FST.bmp)return;const a=ksAnlik(),s=KS_GEC[KS_GEC.length-1];if(s&&JSON.stringify(s)===JSON.stringify(a))return;KS_GEC.push(a);if(KS_GEC.length>20)KS_GEC.shift()}
// Değiştiren her işlemden ÖNCE anlık durumu kaydet (yakalama aşamasında, asıl işleyiciden önce çalışır)
document.addEventListener('click',e=>{if(e.target.closest&&(e.target.closest('#fstPic')||e.target.closest('[data-a=fstMode]')||e.target.closest('[data-a=seg][data-k=fstK]')))ksKaydet()},true);
document.addEventListener('change',e=>{if(e.target.id==='fstTol'||e.target.id==='fstSc')ksKaydet()},true);
A.ksGeri=async()=>{const s=KS_GEC.pop();if(!s)return;Object.assign(FST,{seed:s.seed,tapped:s.tapped,tol:s.tol,scale:s.scale,kind:s.kind,kindSet:s.kindSet,mode:s.mode});$('#shB').style.opacity='.6';await fstCompute();fstDraw();toast('Geri alındı')};
const fabStudio45=fabStudio;fabStudio=async function(...a){KS_GEC=[];KS_ON=50;return fabStudio45.apply(this,a)};
const fstDraw45=fstDraw;fstDraw=function(...a){const r=fstDraw45.apply(this,a);try{const b=$('#shB');if(!b)return r;b.style.opacity='';
  const adim=FST.tapped||FST.aiBox?2:1;b.insertAdjacentHTML('afterbegin',`<div style="margin-bottom:12px">${UX.adimlar(['Fotoğraf','Kumaşın yeri','Görünüm','Kullan'],adim)}</div>`);
  // Önizlemeyi önce/sonra karşılaştırmasıyla değiştir: solda kaynak fotoğraf, sağda işlenmiş görsel
  const on=b.querySelector('img[alt="Önizleme"]'),kay=b.querySelector('#fstPic img');
  if(on&&kay){const kap=on.parentElement;kap.outerHTML=`<div class="ksKar" id="ksKar"><img src="${on.src}" alt="İşlenmiş görsel"><div class="ust" style="clip-path:inset(0 ${100-KS_ON}% 0 0)"><img src="${kay.src}" alt="Orijinal fotoğraf"></div><span class="cizgi" style="left:${KS_ON}%"></span><span class="et" style="left:8px">Önce</span><span class="et" style="right:8px">Sonra</span>
     <input type="range" id="ksSur" min="0" max="100" value="${KS_ON}" aria-label="Önce / sonra karşılaştırma: sola çekince işlenmiş görsel, sağa çekince orijinal"></div>`}
  const acts=b.querySelector('.acts');acts&&acts.insertAdjacentHTML('afterbegin',`<button type="button" class="btn" data-a="ksGeri" ${KS_GEC.length?'':'disabled'}>↶ Geri al${KS_GEC.length?' ('+KS_GEC.length+')':''}</button>`)}catch(e){}return r};
document.addEventListener('input',e=>{if(e.target.id!=='ksSur')return;KS_ON=+e.target.value;const k=$('#ksKar');if(!k)return;k.querySelector('.ust').style.clipPath=`inset(0 ${100-KS_ON}% 0 0)`;k.querySelector('.cizgi').style.left=KS_ON+'%'});
