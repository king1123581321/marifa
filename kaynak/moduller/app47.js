/* ================= Modül 64 — Piyasa araştırması (toplu; yalnızca sahip/yönetici) =================
   Modül 59'un tek ürün araştırmasını (pzAra → piyasa koleksiyonu, ADMIN_C) bütün ürünlere yayar:
   - "Tümünü araştır": araştırılmamış ya da 30 günden eski ürünleri sırayla (aynı anda 2) internette arar; durdurulabilir,
     sayfa kapanırsa kaldığı yerden sürer (araştırılmış olanlar atlanır).
   - "Arka planda güncel tut" (SET().piyasaArka): uygulama açıkken dakikada bir ürün araştırılır.
   - Liste: Pahalı / Ucuz / Araştırılmadı / Bulunamadı süzgeçleri; yeni fiyat kuralı (piyasa medyanı, ,90 önerisi,
     medyan 10 TL'ye yukarı); maliyetin altına düşen fiyat seçilemez.
   - "Seçilenleri güncelle": mağaza (+ varsa site) fiyatı; tek pricelog kaydı (toplu geri alınabilir) + audit; ürün başına piyasa.geri.
   Tutarlar kuruş (tam sayı). Personel bu ekranı ve sonuçları görmez (piyasa ADMIN_C, maliyet costs ADMIN_C). Önek: PT*. */
R.piyasa='Piyasa';
BL_EK.push({r:'piyasa',t:'Piyasa araştırması',d:'Bütün ürünlerin internet fiyatı, toplu güncelleme',admin:true});
BL_BOLUM.push(['piyasa','Piyasa araştırması','urun',1]);
const PT_ESKI=30*864e5,PT_HATA=7*864e5;
const PT={on:false,dur:false,top:0,bit:0,hata:0,sira:[]};
UI.ptSuz=UI.ptSuz||'hepsi';UI.ptKural=UI.ptKural||'on10';UI.ptSec=UI.ptSec||new Set();
const ptZ=id=>S.piyasa&&S.piyasa[id];
const ptEski=id=>{const z=ptZ(id);if(!z||!z.at)return true;const y=Date.now()-new Date(z.at).getTime();return z.n?y>PT_ESKI:y>PT_HATA};
const ptAday=()=>vals('products').filter(p=>p.name&&!p.svc&&p.priceK>0&&ptEski(p.id)).map(p=>p.id);
/** Kurala göre önerilen yeni fiyat (kuruş, tam sayı) */
function ptYeni(id){const z=ptZ(id);if(!z||!z.n||!z.medyanK)return 0;const m=z.medyanK|0;
  if(UI.ptKural==='on')return z.onerilenK|0||m;if(UI.ptKural==='on10')return Math.ceil(m/1000)*1000;return m}
const ptMal=id=>(S.costs&&S.costs[id]&&S.costs[id].costK)|0;
function ptDurum(p){const z=ptZ(p.id);if(!z)return 'yok';if(!z.n)return 'bos';const f=pzFark(p.priceK,z.medyanK);return f>10?'pahali':f<-10?'ucuz':'uygun'}

/* ---------- Sırayla araştırma ---------- */
async function ptCalis(){if(PT.on||!ADMIN)return;if(!(await pzHazir()))return toast(ONL()?'İnternette fiyat araştırması için Ayarlar › Yapay zekâ’ya Anthropic anahtarı girin.':'İnternette arama bu kurulumda kullanılamıyor.',1);
  PT.sira=ptAday();if(!PT.sira.length)return toast('Bütün ürünler son 30 günde araştırılmış.');
  PT.on=true;PT.dur=false;PT.top=PT.sira.length;PT.bit=0;PT.hata=0;ptIlerle();audit('Toplu piyasa araştırması başladı',PT.top+' ürün');
  const tekrar={},bas=[],sinir=async()=>{for(;;){const t=Date.now();while(bas.length&&t-bas[0]>61e3)bas.shift();if(bas.length<5||PT.dur){bas.push(t);return}await new Promise(r=>setTimeout(r,1000))}}; // sunucu: kişi başı dakikada 6 araştırma
  const isci=async()=>{while(!PT.dur&&PT.sira.length){const id=PT.sira.shift();if(!S.products[id])continue;await sinir();if(PT.dur)break;let z=null;try{z=await pzAra(id,true)}catch(e){}if(!z&&!ptZ(id)&&(tekrar[id]=(tekrar[id]||0)+1)<=3){PT.sira.push(id);await new Promise(r=>setTimeout(r,20e3));continue} // çok sık / bağlantı hatası: biraz bekleyip yeniden dene
    if(!z)PT.hata++;PT.bit++;ptIlerle()}};
  await Promise.all([isci(),isci()]);const dur=PT.dur;PT.on=false;PT.dur=false;ptIlerle();schedule();
  toast(dur?'Araştırma durduruldu · '+PT.bit+' ürün bitti':'Piyasa araştırması bitti · '+PT.bit+' ürün'+(PT.hata?' · '+PT.hata+' üründe fiyat bulunamadı':''))}
function ptIlerle(){const e=$('#ptIlerle');if(!e)return;e.hidden=!PT.on;if(PT.on){const y=PT.top?Math.round(PT.bit*100/PT.top):0;e.querySelector('.t').textContent=`Araştırılıyor ${PT.bit}/${PT.top}${PT.dur?' · durduruluyor…':''}`;e.querySelector('i').style.width=y+'%'}
  const b=$('#view [data-a=ptBasla]');if(b)b.hidden=PT.on;const d=$('#view [data-a=ptDur]');if(d)d.hidden=!PT.on}
A.ptBasla=async()=>{const n=ptAday().length;if(!n)return toast('Bütün ürünler son 30 günde araştırılmış.');
  if(!(await ask(`${n} ürün internette araştırılacak. Ürün başına 30–90 saniye sürer (aynı anda 2 ürün). Bu sırada uygulama açık kalmalı; kapanırsa kaldığı yerden devam edersiniz.${ONL()?' Her araştırma Anthropic hesabınızdan küçük bir ücret düşer.':' Araştırma Claude kullanım hakkınızdan düşer.'}`,'Tümünü araştır')))return;ptCalis()};
A.ptDur=()=>{PT.dur=true;ptIlerle()};
/* Arka planda: uygulama açıkken dakikada bir ürün */
let ptArkaMesgul=false;
setInterval(async()=>{if(MODE==='wait'||!ADMIN||!SET().piyasaArka||PT.on||ptArkaMesgul||document.hidden)return;const id=ptAday()[0];if(!id)return;
  ptArkaMesgul=true;try{if(await pzHazir())await pzAra(id,true)}catch(e){}finally{ptArkaMesgul=false}},60e3);
A.ptArka=()=>{if(!ADMIN)return;const m=clone(SET());m.piyasaArka=!m.piyasaArka;put('settings','main',m).then(()=>{audit('Piyasa arka plan araştırması',m.piyasaArka?'açıldı':'kapandı');toast(m.piyasaArka?'Uygulama açıkken fiyatlar arka planda güncel tutulacak':'Arka plan araştırması kapandı');schedule()})};

/* ---------- Ekran ---------- */
(()=>{const st=document.createElement('style');st.textContent=`
#view .ptAlt[hidden],#view [data-a^=pt][hidden],#ptIlerle[hidden]{display:none!important}
.ptBar{height:6px;border-radius:3px;background:var(--fill);overflow:hidden;margin-top:8px}.ptBar i{display:block;height:100%;background:var(--blue);transition:width .4s}
.ptSat{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}.ptSat:last-child{border-bottom:0}
.ptChk{flex:none;width:28px;height:28px;border-radius:8px;border:2px solid var(--line);background:none;cursor:pointer;display:grid;place-items:center;font-size:16px;color:#fff;padding:0}
.ptChk[aria-pressed=true]{background:var(--blue);border-color:var(--blue)}.ptChk[aria-pressed=true]::after{content:"✓"}.ptChk:disabled{opacity:.35;cursor:not-allowed}
.ptSat .m{flex:1;min-width:0;cursor:pointer}.ptSat .t{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ptSat .d{font-size:13px;color:var(--sub)}
.ptSat .k{text-align:right;flex:none}.ptSat .k b{display:block;font-size:15px}
.ptAlt{position:sticky;bottom:calc(64px + env(safe-area-inset-bottom));z-index:5;display:flex;gap:10px;align-items:center;padding:10px 12px;margin-top:12px;border-radius:16px;background:var(--glass);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--line);box-shadow:0 6px 24px rgba(0,0,0,.12)}
@media(min-width:821px){.ptAlt{bottom:12px}}`;document.head.appendChild(st)})();
V.piyasa=()=>{if(!ADMIN)return '<div class="card"><p class="empty">Bu bölüm yalnızca sahip ve yöneticiye açıktır.</p></div>';
  const ps=vals('products').filter(p=>p.name&&!p.svc&&p.priceK>0).sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  const say={hepsi:ps.length,pahali:0,ucuz:0,uygun:0,yok:0,bos:0};ps.forEach(p=>say[ptDurum(p)]++);const aday=ptAday().length;
  const S_=UI.ptSuz,xs=ps.filter(p=>S_==='hepsi'||ptDurum(p)===S_);
  for(const id of [...UI.ptSec])if(!S.products[id]||!ptSecilir(id))UI.ptSec.delete(id);
  const sec=UI.ptSec;
  return `<div class="card"><h2>Piyasa araştırması</h2><p class="muted" style="margin-top:0">Yapay zekâ ürünlerinizi internetteki mağazalarda arar ve piyasa fiyatını çıkarır. Sonuçları yalnızca sahip ve yönetici görür. Seçtiğiniz ürünlerin fiyatını tek seferde güncelleyebilirsiniz.</p>
   <div class="row" style="padding:6px 0"><div class="m"><div class="t">${ps.length-say.yok} / ${ps.length} ürün araştırıldı</div><div class="d">${aday?aday+' ürün araştırılmayı bekliyor (yeni ya da 30 günden eski)':'Hepsi güncel'}</div></div></div>
   <div id="ptIlerle" ${PT.on?'':'hidden'}><div class="t" style="font-size:14px;font-weight:600"></div><div class="ptBar"><i style="width:0"></i></div></div>
   <div class="acts" style="margin-top:10px"><button type="button" class="btn p" data-a="ptBasla" ${PT.on?'hidden':''} ${aday?'':'disabled'}>🔎 Tümünü araştır${aday?' ('+aday+')':''}</button><button type="button" class="btn" data-a="ptDur" ${PT.on?'':'hidden'}>Durdur</button></div>
   <label class="row" style="cursor:pointer;margin-top:6px"><div class="m"><div class="t" style="font-weight:500">Arka planda güncel tut</div><div class="d">Uygulama açıkken dakikada bir ürün araştırılır; her ürün 30 günde bir yenilenir</div></div><button type="button" class="ptChk" data-a="ptArka" aria-pressed="${!!SET().piyasaArka}" aria-label="Arka planda güncel tut"></button></label></div>
   <div class="card" style="margin-top:14px"><div class="blSuz" role="group" aria-label="Süzgeç">${[['hepsi','Hepsi'],['pahali','Pahalı'],['ucuz','Ucuz'],['uygun','Uygun'],['yok','Araştırılmadı'],['bos','Bulunamadı']].map(([k,t])=>`<button type="button" data-a="ptSuz" data-v="${k}" aria-pressed="${S_===k}">${t} (${say[k]})</button>`).join('')}</div>
   <div class="field"><span>Yeni fiyat</span>${SEG('ptKural',[['on10','Piyasa, 10 TL’ye yukarı'],['medyan','Piyasa medyanı'],['on',',90 önerisi']],UI.ptKural,1)}</div>
   <div class="acts" style="margin:4px 0 6px"><button type="button" class="btn s" data-a="ptHepsiSec">Listedekileri seç</button><button type="button" class="btn s" data-a="ptTemizle">Seçimi temizle</button></div>
   <div>${xs.map(p=>ptSatir(p)).join('')||'<p class="empty">Bu süzgeçte ürün yok.</p>'}</div></div>
   <div class="ptAlt" ${sec.size?'':'hidden'}><div style="flex:1"><b id="ptSay">${sec.size}</b> ürün seçili<div class="muted" id="ptOzet" style="font-size:13px">${ptOzet()}</div></div><button type="button" class="btn p" data-a="ptUygula">Seçilenleri güncelle</button></div>`};
function ptSecilir(id){const p=S.products[id],y=ptYeni(id);return !!(p&&y>0&&y!==p.priceK&&!(ptMal(id)&&y<ptMal(id)))}
function ptSatir(p){const z=ptZ(p.id),d=ptDurum(p),y=ptYeni(p.id),mal=ptMal(p.id),alt=mal&&y&&y<mal,ok=ptSecilir(p.id),yap=PZ_IS.has(p.id);
  const f=z&&z.n?pzFark(p.priceK,z.medyanK):0,rozet=d==='yok'?B('Araştırılmadı',''):d==='bos'?B('Bulunamadı','b-warn'):B((f>0?'+':'')+f+'%',f>10?'b-bad':f<-10?'b-warn':'b-ok');
  return `<div class="ptSat"><button type="button" class="ptChk" data-a="ptSec" data-id="${esc(p.id)}" aria-pressed="${UI.ptSec.has(p.id)}" aria-label="${esc(p.name)} seç" ${ok?'':'disabled'}></button>
   <div class="m" data-a="pzAc" data-id="${esc(p.id)}" role="button" tabindex="0"><div class="t">${esc(p.name)}</div><div class="d">${yap?'🔎 araştırılıyor…':z&&z.n?`Siz ${TL(p.priceK)} · piyasa ${TL(z.medyanK)} · ${z.n} satıcı`:`Siz ${TL(p.priceK)}${z&&z.at?' · '+esc(onZ(z.at).slice(0,10)):''}`}${alt?' · <b style="color:var(--red)">maliyetin altında</b>':''}</div></div>
   <div class="k">${rozet}${ok?`<b class="num">→ ${TL(y)}</b>`:''}</div></div>`}
function ptOzet(){let art=0,az=0;for(const id of UI.ptSec){const p=S.products[id];if(!p)continue;const y=ptYeni(id);if(y>p.priceK)art++;else az++}return [art?art+' zam':'',az?az+' indirim':''].filter(Boolean).join(' · ')}
function ptAltCiz(){const a=$('#view .ptAlt');if(!a)return;a.hidden=!UI.ptSec.size;$('#ptSay').textContent=UI.ptSec.size;$('#ptOzet').textContent=ptOzet()}
A.ptSuz=b=>{UI.ptSuz=b.dataset.v;schedule()};
A.ptSec=b=>{const id=b.dataset.id;if(!ptSecilir(id))return;if(UI.ptSec.has(id))UI.ptSec.delete(id);else UI.ptSec.add(id);b.setAttribute('aria-pressed',UI.ptSec.has(id));ptAltCiz()};
A.ptHepsiSec=()=>{document.querySelectorAll('#view .ptChk[data-a=ptSec]:not(:disabled)').forEach(b=>{UI.ptSec.add(b.dataset.id);b.setAttribute('aria-pressed','true')});ptAltCiz()};
A.ptTemizle=()=>{UI.ptSec.clear();schedule()};
// Kural (SEG) değişince seçim yeniden denetlenir
const seg64=A.seg;A.seg=b=>{if(b&&b.dataset.k==='ptKural'){UI.ptKural=b.dataset.v;schedule();return}return seg64(b)};
A.ptUygula=async()=>{if(!ADMIN)return;const ids=[...UI.ptSec].filter(ptSecilir);if(!ids.length)return toast('Güncellenecek ürün yok.',1);
  const art=ids.filter(id=>ptYeni(id)>S.products[id].priceK).length,site=ids.filter(id=>S.products[id].webPriceK>0).length;
  if(!(await ask(`${ids.length} ürünün fiyatı değişecek (${art} zam, ${ids.length-art} indirim).${site?' '+site+' ürünün site fiyatı da değişir; Trendyol bağlıysa sonraki eşitlemede güncellenir.':''}\nDeğişiklik denetim kaydına yazılır ve Toplu fiyat geçmişinden geri alınabilir.`,'Seçilenleri güncelle')))return;
  const prev={},next={};let n=0;const btn=$('#view [data-a=ptUygula]');
  for(const id of ids){const p=S.products[id],y=ptYeni(id);if(!p||!(y>0)||!Number.isInteger(y))continue;if(btn)btn.textContent=`Güncelleniyor ${n+1}/${ids.length}`;
    const x=clone(p);delete x.id;const eskiK=p.priceK,eskiW=p.webPriceK||0;x.priceK=y;if(eskiW>0)x.webPriceK=y;
    if(!(await put('products',id,x)))break;prev[id]=eskiK;next[id]=y;n++;
    const z=clone(S.piyasa[id]||{});delete z.id;z.geri={eskiK,eskiW,yeniK:y,at:nowISO()};await put('piyasa',id,z)}
  if(n){await put('pricelog',rid(),{at:nowISO(),by:SELLER||'',filter:{kw:'Toplu piyasa fiyatı'},type:'piyasa',val:0,rnd:0,prev,next,n});
    audit('Toplu piyasa fiyatı uygulandı',n+' ürün · kural '+UI.ptKural);if(ONL())window.MARIFA_LOCAL.call('/api/trendyol/simdi',{}).catch(()=>{})}
  UI.ptSec.clear();schedule();toast(n===ids.length?n+' ürünün fiyatı güncellendi':n+'/'+ids.length+' ürün güncellendi; kalanlar için yeniden deneyin',n!==ids.length)};
/* Ürünler ekranından ve Ayarlar kartından kısayol */
const ayar64=V.ayarlar;V.ayarlar=()=>{const h=ayar64();return ADMIN?h.replace('data-a="pzListe">Liste</button>','data-a="pzListe">Liste</button><a class="btn s" href="#piyasa">Toplu araştırma</a>'):h};
if(typeof BL_EKLE!=='undefined')BL_EKLE.push(['ptGit','Piyasa araştırması','Bütün ürünlerin internet fiyatı, toplu güncelleme']);
A.ptGit=()=>{closeSheet();location.hash='#piyasa'};
