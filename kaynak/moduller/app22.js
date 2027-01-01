/* ================= Modül 36: Fatura/irsaliyeden ürün ekleme (telefon kamerası + yapay zekâ) ve toplu barkod =================
   "Faturadan ekle" → QR çıkar → telefonla sayfalar çekilir (ya da bilgisayardan dosya seçilir) → yapay zekâ her sayfayı okur
   → satırlar kontrol edilir, satış fiyatları tek tek ya da toplu (maliyet + %) girilir → stoka alınır
   → "Toplu barkod": barkodu olmayanlara barkod üretilir, seçilenler etiket kuyruğuna gönderilip yazdırılır. */
let FAT={sayfa:[]};
const FAT_ON=()=>ADMIN&&MODS().ocr;
const fatAI=()=>!!(SM&&SMI);
function fatKapa(){$('#fatDlg')?.remove()}
function fatSayfalar(){const l=$('#fatL'),b=$('#fatOku');if(!l)return;
  l.innerHTML=FAT.sayfa.map((x,i)=>`<div style="position:relative;width:86px;height:112px;border-radius:10px;background:#eee center/cover;background-image:url('${x.url}')"><button type="button" data-a="fatSil" data-i="${i}" aria-label="Sayfayı çıkar" style="position:absolute;top:3px;right:3px;border:0;border-radius:50%;width:24px;height:24px;background:rgba(0,0,0,.6);color:#fff;cursor:pointer">×</button><span style="position:absolute;left:4px;bottom:4px;font-size:11px;background:rgba(0,0,0,.6);color:#fff;border-radius:6px;padding:0 5px">${i+1}</span></div>`).join('')||'<p class="muted" style="margin:0">Henüz sayfa yok.</p>';
  if(b){b.disabled=!FAT.sayfa.length;b.textContent=FAT.sayfa.length?`✦ Yapay zekâ ile oku (${FAT.sayfa.length} sayfa)`:'✦ Yapay zekâ ile oku'}}
okuFoto=img=>{if(!/^data:image\//.test(img))return;FAT.sayfa.push({url:img,kaynak:'telefon'});if($('#fatDlg')){fatSayfalar();toast('📄 Telefondan sayfa geldi ('+FAT.sayfa.length+')')}else toast('📄 Telefondan fatura sayfası geldi. Ürünler › Faturadan ekle’den okutun.')};
A.invoice=async()=>{if(!FAT_ON())return;
  if(!fatAI())return toast('Yapay zekâ bağlı değil: Ayarlar › Yapay zekâ bölümünden yerel modeli (Ollama) ya da anahtarı ayarlayın.',1);
  let u='';if(window.MARIFA_LOCAL&&typeof okuYeni==='function'){try{if(!OKU)await okuYeni();u=okuUrl('foto')}catch(e){}}
  fatKapa();const d=document.createElement('div');d.id='fatDlg';
  d.innerHTML=`<style>${OKU_CSS.replace(/#okuDlg/g,'#fatDlg')}#fatDlg .bx{max-width:560px}</style><div class="bx" role="dialog" aria-modal="true" aria-label="Fatura ya da irsaliyeden ürün ekle">
   <h2>📄 Fatura / irsaliyeden ekle<button type="button" data-a="fatKapat" aria-label="Kapat">×</button></h2>
   ${u?`<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div id="fatQr" style="background:#fff;padding:10px;border-radius:14px;width:200px;height:200px;flex:none"></div>
     <div style="flex:1;min-width:200px"><p style="margin:0 0 6px"><b>Telefonla çekin:</b> QR kodu telefon kamerasıyla okutun, açılan sayfada “Sayfa çek”e basıp faturanın her sayfasını çekin.</p><p class="muted" style="margin:0;font-size:13px">Sayfalar buraya kendiliğinden gelir. Telefon zaten bağlıysa telefondaki “Fatura / irsaliye çek” sekmesini kullanın.</p></div></div>`:''}
   <div class="acts" style="margin:12px 0"><label class="btn s" style="cursor:pointer">🖥 Bilgisayardan dosya seç<input id="fatDosya" type="file" accept="image/*,.xlsx,.xls,.csv,.ods,application/pdf" multiple hidden></label></div>
   <div id="fatL" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px"></div>
   <button type="button" class="btn p" id="fatOku" data-a="fatOku" style="width:100%" disabled>✦ Yapay zekâ ile oku</button>
   <p class="muted" style="font-size:13px;margin:8px 0 0">Yapay zekâ ürün adı, kodu, barkodu, miktarı ve birim maliyeti okur. Onaylamadan önce hepsini kontrol edip satış fiyatlarını girersiniz.</p></div>`;
  d.addEventListener('click',e=>{if(e.target===d)fatKapa()});document.body.appendChild(d);fatSayfalar();
  if(u){const q=await qrCanvas(u,180),x=$('#fatQr');if(q&&x)x.appendChild(q)}};
A.fatKapat=()=>fatKapa();
A.fatSil=b=>{FAT.sayfa.splice(+b.dataset.i,1);fatSayfalar()};
document.addEventListener('change',async e=>{if(e.target.id!=='fatDosya')return;const fs=[...e.target.files];e.target.value='';for(const f of fs){if(!/^image\//.test(f.type||'')&&!/\.(jpe?g|png|webp|heic|gif|bmp)$/i.test(f.name||''))continue;const url=await thumb(f,2000);FAT.sayfa.push({url,kaynak:'dosya'})}fatSayfalar()});
const FAT_PROMPT=`Bu görsel bir Türk tedarikçi faturasının ya da irsaliyesinin BİR SAYFASIDIR (ev tekstili, perdelik kumaş, züccaciye veya bebe giyimi). Bu sayfadaki bilgileri oku ve YALNIZCA şu biçimde bir JSON nesnesi döndür:
{"supplier":{"name":"","taxNo":""},"documentType":"FATURA veya IRSALIYE","documentNo":"","date":"YYYY-AA-GG","lines":[{"description":"","supplierCode":"","barcode":"","qty":0,"unit":"ADET veya METRE veya TOP","unitPrice":0,"vatRate":0,"lineTotal":0}],"totals":{"net":0,"vat":0,"gross":0}}
Kurallar: Sayıları JSON sayısı olarak yaz (Türkçe 1.250,50 → 1250.5). unitPrice KDV hariç birim fiyattır; yalnızca KDV dahil fiyat varsa KDV'yi düşerek hesapla. lineTotal KDV hariç satır toplamıdır. Metre ile satılan kumaşlarda unit "METRE" ve qty metre cinsindendir. Renk ve beden bilgisini description içinde bırak. Bu sayfada olmayan alanı boş metin ya da 0 bırak (toplamlar genelde son sayfadadır); ASLA tahmin edip uydurma. Fiyatsız irsaliyede fiyatları 0 bırak.`;
/* Okuma hatası kartın içinde kalıcı yazılsın (bildirim kısa sürede kayboluyor) */
function fatHata(m){let e=document.getElementById('fatHataK');if(!m){e&&e.remove();return}const b=document.querySelector('#fatOku,[data-a=fatOku]');if(!e&&b){e=document.createElement('p');e.id='fatHataK';e.setAttribute('role','alert');e.style.cssText='color:var(--red);font-weight:600;margin:8px 0';b.insertAdjacentElement('afterend',e)}if(e)e.textContent=m}
A.fatOku=async b=>{if(!FAT.sayfa.length)return;b.disabled=true;const n=FAT.sayfa.length,parca=[],hatalar=[];
  try{/* aynı anda 2 sayfa okunur; sonuçlar sayfa sırasıyla birleşir */const sonuc=new Array(n);let sira=0,biten=0;b.textContent=`Okunuyor… 0/${n} sayfa`;
    const isci=async()=>{while(sira<n){const i=sira++;const blob=await urlBlob(FAT.sayfa[i].url);
      let r,neden='';try{r=await SM.json(FAT_PROMPT,{images:[blob],modelTier:'default'})}catch(e){r=null;neden=String((e&&(e.message||e.code))||'').slice(0,200)}
      if(r&&Array.isArray(r.lines))sonuc[i]=r;else{hatalar.push(neden);toast((i+1)+'. sayfa okunamadı'+(neden?': '+neden:'; daha net çekip tekrar deneyin.'),1)}
      biten++;b.textContent=`Okunuyor… ${biten}/${n} sayfa`}};
    await Promise.all([isci(),isci()]);sonuc.forEach(r=>r&&parca.push(r));
    if(!parca.length){b.disabled=false;b.textContent='✦ Tekrar dene';const ns=[...new Set(hatalar.filter(Boolean))];fatHata(ns.length?'Hiçbir sayfa okunamadı. Neden: '+ns.join(' · '):'Hiçbir sayfa okunamadı. Fotoğrafları daha net, düz ve ışıklı çekip tekrar deneyin.');return}
    fatHata('');
    const ilk=k=>parca.map(k).find(v=>v&&String(v).trim()),top=parca.map(p=>p.totals||{}).sort((a,b)=>(num(b.gross)||0)-(num(a.gross)||0))[0]||{};
    const r={supplier:{name:ilk(p=>p.supplier&&p.supplier.name)||'',taxNo:ilk(p=>p.supplier&&p.supplier.taxNo)||''},documentType:ilk(p=>p.documentType)||'',documentNo:ilk(p=>p.documentNo)||'',date:ilk(p=>p.date)||'',lines:parca.flatMap(p=>p.lines||[]),totals:top};
    if(!r.lines.length){b.disabled=false;b.textContent='✦ Tekrar dene';return toast('Belgede ürün satırı bulunamadı.',1)}
    INV=normInv(r);INV.sayfa=n;
    const pr=PR();INV.lines.forEach(l=>{const p=l.pid!=='new'&&S.products[l.pid];l.saleK=p?p.priceK||0:l.costK?suggestPrice(l.costK,pr.m[l.unit==='m'?'Ev Tekstili':'Diğer']??40,pr.end):0});
    fatKapa();FAT.sayfa=[];reviewInvoice()}
  catch(e){b.disabled=false;b.textContent='✦ Tekrar dene';fatHata('Okuma sırasında hata: '+(e.message||e.code||''));toast('Okuma sırasında hata: '+(e.message||e.code||''),1)}};

/* ---- Kontrol ekranı: satış fiyatı sütunu ve toplu fiyat ---- */
const rev36=reviewInvoice;reviewInvoice=function(){rev36();if(!INV)return;const B0=$('#shB');if(!B0)return;
  INV.lines.forEach(l=>{if(l.saleK==null){const p=l.pid!=='new'&&S.products[l.pid];l.saleK=p?p.priceK||0:0}});
  B0.querySelectorAll('[data-iv="cost"]').forEach(inp=>{const k=+inp.dataset.i,l=INV.lines[k],box=inp.closest('.cols');if(!box||box.querySelector('[data-iv="sale"]'))return;
    const p=l.pid!=='new'&&S.products[l.pid];
    box.insertAdjacentHTML('beforeend',`<label class="field" style="margin:0"><span>Satış fiyatı (₺)${p&&p.priceK?' · şu an '+TL(p.priceK):''}</span><input data-iv="sale" data-i="${k}" inputmode="decimal" value="${l.saleK?esc(nf.format(l.saleK/100)):''}" placeholder="Boş: ${p?'değişmez':'sonra girilir'}"></label>`)});
  const lst=B0.querySelector('.list');
  if(lst&&!$('#fatToplu'))lst.insertAdjacentHTML('beforebegin',`<div class="card" id="fatToplu" style="background:var(--fill);margin:8px 0"><div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap"><label class="field" style="margin:0;flex:1;min-width:150px"><span>Toplu satış fiyatı: maliyetin üzerine kâr %</span><input id="fatYuzde" inputmode="decimal" placeholder="Örn. 60"></label><button type="button" class="btn s" data-a="fatYuzdeUygula" data-k="yeni">Yeni ürünlere uygula</button><button type="button" class="btn s" data-a="fatYuzdeUygula" data-k="hepsi">Tümüne uygula</button></div><p class="muted" style="margin:6px 0 0;font-size:13px">Fiyatlar ${esc(PR().end)} ile biten yuvarlak tutara çevrilir. İsterseniz her satırın fiyatını aşağıda tek tek değiştirin.${INV.sayfa>1?' · '+INV.sayfa+' sayfa okundu.':''}</p></div>`)};
A.fatYuzdeUygula=b=>{const x=parseFloat(String($('#fatYuzde')?.value||'').replace(',','.'));if(!(x>=0&&x<1000))return toast('Kâr yüzdesini yazın (örn. 60).',1);
  let n=0;INV.lines.forEach(l=>{if(l.skip||!l.costK)return;if(b.dataset.k==='yeni'&&l.pid!=='new')return;l.saleK=roundEnd(l.costK*(100+x)/100,PR().end);n++});
  reviewInvoice();toast(n?n+' satırın satış fiyatı ayarlandı':'Maliyeti olan satır yok',n?0:1)};
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.iv==='sale'&&INV){const l=INV.lines[+t.dataset.i];if(l)l.saleK=parseTL(t.value)||0}},true);

/* Onayda: yeni ürünler girilen satış fiyatıyla açılır, var olanların fiyatı değiştiyse güncellenir; sonra toplu barkod ekranı */
let FAT_SON=null;
const put36=put;put=async function(c,id,o){
  if(FAT_SON&&c==='products'&&!S.products[id]&&o){const l=FAT_SON.kuyruk.shift();if(l){if(l.saleK)o={...o,priceK:l.saleK};FAT_SON.ids.push([id,l])}}
  else if(FAT_SON&&c==='adj'&&o&&o.pid&&S.products[o.pid]&&!FAT_SON.ids.some(([i])=>i===o.pid)){const l=FAT_SON.esles[o.pid];if(l)FAT_SON.ids.push([o.pid,l])}
  return put36(c,id,o)};
async function fatSonra(son){if(!son||!son.ids.length)return;
  // var olan ürünlerde fiyat değiştiyse güncelle ve fiyat geçmişine yaz
  const prev={},next={};for(const [pid,l] of son.ids){const p=S.products[pid];if(p&&l.pid!=='new'&&l.saleK&&l.saleK!==p.priceK){prev[pid]=p.priceK;next[pid]=l.saleK;const x=clone(p);delete x.id;x.priceK=l.saleK;await put36('products',pid,x)}}
  if(Object.keys(prev).length){await put36('pricelog',rid(),{at:nowISO(),by:SELLER||'',filter:{kw:'Faturadan fiyat'},type:'fatura',val:0,rnd:0,prev,next,n:Object.keys(prev).length});await audit('Faturadan fiyat güncelleme',Object.keys(prev).length+' ürün')}
  const sec={};son.ids.forEach(([pid,l])=>{sec[pid]=l.unit==='m'?1:Math.max(1,Math.min(999,l.qty||1))});
  setTimeout(async()=>{if(await ask(son.ids.length+' ürün işlendi. Bu ürünler için şimdi barkod etiketi oluşturulsun mu?','Toplu barkoda geç'))A.topluBarkod({dataset:{}},sec)},300)}
const rev36b=reviewInvoice;reviewInvoice=function(){rev36b();if(!INV||sheetKind!=='inv'||!onSub||onSub.__fat)return;const asil=onSub;
  const yeni=async f=>{const ls=INV.lines.filter(l=>!l.skip&&l.qty>0);FAT_SON={kuyruk:ls.filter(l=>l.pid==='new'),esles:Object.fromEntries(ls.filter(l=>l.pid!=='new').map(l=>[l.pid,l])),ids:[]};
    let r;try{r=await asil(f)}finally{const son=FAT_SON;FAT_SON=null;if(r)await fatSonra(son)}return r};
  yeni.__fat=1;onSub=yeni};
/* ---- Toplu barkod oluşturma ve yazdırma ---- */
let TB={sec:{},q:'',f:'hepsi'};
function tbListe(){const q=TB.q.toLocaleLowerCase('tr'),st=calc().st;
  return vals('products').filter(p=>!p.svc).filter(p=>TB.f==='hepsi'||(TB.f==='bcyok'&&!p.bc)||(TB.f==='secili'&&TB.sec[p.id])).filter(p=>!q||(p.name+' '+pvar(p)+' '+(p.bc||'')+' '+(p.cat||'')).toLocaleLowerCase('tr').includes(q)).sort((a,b)=>(TB.sec[b.id]?1:0)-(TB.sec[a.id]?1:0)||a.name.localeCompare(b.name,'tr')).map(p=>({p,st:st[p.id]??0}))}
function tbCiz(){const L=$('#tbL');if(!L)return;const xs=tbListe(),n=Object.keys(TB.sec).length,adet=Object.values(TB.sec).reduce((a,b)=>a+b,0);
  L.innerHTML=xs.slice(0,400).map(({p,st})=>`<div class="row" style="gap:10px"><input type="checkbox" data-tb="${esc(p.id)}" ${TB.sec[p.id]?'checked':''} aria-label="${esc(p.name)} seç" style="width:20px;height:20px"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))}${pvar(p)?' · ':''}${p.bc?esc(p.bc):'<b style="color:var(--red)">barkod yok</b>'} · ${TL(p.priceK)} · stok ${fq(st,U(p))}</div></div><input type="number" min="1" max="999" data-tbq="${esc(p.id)}" value="${TB.sec[p.id]||Math.max(1,p.unit==='metre'?1:Math.min(999,Math.round(st)||1))}" aria-label="Etiket adedi" style="width:70px" ${TB.sec[p.id]?'':'disabled'}></div>`).join('')+(xs.length>400?`<p class="muted">İlk 400 ürün gösteriliyor; aramayla daraltın.</p>`:'')||'<p class="muted">Ürün yok.</p>';
  const o=$('#tbOzet');if(o)o.textContent=n?`${n} ürün seçili · ${adet} etiket${Object.keys(TB.sec).filter(id=>S.products[id]&&!S.products[id].bc).length?' · '+Object.keys(TB.sec).filter(id=>S.products[id]&&!S.products[id].bc).length+' ürüne yeni barkod üretilecek':''}`:'Ürün seçin'}
A.topluBarkod=(b,onSec)=>{TB={sec:onSec?{...onSec}:{},q:'',f:onSec?'secili':'hepsi'};
  sheet('Toplu barkod',`<p class="muted" style="margin-top:0">Ürünleri seçin; barkodu olmayanlara MARİFA barkodu (EAN-13) üretilir, etiketler yazıcıya gönderilir. Etiket adedi varsayılan olarak stok miktarıdır.</p>
   <input id="tbAra" type="search" placeholder="Ürün adı, renk, barkod ara" style="margin-bottom:8px">
   <div class="seg" style="margin-bottom:8px"><button type="button" data-a="tbF" data-v="hepsi" class="${TB.f==='hepsi'?'on':''}">Tümü</button><button type="button" data-a="tbF" data-v="bcyok" class="${TB.f==='bcyok'?'on':''}">Barkodu olmayanlar</button><button type="button" data-a="tbF" data-v="secili" class="${TB.f==='secili'?'on':''}">Seçililer</button></div>
   <div class="acts" style="margin-bottom:6px"><button type="button" class="btn s" data-a="tbHepsi" data-v="1">Görünenlerin tümünü seç</button><button type="button" class="btn s" data-a="tbHepsi" data-v="0">Seçimi kaldır</button></div>
   <p id="tbOzet" class="muted" style="font-weight:600"></p><div class="list" id="tbL"></div>
   <div class="acts" style="position:sticky;bottom:0;background:var(--card);padding:8px 0"><button type="button" class="btn" data-a="tbUret">🏷 Yalnızca barkod oluştur</button><button type="button" class="btn p" data-a="tbYazdir">🖨 Barkod oluştur ve yazıcıya gönder</button></div>`,null,null,'tb');
  tbCiz()};
A.tbF=b=>{TB.f=b.dataset.v;document.querySelectorAll('[data-a=tbF]').forEach(x=>x.classList.toggle('on',x===b));tbCiz()};
A.tbHepsi=b=>{const st=calc().st;tbListe().forEach(({p})=>{if(b.dataset.v==='1')TB.sec[p.id]=TB.sec[p.id]||Math.max(1,p.unit==='metre'?1:Math.min(999,Math.round(st[p.id]??0)||1));else delete TB.sec[p.id]});tbCiz()};
document.addEventListener('input',e=>{const t=e.target;if(t.id==='tbAra'){TB.q=t.value;tbCiz()}if(t.dataset&&t.dataset.tbq&&TB.sec[t.dataset.tbq]!=null){TB.sec[t.dataset.tbq]=Math.max(1,Math.min(999,parseInt(t.value)||1));const o=$('#tbOzet');if(o){const n=Object.keys(TB.sec).length;o.textContent=n+' ürün seçili · '+Object.values(TB.sec).reduce((a,b)=>a+b,0)+' etiket'}}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.tb){const id=t.dataset.tb,q=t.closest('.row')?.querySelector('[data-tbq]');if(t.checked)TB.sec[id]=Math.max(1,parseInt(q?.value)||1);else delete TB.sec[id];if(q)q.disabled=!t.checked;const o=$('#tbOzet');if(o){const n=Object.keys(TB.sec).length;o.textContent=n?n+' ürün seçili · '+Object.values(TB.sec).reduce((a,b)=>a+b,0)+' etiket':'Ürün seçin'}}});
async function tbBarkodla(){let n=0;for(const id of Object.keys(TB.sec)){const p=S.products[id];if(p&&!p.bc){const x=clone(p);delete x.id;x.bc=newEAN();if(await put('products',id,x))n++}}return n}
A.tbUret=async b=>{if(!Object.keys(TB.sec).length)return toast('Önce ürün seçin.',1);b.disabled=true;const n=await tbBarkodla();b.disabled=false;tbCiz();toast(n?n+' ürüne barkod oluşturuldu':'Seçilen ürünlerin hepsinin barkodu zaten var')};
A.tbYazdir=async b=>{const ids=Object.keys(TB.sec);if(!ids.length)return toast('Önce ürün seçin.',1);b.disabled=true;
  const n=await tbBarkodla();let k=0;for(const id of ids){const q=TB.sec[id],ex=vals('labelq').find(j=>j.st==='bekle'&&j.kind==='urun'&&j.ref===id);
    if(ex)await put('labelq',ex.id,{...clone(S.labelq[ex.id]),qty:q,why:'Toplu barkod',at:nowISO()});else await enqueue('urun',id,q,'Toplu barkod');k+=q} // mal kabulde kendiliğinden sıraya giren etiketler iki kez basılmasın
  await audit('Toplu barkod',ids.length+' ürün · '+k+' etiket'+(n?' · '+n+' yeni barkod':''));
  closeSheet();location.hash='#etiket';toast(k+' etiket yazıcı sırasına eklendi'+(n?' · '+n+' yeni barkod':''));
  setTimeout(async()=>{if(await ask(k+' etiket hazır. Şimdi yazdırılsın mı?','Yazdır'))A.printQ()},500)};
const urun36=V.urunler;V.urunler=()=>{let h=urun36();if(!ADMIN)return h;
  h=h.replace('<button class="btn" data-a="invoice">Faturadan ekle</button>','<button class="btn" data-a="invoice">📄 Fatura / irsaliyeden ekle</button>');
  if(!h.includes('data-a="invoice"')&&FAT_ON())h=h.replace('<button class="btn p" data-a="prod">Yeni ürün</button>','<button class="btn p" data-a="prod">Yeni ürün</button><button class="btn" data-a="invoice">📄 Fatura / irsaliyeden ekle</button>');
  return h.replace('<button class="btn p" data-a="prod">Yeni ürün</button>','<button class="btn p" data-a="prod">Yeni ürün</button><button class="btn" data-a="topluBarkod">🏷 Toplu barkod</button>')};
