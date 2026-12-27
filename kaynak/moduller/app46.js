/* ================= Modül 63 — Kullanışlılık paketi =================
   1) Bölümler: mağazanın kullanmadığı bölümler (Taksit/Vade, Perde, Çeyiz…) menüden, alt çubuktan ve aramadan gizlenir.
      Ayar mağaza geneli: SET().gizli = {rota:true}. Hiçbir veri silinmez; Ayarlar › Bölümler & Menü'den geri açılır.
   2) "Daha" menüsü gruplu (Satış ve müşteri · Ürün ve stok · Para ve cari · Mağaza).
   3) Telefon alt çubuğu seçilebilir: SET().altNav = ['satis','urunler',...] (en fazla 4; "Daha" sabit).
   4) Satış (telefonda): barkod kartı üstte, seyrek araçlar "Diğer işlemler" altında; satış bitince barkod alanına dönülür.
   5) Ürünler: "+ Ürün / Fatura ekle" tek düğmede; diğer araçlar katlanır; Stokta az / Hiç satılmamış / Bu ay gelen süzgeçleri.
   6) Toptan: tedarikçi kartında satışa ait düğmeler gizlenir, son alış faturası üstte; Özet'e "Toptancılara borcum".
   7) Ayarlar: "Bölümler & Menü" sekmesi; "Eşitleme & Ağ" sekmesi "Gelişmiş" adını alır.
   8) Telefonda dokunma alanları ve yazı boyları; arama kutusu simgesi düzeltmesi.
   Önek: BL*. Yalnızca görünüm/menü; yetki kuralları değişmez (personel maliyet görmez kuralı olduğu gibi). */
const BL_BOLUM=[ // rota, ad, grup, gizlenebilir mi
  ['satis','Satış','satis',0],['teklif','Sipariş, teklif ve ön sipariş','satis',1],['fiyatgor','Fiyat gör ekranı','satis',1],['ekran','Müşteri ekranı','satis',1],
  ['musteriler','Müşteriler','satis',0],['vade','Taksit ve vade takibi','satis',1],['ceyiz','Çeyiz listeleri','satis',1],
  ['urunler','Ürünler ve stok','urun',0],['katalog','Kumaş kataloğu','urun',1],['etiket','Etiketler ve yazıcılar','urun',1],['transfer','Şubeler ve transfer','urun',1],
  ['perde','Perde ve dikim','urun',1],['atolye','Atölye','urun',1],
  ['ozet','Özet','para',0],['kasa','Kasa','para',1],['finans','Finans ve analiz','para',1],['toptan','Toptan ve cari','para',1],['online','Online siparişler','para',1],
  ['vitrin','Müşteri vitrini ve Instagram','magaza',1],['ayarlar','Ayarlar ve raporlar','magaza',0]];
const BL_EK=[]; // sonraki modüllerin Daha menüsüne eklediği bağlantılar: {r,t,d,admin}
const BL_GRUP=[['satis','Satış ve müşteri'],['urun','Ürün ve stok'],['para','Para ve cari'],['magaza','Mağaza']];
const BL_ONERI=['vade','perde','ceyiz','atolye','katalog','ekran','transfer','teklif','demo'];
const BL_NAV0=['satis','teklif','fiyatgor','musteriler'];
const BL_KISA={satis:'Satış',teklif:'Sipariş',fiyatgor:'Fiyat gör',musteriler:'Müşteriler',urunler:'Ürünler',toptan:'Toptan',kasa:'Kasa',finans:'Finans',ozet:'Özet',vade:'Vade',etiket:'Etiket',ceyiz:'Çeyiz',perde:'Perde',katalog:'Katalog',vitrin:'Vitrin',online:'Online'};
const blGizli=()=>{const g=SET().gizli;return g&&typeof g==='object'?g:{}};
const blAcik=r=>!blGizli()[r];
const blNav=()=>{const n=Array.isArray(SET().altNav)&&SET().altNav.length?SET().altNav:BL_NAV0;return n.filter(r=>R[r]&&blAcik(r)).slice(0,4)};

/* ---------- Stil: gizlenenler + telefonda kullanım ---------- */
const blSt=document.createElement('style');document.head.appendChild(blSt);
(()=>{const st=document.createElement('style');st.textContent=`
.search:has(>div)>svg{top:24px}
.blGrp{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--sub);padding:14px 4px 4px}.blGrp:first-child{padding-top:0}
details.blArac{margin:0 0 14px}details.blArac>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border-radius:999px;background:var(--fill);font-weight:600;font-size:15px}
details.blArac>summary::-webkit-details-marker{display:none}details.blArac>summary::after{content:"▾";color:var(--sub)}details.blArac[open]>summary::after{content:"▴"}
details.blArac>.bar{margin-top:10px;flex-wrap:wrap!important;overflow:visible!important;margin-left:0!important;margin-right:0!important;padding:0!important}
.blSuz{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 10px}.blSuz::-webkit-scrollbar{display:none}
.blSuz button{flex:0 0 auto;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:7px 13px;font:inherit;font-size:14px;cursor:pointer;min-height:38px}
.blSuz button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.blSon{font-size:14px;color:var(--sub);margin:-4px 0 12px}
.blBolum .row{cursor:pointer}.blBolum .row .k{font-size:13px;font-weight:600}
@media(max-width:820px){
 input,select,textarea{font-size:16px}
 .btn:not(.s){min-height:44px}
 .list>.row,.list>a.row,.list>button.row{min-height:52px}
 .muted,.d{font-size:14px}
}`;document.head.appendChild(st)})();
function blStil(){const g=Object.keys(blGizli()).filter(r=>blGizli()[r]);
  const sec=g.flatMap(r=>r==='demo'?['[data-a="demoOn"]']:[`#nav a[data-r="${r}"]`,`#shB .list a[href="#${r}"]`,`#view a.btn[href="#${r}"]`]);
  const css=(sec.length?sec.join(',')+'{display:none!important}':'');if(blSt.textContent!==css)blSt.textContent=css}

/* ---------- Alt çubuk ---------- */
Object.assign(AM_IKON,{
  urunler:'<svg viewBox="0 0 24 24"><path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg>',
  toptan:'<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>'});
const blNavSt=document.createElement('style');document.head.appendChild(blNavSt);let blNavSig='';
function blNavKur(){const n=blNav(),sig=n.join(',');const nav=$('#nav');if(!nav)return;
  if(sig!==blNavSig){blNavSig=sig;
    AM_SIRA.splice(0,AM_SIRA.length,...n.map(r=>[r,BL_KISA[r]||R[r]]));
    nav.querySelectorAll('a[data-r][data-p]').forEach(a=>{if(!n.includes(a.dataset.r))a.removeAttribute('data-p')});
    blNavSt.textContent=`@media(max-width:820px){${n.map((r,i)=>`#nav a[data-r="${r}"][data-p]{order:${i+1}!important}`).join('')}}`;
    nav.querySelectorAll('a[data-r] .amK').forEach(s=>{const r=s.parentElement.dataset.r;if(n.includes(r))s.textContent=BL_KISA[r]||R[r]});
    try{amKur()}catch(e){}}}
function blUygula(){try{blStil();blNavKur()}catch(e){}}
setInterval(()=>{if(MODE!=='wait')blUygula()},1000);setTimeout(blUygula,0);

/* ---------- Arama (Ctrl+K): gizli bölümler çıkmasın ---------- */
if(typeof kpEkranlar==='function'){const kpE63=kpEkranlar;kpEkranlar=function(){const g=blGizli();return kpE63().filter(x=>{const r=Object.keys(R).find(k=>R[k]===x.t);return !r||!g[r]})}}

/* ---------- "Daha" menüsü: gruplu ---------- */
const more63=A.more;A.more=(...a)=>{const r=more63(...a);try{const l=$('#shB .list');if(!l||l.dataset.bl)return r;l.dataset.bl='1';
  const g=blGizli(),kutu={satis:[],urun:[],para:[],magaza:[]},grupOf=x=>{const h=(x.getAttribute('href')||'').slice(1),b=BL_BOLUM.find(y=>y[0]===h);return b?b[2]:'magaza'};
  if(!l.querySelector('a[href="#ozet"]')&&blAcik('ozet'))l.insertAdjacentHTML('afterbegin','<a class="row" href="#ozet" style="color:inherit"><div class="m"><div class="t">Özet</div><div class="d">Bugünkü satış, borçlar, kritik stok</div></div><span style="color:var(--sub)">›</span></a>');
  BL_EK.forEach(e=>{if((!e.admin||ADMIN)&&R[e.r]&&!l.querySelector(`a[href="#${e.r}"]`))l.insertAdjacentHTML('beforeend',`<a class="row" href="#${e.r}" style="color:inherit"><div class="m"><div class="t">${esc(e.t)}</div><div class="d">${esc(e.d||'')}</div></div><span style="color:var(--sub)">›</span></a>`)});
  [...l.children].forEach(x=>{const h=(x.getAttribute('href')||'').slice(1);if(h&&g[h]||x.dataset.a==='demoOn'&&g.demo){x.remove();return}kutu[grupOf(x)].push(x)});
  const sira=Object.fromEntries(BL_BOLUM.map((b,i)=>[b[0],i]));
  l.innerHTML='';BL_GRUP.forEach(([k,ad])=>{const xs=kutu[k].sort((p,q)=>(sira[(p.getAttribute('href')||'').slice(1)]??99)-(sira[(q.getAttribute('href')||'').slice(1)]??99));if(!xs.length)return;
    const h=document.createElement('div');h.className='blGrp';h.setAttribute('role','presentation');h.textContent=ad;l.appendChild(h);xs.forEach(x=>l.appendChild(x))});
  if(ADMIN)l.insertAdjacentHTML('beforeend','<button type="button" class="row" data-a="blAyar" style="color:var(--blue);width:100%;text-align:left;border:0;background:none;font:inherit"><div class="m"><div class="t">Menüyü düzenle</div><div class="d">Bölümleri gizle ya da aç, alt çubuğu seç</div></div></button>')}catch(e){}return r};
A.blAyar=()=>{closeSheet();UI.aym='bolum';UI.aymQ='';if(route()==='ayarlar')schedule();else location.hash='#ayarlar'};

/* ---------- Ayarlar › Bölümler & Menü ---------- */
if(typeof AYM_K!=='undefined'){AYM_K.unshift(['bolum','Bölümler & Menü','🧩',/bölümler ve menü|alt çubuk|modüller/]);AYM_SIRA.unshift('bolum');
  const ag=AYM_K.find(x=>x[0]==='ag');if(ag)ag[1]='Gelişmiş'}
function blKart(){const g=blGizli(),n=blNav();
  return `<div class="card blBolum"><h2>Bölümler ve menü</h2><p class="muted" style="margin-top:0">Kullanmadığınız bölümleri gizleyin; menü, alt çubuk ve arama sadeleşir. Hiçbir kayıt silinmez, istediğiniz an geri açarsınız. Ayar bütün cihazlarda geçerlidir.</p>
   <div class="acts" style="margin-bottom:10px"><button type="button" class="btn" data-a="blOneri">Önerilen sadeleştirme</button><button type="button" class="btn" data-a="blHepsi">Hepsini göster</button></div>
   ${BL_GRUP.map(([k,ad])=>{const xs=BL_BOLUM.filter(b=>b[2]===k&&b[3]&&R[b[0]]);return xs.length?`<h3 style="margin:14px 0 4px;font-size:15px">${esc(ad)}</h3><div class="list">${xs.map(([r,t])=>`<button type="button" class="row" data-a="blSec" data-r="${r}" aria-pressed="${!g[r]}" style="width:100%;text-align:left;border:0;background:none;font:inherit;color:inherit"><div class="m"><div class="t" style="font-weight:500">${esc(t)}</div></div><span class="k" style="color:${g[r]?'var(--sub)':'var(--green)'}">${g[r]?'Gizli':'Açık'}</span></button>`).join('')}</div>`:''}).join('')}
   <h3 style="margin:14px 0 4px;font-size:15px">Diğer</h3><div class="list"><button type="button" class="row" data-a="blSec" data-r="demo" aria-pressed="${!g.demo}" style="width:100%;text-align:left;border:0;background:none;font:inherit;color:inherit"><div class="m"><div class="t" style="font-weight:500">Eğitim modu düğmesi</div></div><span class="k" style="color:${g.demo?'var(--sub)':'var(--green)'}">${g.demo?'Gizli':'Açık'}</span></button></div>
   <h3 style="margin:18px 0 4px;font-size:15px">Telefon alt çubuğu</h3><p class="muted" style="margin:0 0 8px">${n.map(r=>esc(BL_KISA[r]||R[r])).join(' · ')} · Daha</p><button type="button" class="btn" data-a="blNavSec">Alt çubuğu değiştir</button></div>`}
const ayarlar63=V.ayarlar;V.ayarlar=()=>{const h=ayarlar63();return ADMIN?h+blKart():h};
async function blKaydet(mut,not){if(!ADMIN)return toast('Bu ayarı yalnızca yönetici değiştirebilir.',1);const s=clone(SET());mut(s);await put('settings','main',s);try{audit('Menü / bölüm ayarı değişti',not||'')}catch(e){}blUygula();schedule()}
A.blSec=b=>{const r=b.dataset.r;blKaydet(s=>{s.gizli={...(s.gizli||{})};if(s.gizli[r])delete s.gizli[r];else s.gizli[r]=true},(blGizli()[r]?'açıldı: ':'gizlendi: ')+r)};
A.blOneri=async()=>{if(!(await ask('Taksit/vade, perde, çeyiz, atölye, kumaş kataloğu, müşteri ekranı, şubeler, teklif/ön sipariş ve eğitim modu gizlensin; alt çubuk Satış · Ürünler · Toptan · Müşteriler olsun mu? Kayıtlar silinmez.','Önerilen sadeleştirme')))return;
  blKaydet(s=>{s.gizli={...(s.gizli||{})};BL_ONERI.forEach(r=>s.gizli[r]=true);s.altNav=['satis','urunler','toptan','musteriler']},'önerilen sadeleştirme')};
A.blHepsi=()=>blKaydet(s=>{s.gizli={}},'hepsi açıldı');
A.blNavSec=()=>{const n=blNav(),xs=Object.keys(BL_KISA).filter(r=>R[r]&&blAcik(r));
  sheet('Telefon alt çubuğu',`<p class="muted" style="margin-top:0">En fazla 4 bölüm seçin (sırayla). “Daha” her zaman en sağda durur.</p><div class="list">${xs.map(r=>`<label class="row chk" style="cursor:pointer"><input type="checkbox" name="n_${r}" ${n.includes(r)?'checked':''}><span class="m"><span class="t">${esc(R[r])}</span></span></label>`).join('')}</div>`,'Kaydet',f=>{
    const sec=xs.filter(r=>f['n_'+r]);const sira=[...n.filter(r=>sec.includes(r)),...sec.filter(r=>!n.includes(r))].slice(0,4);
    if(!sira.length)return toast('En az bir bölüm seçin.',1);closeSheet();blKaydet(s=>{s.altNav=sira},'alt çubuk: '+sira.join(','))})};

/* ---------- Satış ekranı: barkod üstte, seyrek araçlar katlanır ---------- */
UI.blArac=UI.blArac||false;
const blTel=()=>window.matchMedia('(max-width:820px)').matches;
function blSatis(){const v=$('#view');if(!v||route()!=='satis'||!blTel()||v.querySelector('details.blArac'))return;
  const bar=[...v.children].find(c=>c.classList.contains('bar')&&c.querySelector('[data-a]'));const iki=[...v.children].find(c=>c.classList.contains('two')&&c.querySelector('#sq'));
  if(!bar||!iki)return;const n=bar.querySelectorAll('button,a').length;if(n<4)return;
  const d=document.createElement('details');d.className='blArac';d.open=!!UI.blArac;d.innerHTML=`<summary>Diğer işlemler <span class="muted" style="font-weight:400">(${n})</span></summary>`;
  d.addEventListener('toggle',()=>{UI.blArac=d.open});const sk=v.querySelector('#sq').closest('.card');(sk||iki).after(d);d.style.marginTop='14px';d.appendChild(bar);
  const cart=v.querySelector('#cartCard .empty, #cartCard p');if(cart&&/Sepet boş/.test(cart.textContent)&&!cart.dataset.bl){cart.dataset.bl='1';cart.innerHTML='Sepet boş.<br><span style="font-size:13px">Barkodu okutun ya da ürün adını yazın.</span>'}}
const close63=closeSheet;closeSheet=function(...a){const t=$('#shT')?.textContent||'';const r=close63.apply(this,a);
  if(t==='Satış tamamlandı'&&route()==='satis'&&window.matchMedia('(min-width:821px)').matches)setTimeout(()=>{const q=$('#sq');if(q)q.focus()},80);return r};

/* ---------- Ürünler: tek ekleme düğmesi, katlanan araçlar, süzgeçler ---------- */
UI.blSuz=UI.blSuz||'';UI.blUArac=UI.blUArac||false;
const BL_EKLE=[['prod','Yeni ürün','Barkodlu ya da barkodsuz tek ürün'],['invoice','Fatura / irsaliyeden ekle','Fotoğraf ya da PDF; yapay zekâ okur'],['xlsImp','Excel fiyat listesi','Excel dosyasından çok ürün'],['topluBarkod','Toplu barkod','Barkodu olmayanlara barkod ver'],['scan','Sayım / mal kabul','Okutarak stok girişi']];
A.blUrunEkle=()=>{const var_=BL_EKLE.filter(([a])=>typeof A[a]==='function'&&(a!=='invoice'||MODS().ocr));
  sheet('Ürün / fatura ekle',`<div class="list">${var_.map(([a,t,d])=>`<button type="button" class="row" data-a="blUEk" data-v="${a}" style="width:100%;text-align:left;border:0;background:none;font:inherit;color:inherit"><div class="m"><div class="t">${esc(t)}</div><div class="d">${esc(d)}</div></div><span style="color:var(--sub)">›</span></button>`).join('')}</div>`)};
A.blUEk=b=>{const a=b.dataset.v;closeSheet();const src=document.querySelector(`#view [data-a="${a}"]`)||b;setTimeout(()=>{try{A[a](src)}catch(e){console.error(e)}},60)};
function blUrunler(){const v=$('#view');if(!v||route()!=='urunler'||v.querySelector('.blSuz')||UI.pid)return;
  const bar=[...v.children].find(c=>c.classList.contains('bar')&&c.querySelector('[data-a="prod"]'));
  if(bar&&ADMIN&&blTel()&&!v.querySelector('details.blArac')){const n=bar.querySelectorAll('button,a').length;
    const ust=document.createElement('div');ust.className='bar';ust.style.flexWrap='nowrap';ust.innerHTML='<button type="button" class="btn p" data-a="blUrunEkle">+ Ürün / Fatura ekle</button>';
    const d=document.createElement('details');d.className='blArac';d.open=!!UI.blUArac;d.innerHTML=`<summary>Diğer araçlar <span class="muted" style="font-weight:400">(${n})</span></summary>`;d.addEventListener('toggle',()=>{UI.blUArac=d.open});
    bar.before(ust);ust.after(d);d.appendChild(bar)}
  const kart=[...v.querySelectorAll('.card')].find(c=>c.querySelector('[data-a="prod"][data-id]'));if(!kart)return;
  const suz=document.createElement('div');suz.className='blSuz';suz.setAttribute('role','group');suz.setAttribute('aria-label','Ürün süzgeci');
  suz.innerHTML=[['','Hepsi'],['az','Stokta az'],['satilmayan','Hiç satılmamış'],['yeni','Bu ay gelen']].map(([k,t])=>`<button type="button" data-a="blSuz" data-v="${k}" aria-pressed="${UI.blSuz===k}">${t}</button>`).join('');
  const seg=kart.querySelector('.seg');(seg||kart.firstElementChild)?.after?(seg?seg.after(suz):kart.prepend(suz)):kart.prepend(suz);blSuzUygula(kart)}
function blSuzUygula(kart){const k=UI.blSuz;if(!kart)return;const rows=kart.querySelectorAll('[data-a="prod"][data-id]');if(!k){rows.forEach(r=>r.hidden=false);kart.querySelector('.blSuzBos')?.remove();return}
  const c=calc(),satilan=new Set(),ay=today().slice(0,7),gelen=new Set();
  if(k==='satilmayan')for(const o of Object.values(S.orders))if(o.status!=='cancel')for(const l of o.lines||[])satilan.add(l.pid);
  if(k==='yeni'){for(const a of Object.values(S.adj))if((a.qty||0)>0&&String(a.at||a.date||'').slice(0,7)===ay)gelen.add(a.pid);for(const [id,p] of Object.entries(S.products))if(String(p.at||p.created||'').slice(0,7)===ay)gelen.add(id)}
  let n=0;rows.forEach(r=>{const id=r.dataset.id,p=S.products[id];if(!p){r.hidden=true;return}
    const ok=k==='az'?(c.st[id]??0)<=(p.min>0?p.min:2):k==='satilmayan'?!satilan.has(id):gelen.has(id);r.hidden=!ok;if(ok)n++});
  let bos=kart.querySelector('.blSuzBos');if(!n){if(!bos){bos=document.createElement('p');bos.className='empty blSuzBos';kart.appendChild(bos)}bos.textContent=k==='az'?'Stoğu azalan ürün yok.':k==='satilmayan'?'Bu listede satılmamış ürün yok.':'Bu ay gelen ürün yok.'}else bos?.remove()}
A.blSuz=b=>{UI.blSuz=b.dataset.v;const s=b.closest('.blSuz');s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));blSuzUygula(s.closest('.card'))};

/* ---------- Toptan: tedarikçi kartı sade, son fatura üstte ---------- */
function blToptan(){const v=$('#view');if(!v||route()!=='toptan'||v.querySelector('.blSon'))return;const tk=v.querySelector('.tcK');if(!tk)return;
  const od=v.querySelector('[data-a="tcOdeme"][data-id]');if(!od)return;const id=od.dataset.id,f=S.firms&&S.firms[id];if(!f)return;
  const acts=od.closest('.acts');
  if(f.rol==='tedarikci'&&acts){acts.querySelectorAll('[data-a="tsYeni"],[data-a="tcTahsil"]').forEach(x=>x.remove());acts.prepend(od)}
  const son=vals('pur_invoices').filter(x=>x.firmId===id&&x.durum!=='iptal'&&x.tip!=='iade').sort((a,b)=>String(b.tarih).localeCompare(String(a.tarih)))[0];
  const p=document.createElement('p');p.className='blSon';p.innerHTML=son?`Son alış faturası: <b>${esc(son.faturaNo||'')}</b> · ${esc(fD(son.tarih))} · ${TL(son.totalK||0)}${son.vadeTarihi?' · vade '+esc(fD(son.vadeTarihi)):''}`:'Henüz alış faturası yok.';
  tk.before(p)}
const ozet63=V.ozet;V.ozet=()=>{const h=ozet63();if(!ADMIN||!blAcik('toptan')||typeof tcBak!=='function'||!S.firms)return h;
  let borc=0,n=0;try{for(const id of Object.keys(S.firms)){const b=tcBak(id);if(b&&b.alisBorcumuzK>0){borc+=b.alisBorcumuzK;n++}}}catch(e){return h}
  if(!borc)return h;
  return `<a class="card" href="#toptan" style="display:flex;align-items:center;gap:12px;margin-bottom:16px;color:inherit;text-decoration:none"><div style="flex:1"><div class="muted" style="font-size:14px">Toptancılara borcum</div><div class="num" style="font-size:26px;font-weight:700">${TL(borc)}</div><div class="muted" style="font-size:13px">${n} firma · Toptan ve cari</div></div><span style="color:var(--sub);font-size:22px">›</span></a>`+h};

/* ---------- Çizimden sonra düzenle ---------- */
const render63=render;render=function(...a){const r=render63.apply(this,a);try{blSatis();blUrunler();blToptan()}catch(e){console.error(e)}return r};
