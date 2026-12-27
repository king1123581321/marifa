/* ================= Modül 60 — Excel/CSV'den yeni ürün + mal kabul =================
   Ayarlar › Excel fiyat listesi: barkodu kayıtlı olmayan satırlar (ad, alış, satış, adet, kategori) önizlenir;
   sahip/yönetici onaylarsa yeni ürün kartı + maliyet (costs, ADMIN_C) + "Mal kabul" stok hareketi yazılır (etiket kuyruğuna da düşer).
   Sütun eşleme (Modül 41, app27 xeHesapla) olduğu gibi kalır; bu modül "Adet" ve "Kategori" sütunlarını tanır ve önizlemenin altına kart ekler.
   "Alış faturası olarak gir": aynı liste Toptan › alış faturası düzenleyicisine dolar (firma borcu + maliyet + stok, purKaydet). Excel'den
   stoğu zaten girilmiş ürünler (adj.ref 'xl:') için stok yeniden eklenmez (ED.stokAtla) — borç ve maliyet yine yazılır.
   Satış fiyatı sütunu yoksa ürün fiyatsız açılır (sonra toplu fiyatla verilir). Tutarlar kuruş, adet tam sayı. Önek: XN*. */
function xlYeniKart(miss){const xs=(miss||[]).filter(m=>m.name);if(!ADMIN||!xs.length)return '';const adet=xs.reduce((a,m)=>a+m.qty,0),alis=xs.reduce((a,m)=>a+m.cost*m.qty,0),fiyatsiz=xs.filter(m=>!m.price).length;
  return `<div class="card" style="margin-top:14px"><h3 style="font-size:15px;margin:0 0 4px">Yeni ürün olarak ekle</h3>
   <p class="muted" style="margin:0 0 8px"><b>${xs.length}</b> yeni ürün · <b>${adet}</b> adet mal kabul${alis?` · alış toplamı <b>${TL(alis)}</b>`:''}${fiyatsiz?` · ${fiyatsiz} ürünün satış fiyatı yok`:''}</p>
   <div style="max-height:30vh;overflow:auto">${xs.slice(0,300).map(m=>`<div class="row"><div class="m"><div class="t">${esc(m.name)}</div><div class="d">${esc(m.bc)} · ${m.qty} adet${m.cost?' · alış '+TL(m.cost):''}</div></div><div class="k num">${m.price?TL(m.price):'—'}</div></div>`).join('')}</div>
   <div class="acts" style="margin-top:10px"><button class="btn p" data-a="xlNew">${xs.length} ürünü ekle ve stoğa gir</button></div></div>`}
function xlFaturaKart(tum){const xs=(tum||[]).filter(m=>m.qty>0&&m.cost>0);if(!ADMIN||!xs.length)return '';const top=xs.reduce((a,m)=>a+m.cost*m.qty,0);
  return `<div class="card" style="margin-top:14px"><h3 style="font-size:15px;margin:0 0 4px">🧾 Alış faturası olarak gir (tedarikçiye borç)</h3>
   <p class="muted" style="margin:0 0 8px">${xs.length} satır · ${TL(top)}. Toptan › Alış faturası açılır; kontrol edip kaydedince tedarikçinin cari hesabına borç, ürünlere alış fiyatı yazılır. Kayıtlı olmayan ürünler açılır; stoğu Excel’den zaten girilmiş ürünlerin stoğu ikinci kez eklenmez.</p>
   <div class="cols"><label class="field"><span>Tedarikçi</span><input id="xlFirma" list="xlFirmaL" placeholder="ör. Damgacı Tekstil" autocomplete="off"><datalist id="xlFirmaL">${vals('firms').map(f=>`<option value="${esc(f.name||'')}">`).join('')}</datalist></label>
    <label class="field"><span>Fatura no</span><input id="xlFNo" placeholder="ör. X-821427" autocomplete="off"></label></div>
   <div class="acts"><button class="btn" data-a="xlFatura">Alış faturasını aç</button></div></div>`}
A.xlFatura=async b=>{if(!ADMIN||!XLP||!XLP.tum)return;const xs=XLP.tum.filter(m=>m.qty>0&&m.cost>0);if(!xs.length)return;
  const ad=String(($('#xlFirma')||{}).value||'').trim(),fno=String(($('#xlFNo')||{}).value||'').trim();if(!ad)return toast('Tedarikçi adını yazın.',1);
  b.disabled=true;const at=nowISO(),lines=[],atla=[];let yeni=0;
  for(const m of xs){let h=byBC(m.bc),pid=h&&h[0];
    if(!pid&&m.name){pid=rid();if(!(await put('products',pid,{name:String(m.name).slice(0,120),cat:CATS.includes(m.cat)?m.cat:'Ev Tekstili',unit:'adet',color:'',size:'',bc:/^\d{8,14}$/.test(m.bc)&&!bcUsed(m.bc)?m.bc:newEAN(),priceK:m.price|0,stock0:0,min:1,at})))continue;yeni++}
    if(!pid)continue;
    if(vals('adj').some(a=>a.pid===pid&&String(a.ref||'').startsWith('xl:')))atla.push(pid);
    lines.push({pid,name:S.products[pid]?S.products[pid].name:m.name,bc:m.bc,var:'',qty:m.qty,u:'a',unitK:m.cost,discK:0,kdv:0})}
  const nf=ad.toLocaleLowerCase('tr'),f=vals('firms').find(x=>String(x.name||'').toLocaleLowerCase('tr')===nf);XLP=null;closeSheet();
  edAc({kind:'pur',tip:'alis',firmId:f?f.id:'',...(f?{}:{firmOneri:{name:ad}}),lines,kdvDahil:false,genelIskK:0,tarih:today(),vade:f&&f.vadeGun?addDays(today(),f.vadeGun):'',costMode:(SET().cari||{}).costMode||'son',faturaNo:fno,stokAtla:atla});
  toast(lines.length+' satır alış faturasına aktarıldı'+(yeni?' · '+yeni+' yeni ürün açıldı':'')+(f?'':' · “Yeni tedarikçi oluştur”a basın'))};
A.xlNew=async b=>{if(!ADMIN||!XLP)return;const parti='xl:'+rid();const xs=XLP.miss.filter(m=>m.name&&!byBC(m.bc));if(!xs.length)return toast('Eklenecek yeni ürün yok');
  if(!(await ask(xs.length+' yeni ürün eklensin ve '+xs.reduce((a,m)=>a+m.qty,0)+' adet mal kabul olarak stoğa girilsin mi?','Ekle')))return;
  b.disabled=true;let n=0,q=0;const at=nowISO(),gun=today();
  for(const m of xs){const pid=rid(),cat=CATS.includes(m.cat)?m.cat:'Ev Tekstili',bc=/^\d{8,14}$/.test(m.bc)&&!bcUsed(m.bc)?m.bc:newEAN();
    if(!(await put('products',pid,{name:String(m.name).slice(0,120),cat,unit:'adet',color:'',size:'',bc,priceK:m.price|0,stock0:0,min:1,at})))continue;n++;
    if(m.cost>0)await put('costs',pid,{costK:m.cost|0});
    if(m.qty>0){await put('adj',rid(),{pid,qty:m.qty,why:'Mal kabul',ref:parti,at:nowISO(),date:gun});q+=m.qty}
    if(n%20===0)b.textContent='Ekleniyor '+n+'/'+xs.length}
  if(typeof audit==='function')audit('Excel’den yeni ürün eklendi',n+' ürün · '+q+' adet mal kabul');XLP=null;closeSheet();toast(n+' ürün eklendi · '+q+' adet stoğa girdi')};
COLRX.qty=/adet|miktar|qty|quantity/i;COLRX.cat=/kategori|category|grup/i;
const xe60=xeHesapla;xeHesapla=function(){xe60();try{if(!XE||!XLP)return;const {rows,hi,col}=XE,m=new Map();
  for(const r of rows.slice(hi+1)){const bc=String(r[col.bc]??'').trim().replace(/\s/g,'');if(bc&&!m.has(bc))m.set(bc,r)}
  const say=v=>{const n=Math.round(parseFloat(String(v??'').replace(/\s/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.')));return n>0&&n<=100000?n:0};
  const satir=(bc,ad)=>{const r=m.get(bc)||[],c=col.cost>=0?parseTL(r[col.cost]):0,p=col.price>=0?parseTL(r[col.price]):0;
    return {bc,name:String(ad??(col.name>=0?r[col.name]:'')).trim(),qty:col.qty>=0?say(r[col.qty]):0,cost:c>0?c:0,price:p>0?p:0,cat:col.cat>=0?String(r[col.cat]||'').trim():''}};
  XLP.miss=XLP.miss.map(x=>satir(x.bc,x.name));XLP.tum=[...m.keys()].map(bc=>satir(bc));
  const o=$('#xlOut');if(o)o.insertAdjacentHTML('beforeend',xlYeniKart(XLP.miss)+(col.qty>=0?xlFaturaKart(XLP.tum):''))}catch(e){}};

/* ---------- Modül 61: Fatura okumada tedarikçiyi baştan seç ----------
   "Fatura / irsaliyeden ekle" penceresine (yalnızca sahip/yönetici) tedarikçi seçimi eklenir: kayıtlı firma, yeni firma ya da
   "faturadaki addan bul" (önceki davranış). Seçim TOP_OKU'ya yazılır; onaylanınca alış faturası o firmanın cari kartına borç olarak işlenir.
   Son seçilen firma bu cihazda hatırlanır. */
let FT_SON=(()=>{try{return localStorage.getItem('marifa.fatFirma')||''}catch(e){return ''}})();
function ftFirmaHtml(){const fs=vals('firms').filter(f=>f.aktif!==false&&f.rol!=='musteri').sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'tr')),sec=(TOP_OKU&&TOP_OKU.firmId)||(S.firms[FT_SON]?FT_SON:'');
  return `<div id="fatFirmaK" style="margin:10px 0 4px"><label class="field" style="margin:0"><span>Ürünleri aldığımız firma</span><select id="fatFirma">
   <option value="">Faturadaki addan bul</option>${fs.map(f=>`<option value="${esc(f.id)}" ${f.id===sec?'selected':''}>${esc(f.name||'')}</option>`).join('')}<option value="__yeni">＋ Yeni firma…</option></select></label>
   <input id="fatFirmaYeni" placeholder="Firma adı (ör. Damgacı Tekstil)" autocomplete="off" style="display:none;margin-top:6px;width:100%">
   <p class="muted" style="font-size:12.5px;margin:4px 0 0">Onaylayınca fatura bu firmanın cari kartına alış faturası (borç) olarak işlenir.</p></div>`}
const ftSay61=fatSayfalar;fatSayfalar=function(...a){const r=ftSay61.apply(this,a);try{const l=$('#fatL');if(ADMIN&&l&&!$('#fatFirmaK'))l.insertAdjacentHTML('beforebegin',ftFirmaHtml())}catch(e){}return r};
document.addEventListener('change',e=>{if(e.target.id!=='fatFirma')return;const y=$('#fatFirmaYeni');if(y){y.style.display=e.target.value==='__yeni'?'':'none';if(e.target.value==='__yeni')y.focus()}});
async function ftFirmaAl(){const s=$('#fatFirma');if(!s||!ADMIN)return true;const v=s.value;
  if(v==='__yeni'){const ad=String(($('#fatFirmaYeni')||{}).value||'').trim();if(ad.length<2){toast('Yeni firmanın adını yazın.',1);return false}
    const es=vals('firms').find(f=>String(f.name||'').toLocaleLowerCase('tr')===ad.toLocaleLowerCase('tr'));let fid=es&&es.id;
    if(!fid){fid=rid();if(!(await put('firms',fid,{name:ad.slice(0,120),vkn:'',rol:'tedarikci',vadeGun:30,grup:'yok',aktif:true,at:nowISO(),kaynak:'fatura-okuma'})))return false;audit('Firma oluşturuldu',ad)}
    TOP_OKU={firmId:fid};FT_SON=fid}
  else if(v&&S.firms[v]){TOP_OKU={firmId:v};FT_SON=v}else{TOP_OKU=null;FT_SON=''}
  try{localStorage.setItem('marifa.fatFirma',FT_SON)}catch(e){}return true}
for(const k of ['fatOku','ocrOku']){const o=A[k];if(typeof o==='function')A[k]=async(...a)=>{if(!(await ftFirmaAl()))return;return o(...a)}}

/* ---------- Finans › Toptancı cari: alış faturaları (Toptan ve cari, CARI.bakiye) borca yansısın ----------
   Eski özet yalnızca çek/senet/vadeli fatura kayıtlarına (payables) bakıyordu; Toptan ve cari'deki onaylı alış faturaları "Borç yok" görünüyordu. */
const supAgg61=supAgg;supAgg=function(){const xs=supAgg61();if(typeof tcBak!=='function')return xs;const by=new Map(xs.map(x=>[String(x.name).trim().toLocaleLowerCase('tr'),x]));
  for(const f of vals('firms')){if(f.rol==='musteri')continue;const b=tcBak(f.id);if(!b.alisK&&!b.odenenK&&!b.alisIadeK)continue;const key=String(f.name||'').trim().toLocaleLowerCase('tr');let x=by.get(key);
    if(!x){x={name:f.name||'Firma',inv:b.alisK,invN:vals('pur_invoices').filter(p=>p.firmId===f.id&&p.durum==='onayli'&&p.tip!=='iade').length,pay:0,open:0,last:''};xs.push(x);by.set(key,x)}
    x.pay+=b.odenenK;x.open+=Math.max(0,b.alisBorcumuzK);x.firmId=f.id}
  return xs.sort((a,b)=>b.open-a.open||b.inv-a.inv)};

/* ---------- "Daha" menüsüne Toptan ve cari (yetkisi olana; Finans'ın hemen altına) ---------- */
const more61=A.more;A.more=(...a)=>{const r=more61(...a);try{const l=$('#shB .list');if(l&&!l.querySelector('a[href="#toptan"]')&&typeof TOP_PER==='function'&&TOP_PER()){
  const h='<a class="row" href="#toptan" style="color:inherit"><div class="m"><div class="t">Toptan ve cari</div><div class="d">Firmalar, alış faturası, ödeme, toptan satış</div></div><span style="color:var(--sub)">›</span></a>',fin=l.querySelector('a[href="#finans"]');
  if(fin)fin.insertAdjacentHTML('afterend',h);else l.insertAdjacentHTML('afterbegin',h)}}catch(e){}return r};

/* ---------- Modül 62: "Personel gözüyle bak" (yalnızca sahip/yönetici) ----------
   Yönetici, uygulamayı personelin göreceği haliyle dener: yetki bu cihazda geçici olarak personele düşer, yöneticiye özel kayıtlar
   (maliyet, faturalar, fiyat geçmişi, cari, denetim kaydı…) ekrandan çekilir. Yalnızca görünümdür; giriş ve sunucu yetkisi değişmez.
   "Yöneticiye dön" sayfayı yeniden yükler (veriler tam haliyle geri gelir). Bu görünümde yapılan satış vb. işlemler gerçektir. */
const PG_ADMIN_C=['costs','alerts','invoices','smap','payables','acc','recipes','expenses','pricelog','audit','conflicts','pur_invoices','cari_hareket','care_reminders','ai_ornekler','piyasa','basvuru'];
let PG_ON=false;
A.perGor=async()=>{if(!ADMIN||PG_ON)return;if(!(await ask('Uygulamayı personelin gördüğü haliyle açalım mı? Maliyet, kâr, faturalar ve yönetici bölümleri gizlenir. Bu görünümde yaptığın satışlar gerçek kaydedilir. Geri dönmek için üstteki “Yöneticiye dön”e bas.','Personel görünümü')))return;
  PG_ON=true;closeSheet();ADMIN=false;try{if(['owner','admin','sahip','yonetici'].includes(ROLE))ROLE='staff'}catch(e){}
  for(const c of PG_ADMIN_C)if(S[c])S[c]={};
  const b=document.createElement('div');b.id='pgBant';b.setAttribute('role','status');
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 6px);z-index:9999;display:flex;gap:10px;align-items:center;padding:8px 8px 8px 14px;border-radius:999px;background:#ff9f0a;color:#000;font-weight:600;font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.25);max-width:calc(100vw - 24px)';
  b.innerHTML='<span>👁 Personel görünümü</span><button type="button" data-a="perGorCik" style="border:0;border-radius:999px;padding:6px 12px;background:#000;color:#fff;font-weight:600;cursor:pointer">Yöneticiye dön</button>';
  document.body.appendChild(b);location.hash='satis';schedule();toast('Şu an personelin gördüğü ekrandasın')};
A.perGorCik=()=>{location.reload()};
// Personel görünümündeyken yönetici kayıtları güncelleme ile geri dolmasın
const sch62=schedule;schedule=function(...a){if(PG_ON)for(const c of PG_ADMIN_C)if(S[c]&&Object.keys(S[c]).length)S[c]={};return sch62.apply(this,a)};
const more62=A.more;A.more=(...a)=>{const r=more62(...a);try{const l=$('#shB .list');if(l&&ADMIN&&!PG_ON&&!l.querySelector('[data-a="perGor"]'))l.insertAdjacentHTML('afterbegin','<button type="button" class="row" data-a="perGor" style="color:inherit;width:100%;text-align:left"><div class="m"><div class="t">👁 Personel gözüyle bak</div><div class="d">Uygulamayı personelin gördüğü haliyle dene</div></div><span style="color:var(--sub)">›</span></button>')}catch(e){}return r};
