/* ================= Modül 30: Açık kaynak araçlar =================
   zxing-wasm (barkod), DOMPurify (güvenlik), Chart.js (grafik), libphonenumber-js (telefon),
   SheetJS (Excel fiyat listesi), WebUSB fiş yazıcı, TCMB kurları, Trendyol stok/fiyat eşitleme.
   Kitaplıklar web/vendor içinden yüklenir (scripts/vendor.js). Claude içindeki sürümde vendor yoktur; o zaman eski yollar kullanılır. */
const VEN16=!!(window.MARIFA_LOCAL||window.MARIFA_NATIVE);
const ven=n=>VEN16?loadScript('vendor/'+n):Promise.reject(new Error('kitaplık yok'));
const ROLE16=()=>typeof ROLE!=='undefined'?ROLE:(ADMIN?'admin':'staff');

/* ---- 1. zxing-wasm: fotoğraftan barkod (daha güçlü okuyucu, önce o denenir) ---- */
let ZW=null;
async function zwReady(){if(ZW!==null)return ZW;try{await ven('zxing-wasm-reader.js');const Z=window.ZXingWASM;Z.prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?new URL('vendor/'+p,location.href).href:pre+p},fireImmediately:true});ZW=Z}catch(e){ZW=false}return ZW}
const readPhoto16=readPhoto;
readPhoto=async function(file){const Z=await zwReady();if(Z){try{const r=await Z.readBarcodes(file,{tryHarder:true,tryRotate:true,tryInvert:true,tryDownscale:true,maxNumberOfSymbols:4});const ok=(r||[]).find(x=>x.isValid&&x.text);if(ok)return ok.text}catch(e){}}return readPhoto16(file)};

/* ---- 2. DOMPurify: ekrana basılan HTML'de tehlikeli kod kalırsa temizle (ikinci savunma hattı) ---- */
let DP=null;ven('purify.min.js').then(()=>{DP=window.DOMPurify||null}).catch(()=>{});
const BAD_TAG=/^(script|iframe|object|embed|frame|frameset|base|meta)$/i;
function guardHTML(h,where){if(!DP||typeof h!=='string'||h.length<8)return h;try{const c=DP.sanitize(h,{ALLOW_DATA_ATTR:true,ADD_TAGS:['style'],ADD_ATTR:['inputmode','autocomplete','enterkeyhint','capture','target']});
  const bad=(DP.removed||[]).filter(x=>(x.element&&BAD_TAG.test(x.element.nodeName||''))||(x.attribute&&(/^on/i.test(x.attribute.name)||/^\s*javascript:/i.test(x.attribute.value||''))));
  if(!bad.length)return h;console.warn('MARİFA güvenlik: tehlikeli içerik temizlendi',where,bad.length);if(typeof audit==='function'&&ADMIN)audit('Tehlikeli içerik temizlendi',where+' · '+bad.length);return c}catch(e){return h}}
const sheet16=sheet;sheet=function(title,body,...r){return sheet16(title,guardHTML(body,'pencere: '+title),...r)};
for(const k of Object.keys(V)){const f=V[k];if(typeof f==='function')V[k]=(...a)=>guardHTML(f(...a),'ekran: '+k)}

/* ---- 3. Chart.js: Özet'te son 14 günün satışı (yalnızca yönetici) ---- */
let CH16=null;
function salesDays(n){const t=today(),ds=[],tot={},cnt={};for(let i=n-1;i>=0;i--){const d=addDays(t,-i);ds.push(d);tot[d]=0;cnt[d]=0}
  for(const o of vals('orders')){if(o.status==='cancel'||!(o.date in tot))continue;tot[o.date]+=o.totalK||0;cnt[o.date]++}return {ds,tot,cnt}}
async function drawSales(){const c=document.getElementById('ch16');if(!c)return;try{await ven('chart.umd.min.js')}catch(e){c.closest('.card')?.remove();return}
  const {ds,tot,cnt}=salesDays(14);if(CH16){try{CH16.destroy()}catch(e){}}
  CH16=new window.Chart(c,{type:'bar',data:{labels:ds.map(d=>d.slice(8)+'.'+d.slice(5,7)),datasets:[{label:'Satış (TL)',data:ds.map(d=>Math.round(tot[d]/100)),backgroundColor:'rgba(10,132,255,.75)',borderRadius:6,yAxisID:'y'},{label:'Satış adedi',data:ds.map(d=>cnt[d]),type:'line',borderColor:'#34c759',backgroundColor:'#34c759',tension:.35,yAxisID:'y1'}]},
    options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{position:'bottom'}},scales:{y:{beginAtZero:true,ticks:{callback:v=>v.toLocaleString('tr-TR')+' ₺'}},y1:{beginAtZero:true,position:'right',grid:{display:false},ticks:{precision:0}}}}})}
const ozet30=V.ozet;V.ozet=()=>{const h=ozet30();if(!VEN16||!ADMIN)return h;setTimeout(drawSales,30);
  return h+`<div class="card" style="margin-top:16px"><h2>Son 14 gün</h2><div style="position:relative;height:220px"><canvas id="ch16" aria-label="Son 14 günün satış grafiği" role="img"></canvas></div></div>`+kurCard()};

/* ---- 4. libphonenumber-js: telefon numarası denetimi ---- */
let LPN=null;
document.addEventListener('focusout',async e=>{const t=e.target;if(!(t instanceof HTMLInputElement)||t.inputMode!=='tel')return;const v=t.value.trim();const hint=t.parentElement?.querySelector('.ph16');
  if(!v){hint?.remove();return}if(!LPN){try{await ven('libphonenumber-min.js');LPN=window.libphonenumber}catch(x){return}}
  let ok=false,fmt='';try{const p=LPN.parsePhoneNumberFromString(v,'TR');ok=!!(p&&p.isPossible());fmt=p?p.formatNational():''}catch(x){}
  const msg=ok?'':'Bu numara eksik ya da hatalı görünüyor.';
  if(!msg){hint?.remove();return}
  if(hint)hint.textContent=msg;else t.insertAdjacentHTML('afterend',`<small class="ph16" style="color:#d70015;display:block;margin-top:4px">${esc(msg)}</small>`)},true);

/* ---- 5. SheetJS: toptancı fiyat listesi (Excel/CSV) içe aktarma ---- */
let XL=null;
const COLRX={bc:/barkod|barcode|ean|gtin/i,name:/ürün|urun|ad[ıi]?$|açıklama|aciklama|name|tanım|tanim/i,cost:/alış|alis|maliyet|cost|geliş|gelis|bayi|toptan/i,price:/satış|satis|etiket|perakende|price|fiyat/i};
A.xlsImp=()=>{if(!ADMIN)return;sheet('Excel fiyat listesi',`<p class="muted">Toptancının gönderdiği Excel ya da CSV dosyasını seçin. Barkodu eşleşen ürünlerin alış ve satış fiyatı önizlemeden sonra güncellenir.</p><label class="field"><span>Dosya</span><input type="file" id="xlF" accept=".xlsx,.xls,.csv,.ods"></label><div id="xlOut"></div>`,null)};
let XLP=null;
document.addEventListener('change',async e=>{if(e.target.id!=='xlF')return;const f=e.target.files[0];if(!f)return;const out=$('#xlOut');out.innerHTML='<p class="muted">Okunuyor…</p>';
  try{if(!XL){await ven('xlsx.full.min.js');XL=window.XLSX}const wb=/\.csv$/i.test(f.name)?XL.read((await f.text()).replace(/^\uFEFF/,''),{type:'string',raw:false}):XL.read(await f.arrayBuffer(),{type:'array'});const rows=XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''});
    let hi=rows.findIndex(r=>r.some(c=>COLRX.bc.test(String(c))));if(hi<0)return out.innerHTML='<p class="muted">Barkod sütunu bulunamadı. İlk satırda "Barkod" başlığı olmalı.</p>';
    const H=rows[hi].map(String),col={};for(const [k,rx] of Object.entries(COLRX))col[k]=H.findIndex((h,i)=>rx.test(h)&&!Object.values(col).includes(i));
    const ch=[],miss=[];for(const r of rows.slice(hi+1)){const bc=String(r[col.bc]||'').trim().replace(/\s/g,'');if(!bc)continue;const hit=byBC(bc);
      const cost=col.cost>=0?parseTL(String(r[col.cost])):NaN,price=col.price>=0?parseTL(String(r[col.price])):NaN;
      if(!hit){miss.push({bc,name:col.name>=0?r[col.name]:''});continue}const [pid,p]=hit,oc=costOf(pid);
      const c2=cost>0&&cost!==oc?cost:null,p2=price>0&&price!==p.priceK?price:null;if(c2!=null||p2!=null)ch.push({pid,name:p.name,oc,c2,op:p.priceK,p2})}
    XLP={ch,miss};
    out.innerHTML=`<p><b>${ch.length}</b> ürünün fiyatı değişecek · <b>${miss.length}</b> barkod MARİFA'da kayıtlı değil.</p>
      <div style="max-height:40vh;overflow:auto">${ch.slice(0,200).map(x=>`<div class="row"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${x.c2!=null?`Alış ${x.oc!=null?TL(x.oc):'—'} → <b>${TL(x.c2)}</b> `:''}${x.p2!=null?`Satış ${TL(x.op)} → <b>${TL(x.p2)}</b>`:''}</div></div></div>`).join('')}
      ${miss.length?`<p class="muted" style="margin-top:10px">Kayıtlı olmayanlar: ${miss.slice(0,30).map(m=>esc(m.bc+(m.name?' '+m.name:''))).join(', ')}${miss.length>30?' …':''}</p>`:''}</div>
      ${ch.length?'<div class="acts" style="margin-top:12px"><button class="btn p" data-a="xlApply">Fiyatları güncelle</button></div>':''}`}
  catch(x){out.innerHTML='<p class="muted">Dosya okunamadı: '+esc(String(x.message||x))+'</p>'}});
A.xlApply=async()=>{if(!ADMIN||!XLP)return;const {ch}=XLP;if(!(await ask(ch.length+' ürünün fiyatı güncellensin mi? Satış fiyatı değişiklikleri "Toplu fiyat" geçmişinden geri alınabilir.','Güncelle')))return;
  const prev={},next={};let n=0;
  for(const x of ch){const p=S.products[x.pid];if(!p)continue;if(x.p2!=null){const y=clone(p);delete y.id;y.priceK=x.p2;if(await put('products',x.pid,y)){prev[x.pid]=x.op;next[x.pid]=x.p2}}
    if(x.c2!=null){const c=clone(S.costs[x.pid]||{});delete c.id;c.costK=x.c2;await put('costs',x.pid,c)}n++}
  if(Object.keys(prev).length){const id=rid();await put('pricelog',id,{at:nowISO(),by:SELLER||'',filter:{kw:'Excel fiyat listesi'},type:'excel',val:0,rnd:0,prev,next,n:Object.keys(prev).length})}
  if(typeof audit==='function')audit('Excel fiyat listesi içe aktarıldı',n+' ürün');XLP=null;closeSheet();toast(n+' ürün güncellendi.')};
const urun30=V.urunler;V.urunler=()=>{const h=urun30();if(!ADMIN||!VEN16)return h;return h.replace('<div class="bar">','<div class="bar"><button class="btn" data-a="xlsImp">Excel fiyat listesi</button>')};

/* ---- 6. WebUSB fiş yazıcı (ESC/POS) ---- */
let RP=null,RPDEV=null;const RPK='marifa.fisyazici';
const rpCfg=()=>{try{return JSON.parse(localStorage.getItem(RPK)||'{}')}catch(e){return {}}};
async function rpLoad(){await ven('receipt-printer-encoder.umd.js');await ven('webusb-receipt-printer.umd.js');if(!RP){RP=new window.WebUSBReceiptPrinter();RP.addEventListener('connected',d=>{RPDEV=d;try{localStorage.setItem(RPK,JSON.stringify({...rpCfg(),dev:d}))}catch(e){}})}return RP}
async function rpEnsure(){const p=await rpLoad();if(RPDEV)return p;const c=rpCfg();if(c.dev){try{await p.reconnect(c.dev);await new Promise(r=>setTimeout(r,600));if(RPDEV)return p}catch(e){}}await p.connect();await new Promise(r=>setTimeout(r,600));if(!RPDEV)throw new Error('Yazıcı bağlanmadı');return p}
function rpEncode(build){const c=rpCfg(),E=window.ReceiptPrinterEncoder;const e=new E({language:RPDEV?.language||'esc-pos',codepageMapping:RPDEV?.codepageMapping||'epson',columns:c.cols||32});e.initialize().codepage('auto');build(e,c.cols||32);return e.newline().newline().newline().cut().encode()}
const padR=(a,b,w)=>{a=String(a);b=String(b);const s=Math.max(1,w-b.length);return (a.length>s-1?a.slice(0,s-1):a).padEnd(s)+b};
A.rpPrint=async b=>{if(!('usb' in navigator))return toast('Bu cihaz USB yazıcıyı desteklemiyor (Chrome/Edge gerekir).',1);const o=S.orders[b.dataset.id];if(!o)return;
  try{const p=await rpEnsure();const cust=o.cid&&S.customers[o.cid]?S.customers[o.cid].name:'';
    await p.print(rpEncode((e,w)=>{e.align('center').bold(true).line(SET().name||'MARİFA').bold(false).line(String(o.date||'')+'  '+(o.id||'')).align('left').rule();
      for(const l of o.lines||[]){const q=(l.u==='m'?(l.qty/100).toLocaleString('tr-TR')+' m':l.qty+' ad');e.line(String(l.name||'').slice(0,w));e.line(padR('  '+q+' x '+TL(l.priceK),TL(lineAmt?lineAmt(l):l.priceK*l.qty),w))}
      e.rule();if(o.discK)e.line(padR('İndirim','-'+TL(o.discK),w));e.bold(true).line(padR('TOPLAM',TL(o.totalK),w)).bold(false);
      e.line(o.type==='inst'?'Taksitli satış':'Ödeme: '+(o.type==='card'?'Kart':o.type==='cash'?'Nakit':String(o.type||'')));if(cust)e.line('Müşteri: '+cust);e.newline().align('center').line('Bizi tercih ettiğiniz için teşekkürler')}));
    toast('Fiş yazdırıldı.')}catch(x){toast('Fiş yazdırılamadı: '+(x.message||x),1)}};
A.rpTest=async()=>{try{const p=await rpEnsure();await p.print(rpEncode((e,w)=>e.align('center').line('MARİFA deneme fişi').line('Türkçe: ğüşiöç ĞÜŞİÖÇ').rule().line(padR('Ürün','1.234,50 ₺',w))));toast('Deneme fişi gönderildi.')}catch(x){toast('Yazıcı: '+(x.message||x),1)}};
A.rpCols=b=>{try{localStorage.setItem(RPK,JSON.stringify({...rpCfg(),cols:+b.dataset.v}))}catch(e){}schedule();toast('Kâğıt genişliği kaydedildi.')};
A.rpForget=()=>{try{localStorage.removeItem(RPK)}catch(e){}RPDEV=null;toast('Yazıcı bağlantısı unutuldu.');schedule()};
const os30=orderSheet;orderSheet=function(id,...r){const x=os30.call(this,id,...r);try{if(VEN16&&'usb' in navigator&&ROLE16()!=='tailor'&&S.orders[id]){const b=$('#shB');if(b&&!$('#rp16'))b.insertAdjacentHTML('beforeend',`<div class="acts" id="rp16" style="margin-top:10px"><button type="button" class="btn" data-a="rpPrint" data-id="${esc(id)}">🧾 Fiş yazdır</button></div>`)}}catch(e){}return x};
function rpCard(){if(!VEN16||!('usb' in navigator))return '';const c=rpCfg(),cols=c.cols||32;
  return `<div class="card" style="margin-top:16px"><h2>Fiş yazıcı (USB)</h2><p class="muted">ESC/POS uyumlu termal yazıcılar (Epson, Xprinter, Rongta vb.). İlk bağlantıda tarayıcı yazıcıyı seçmenizi ister. Windows'ta bazı yazıcılar için WinUSB sürücüsü gerekebilir.</p>
    <div class="row"><div class="m"><div class="t">Durum</div><div class="d">${c.dev?'Kayıtlı yazıcı: '+esc(c.dev.vendorName||c.dev.productName||'USB yazıcı'):'Henüz bağlanmadı'}</div></div><button class="btn s" data-a="rpTest">Deneme fişi</button></div>
    <div class="row"><div class="m"><div class="t">Kâğıt genişliği</div></div><div class="seg"><button class="${cols===32?'on':''}" data-a="rpCols" data-v="32">58 mm</button><button class="${cols===48?'on':''}" data-a="rpCols" data-v="48">80 mm</button></div></div>
    ${c.dev?'<div class="acts"><button class="btn s" data-a="rpForget">Yazıcıyı unut</button></div>':''}</div>`}

/* ---- 7. TCMB döviz kurları (yerel/bulut sunucu) ---- */
let KUR=null,KURT=0;
async function kurGet(){if(!window.MARIFA_LOCAL||Date.now()-KURT<6e5)return KUR;KURT=Date.now();try{KUR=await window.MARIFA_LOCAL.call('/api/kur');schedule()}catch(e){}return KUR}
function kurCard(){if(!window.MARIFA_LOCAL)return '';kurGet();const k=KUR;if(!k||!k.r)return '';const f=c=>k.r[c]?Number(k.r[c]).toLocaleString('tr-TR',{minimumFractionDigits:4}):'—';
  return `<div class="card" style="margin-top:16px"><h2>Döviz (TCMB)</h2><div class="grid">${['USD','EUR','GBP'].map(c=>`<div class="card kpi"><div class="l">${c}</div><div class="v num">${f(c)}</div></div>`).join('')}</div><p class="muted" style="margin:8px 0 0">${esc(k.tarih||'')} · döviz satış kuru${k.eski?' · internet yok, son alınan kur':''}</p></div>`}

/* ---- 8. Trendyol stok/fiyat eşitleme (yerel/bulut sunucu) ---- */
let TY=null;
async function tyState(){if(!window.MARIFA_LOCAL)return null;try{TY=await window.MARIFA_LOCAL.call('/api/trendyol/durum')}catch(e){TY={hata:e.message}}return TY}
function tyCard(){if(!window.MARIFA_LOCAL||!ADMIN)return '';if(!TY){tyState().then(()=>schedule());return '<div class="card" style="margin-top:16px"><h2>Trendyol</h2><p class="muted">Yükleniyor…</p></div>'}
  const t=TY;return `<div class="card" style="margin-top:16px"><h2>Trendyol mağazası</h2><p class="muted">Mağazada satış, iade ya da stok değişince Trendyol'daki stok kendiliğinden güncellenir. Fiyat, Trendyol kuralı gereği aynı barkodda günde en fazla bir kez gönderilir.</p>
    <div class="row"><div class="m"><div class="t">Bağlantı</div><div class="d">${t.hata?esc(t.hata):t.bagli?'Bağlı · satıcı '+esc(t.sid||'')+(t.on?' · eşitleme açık':' · eşitleme kapalı'):'Bağlı değil'}</div></div><button class="btn s" data-a="tyCfg">${t.bagli?'Değiştir':'Bağla'}</button></div>
    ${t.bagli?`<div class="row"><div class="m"><div class="t">Son gönderim</div><div class="d">${t.son?esc(new Date(t.son.at).toLocaleString('tr-TR'))+' · '+t.son.n+' ürün'+(t.son.hata?' · HATA: '+esc(t.son.hata):''):'Henüz yok'} · eşleşen ürün: ${t.urun||0}</div></div><button class="btn s" data-a="tyNow">Şimdi gönder</button></div>`:''}</div>`}
A.tyCfg=()=>{if(!ADMIN)return;const t=TY||{};sheet('Trendyol bağlantısı',`<p class="muted">Trendyol Satıcı Paneli › Hesap Bilgilerim › Entegrasyon Bilgileri sayfasındaki bilgileri yazın. Anahtarlar yalnızca bu MARİFA sunucusunda saklanır.</p>
  <label class="field"><span>Satıcı ID</span><input name="sid" inputmode="numeric" value="${esc(t.sid||'')}" autocomplete="off"></label>
  <label class="field"><span>API Key</span><input name="key" autocomplete="off" placeholder="${t.bagli?'(değiştirmek için yazın)':''}"></label>
  <label class="field"><span>API Secret</span><input name="secret" type="password" autocomplete="off" placeholder="${t.bagli?'(değiştirmek için yazın)':''}"></label>
  <label class="field"><span>Trendyol fiyat farkı (%)</span><input name="fark" inputmode="decimal" value="${esc(String(t.fark??0))}"><small class="muted">Komisyon için mağaza fiyatına eklenir. 0 = aynı fiyat.</small></label>
  <label class="field"><span><input type="checkbox" name="fiyat" ${t.fiyat!==false?'checked':''}> Fiyatı da gönder</span></label>
  <label class="field"><span><input type="checkbox" name="on" ${t.on?'checked':''}> Otomatik eşitleme açık</span></label>
  <p class="muted">Ürünler barkodla eşleşir: MARİFA'daki ürün barkodu Trendyol'daki barkodla aynı olmalı. Metreyle satılan ürünler gönderilmez.</p>`,'Kaydet',async f=>{try{await window.MARIFA_LOCAL.call('/api/trendyol/ayar',{sid:f.sid,key:f.key,secret:f.secret,fark:f.fark,fiyat:!!f.fiyat,on:!!f.on});await tyState();toast('Kaydedildi.');schedule();return true}catch(e){toast(e.message,1);return false}})};
A.tyNow=async()=>{try{const r=await window.MARIFA_LOCAL.call('/api/trendyol/simdi',{});toast(r.n?r.n+' ürün Trendyol\'a gönderildi.':'Gönderilecek değişiklik yok.');await tyState();schedule()}catch(e){toast(e.message,1)}};

const ayar30=V.ayarlar;V.ayarlar=()=>ayar30()+rpCard()+tyCard();
