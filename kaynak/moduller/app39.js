/* ================= Modül 53 — Ölçüye dikim: tek siparişte birden fazla ürün + Ayarlar'da dikim ücretleri =================
   1) Özet adımında "Ekle, başka ürün diktir": kalem sepete eklenir, sihirbaz 1. adıma döner; hepsi aynı satışta (aynı sipariş) toplanır.
      Her adımda "Bu siparişte N ürün" çubuğu ve kalem listesi (çıkarılabilir). Terzi işleri satışla her kalem için ayrı açılır (mevcut akış).
   2) Ayarlar › Dikim ücretleri: her ölçü (Nevresim çift kişilik, yastık kılıfı …) için adet başı dikim ücreti; özel ölçü için kategori varsayılanı.
      Yalnızca sahip/yönetici; toplu değişiklik denetim kaydına yazılır. Tutar kuruş. Önek: DK*. */
const DK_KAT=()=>({...(SET().sewCat||{})});
const dkSepet=()=>UI.cart.map((l,i)=>({l,i})).filter(x=>x.l.meas);
function dkCubuk(){const ls=dkSepet();if(!ls.length)return '';const top=ls.reduce((t,{l,i})=>{const k=UI.cart[i-1];return t+(l.priceK||0)+(k&&k.pid===l.meas.fab&&k.u==='m'?amt(k.priceK,k.qty,'m'):0)},0);
  return `<details class="card" id="dkCubuk" style="background:color-mix(in srgb,var(--blue) 8%,transparent);border:0;box-shadow:none;padding:10px 14px;margin-bottom:12px"><summary style="cursor:pointer;font-weight:600">🧵 Bu siparişte ${ls.length} dikim ürünü · ${TL(top)}</summary>
   <div class="list" style="margin-top:6px">${ls.map(({l,i})=>`<div class="row" style="padding:6px 0"><div class="m"><div class="t">${esc(l.meas.name)}</div><div class="d">${esc(l.var||'')} · dikim ${TL(l.priceK)}</div></div><button type="button" class="btn s" data-a="dkCikar" data-i="${i}" aria-label="${esc(l.meas.name)} kalemini çıkar">Çıkar</button></div>`).join('')}</div>
   <button type="button" class="btn s p" data-a="dkBitir" style="margin-top:6px">Siparişi tamamla → Satış</button></details>`}
const mtm53=mtmSheet;mtmSheet=function(...a){const M=UI.mtm;
  if(M&&M.step===3&&M.custom&&M.custom.sew==null){const v=DK_KAT()[M.custom.cat];if(v)M.custom.sew=v} // özel ölçüde kategori varsayılanı
  const r=mtm53.apply(this,a);
  try{const b=$('#shB');if(!b||!UI.mtm)return r;if(!$('#dkCubuk'))b.insertAdjacentHTML('afterbegin',dkCubuk());
    if(UI.mtm.step===3&&!$('#dkDevam')){const t=b.querySelector('.tot.b');t&&t.insertAdjacentHTML('afterend',`<button type="button" class="btn" id="dkDevam" data-a="dkDevam" style="width:100%;margin-top:12px">＋ Ekle, başka ürün diktir</button><p class="muted" style="font-size:13px;margin:6px 0 0">Kalemler aynı siparişte toplanır; en sonda satışta tek seferde ödenir.</p>`)}}catch(e){}
  return r};
let DK_DEVAM=null;
A.dkDevam=()=>{const M=UI.mtm;if(!M)return;DK_DEVAM={cat:M.custom?M.cat:M.cat,id:M.custom?'':M.id};const n=UI.cart.length;$('#shOk')?.click();
  setTimeout(()=>{if(UI.cart.length>n){const d=DK_DEVAM;UI.mtm={step:1,cat:d.cat||'Nevresim',id:d.id||'',qty:1,custom:null,fab:''};if(!d.id){const f=Object.values(presets()).find(x=>x.cat===UI.mtm.cat&&x.active!==false);UI.mtm.id=f?f.id:''}
    toast('Eklendi · sıradaki ürünü seçin');mtmSheet()}DK_DEVAM=null},450)};
A.dkCikar=async b=>{const i=+b.dataset.i,l=UI.cart[i];if(!l||!l.meas)return;if(!(await ask('“'+l.meas.name+'” siparişten çıkarılsın mı? Kumaşı da sepetten çıkar.','Çıkar',1)))return;
  const k=UI.cart[i-1],ks=k&&k.pid===l.meas.fab&&k.u==='m';UI.cart.splice(ks?i-1:i,ks?2:1);toast('Çıkarıldı');schedule();if(UI.mtm)mtmSheet()};
A.dkBitir=()=>{UI.mtm=null;closeSheet();if(route()!=='satis')location.hash='satis';else schedule()};

/* ---------- Ayarlar › Dikim ücretleri ---------- */
function dkAyarHTML(){const P=presets(),kat=DK_KAT();
  return `<p class="muted" style="margin-top:0">Adet başına dikim ücreti. Ölçüye dikim siparişinde kendiliğinden yazılır; satışta değiştirilebilir. Boş = ücret yok.</p>
   ${TXCATS.map(c=>{const ls=Object.values(P).filter(x=>x.cat===c&&x.active!==false);return `<h3 style="font-size:15px;margin:14px 0 4px">${esc(c)}</h3>${ls.map(x=>`<label class="row" style="gap:10px;padding:6px 0"><span class="m"><span class="t" style="display:block">${esc(x.name)}</span><span class="d" style="display:block">${x.type==='takim'?'Takım':x.w+' × '+x.l+(x.h?' × '+x.h:'')+' cm'}</span></span><input data-dk="${esc(x.id)}" inputmode="decimal" style="width:120px;text-align:right" value="${x.sew?esc(nf.format(x.sew/100)):''}" placeholder="0,00" aria-label="${esc(x.name)} dikim ücreti (₺)"></label>`).join('')}
     ${TXTYPE[c]?`<label class="row" style="gap:10px;padding:6px 0"><span class="m"><span class="t" style="display:block">Özel ölçü (${esc(c.toLocaleLowerCase('tr'))})</span><span class="d" style="display:block">Listede olmayan ölçüler için varsayılan</span></span><input data-dkc="${esc(c)}" inputmode="decimal" style="width:120px;text-align:right" value="${kat[c]?esc(nf.format(kat[c]/100)):''}" placeholder="0,00" aria-label="${esc(c)} özel ölçü dikim ücreti (₺)"></label>`:''}`}).join('')}`}
A.dkAyar=()=>{if(!ADMIN)return toast('Dikim ücretlerini yalnızca yönetici değiştirir.',1);
  sheet('Dikim ücretleri (₺)',dkAyarHTML(),'Kaydet',async()=>{const P=presets(),deg=[],kat=DK_KAT();let hata='';
    document.querySelectorAll('#shB [data-dk]').forEach(i=>{const v=i.value.trim(),k=v?parseTL(v):0;if(v&&!(k>=0))hata=P[i.dataset.dk]?.name||'';else if((P[i.dataset.dk]?.sew||0)!==k)deg.push([i.dataset.dk,k])});
    const katYeni={...kat};document.querySelectorAll('#shB [data-dkc]').forEach(i=>{const v=i.value.trim(),k=v?parseTL(v):0;if(v&&!(k>=0))hata=i.dataset.dkc;else if(k)katYeni[i.dataset.dkc]=k;else delete katYeni[i.dataset.dkc]});
    if(hata)return toast('Ücreti kontrol edin: '+hata,1);
    for(const [id,k] of deg)await put('presets',id,{...(S.presets[id]?clone(S.presets[id]):{}),sew:k});
    const katDeg=JSON.stringify(katYeni)!==JSON.stringify(kat);if(katDeg)await put('settings','main',{...clone(SET()),sewCat:katYeni});
    if(deg.length||katDeg){audit('Dikim ücretleri güncellendi',deg.map(([id,k])=>(P[id]?.name||id)+' '+TL(k)).concat(katDeg?['özel ölçü varsayılanları']:[]).join(', ').slice(0,400));toast((deg.length+(katDeg?1:0))+' ücret kaydedildi')}else toast('Değişiklik yok');return true})};
const ayar53=V.ayarlar;V.ayarlar=()=>{const h=ayar53();if(!ADMIN)return h;const P=Object.values(presets()).filter(x=>x.active!==false),n=P.filter(x=>x.sew).length;
  return h+`<div class="card" style="margin-top:16px" id="dkKart"><h2>Dikim ücretleri</h2><p class="muted">Ölçüye dikimde her ürün için adet başı dikim ücreti. ${n} / ${P.length} ölçüde ücret tanımlı.</p><div class="acts"><button type="button" class="btn p" data-a="dkAyar">Dikim ücretlerini düzenle</button></div></div>`};
const kpDK=kpAra;kpAra=function(q){const out=kpDK(q);try{const n=KP_NORM(q);if(ADMIN&&n&&['dikim','ucret','terzi ucret'].some(k=>k.includes(n)||n.includes(k)))out.unshift({t:'Dikim ücretleri',d:'Ayarlar · ölçüye dikim',ik:'🧵',f:()=>A.dkAyar()})}catch(e){}return out};
