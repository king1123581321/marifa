/* ================= Modül 38 (UX Paket 3): tasarım tokenları, tema, ortak bileşenler, geri al, iskelet, erişilebilirlik =================
   Önek: UX*. Var olan görünümler bozulmaz; yeni ve güncellenen ekranlar UX bileşenlerini kullanır. */
const UX_CSS=`
:root{--s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:24px;--s6:32px;
 --fs-xs:12px;--fs-sm:13px;--fs-md:15px;--fs-lg:17px;--fs-xl:22px;--fs-2xl:28px;
 --r-sm:8px;--r-md:12px;--r-lg:20px;--r-pill:999px;
 --sh1:0 1px 3px rgba(0,0,0,.06);--sh2:0 4px 16px rgba(0,0,0,.08);--sh3:0 16px 48px rgba(0,0,0,.18);
 --sub:light-dark(#636366,#A1A1A6); /* WCAG AA: açık zeminde 5.6:1 */
 /* WCAG AA renkleri: yazı olarak ve beyaz yazılı dolgu olarak en az 4.5:1 */
 --blue:light-dark(#0062CC,#5AA9FF);--mavi-dolgu:light-dark(#0062CC,#0A64D6);
 --green:light-dark(#1E7B34,#30D158);--yesil-dolgu:light-dark(#1E7B34,#1A7F37);
 --red:light-dark(#D70015,#FF6961);--kirmizi-dolgu:light-dark(#D70015,#C4161C);
 --orange:light-dark(#A85A00,#FF9F0A);
 --focus:0 0 0 3px color-mix(in srgb,var(--blue) 45%,transparent);
 --ok-bg:light-dark(#E8F7EC,#163220);--warn-bg:light-dark(#FFF4E0,#3A2A10);--bad-bg:light-dark(#FDECEC,#3A1616);--info-bg:light-dark(#E8F1FF,#12263F)}
:where(button,a,input,select,textarea,[tabindex]):focus-visible{outline:none;box-shadow:var(--focus)}
#view{min-width:0}#view table{max-width:100%}.uxTablo{overflow-x:auto;-webkit-overflow-scrolling:touch}
img,video,canvas,svg{max-width:100%}
html body .btn.p,html body .kpi.hero,html body .hero{background:var(--mavi-dolgu)}html body .btn.g{background:var(--yesil-dolgu)}html body #toast.err{background:var(--kirmizi-dolgu)}
html body .hero .l,html body .hero .s,html body .kpi.hero .s,html body .kpi.hero .l,html body .hero .v{color:#fff}html body .b-warn{color:light-dark(#7A4100,#FFB340)}
.uxRozet{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:var(--r-pill);font-size:var(--fs-xs);font-weight:600;background:var(--fill);color:var(--ink);white-space:nowrap}
.uxRozet.ok{background:var(--ok-bg);color:light-dark(#1B7A35,#7BE495)}.uxRozet.uyari{background:var(--warn-bg);color:light-dark(#9A5B00,#FFCC70)}.uxRozet.kotu{background:var(--bad-bg);color:light-dark(#B3261E,#FF8A80)}.uxRozet.bilgi{background:var(--info-bg);color:light-dark(#0A5BC4,#8AB8FF)}
.uxKpiler{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:var(--s3)}
.uxKpi{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);padding:var(--s4);box-shadow:var(--sh1)}.uxKpi .b{font-size:var(--fs-sm);color:var(--sub)}.uxKpi .d{font-size:var(--fs-2xl);font-weight:700;letter-spacing:-.02em;margin-top:2px;font-variant-numeric:tabular-nums}.uxKpi .a{font-size:var(--fs-sm);color:var(--sub);margin-top:2px}.uxKpi .a .up{color:var(--green)}.uxKpi .a .dn{color:var(--red)}
.uxCipler{display:flex;gap:var(--s2);overflow-x:auto;padding:2px 0}.uxCip{border:1px solid var(--line);background:var(--card);border-radius:var(--r-pill);padding:6px 12px;font-size:var(--fs-sm);cursor:pointer;white-space:nowrap;color:var(--ink)}.uxCip[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.uxSayfa{display:flex;align-items:center;justify-content:center;gap:var(--s2);margin-top:var(--s3);font-size:var(--fs-sm);color:var(--sub)}
.uxAdim{display:flex;gap:var(--s2);counter-reset:a;margin:0 0 var(--s4);padding:0;list-style:none;overflow-x:auto}.uxAdim li{flex:1;min-width:90px;font-size:var(--fs-sm);color:var(--sub);border-top:3px solid var(--line);padding-top:6px}.uxAdim li::before{counter-increment:a;content:counter(a) ". "}.uxAdim li.on{color:var(--ink);font-weight:600;border-color:var(--blue)}.uxAdim li.ok{color:var(--green);border-color:var(--green)}
.uxBos{text-align:center;padding:var(--s6) var(--s4);color:var(--sub)}.uxBos .i{font-size:40px;line-height:1;margin-bottom:var(--s2)}.uxBos .t{font-size:var(--fs-lg);font-weight:600;color:var(--ink)}.uxBos .m{max-width:420px;margin:6px auto var(--s4)}
.uxIsk{border-radius:var(--r-md);background:linear-gradient(90deg,var(--fill) 25%,color-mix(in srgb,var(--fill) 50%,var(--card)) 37%,var(--fill) 63%);background-size:400% 100%;animation:uxIsk 1.3s ease infinite}@keyframes uxIsk{0%{background-position:100% 50%}100%{background-position:0 50%}}
#uxGeri{position:fixed;left:50%;bottom:28px;z-index:61;transform:translate(-50%,20px);opacity:0;pointer-events:none;display:flex;align-items:center;gap:var(--s3);background:light-dark(rgba(29,29,31,.94),rgba(242,242,247,.96));color:light-dark(#fff,#1D1D1F);padding:10px 10px 10px 16px;border-radius:14px;font-size:var(--fs-md);box-shadow:var(--sh3);transition:opacity .2s,transform .2s;max-width:calc(100% - 32px)}
#uxGeri.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}#uxGeri button{border:0;border-radius:10px;padding:8px 12px;font-weight:700;background:light-dark(rgba(255,255,255,.16),rgba(0,0,0,.08));color:inherit;cursor:pointer}
@media(max-width:820px){#uxGeri{bottom:96px}}
.uxTema{display:inline-flex;background:var(--fill);border-radius:var(--r-md);padding:3px}.uxTema button{border:0;background:none;border-radius:9px;padding:7px 12px;font:inherit;font-size:var(--fs-sm);cursor:pointer;color:var(--ink)}.uxTema button[aria-pressed=true]{background:var(--card);box-shadow:var(--sh1);font-weight:600}
p.empty::before{content:"";display:block;width:40px;height:40px;margin:0 auto 8px;border-radius:50%;background:var(--fill)}`;
(()=>{const s=document.createElement('style');s.id='uxCss';s.textContent=UX_CSS;document.head.appendChild(s)})();

/* ---- Tema: Açık / Koyu / Sistem (cihaz başına, localStorage) ---- */
const UX_TEMA_K='marifa.tema';
function uxTema(){try{return localStorage.getItem(UX_TEMA_K)||'sistem'}catch(e){return 'sistem'}}
function uxTemaUygula(t){const r=document.documentElement;if(t==='acik')r.dataset.theme='light';else if(t==='koyu')r.dataset.theme='dark';else delete r.dataset.theme;
  const koyu=t==='koyu'||(t==='sistem'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);let m=document.querySelector('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m)}m.content=koyu?'#000000':'#F5F5F7'}
uxTemaUygula(uxTema());try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(uxTema()==='sistem')uxTemaUygula('sistem')})}catch(e){}
A.uxTema=b=>{try{localStorage.setItem(UX_TEMA_K,b.dataset.v)}catch(e){}uxTemaUygula(b.dataset.v);document.querySelectorAll('[data-a=uxTema]').forEach(x=>x.setAttribute('aria-pressed',x===b))};
const uxTemaSecici=()=>{const t=uxTema();return `<div class="uxTema" role="group" aria-label="Görünüm">${[['acik','☀︎ Açık'],['koyu','☾ Koyu'],['sistem','Sistem']].map(([v,l])=>`<button type="button" data-a="uxTema" data-v="${v}" aria-pressed="${t===v}">${l}</button>`).join('')}</div>`};

/* ---- Ortak bileşenler ---- */
const UX={
  rozet:(t,tur)=>`<span class="uxRozet ${tur||''}">${esc(t)}</span>`,
  kpi:(b,d,a,yon)=>`<div class="uxKpi"><div class="b">${esc(b)}</div><div class="d">${esc(d)}</div>${a?`<div class="a">${yon?`<span class="${yon>0?'up':'dn'}">${yon>0?'▲':'▼'}</span> `:''}${esc(a)}</div>`:''}</div>`,
  kpiler:xs=>`<div class="uxKpiler">${xs.join('')}</div>`,
  cipler:(ad,ogeler,sec)=>`<div class="uxCipler" role="group">${ogeler.map(([v,l])=>`<button type="button" class="uxCip" data-a="uxCip" data-k="${esc(ad)}" data-v="${esc(v)}" aria-pressed="${String(sec)===String(v)}">${esc(l)}</button>`).join('')}</div>`,
  adimlar:(xs,aktif)=>`<ol class="uxAdim" aria-label="Adımlar">${xs.map((x,i)=>`<li class="${i<aktif?'ok':i===aktif?'on':''}" ${i===aktif?'aria-current="step"':''}>${esc(x)}</li>`).join('')}</ol>`,
  bos:o=>`<div class="uxBos" role="status"><div class="i" aria-hidden="true">${o.ikon||'○'}</div><div class="t">${esc(o.baslik||'Kayıt yok')}</div>${o.metin?`<p class="m">${esc(o.metin)}</p>`:''}${o.eylem?`<button type="button" class="btn p" data-a="${esc(o.eylem.a)}" ${o.eylem.data||''}>${esc(o.eylem.l)}</button>`:''}</div>`,
  iskelet:(n=3,h=56)=>Array.from({length:n},()=>`<div class="uxIsk" style="height:${h}px;margin-bottom:10px" aria-hidden="true"></div>`).join(''),
  /** Sayfalama: liste dilimi + gezinme. anahtar UI.uxS[anahtar] sayfa numarasını tutar */
  sayfala:(anahtar,xs,boy=50)=>{UI.uxS=UI.uxS||{};const n=Math.max(1,Math.ceil(xs.length/boy)),s=Math.min(UI.uxS[anahtar]||0,n-1);UI.uxS[anahtar]=s;
    return {dilim:xs.slice(s*boy,(s+1)*boy),nav:n>1?`<nav class="uxSayfa" aria-label="Sayfalar"><button type="button" class="btn s" data-a="uxSayfa" data-k="${esc(anahtar)}" data-v="${s-1}" ${s?'':'disabled'} aria-label="Önceki sayfa">‹</button><span>${s+1} / ${n} · ${xs.length} kayıt</span><button type="button" class="btn s" data-a="uxSayfa" data-k="${esc(anahtar)}" data-v="${s+1}" ${s<n-1?'':'disabled'} aria-label="Sonraki sayfa">›</button></nav>`:''}}
};
A.uxSayfa=b=>{UI.uxS=UI.uxS||{};UI.uxS[b.dataset.k]=Math.max(0,+b.dataset.v||0);schedule();window.scrollTo({top:0,behavior:'smooth'})};
A.uxCip=b=>{UI.uxC=UI.uxC||{};UI.uxC[b.dataset.k]=b.dataset.v;schedule()};
/** Gecikmeli (debounce) çağrı: aramalar her tuşta yeniden çizim yapmasın */
function uxGecikme(f,ms=180){let t=0;return (...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}}

/* ---- Geri alınabilir bildirim ---- */
let UXG=null,UXGT=0;
function uxGeriAl(metin,fn,sure=6000){let e=$('#uxGeri');if(!e){e=document.createElement('div');e.id='uxGeri';e.setAttribute('role','status');e.setAttribute('aria-live','polite');document.body.appendChild(e)}
  UXG=fn;e.innerHTML=`<span>${esc(metin)}</span><button type="button" data-a="uxGeriYap">Geri al</button>`;e.className='on';$('#toast')?.classList.remove('on');clearTimeout(UXGT);UXGT=setTimeout(()=>{e.className='';UXG=null},sure)}
A.uxGeriYap=async()=>{const f=UXG;UXG=null;$('#uxGeri').className='';if(f){try{await f();toast('Geri alındı')}catch(e){toast('Geri alınamadı: '+(e.message||''),1)}}};
// Silmeler geri alınabilir (kullanıcının kendi oluşturabileceği kayıtlar)
const UX_GERI_C=['products','customers','quotes','preorders','coupons','expenses','presets','ltpl','printers','camps','recipes','payables','supplies','spares','rolls','parca','curtain','dowry','labelq','media'];
const del38=del;del=async function(c,id){const eski=S[c]&&S[c][id]?clone(S[c][id]):null;const r=await del38(c,id);
  if(eski&&UX_GERI_C.includes(c)){delete eski.id;const ad=eski.name||eski.no||eski.title||'';uxGeriAl((ad?'“'+String(ad).slice(0,40)+'” ':'Kayıt ')+'silindi',async()=>{if(!(await put(c,id,eski)))throw new Error('yetki ya da bağlantı')})}
  return r};

/* ---- İskelet: veri yüklenirken ---- */
new MutationObserver(()=>{const v=$('#view');if(!v)return;const p=v.querySelector('.card > p.empty');if(p&&v.children.length===1&&/Veriler yükleniyor/.test(p.textContent)){v.innerHTML=`<div aria-busy="true" aria-label="Veriler yükleniyor">${UX.iskelet(1,88)}<div class="uxKpiler" style="margin-bottom:12px">${UX.iskelet(1,96).repeat(3)}</div>${UX.iskelet(5,56)}</div>`}}).observe($('#view'),{childList:true});

/* ---- Alt pencere (sheet) erişilebilirliği: odak tuzağı, Esc, odağı geri verme ---- */
let UX_ODAK=null;
const sheet38=sheet;sheet=function(...a){if(!$('#sheet').classList.contains('on'))UX_ODAK=document.activeElement;const r=sheet38.apply(this,a);const s=$('#sheet');s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-labelledby','shT');return r};
const close38=closeSheet;closeSheet=function(){const r=close38();const o=UX_ODAK;UX_ODAK=null;if(o&&o.isConnected&&typeof o.focus==='function')setTimeout(()=>{try{o.focus({preventScroll:true})}catch(e){}},0);return r};
document.addEventListener('keydown',e=>{const s=$('#sheet');if(!s||!s.classList.contains('on')||$('#dlg')?.classList.contains('on')||$('#okuDlg')||$('#fatDlg'))return;
  if(e.key==='Escape'){e.preventDefault();closeSheet();return}
  if(e.key==='Tab'){const f=[...s.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent||x.getClientRects().length);if(!f.length)return;
    const i=f.indexOf(document.activeElement);if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===f.length-1||i<0)){e.preventDefault();f[0].focus()}}});

/* ---- Türkçe ve çözüm odaklı form doğrulama mesajları ---- */
document.addEventListener('invalid',e=>{const t=e.target,v=t.validity,ad=(t.closest('label')?.querySelector('span')?.textContent||t.getAttribute('aria-label')||'Bu alan').trim();
  t.setCustomValidity(v.valueMissing?ad+' boş bırakılamaz.':v.typeMismatch&&t.type==='email'?'E-posta adresi ad@ornek.com biçiminde olmalı.':v.typeMismatch&&t.type==='url'?'Adres https:// ile başlamalı.':v.patternMismatch?ad+' biçimi hatalı'+(t.title?': '+t.title:'.'):v.rangeUnderflow?ad+' en az '+t.min+' olmalı.':v.rangeOverflow?ad+' en fazla '+t.max+' olabilir.':v.tooShort?ad+' en az '+t.minLength+' karakter olmalı.':v.stepMismatch?ad+' için geçerli bir değer girin.':'')},true);
document.addEventListener('input',e=>{const t=e.target;if(t&&t.setCustomValidity&&t.validationMessage)t.setCustomValidity('')},true);

/* ---- Ayarlar: görünüm (her cihazda ayrı) ---- */
const ayar38=V.ayarlar;V.ayarlar=()=>ayar38().replace(/(<div class="card"[^>]*>)/,`<div class="card"><div class="row" style="border:0;padding:0;flex-wrap:wrap;gap:12px"><div class="m"><div class="t">Görünüm</div><div class="d">Bu cihazda açık, koyu ya da sistem temasını kullan</div></div>${uxTemaSecici()}</div></div>$1`);

/* ---- Erişilebilir adlar: etiketsiz alanlara ve menü düğmesine ---- */
function uxAdlar(kok){(kok||document).querySelectorAll('input:not([type=hidden]):not([aria-label]):not([aria-labelledby]),select:not([aria-label]):not([aria-labelledby]),textarea:not([aria-label]):not([aria-labelledby])').forEach(el=>{
  if(el.closest('label')||(el.id&&document.querySelector('label[for="'+CSS.escape(el.id)+'"]')))return;
  const ad=el.placeholder||el.title||(el.previousElementSibling&&el.previousElementSibling.textContent||'').trim()||(el.tagName==='SELECT'?'Seçim':'Giriş alanı');el.setAttribute('aria-label',ad.slice(0,80))});
  document.querySelectorAll('.more[aria-label="Diğer bölümler"]').forEach(b=>b.setAttribute('aria-label',(b.textContent.trim()||'Daha')+': diğer bölümler'))}
let UXA=0;new MutationObserver(()=>{if(UXA)return;UXA=requestAnimationFrame(()=>{UXA=0;uxAdlar()})}).observe(document.body,{childList:true,subtree:true});uxAdlar();
