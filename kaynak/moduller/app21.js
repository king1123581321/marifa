/* ================= Modül 35: Kasa hızlı bağlantı – telefonla barkod okutma =================
   Satış ekranındaki QR'ı telefon kamerasıyla okutunca telefon, giriş yapmadan bu kasanın barkod okuyucusu olur.
   Telefonda okunan her barkod kasadaki sepete eklenir (sayım/mal kabul penceresi açıksa oraya). Yalnızca MARİFA sunucusuyla çalışır. */
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Satış/.test(n));if(g)g[1].push(['s_telokut','Telefonla barkod okutma','a:okutQr'])}
const OKU_ON=()=>!!window.MARIFA_LOCAL&&(typeof ffOn!=='function'||ffOn('s_telokut'));
let OKU=null,OKUS=0,OKUT=null,OKUB=false,OKUC='',OKUH=0;
try{OKU=JSON.parse(localStorage.getItem('marifa.okut')||'null')}catch(e){OKU=null}
const okuKaydet=()=>{try{OKU?localStorage.setItem('marifa.okut',JSON.stringify(OKU)):localStorage.removeItem('marifa.okut')}catch(e){}};
async function okuYeni(){const r=await window.MARIFA_LOCAL.call('/api/okut/yeni',{eski:OKU&&OKU.id||''});OKU={id:r.id,t:r.t,adresler:r.adresler||[],guvenli:!!r.guvenli,at:Date.now()};OKUS=0;okuKaydet();return OKU}
function okuUrl(){if(!OKU)return '';const b=window.MARIFA_API_BASE||(!isLocalHost()?location.origin:(OKU.guvenli&&(OKU.adresler.find(a=>a===OKU.sec)||OKU.adresler[0]))||'');return b?b.replace(/\/+$/,'')+'/okut.html#t='+OKU.t:''}
function okuSepet(){const c=UI.cart||[];return {adet:c.reduce((a,l)=>a+(l.u==='a'?l.qty:1),0),tutarK:c.reduce((a,l)=>a+lineAmt(l),0),son:c.length?c[c.length-1].name:''}}
async function okuYokla(){if(!OKU||!OKU_ON()||!STARTED)return;
  try{const r=await window.MARIFA_LOCAL.call('/api/okut/al',{id:OKU.id,son:OKUS,sepet:okuSepet()});
    const once=OKUB;OKUB=!!r.bagli;OKUC=r.cihaz||'';if(once!==OKUB){okuBtn();okuDurum();if(OKUB)toast('📱 '+(OKUC||'Telefon')+' kasaya bağlandı');}
    for(const k of r.kodlar||[]){OKUS=Math.max(OKUS,k.n);okuIsle(k.kod)}}
  catch(e){if(/bitti|Bağlantı bitti/i.test(e.message)){OKU=null;OKUB=false;okuKaydet();okuBtn()}}}
function okuIsle(kod){OKUH=Date.now();if(sheetKind==='scan'||route()==='satis'){scanCode(kod);okuBtn();return}location.hash='#satis';setTimeout(()=>scanCode(kod),350)}
setInterval(okuYokla,700);
function okuBtn(){const b=$('[data-a=okutQr]');if(b){b.innerHTML=OKUB?'📱 Telefon bağlı ✓':'📱 Telefonla okut';b.classList.toggle('p',OKUB)}}
const satis35=V.satis;V.satis=()=>{const h=satis35();if(!OKU_ON())return h;return h.replace('<div class="bar">',`<div class="bar"><button class="btn${OKUB?' p':''}" data-a="okutQr" title="Kasa hızlı bağlantı: telefonu barkod okuyucu yap">${OKUB?'📱 Telefon bağlı ✓':'📱 Telefonla okut'}</button>`)};
function okuDurum(){const e=$('#okuSt');if(!e)return;e.innerHTML=OKUB?`<b style="color:var(--green,#2e7d32)">✓ ${esc(OKUC||'Telefon')} bağlı.</b> Telefonda okuttuğunuz barkodlar sepete eklenir.`:'Telefon bekleniyor… Telefonun kamerasını QR koda tutun.'}
A.okutQr=async()=>{if(!OKU_ON())return toast('Telefonla okutma yalnızca MARİFA sunucusuyla (masaüstü uygulaması ya da bulut) çalışır.',1);
  try{if(!OKU)await okuYeni()}catch(e){return toast(e.message,1)}
  const u=okuUrl();
  if(!u)return sheet('Telefon bağlanamıyor',`<p>Telefonun bu bilgisayara ulaşabilmesi için MARİFA'yı masaüstü uygulamasıyla açın (telefon bağlantısını kendisi kurar) ya da bulut adresinizden girin.</p>`,null);
  sheet('Kasa hızlı bağlantı',`<p class="muted" style="margin-top:0">Telefonun kamerasıyla bu kodu okutun. Açılan sayfada barkodları okuttukça ürünler bu kasadaki sepete eklenir. Giriş gerekmez; bağlantı 12 saat geçerlidir.</p>
    <div style="display:grid;place-items:center;margin:8px 0"><div id="okuQr" style="background:#fff;padding:14px;border-radius:18px;width:288px;height:288px"></div></div>
    <p id="okuSt" style="text-align:center"></p>
    ${OKU.adresler.length>1&&isLocalHost()?`<label class="field"><span>Telefon açamazsa başka ağ adresi seçin</span><select id="okuAd">${OKU.adresler.map(a=>`<option ${a===OKU.sec?'selected':''}>${esc(a)}</option>`).join('')}</select></label>`:''}
    ${/^https:\/\/(\d+\.){3}\d+/.test(u)?'<p class="muted" style="font-size:13px">Telefonda “bağlantı gizli değil / güvenli değil” uyarısı çıkarsa bu mağazanın kendi sertifikasıdır: iPhone’da “Ayrıntıları göster › Bu web sitesini ziyaret et”, Android’de “Gelişmiş › Devam et” deyin. Telefon ve bilgisayar aynı Wi‑Fi’de olmalı.</p>':''}
    <div class="acts"><button type="button" class="btn s" data-a="okuYenile">Yeni QR (eski telefonu çıkar)</button>${OKU?'<button type="button" class="btn s d" data-a="okuKes">Bağlantıyı kes</button>':''}</div>`,null);
  const q=await qrCanvas(u,260),b=$('#okuQr');if(q&&b){b.innerHTML='';b.appendChild(q)}okuDurum()};
A.okuYenile=async()=>{try{await okuYeni();OKUB=false;okuBtn();A.okutQr()}catch(e){toast(e.message,1)}};
A.okuKes=async()=>{if(OKU)try{await window.MARIFA_LOCAL.call('/api/okut/kapat',{id:OKU.id})}catch(e){}OKU=null;OKUB=false;okuKaydet();closeSheet();okuBtn();toast('Telefon bağlantısı kesildi')};
document.addEventListener('change',e=>{if(e.target.id==='okuAd'&&OKU){OKU.sec=e.target.value;okuKaydet();A.okutQr()}});
