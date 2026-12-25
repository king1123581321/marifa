/* ================= Modül 41 (UX Paket 6): Online Sipariş Masası · uyarı kartı · fiş yazdırma yedeği · Excel sütun eşleme ·
   mesaj önizleme ve karakter sayacı · uzaktan imza bağlantısı kopyala/paylaş/iptal =================
   Önekler: OM*, FY*, XE*, MO*, IB*. Tutarlar kuruş. Telefon numaraları yalnızca yöneticiye görünür (onKart kuralı aynen). */

/* ---------- 1) Online Sipariş Masası ---------- */
UI.onSeg=UI.onSeg==='bekle'?'masa':(UI.onSeg||'masa');UI.omSec=UI.omSec||{};
const OM_KOL=[['yeni','Yeni · paketlenmedi','b-bad'],['paket','Paketlendi · kargo bekliyor','b-warn'],['kargo','Kargoda (son 7 gün)','b-ok'],['iptal','İptal (son 7 gün)','']];
const OM_CSS=`.omMasa{margin-top:12px;display:grid;grid-template-columns:repeat(4,minmax(200px,1fr));gap:var(--s3,12px);align-items:start;overflow-x:auto;padding-bottom:6px}
.omKol{background:var(--fill);border-radius:var(--r-lg,16px);padding:10px;min-height:120px}.omKol h3{display:flex;align-items:center;gap:8px;font-size:15px;margin:2px 4px 10px}.omKol h3 .n{margin-left:auto;font-variant-numeric:tabular-nums;color:var(--sub)}
.omK{background:var(--card);border-radius:12px;padding:10px 12px;margin-bottom:8px;box-shadow:var(--sh1,0 1px 2px rgba(0,0,0,.08));display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:start}
.omK input[type=checkbox]{width:22px;height:22px;margin-top:2px}.omK .t{font-weight:600;font-size:15px}.omK .d{font-size:13px;color:var(--sub)}.omK .acts{grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}.omK .acts .btn{min-height:36px;font-size:14px;padding:0 10px}
.omK.gec{box-shadow:inset 3px 0 0 var(--red)}.omToplu{position:sticky;top:0;z-index:5;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--card);border-radius:12px;padding:10px 12px;margin-bottom:12px;box-shadow:var(--sh2,0 4px 14px rgba(0,0,0,.1))}
@media(max-width:820px){.omMasa{grid-template-columns:repeat(4,86vw);scroll-snap-type:x mandatory}.omKol{scroll-snap-align:start}}
#onBan.omUy{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:var(--bad-bg,#fdecea);border:1px solid color-mix(in srgb,var(--red) 35%,transparent);color:var(--ink);margin-bottom:12px}
.moOn{margin-top:6px;font-size:13px;color:var(--sub);display:flex;gap:10px;flex-wrap:wrap}.moOn b{color:var(--ink)}.moUy{color:var(--red);font-size:13px;margin-top:4px}
.moBal{background:#DCF8C6;color:#111;border-radius:10px 10px 2px 10px;padding:8px 10px;white-space:pre-wrap;word-break:break-word;font-size:14px;max-height:180px;overflow:auto;margin-top:6px;box-shadow:0 1px 1px rgba(0,0,0,.12)}
[data-theme=koyu] .moBal{background:#005C4B;color:#E9EDEF}@media(prefers-color-scheme:dark){[data-theme=sistem] .moBal,html:not([data-theme]) .moBal{background:#005C4B;color:#E9EDEF}}`;
(()=>{const s=document.createElement('style');s.textContent=OM_CSS;document.head.appendChild(s)})();
const omSecili=()=>Object.keys(UI.omSec).filter(id=>UI.omSec[id]&&S.online[id]&&['yeni','paket'].includes(S.online[id].durum));
const omYas=d=>{const m=Math.max(0,Math.round((Date.now()-Date.parse(d.at))/60000));return m<60?m+' dk':m<1440?Math.floor(m/60)+' sa':Math.floor(m/1440)+' gün'};
function omKart(d){const sec=['yeni','paket'].includes(d.durum),gec=sec&&Date.now()-Date.parse(d.at)>864e5,n=(d.satirlar||[]).reduce((a,l)=>a+(+l.q||0),0);
  return `<div class="omK${gec?' gec':''}">${sec?`<input type="checkbox" data-a="omSec" data-id="${esc(d.id)}" ${UI.omSec[d.id]?'checked':''} aria-label="${esc(d.no)} seç">`:'<span></span>'}
   <div><button type="button" class="t" data-a="omAc" data-id="${esc(d.id)}" style="all:unset;cursor:pointer;font-weight:600">${esc(d.no)}</button> ${B(ONK[d.kanal]||d.kanal,d.kanal==='trendyol'?'b-warn':'b-blue')}
    <div class="d">${esc(d.ad||'')}${d.il?' · '+esc(d.il):''}</div><div class="d">${n} ürün · <b class="num">${TL(d.tutarK)}</b> · ${omYas(d)}${gec?' · <b style="color:var(--red)">1 günü geçti</b>':''}</div>${d.firma||d.takip?`<div class="d">🚚 ${esc(d.firma||'')} ${esc(d.takip||'')}</div>`:''}</div>
   <div class="acts">${d.durum==='yeni'?`<button class="btn p" data-a="onPaket" data-id="${esc(d.id)}">📦 Paketlendi</button>`:''}${sec?`<button class="btn${d.durum==='paket'?' p':''}" data-a="onKargo" data-id="${esc(d.id)}">🚚 Kargo</button>`:''}${d.durum!=='iptal'?`<button class="btn s" data-a="onFis" data-id="${esc(d.id)}" aria-label="${esc(d.no)} kargo fişi">🖨</button>`:''}</div></div>`}
const online41=V.online;V.online=()=>{const sg=UI.onSeg;if(sg!=='masa'){let h=online41();return h.replace(/<div class="seg" role="group">([\s\S]*?)<\/div>/,(m,i)=>`<div class="seg" role="group"><button type="button" data-a="seg" data-k="onSeg" data-v="masa" aria-pressed="false">Sipariş masası</button>${i}</div>`)}
  UI.onSeg='bekle';let h=online41();UI.onSeg='masa';
  h=h.replace(/<div class="seg" role="group">([\s\S]*?)<\/div>/,(m,i)=>`<div class="seg" role="group"><button type="button" data-a="seg" data-k="onSeg" data-v="masa" aria-pressed="true">Sipariş masası</button>${i.replace('aria-pressed="true"','aria-pressed="false"')}</div>`);
  const hafta=Date.now()-7*864e5,all=vals('online');
  const kol=k=>all.filter(d=>d.durum===k&&(k==='yeni'||k==='paket'||Date.parse(d.kargoAt||d.at)>hafta)).sort((a,b)=>k==='yeni'||k==='paket'?String(a.at).localeCompare(String(b.at)):String(b.at).localeCompare(String(a.at)));
  const sec=omSecili(),secY=sec.filter(id=>S.online[id].durum==='yeni').length;
  const toplu=sec.length?`<div class="omToplu" role="region" aria-label="Toplu işlem"><b>${sec.length} sipariş seçili</b>${secY?`<button class="btn p" data-a="omTopPaket">📦 ${secY} siparişi paketlendi yap</button>`:''}<button class="btn" data-a="omTopKargo">🚚 Kargoya ver</button><button class="btn s" data-a="omTopFis">🖨 Kargo fişleri</button><span class="sp" style="flex:1"></span><button class="btn s" data-a="omTemiz">Seçimi kaldır</button></div>`:'';
  const masa=`<div class="omMasa" tabindex="0" role="region" aria-label="Sipariş masası">${OM_KOL.map(([k,l,c])=>{const xs=kol(k);return `<section class="omKol" aria-label="${esc(l)}"><h3><span aria-hidden="true" style="width:10px;height:10px;border-radius:50%;flex:none;background:${c==='b-bad'?'var(--red)':c==='b-warn'?'var(--orange)':c==='b-ok'?'var(--green)':'var(--sub)'}"></span>${esc(l)}<span class="n">${xs.length}</span>${(k==='yeni'||k==='paket')&&xs.length?`<button type="button" class="btn s" data-a="omHepsi" data-k="${k}" style="min-height:30px;font-size:13px">Tümünü seç</button>`:''}</h3>${xs.slice(0,60).map(omKart).join('')||'<p class="muted" style="text-align:center;font-size:14px">Boş</p>'}</section>`}).join('')}</div>`;
  return h.replace(/<div class="list">[\s\S]*$/,toplu+masa)};
A.omSec=b=>{UI.omSec[b.dataset.id]=!UI.omSec[b.dataset.id];schedule()};
A.omHepsi=b=>{vals('online').filter(d=>d.durum===b.dataset.k).forEach(d=>UI.omSec[d.id]=true);schedule()};
A.omTemiz=()=>{UI.omSec={};schedule()};
A.omAc=b=>{const d=S.online[b.dataset.id];if(!d)return;sheet(d.no,onKart(d).replace('class="card" style="margin-bottom:10px"','style="margin:0"'),null)};
async function omIsle(ids,durum,ek){let ok=0;const hata=[];for(const id of ids){try{await window.MARIFA_LOCAL.call('/api/online/isaretle',{id,durum,...(ek&&ek(id)||{})});ok++}catch(e){hata.push((S.online[id]||{}).no+': '+e.message)}}
  UI.omSec={};await onDurum(1);schedule();toast(ok+' sipariş '+(durum==='paket'?'paketlendi':'kargoya verildi')+(hata.length?' · '+hata.length+' hata: '+hata[0]:''),hata.length?1:0)}
A.omTopPaket=async()=>{const ids=omSecili().filter(id=>S.online[id].durum==='yeni');if(!ids.length)return;if(await ask(ids.length+' sipariş "Paketlendi" olarak işaretlensin mi?','Paketlendi'))omIsle(ids,'paket')};
A.omTopKargo=()=>{const ids=omSecili();if(!ids.length)return;sheet('Kargoya ver ('+ids.length+')',`<p class="muted" style="margin-top:0">Hepsi aynı kargo firmasıyla gidiyorsa firmayı bir kez yazın; takip numaraları isteğe bağlı.</p>
  <label class="field"><span>Kargo firması</span><input name="firma" value="${esc(SET().kargo||'')}" placeholder="Örn. Yurtiçi, Aras, MNG"></label>
  ${ids.map(id=>{const d=S.online[id];return `<label class="field"><span>${esc(d.no)} · ${esc(d.ad||'')} — takip no</span><input name="tk_${esc(id)}" value="${esc(d.takip||'')}" autocomplete="off"></label>`}).join('')}`,'Kargoya teslim edildi',async f=>{omIsle(ids,'kargo',id=>({firma:f.firma,takip:f['tk_'+id]||''}));return true})};
A.omTopFis=()=>{const ids=omSecili();ids.forEach((id,i)=>setTimeout(()=>A.onFis({dataset:{id}}),i*900))};

/* Engellemeyen uyarı kartı: "Siparişi aç" / "Okudum" (yeni sipariş gelene kadar bu oturumda gizli) */
const OM_OK='marifa.onOkundu';const omOkundu=()=>{try{return new Set(JSON.parse(sessionStorage.getItem(OM_OK)||'[]'))}catch(e){return new Set()}};
onBanner=function(){if(!ONL()||!OND||!OND.sorumlu)return;const v=$('#view');if(!v||$('#onBan'))return;const xs=onBekleyen();if(!xs.length||route()==='online')return;
  const ok=omOkundu();if(xs.every(d=>ok.has(d.id)))return;const y=xs.filter(d=>d.durum==='yeni').length,p=xs.length-y,ilk=xs.find(d=>!ok.has(d.id))||xs[0];
  v.insertAdjacentHTML('afterbegin',`<div id="onBan" class="card omUy" role="status"><span style="font-size:22px" aria-hidden="true">🔔</span><span style="flex:1 1 220px"><b>${xs.length} online sipariş kargoya verilmedi</b><br><span style="font-size:13px">${y?y+' paketlenmedi':''}${y&&p?' · ':''}${p?p+' paketlendi, kargo bekliyor':''}</span></span>
   <button type="button" class="btn s p" data-a="omBanAc" data-id="${esc(ilk.id)}">Siparişi aç</button><button type="button" class="btn s" data-a="omOkudum">Okudum</button></div>`)};
A.omBanAc=b=>{location.hash='#online';UI.onSeg='masa';setTimeout(()=>A.omAc(b),300)};
A.omOkudum=()=>{try{sessionStorage.setItem(OM_OK,JSON.stringify(onBekleyen().map(d=>d.id)))}catch(e){}$('#onBan')?.remove()};

/* ---------- 2) Fiş yazdırma: USB yoksa ya da bağlanamazsa tarayıcıdan yazdır ---------- */
function fyTarayici(o){const s=SET(),cu=o.cid&&S.customers[o.cid]?S.customers[o.cid].name:'',w=(rpCfg().cols||32)===48?'80mm':'58mm';
  const h=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(o.id||'Fiş')}</title><style>@page{size:${w} auto;margin:3mm}body{font:12px/1.35 -apple-system,Segoe UI,Arial,sans-serif;width:${w};margin:0;color:#000}h1{font-size:15px;text-align:center;margin:0 0 2px}.c{text-align:center}.r{display:flex;justify-content:space-between;gap:6px}hr{border:0;border-top:1px dashed #000;margin:6px 0}.b{font-weight:700;font-size:14px}</style></head><body>
   <h1>${esc(s.name||'MARİFA')}</h1><div class="c">${esc(o.date||'')} · ${esc(o.id||'')}</div><hr>
   ${(o.lines||[]).map(l=>`<div>${esc(l.name||'')}</div><div class="r"><span>&nbsp; ${l.u==='m'?esc(fq(l.qty,'m')):l.qty+' ad'} × ${TL(l.priceK)}</span><span>${TL(lineAmt(l))}</span></div>`).join('')}<hr>
   ${o.discK?`<div class="r"><span>İndirim</span><span>-${TL(o.discK)}</span></div>`:''}<div class="r b"><span>TOPLAM</span><span>${TL(o.totalK)}</span></div>
   <div>${o.type==='inst'?'Taksitli satış':'Ödeme: '+({card:'Kart',cash:'Nakit',iban:'Havale'}[o.type]||esc(o.type||''))}</div>${cu?`<div>Müşteri: ${esc(cu)}</div>`:''}<hr><div class="c">Bizi tercih ettiğiniz için teşekkürler</div></body></html>`;
  const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';f.title='Fiş';f.srcdoc=h;f.onload=()=>{try{f.contentWindow.print()}catch(e){}setTimeout(()=>f.remove(),60000)};document.body.appendChild(f)}
A.fyYaz=b=>{const o=S.orders[b.dataset.id];if(o)fyTarayici(o)};
const rpPrint41=A.rpPrint;A.rpPrint=async b=>{const o=S.orders[b.dataset.id];if(!o)return;
  if(!('usb' in navigator)){toast('Bu tarayıcı USB yazıcıya bağlanamıyor; fiş tarayıcıdan yazdırılıyor.');return fyTarayici(o)}
  const t0=toast;let hata='';toast=(m,e)=>{if(e)hata=m;return t0(m,e)};try{await rpPrint41(b)}finally{toast=t0}
  if(hata&&await ask(hata+' Fiş tarayıcının yazdırma penceresiyle basılsın mı?','Tarayıcıdan yazdır'))fyTarayici(o)};
const os41=orderSheet;orderSheet=function(id,...r){const x=os41.call(this,id,...r);try{const o=S.orders[id],b=$('#shB');if(o&&b&&!$('#rp16')&&!$('#fy41')&&ROLE16()!=='tailor')b.insertAdjacentHTML('beforeend',`<div class="acts" id="fy41" style="margin-top:10px"><button type="button" class="btn" data-a="fyYaz" data-id="${esc(id)}">🧾 Fiş yazdır</button></div>`)}catch(e){}return x};
// Ayarlardaki yazıcı kartına canlı durum
async function fyDurum(){const e=$('#fyD');if(!e)return;if(!('usb' in navigator)){e.innerHTML=UX.rozet('Bu tarayıcı USB desteklemiyor · fişler tarayıcıdan yazdırılır','uyari');return}
  try{const ds=await navigator.usb.getDevices();e.innerHTML=ds.length?UX.rozet('İzin verilmiş USB aygıtı: '+ds.map(d=>d.productName||'USB').join(', '),'ok'):UX.rozet('İzinli USB yazıcı yok · "Deneme fişi" ile bağlayın','uyari')}catch(x){e.innerHTML=UX.rozet('USB durumu okunamadı','uyari')}}
new MutationObserver(()=>{const c=[...document.querySelectorAll('#view .card h2')].find(h=>/Fiş yazıcı \(USB\)/.test(h.textContent));if(c&&!$('#fyD')){c.insertAdjacentHTML('afterend','<div id="fyD" role="status" style="margin:4px 0 8px"></div>');fyDurum()}}).observe($('#view'),{childList:true});

/* ---------- 3) Excel fiyat listesi: sütun eşleme + hata önizleme ---------- */
let XE=null;const XE_AD={bc:'Barkod',name:'Ürün adı',cost:'Alış fiyatı',price:'Satış fiyatı'};
function xeHesapla(){const {rows,hi,col}=XE,H=rows[hi];const ch=[],miss=[],hata=[],gor=new Map();
  rows.slice(hi+1).forEach((r,i)=>{const sat=hi+i+2,bc=String(r[col.bc]??'').trim().replace(/\s/g,'');if(!bc&&r.every(c=>String(c).trim()===''))return;
    if(!bc)return hata.push([sat,'Barkod boş']);if(gor.has(bc))return hata.push([sat,'Barkod '+bc+' '+gor.get(bc)+'. satırda da var; bu satır atlandı']);gor.set(bc,sat);
    if(/^\d{13}$/.test(bc)&&eanCheck(bc.slice(0,12))!==+bc[12])hata.push([sat,'Barkod '+bc+' kontrol hanesi hatalı']);
    const cs=col.cost>=0?String(r[col.cost]??'').trim():'',ps=col.price>=0?String(r[col.price]??'').trim():'';
    const cost=cs?parseTL(cs):NaN,price=ps?parseTL(ps):NaN;
    if(cs&&!(cost>0))hata.push([sat,'Alış fiyatı okunamadı: "'+cs.slice(0,20)+'"']);if(ps&&!(price>0))hata.push([sat,'Satış fiyatı okunamadı: "'+ps.slice(0,20)+'"']);
    if(cost>0&&price>0&&price<cost)hata.push([sat,'Satış fiyatı alıştan düşük ('+TL(price)+' < '+TL(cost)+')']);
    const hit=byBC(bc);if(!hit)return miss.push({bc,name:col.name>=0?r[col.name]:''});const [pid,p]=hit,oc=costOf(pid);
    const c2=cost>0&&cost!==oc?cost:null,p2=price>0&&price!==p.priceK?price:null;if(c2!=null||p2!=null)ch.push({pid,name:p.name,oc,c2,op:p.priceK,p2})});
  XLP={ch,miss};
  const sec=k=>`<label class="field" style="margin:0"><span>${XE_AD[k]}</span><select data-xe="${k}"><option value="-1">— yok —</option>${H.map((h,i)=>`<option value="${i}" ${col[k]===i?'selected':''}>${esc(String(h||'Sütun '+(i+1)).slice(0,40))}</option>`).join('')}</select></label>`;
  $('#xlOut').innerHTML=`<div class="cols" style="gap:8px;margin-bottom:10px">${['bc','name','cost','price'].map(sec).join('')}</div>
   <p class="muted" style="font-size:13px;margin:0 0 8px">Başlık satırı: ${hi+1}. satır · ${rows.length-hi-1} veri satırı</p>
   <p><b>${ch.length}</b> ürünün fiyatı değişecek · <b>${miss.length}</b> barkod kayıtlı değil${hata.length?` · <b style="color:var(--red)">${hata.length} sorunlu satır</b>`:''}</p>
   ${hata.length?`<details ${hata.length<=15?'open':''}><summary>Sorunlu satırlar</summary><div style="max-height:22vh;overflow:auto;font-size:13px">${hata.slice(0,200).map(([s,m])=>`<div class="row"><div class="m"><div class="d"><b>${s}. satır</b> · ${esc(m)}</div></div></div>`).join('')}</div><p class="muted" style="font-size:13px">Okunamayan fiyatlar atlanır; diğer satırlar güncellenir.</p></details>`:''}
   <div style="max-height:32vh;overflow:auto">${ch.slice(0,200).map(x=>`<div class="row"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${x.c2!=null?`Alış ${x.oc!=null?TL(x.oc):'—'} → <b>${TL(x.c2)}</b> `:''}${x.p2!=null?`Satış ${TL(x.op)} → <b>${TL(x.p2)}</b>`:''}</div></div></div>`).join('')}
   ${miss.length?`<p class="muted" style="margin-top:10px">Kayıtlı olmayanlar: ${miss.slice(0,30).map(m=>esc(m.bc+(m.name?' '+m.name:''))).join(', ')}${miss.length>30?' …':''}</p>`:''}</div>
   ${ch.length?'<div class="acts" style="margin-top:12px"><button class="btn p" data-a="xlApply">Fiyatları güncelle</button></div>':''}`}
document.addEventListener('change',async e=>{const t=e.target;
  if(t.dataset&&t.dataset.xe&&XE){XE.col[t.dataset.xe]=+t.value;if(XE.col.bc<0){toast('Barkod sütunu seçilmeli.',1);return}xeHesapla();return}
  if(t.id!=='xlF')return;e.stopImmediatePropagation();const f=t.files[0];if(!f)return;const out=$('#xlOut');out.innerHTML='<p class="muted">Okunuyor…</p>';
  try{if(!XL){await ven('xlsx.full.min.js');XL=window.XLSX}const wb=/\.csv$/i.test(f.name)?XL.read((await f.text()).replace(/^\uFEFF/,''),{type:'string',raw:false}):XL.read(await f.arrayBuffer(),{type:'array'});
    const rows=XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''}).map(r=>r.map(c=>String(c)));if(!rows.length)return out.innerHTML='<p class="muted">Dosya boş.</p>';
    // Başlık satırı: "Barkod" yazan satır; yoksa barkoda benzeyen ilk veri satırının bir üstü
    const bcGibi=c=>/^\d{8,14}$/.test(String(c).replace(/\s/g,''));let hi=rows.findIndex(r=>r.some(c=>COLRX.bc.test(c))),bcI=-1;
    if(hi<0){const v=rows.findIndex(r=>r.some(bcGibi));hi=Math.max(0,v-1);if(v>=0)bcI=rows[v].findIndex(bcGibi)}
    const H=rows[hi],col={};for(const [k,rx] of Object.entries(COLRX))col[k]=k==='bc'&&bcI>=0?bcI:H.findIndex((h,i)=>rx.test(h)&&!Object.values(col).includes(i));
    XE={rows,hi,col};xeHesapla();if(col.bc<0)toast('Barkod sütununu listeden seçin.',1)}
  catch(x){out.innerHTML='<p class="muted">Dosya okunamadı: '+esc(String(x.message||x))+'</p>'}},true);

/* ---------- 4) Mesaj kutuları: canlı önizleme, karakter/SMS sayacı, kural denetimi ---------- */
const MO_GSM=/^[A-Za-z0-9 @£$¥èéùìòÇØøÅå_^{}\\[~\]|€ÆæßÉ!"#¤%&'()*+,\-./:;<=>?¡ÄÖÑÜ§¿äöñüà\r\n]*$/;
const MO_TR=/[çğıışÇĞİŞöüÖÜ]/;
function moSms(t){if(MO_GSM.test(t))return {kod:'GSM',tek:160,cok:153};if(MO_GSM.test(t.replace(/[çğışÇĞİŞöüÖÜı]/g,'a')))return {kod:'Türkçe',tek:155,cok:149};return {kod:'Unicode',tek:70,cok:67}}
function moDenetle(t,wa){const u=[];if(!t.trim())u.push('Mesaj boş.');const yer=t.match(/\{\{?[^}\s]{1,20}\}?\}|\[[A-ZÇĞİÖŞÜ ]{2,20}\]/g);if(yer)u.push('Doldurulmamış alan var: '+[...new Set(yer)].slice(0,3).join(', '));
  if(/http:\/\//i.test(t))u.push('Güvensiz bağlantı (http://). https kullanın.');if(/\b0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/.test(t)&&/T\.?C\.?|kimlik/i.test(t))u.push('Mesajda kimlik bilgisi olabilir; KVKK açısından kontrol edin.');
  if(wa&&t.length>1024)u.push('WhatsApp şablon gövdesi 1024 karakteri geçemez.');if((t.match(/\n{3,}/g)||[]).length)u.push('Art arda üçten fazla boş satır WhatsApp şablonlarında reddedilir.');
  if(/(.)\1{9,}/.test(t))u.push('Aynı karakter çok tekrar ediyor (spam sayılabilir).');return u}
function moBicim(t){return esc(t).replace(/\*([^*\n]+)\*/g,'<b>$1</b>').replace(/(^|\s)_([^_\n]+)_/g,'$1<i>$2</i>').replace(/~([^~\n]+)~/g,'<s>$1</s>').replace(/(https:\/\/[^\s<]+)/g,'<u>$1</u>')}
function moGuncelle(ta){let k=ta.nextElementSibling;if(!k||!k.classList.contains('moK')){ta.insertAdjacentHTML('afterend','<div class="moK" aria-live="polite"></div>');k=ta.nextElementSibling}
  const t=ta.value,s=moSms(t),n=[...t].length,parca=n<=s.tek?1:Math.ceil(n/s.cok),u=moDenetle(t,ta.id==='msgTxt');
  k.innerHTML=`<div class="moOn"><span><b class="num">${n}</b> karakter</span><span>SMS: <b>${n?parca:0}</b> parça (${s.kod}${s.kod==='Unicode'?' · emoji/özel karakter var':''})</span>${n>s.tek?`<span>1 SMS için ${s.tek} sınırı</span>`:''}</div>${u.map(x=>`<div class="moUy">⚠︎ ${esc(x)}</div>`).join('')}${ta.id==='msgTxt'&&t.trim()?`<details><summary style="font-size:13px">WhatsApp önizleme</summary><div class="moBal">${moBicim(t)}</div></details>`:''}`}
const MO_ALAN=t=>t.tagName==='TEXTAREA'&&(t.id==='msgTxt'||['msg','away','holi','text'].includes(t.name));
document.addEventListener('input',e=>{if(MO_ALAN(e.target))moGuncelle(e.target)});
new MutationObserver(()=>document.querySelectorAll('#shB textarea').forEach(t=>{if(MO_ALAN(t)&&!(t.nextElementSibling&&t.nextElementSibling.classList.contains('moK')))moGuncelle(t)})).observe($('#shB'),{childList:true});

/* ---------- 5) Uzaktan imza bağlantısı: kopyala / paylaş / iptal + durum listesi ---------- */
let IB_SON=null;
const imzaLink41=imzaLink;imzaLink=async function(oid,kind){const l=await imzaLink41(oid,kind);IB_SON={oid,kind,l,at:Date.now()};return l};
const msgSend41=msgSend;msgSend=function(o){msgSend41(o);if(o&&o.tur==='imza-baglantisi'&&IB_SON&&Date.now()-IB_SON.at<10000){const a=$('#shB .acts');
  a&&a.insertAdjacentHTML('afterend',`<div class="acts" style="margin-top:8px"><button type="button" class="btn s" data-a="ibKopya">🔗 Bağlantıyı kopyala</button>${navigator.share?'<button type="button" class="btn s" data-a="ibPaylas">Paylaş…</button>':''}<button type="button" class="btn s d" data-a="ibIptalSon">Bağlantıyı iptal et</button></div>`)}};
A.ibKopya=async()=>{try{await navigator.clipboard.writeText(IB_SON.l);toast('Bağlantı kopyalandı')}catch(e){toast('Kopyalanamadı',1)}};
A.ibPaylas=async()=>{try{await navigator.share({title:'Sözleşme imza bağlantısı',url:IB_SON.l})}catch(e){}};
async function ibIptal(id){if(!(await ask('İmza bağlantısı iptal edilsin mi? Müşteri bu bağlantıyla artık imzalayamaz.','İptal et',1)))return false;
  try{await window.MARIFA_LOCAL.call('/api/basvuru/imza-iptal',{id});toast('Bağlantı iptal edildi');return true}catch(e){toast(e.message,1);return false}}
A.ibIptalSon=async()=>{if(!IB_SON)return;try{const r=await window.MARIFA_LOCAL.call('/api/basvuru/imza-liste?oid='+encodeURIComponent(IB_SON.oid));const x=(r.liste||[]).find(d=>d.st==='bekle'&&d.kind===IB_SON.kind);if(!x)return toast('Bekleyen bağlantı yok',1);if(await ibIptal(x.id))closeSheet()}catch(e){toast(e.message,1)}};
A.ibIptal=async b=>{if(await ibIptal(b.dataset.id))ibListe(b.dataset.oid)};
const IB_ST={bekle:['Bekliyor','uyari'],imzali:['İmzalandı','ok'],iptal:['İptal edildi','kotu'],sure:['Süresi doldu','kotu']};
async function ibListe(oid){const e=$('#ib41');if(!e||!window.MARIFA_LOCAL)return;try{const r=await window.MARIFA_LOCAL.call('/api/basvuru/imza-liste?oid='+encodeURIComponent(oid)),xs=r.liste||[];
  e.innerHTML=xs.length?`<h3 style="font-size:15px;margin:14px 0 6px">Uzaktan imza bağlantıları</h3>${xs.slice(0,6).map(x=>{const [l,t]=IB_ST[x.st]||[x.st,''];return `<div class="row"><div class="m"><div class="t">${x.kind==='imza-kefil'?'Kefil':'Müşteri'} ${UX.rozet(l,t)}</div><div class="d">${esc(new Date(x.at).toLocaleString('tr-TR'))}${x.st==='bekle'?' · son gün '+esc(new Date(x.exp).toLocaleDateString('tr-TR')):''}</div></div>${x.st==='bekle'?`<button type="button" class="btn s d" data-a="ibIptal" data-id="${esc(x.id)}" data-oid="${esc(oid)}">İptal et</button>`:''}</div>`}).join('')}`:''}catch(x){}}
const conS41=contractSheet;contractSheet=function(oid,...r){const x=conS41(oid,...r);try{const b=$('#shB');if(b&&window.MARIFA_LOCAL&&!$('#ib41')){b.insertAdjacentHTML('beforeend','<div id="ib41"></div>');ibListe(oid)}}catch(e){}return x};
