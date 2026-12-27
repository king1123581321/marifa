/* ================= Modül 65 — Ürün fotoğrafları: eksikleri bildir, internetten bul (onaylı), çek/ekle =================
   - Fotoğrafı olmayan ürünler: Özet'te uyarı kartı + "Fotoğraflar" ekranı (#fotolar). Personel de çekip ekleyebilir (photos yazma yetkisi).
   - İnternette bul (yalnızca sahip/yönetici): sunucuda /api/foto/ara (server/foto.js) adayları indirip döner; claude.ai sayfasında
     yalnızca ürün sayfası bağlantıları gelir (sayfa dış görseli indiremez) — fotoğrafı kaydedip galeriden eklersiniz.
   - Adaylar photos/aday-<pid> belgesinde onay bekler (520 px JPEG). Seçilen aday ONAYLANINCA photos/<pid> olur; internet sitesi
     fotoğrafı oradan okur, yani site kendiliğinden güncellenir. "Hiçbiri" adayı reddeder (7 gün yeniden aranmaz).
   - Yeni ürün eklenince ve (SET().fotoArka) uygulama açıkken eksikler arka planda aranır (2 dakikada bir ürün).
   - İnternetten alınan fotoğrafların kullanım izni mağaza sahibinin sorumluluğundadır; ekranda belirtilir. Önek: FT*. */
R.fotolar='Fotoğraf';
BL_EK.push({r:'fotolar',t:'Ürün fotoğrafları',d:'Fotoğrafı eksik ürünler, internetten bul, çek ve ekle'});
BL_BOLUM.push(['fotolar','Ürün fotoğrafları','urun',1]);
const FT_TEKRAR=7*864e5;
const ftAday=pid=>S.photos&&S.photos['aday-'+pid];
const ftEksik=()=>vals('products').filter(p=>p.name&&!p.svc&&!photo(p.id)).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))||a.name.localeCompare(b.name,'tr'));
const ftBekleyen=()=>ftEksik().filter(p=>{const a=ftAday(p.id);return a&&!a.red&&(a.adaylar||[]).length});
const ftAranacak=()=>ftEksik().filter(p=>{const a=ftAday(p.id);return !a||(Date.now()-new Date(a.at||0).getTime()>FT_TEKRAR&&!(a.adaylar||[]).length)});
let FT_SUN=null;const FT_IS=new Set();
async function ftHazir(){if(!ADMIN)return false;if(ONL()){if(FT_SUN==null){try{FT_SUN=!!(await window.MARIFA_LOCAL.call('/api/foto/durum')).hazir}catch(e){FT_SUN=false}}return FT_SUN}return pzHazir()}
async function ftJpeg(src){const b=await urlBlob(src);return thumb(b,520)}
/** Bir ürün için internette fotoğraf adayı arar ve photos/aday-<pid> olarak onaya bırakır */
async function ftAra(pid,sessiz){const p=S.products[pid];if(!ADMIN||!p||FT_IS.has(pid))return null;
  if(!(await ftHazir())){if(!sessiz)toast(ONL()?'İnternette fotoğraf aramak için Ayarlar › Yapay zekâ’ya Anthropic anahtarı girin.':'İnternette arama bu kurulumda kullanılamıyor.',1);return null}
  FT_IS.add(pid);ftCizSatir(pid);try{let adaylar=[],baglanti=[],not='';
    if(ONL()){const o=await window.MARIFA_LOCAL.call('/api/foto/ara',{pid});not=String(o.not||'');
      for(const a of (o.adaylar||[]).slice(0,4)){try{const img=await ftJpeg(a.img);if(okImg(img))adaylar.push({img,sayfa:/^https:\/\//.test(a.sayfa||'')?String(a.sayfa).slice(0,400):'',site:String(a.site||'').slice(0,60),baslik:String(a.baslik||'').slice(0,140)})}catch(e){}}}
    else{const r=await SM.json('İnternette şu ürünün ürün fotoğrafının bulunduğu sayfaları bul (üretici, marka ya da online mağaza ürün sayfası): '+JSON.stringify({ad:p.name,marka:p.brand||'',kategori:p.cat||'',renk:p.color||'',olcu:p.size||'',barkod:p.bc||''})+'. En fazla 5 sayfa. YALNIZCA JSON: {"sayfalar":[{"url":"https://…","site":"site adı","baslik":"ürün başlığı"}]}',{webSearch:true});
      baglanti=(Array.isArray(r&&r.sayfalar)?r.sayfalar:[]).filter(x=>/^https:\/\//.test(String(x.url||''))).slice(0,5).map(x=>({url:String(x.url).slice(0,400),site:String(x.site||'').slice(0,60),baslik:String(x.baslik||'').slice(0,140)}));
      audit('Ürün fotoğrafı arandı',p.name+' · '+baglanti.length+' sayfa')}
    const kayit={at:nowISO(),by:SELLER||'',adaylar,baglanti,not:not.slice(0,200)};await put('photos','aday-'+pid,kayit);return kayit}
  catch(e){if(!sessiz)toast('Fotoğraf aranamadı: '+(e.message||e),1);return null}finally{FT_IS.delete(pid);ftCizSatir(pid)}}
function ftCizSatir(){if(route()==='fotolar')schedule()}
/* Yeni ürün eklenince (sahip/yönetici) arka planda ara */
const put65=put;put=async function(c,id,o){const yeni=c==='products'&&id&&!S.products[id];const r=await put65(c,id,o);
  if(r&&yeni&&ADMIN&&SET().fotoOto!==false&&o&&!o.svc&&o.name&&!FT_KUYRUK.includes(id))FT_KUYRUK.push(id);
  return r};
// Yeni ürünler sırayla (15 sn'de bir); toplu eklemede aramalar üst üste binmez
const FT_KUYRUK=[];let FT_KM=false;
setInterval(async()=>{if(FT_KM||!FT_KUYRUK.length||!ADMIN||document.hidden)return;FT_KM=true;const id=FT_KUYRUK.shift();
  try{if(SET().fotoOto!==false&&S.products[id]&&!photo(id)&&!ftAday(id)){const k=await ftAra(id,true);if(k&&(k.adaylar||[]).length&&FT_KUYRUK.length<3)toast('🖼 '+(S.products[id]||{}).name+': internetten fotoğraf bulundu · Fotoğraflar ekranında onaylayın')}}catch(e){}finally{FT_KM=false}},15e3);
/* Arka planda: eksikleri 2 dakikada bir */
let ftArkaM=false;
setInterval(async()=>{if(MODE==='wait'||!ADMIN||!SET().fotoArka||ftArkaM||document.hidden)return;const p=ftAranacak()[0];if(!p)return;ftArkaM=true;try{await ftAra(p.id,true)}catch(e){}finally{ftArkaM=false}},120e3);

/* ---------- Çek / galeriden ekle (personel de) ---------- */
let FT_PID='';const ftIn=document.createElement('input');ftIn.type='file';ftIn.accept='image/*';ftIn.hidden=true;document.body.appendChild(ftIn);
ftIn.addEventListener('change',async()=>{const f=ftIn.files[0];ftIn.value='';const pid=FT_PID;if(!f||!pid||!S.products[pid])return;
  try{const img=await thumb(f);if(!okImg(img))throw 0;await put('photos',pid,{img,at:nowISO(),kaynak:'cekim'});if(ftAday(pid)&&ADMIN)await put('photos','aday-'+pid,{...clone(ftAday(pid)),adaylar:[],red:true,at:nowISO()});toast('Fotoğraf eklendi'+(S.products[pid].web?' · sitede de görünecek':''))}
  catch(e){toast('Fotoğraf işlenemedi.',1)}});
A.ftCek=b=>{FT_PID=b.dataset.id;ftIn.setAttribute('capture','environment');ftIn.click()};
A.ftGaleri=b=>{FT_PID=b.dataset.id;ftIn.removeAttribute('capture');ftIn.click()};
A.ftBul=b=>{ftAra(b.dataset.id)};
A.ftSec=async b=>{if(!ADMIN)return;const pid=b.dataset.id,i=+b.dataset.i,a=ftAday(pid),x=a&&(a.adaylar||[])[i],p=S.products[pid];if(!x||!p||!okImg(x.img))return;
  await put('photos',pid,{img:x.img,at:nowISO(),kaynak:'internet',sayfa:x.sayfa||'',site:x.site||''});
  await put('photos','aday-'+pid,{at:nowISO(),by:SELLER||'',adaylar:[],baglanti:[],secildi:true});
  audit('İnternetten ürün fotoğrafı eklendi',p.name+(x.site?' · '+x.site:''));toast('Fotoğraf eklendi'+(p.web?' · sitede de güncellendi':''))};
A.ftRed=async b=>{if(!ADMIN)return;const pid=b.dataset.id;await put('photos','aday-'+pid,{at:nowISO(),by:SELLER||'',adaylar:[],baglanti:[],red:true});toast('Adaylar kaldırıldı')};
A.ftHepsiAra=async()=>{if(!ADMIN)return;const xs=ftAranacak();if(!xs.length)return toast('Aranacak ürün yok.');
  if(!(await ask(`${xs.length} ürün için internette fotoğraf aranacak (aynı anda 2, ürün başına 30–90 sn). Bulunanlar siz onaylayana kadar siteye gitmez.`,'Hepsini ara')))return;
  const sira=xs.map(p=>p.id),bas=[];const isci=async()=>{while(sira.length){const t=Date.now();while(bas.length&&t-bas[0]>61e3)bas.shift();if(bas.length>=5){await new Promise(r=>setTimeout(r,1500));continue}bas.push(t);const id=sira.shift();await ftAra(id,true)}};
  await Promise.all([isci(),isci()]);toast('Fotoğraf araması bitti')};
A.ftArka=()=>{if(!ADMIN)return;const m=clone(SET());m.fotoArka=!m.fotoArka;put('settings','main',m).then(()=>{audit('Fotoğraf arka plan araması',m.fotoArka?'açıldı':'kapandı');schedule()})};

/* ---------- Ekran ---------- */
(()=>{const st=document.createElement('style');st.textContent=`
.ftSat{padding:12px 0;border-bottom:1px solid var(--line)}.ftSat:last-child{border-bottom:0}
.ftSat .ust{display:flex;align-items:center;gap:10px}.ftSat .ust .m{flex:1;min-width:0}.ftSat .t{font-weight:600}.ftSat .d{font-size:13px;color:var(--sub)}
.ftAday{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:10px}
.ftAday button{border:2px solid var(--line);border-radius:12px;padding:0;overflow:hidden;background:var(--fill);cursor:pointer;aspect-ratio:1}.ftAday button:hover{border-color:var(--blue)}
.ftAday img{width:100%;height:100%;object-fit:cover;display:block}
.ftKucuk{width:56px;height:56px;border-radius:12px;background:var(--fill);display:grid;place-items:center;flex:none;color:var(--sub);font-size:22px}`;document.head.appendChild(st)})();
UI.ftSek=UI.ftSek||'eksik';
V.fotolar=()=>{const eksik=ftEksik(),bek=ftBekleyen(),T=UI.ftSek==='onay'&&ADMIN?'onay':'eksik',xs=T==='onay'?bek:eksik,top=vals('products').filter(p=>p.name&&!p.svc).length;
  return `<div class="card"><h2>Ürün fotoğrafları</h2><p class="muted" style="margin-top:0">${eksik.length?`<b>${eksik.length}</b> / ${top} ürünün fotoğrafı yok.`:'Bütün ürünlerin fotoğrafı var. 👍'} Fotoğraf eklenen ürün internet sitesinde de kendiliğinden görünür.</p>
   ${ADMIN?`<div class="acts"><button type="button" class="btn p" data-a="ftHepsiAra" ${ftAranacak().length?'':'disabled'}>🔎 Eksiklerin hepsini internette ara${ftAranacak().length?' ('+ftAranacak().length+')':''}</button></div>
   <label class="row" style="cursor:pointer;margin-top:6px"><div class="m"><div class="t" style="font-weight:500">Arka planda ara</div><div class="d">Uygulama açıkken fotoğrafı eksik ürünler 2 dakikada bir aranır; bulunanlar onayınızı bekler</div></div><button type="button" class="ptChk" data-a="ftArka" aria-pressed="${!!SET().fotoArka}" aria-label="Arka planda ara"></button></label>
   <p class="muted" style="font-size:12.5px;margin-bottom:0">İnternetten bulunan fotoğraflar başka sitelere ait olabilir; sitenizde kullanma izni sizin sorumluluğunuzdadır. Mümkünse kendi çektiğiniz ya da tedarikçinizin verdiği fotoğrafı kullanın.</p>`:''}</div>
   ${ADMIN?`<div class="blSuz" role="group" aria-label="Liste" style="margin-top:14px"><button type="button" data-a="ftSek" data-v="eksik" aria-pressed="${T==='eksik'}">Fotoğrafı eksik (${eksik.length})</button><button type="button" data-a="ftSek" data-v="onay" aria-pressed="${T==='onay'}">Onay bekleyen (${bek.length})</button></div>`:''}
   <div class="card" style="margin-top:${ADMIN?'0':'14px'}">${xs.map(p=>ftSatir(p,T)).join('')||`<p class="empty">${T==='onay'?'Onay bekleyen fotoğraf yok.':'Fotoğrafı eksik ürün yok.'}</p>`}</div>`};
function ftSatir(p,T){const a=ftAday(p.id),yap=FT_IS.has(p.id),ad=(a&&!a.red&&a.adaylar)||[],bg=(a&&!a.red&&a.baglanti)||[];
  const durum=yap?'🔎 internette aranıyor…':ad.length?ad.length+' fotoğraf bulundu, onayınızı bekliyor':bg.length?bg.length+' sayfa bulundu':a&&a.at&&!a.secildi?'İnternette uygun fotoğraf bulunamadı ('+esc(onZ(a.at).slice(0,10))+')':'';
  return `<div class="ftSat"><div class="ust"><div class="ftKucuk" aria-hidden="true">🖼</div><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc([pvar(p),p.cat].filter(Boolean).join(' · '))}${durum?'<br>'+durum:''}</div></div></div>
   <div class="acts" style="margin-top:8px"><button type="button" class="btn s" data-a="ftCek" data-id="${esc(p.id)}">📷 Çek</button><button type="button" class="btn s" data-a="ftGaleri" data-id="${esc(p.id)}">Galeriden</button>${ADMIN&&!yap?`<button type="button" class="btn s" data-a="ftBul" data-id="${esc(p.id)}">🔎 İnternette bul</button>`:''}</div>
   ${ADMIN&&ad.length?`<div class="ftAday">${ad.map((x,i)=>`<button type="button" data-a="ftSec" data-id="${esc(p.id)}" data-i="${i}" aria-label="${esc((x.site||'Aday')+' fotoğrafını kullan')}" title="${esc(x.site||'')}"><img src="${x.img}" alt=""></button>`).join('')}</div><div class="acts" style="margin-top:6px"><span class="muted" style="font-size:13px;flex:1">Kullanmak istediğiniz fotoğrafa dokunun.</span><button type="button" class="btn s" data-a="ftRed" data-id="${esc(p.id)}">Hiçbiri</button></div>`:''}
   ${ADMIN&&bg.length?`<div class="list" style="margin-top:6px">${bg.map(x=>`<div class="row"><div class="m"><div class="t">${esc(x.site||'Sayfa')}</div><div class="d">${esc(x.baslik||'')}</div></div><a class="btn s" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Aç</a></div>`).join('')}</div><p class="muted" style="font-size:13px">Bu görünümde fotoğraf doğrudan indirilemiyor: sayfayı açıp fotoğrafı telefona kaydedin, sonra “Galeriden”e dokunun.</p>`:''}</div>`}
A.ftSek=b=>{UI.ftSek=b.dataset.v;schedule()};
/* Özet: eksik fotoğraf uyarısı */
const ozet65=V.ozet;V.ozet=()=>{const h=ozet65();const n=ftEksik().length;if(!n||!blAcik('fotolar'))return h;const bek=ADMIN?ftBekleyen().length:0;
  return `<a class="card" href="#fotolar" style="display:flex;align-items:center;gap:12px;margin-bottom:16px;color:inherit;text-decoration:none"><div style="font-size:26px" aria-hidden="true">🖼</div><div style="flex:1"><div style="font-weight:600">${n} ürünün fotoğrafı eksik</div><div class="muted" style="font-size:13px">${bek?bek+' ürün için bulunan fotoğraf onayınızı bekliyor · ':''}Çekip ekleyin ya da internetten bulun</div></div><span style="color:var(--sub);font-size:22px">›</span></a>`+h};
/* Ürün ekleme menüsü ve ayar */
if(typeof BL_EKLE!=='undefined')BL_EKLE.push(['ftGit','Ürün fotoğrafları','Fotoğrafı eksik ürünler, internetten bul']);
A.ftGit=()=>{closeSheet();location.hash='#fotolar'};
