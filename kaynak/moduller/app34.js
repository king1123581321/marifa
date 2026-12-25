/* ================= Modül 48 — Yapay zekâ satış deneyimi · Paket 2: Sesli komut ve not =================
   Kayıt: MediaRecorder (en fazla 30 sn) → sunucuda whisper.cpp (/api/ses/yaziya-cevir; ses diske kalıcı yazılmaz).
   Sunucuda kurulu değilse tarayıcının konuşma tanıması (tr-TR) önerilir — bu yol sesi tarayıcı sağlayıcısına (Google) gönderir, kullanıcıya söylenir;
   masaüstü uygulamasında (Electron) çalışmaz. Çevrilen metin HİÇBİR ZAMAN doğrudan kaydedilmez ya da sepete eklenmez: önce onay çubuğu.
   Önek: SES*. Terzi yalnızca iş emrine kendi notunu dikte eder (wjobs.tnot; sunucu kuralı yalnızca bu alanlara izin verir). */
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Yapay/.test(n)),it=['ai_ses','Sesli komut ve not','c:.sesBtn'];if(g){g[1].push(it);FEATS.push({k:it[0],n:it[1],g:g[0],...featSpec(it[2])})}}
const SES_ACIK=()=>(typeof ffOn!=='function'||ffOn('ai_ses'))&&!!(navigator.mediaDevices&&window.MediaRecorder||SES_TARAYICI())&&!(typeof ROLE!=='undefined'&&ROLE==='ekran');
const SES_ELECTRON=/Electron/i.test(navigator.userAgent);
const SES_TARAYICI=()=>!SES_ELECTRON&&(window.SpeechRecognition||window.webkitSpeechRecognition)||null;
const SES_CSS=`.sesBtn{min-width:44px;min-height:44px;border:0;border-radius:12px;background:var(--fill);color:var(--ink);font-size:18px;cursor:pointer;flex:none}.sesBtn:hover{background:color-mix(in srgb,var(--blue) 14%,var(--fill))}
#sesBar{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(640px,calc(100% - 24px));z-index:130;background:var(--card);border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.28);padding:14px}
#sesBar .ust{display:flex;align-items:center;gap:10px}#sesBar .nab{width:14px;height:14px;border-radius:50%;background:var(--red);animation:sesN 1s ease-in-out infinite}@keyframes sesN{50%{transform:scale(1.5);opacity:.5}}
@media(prefers-reduced-motion:reduce){#sesBar .nab{animation:none}}#sesBar .sure{font-variant-numeric:tabular-nums;font-weight:600}#sesBar textarea{width:100%;margin-top:10px;min-height:64px}#sesBar .acts{margin-top:10px}#sesBar .list{max-height:34vh;overflow:auto}`;
(()=>{const s=document.createElement('style');s.textContent=SES_CSS;document.head.appendChild(s)})();

let SES={hedef:null,rec:null,parca:[],t0:0,zam:0,akis:null,durum:'',tr:null};
let SES_D=null;async function sesDurum(){if(!window.MARIFA_LOCAL)return {sunucu:false};if(SES_D)return SES_D;try{SES_D=await window.MARIFA_LOCAL.call('/api/ses/durum')}catch(e){SES_D={sunucu:false}}setTimeout(()=>SES_D=null,60e3);return SES_D}
function sesBar(html){let b=$('#sesBar');if(!b){b=document.createElement('div');b.id='sesBar';b.setAttribute('role','dialog');b.setAttribute('aria-label','Sesli komut');document.body.appendChild(b)}b.innerHTML=html;return b}
function sesKapat(){try{SES.rec&&SES.rec.state!=='inactive'&&SES.rec.stop()}catch(e){}try{SES.akis&&SES.akis.getTracks().forEach(t=>t.stop())}catch(e){}try{SES.tr&&SES.tr.abort()}catch(e){}clearInterval(SES.zam);SES={hedef:null,rec:null,parca:[],t0:0,zam:0,akis:null,durum:'',tr:null};$('#sesBar')?.remove()}
const sesSure=()=>{const s=Math.floor((Date.now()-SES.t0)/1000);return '0:'+String(s).padStart(2,'0')};
/** hedef: {tur:'ara'} | {tur:'not', el:HTMLElement} | {tur:'terzi', wid} */
async function sesBasla(hedef){if(SES.durum)return;SES.hedef=hedef;const d=await sesDurum();
  if(d&&d.sunucu&&navigator.mediaDevices&&window.MediaRecorder)return sesKaydet();
  const TR=SES_TARAYICI();
  if(TR){if(!localStorage.getItem('marifa.sesIzin')){if(!(await ask('Sunucuda ses tanıma kurulu değil. Tarayıcının konuşma tanıması kullanılsın mı? (Ses, tarayıcının sağlayıcısına — çoğunlukla Google — gönderilir; MARİFA kaydetmez.)','Kullan')))return;try{localStorage.setItem('marifa.sesIzin','1')}catch(e){}}return sesTarayici(TR)}
  toast(SES_ELECTRON?'Ses tanıma için mağaza sunucusuna whisper.cpp kurulmalı (Ayarlar › Yapay zekâ › Sesli komut).':'Bu tarayıcıda ses tanıma yok; sunucuya whisper.cpp kurulabilir.',1)}
async function sesKaydet(){try{SES.akis=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,echoCancellation:true}})}catch(e){return toast('Mikrofon izni verilmedi.',1)}
  const tip=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  SES.rec=new MediaRecorder(SES.akis,tip?{mimeType:tip,audioBitsPerSecond:32000}:{});SES.parca=[];SES.rec.ondataavailable=e=>{if(e.data&&e.data.size)SES.parca.push(e.data)};SES.rec.onstop=sesGonder;
  SES.rec.start(500);SES.t0=Date.now();SES.durum='kayit';
  sesBar(`<div class="ust"><span class="nab" aria-hidden="true"></span><b>Dinliyorum…</b><span class="sure" aria-live="off">0:00</span><span class="sp" style="flex:1"></span><button type="button" class="btn s" data-a="sesIptal">İptal</button><button type="button" class="btn s p" data-a="sesBitir">Bitti</button></div><p class="muted" style="margin:8px 0 0;font-size:13px">${SES.hedef.tur==='ara'?'Örn. “beyaz pike” ya da “2 adet bambu havlu ekle”':'Notunuzu söyleyin; onaylamadan kaydedilmez.'} · en fazla 30 sn</p>`);
  SES.zam=setInterval(()=>{const e=$('#sesBar .sure');if(e)e.textContent=sesSure();if(Date.now()-SES.t0>=30000)A.sesBitir()},250)}
async function sesGonder(){if(!SES.rec)return;clearInterval(SES.zam);try{SES.akis&&SES.akis.getTracks().forEach(t=>t.stop())}catch(e){}if(SES.durum==='iptal')return;
  const bl=new Blob(SES.parca,{type:SES.rec.mimeType||'audio/webm'});SES.parca=[];if(bl.size<800){sesKapat();return toast('Ses alınamadı, tekrar deneyin.',1)}
  sesBar('<div class="ust"><b>Yazıya çevriliyor…</b></div><div class="uxIsk" style="height:12px;margin-top:10px" aria-hidden="true"></div>');SES.durum='cevir';
  try{const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=no;r.readAsDataURL(bl)});
    const r=await window.MARIFA_LOCAL.call('/api/ses/yaziya-cevir',{ses:b64,mime:bl.type,sure:Date.now()-SES.t0});sesOnay(r.metin||'')}
  catch(e){sesBar(`<div class="ust"><b>Çevrilemedi</b></div><p class="muted">${esc(e.message||'Hata')}</p><div class="acts"><button type="button" class="btn s" data-a="sesIptal">Kapat</button></div>`)}}
function sesTarayici(TR){const r=new TR();r.lang='tr-TR';r.interimResults=true;r.maxAlternatives=1;r.continuous=false;SES.tr=r;SES.t0=Date.now();SES.durum='kayit';let son='';
  sesBar(`<div class="ust"><span class="nab" aria-hidden="true"></span><b>Dinliyorum…</b><span class="sure">0:00</span><span class="sp" style="flex:1"></span><button type="button" class="btn s" data-a="sesIptal">İptal</button><button type="button" class="btn s p" data-a="sesBitir">Bitti</button></div><p class="muted" id="sesAra" style="margin:8px 0 0" aria-live="polite"></p>`);
  SES.zam=setInterval(()=>{const e=$('#sesBar .sure');if(e)e.textContent=sesSure();if(Date.now()-SES.t0>=30000)r.stop()},250);
  r.onresult=e=>{son=[...e.results].map(x=>x[0].transcript).join(' ');const p=$('#sesAra');if(p)p.textContent=son};r.onerror=e=>{clearInterval(SES.zam);sesBar(`<p>${esc(e.error==='not-allowed'?'Mikrofon izni verilmedi.':'Ses tanınamadı ('+e.error+').')}</p><div class="acts"><button type="button" class="btn s" data-a="sesIptal">Kapat</button></div>`)};
  r.onend=()=>{clearInterval(SES.zam);if(SES.durum==='iptal')return;if(son.trim())sesOnay(son.trim());else if($('#sesBar .nab'))sesBar('<p>Bir şey duyulmadı.</p><div class="acts"><button type="button" class="btn s" data-a="sesIptal">Kapat</button></div>')};try{r.start()}catch(e){toast('Ses tanıma başlatılamadı.',1);sesKapat()}}
A.sesIptal=()=>{SES.durum='iptal';sesKapat()};
A.sesBitir=()=>{if(SES.rec&&SES.rec.state==='recording'){SES.durum='bitti';SES.rec.stop()}else if(SES.tr)SES.tr.stop()};

/* ---------- Niyet çözümleme: sepet komutu / arama / not ---------- */
const SES_SAYI={bir:1,iki:2,'üç':3,uc:3,'dört':4,dort:4,'beş':5,bes:5,'altı':6,alti:6,yedi:7,sekiz:8,dokuz:9,on:10,'yarım':0.5,yarim:0.5,'on iki':12};
function sesNiyet(t){const m=String(t).trim().replace(/[.!?]+$/,'').match(/^(\d+(?:[.,]\d+)?|bir|iki|üç|uc|dört|dort|beş|bes|altı|alti|yedi|sekiz|dokuz|on|yarım|yarim)\s*(adet|tane|metre|m|paket|koli)?\s+(.+?)\s+(ekle|koy|ver|sepete ekle)$/i);
  if(!m)return {tur:'ara',q:t.trim()};const n=/\d/.test(m[1])?parseFloat(m[1].replace(',','.')):SES_SAYI[m[1].toLocaleLowerCase('tr')]||1;return {tur:'sepet',n,metre:/^m(etre)?$/i.test(m[2]||''),q:m[3].trim()}}
function sesOnay(metin){SES.durum='onay';clearInterval(SES.zam);const h=SES.hedef||{tur:'ara'};
  const govde=h.tur==='ara'?sesAraHTML(metin):`<div class="acts"><button type="button" class="btn p" data-a="sesNotEkle">${h.tur==='terzi'?'Nota yaz':'Nota ekle'}</button><button type="button" class="btn s" data-a="sesYeniden">🎤 Yeniden</button><button type="button" class="btn s" data-a="sesIptal">Vazgeç</button></div>`;
  sesBar(`<div class="ust"><b>Doğru anlaşıldı mı?</b><span class="sp" style="flex:1"></span><button type="button" class="btn s" data-a="sesIptal" aria-label="Kapat">✕</button></div><label class="field" style="margin:0"><span class="muted">Düzeltebilirsiniz</span><textarea id="sesMetin" rows="2">${esc(metin)}</textarea></label><div id="sesGovde">${govde}</div>`);
  setTimeout(()=>$('#sesMetin')?.focus(),30)}
function sesAraHTML(metin){const n=sesNiyet(metin);if(n.tur!=='sepet')return `<div class="acts"><button type="button" class="btn p" data-a="sesAra">🔎 Ara</button><button type="button" class="btn s" data-a="sesYeniden">🎤 Yeniden</button></div>`;
  const r=(typeof araYap==='function'?araYap(n.q,['urun'],5):{sonuc:[]}),ps=r.sonuc.map(s=>S.products[s.veri&&s.veri.pid]).filter(Boolean);
  return `<p class="muted" style="margin:8px 0 4px">Sepet komutu: <b>${esc(String(n.n).replace('.',','))} ${n.metre?'metre':'adet'}</b> · “${esc(n.q)}”. Doğru ürünü seçin:</p><div class="list">${ps.map(p=>{const u=U(p),m=u==='m';return `<button type="button" class="row" data-a="sesSepet" data-id="${esc(p.id)}" data-n="${esc(String(n.n))}" data-mt="${n.metre||m?1:0}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))} · ${TL(p.priceK)}${m?'/m':''}</div></div><span class="btn s p">Sepete ekle</span></button>`}).join('')||'<p class="empty">Eşleşen ürün yok.</p>'}</div><div class="acts"><button type="button" class="btn s" data-a="sesAra">Yalnızca ara</button><button type="button" class="btn s" data-a="sesYeniden">🎤 Yeniden</button></div>`}
document.addEventListener('input',e=>{if(e.target.id==='sesMetin'&&SES.hedef&&SES.hedef.tur==='ara'){const g=$('#sesGovde');if(g)g.innerHTML=sesAraHTML(e.target.value)}});
A.sesAra=()=>{const t=($('#sesMetin')?.value||'').trim();sesKapat();if(!t)return;const q=sesNiyet(t).q||t;if(route()!=='satis')location.hash='satis';UI.sq=q;setTimeout(()=>{const i=$('#sq');if(i)i.value=q;schedule()},50)};
A.sesSepet=b=>{const p=S.products[b.dataset.id];if(!p)return;const u=U(p),n=+b.dataset.n||1;
  if(u==='m'){const stp=SET().step||5,cm=Math.max(stp,Math.round(n*100/stp)*stp);UI.cart.push({pid:p.id,name:p.name,var:pvar(p),priceK:p.priceK,qty:cm,u:'m',roll:''});toast(fq(cm,'m')+' '+p.name+' sepete eklendi')}
  else{const q=Math.max(1,Math.round(n)),ex=UI.cart.find(x=>x.pid===p.id&&x.u!=='m');if(ex)ex.qty+=q;else UI.cart.push({pid:p.id,name:p.name,var:pvar(p),priceK:p.priceK,qty:q,u:'a'});toast(q+' × '+p.name+' sepete eklendi')}
  sesKapat();if(route()!=='satis')location.hash='satis';else schedule()};
A.sesNotEkle=async()=>{const t=($('#sesMetin')?.value||'').trim(),h=SES.hedef;sesKapat();if(!t||!h)return;
  if(h.tur==='not'&&h.el&&h.el.isConnected){h.el.value=(h.el.value?h.el.value.replace(/\s+$/,'')+' ':'')+t;h.el.dispatchEvent(new Event('input',{bubbles:true}));h.el.focus();toast('Not alana eklendi · kaydetmeyi unutmayın');return}
  if(h.tur==='terzi')return sesTerziKaydet(h.wid,t)};
A.sesYeniden=()=>{const h=SES.hedef;sesKapat();setTimeout(()=>sesBasla(h),50)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sesBar')){e.stopPropagation();A.sesIptal()}},true);

/* ---------- Mikrofon düğmeleri ---------- */
const sesDug=(a,ek,ad)=>`<button type="button" class="sesBtn" data-a="${a}" ${ek||''} aria-label="${esc(ad||'Sesle söyle')}" title="${esc(ad||'Sesle söyle')}">🎤</button>`;
// Kasa: arama kutusunun yanında
const satisSES=V.satis;V.satis=()=>{const h=satisSES();if(!SES_ACIK())return h;return h.replace(/(<input[^>]*id="sq"[^>]*>\s*<\/label>)/,`<div style="display:flex;gap:8px;align-items:center">$1${sesDug('sesKasa','','Sesle ara ya da sepete ekle')}</div>`)};
A.sesKasa=()=>sesBasla({tur:'ara'});
// Not alanları (perde işi notu, atölye notu, sipariş notu vb.): pencere içindeki uygun alanların yanına
const SES_ALAN=['note','wnote','not','n','aciklama','c'];
new MutationObserver(()=>{if(!SES_ACIK())return;const b=$('#shB');if(!b)return;b.querySelectorAll('textarea[name],input[name]:not([type=hidden]):not([type=date]):not([type=number]):not([inputmode=decimal]):not([inputmode=numeric])').forEach(el=>{
  if(!SES_ALAN.includes(el.name)||el.dataset.ses||el.closest('#sesBar'))return;const t=$('#shT')?.textContent||'';if(el.name==='n'&&!/not|ölçü|perde/i.test(t))return;if(el.name==='c'&&!/not|yorum/i.test(t))return;
  el.dataset.ses='1';el.insertAdjacentHTML('afterend',sesDug('sesNot','data-n="'+esc(el.name)+'"','Notu sesle yaz'));el.nextElementSibling.style.marginTop='6px'})}).observe($('#shB'),{childList:true,subtree:true});
A.sesNot=b=>{const el=b.previousElementSibling;if(el)sesBasla({tur:'not',el})};
// Terzi ekranı: her iş kartında "Not" (yalnızca not alanları; sunucu kuralı denetler)
new MutationObserver(()=>{if(typeof ROLE==='undefined'||ROLE!=='tailor'||route()!=='atolye')return;document.querySelectorAll('#view [data-a=tStage],#view [data-w]').forEach(x=>{const card=x.closest('.card');const id=x.dataset.id||x.dataset.w;if(!card||!id||card.querySelector('[data-a=sesTerziAc]'))return;
  const w=S.wjobs[id];card.insertAdjacentHTML('beforeend',`<div style="padding:0 18px 16px">${w&&w.tnot?`<p class="muted" style="margin:0 0 8px">📝 ${esc(w.tnot)}</p>`:''}<button type="button" class="btn s" data-a="sesTerziAc" data-id="${esc(id)}">📝 Not${SES_ACIK()?' · 🎤':''}</button></div>`)})}).observe($('#view'),{childList:true});
A.sesTerziAc=b=>{const w=S.wjobs[b.dataset.id];if(!w)return;sheet('İş notu · '+(w.no||''),`<label class="field"><span>Not (mağaza görür)</span><textarea name="tnot" rows="4" maxlength="1000">${esc(w.tnot||'')}</textarea></label>`,'Kaydet',async f=>{await sesTerziKaydet(w.id,f.tnot,true);return true})};
async function sesTerziKaydet(wid,metin,yerine){const w=S.wjobs[wid];if(!w)return;const x=clone(w);delete x.id;const t=yerine?String(metin||''):((w.tnot?w.tnot.replace(/\s+$/,'')+' ':'')+metin);
  x.tnot=t.slice(0,1000);x.tnotAt=nowISO();x.tnotBy=(window.ME&&ME.uid)||'';if(await put('wjobs',wid,x))toast('Not kaydedildi')}
// Terzinin not penceresindeki alan (tnot) da mikrofon alır; onaylanan metin alana eklenir, Kaydet ile iş emrine yazılır
SES_ALAN.push('tnot');
// Yönetici atölye ekranında terzi notları
const atolyeSES=V.atolye;V.atolye=()=>{const h=atolyeSES();if(typeof ROLE!=='undefined'&&ROLE==='tailor')return h;const ns=vals('wjobs').filter(w=>w.tnot&&!['hazir','teslim'].includes(w.stage));if(!ns.length)return h;
  return `<div class="card" style="margin-bottom:14px"><h2>Terzi notları</h2><div class="list">${ns.map(w=>`<div class="row"><div class="m"><div class="t">${esc(w.no||w.id)}</div><div class="d">${esc(w.tnot)}</div></div><span class="muted" style="font-size:12px">${esc(String(w.tnotAt||'').slice(0,16).replace('T',' '))}</span></div>`).join('')}</div></div>`+h};

/* ---------- Ayarlar: whisper.cpp (yalnızca sahip; sunucu sürümü) ---------- */
const ayarSES=V.ayarlar;V.ayarlar=()=>{const h=ayarSES();if(!ADMIN)return h;const own=typeof ROLE!=='undefined'&&ROLE==='owner'&&window.MARIFA_LOCAL;
  return h+`<div class="card" style="margin-top:16px" id="sesKart"><h2>Sesli komut ve not</h2><p class="muted">Kasada “2 adet bambu havlu ekle” deyin ya da perde/atölye notunu söyleyin. Söylenen metin önce onaya gelir; ses kaydı saklanmaz.</p>
   <div class="row"><div class="m"><div class="t">Ses tanıma</div><div class="d">${window.MARIFA_LOCAL?(SES_D?(SES_D.sunucu?'Sunucuda whisper.cpp hazır ('+esc(SES_D.motor)+')':'Sunucuda kurulu değil · '+(SES_TARAYICI()?'tarayıcı tanıması kullanılabilir (ses tarayıcı sağlayıcısına gider)':'bu cihazda ses tanıma yok')):'Okunuyor…'):(SES_TARAYICI()?'Tarayıcı tanıması (ses tarayıcı sağlayıcısına gider)':'Bu cihazda yok')}</div></div>${own?'<button type="button" class="btn s" data-a="sesAyar">Ayarla</button>':''}</div></div>`};
setTimeout(()=>sesDurum().then(()=>{if(route()==='ayarlar')schedule()}),3000);
A.sesAyar=async()=>{let a={};try{a=await window.MARIFA_LOCAL.call('/api/ai-satis/ayar')}catch(e){}
  sheet('Ses tanıma (whisper.cpp)',`<p class="muted" style="margin-top:0">İki yoldan birini girin. <b>Sunucu</b>: whisper.cpp “server” programının adresi (ör. http://127.0.0.1:8178). <b>Program</b>: whisper-cli dosya yolu ve model (ör. ggml-small.bin); webm sesi için bilgisayarda ffmpeg olmalı. Türkçe için “small” ya da üstü model önerilir.</p>
   <label class="field"><span>whisper.cpp sunucu adresi</span><input name="url" value="${esc(a.whisperUrl||'')}" placeholder="http://127.0.0.1:8178" autocomplete="off"></label>
   <label class="field"><span>ya da whisper-cli yolu</span><input name="bin" value="${esc(a.whisperBin||'')}" placeholder="C:\\whisper\\whisper-cli.exe" autocomplete="off"></label>
   <label class="field"><span>Model dosyası</span><input name="model" value="${esc(a.whisperModel||'')}" placeholder="C:\\whisper\\ggml-small.bin" autocomplete="off"></label>`,'Kaydet',async f=>{
    try{await window.MARIFA_LOCAL.call('/api/ai-satis/ayar',{whisperUrl:f.url,whisperBin:f.bin,whisperModel:f.model});SES_D=null;await sesDurum();toast('Kaydedildi');schedule();return true}catch(e){toast(e.message,1);return false}})};
