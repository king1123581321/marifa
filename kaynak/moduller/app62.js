/* ================= Modül 79 — Dokunmatik satış ekranı =================
   - Kısayollar kartı ürün kutularına döndü: "Sık satılanlar", kullanıcının grupları ve her kategori kendiliğinden sekme olur (kurulum gerekmez);
     ürün varsa "Tümü" sekmesi de gelir, 24'er 24'er açılır.
   - Adet tuşları: önce sayı (ör. 1 2), sonra ürün ya da barkod → 12 adet eklenir, sonra 1'e döner. Metre üründe uygulanmaz (metre penceresi açılır).
   - İşlem düğmeleri: DKB_KAT kataloğundan; sahip/yönetici ekrandaki "✏️ Düzenle" ile yerinde değiştirir, ekler, kaldırır, taşır (settings/main.satisDgm). Hepsi var olan işlemleri çağırır; yetki/onay kuralları aynen geçerli.
   - Geniş ekranda (≥1100 px) sepet ve ödeme sağda sabit; toplam ve "Satışı tamamla" hep görünür. Dar ekranda eski sıra (Ürün ekle → Sepet) korunur.
   Yalnızca görünüm ve kısayol; fiyat, stok ve satış hesabı değişmez. Önek: DK*. */
const DK_ADIM=24,DK_RENK=['#0A84FF','#FF9F0A','#30D158','#BF5AF2','#FF375F','#64D2FF','#A2845E','#FFD60A'];
UI.dk=UI.dk||{n:DK_ADIM,a:''};
const dkMasa=()=>window.matchMedia('(min-width:1100px)').matches;
(()=>{const s=document.createElement('style');s.textContent=`
#qkCard .qkt{display:flex;gap:8px;overflow-x:auto;flex-wrap:nowrap;padding:4px 0 8px}#qkCard .qkt button{flex:none;min-height:44px;padding:0 16px;white-space:nowrap}
#qkCard .qkg{display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:8px}
#qkCard .qk{min-height:92px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--qc) 38%,transparent);background:color-mix(in srgb,var(--qc) 15%,var(--card));border-radius:14px;touch-action:manipulation}#qkCard .qk:active{transform:scale(.97)}
#qkCard .qk .n{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:600;font-size:14px;line-height:1.25}#qkCard .qk .p{font-weight:700;font-size:15px;white-space:nowrap}
.dkAd{display:flex;align-items:center;gap:6px;margin:10px 0 6px}.dkAd output{min-width:72px;font-weight:700;font-size:17px;white-space:nowrap}.dkAd output.on{color:var(--blue)}
.dkAd button{flex:1;min-width:0;min-height:46px;border:0;border-radius:10px;background:var(--fill);color:var(--ink);font:inherit;font-size:18px;font-weight:600;cursor:pointer;touch-action:manipulation}.dkAd button:active{background:var(--line)}
.dkIs{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px;margin:0 0 14px}.dkIs button,.dkIs a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:64px;padding:6px 2px;line-height:1.2;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--ink);font:inherit;font-size:12px;font-weight:600;text-align:center;overflow-wrap:anywhere;text-decoration:none;cursor:pointer;position:relative;touch-action:manipulation}
.dkIs i{font-style:normal;font-size:20px;line-height:1}.dkIs button:disabled{opacity:.45;cursor:default}.dkIs u{position:absolute;top:6px;right:8px;min-width:20px;padding:0 5px;border-radius:10px;background:#B3261E;color:#fff;text-decoration:none;font-size:12px;line-height:20px}
.dkIs .ek{border-style:dashed;background:none;color:var(--blue)}.dkIs.duz button:not(.ek){border:2px dashed var(--blue);padding:5px 0}.dkIsU{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 0;font-size:14px}.dkIsU span{flex:1 1 200px}.dkIsU+.dkIs{margin-top:8px}
.dkSc{grid-template-columns:repeat(auto-fill,minmax(92px,1fr));margin:0 0 6px}.dkSc button[aria-pressed=true]{outline:2px solid var(--blue)}.dkSc small{font-size:11px;font-weight:500;color:light-dark(#6E6E73,#98989D)}.dkGb{font-size:14px;margin:14px 0 8px}
.dkOde .seg button[data-k=pay]{min-height:52px;font-size:16px}
.dkTop{position:sticky;bottom:0;z-index:3;background:var(--card);padding:8px 0 2px;margin-top:8px;border-top:1px solid var(--line)}.dkTop .tot.b{border:0;margin:0;padding:4px 0}.dkTop .tot.b .num{font-size:32px;letter-spacing:-.02em}.dkTop .btn.w{margin-top:6px!important;min-height:58px!important}
@media(max-width:820px){#qkCard .qk{padding:9px 6px 9px 11px}#qkCard .qk .p{font-size:13px;letter-spacing:-.01em}.dkIs{grid-template-columns:repeat(3,minmax(0,1fr))}#qkCard .qkg{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}.dkAd{display:grid;grid-template-columns:repeat(6,1fr)}.dkAd output{grid-column:1/-1}.dkTop{position:static}}
@media(min-width:1100px){
 .two.dkIki{grid-template-columns:minmax(0,1.25fr) minmax(360px,1fr)}
 .two.dkIki>.dkSag:last-child{top:76px;max-height:calc(100vh - 88px);overflow:auto;border-radius:20px;scrollbar-width:thin}
 .dkSag>.card{margin:0 0 12px!important}.dkSag>.card:last-child{margin-bottom:0!important}.dkSag #cartCard>.list{max-height:236px;overflow:auto}.dkSag #cartCard .empty{padding:14px 0;margin:0}.dkSag #cartCard .empty::before{display:none}
 .dkIki .s50Ust{margin-bottom:10px}.dkIki .s50Ust>.btn,.dkIki details.s50Daha>summary{min-height:42px;font-size:14px;padding:0 11px}.dkIki #mgBar{margin-bottom:10px!important}
 .dkAra{padding:12px!important;margin-bottom:10px!important}.dkAra .search{margin:0}.dkAra>.bar[hidden]{display:none}.dkAra .list>p.muted:only-child{display:none}.dkIki .dkIs{margin:10px 0}
 #qkCard:not(.s50Bos){display:flex;flex-direction:column;margin-top:0!important}#qkCard:not(.s50Bos)>.bar{order:9;margin-top:12px}#qkCard:not(.s50Bos)>.bar h2{visibility:hidden}#qkCard .dkAd{margin-top:0}
 .dkOde h2 [data-a=sklNakit]{display:none}body.dkVar #cartBar{display:none!important}body.dkVar #aiFab{left:172px;right:auto!important;bottom:16px!important}
 #mgBar{display:flex;align-items:center;gap:14px}#mgBar>div:first-child{margin-bottom:0!important}#mgBar .acts{margin:0;gap:6px}.dkIki #mgBar>div:first-child{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dkIki #mgBar .btn{font-size:13px;padding:0 9px}}
`;document.head.appendChild(s)})();
/* ---------- Kategori sekmeleri ---------- */
const qkAll79=qkGroupsAll;qkGroupsAll=function(){const gs=qkAll79(),ps=vals('products').filter(p=>!p.arsiv&&!p.gizli&&(p.priceK||0)>0);if(!ps.length)return gs;
  const ad=(a,b)=>String(a.name||'').localeCompare(String(b.name||''),'tr',{numeric:true}),m=new Map();for(const p of ps){const k=String(p.cat||'').trim()||'Diğer';if(!m.has(k))m.set(k,[]);m.get(k).push(p)}
  const kat=[...m.keys()].sort((a,b)=>a.localeCompare(b,'tr')),renk=new Map(kat.map((k,i)=>[k,DK_RENK[i%DK_RENK.length]])),n=UI.dk.n;
  const grup=(id,name,l)=>({id,name,say:l.length,items:l.sort(ad).slice(0,n).map(p=>({t:'p',id:p.id,c:renk.get(String(p.cat||'').trim()||'Diğer')}))});
  gs.push(grup('_hep','Tümü',ps.slice()));if(kat.length>1)kat.forEach(k=>gs.push(grup('_k:'+k,k,m.get(k))));return gs};
const qkTab79=A.qkTab;A.qkTab=b=>{UI.dk.n=DK_ADIM;return qkTab79(b)};
A.dkDaha=()=>{UI.dk.n+=DK_ADIM;schedule()};
const qkCard79=qkCard;qkCard=function(){let h=qkCard79();if(!h)return h;const g=qkGroupsAll().find(x=>x.id===UI.qkg),kal=g&&g.say?g.say-g.items.length:0;
  const a=UI.dk.a,ped=`<div class="dkAd" role="group" aria-label="Adet tuşları"><output class="${a?'on':''}" aria-live="polite">${a||1} adet</output>${['1','2','3','4','5','6','7','8','9','0'].map(k=>`<button type="button" data-a="dkAdet" data-v="${k}" aria-label="Adet ${k}">${k}</button>`).join('')}<button type="button" data-a="dkAdet" data-v="" aria-label="Adedi sıfırla">C</button></div>`;
  h=h.replace('<div class="qkt" role="tablist">','<div class="qkt" role="group" aria-label="Kategoriler">').replace('<h2 style="margin:0">Kısayollar</h2>','<h2 style="margin:0">Ürünler</h2>').replace('data-a="qkEdit">Düzenle','data-a="qkEdit">Kısayol grupları');
  if(g&&g.items.length)h=h.replace('<div class="qkt"',ped+'<div class="qkt"');
  if(kal>0)h=h.replace(/<\/div>$/,`<button type="button" class="btn s" data-a="dkDaha" style="display:flex;margin:12px auto 0">Daha fazla göster (${kal} kaldı)</button></div>`);return h};
/* ---------- Adet tuşları ---------- */
A.dkAdet=b=>{const v=b.dataset.v;UI.dk.a=v===''?'':String(parseInt((UI.dk.a+v).slice(0,3),10)||'');schedule()};
const add79=addToCart;addToCart=function(pid,...r){const n=route()==='satis'?parseInt(UI.dk.a,10)||1:1;UI.dk.a='';const x=add79.call(this,pid,...r),p=S.products[pid];
  if(n>1&&p&&U(p)!=='m'){const l=UI.cart.find(y=>y.pid===pid);if(l){l.qty+=n-1;toast(n+' × '+p.name+' eklendi'+(l.qty>(calc().st[pid]??0)?' · stok yetersiz':''));schedule()}}return x};
window.addEventListener('hashchange',()=>{UI.dk.a=''});
/* ---------- İşlem düğmeleri ---------- */
const dkSon=()=>Object.entries(S.orders).filter(([,o])=>o&&o.at&&o.status!=='cancel').sort((a,b)=>a[1].at<b[1].at?1:-1)[0];
A.dkSon=()=>{const s=dkSon();if(!s)return toast('Henüz satış yok.',1);receipt(s[0],s[1]);$('#shT').textContent='Son satış'};
A.dkInd=()=>{const i=$('#disc');if(!i)return;i.scrollIntoView({block:'center',behavior:'smooth'});i.focus({preventScroll:true});i.select()};
/* Düğme kataloğu: sepet:1 → sepet boşken soluk; adm:1 → yalnızca sahip/yönetici görür; r → sayfa bağlantısı */
const DKB_KAT=[['Satış',[
  ['park','⏸','Beklet',{a:'park',sepet:1}],['parkList','📋','Bekleyenler',{a:'parkList',say:()=>vals('parked').length,bos:()=>!vals('parked').length}],['nakit','💵','Para üstü',{a:'sklNakit',sepet:1,var:()=>SKL_ON()}],['ind','％','İndirim',{a:'dkInd',sepet:1}],['son','🧾','Son satış',{a:'dkSon',bos:()=>!dkSon()}],
  ['temizle','🗑','Sepeti boşalt',{a:'clear',sepet:1}],['teklif','📝','Teklif ver',{a:'quote',sepet:1}],['dikim','📐','Ölçüye dikim',{a:'mtm'}],['paket','🎁','Paket sihirbazı',{a:'pktAc'}],['cek','💳','Kart / çek okut',{a:'gcScan'}],['cekSat','🎟','Hediye çeki',{a:'vSell'}],['satici','👤','Satıcı seç',{a:'seller'}]]],
 ['Müşteri',[['mus','🙋','Müşteri seç',{a:'mgSec'}],['musY','➕','Yeni müşteri',{a:'mgYeni'}],['musT','📲','Tabletten kayıt',{a:'mgTablet'}],['musQ','🔳','QR ile müşteri',{a:'mgQr'}],['mEkran','🖥','Müşteri ekranı',{a:'dispPair'}]]],
 ['Araçlar',[['klavye','⌨','Klavye',{a:'sklAnahtar',var:()=>SKL_ON()}],['okut','📱','Telefonla okut',{a:'okutQr'}],['foto','📷','Fotoğraftan barkod',{a:'photo',m:'sale'}],['ses','🎙','Sesli komut',{a:'vc'}]]],
 ['Sayfalar',[['fiyat','🏷','Fiyat gör',{r:'fiyatgor'}],['siparis','🗂','Siparişler',{r:'teklif'}],['kasa','💰','Kasa',{r:'kasa'}],['musteriler','👥','Müşteriler',{r:'musteriler'}],['vade','📅','Vade takip',{r:'vade'}],['urunler','📦','Ürünler',{r:'urunler'}],['etiket','🔖','Etiketler',{r:'etiket'}],['ceyiz','💝','Çeyiz',{r:'ceyiz'}],['perde','🪟','Perde',{r:'perde'}],['atolye','✂️','Atölye',{r:'atolye'}],['yeniU','🆕','Yeni eklenenler',{r:'yeniurunler'}],['liste','🎨','Fiyat listesi',{r:'renkliliste'}],['toptan','🏢','Toptan',{r:'toptan',adm:1}],['finans','📈','Finans',{r:'finans',adm:1}],['online','🛒','Online',{r:'online',adm:1}]]]];
const DKB_ONCE=['park','parkList','nakit','ind','fiyat','son'],DKB_EN=12,DKB_TUM=new Map(DKB_KAT.flatMap(([,l])=>l.map(([id,ik,ad,o])=>[id,{id,ik,ad,...o}])));
const dkUygun=d=>!!d&&(d.r?!!R[d.r]&&blAcik(d.r):typeof A[d.a]==='function')&&(!d.adm||ADMIN)&&(!d.var||d.var());
const dkSecili=()=>{const l=SET().satisDgm;return [...new Set(Array.isArray(l)?l:DKB_ONCE)].filter(k=>DKB_TUM.has(k)).slice(0,DKB_EN)};
function dkIslem(){const sec=dkSecili(),duz=ADMIN&&UI.dk.duz,bos=!UI.cart.length,ic=d=>`<i aria-hidden="true">${d.ik}</i>${esc(d.ad)}`;
  if(duz)return `<div class="dkIsU"><span><b>Düğmeleri düzenleyin:</b> değiştirmek istediğinize dokunun</span><button type="button" class="btn s" data-a="dkSifir">İlk hâli</button><button type="button" class="btn s p" data-a="dkDuz">Bitti</button></div><div class="dkIs duz" role="group" aria-label="Satış düğmelerini düzenle">${sec.map((k,i)=>`<button type="button" data-a="dkSec" data-i="${i}">${ic(DKB_TUM.get(k))}</button>`).join('')}${sec.length<DKB_EN?`<button type="button" class="ek" data-a="dkSec" data-i="${sec.length}"><i aria-hidden="true">＋</i>Ekle</button>`:''}</div>`;
  return `<div class="dkIs" role="group" aria-label="Satış işlemleri">${sec.map(k=>DKB_TUM.get(k)).filter(dkUygun).map(d=>{if(d.r)return `<a href="#${d.r}">${ic(d)}</a>`;const n=d.say?d.say():0;return `<button type="button" data-a="${d.a}"${d.m?` data-m="${d.m}"`:''} ${(d.sepet&&bos)||(d.bos&&d.bos())?'disabled':''}>${ic(d)}${n?`<u>${n}</u>`:''}</button>`}).join('')}${ADMIN?'<button type="button" class="ek" data-a="dkDuz"><i aria-hidden="true">✏️</i>Düzenle</button>':''}</div>`}
/* Yerinde düzenleme: seçim bütün cihazlar için ortaktır (settings/main.satisDgm), yalnızca sahip/yönetici değiştirir */
const dkYaz=async l=>{if(!ADMIN)return;await put('settings','main',{...clone(SET()),satisDgm:l});schedule()};
A.dkDuz=()=>{if(!ADMIN)return;UI.dk.duz=!UI.dk.duz;schedule()};
A.dkSifir=async()=>{if(await ask('Düğmeler ilk hâline dönsün mü?','İlk hâline dön'))await dkYaz(DKB_ONCE.slice())};
A.dkSec=b=>{if(!ADMIN)return;const i=+b.dataset.i,sec=dkSecili(),su=sec[i],d=DKB_TUM.get(su);
  sheet(d?'“'+d.ad+'” düğmesi':'Düğme ekle',`${d?`<div class="bar" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn s" data-a="dkTasi" data-i="${i}" data-y="-1" ${i?'':'disabled'}>‹ Sola al</button><button type="button" class="btn s" data-a="dkTasi" data-i="${i}" data-y="1" ${i<sec.length-1?'':'disabled'}>Sağa al ›</button><button type="button" class="btn s d" data-a="dkKaldir" data-i="${i}">Kaldır</button></div>`:''}
   <p class="muted">${d?'Yerine gelecek düğmeye dokunun. Ekranda olan birini seçerseniz ikisi yer değiştirir.':'Eklenecek düğmeye dokunun.'}</p>
   ${DKB_KAT.map(([g,l])=>{const t=l.map(([k])=>DKB_TUM.get(k)).filter(x=>dkUygun(x)&&(d||!sec.includes(x.id)));return t.length?`<h3 class="dkGb">${g}</h3><div class="dkIs dkSc">${t.map(x=>`<button type="button" data-a="dkKoy" data-i="${i}" data-id="${x.id}" ${x.id===su?'aria-pressed="true"':''}><i aria-hidden="true">${x.ik}</i>${esc(x.ad)}${sec.includes(x.id)&&x.id!==su?'<small>ekranda</small>':''}</button>`).join('')}</div>`:''}).join('')}`)};
A.dkKoy=async b=>{const l=dkSecili(),i=+b.dataset.i,k=b.dataset.id,j=l.indexOf(k);if(!DKB_TUM.has(k))return;if(j>=0&&i<l.length)l[j]=l[i];else if(j>=0)return closeSheet();l[i]=k;closeSheet();await dkYaz(l)};
A.dkTasi=async b=>{const l=dkSecili(),i=+b.dataset.i,j=i+(+b.dataset.y);if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];await dkYaz(l);A.dkSec({dataset:{i:j}})};
A.dkKaldir=async b=>{const l=dkSecili();l.splice(+b.dataset.i,1);closeSheet();await dkYaz(l)};
window.addEventListener('hashchange',()=>{UI.dk.duz=false});
/* ---------- Yerleşim ---------- */
function dkDuzen(){const v=$('#view');if(!v||route()!=='satis')return;const sq=v.querySelector('#sq'),iki=sq&&sq.closest('.two');if(!iki||iki.dataset.dk)return;iki.dataset.dk='1';
  const sol=iki.firstElementChild,ode=iki.lastElementChild,sepet=v.querySelector('#cartCard'),ara=sq.closest('.card'),sat=ode.querySelector('[data-a=sell]'),top=ode.querySelector('.tot.b');
  ode.classList.add('dkOde');
  if(sat&&top){const t=document.createElement('div');t.className='dkTop';sat.before(t);t.append(top,sat)}
  const masa=dkMasa(),qk=v.querySelector('#qkCard');
  if(masa&&sepet){const sag=document.createElement('div');sag.className='dkSag';ode.before(sag);sag.append(sepet,ode);iki.classList.add('dkIki');
    /* üstteki müşteri, bekleyen satış ve araç satırları sol sütuna: sağ sütun en üstten başlar */
    let once=iki.previousElementSibling;const ust=[];while(once){ust.unshift(once);once=once.previousElementSibling}sol.prepend(...ust);
    const fo=ara.querySelector('[data-a=photo]'),sr=sq.parentElement;ara.classList.add('dkAra');if(fo&&sr){const b=fo.closest('.bar');fo.textContent='📷';fo.title='Fotoğraftan barkod oku';fo.setAttribute('aria-label','Fotoğraftan barkod oku');fo.style.flex='none';sq.after(fo);if(b)b.hidden=true}
    
    const ad=UI.cart.reduce((t,l)=>t+(l.u==='m'?1:l.qty),0);if(ad>(UI.dk.ad||0))UI.dk.sy=0;UI.dk.ad=ad;/* ürün eklenince sepet görünsün */sag.scrollTop=UI.dk.sy||0;sag.addEventListener('scroll',()=>{UI.dk.sy=sag.scrollTop},{passive:true});
    const l=sepet.querySelector('.list'),n=UI.cart.length;if(l){if(n>(UI.dk.cn||0))l.scrollTop=l.scrollHeight;else l.scrollTop=UI.dk.ly||0;l.addEventListener('scroll',()=>{UI.dk.ly=l.scrollTop},{passive:true})}UI.dk.cn=n}
  if(qk&&qk.parentElement===sol){qk.insertAdjacentHTML('beforebegin',dkIslem());const t=qk.querySelector('.qkt');if(t){t.scrollLeft=UI.dk.tx||0;t.addEventListener('scroll',()=>{UI.dk.tx=t.scrollLeft},{passive:true})}}
  else if(ara)ara.insertAdjacentHTML('afterend',dkIslem())}
const render79=render;render=function(...a){const r=render79.apply(this,a);try{document.body.classList.toggle('dkVar',route()==='satis'&&dkMasa());dkDuzen()}catch(e){console.error('MARİFA satış düzeni',e)}return r};
window.matchMedia('(min-width:1100px)').addEventListener?.('change',()=>{if(route()==='satis')schedule()});
