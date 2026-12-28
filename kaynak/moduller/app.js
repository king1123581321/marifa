const $=s=>document.querySelector(s);
const CATS=['Ev Tekstili','Züccaciye','Bebe Giyim','Diğer'];
const COLS=['products','costs','customers','orders','adj','dowry','cash','settings','rolls','parca','alerts','invoices','smap','curtain','presets','photos'];
const S={};COLS.forEach(c=>S[c]={});
const LS='marifa.v1',TAB=Math.random().toString(36).slice(2);
let DB=null,DL=null,SM=null,SMI=false,MODE='wait',ADMIN=false,fresh=new Set();
const UI={cart:[],cid:'',pay:'cash',down:'',downM:'cash',n:6,nn:'',rate:'',first:'',disc:'',later:false,dowry:'',curtain:'',sq:'',q:{},seg:{vade:'late',cust:'open'},cust:null,dw:null,kd:'',scan:{mode:'count',lines:[]}};
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o??null));
const nowISO=()=>new Date().toISOString();
const vals=c=>Object.entries(S[c]||{}).map(([id,v])=>({id,...v}));
const SET=()=>S.settings.main||{};
const MODS=()=>({ocr:1,price:1,fabric:1,alarm:1,curtain:1,efat:1,mtm:1,vision:1,gate:1,...(SET().mods||{})});
const PR=()=>({m:{'Ev Tekstili':45,'Züccaciye':35,'Bebe Giyim':50,'Diğer':40},end:'90',min:20,...(SET().price||{})});
const FAB=()=>({th:150,disc:30,...(SET().fab||{})});
const CUR=()=>({ust:5,etek:10,yan:5,dikis:3,sew:15000,...(SET().cur||{})});
const KDV=c=>{const k=SET().kdv||{};return k[c]!=null?k[c]:20};
const U=p=>p&&p.unit==='metre'?'m':'a';
const lineAmt=l=>amt(l.priceK,l.qty,l.u);

/* ---------- Depolama ---------- */
function lsLoad(){try{const o=JSON.parse(localStorage.getItem(LS)||'null');if(o)COLS.forEach(c=>{const m=o[c]||{};Object.keys(m).forEach(k=>{if(k==='undefined')delete m[k];else m[k]={...m[k],id:k}});S[c]=m})}catch(e){}}
function lsSave(){try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}}
function errMsg(e){const c=e&&e.code;return c==='quota_exceeded'?'Depolama sınırı doldu.':c==='invalid_argument'||c==='permission-denied'?'Bu işlem için yetkiniz yok.':c==='resource_exhausted'?'Çok hızlı işlem yapıldı, biraz bekleyip tekrar deneyin.':'Kaydedilemedi, bağlantıyı kontrol edin.'}
async function put(c,id,o){
  if(!id||id==='undefined'){toast('Kayıt kimliği eksik; işlem yapılmadı.',1);return false}
  S[c]={...S[c],[id]:{...o,id}};schedule();
  if(MODE==='db'){try{await DB.doc(c+'/'+id).set(o)}catch(e){if(e&&/unavailable|resource-exhausted|deadline|aborted|rate/i.test(String(e.code||e.message||''))){await new Promise(r=>setTimeout(r,800+Math.random()*800));try{await DB.doc(c+'/'+id).set(o);return true}catch(e2){e=e2}}toast(errMsg(e),1);return false}}
  else lsSave();
  return true;
}
async function del(c,id){const o={...S[c]};delete o[id];S[c]=o;schedule();if(MODE==='db'){try{await DB.doc(c+'/'+id).delete()}catch(e){toast(errMsg(e),1)}}else lsSave()}
function syncUI(){const el=$('#sync');el.className=MODE==='db'&&fresh.size>=COLS.length-1?'on':'';el.lastElementChild.textContent=MODE==='db'?(fresh.size>=COLS.length-1?'Bulut':'Eşitleniyor'):MODE==='local'?'Bu cihaz':'Bağlanıyor'}
function note(t){const n=$('#note');n.textContent=t||'';n.classList.toggle('show',!!t)}
function startLocal(){if(MODE!=='wait')return;MODE='local';ADMIN=true;lsLoad();note('Bu görünümde bulut kaydı yok. Veriler yalnızca bu tarayıcıda saklanır; düzenli yedek alın.');syncUI();schedule()}
async function boot(){
  const C=window.claude;
  if(!C||!C.use){startLocal();return}
  const t=setTimeout(startLocal,15000);
  let db=null;try{db=await C.use('db')}catch(e){}
  if(MODE!=='wait')return;
  clearTimeout(t);
  if(!db){startLocal();return}
  DB=db;MODE='db';syncUI();
  try{const u=await C.use('user');ADMIN=u?!!(await u.canEdit()):false}catch(e){ADMIN=false}
  try{DL=await C.use('downloads')}catch(e){DL=null}
  try{SM=await C.use('sample');if(SM){const lm=await SM.limits().catch(()=>null);SMI=!!(lm&&lm.images)}}catch(e){SM=null}
  const lt=setTimeout(()=>{if(fresh.size<COLS.length-1)note('Veriye henüz ulaşılamıyor; gösterilen bilgiler güncel olmayabilir.')},10000);
  COLS.forEach(c=>{try{DB.collection(c).onSnapshot(s=>{const o={};s.docs.forEach(d=>{if(d.id!=='undefined')o[d.id]={...d.data(),id:d.id}});S[c]=o;if(!s.metadata.fromCache){fresh.add(c);if(fresh.size>=COLS.length-1){clearTimeout(lt);note('')}}syncUI();schedule()},e=>{fresh.add(c);if(c!=='costs')note('Bazı veriler okunamadı ('+(e&&e.code)+').');syncUI();schedule()})}catch(e){}});
  schedule();
}
let loaded=()=>MODE==='local'||(MODE==='db'&&['products','orders','customers'].every(c=>fresh.has(c)));

/* ---------- Hesaplar ---------- */
let memo=null;
function calc(){
  if(memo)return memo;
  const st={},res={};
  for(const [id,p] of Object.entries(S.products))st[id]=p.stock0||0;
  for(const a of Object.values(S.adj))if(a.pid in st)st[a.pid]+=a.qty||0;
  for(const o of Object.values(S.orders))if(o.status!=='cancel')for(const l of o.lines||[])if(l.pid in st)st[l.pid]-=(l.qty-(l.ret||0));
  for(const d of Object.values(S.dowry))for(const it of d.items||[])if(it.st==='rez'&&it.pid in st){st[it.pid]-=it.qty;res[it.pid]=(res[it.pid]||0)+it.qty}
  // Toptan satış rezervi: onaylı/kısmi sevkte henüz sevk edilmemiş miktar (sevk edilen kısım adj ile düşer). server/stok.js ile aynı kural.
  for(const w of Object.values(S.wh_orders||{}))if(w&&w.tip!=='iade'&&(w.durum==='onayli'||w.durum==='kismi_sevk'))for(const l of w.lines||[]){const k=(l.qty||0)-(l.sevk||0);if(k>0&&l.pid in st){st[l.pid]-=k;res[l.pid]=(res[l.pid]||0)+k}}
  for(const o of Object.values(S.online||{}))if(o&&o.tip==='ayirt'&&(typeof UI==='undefined'||!UI||o.id!==UI.ayirtId)&&(o.durum==='yeni'||o.durum==='hazirlaniyor'||o.durum==='hazir'))for(const l of o.satirlar||[])if(l.pid in st&&l.q>0){st[l.pid]-=l.q;res[l.pid]=(res[l.pid]||0)+l.q}
  const bal={},late={};
  for(const o of Object.values(S.orders)){if(o.status==='cancel'||o.type!=='inst')continue;const b=obal(o);bal[o.cid]=(bal[o.cid]||0)+b;const l=lateAmt(o);if(l)late[o.cid]=(late[o.cid]||0)+l}
  return memo={st,res,bal,late};
}
const obal=o=>o.type==='inst'?(o.inst||[]).reduce((a,i)=>a+i.amt-i.paid,0):0;
const lateAmt=o=>(o.inst||[]).filter(i=>i.due<today()&&i.paid<i.amt).reduce((a,i)=>a+i.amt-i.paid,0);
function iStat(i){const t=today();if(i.off)return['Mahsup','b-blue'];if(i.paid>=i.amt)return['Ödendi','b-ok'];if(i.due<t)return['Gecikti','b-bad'];if(i.due===t)return['Bugün','b-warn'];if(i.paid>0)return['Kısmi','b-warn'];if(i.due<=addDays(t,7))return['Yaklaşıyor','b-warn'];return['Bekliyor','']}
function delStat(o){const need=(o.lines||[]).reduce((a,l)=>a+l.qty-(l.ret||0),0),got=(o.lines||[]).reduce((a,l)=>a+Math.min(l.del||0,l.qty-(l.ret||0)),0);if(o.status==='cancel')return['İptal','b-bad'];if(need===0)return['İade edildi','b-blue'];if(got>=need)return['Teslim edildi','b-ok'];if(got>0)return['Kısmi teslim','b-warn'];return['Teslim bekliyor','b-warn']}
const cname=id=>S.customers[id]?.name||'Perakende müşteri';
const pvar=p=>[p.vno?'Var. '+p.vno:'',p.color,p.size].filter(Boolean).join(' · ');
/* Ana barkod (bc) önce; yoksa ürünün ek kodları (tedarikçi etiketi, eski barkod: p.kodlar) ve pazaryeri barkodu (tyBc) */
const bcNorm=x=>String(x??'').trim().replace(/\s+/g,'').toLocaleUpperCase('tr');
const byBC=bc=>{const e=Object.entries(S.products);const k=bcNorm(bc);if(!k)return undefined;return e.find(([,p])=>p.bc===bc)||e.find(([,p])=>bcNorm(p.bc)===k)||e.find(([,p])=>Array.isArray(p.kodlar)&&p.kodlar.some(c=>bcNorm(c)===k))||e.find(([,p])=>p.tyBc&&bcNorm(p.tyBc)===k)};
const kodlarAl=t=>[...new Set(String(t||'').split(/[,;\n]+/).map(x=>x.trim().replace(/\s+/g,'')).filter(x=>/^[\x21-\x7e]{3,40}$/.test(x)))].slice(0,10);
const parcaBC=bc=>Object.entries(S.parca).find(([,x])=>x.bc===bc&&x.st==='stok');
const bcUsed=bc=>byBC(bc)||Object.values(S.parca).some(x=>x.bc===bc)||Object.values(S.rolls).some(x=>x.bc===bc);
function newEAN(){for(let k=0;k<50;k++){let d='2'+String(Date.now()%1e6).padStart(6,'0')+String(Math.floor(Math.random()*1e5)).padStart(5,'0');d+=eanCheck(d);if(!bcUsed(d))return d}}
function costOf(pid){return S.costs[pid]?.costK}
function netLine(o,l,q){const g=amt(l.priceK,q,l.u);return o.subK?Math.round(g*o.totalK/o.subK):g}
const wa=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('0'))d=d.slice(1);if(d.length===10)d='90'+d;return d.length>=11?d:''};
const waLink=(p,t)=>{const d=wa(p);return d?'https://wa.me/'+d+'?text='+encodeURIComponent(t):''};

/* ---------- Görünüm ---------- */
const R={ozet:'Özet',satis:'Satış',musteriler:'Müşteriler',vade:'Vade takip',urunler:'Ürünler',ceyiz:'Çeyiz',kasa:'Kasa',ayarlar:'Ayarlar'};
const route=()=>{const h=location.hash.slice(1);return R[h]?h:'ozet'};
let pend=0;
function schedule(){memo=null;if(pend)return;pend=requestAnimationFrame(()=>{pend=0;render()})}
function render(){
  memo=null;const r=route(),v=$('#view');
  const a=document.activeElement,fid=a&&v.contains(a)&&a.id?a.id:null,sel=fid&&a.selectionStart!=null?[a.selectionStart,a.selectionEnd]:null;
  $('#title').textContent=r==='musteriler'&&UI.cust&&S.customers[UI.cust]?S.customers[UI.cust].name:r==='ceyiz'&&UI.dw&&S.dowry[UI.dw]?'Çeyiz listesi':R[r];
  document.querySelectorAll('#nav a').forEach(x=>x.toggleAttribute('aria-current',x.dataset.r===r));
  $('#shopName').textContent=SET().name||'Mağaza paneli';
  $('#role').textContent=MODE==='wait'?'':ADMIN?'Yönetici görünümü':'Personel görünümü';
  if(MODE==='wait'){v.innerHTML='<div class="card"><p class="empty">Veriler yükleniyor…</p></div>';return}
  v.innerHTML=V[r]();
  if(fid){const e=document.getElementById(fid);if(e){e.focus({preventScroll:true});if(sel&&e.setSelectionRange)try{e.setSelectionRange(sel[0],sel[1])}catch(x){}}}
}
const SRCH=(id,val,ph)=>`<label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="${id}" data-q="${id}" type="search" value="${esc(val||'')}" placeholder="${esc(ph)}" autocomplete="off" aria-label="${esc(ph)}"></label>`;
const SEG=(key,opts,cur,w)=>`<div class="seg${w?' w':''}" role="group">${opts.map(([v,l])=>`<button type="button" data-a="seg" data-k="${key}" data-v="${v}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')}</div>`;
const B=(t,c)=>`<span class="badge ${c||''}">${esc(t)}</span>`;
const match=(q,...xs)=>{q=(q||'').toLocaleLowerCase('tr').trim();return !q||xs.some(x=>String(x||'').toLocaleLowerCase('tr').includes(q))};

const V={};
V.ozet=()=>{
  const t=today(),c=calc(),os=vals('orders').filter(o=>o.status!=='cancel');
  const sales=os.filter(o=>o.date===t).reduce((a,o)=>a+o.totalK,0),cnt=os.filter(o=>o.date===t).length;
  let coll=0;os.forEach(o=>(o.pays||[]).forEach(p=>{if(p.date===t&&p.amt>0)coll+=p.amt}));
  const cash=cashDay(t);
  const insts=[];os.filter(o=>o.type==='inst').forEach(o=>(o.inst||[]).forEach(i=>{if(!i.off&&i.paid<i.amt)insts.push({o,i})}));
  const late=insts.filter(x=>x.i.due<t),soon=insts.filter(x=>x.i.due>=t&&x.i.due<=addDays(t,7));
  const lateK=late.reduce((a,x)=>a+x.i.amt-x.i.paid,0),soonK=soon.reduce((a,x)=>a+x.i.amt-x.i.paid,0);
  const low=vals('products').filter(p=>(c.st[p.id]??0)<=(p.min||0)).slice(0,8);
  let prof='';
  if(ADMIN){const m=t.slice(0,7);let pr=0,rev=0,miss=0;os.filter(o=>o.date.slice(0,7)===m).forEach(o=>{const sn=S.costs['o-'+o.id];o.lines.forEach((l,k)=>{const q=l.qty-(l.ret||0);if(!q)return;const n=netLine(o,l,q);rev+=n;const ck=sn?.c?.[k]??costOf(l.pid);if(ck==null)miss++;else pr+=n-amt(ck,q,l.u)})});
    prof=`<div class="card kpi"><div class="l">Bu ay brüt kâr</div><div class="v num">${TL(pr)}</div><div class="s">Ciro ${TL(rev)}${rev?' · marj %'+Math.round(pr*100/rev):''}${miss?' · '+miss+' kalemde maliyet yok':''}</div></div>`}
  const recent=os.sort((a,b)=>b.at<a.at?-1:1).slice(0,6);
  return `${!os.length&&!vals('products').length&&loaded()?`<div class="card"><h2>MARİFA'ya hoş geldiniz</h2><p class="muted">Başlamak için ürünlerinizi ekleyin ya da sistemi örnek verilerle deneyin.</p><div class="acts" style="margin-top:12px"><a class="btn p" href="#urunler">Ürün ekle</a><button class="btn" data-a="sample">Örnek verilerle dene</button></div></div>`:''}
  <div class="grid">
   <div class="card kpi hero"><div class="l">Bugünkü satış</div><div class="v num">${TL(sales)}</div><div class="s">${cnt} sipariş</div></div>
   <div class="card kpi"><div class="l">Bugünkü tahsilat</div><div class="v num">${TL(coll)}</div><div class="s">Kasada beklenen nakit ${TL(cash.exp)}</div></div>
   <a class="card kpi" href="#vade" data-a="seg" data-k="vade" data-v="late" style="color:inherit"><div class="l">Geciken taksit</div><div class="v num" style="color:${late.length?'var(--red)':'inherit'}">${TL(lateK)}</div><div class="s">${late.length} taksit</div></a>
   <a class="card kpi" href="#vade" data-a="seg" data-k="vade" data-v="week" style="color:inherit"><div class="l">7 gün içinde vadesi gelen</div><div class="v num">${TL(soonK)}</div><div class="s">${soon.length} taksit</div></a>
  </div>
  ${prof?`<div style="margin-top:16px">${prof}</div>`:''}
  <div class="two" style="margin-top:16px">
   <div class="card"><h2>Son satışlar <a class="r" href="#satis">Yeni satış</a></h2><div class="list">${recent.map(o=>`<button class="row" data-a="order" data-id="${esc(o.id)}"><div class="m"><div class="t">${esc(cname(o.cid))}</div><div class="d">${esc(o.id)} · ${fD(o.date)} · ${o.type==='inst'?'Taksitli':o.type==='card'?'Kart':'Nakit'}</div></div><div class="k num">${TL(o.totalK)}</div></button>`).join('')||'<p class="empty">Henüz satış yok.</p>'}</div></div>
   <div class="card"><h2>Kritik stok <a class="r" href="#urunler">Ürünler</a></h2><div class="list">${low.map(p=>`<button class="row" data-a="prod" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))}</div></div>${B(fq(c.st[p.id]??0,U(p)),(c.st[p.id]??0)<=0?'b-bad':'b-warn')}</button>`).join('')||'<p class="empty">Stoklar yeterli.</p>'}</div></div>
  </div>`;
};

/* ---- Satış ---- */
V.satis=()=>{
  const c=calc(),q=UI.sq.trim();
  const res=q?vals('products').filter(p=>match(q,p.name,p.bc,p.color,p.size,p.cat,p.vno)).slice(0,8):[];
  const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.max(0,parseTL(UI.disc)||0),tot=Math.max(0,sub-disc);
  const cu=S.customers[UI.cid];
  let instH='',pl=null;
  if(UI.pay==='inst'){
    const n=UI.n==='x'?Math.max(1,Math.min(36,parseInt(UI.nn)||0)):UI.n,down=Math.max(0,parseTL(UI.down)||0),rb=rateBps();
    if(!UI.first)UI.first=addMonths(today(),1,+today().slice(8));
    if(n>0&&down<=tot&&tot>0)pl=plan(tot,down,n,rb,UI.first);
    instH=`<div class="cols" style="margin-top:14px"><label class="field"><span>Peşinat</span><input id="down" data-u="down" inputmode="decimal" placeholder="0,00" value="${esc(UI.down)}"></label><label class="field"><span>İlk vade</span><input id="first" data-u="first" type="date" value="${esc(UI.first)}"></label></div>
    ${down>0?`<div class="field"><span>Peşinat ödeme şekli</span>${SEG('downM',[['cash','Nakit'],['card','Kart']],UI.downM,1)}</div>`:''}
    <div class="field"><span>Taksit sayısı</span>${SEG('n',[[3,'3 ay'],[6,'6 ay'],[9,'9 ay'],[12,'12 ay'],['x','Özel']],UI.n,1)}</div>
    ${UI.n==='x'?`<label class="field"><span>Ay sayısı (1–36)</span><input id="nn" data-u="nn" inputmode="numeric" value="${esc(UI.nn)}"></label>`:''}
    <label class="field"><span>Vade farkı (%)${ADMIN?'':' · yönetici belirler'}</span><input id="rate" data-u="rate" inputmode="decimal" value="${esc(UI.rate!==''?UI.rate:String((SET().rateBps||0)/100).replace('.',','))}" ${ADMIN?'':'readonly'}></label>
    ${down>tot?'<p class="muted" style="color:var(--red)">Peşinat toplam tutardan büyük olamaz.</p>':''}
    ${pl?`<div class="card" style="background:var(--fill);border:0;box-shadow:none"><div class="muted">${pl.inst.length} × aylık taksit</div><div class="big num">${TL(pl.inst[pl.inst.length-1].amt)}</div><div class="muted">${pl.inst[0].amt!==pl.inst[pl.inst.length-1].amt?'İlk taksit '+TL(pl.inst[0].amt)+' · ':''}Taksitli toplam ${TL(pl.grand)}${pl.sur?' · vade farkı '+TL(pl.sur):''}</div><details><summary>Ödeme planını göster</summary><div class="list">${pl.inst.map(i=>`<div class="row"><div class="m">${i.no}. taksit</div><div class="d">${fD(i.due)}</div><div class="k num">${TL(i.amt)}</div></div>`).join('')}</div></details></div>`:''}`;
  }
  return `<div class="two">
  <div>
   <div class="card">
    <div class="bar" style="margin-bottom:10px"><h2 style="margin:0">Ürün ekle</h2><span class="sp"></span><button class="btn s" data-a="photo" data-m="sale">Fotoğraftan barkod oku</button></div>
    ${SRCH('sq',UI.sq,'Barkod okutun ya da ürün adı yazın')}
    <div class="list">${res.map(p=>{const s=c.st[p.id]??0;return `<button class="row" data-a="add" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))} · ${esc(p.bc||'')}</div></div>${B(fq(s,U(p)),s<=0?'b-bad':s<=(p.min||0)?'b-warn':'')}<div class="k num">${TL(p.priceK)}${U(p)==='m'?'/m':''}</div></button>`}).join('')||(q?'<p class="empty">Eşleşen ürün yok.</p>':'<p class="muted">El tipi barkod okuyucu bağlıysa okutmanız yeterli; ürün sepete eklenir.</p>')}</div>
   </div>
   <div class="card"><h2>Sepet ${UI.cart.length?`<button class="r btn s d" data-a="clear">Temizle</button>`:''}</h2>
    <div class="list">${UI.cart.map((l,k)=>`<div class="row"><div class="m"><div class="t">${esc(l.name)}</div><div class="d">${esc(l.var||'')} · ${TL(l.priceK)}${l.u==='m'?' / m':''}${l.roll&&S.rolls[l.roll]?' · top '+esc(S.rolls[l.roll].no):''}</div></div>${l.u==='m'?`<button type="button" class="btn s" data-a="meter" data-i="${k}">${fq(l.qty,'m')}</button><button type="button" class="btn s d" data-a="rmLine" data-i="${k}" aria-label="Kaldır">×</button>`:l.u==='p'||l.svc?`<button type="button" class="btn s d" data-a="rmLine" data-i="${k}" aria-label="Kaldır">×</button>`:`<div class="qty"><button type="button" data-a="dec" data-i="${k}" aria-label="Azalt">−</button><span class="num">${l.qty}</span><button type="button" data-a="inc" data-i="${k}" aria-label="Artır">+</button></div>`}<div class="k num" style="min-width:96px">${TL(lineAmt(l))}</div></div>`).join('')||'<p class="empty">Sepet boş.</p>'}</div>
   </div>
  </div>
  <div class="card">
   <h2>Ödeme</h2>
   <button class="row" data-a="pickCust" style="border-top:1px solid var(--line)"><div class="m"><div class="d">Müşteri</div><div class="t">${cu?esc(cu.name):'Müşteri seçin (taksitte zorunlu)'}</div></div><span style="color:var(--blue)">Değiştir</span></button>
   ${UI.dowry?`<p class="muted">${B('Çeyiz listesinden','b-blue')} Satış tamamlanınca kalemler “satıldı” olarak işaretlenir.</p>`:''}
   <div class="field" style="margin-top:12px"><span>Ödeme şekli</span>${SEG('pay',[['cash','Nakit'],['card','Kart'],['inst','Taksit']],UI.pay,1)}</div>
   ${instH}
   <label class="field"><span>İndirim (₺)</span><input id="disc" data-u="disc" inputmode="decimal" placeholder="0,00" value="${esc(UI.disc)}"></label>
   <label class="chk"><input type="checkbox" id="later" data-u="later" ${UI.later?'checked':''}> Ürünler sonra teslim edilecek</label>
   <div class="tot"><span>Ara toplam</span><span class="num">${TL(sub)}</span></div>
   ${disc?`<div class="tot"><span>İndirim</span><span class="num">−${TL(disc)}</span></div>`:''}
   <div class="tot b"><span>Toplam</span><span class="num">${TL(tot)}</span></div>
   <button class="btn p w" style="margin-top:14px;min-height:52px;font-size:17px" data-a="sell" ${UI.cart.length&&(UI.pay!=='inst'||(UI.cid&&pl))?'':'disabled'}>Satışı tamamla</button>
   ${UI.pay==='inst'&&!UI.cid&&UI.cart.length?'<p class="muted" style="text-align:center">Taksitli satış için müşteri seçin.</p>':''}
  </div></div>`;
};
function rateBps(){if(!ADMIN)return SET().rateBps||0;const s=UI.rate!==''?UI.rate:String((SET().rateBps||0)/100);const v=parseFloat(String(s).replace(',','.'));return Number.isFinite(v)&&v>0?Math.round(v*100):0}
function addToCart(pid){const p=S.products[pid];if(!p)return;if(U(p)==='m'){meterSheet(pid);return}const l=UI.cart.find(x=>x.pid===pid);if(l)l.qty++;else UI.cart.push({pid,name:p.name,var:pvar(p),priceK:p.priceK,qty:1,u:'a'});const s=calc().st[pid]??0,inCart=UI.cart.find(x=>x.pid===pid).qty;toast(p.name+' eklendi'+(inCart>s?' · stok yetersiz':''));schedule()}
async function claimNo(){
  const y=today().slice(0,4),pre='MRF-'+y+'-';
  let n=Object.keys(S.orders).filter(k=>k.startsWith(pre)).reduce((a,k)=>Math.max(a,+k.slice(pre.length)||0),0)+1;
  for(let k=0;k<30;k++,n++){const id=pre+String(n).padStart(4,'0');
    if(MODE!=='db'){if(!S.orders[id])return id;continue}
    try{const ref=DB.doc('orders/'+id),r=await ref.acquire({holder:TAB,ttlMs:10000});if(!r.acquired)continue;const g=await ref.get();if(!g.exists)return id}catch(e){toast(errMsg(e),1);return null}}
  return null;
}
async function sell(){
  const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.min(sub,Math.max(0,parseTL(UI.disc)||0)),tot=sub-disc,c=calc();
  const short=UI.cart.filter(l=>l.pid&&l.qty>(c.st[l.pid]??0));
  if(short.length&&!(await ask(short.map(l=>l.name).join(', ')+' için stok yetersiz görünüyor. Yine de satılsın mı?','Sat')))return;
  const id=await claimNo();if(!id){toast('Sipariş numarası alınamadı, tekrar deneyin.',1);return}
  const at=nowISO(),d=today();
  const o={at,date:d,cid:UI.cid||'',type:UI.pay,status:'ok',subK:sub,discK:disc,totalK:tot,lines:UI.cart.map(l=>({pid:l.pid||'',name:l.name,var:l.var||'',priceK:l.priceK,qty:l.qty,u:l.u||'a',roll:l.roll||'',rem:l.rem||'',svc:!!l.svc,...(l.meas?{meas:l.meas}:{}),kdv:l.pid&&S.products[l.pid]?(S.products[l.pid].kdv??KDV(S.products[l.pid].cat)):l.kdv??20,ret:0,del:UI.later?0:l.qty})),pays:[],returns:[],dels:UI.later?[]:[{date:d,all:1}],dowry:UI.dowry||'',curtain:UI.curtain||'',by:SELLER||'',due:UI.later?UI.due||'':'',prod:!!(UI.later||UI.cart.some(l=>l.svc)),stage:'alindi'};
  if(UI.pay!=='inst')o.pays.push({at,date:d,amt:tot,method:UI.pay,kind:'sale'});
  else{const n=UI.n==='x'?Math.max(1,Math.min(36,parseInt(UI.nn)||1)):UI.n,down=Math.min(tot,Math.max(0,parseTL(UI.down)||0)),rb=rateBps(),p=plan(tot,down,n,rb,UI.first);
    Object.assign(o,{downK:down,rateBps:rb,surK:p.sur,inst:p.inst});if(down>0)o.pays.push({at,date:d,amt:down,method:UI.downM,kind:'down'})}
  if(!(await put('orders',id,o)))return;
  if(ADMIN){const cs=o.lines.map(l=>l.pid?costOf(l.pid)??null:l.rem?S.costs['p-'+l.rem]?.costK??null:null);if(cs.some(x=>x!=null))put('costs','o-'+id,{c:cs})}
  for(const l of o.lines){if(l.roll&&S.rolls[l.roll]){const r=clone(S.rolls[l.roll]);r.cuts=[...(r.cuts||[]),{cm:l.qty,why:'Satış',ref:id,at}];await put('rolls',l.roll,r)}if(l.rem&&S.parca[l.rem]){await put('parca',l.rem,{...clone(S.parca[l.rem]),st:'satildi',ref:id})}}
  if(UI.curtain&&S.curtain[UI.curtain]){const cj=clone(S.curtain[UI.curtain]);cj.oid=id;if((cj.st||0)<2){cj.st=2;cj.log=[...(cj.log||[]),{st:2,at}]}await put('curtain',UI.curtain,cj)}
  if(UI.dowry&&S.dowry[UI.dowry]){const dw=clone(S.dowry[UI.dowry]);dw.items.forEach(it=>{if(it.st==='rez'&&UI.cart.some(l=>l.pid===it.pid))it.st='sat'});put('dowry',UI.dowry,dw)}
  Object.assign(UI,{cart:[],cid:'',pay:'cash',down:'',disc:'',later:false,due:'',dowry:'',curtain:'',sq:'',rate:'',first:''});
  receipt(id,o);
}
function receipt(id,o){
  const cu=S.customers[o.cid],st=SET();
  const txt=`${st.name||'MARİFA'}\nSipariş: ${id}\nTarih: ${fD(o.date)}\n`+o.lines.map(l=>`${l.u==='m'?fq(l.qty,'m'):l.qty+' ×'} ${l.name} ${l.var?'('+l.var+')':''} = ${TL(lineAmt(l))}`).join('\n')+(o.discK?`\nİndirim: −${TL(o.discK)}`:'')+`\nToplam: ${TL(o.totalK)}`+(o.type==='inst'?`\nPeşinat: ${TL(o.downK)}\nTaksitler:\n`+o.inst.map(i=>`${i.no}. ${fD(i.due)} — ${TL(i.amt)}`).join('\n'):'')+`\nTeşekkür ederiz.`;
  const link=cu?waLink(cu.phone,txt):'';
  sheet('Satış tamamlandı',`<div style="text-align:center;margin-bottom:12px"><div class="muted">${esc(id)} · ${esc(cname(o.cid))}</div><div class="big num" style="margin-top:6px">${TL(o.totalK)}</div><div class="muted">${o.type==='inst'?o.inst.length+' taksit · aylık '+TL(o.inst[o.inst.length-1].amt):o.type==='card'?'Kartla ödendi':'Nakit ödendi'}</div></div>
   <pre style="white-space:pre-wrap;background:var(--fill);border-radius:14px;padding:14px;font:14px/1.5 ui-monospace,Menlo,monospace">${esc(txt)}</pre>
   <div class="acts" style="margin-top:12px">${link&&cu?.kvkk?.wa?`<a class="btn g" href="${esc(link)}" target="_blank" rel="noopener">WhatsApp ile gönder</a>`:''}<button type="button" class="btn" data-a="copy" data-t="${esc(txt)}">Fişi kopyala</button></div>
   ${cu&&!cu.kvkk?.wa?'<p class="muted">Müşterinin WhatsApp bilgilendirme onayı olmadığı için mesaj gönderme kapalı.</p>':''}`,'Yeni satış',()=>{location.hash='satis';return true});
}

/* ---- Ürünler ---- */
V.urunler=()=>{
  const c=calc(),q=UI.q.p||'',cat=UI.seg.cat||'all';
  const ps=vals('products').filter(p=>(cat==='all'||p.cat===cat)&&match(q,p.name,p.bc,p.color,p.size,p.vno)).sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  return `<div class="bar"><button class="btn p" data-a="prod">Yeni ürün</button>${ADMIN&&MODS().ocr&&SM&&SMI?'<button class="btn" data-a="invoice">Faturadan ekle</button>':''}<button class="btn" data-a="scan">Sayım / mal kabul</button><button class="btn" data-a="labels">Etiket bas</button>${MODS().fabric?`<button class="btn" data-a="parcalar">Parça kumaşlar (${vals('parca').filter(x=>x.st==='stok').length})</button>`:''}${ADMIN&&MODS().price?'<button class="btn" data-a="askPrice">Fiyat sor</button>':''}</div>
  <div class="card">${SRCH('qp',q,'Ürün adı, renk, beden veya barkod')}
   <div style="margin-bottom:8px">${SEG('cat',[['all','Tümü'],...CATS.map(x=>[x,x])],cat)}</div>
   <div class="list">${ps.map(p=>{const s=c.st[p.id]??0,ck=costOf(p.id),u=U(p);return `<button class="row" data-a="prod" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc([pvar(p),p.cat,p.bc].filter(Boolean).join(' · '))}${c.res[p.id]?' · '+fq(c.res[p.id],u)+' çeyizde ayrılmış':''}</div></div>${B(fq(s,u),s<=0?'b-bad':s<=(p.min||0)?'b-warn':'')}<div class="k num" style="min-width:100px">${TL(p.priceK)}${u==='m'?'/m':''}${ADMIN&&ck!=null?`<div class="d" style="font-weight:400">Maliyet ${TL(ck)}</div>`:''}</div></button>`}).join('')||`<p class="empty">${vals('products').length?'Eşleşen ürün yok.':'Henüz ürün yok. “Yeni ürün” ile başlayın.'}</p>`}</div></div>`;
};
function scanCode(code){
  code=String(code).trim();if(!code)return;
  const hit=byBC(code),ph=parcaBC(code);
  if(ph&&sheetKind!=='scan'){addParca(ph[0]);beep();return}
  if(sheetKind==='scan'){
    if(!hit){unknownBC(code);return}
    const st=U(hit[1])==='m'?100:1,l=UI.scan.lines.find(x=>x.pid===hit[0]);if(l)l.qty+=st;else UI.scan.lines.unshift({pid:hit[0],qty:st});beep();scanSheet();return}
  if(route()==='satis'){if(hit){UI.sq='';addToCart(hit[0]);beep()}else{UI.sq=code;schedule();toast('Barkod bulunamadı: '+code,1)}return}
  if(hit){beep();prodSheet(hit[0])}else{toast('Barkod kayıtlı değil');prodSheet(null,code)}
}
function unknownBC(code){sheet('Kayıtlı olmayan barkod',`<p><b class="num">${esc(code)}</b> henüz bir ürüne bağlı değil.</p><p class="muted">Yeni gelen bir kumaş topuysa etiket fotoğrafından adı, rengi, eni, metresi ve parti numarası okunarak tek seferde ürün ve top kaydı açılabilir.</p><div class="acts" style="flex-direction:column;align-items:stretch">${SM&&SMI&&ADMIN?`<button type="button" class="btn p" data-a="lblFromPhoto" data-v="${esc(code)}">${PHOTO_LAST?'Bu fotoğraftaki etiketten kumaşı tanıt':'Etiket fotoğrafı çekip kumaşı tanıt'}</button>`:''}<button type="button" class="btn" data-a="newFromBC" data-v="${esc(code)}">Elle yeni ürün olarak ekle</button><button type="button" class="btn" data-a="backScan">Sayıma geri dön</button></div>`,null)}
function beep(){try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}}
let zx=null,PHOTO_LAST=null;
function rotCanvas(bmp,deg,max,crop){const cw=crop?crop[2]:bmp.width,ch=crop?crop[3]:bmp.height,sc=Math.min(max/Math.max(cw,ch),crop?3:1.6),w=Math.round(cw*sc),h=Math.round(ch*sc),c=document.createElement('canvas'),r=deg%180!==0;c.width=r?h:w;c.height=r?w:h;const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(deg*Math.PI/180);if(crop)x.drawImage(bmp,crop[0],crop[1],cw,ch,-w/2,-h/2,w,h);else x.drawImage(bmp,-w/2,-h/2,w,h);return c}
async function readPhoto(file){
  const bmp=await createImageBitmap(file),tiles=[];for(const fx of [0,.25,.5])for(const fy of [0,.25,.5])tiles.push([bmp.width*fx,bmp.height*fy,bmp.width*.5,bmp.height*.5]);
  if('BarcodeDetector' in window){try{const d=new BarcodeDetector({formats:(await BarcodeDetector.getSupportedFormats()).filter(f=>f!=='unknown')});for(const r of [0,90]){const x=await d.detect(rotCanvas(bmp,r,2400));if(x[0])return x[0].rawValue}for(const t of tiles){const x=await d.detect(rotCanvas(bmp,0,1600,t));if(x[0])return x[0].rawValue}}catch(e){}}
  if(!zx)zx=await loadScript('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js').then(()=>window.ZXing).catch(()=>null);
  if(!zx)return null;const Z=zx,hints=new Map(),F=Z.BarcodeFormat;
  hints.set(Z.DecodeHintType.TRY_HARDER,true);hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128,F.CODE_39,F.CODE_93,F.ITF,F.CODABAR,F.QR_CODE,F.DATA_MATRIX]);
  const rd=new Z.MultiFormatReader();rd.setHints(hints);
  const dec=c=>{try{const im=c.getContext('2d').getImageData(0,0,c.width,c.height).data,l=new Uint8ClampedArray(c.width*c.height);for(let i=0,j=0;j<l.length;i+=4,j++)l[j]=(im[i]*77+im[i+1]*150+im[i+2]*29)>>8;return rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(l,c.width,c.height)))).getText()}catch(e){return null}finally{try{rd.reset()}catch(e){}}};
  for(const m of [1600,2600])for(const r of [0,90]){const t=dec(rotCanvas(bmp,r,m));if(t)return t;await new Promise(z=>setTimeout(z,0))}
  for(const tl of tiles)for(const r of [0,90]){const t=dec(rotCanvas(bmp,r,1500,tl));if(t)return t;await new Promise(z=>setTimeout(z,0))}
  return null
}
async function readPhotoAI(file){if(!(SM&&SMI))return '';try{const r=await SM.json('Bu fotoğrafta bir ürün ya da kumaş topu etiketi var. Barkod çizgilerinin altında ya da yanında yazan barkod numarasını aynen oku. YALNIZCA {"barcode":""} döndür; okuyamıyorsan boş bırak, tahmin etme.',{images:[file],modelTier:'default'});return String(r&&r.barcode||'').replace(/\s/g,'')}catch(e){return ''}}
function manualBC(kind){const back=()=>{if(kind==='scan')scanSheet();else if(kind==='trf'&&window.TRF_OPEN)TRF_OPEN()};
  sheet('Barkod okunamadı',`<p class="muted">Fotoğraftaki barkod çizgileri okunamadı. Barkodun altındaki numarayı yazabilirsiniz.</p><label class="field"><span>Barkod numarası</span><input name="c" inputmode="numeric" autocomplete="off" placeholder="örn. 4546646011" style="font-size:22px;letter-spacing:.04em"></label><p class="muted" style="font-size:13px">İpucu: Barkodu ekranı dolduracak kadar yakından, düz ve gölgesiz çekin. Bilgisayara bağlı ya da Bluetooth barkod okuyucu en hızlı yoldur.</p>${PHOTO_LAST&&SM&&SMI&&ADMIN?'<button type="button" class="btn" data-a="lblFromPhoto">Etiketten yeni kumaş tanıt</button>':''}`,'Devam',f=>{const c=String(f.c||'').replace(/\s/g,'');if(!c)return toast('Numarayı yazın.',1);back();setTimeout(()=>scanCode(c),60);return false})}
const scripts={};
function loadScript(src){return scripts[src]||(scripts[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete scripts[src];no()};document.head.appendChild(s)}))}
function labelSheet(){
  const ps=vals('products').sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  sheet('Etiket bas',`<div class="field"><span>Etiket türü</span>${SEG('lblfmt',[['t40','Termal 40×30 mm'],['t50','Termal 50×30 mm'],['a24','A4 · 24’lü']],UI.seg.lbl||'t40',1)}</div>
   ${UI.seg.lbl==='a24'?`<label class="field"><span>Sayfada başlangıç etiketi (yarım kullanılmış sayfalar için)</span><input name="start" inputmode="numeric" value="1"></label>`:''}
   <p class="muted">Her ürün için basılacak adedi yazın. PDF olarak iner; yazıcıdan “gerçek boyut” ile basın.</p>
   <div class="list">${ps.map(p=>`<div class="row"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))} · ${esc(p.bc)}${eanOk(p.bc)?'':' · EAN-13 değil'}</div></div><input name="n_${esc(p.id)}" inputmode="numeric" style="width:76px" placeholder="0" aria-label="${esc(p.name)} etiket adedi" ${eanOk(p.bc)?'':'disabled'}></div>`).join('')||'<p class="empty">Ürün yok.</p>'}</div>`,'PDF oluştur',async f=>{
    const items=[];for(const p of ps){const n=parseInt(f['n_'+p.id])||0;for(let i=0;i<Math.min(n,500);i++)items.push(p)}
    if(!items.length)return toast('En az bir etiket adedi girin.',1);
    await makeLabels(items,UI.seg.lbl||'t40',Math.max(1,parseInt(f.start)||1));return false});
}
function drawLabel(p,W,H){
  const k=10,cv=document.createElement('canvas');cv.width=W*k;cv.height=H*k;const x=cv.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#000';x.textBaseline='top';
  const F='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif',pad=2*k;
  x.font=`600 ${3*k}px ${F}`;let name=p.name;while(x.measureText(name).width>cv.width-2*pad&&name.length>4)name=name.slice(0,-2);if(name!==p.name)name=name.trim()+'…';x.fillText(name,pad,pad);
  x.font=`400 ${2.4*k}px ${F}`;x.fillText(pvar(p).slice(0,40),pad,pad+3.6*k);
  x.font=`700 ${4.6*k}px ${F}`;const pr=TL(p.priceK)+(U(p)==='m'?'/m':'');x.textAlign='right';x.fillText(pr,cv.width-pad,pad+6.4*k);x.textAlign='left';
  const bits=eanBits(p.bc),mw=Math.max(2,Math.floor((cv.width-2*pad)/(bits.length+14))),bw=mw*bits.length,bx=(cv.width-bw)/2,by=pad+12*k,bh=cv.height-by-pad-3.2*k;
  for(let i=0;i<bits.length;i++)if(bits[i]==='1')x.fillRect(bx+i*mw,by,mw,bh+([0,1,2,45,46,47,48,49,92,93,94].includes(i)?1.4*k:0));
  x.font=`500 ${2.4*k}px ${F}`;x.textAlign='center';x.fillText(p.bc,cv.width/2,by+bh+0.5*k);
  return cv.toDataURL('image/png');
}
async function makeLabels(items,fmt,start){
  if(!DL){toast('Bu görünümde dosya indirme kullanılamıyor.',1);return}
  toast('PDF hazırlanıyor…');
  try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){toast('PDF aracı yüklenemedi.',1);return}
  const {jsPDF}=window.jspdf;let pdf;
  if(fmt==='a24'){pdf=new jsPDF({unit:'mm',format:'a4'});let slot=start-1;const cache={};
    items.forEach(p=>{if(slot===24){pdf.addPage();slot=0}const c=slot%3,r=Math.floor(slot/3);cache[p.id]=cache[p.id]||drawLabel(p,70,37);pdf.addImage(cache[p.id],'PNG',c*70,0.5+r*37,70,37);slot++})}
  else{const W=fmt==='t50'?50:40,H=30;pdf=new jsPDF({unit:'mm',format:[W,H],orientation:'landscape'});const cache={};
    items.forEach((p,i)=>{if(i)pdf.addPage([W,H],'landscape');cache[p.id]=cache[p.id]||drawLabel(p,W,H);pdf.addImage(cache[p.id],'PNG',0,0,W,H)})}
  await save('MARIFA_Etiket_'+today().replace(/-/g,'')+'.pdf',pdf.output('arraybuffer'));
}

/* ---- Müşteriler ---- */
V.musteriler=()=>{
  if(UI.cust&&S.customers[UI.cust])return custDetail(UI.cust);
  const c=calc(),q=UI.q.c||'',sg=UI.seg.cust;
  const cs=vals('customers').filter(x=>match(q,x.name,x.phone)&&(sg==='all'||(sg==='open'?(c.bal[x.id]||0)>0||!Object.values(S.orders).some(o=>o.cid===x.id):(c.late[x.id]||0)>0))).sort((a,b)=>(c.late[b.id]||0)-(c.late[a.id]||0)||a.name.localeCompare(b.name,'tr'));
  return `<div class="bar"><button class="btn p" data-a="cust">Yeni müşteri</button><span class="sp"></span>${SEG('cust',[['open','Borçlu / yeni'],['late','Geciken'],['all','Tümü']],sg)}</div>
  <div class="card">${SRCH('qc',q,'Ad ya da telefon')}<div class="list">${cs.map(x=>`<button class="row" data-a="openCust" data-id="${esc(x.id)}"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${esc(x.phone||'')}</div></div>${c.late[x.id]?B('Gecikmiş '+TL(c.late[x.id]),'b-bad'):''}<div class="k num">${c.bal[x.id]?TL(c.bal[x.id]):'<span class="muted">Borç yok</span>'}</div></button>`).join('')||'<p class="empty">Müşteri bulunamadı.</p>'}</div></div>`;
};
function custDetail(id){
  const x=S.customers[id],c=calc(),bal=c.bal[id]||0,late=c.late[id]||0;
  const os=vals('orders').filter(o=>o.cid===id).sort((a,b)=>b.at<a.at?-1:1);
  const inst=[];os.filter(o=>o.type==='inst'&&o.status!=='cancel').forEach(o=>(o.inst||[]).forEach(i=>inst.push({o,i})));inst.sort((a,b)=>a.i.due<b.i.due?-1:1);
  const pays=[];os.forEach(o=>(o.pays||[]).forEach(p=>pays.push({o,p})));pays.sort((a,b)=>b.p.at<a.p.at?-1:1);
  const paid=inst.reduce((a,z)=>a+z.i.paid,0),tot=inst.reduce((a,z)=>a+z.i.amt,0),pct=tot?paid/tot:0;
  const next=inst.find(z=>!z.i.off&&z.i.paid<z.i.amt);
  const msg=next?`Merhaba ${x.name}, ${SET().name||'MARİFA'} olarak ${fD(next.i.due)} vadeli ${TL(next.i.amt-next.i.paid)} tutarındaki taksidinizi hatırlatırız. Toplam kalan borcunuz ${TL(bal)}.${ibanLine()} İyi günler dileriz.`:'';
  const link=next&&x.kvkk?.wa?waLink(x.phone,msg):'';
  const dws=vals('dowry').filter(d=>d.cid===id);
  const r=52,C=2*Math.PI*r;
  return `<button class="back" data-a="backCust">‹ Müşteriler</button>
  <div class="two"><div>
   <div class="card" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
    <svg class="ring" viewBox="0 0 120 120" role="img" aria-label="Ödenen oran %${Math.round(pct*100)}"><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--fill)" stroke-width="12"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="${late?'var(--red)':'var(--green)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C*pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" font-size="20" font-weight="600" fill="currentColor">%${Math.round(pct*100)}</text></svg>
    <div style="flex:1;min-width:180px"><div class="muted">Kalan borç</div><div class="big num">${TL(bal)}</div>${late?`<div style="color:var(--red);font-weight:600">${TL(late)} gecikmiş</div>`:''}${next?`<div class="muted">Sıradaki: ${fD(next.i.due)} · ${TL(next.i.amt-next.i.paid)}</div>`:''}</div>
   </div>
   <div class="acts" style="margin-top:14px"><button class="btn p" data-a="collect" data-id="${esc(id)}" ${bal?'':'disabled'}>Tahsilat al</button>${link?`<a class="btn g" href="${esc(link)}" target="_blank" rel="noopener">WhatsApp ile hatırlat</a>`:''}<button class="btn" data-a="saleFor" data-id="${esc(id)}">Yeni satış</button><button class="btn" data-a="newDowry" data-id="${esc(id)}">Çeyiz listesi</button><button class="btn" data-a="cust" data-id="${esc(id)}">Düzenle</button></div>
   ${next&&!x.kvkk?.wa?'<p class="muted">WhatsApp hatırlatması için müşterinin bilgilendirme onayı gerekir (Düzenle).</p>':''}
   <div class="card" style="margin-top:16px"><h2>Taksitler</h2>${inst.length?`<div class="list tl">${inst.map(({o,i})=>{const s=iStat(i);return `<div class="row" style="--c:var(${s[1]==='b-ok'?'--green':s[1]==='b-bad'?'--red':s[1]==='b-warn'?'--orange':'--sub'})"><div class="m"><div class="t">${fD(i.due)}</div><div class="d">${esc(o.id)} · ${i.no}/${o.inst.length}. taksit${i.paid&&i.paid<i.amt?' · ödenen '+TL(i.paid):''}</div></div>${B(s[0],s[1])}<div class="k num" style="min-width:92px">${TL(i.amt)}</div></div>`}).join('')}</div>`:'<p class="empty">Taksitli alışveriş yok.</p>'}</div>
  </div><div>
   <div class="card"><h2>Bilgiler</h2><div class="muted">Telefon</div><div style="margin-bottom:8px">${esc(x.phone||'—')}</div>${x.addr?`<div class="muted">Adres</div><div style="margin-bottom:8px">${esc(x.addr)}</div>`:''}${x.note?`<div class="muted">Not</div><div style="margin-bottom:8px">${esc(x.note)}</div>`:''}
    <div class="acts">${B('KVKK işleme '+(x.kvkk?.proc?'onaylı':'yok'),x.kvkk?.proc?'b-ok':'b-warn')}${B('WhatsApp bilgilendirme '+(x.kvkk?.wa?'açık':'kapalı'),x.kvkk?.wa?'b-ok':'')}${B('Kampanya '+(x.kvkk?.mkt?'açık':'kapalı'),x.kvkk?.mkt?'b-ok':'')}</div></div>
   <div class="card"><h2>Siparişler</h2><div class="list">${os.map(o=>{const d=delStat(o);return `<button class="row" data-a="order" data-id="${esc(o.id)}"><div class="m"><div class="t">${esc(o.id)}</div><div class="d">${fD(o.date)} · ${o.lines.length} kalem</div></div>${B(d[0],d[1])}<div class="k num">${TL(o.totalK)}</div></button>`}).join('')||'<p class="empty">Sipariş yok.</p>'}</div></div>
   ${dws.length?`<div class="card"><h2>Çeyiz listeleri</h2><div class="list">${dws.map(d=>`<button class="row" data-a="openDowry" data-id="${esc(d.id)}"><div class="m"><div class="t">${esc(d.title)}</div><div class="d">${d.items.length} kalem</div></div></button>`).join('')}</div></div>`:''}
   <div class="card"><h2>Ödeme geçmişi</h2><div class="list">${pays.slice(0,30).map(({o,p})=>`<div class="row"><div class="m"><div class="t">${p.kind==='refund'?'İade':p.kind==='down'?'Peşinat':p.kind==='sale'?'Satış ödemesi':'Taksit tahsilatı'}</div><div class="d">${fD(p.date)} · ${esc(o.id)} · ${MET[p.method]||''}</div></div><div class="k num" style="color:${p.amt<0?'var(--red)':'inherit'}">${TL(p.amt)}</div></div>`).join('')||'<p class="empty">Ödeme yok.</p>'}</div></div>
  </div></div>`;
}
const MET={cash:'Nakit',card:'Kart',iban:'Havale'};
function pickCust(){
  const list=q=>vals('customers').filter(x=>match(q,x.name,x.phone)).sort((a,b)=>a.name.localeCompare(b.name,'tr')).slice(0,40).map(x=>`<button type="button" class="row" data-a="setCust" data-id="${esc(x.id)}"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${esc(x.phone||'')}</div></div>${calc().bal[x.id]?`<div class="k num">${TL(calc().bal[x.id])}</div>`:''}</button>`).join('')||'<p class="empty">Müşteri yok.</p>';
  sheet('Müşteri seç',`<div class="acts" style="margin-bottom:12px"><button type="button" class="btn p" data-a="custNewSale">Yeni müşteri</button><button type="button" class="btn" data-a="setCust" data-id="">Perakende (müşterisiz)</button></div>${SRCH('pcq','','Ad ya da telefon ile arayın')}<div class="list" id="pcl">${list('')}</div>`,null);
  pickList=list;
}
let pickList=null;
function collectSheet(cid){
  const c=calc(),bal=c.bal[cid]||0,open=[];
  vals('orders').filter(o=>o.cid===cid&&o.type==='inst'&&o.status!=='cancel').forEach(o=>o.inst.forEach(i=>{if(!i.off&&i.paid<i.amt)open.push(i)}));
  open.sort((a,b)=>a.due<b.due?-1:1);const nx=open[0];
  sheet('Tahsilat al',`<p class="muted">${esc(cname(cid))} · kalan borç <b class="num">${TL(bal)}</b></p>
   <label class="field"><span>Tutar (₺)</span><input name="amt" inputmode="decimal" required value="${nx?esc(nf.format((nx.amt-nx.paid)/100)):''}"></label>
   <div class="field"><span>Ödeme şekli</span>${SEG('cm',[['cash','Nakit'],['card','Kart'],['iban','Havale']],UI.seg.cm||'cash',1)}</div>
   <p class="muted">Ödeme, vadesi en eski taksitten başlayarak dağıtılır.</p>`,'Tahsil et',async f=>{
    const amt=parseTL(f.amt);if(!(amt>0))return toast('Tutarı kontrol edin.',1);if(amt>bal)return toast('Tutar kalan borçtan ('+TL(bal)+') büyük olamaz.',1);
    const os=vals('orders').filter(o=>o.cid===cid&&o.type==='inst'&&o.status!=='cancel').map(o=>({id:o.id,o:clone(S.orders[o.id])}));
    const all=[];os.forEach(x=>x.o.inst.forEach(i=>{if(!i.off&&i.paid<i.amt)all.push({x,i})}));all.sort((a,b)=>a.i.due<b.i.due?-1:a.i.due>b.i.due?1:0);
    let left=amt;const got=new Map();for(const {x,i} of all){if(!left)break;const v=Math.min(left,i.amt-i.paid);i.paid+=v;left-=v;got.set(x,(got.get(x)||0)+v)}
    const at=nowISO(),m=UI.seg.cm||'cash';
    for(const [x,v] of got){x.o.pays.push({at,date:today(),amt:v,method:m,kind:'coll'});await put('orders',x.id,x.o)}
    toast(TL(amt)+' tahsil edildi');return true});
}

/* ---- Sipariş ---- */
/* ---- Vade ---- */
V.vade=()=>{
  const t=today(),sg=UI.seg.vade,rows=[];
  vals('orders').filter(o=>o.type==='inst'&&o.status!=='cancel').forEach(o=>o.inst.forEach(i=>{if(i.off||i.paid>=i.amt)return;
    if(sg==='late'&&i.due>=t)return;if(sg==='today'&&i.due!==t)return;if(sg==='week'&&(i.due<t||i.due>addDays(t,7)))return;rows.push({o,i})}));
  rows.sort((a,b)=>a.i.due<b.i.due?-1:1);
  const sum=rows.reduce((a,r)=>a+r.i.amt-r.i.paid,0);
  return `<div class="bar">${SEG('vade',[['late','Geciken'],['today','Bugün'],['week','7 gün'],['all','Tüm açık']],sg)}<span class="sp"></span><span class="muted">${rows.length} taksit · <b class="num" style="color:var(--ink)">${TL(sum)}</b></span></div>
  <div class="card"><div class="list">${rows.map(({o,i})=>{const cu=S.customers[o.cid]||{},s=iStat(i),gun=Math.round((new Date(t)-new Date(i.due))/864e5);
    const msg=`Merhaba ${cu.name||''}, ${SET().name||'MARİFA'} olarak ${fD(i.due)} vadeli ${TL(i.amt-i.paid)} tutarındaki taksidinizi hatırlatırız.${ibanLine()} İyi günler dileriz.`,lk=cu.kvkk?.wa?waLink(cu.phone,msg):'';
    return `<div class="row" style="flex-wrap:wrap"><button class="m" data-a="openCust" data-id="${esc(o.cid)}" style="background:none;border:0;text-align:left;cursor:pointer;padding:0;flex:1 1 180px"><div class="t">${esc(cu.name||'?')}</div><div class="d">${esc(o.id)} · ${i.no}/${o.inst.length}. taksit · ${fD(i.due)}${gun>0?' · '+gun+' gün geçti':''}</div></button>${B(s[0],s[1])}<div class="k num" style="min-width:96px">${TL(i.amt-i.paid)}</div><div class="acts"><button class="btn s p" data-a="collect" data-id="${esc(o.cid)}">Tahsil et</button>${lk?`<a class="btn s g" href="${esc(lk)}" target="_blank" rel="noopener">WhatsApp</a>`:''}</div></div>`}).join('')||'<p class="empty">Bu aralıkta açık taksit yok.</p>'}</div></div>`;
};

/* ---- Kasa ---- */
function cashDay(d){
  const doc=S.cash[d]||{},r={cash:0,card:0,iban:0,in:0,out:0};
  Object.values(S.orders).forEach(o=>(o.pays||[]).forEach(p=>{if(p.date===d)r[p.method]=(r[p.method]||0)+p.amt}));
  (doc.ent||[]).forEach(e=>{if(e.dir>0)r.in+=e.amt;else r.out+=e.amt});
  r.open=doc.open||0;r.exp=r.open+r.cash+r.in-r.out;r.doc=doc;return r;
}
V.kasa=()=>{
  const d=UI.kd||today(),r=cashDay(d),doc=r.doc,closed=doc.counted!=null;
  const diff=closed?doc.counted-r.exp:0;
  const sales=[];Object.entries(S.orders).forEach(([id,o])=>(o.pays||[]).forEach(p=>{if(p.date===d)sales.push({id,o,p})}));sales.sort((a,b)=>a.p.at<b.p.at?1:-1);
  return `<div class="bar"><button class="btn s" data-a="kday" data-v="-1" aria-label="Önceki gün">‹</button><input id="kd" data-u="kd" type="date" value="${esc(d)}" style="width:auto"><button class="btn s" data-a="kday" data-v="1" aria-label="Sonraki gün">›</button><span class="sp"></span>${closed?B('Gün kapatıldı','b-ok'):B('Açık','b-warn')}</div>
  <div class="grid">
   <div class="card kpi hero"><div class="l">Kasada olması gereken nakit</div><div class="v num">${TL(r.exp)}</div><div class="s">Açılış ${TL(r.open)} + nakit ${TL(r.cash)} + giriş ${TL(r.in)} − çıkış ${TL(r.out)}</div></div>
   <div class="card kpi"><div class="l">Kartla alınan</div><div class="v num">${TL(r.card)}</div></div>
   <div class="card kpi"><div class="l">Havale ile alınan</div><div class="v num">${TL(r.iban||0)}</div></div>
   ${closed?`<div class="card kpi"><div class="l">Sayılan nakit</div><div class="v num">${TL(doc.counted)}</div><div class="s" style="color:${diff?'var(--red)':'var(--green)'};font-weight:600">${diff===0?'Kasa tuttu':'Fark '+(diff>0?'+':'')+TL(diff)}</div></div>`:''}
  </div>
  <div class="two" style="margin-top:16px"><div class="card"><h2>Hareketler</h2><div class="list">
   ${sales.map(({id,o,p})=>`<button class="row" data-a="order" data-id="${esc(id)}"><div class="m"><div class="t">${esc(cname(o.cid))}</div><div class="d">${esc(id)} · ${p.kind==='refund'?'İade':p.kind==='coll'?'Taksit tahsilatı':p.kind==='down'?'Peşinat':'Satış'} · ${MET[p.method]}</div></div><div class="k num" style="color:${p.amt<0?'var(--red)':'inherit'}">${TL(p.amt)}</div></button>`).join('')}
   ${(doc.ent||[]).map((e,k)=>`<div class="row"><div class="m"><div class="t">${esc(e.type)}</div><div class="d">${esc(e.note||'')}</div></div><div class="k num" style="color:${e.dir<0?'var(--red)':'inherit'}">${e.dir<0?'−':'+'}${TL(e.amt)}</div>${closed?'':`<button class="btn s d" data-a="delEnt" data-i="${k}" aria-label="Sil">Sil</button>`}</div>`).join('')}
   ${!sales.length&&!(doc.ent||[]).length?'<p class="empty">Bu gün hareket yok.</p>':''}</div></div>
  <div class="card"><h2>Gün işlemleri</h2>
   ${closed?`<p class="muted">Gün ${esc(doc.by||'')} kapatıldı. ${doc.note?esc(doc.note):''}</p>${ADMIN?'<button class="btn" data-a="reopen">Günü yeniden aç</button>':''}`:`
   <div class="acts" style="margin-bottom:14px"><button class="btn" data-a="open">Açılış: ${TL(r.open)}</button><button class="btn" data-a="ent" data-v="-1">Gider / çıkış</button><button class="btn" data-a="ent" data-v="1">Para girişi</button></div>
   <button class="btn p w" data-a="closeDay">Gün sonu sayımı ve kapat</button>`}
  </div></div>`;
};
async function cashSave(d,fn){const o=clone(S.cash[d]||{ent:[]});o.ent=o.ent||[];fn(o);return put('cash',d,o)}

/* ---- Çeyiz ---- */
V.ceyiz=()=>{
  if(UI.dw&&S.dowry[UI.dw])return dowryDetail(UI.dw);
  const q=UI.q.d||'',ds=vals('dowry').filter(d=>match(q,d.title,cname(d.cid))).sort((a,b)=>b.at<a.at?-1:1);
  return `<div class="bar"><button class="btn p" data-a="newDowry">Yeni çeyiz listesi</button></div><div class="card">${SRCH('qd',q,'Müşteri ya da liste adı')}<div class="list">${ds.map(d=>{const rez=d.items.filter(i=>i.st==='rez'),sat=d.items.filter(i=>i.st==='sat').length,val=rez.reduce((a,i)=>a+amt(S.products[i.pid]?.priceK||0,i.qty,U(S.products[i.pid])),0);return `<button class="row" data-a="openDowry" data-id="${esc(d.id)}"><div class="m"><div class="t">${esc(d.title)}</div><div class="d">${esc(cname(d.cid))}${d.target?' · hedef '+fD(d.target):''} · ${d.items.length} kalem, ${sat} satıldı</div></div>${rez.length?B(rez.length+' ayrılmış','b-blue'):''}<div class="k num">${TL(val)}</div></button>`}).join('')||'<p class="empty">Çeyiz listesi yok. Müşterinin istediği ürünleri listeye ekleyip stoktan ayırabilirsiniz.</p>'}</div></div>`;
};
function dowryDetail(id){
  const d=S.dowry[id],rez=d.items.filter(i=>i.st==='rez'),val=rez.reduce((a,i)=>a+amt(S.products[i.pid]?.priceK||0,i.qty,U(S.products[i.pid])),0),done=d.items.length?d.items.filter(i=>i.st==='sat').length/d.items.length:0;
  return `<button class="back" data-a="backDowry">‹ Çeyiz listeleri</button>
  <div class="card"><h2>${esc(d.title)}</h2><div class="muted">${esc(cname(d.cid))}${d.target?' · hedef tarih '+fD(d.target):''}</div>
   <div style="height:8px;background:var(--fill);border-radius:4px;margin:14px 0 6px;overflow:hidden"><div style="height:100%;width:${Math.round(done*100)}%;background:var(--green)"></div></div><div class="muted">%${Math.round(done*100)} tamamlandı · ayrılmış ürün değeri <b class="num">${TL(val)}</b></div>
   <div class="acts" style="margin-top:14px"><button class="btn p" data-a="dwAdd" data-id="${esc(id)}">Ürün ekle</button><button class="btn" data-a="dwSale" data-id="${esc(id)}" ${rez.length?'':'disabled'}>Ayrılanları satışa aktar</button><button class="btn d" data-a="delDowry" data-id="${esc(id)}">Listeyi sil</button></div></div>
  <div class="card"><div class="list">${d.items.map((it,k)=>{const p=S.products[it.pid]||{name:'Silinmiş ürün'};return `<div class="row"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))} · ${fq(it.qty,U(p))} · ${TL(amt(p.priceK||0,it.qty,U(p)))}</div></div>${it.st==='sat'?B('Satıldı','b-ok'):it.st==='rez'?B('Ayrıldı','b-blue'):B('İstek','')}${it.st!=='sat'?`<button class="btn s" data-a="dwTog" data-id="${esc(id)}" data-i="${k}">${it.st==='rez'?'Ayırmayı kaldır':'Stoktan ayır'}</button><button class="btn s d" data-a="dwDel" data-id="${esc(id)}" data-i="${k}" aria-label="Kaldır">Kaldır</button>`:''}</div>`}).join('')||'<p class="empty">Listede ürün yok.</p>'}</div></div>`;
}
function dowryAdd(id){
  const list=q=>vals('products').filter(p=>match(q,p.name,p.bc,p.color)).sort((a,b)=>a.name.localeCompare(b.name,'tr')).slice(0,30).map(p=>`<button type="button" class="row" data-a="dwPick" data-id="${esc(id)}" data-p="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))} · stok ${fq(calc().st[p.id]??0,U(p))}</div></div><div class="k num">${TL(p.priceK)}</div></button>`).join('')||'<p class="empty">Ürün yok.</p>';
  sheet('Listeye ürün ekle',`<p class="muted">Seçtiğiniz ürün 1 adet olarak eklenir ve stoktan ayrılır; tekrar seçerek adedi artırabilirsiniz.</p>${SRCH('pcq','','Ürün ara')}<div class="list" id="pcl">${list('')}</div>`,null);
  pickList=list;
}

/* ---- Ayarlar ---- */
async function save(name,data){
  if(!DL){toast('Bu görünümde dosya indirme kullanılamıyor.',1);return}
  try{await DL.save({filename:name,data});toast('Dosya kaydedildi')}catch(e){const c=e&&e.code;toast(c==='declined'?'İndirme iptal edildi.':c==='rate_limited'?'Biraz bekleyip tekrar deneyin.':c==='host_unavailable'?'Bu uygulamada dosya kaydedilemiyor; tarayıcıdan açın.':'Dosya kaydedilemedi.',1)}
}
const xname=t=>'MARIFA_'+t+'_'+today().replace(/-/g,'')+'.xlsx';
async function xlsx(t,sheetN,cols,rows){await save(xname(t),new Blob(xlsxParts(sheetN,cols,rows)))}
const EXP={
  xp:()=>{const c=calc();const cols=[{h:'Ürün',w:34},{h:'Kategori',w:14},{h:'Renk / desen',w:16},{h:'Beden / ölçü',w:14},{h:'Barkod',w:16},{h:'Satış fiyatı',w:14,t:'m'}];if(ADMIN)cols.push({h:'Maliyet',w:14,t:'m'});cols.push({h:'Birim',w:8},{h:'Stok',w:9,t:'n'},{h:'Çeyizde ayrılmış',w:10,t:'n'},{h:'Kritik seviye',w:10,t:'n'},{h:'KDV %',w:7,t:'n'});
    return xlsx('UrunStok','Ürünler',cols,vals('products').sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(p=>{const r=[p.name,p.cat,p.color,p.size,p.bc,p.priceK];if(ADMIN)r.push(costOf(p.id)??'');const u=U(p),dv=u==='m'?100:1;r.push(u==='m'?'metre':'adet',(c.st[p.id]??0)/dv,(c.res[p.id]||0)/dv,(p.min||0)/dv,p.kdv??KDV(p.cat));return r}))},
  xc:()=>{const c=calc();return xlsx('Musteriler','Müşteriler',[{h:'Ad soyad',w:26},{h:'Telefon',w:16},{h:'Adres',w:36},{h:'Kalan borç',w:14,t:'m'},{h:'Gecikmiş',w:14,t:'m'},{h:'KVKK onayı',w:10},{h:'WhatsApp onayı',w:10}],vals('customers').sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(x=>[x.name,x.phone,x.addr,c.bal[x.id]||0,c.late[x.id]||0,x.kvkk?.proc?'Evet':'Hayır',x.kvkk?.wa?'Evet':'Hayır']))},
  xi:()=>{const rows=[];vals('orders').filter(o=>o.type==='inst'&&o.status!=='cancel').forEach(o=>o.inst.forEach(i=>{if(i.off)return;const cu=S.customers[o.cid]||{};rows.push([cu.name,cu.phone,o.id,i.no+'/'+o.inst.length,i.due,i.amt,i.paid,i.amt-i.paid,iStat(i)[0]])}));rows.sort((a,b)=>a[4]<b[4]?-1:1);
    return xlsx('TaksitVade','Taksitler',[{h:'Müşteri',w:24},{h:'Telefon',w:16},{h:'Sipariş no',w:16},{h:'Taksit',w:8},{h:'Vade',w:12,t:'d'},{h:'Tutar',w:14,t:'m'},{h:'Ödenen',w:14,t:'m'},{h:'Kalan',w:14,t:'m'},{h:'Durum',w:12}],rows)},
  xs:()=>{const m=today().slice(0,7),cols=[{h:'Tarih',w:12,t:'d'},{h:'Sipariş no',w:16},{h:'Müşteri',w:24},{h:'Ödeme',w:10},{h:'Ara toplam',w:14,t:'m'},{h:'İndirim',w:12,t:'m'},{h:'Toplam',w:14,t:'m'},{h:'Kalan borç',w:14,t:'m'},{h:'Teslimat',w:14}];if(ADMIN)cols.push({h:'Brüt kâr',w:14,t:'m'});
    return xlsx('Satislar','Satışlar',cols,vals('orders').filter(o=>o.date.slice(0,7)===m&&o.status!=='cancel').sort((a,b)=>a.at<b.at?-1:1).map(o=>{const r=[o.date,o.id,cname(o.cid),o.type==='inst'?'Taksit':o.type==='card'?'Kart':'Nakit',o.subK,o.discK,o.totalK,obal(o),delStat(o)[0]];if(ADMIN){const sn=S.costs['o-'+o.id];let pr=0;o.lines.forEach((l,k)=>{const q=l.qty-(l.ret||0),ck=sn?.c?.[k]??costOf(l.pid);if(q&&ck!=null)pr+=netLine(o,l,q)-amt(ck,q,l.u)});r.push(pr)}return r}))},
  xk:()=>{const m=today().slice(0,7),rows=[];Object.entries(S.orders).forEach(([id,o])=>(o.pays||[]).forEach(p=>{if(p.date.slice(0,7)===m)rows.push([p.date,id,cname(o.cid),p.kind==='refund'?'İade':p.kind==='coll'?'Taksit tahsilatı':p.kind==='down'?'Peşinat':'Satış',MET[p.method],p.amt])}));
    Object.entries(S.cash).forEach(([d,c])=>{if(d.slice(0,7)===m)(c.ent||[]).forEach(e=>rows.push([d,'',e.note||'',e.type,'Nakit',e.dir*e.amt]))});rows.sort((a,b)=>a[0]<b[0]?-1:1);
    return xlsx('Kasa','Kasa',[{h:'Tarih',w:12,t:'d'},{h:'Sipariş no',w:16},{h:'Müşteri / açıklama',w:26},{h:'İşlem',w:16},{h:'Yöntem',w:10},{h:'Tutar',w:14,t:'m'}],rows)}
};

/* ---------- Sayfa / diyalog ---------- */
let onSub=null,sheetKind='';
function sheet(title,body,ok,fn,kind){$('#shT').textContent=title;$('#shB').innerHTML=body;const b=$('#shOk');b.style.visibility=ok?'visible':'hidden';b.textContent=ok||'';onSub=fn;sheetKind=kind||(title==='Sayım / mal kabul'?'scan':'');$('#sheet').classList.add('on');$('#scrim').classList.add('on');if(!$('#sheet').contains(document.activeElement))setTimeout(()=>{const f=$('#shB').querySelector('input:not([type=checkbox]):not([disabled]),select');if(f&&window.matchMedia('(min-width:821px)').matches)f.focus()},250)}
function closeSheet(){sheetPid=null;$('#sheet').classList.remove('on');$('#scrim').classList.remove('on');onSub=null;sheetKind='';pickList=null}
function ask(t,ok,danger){return new Promise(res=>{$('#dlgT').textContent=t;const o=$('#dlgOk'),n=$('#dlgNo');o.textContent=ok||'Tamam';o.className='btn '+(danger?'d':'p');const d=$('#dlg');d.classList.add('on');o.focus();const done=v=>{d.classList.remove('on');o.onclick=n.onclick=null;res(v)};o.onclick=()=>done(true);n.onclick=()=>done(false)})}
let tt=0;function toast(t,err){const e=$('#toast');e.textContent=t;e.className='on'+(err?' err':'');clearTimeout(tt);tt=setTimeout(()=>e.className='',err?4200:2400);return false}

/* ---------- Olaylar ---------- */
$('#sf').addEventListener('submit',async e=>{e.preventDefault();if(!onSub)return;const f={};const fm=e.target;fm.querySelectorAll('[name]').forEach(x=>{f[x.name]=x.type==='checkbox'?x.checked:x.value});const b=$('#shOk');b.disabled=true;try{const r=await onSub(f);if(r===true)closeSheet()}finally{b.disabled=false}});
document.addEventListener('submit',e=>{if(e.target.id==='setF'){e.preventDefault();saveSettings(e.target)}});
document.addEventListener('input',e=>{
  const t=e.target,q=t.dataset.q,u=t.dataset.u;
  if(t.id==='pcq'&&pickList){$('#pcl').innerHTML=pickList(t.value);return}
  if(q==='sq'){UI.sq=t.value;schedule();return}
  if(q==='qp'){UI.q.p=t.value;schedule();return}
  if(q==='qc'){UI.q.c=t.value;schedule();return}
  if(q==='qd'){UI.q.d=t.value;schedule();return}
  if(u==='kd'){if(t.value){UI.kd=t.value;schedule()}return}
  if(u){UI[u]=t.type==='checkbox'?t.checked:t.value;schedule()}
});
document.addEventListener('keydown',e=>{
  const t=e.target;
  if(e.key==='Enter'&&t.id==='sq'){e.preventDefault();const v=t.value.trim();if(!v)return;const hit=byBC(v);if(hit){scanCode(v);return}const res=vals('products').filter(p=>match(v,p.name,p.bc,p.color,p.size));if(res.length===1){UI.sq='';addToCart(res[0].id)}return}
  if(e.key==='Enter'&&t.id==='scanIn'){e.preventDefault();const v=t.value;t.value='';scanCode(v);return}
  if(e.key==='Escape'){if($('#dlg').classList.contains('on'))$('#dlgNo').click();else closeSheet()}
});
// El tipi barkod okuyucu: odak bir alanda değilken hızlı gelen rakamlar + Enter
let kb='',kt=0;
document.addEventListener('keydown',e=>{
  const t=e.target;if(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  const n=performance.now();if(n-kt>80)kb='';kt=n;
  if(e.key==='Enter'){if(kb.length>=6){e.preventDefault();scanCode(kb)}kb='';return}
  if(e.key.length===1)kb+=e.key;
});
$('#photo').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const kind=sheetKind;PHOTO_LAST=f;toast('Barkod okunuyor…');let c=await readPhoto(f).catch(()=>null);if(!c&&SM&&SMI){toast('Çizgiler okunamadı; etiketteki numara okunuyor…');c=await readPhotoAI(f)}if(c){if(sheetKind!==kind&&kind==='scan')scanSheet();scanCode(c)}else manualBC(kind)});
$('#restoreFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let o;try{o=JSON.parse(await f.text())}catch(x){return toast('Yedek dosyası okunamadı.',1)}
  if(o&&o.enc){if(!window.decBackup)return toast('Şifreli yedek açılamadı.',1);o=await window.decBackup(o,f.name);if(!o)return}
  if(!o||o.app!=='MARIFA'||!o.data)return toast('Bu bir MARİFA yedeği değil.',1);
  const n=COLS.reduce((a,c)=>a+Object.keys(o.data[c]||{}).length,0);
  if(!(await ask(n+' kayıt geri yüklenecek. Aynı kimlikli mevcut kayıtların üzerine yazılır. Devam edilsin mi?','Geri yükle',1)))return;
  toast('Geri yükleniyor…');let k=0;for(const c of COLS)for(const [id,v] of Object.entries(o.data[c]||{})){if(c==='costs'&&!ADMIN)continue;await put(c,id,v);k++}toast(k+' kayıt geri yüklendi')});
window.addEventListener('hashchange',()=>{UI.cust=route()==='musteriler'?UI.cust:null;UI.dw=route()==='ceyiz'?UI.dw:null;closeSheet();render();window.scrollTo(0,0)});

const A={
  more:()=>sheet('Diğer bölümler',`<div class="list">${[['urunler','Ürünler'],['ceyiz','Çeyiz listeleri'],['kasa','Kasa'],['ayarlar','Ayarlar ve raporlar']].map(([h,t])=>`<a class="row" href="#${h}" style="color:inherit"><div class="m"><div class="t">${t}</div></div><span style="color:var(--sub)">›</span></a>`).join('')}</div>`,null),
  close:closeSheet,
  seg:b=>{const k=b.dataset.k,v=b.dataset.v;
    if(k==='pay'||k==='downM'){UI[k]=v;schedule();return}
    if(k==='n'){UI.n=v==='x'?'x':+v;schedule();return}
    if(k==='scanmode'){UI.scan.mode=v;scanSheet();return}
    if(k==='lblfmt'){UI.seg.lbl=v;labelSheet();return}
    if(k==='cm'){UI.seg.cm=v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
    UI.seg[k]=v;schedule()},
  add:b=>{UI.sq='';addToCart(b.dataset.id)},
  inc:b=>{UI.cart[+b.dataset.i].qty++;schedule()},
  dec:b=>{const l=UI.cart[+b.dataset.i];if(--l.qty<=0)UI.cart.splice(+b.dataset.i,1);schedule()},
  clear:async()=>{if(await ask('Sepet temizlensin mi?','Temizle',1)){UI.cart=[];UI.dowry='';schedule()}},
  pickCust,
  setCust:b=>{UI.cid=b.dataset.id;closeSheet();schedule()},
  custNewSale:()=>custSheet(null,id=>{UI.cid=id;schedule()}),
  sell,
  photo:b=>{$('#photo').click()},
  lblFromPhoto:b=>{const code=b.dataset.v||'';if(PHOTO_LAST)return labelFromFile(PHOTO_LAST,code);const i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.onchange=()=>{if(i.files[0])labelFromFile(i.files[0],code)};i.click()},
  newFromBC:b=>{prodSheet(null,b.dataset.v)},backScan:()=>{if(UI.scan)scanSheet();else closeSheet()},
  prod:b=>prodSheet(b.dataset.id||null),
  adj:b=>adjSheet(b.dataset.id),
  delProd:async b=>{const id=b.dataset.id;if(Object.values(S.orders).some(o=>o.lines.some(l=>l.pid===id)))return toast('Satışı yapılmış ürün silinemez; stoğu sıfırlayabilirsiniz.',1);if(await ask('Ürün silinsin mi?','Sil',1)){await del('products',id);if(ADMIN&&S.costs[id])del('costs',id);closeSheet();toast('Ürün silindi')}},
  scan:scanSheet,
  sinc:b=>{UI.scan.lines[+b.dataset.i].qty++;scanSheet()},
  sdec:b=>{const l=UI.scan.lines[+b.dataset.i];if(--l.qty<=0)UI.scan.lines.splice(+b.dataset.i,1);scanSheet()},
  labels:labelSheet,
  cust:b=>custSheet(b.dataset.id||null,id=>{if(!b.dataset.id){UI.cust=id;schedule()}}),
  openCust:b=>{if(!b.dataset.id)return;UI.cust=b.dataset.id;closeSheet();if(route()!=='musteriler')location.hash='musteriler';else schedule();window.scrollTo(0,0)},
  backCust:()=>{UI.cust=null;schedule()},
  delCust:async b=>{const id=b.dataset.id;if(Object.values(S.orders).some(o=>o.cid===id))return toast('Siparişi olan müşteri silinemez.',1);if(await ask('Müşteri ve kişisel verileri silinsin mi?','Sil',1)){await del('customers',id);UI.cust=null;closeSheet();toast('Müşteri silindi')}},
  collect:b=>collectSheet(b.dataset.id),
  saleFor:b=>{UI.cid=b.dataset.id;location.hash='satis'},
  order:b=>orderSheet(b.dataset.id),
  deliver:b=>deliverSheet(b.dataset.id),
  ret:b=>returnSheet(b.dataset.id),
  cancel:async b=>{const id=b.dataset.id;if(await ask('Sipariş iptal edilsin mi? Ürünler stoğa geri döner ve alınan ödeme iade olarak kasaya yazılır.','İptal et',1)){const o=clone(S.orders[id]);o.status='cancel';(o.pays||[]).filter(p=>p.kind==='sale').forEach(p=>o.pays.push({at:nowISO(),date:today(),amt:-p.amt,method:p.method,kind:'refund'}));await put('orders',id,o);closeSheet();toast('Sipariş iptal edildi')}},
  copy:async b=>{try{await navigator.clipboard.writeText(b.dataset.t);toast('Kopyalandı')}catch(e){toast('Kopyalanamadı',1)}},
  kday:b=>{UI.kd=addDays(UI.kd||today(),+b.dataset.v);schedule()},
  open:()=>{const d=UI.kd||today();sheet('Kasa açılışı',`<label class="field"><span>Güne başlarken kasadaki nakit (₺)</span><input name="a" inputmode="decimal" value="${esc(nf.format((S.cash[d]?.open||0)/100))}"></label>`,'Kaydet',async f=>{const a=parseTL(f.a);if(!(a>=0))return toast('Tutarı kontrol edin.',1);await cashSave(d,o=>o.open=a);return true})},
  ent:b=>{const d=UI.kd||today(),dir=+b.dataset.v,opts=dir<0?['Gider','Bankaya yatırılan','Sahibin çektiği']:['Para girişi','Bozuk para eklendi'];sheet(dir<0?'Gider / çıkış':'Para girişi',`<label class="field"><span>Tutar (₺)</span><input name="a" inputmode="decimal" required></label><label class="field"><span>Tür</span><select name="t">${opts.map(x=>`<option>${x}</option>`).join('')}</select></label><label class="field"><span>Açıklama</span><input name="n"></label>`,'Ekle',async f=>{const a=parseTL(f.a);if(!(a>0))return toast('Tutarı kontrol edin.',1);await cashSave(d,o=>o.ent.push({dir,amt:a,type:f.t,note:f.n.trim(),at:nowISO()}));return true})},
  delEnt:async b=>{const d=UI.kd||today();if(await ask('Hareket silinsin mi?','Sil',1))cashSave(d,o=>o.ent.splice(+b.dataset.i,1))},
  closeDay:()=>{const d=UI.kd||today(),r=cashDay(d);sheet('Gün sonu',`<p>Kasada olması gereken: <b class="num">${TL(r.exp)}</b></p><label class="field"><span>Saydığınız nakit (₺)</span><input name="a" inputmode="decimal" required></label><label class="field"><span>Not (fark varsa açıklama)</span><input name="n"></label>`,'Günü kapat',async f=>{const a=parseTL(f.a);if(!(a>=0))return toast('Sayılan tutarı girin.',1);if(a!==r.exp&&!f.n.trim())return toast('Fark var: '+TL(a-r.exp)+'. Lütfen açıklama yazın.',1);await cashSave(d,o=>{o.counted=a;o.exp=r.exp;o.note=f.n.trim();o.closedAt=nowISO();o.by=fD(d)});toast(a===r.exp?'Kasa tuttu, gün kapatıldı':'Gün farkla kapatıldı');return true})},
  reopen:async()=>{const d=UI.kd||today();if(await ask('Gün yeniden açılsın mı?','Aç'))cashSave(d,o=>{delete o.counted;delete o.closedAt})},
  newDowry:b=>{const cid=b.dataset.id||'';sheet('Yeni çeyiz listesi',`${cid?`<p class="muted">${esc(cname(cid))}</p>`:`<label class="field"><span>Müşteri</span><select name="cid" required><option value="">Seçin</option>${vals('customers').sort((a,c)=>a.name.localeCompare(c.name,'tr')).map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>`}<label class="field"><span>Liste adı</span><input name="title" value="Çeyiz listesi"></label><label class="field"><span>Hedef tarih (düğün vb.)</span><input name="target" type="date"></label>`,'Oluştur',async f=>{const c=cid||f.cid;if(!c)return toast('Müşteri seçin. Yoksa önce Müşteriler bölümünden ekleyin.',1);const id=rid();await put('dowry',id,{cid:c,title:f.title.trim()||'Çeyiz listesi',target:f.target||'',items:[],at:nowISO()});UI.dw=id;if(route()!=='ceyiz')location.hash='ceyiz';return true})},
  openDowry:b=>{UI.dw=b.dataset.id;if(route()!=='ceyiz')location.hash='ceyiz';else schedule();window.scrollTo(0,0)},
  backDowry:()=>{UI.dw=null;schedule()},
  dwAdd:b=>dowryAdd(b.dataset.id),
  dwPick:async b=>{const id=b.dataset.id,pid=b.dataset.p,d=clone(S.dowry[id]),st=U(S.products[pid])==='m'?100:1,it=d.items.find(x=>x.pid===pid&&x.st!=='sat');if(it)it.qty+=st;else d.items.push({pid,qty:st,st:'rez'});await put('dowry',id,d);toast((S.products[pid]?.name||'Ürün')+' listeye eklendi')},
  dwTog:b=>{const d=clone(S.dowry[b.dataset.id]),it=d.items[+b.dataset.i];it.st=it.st==='rez'?'ist':'rez';put('dowry',b.dataset.id,d)},
  dwDel:b=>{const d=clone(S.dowry[b.dataset.id]);d.items.splice(+b.dataset.i,1);put('dowry',b.dataset.id,d)},
  dwSale:b=>{const d=S.dowry[b.dataset.id];UI.cart=d.items.filter(i=>i.st==='rez'&&S.products[i.pid]).map(i=>{const p=S.products[i.pid];return{pid:i.pid,name:p.name,var:pvar(p),priceK:p.priceK,qty:i.qty,u:U(p)}});UI.cid=d.cid;UI.dowry=b.dataset.id;UI.later=true;location.hash='satis'},
  delDowry:async b=>{if(await ask('Çeyiz listesi silinsin mi? Ayrılan ürünler stoğa döner.','Sil',1)){await del('dowry',b.dataset.id);UI.dw=null;schedule()}},
  backup:()=>save('MARIFA_Yedek_'+today().replace(/-/g,'')+'.json',JSON.stringify({app:'MARIFA',v:1,at:nowISO(),data:S})),
  restore:()=>$('#restoreFile').click(),
  sample:async b=>{if(vals('products').length)return;b.disabled=true;const P=[['Ranforce nevresim takımı','Ev Tekstili','Gri ekose','Çift kişilik',89900,52000,12],['Pamuk saten nevresim takımı','Ev Tekstili','Beyaz','Çift kişilik',149900,88000,6],['Bambu havlu seti 4’lü','Ev Tekstili','Antrasit','50×90 + 70×140',64900,36000,15],['Pike takımı','Ev Tekstili','Bej','Çift kişilik',119900,70000,4],['Porselen yemek takımı 24 parça','Züccaciye','Beyaz altın yaldız','6 kişilik',249900,155000,3],['Cam su bardağı 6’lı','Züccaciye','Şeffaf','280 ml',17900,9000,30],['Çelik tencere seti 7 parça','Züccaciye','Gümüş','',329900,210000,2],['Bebek zıbın seti 5’li','Bebe Giyim','Krem','0–3 ay',44900,24000,10],['Bebek tulum','Bebe Giyim','Pudra','6–9 ay',32900,17000,1]];
    for(const p of P){const id=rid();await put('products',id,{name:p[0],cat:p[1],color:p[2],size:p[3],bc:newEAN(),priceK:p[4],stock0:p[6],min:2,at:nowISO()});if(ADMIN)await put('costs',id,{costK:p[5]})}
    await put('customers',rid(),{name:'Ayşe Yılmaz',phone:'05321234567',addr:'',note:'Örnek müşteri',kvkk:{proc:true,wa:true,mkt:false},at:nowISO()});toast('Örnek veriler eklendi; dilediğiniz zaman silebilirsiniz.')}
};
Object.keys(EXP).forEach(k=>A[k]=()=>EXP[k]());
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const f=A[b.dataset.a];if(!f)return;if(b.tagName!=='A')e.preventDefault();f(b)});

