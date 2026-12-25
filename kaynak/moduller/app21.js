/* ================= Modül 35: Kasa hızlı bağlantı – telefonla barkod okutma =================
   Satış ekranındaki QR'ı telefon kamerasıyla okutunca telefon, giriş yapmadan bu kasanın barkod okuyucusu olur.
   Telefonda okunan her barkod kasadaki sepete eklenir (sayım/mal kabul penceresi açıksa oraya). Yalnızca MARİFA sunucusuyla çalışır. */
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Satış/.test(n));if(g)g[1].push(['s_telokut','Telefonla barkod okutma','a:okutQr'])}
const OKU_ON=()=>!!window.MARIFA_LOCAL&&(typeof ffOn!=='function'||ffOn('s_telokut'));
let OKUF=0,okuFoto=()=>{};
let OKU=null,OKUS=0,OKUT=null,OKUB=false,OKUC='',OKUH=0;
try{OKU=JSON.parse(localStorage.getItem('marifa.okut')||'null')}catch(e){OKU=null}
const okuKaydet=()=>{try{OKU?localStorage.setItem('marifa.okut',JSON.stringify(OKU)):localStorage.removeItem('marifa.okut')}catch(e){}};
async function okuYeni(){const r=await window.MARIFA_LOCAL.call('/api/okut/yeni',{eski:OKU&&OKU.id||''});OKU={id:r.id,t:r.t,adresler:r.adresler||[],guvenli:!!r.guvenli,at:Date.now()};OKUS=0;OKUF=0;okuKaydet();return OKU}
function okuUrl(m){if(!OKU)return '';const b=window.MARIFA_API_BASE||(!isLocalHost()?location.origin:(OKU.guvenli&&(OKU.adresler.find(a=>a===OKU.sec)||OKU.adresler[0]))||'');return b?b.replace(/\/+$/,'')+'/okut.html#t='+OKU.t+(m?'&m='+m:''):''}
function okuSepet(){const c=UI.cart||[];return {adet:c.reduce((a,l)=>a+(l.u==='a'?l.qty:1),0),tutarK:c.reduce((a,l)=>a+lineAmt(l),0),son:c.length?c[c.length-1].name:''}}
async function okuYokla(){if(!OKU||!OKU_ON()||!STARTED)return;
  try{const r=await window.MARIFA_LOCAL.call('/api/okut/al',{id:OKU.id,son:OKUS,sonF:OKUF,sepet:okuSepet()});
    const once=OKUB;OKUB=!!r.bagli;OKUC=r.cihaz||'';if(once!==OKUB){okuBtn();okuDurum();if(OKUB)toast('📱 '+(OKUC||'Telefon')+' kasaya bağlandı');}
    for(const k of r.kodlar||[]){OKUS=Math.max(OKUS,k.n);okuIsle(k.kod)}
    for(const f of r.fotolar||[]){OKUF=Math.max(OKUF,f.n);try{okuFoto(f.img)}catch(e){}}}
  catch(e){if(/bitti|Bağlantı bitti/i.test(e.message)){OKU=null;OKUB=false;okuKaydet();okuBtn()}}}
/* Okunan barkod nereye gider: QR'ın açıldığı ekrandaki barkod kutusu > açık sayım penceresi > ekrandaki barkod kutusu > satış */
const OKU_ENTER=['sq','scanIn','gScan','trIn'],OKU_PH=/barkod|okutun|okut ya da|kodu yazın|MRF-H/i;
let OKUH_SEL='';
const okuGorunur=el=>!!(el&&el.isConnected&&(el.offsetParent||el.getClientRects().length));
const okuSec=el=>el.id?'#'+CSS.escape(el.id):el.name?'#shB [name="'+CSS.escape(el.name)+'"]':'';
function okuKutular(){return [...document.querySelectorAll('#sheet.on #shB input, #view input')].filter(el=>okuGorunur(el)&&!el.closest('#okuDlg')&&(OKU_ENTER.includes(el.id)||OKU_PH.test(el.placeholder||'')||el.id==='qeQ'))}
function okuYaz(el,kod){el.focus();el.value=kod;el.dispatchEvent(new Event('input',{bubbles:true}));if(OKU_ENTER.includes(el.id))el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));else{el.select&&el.select();toast('Okunan kod yazıldı: '+kod)}}
function okuIsle(kod){OKUH=Date.now();
  let el=OKUH_SEL?document.querySelector(OKUH_SEL):null;if(!okuGorunur(el))el=null;
  if(!el&&sheetKind==='scan'){scanCode(kod);return}
  if(!el)el=okuKutular()[0]||null;
  if(el){okuYaz(el,kod);okuBtn();return}
  if(route()==='satis'||!OKUH_SEL||OKUH_SEL==='satis'){if(route()!=='satis'&&OKUH_SEL==='satis'){location.hash='#satis';setTimeout(()=>scanCode(kod),350);return}scanCode(kod);okuBtn();return}
  scanCode(kod)}
setInterval(okuYokla,700);
function okuBtn(){document.querySelectorAll('[data-a=okutQr]').forEach(b=>{b.innerHTML=OKUB?'📱 Telefon bağlı ✓':'📱 Telefonla okut';b.classList.toggle('p',OKUB)})}
const satis35=V.satis;V.satis=()=>{const h=satis35();if(!OKU_ON())return h;return h.replace('<div class="bar">',`<div class="bar"><button class="btn${OKUB?' p':''}" data-a="okutQr" title="Kasa hızlı bağlantı: telefonu barkod okuyucu yap">${OKUB?'📱 Telefon bağlı ✓':'📱 Telefonla okut'}</button>`)};
function okuDurum(){const e=$('#okuSt');if(!e)return;e.innerHTML=OKUB?`<b style="color:var(--green,#2e7d32)">✓ ${esc(OKUC||'Telefon')} bağlı.</b> Telefonda okuttuğunuz barkodlar bu ekrana gelir.`:'Telefon bekleniyor… Telefonun kamerasını QR koda tutun.';if(OKUB&&$('#okuDlg'))setTimeout(okuKapa,$('#okuDlg').dataset.oto==='1'?1400:1800)}
function okuKapa(){$('#okuDlg')?.remove()}
const OKU_CSS='#okuDlg{position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}#okuDlg .bx{background:var(--card,#fff);color:inherit;border-radius:22px;max-width:420px;width:100%;max-height:92vh;overflow:auto;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.3)}#okuDlg h2{margin:0 0 8px;display:flex;align-items:center}#okuDlg h2 button{margin-left:auto;border:0;background:none;font-size:26px;cursor:pointer;color:inherit}.okuB{white-space:nowrap}';
A.okutQr=async b=>{if(!OKU_ON())return toast('Telefonla okutma yalnızca MARİFA sunucusuyla (masaüstü uygulaması ya da bulut) çalışır.',1);
  OKUH_SEL=(b&&b.dataset&&b.dataset.h)||(route()==='satis'?'satis':'');
  try{if(!OKU)await okuYeni()}catch(e){return toast(e.message,1)}
  const u=okuUrl();okuKapa();
  const d=document.createElement('div');d.id='okuDlg';d.dataset.oto=OKUB?'1':'0';
  d.innerHTML=`<style>${OKU_CSS}</style><div class="bx" role="dialog" aria-modal="true" aria-label="Telefonla barkod okut"><h2>📱 Telefonla okut<button type="button" data-a="okuKapat" aria-label="Kapat">×</button></h2>${!u?`<p>Telefonun bu bilgisayara ulaşabilmesi için MARİFA'yı masaüstü uygulamasıyla açın ya da bulut adresinizden girin.</p>`:`
    <p class="muted" style="margin-top:0">${OKUB?'Telefon zaten bağlı; okuttuklarınız artık bu ekrana gelecek.':'Telefonun kamerasıyla bu kodu okutun. Açılan sayfada barkod okuttukça ürünler bu ekrana gelir. Giriş gerekmez; bağlantı 12 saat geçerlidir.'}</p>
    <div style="display:grid;place-items:center;margin:8px 0"><div id="okuQr" style="background:#fff;padding:12px;border-radius:16px;width:264px;height:264px"></div></div>
    <p id="okuSt" style="text-align:center"></p>
    ${OKU.adresler.length>1&&isLocalHost()?`<label class="field"><span>Telefon açamazsa başka ağ adresi seçin</span><select id="okuAd">${OKU.adresler.map(a=>`<option ${a===OKU.sec?'selected':''}>${esc(a)}</option>`).join('')}</select></label>`:''}
    ${/^https:\/\/(\d+\.){3}\d+/.test(u)?'<p class="muted" style="font-size:13px">Telefonda “bağlantı gizli değil” uyarısı çıkarsa: iPhone’da “Ayrıntıları göster › Bu web sitesini ziyaret et”, Android’de “Gelişmiş › Devam et”. Telefon ve bilgisayar aynı Wi‑Fi’de olmalı.</p>':''}
    <div class="acts"><button type="button" class="btn s" data-a="okuYenile">Yeni QR</button><button type="button" class="btn s d" data-a="okuKes">Bağlantıyı kes</button></div>`}</div>`;
  d.addEventListener('click',e=>{if(e.target===d)okuKapa()});document.body.appendChild(d);
  if(u){const q=await qrCanvas(u,240),x=$('#okuQr');if(q&&x){x.innerHTML='';x.appendChild(q)}}okuDurum()};
A.okuKapat=()=>okuKapa();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#okuDlg')){e.stopPropagation();okuKapa()}},true);
A.okuYenile=async()=>{try{await okuYeni();OKUB=false;okuBtn();const h=OKUH_SEL;A.okutQr({dataset:{h}})}catch(e){toast(e.message,1)}};
A.okuKes=async()=>{if(OKU)try{await window.MARIFA_LOCAL.call('/api/okut/kapat',{id:OKU.id})}catch(e){}OKU=null;OKUB=false;okuKaydet();okuKapa();okuBtn();toast('Telefon bağlantısı kesildi')};
/* Barkod okunan her ekrana “📱 Telefonla” düğmesi */
function okuTara(){if(!OKU_ON())return;
  document.querySelectorAll('[data-a="photo"]:not([data-ok35])').forEach(b=>{b.dataset.ok35='1';if(b.closest('#view')&&route()==='satis')return;
    const box=b.closest('#shB,.card')||document,inp=[...box.querySelectorAll('input')].find(el=>OKU_ENTER.includes(el.id)||OKU_PH.test(el.placeholder||''));
    b.insertAdjacentHTML('afterend',` <button type="button" class="btn s okuB" data-a="okutQr" data-h="${esc(inp?okuSec(inp):'')}">${OKUB?'📱 Telefon bağlı ✓':'📱 Telefonla okut'}</button>`)});
  okuKutular().forEach(el=>{if(el.dataset.ok35||el.id==='sq')return;el.dataset.ok35='1';const box=el.closest('#shB,.card');if(box&&box.querySelector('.okuB'))return;
    const w=el.closest('label.field,.search,.srch')||el;w.insertAdjacentHTML('afterend',`<button type="button" class="btn s okuB" data-a="okutQr" data-h="${esc(okuSec(el))}" style="margin:6px 0">${OKUB?'📱 Telefon bağlı ✓':'📱 Telefonla okut'}</button>`)})}
let OKU_RAF=0;new MutationObserver(()=>{if(OKU_RAF)return;OKU_RAF=requestAnimationFrame(()=>{OKU_RAF=0;okuTara()})}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('change',e=>{if(e.target.id==='okuAd'&&OKU){OKU.sec=e.target.value;okuKaydet();A.okutQr()}});

/* ---- Sahip/yönetici telefonda MARİFA'yı açsın: adres + QR ---- */
A.telAc=async()=>{let r;try{r=await window.MARIFA_LOCAL.call('/api/okut/adres')}catch(e){return toast(e.message,1)}
  const xs=(r.adresler||[]).filter(a=>r.guvenli||!/^https:\/\/(\d+\.){3}\d+/.test(a)),u=!isLocalHost()?location.origin:xs[0]||'';
  okuKapa();const d=document.createElement('div');d.id='okuDlg';
  d.innerHTML=`<style>${OKU_CSS}</style><div class="bx" role="dialog" aria-modal="true"><h2>📱 MARİFA'yı telefonda aç<button type="button" data-a="okuKapat" aria-label="Kapat">×</button></h2>${u?`<p class="muted" style="margin-top:0">Telefonun kamerasıyla okutun ya da adresi telefonun tarayıcısına yazın. Aynı e-posta ve şifreyle giriş yapın.</p><div style="display:grid;place-items:center;margin:8px 0"><div id="telQr" style="background:#fff;padding:12px;border-radius:16px;width:264px;height:264px"></div></div>
    ${(isLocalHost()?xs:[u]).map(a=>`<p style="text-align:center;margin:4px 0"><b class="num" style="user-select:all;font-size:17px">${esc(a)}</b></p>`).join('')}
    ${/^https:\/\/(\d+\.){3}\d+/.test(u)?'<p class="muted" style="font-size:13px">Telefon ve bilgisayar aynı Wi‑Fi’de olmalı; mağaza dışından açılmaz. “Bağlantı gizli değil” uyarısında iPhone’da “Ayrıntıları göster › Bu web sitesini ziyaret et”, Android’de “Gelişmiş › Devam et” deyin. Açılınca Safari’de Paylaş › “Ana Ekrana Ekle” ile uygulama gibi kullanabilirsiniz.</p>':''}`:'<p>Telefon bağlantısı kapalı: MARİFA’yı masaüstü uygulamasıyla açın (telefon bağlantısını kendisi kurar).</p>'}</div>`;
  d.addEventListener('click',e=>{if(e.target===d)okuKapa()});document.body.appendChild(d);if(u){const q=await qrCanvas(u,240),x=$('#telQr');if(q&&x)x.appendChild(q)}};
const ayar35=V.ayarlar;V.ayarlar=()=>{const h=ayar35();if(!ADMIN||!window.MARIFA_LOCAL)return h;return h.replace(/(<div class="card"[^>]*>\s*<h2>)/,`<div class="card"><div class="row" style="border:0;padding:0"><div class="m"><div class="t">📱 MARİFA'yı telefonda aç</div><div class="d">Telefon tarayıcısı için adres ve QR kod</div></div><button class="btn s p" data-a="telAc">Göster</button></div></div>$1`)};
