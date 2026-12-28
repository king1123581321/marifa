
/* ================= MODÜL 10: birim, top/parça, fiyat, zam ================= */
const q2in=(q,u)=>u==='m'?String((q||0)/100).replace('.',','):String(q||0);
function priceHint(costK,priceK,cat){
  if(!ADMIN||!MODS().price||!(costK>0))return '';
  const pr=PR(),t=pr.m[cat]??40,sg=suggestPrice(costK,t,pr.end),cur=priceK>0?marginPct(priceK,costK):null;
  const col=cur==null?'':cur<pr.min?'b-bad':cur<t?'b-warn':'b-ok';
  return `<div class="card" style="background:var(--fill);border:0;box-shadow:none;padding:14px;margin-bottom:14px"><div class="muted">Hedef marj %${t} · fiyat sonu “${pr.end==='00'?'tam lira':pr.end==='5'?"5'in katı":','+pr.end}”</div><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px"><b class="num" style="font-size:22px">${TL(sg)}</b><span class="muted">önerilen · marj %${marginPct(sg,costK)} · kâr oranı %${Math.round((sg-costK)*100/costK)}</span>${cur!=null?B('Şu anki marj %'+cur,col):''}<button type="button" class="btn s p" data-a="applySugg" data-v="${sg}">Öneriyi uygula</button></div></div>`;
}
function updHint(){const f=$('#sf');if(!f||!$('#hint'))return;const g=n=>f.querySelector(`[name=${n}]`)?.value;$('#hint').innerHTML=priceHint(parseTL(g('cost')),parseTL(g('price')),g('cat'))}
async function saveCost(pid,costK,sup,src){
  const old=S.costs[pid]||{},prev=old.costK;
  if(prev===costK&&(sup==null||sup===old.sup))return;
  const hist=[...(old.hist||[]),{k:costK,at:nowISO(),sup:sup??old.sup??'',src:src||''}].slice(-30);
  await put('costs',pid,{...clone(old),costK,sup:sup??old.sup??'',hist});
  if(MODS().alarm&&prev>0&&costK>prev){const pct=Math.round((costK-prev)*1000/prev)/10;if(pct>=(SET().alarmPct??5))await put('alerts',rid(),{pid,old:prev,neu:costK,pct,sup:sup??old.sup??'',at:nowISO(),date:today(),st:'open'})}
}
function prodSheet(id,preBC){
  const p=id?S.products[id]:{cat:CATS[0],bc:preBC||'',unit:'adet'},u=U(p),ck=id?costOf(id):null,s=id?calc().st[id]??0:0,cs=id?S.costs[id]||{}:{};
  const moves=id?vals('adj').filter(a=>a.pid===id).sort((a,b)=>b.at<a.at?-1:1).slice(0,6):[];
  const rolls=id&&u==='m'&&MODS().fabric?vals('rolls').filter(r=>r.pid===id&&r.st!=='bitti'):[];
  const th=FAB().th;
  sheet(id?'Ürünü düzenle':'Yeni ürün',`
   <label class="field"><span>Ürün adı</span><input name="name" required value="${esc(p.name||'')}" placeholder="Örn. Keten görünümlü fon perdelik"></label>
   <div class="cols"><label class="field"><span>Kategori</span><select name="cat">${CATS.map(x=>`<option ${x===p.cat?'selected':''}>${x}</option>`).join('')}</select></label>
   <label class="field"><span>Birim</span><select name="unit" ${id&&Object.values(S.orders).some(o=>o.lines.some(l=>l.pid===id))?'disabled':''}><option value="adet" ${u==='a'?'selected':''}>Adet</option><option value="metre" ${u==='m'?'selected':''}>Metre (top kumaş)</option></select></label>
   <label class="field"><span>Varyant no${u==='m'?' (zorunlu)':''}</span><input name="vno" value="${esc(p.vno||'')}" placeholder="Örn. V-90" autocomplete="off"></label>
   <label class="field"><span>Renk / desen</span><input name="color" value="${esc(p.color||'')}"></label>
   <label class="field"><span>Beden / ölçü / en</span><input name="size" value="${esc(p.size||'')}"></label></div>
   <label class="field"><span>Barkod (boş bırakılırsa otomatik üretilir)</span><input name="bc" inputmode="numeric" value="${esc(p.bc||'')}"></label>
   <label class="field"><span>Ek barkodlar / tedarikçi etiket kodları (virgülle)</span><input name="kodlar" autocapitalize="characters" spellcheck="false" placeholder="ör. 156050486" value="${esc((p.kodlar||[]).join(', '))}"><small class="muted">Toptancının etiketindeki kod okutulunca da bu ürün bulunur (satış, Fiyat gör).</small></label>
   <div class="cols"><label class="field"><span>Satış fiyatı (₺${u==='m'?' / metre':''})</span><input name="price" inputmode="decimal" required value="${p.priceK!=null?esc(nf.format(p.priceK/100)):''}"></label>
   ${ADMIN?`<label class="field"><span>Maliyet (₺, KDV hariç${u==='m'?', metre':''})</span><input name="cost" inputmode="decimal" value="${ck!=null?esc(nf.format(ck/100)):''}"></label><label class="field"><span>Tedarikçi</span><input name="sup" value="${esc(cs.sup||'')}"></label>`:''}
   <label class="field"><span>KDV %</span><input name="kdv" inputmode="numeric" value="${esc(p.kdv??KDV(p.cat))}"></label>
   ${id?'':`<label class="field"><span>Açılış stoku (${u==='m'?'metre':'adet'})</span><input name="stock0" inputmode="decimal" value="0"></label>`}
   <label class="field"><span>Kritik stok (${u==='m'?'metre':'adet'})</span><input name="min" inputmode="decimal" value="${esc(q2in(p.min??(u==='m'?500:2),u))}"></label></div>
   <div id="hint">${priceHint(ck,p.priceK,p.cat)}</div>
   ${ADMIN&&cs.hist&&cs.hist.length>1?`<details><summary>Maliyet geçmişi</summary><div class="list">${cs.hist.slice().reverse().map(h=>`<div class="row"><div class="m"><div class="t num">${TL(h.k)}</div><div class="d">${fD(h.at.slice(0,10))}${h.sup?' · '+esc(h.sup):''}${h.src?' · '+esc(h.src):''}</div></div></div>`).join('')}</div></details>`:''}
   ${id?`<div class="card" style="background:var(--fill);border:0;box-shadow:none"><h2>Stok: <span class="num">${fq(s,u)}</span><button type="button" class="r btn s" data-a="adj" data-id="${esc(id)}">Stok düzelt</button></h2>${moves.map(a=>`<div class="row"><div class="m"><div class="t">${esc(a.why)}</div><div class="d">${fD(a.date)}</div></div><div class="k num">${a.qty>0?'+':''}${fq(a.qty,u)}</div></div>`).join('')||'<p class="muted">Elle yapılmış stok hareketi yok.</p>'}</div>
   ${u==='m'&&MODS().fabric?`<div class="card" style="background:var(--fill);border:0;box-shadow:none"><h2>Toplar<button type="button" class="r btn s p" data-a="newRoll" data-id="${esc(id)}">Top ekle</button></h2>${rolls.map(r=>{const rem=rollRem(r);return `<div class="row"><div class="m"><div class="t">Top ${esc(r.no)}</div><div class="d">${fq(r.len,'m')} geldi · ${(r.cuts||[]).length} kesim${rem<th?' · parçaya ayırmanız önerilir':''}</div></div>${B(fq(rem,'m'),rem<th?'b-warn':'')}<button type="button" class="btn s" data-a="splitRoll" data-id="${esc(r.id)}" ${rem>0?'':'disabled'}>Parçaya ayır</button></div>`}).join('')||'<p class="muted">Bu kumaş için kayıtlı top yok. Top eklerseniz satışta hangi toptan kesildiği izlenir.</p>'}</div>`:''}
   <div class="acts" style="margin-top:14px"><button type="button" class="btn d" data-a="delProd" data-id="${esc(id)}">Ürünü sil</button></div>`:''}`,'Kaydet',async f=>{
    const name=f.name.trim(),price=parseTL(f.price),unit=f.unit||p.unit||'adet',uu=unit==='metre'?'m':'a';
    if(!name)return toast('Ürün adı gerekli.',1);
    if(!(price>=0))return toast('Satış fiyatını kontrol edin.',1);
    let bc=(f.bc||'').trim();if(!bc)bc=newEAN();
    if(/^\d{13}$/.test(bc)&&!eanOk(bc)&&!(await ask('Barkodun kontrol hanesi hatalı görünüyor. Yine de kaydedilsin mi?','Kaydet')))return false;
    const dup=byBC(bc);if(dup&&dup[0]!==id)return toast('Bu barkod başka bir üründe kayıtlı: '+dup[1].name,1);
    const kodlar=kodlarAl(f.kodlar).filter(k=>k!==bc);for(const k of kodlar){const d=byBC(k);if(d&&d[0]!==id)return toast(k+' kodu başka bir üründe kayıtlı: '+d[1].name,1)}
    const kdv=parseInt(f.kdv);
    if((f.unit||(id&&S.products[id].unit))==='metre'&&!(f.vno||'').trim())return toast('Kumaşın varyant numarasını yazın (etiketteki V-90 gibi).',1);
    const pid=id||rid(),o={...(id?clone(S.products[id]):{at:nowISO(),stock0:Math.max(0,parseQ(f.stock0,uu)||0)}),name,cat:f.cat,unit,vno:(f.vno||'').trim(),color:f.color.trim(),size:f.size.trim(),bc,kodlar,priceK:price,min:Math.max(0,parseQ(f.min,uu)||0),kdv:Number.isFinite(kdv)?kdv:KDV(f.cat)};
    if(!(await put('products',pid,o)))return false;
    if(ADMIN&&f.cost!=null){const cv=f.cost.trim()?parseTL(f.cost):null;if(cv!=null&&cv>=0)await saveCost(pid,cv,f.sup.trim(),'Elle')}
    toast('Ürün kaydedildi');return true});
}
const rollRem=r=>(r.len||0)-(r.cuts||[]).reduce((a,c)=>a+c.cm,0);
function adjSheet(id){
  const p=S.products[id],u=U(p),s=calc().st[id]??0;
  sheet('Stok düzelt',`<p class="muted">${esc(p.name)} · şu anki stok <b class="num">${fq(s,u)}</b></p>
   <label class="field"><span>Değişim ${u==='m'?'(metre, örn. 25 ya da −1,5)':'(örn. 10 ya da −2)'}</span><input name="q" inputmode="decimal" required></label>
   <label class="field"><span>Neden</span><select name="why"><option>Mal kabul</option><option>Sayım düzeltmesi</option><option>Fire / hasar</option><option>Diğer</option></select></label>`,'Kaydet',async f=>{
    const q=parseQ(f.q,u);if(!q)return toast('Bir sayı girin.',1);
    await put('adj',rid(),{pid:id,qty:q,why:f.why,at:nowISO(),date:today()});toast('Stok güncellendi');return true});
}
function scanSheet(){
  const sc=UI.scan,c=calc();
  sheet('Sayım / mal kabul',`<div class="field">${SEG('scanmode',[['count','Stok sayımı'],['recv','Mal kabul']],sc.mode,1)}</div>
   <p class="muted">${sc.mode==='count'?'Raftaki her ürünü okutun. Kaydedince sistemdeki stok, saydığınız miktara eşitlenir. Metre ürünlerde metreyi yazın.':'Gelen ürünleri okutun. Kaydedince okutulan miktarlar stoka eklenir.'}</p>
   <div class="search"><input id="scanIn" placeholder="Barkod okutun ve Enter" inputmode="numeric" autocomplete="off" aria-label="Barkod"></div>
   <button type="button" class="btn s" data-a="photo" data-m="scan">Fotoğraftan barkod oku</button>
   <div class="list" style="margin-top:10px">${sc.lines.map((l,k)=>{const p=S.products[l.pid],u=U(p),s=c.st[l.pid]??0;return `<div class="row"><div class="m"><div class="t">${esc(p?.name||'?')}</div><div class="d">${esc(p?pvar(p):'')}${sc.mode==='count'?' · sistemde '+fq(s,u)+' · fark '+(l.qty-s>0?'+':'')+fq(l.qty-s,u):''}</div></div>${u==='m'?`<input data-sq="${k}" inputmode="decimal" style="width:90px" value="${esc(q2in(l.qty,'m'))}" aria-label="Metre">`:`<div class="qty"><button type="button" data-a="sdec" data-i="${k}" aria-label="Azalt">−</button><span class="num">${l.qty}</span><button type="button" data-a="sinc" data-i="${k}" aria-label="Artır">+</button></div>`}</div>`}).join('')||'<p class="empty">Henüz ürün okutulmadı.</p>'}</div>`,'Kaydet',async()=>{
    if(!sc.lines.length)return toast('Önce ürün okutun.',1);
    const c2=calc();let n=0;
    for(const l of sc.lines){const q=sc.mode==='count'?l.qty-(c2.st[l.pid]??0):l.qty;if(q){await put('adj',rid(),{pid:l.pid,qty:q,why:sc.mode==='count'?'Sayım düzeltmesi':'Mal kabul',at:nowISO(),date:today()});n++}}
    UI.scan.lines=[];toast(n?n+' üründe stok güncellendi':'Fark bulunmadı');return true});
  setTimeout(()=>$('#scanIn')?.focus(),300);
}
function meterSheet(pid,lineIdx){
  const p=S.products[pid],line=lineIdx!=null?UI.cart[lineIdx]:null,st=calc().st[pid]??0;
  const rolls=MODS().fabric?vals('rolls').filter(r=>r.pid===pid&&r.st!=='bitti'&&rollRem(r)>0).sort((a,b)=>rollRem(a)-rollRem(b)):[];
  sheet('Kaç metre?',`<p class="muted">${esc(p.name)} · ${TL(p.priceK)} / m · stok ${fq(st,'m')}</p>
   <div class="acts" style="margin-bottom:12px">${[50,100,200,300].map(c=>`<button type="button" class="btn" data-a="mq" data-v="${c}">${fq(c,'m')}</button>`).join('')}</div>
   <label class="field"><span>Metre (en küçük adım ${SET().step||5} cm)</span><input name="m" id="mIn" inputmode="decimal" required value="${line?esc(q2in(line.qty,'m')):''}" placeholder="örn. 2,35"></label>
   ${rolls.length?`<label class="field"><span>Hangi toptan kesilecek?</span><select name="roll"><option value="">Belirtme</option>${rolls.map((r,i)=>`<option value="${esc(r.id)}" ${(line?line.roll===r.id:i===0)?'selected':''}>Top ${esc(r.no)} · kalan ${fq(rollRem(r),'m')}</option>`).join('')}</select></label><p class="muted">En az kalan top önce önerilir; böylece toplar bitirilir, parça birikmez.</p>`:''}
   <div id="mTot" class="tot b"><span>Tutar</span><span class="num">${line?TL(lineAmt(line)):'—'}</span></div>`,line?'Güncelle':'Sepete ekle',async f=>{
    const stp=SET().step||5;let cm=parseQ(f.m,'m');if(!(cm>0))return toast('Metreyi yazın.',1);cm=Math.round(cm/stp)*stp||stp;
    const r=f.roll?S.rolls[f.roll]:null;if(r&&cm>rollRem(r))return toast('Seçilen topta yalnızca '+fq(rollRem(r),'m')+' kaldı.',1);
    if(line){line.qty=cm;line.roll=f.roll||''}else UI.cart.push({pid,name:p.name,var:pvar(p),priceK:p.priceK,qty:cm,u:'m',roll:f.roll||''});
    if(cm>st)toast(p.name+': stok yetersiz görünüyor',1);else toast(fq(cm,'m')+' '+p.name+' eklendi');schedule();return true},'meter');
  sheetPid=pid;setTimeout(()=>$('#mIn')?.focus(),250);
}
let sheetPid=null;
function addParca(id){const x=S.parca[id];if(!x||x.st!=='stok')return;if(UI.cart.some(l=>l.rem===id))return toast('Bu parça zaten sepette.');UI.cart.push({pid:'',rem:id,name:'Parça: '+x.name,var:fq(x.cm,'m'),priceK:x.priceK,qty:1,u:'p',kdv:x.kdv});toast('Parça kumaş sepete eklendi');if(route()!=='satis')location.hash='satis';else schedule()}
function parcaSheet(){
  const xs=vals('parca').filter(x=>x.st==='stok').sort((a,b)=>b.cm-a.cm);
  sheet('Parça kumaşlar',`<p class="muted">Top sonlarından ayrılan parçalar tek seferde bütün olarak, indirimli fiyatla satılır. Barkodu okutunca da sepete eklenir.</p><div class="list">${xs.map(x=>`<div class="row"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${fq(x.cm,'m')} · ${esc(x.bc)}${x.roll&&S.rolls[x.roll]?' · top '+esc(S.rolls[x.roll].no):''}</div></div><div class="k num">${TL(x.priceK)}</div><button type="button" class="btn s p" data-a="sellParca" data-id="${esc(x.id)}">Sepete</button></div>`).join('')||'<p class="empty">Stokta parça kumaş yok.</p>'}</div>`,null);
}
function priceAsk(){
  sheet('Fiyat sor',`<p class="muted">Maliyeti ya da ürünü girin; hedef marja göre satış fiyatı önerilir.</p>
   <label class="field"><span>Ürün (isteğe bağlı)</span><select name="pid" id="paP"><option value="">Seçmeden hesapla</option>${vals('products').sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}${p.color?' · '+esc(p.color):''}</option>`).join('')}</select></label>
   <div class="cols"><label class="field"><span>Maliyet (₺, KDV hariç)</span><input name="cost" id="paC" inputmode="decimal"></label><label class="field"><span>Kategori</span><select name="cat" id="paK">${CATS.map(x=>`<option>${x}</option>`).join('')}</select></label></div>
   <div id="paOut"></div>`,null,null,'ask');
}
function updAsk(){
  const pid=$('#paP')?.value,p=S.products[pid];
  if(p&&document.activeElement?.id==='paP'){$('#paC').value=costOf(pid)!=null?nf.format(costOf(pid)/100):'';$('#paK').value=p.cat}
  const c=parseTL($('#paC').value),cat=$('#paK').value,pr=PR(),t=pr.m[cat]??40;
  if(!(c>0)){$('#paOut').innerHTML='';return}
  const opts=[[Math.max(pr.min,t-10),'Rekabetçi'],[t,'Hedef'],[t+10,'Yüksek']];
  $('#paOut').innerHTML=`<div class="grid">${opts.map(([m,l])=>{const v=suggestPrice(c,m,pr.end);return `<div class="card kpi${l==='Hedef'?' hero':''}"><div class="l">${l} · marj %${m}</div><div class="v num">${TL(v)}</div><div class="s">Kâr ${TL(v-c)} · kâr oranı %${Math.round((v-c)*100/c)}</div></div>`}).join('')}</div>${p?`<p class="muted" style="margin-top:12px">Şu anki fiyat ${TL(p.priceK)} · marj %${marginPct(p.priceK,c)}</p>`:''}`;
}

/* ---- Özet: zam uyarıları ---- */
const ozet0=V.ozet;
V.ozet=()=>{
  let h=ozet0();
  if(ADMIN&&MODS().alarm){const al=vals('alerts').filter(a=>a.st==='open').sort((a,b)=>b.at<a.at?-1:1);
    if(al.length){const pr=PR();h=`<div class="card" style="border-color:color-mix(in srgb,var(--orange) 40%,transparent);margin-bottom:16px"><h2>Zam uyarısı ${B(al.length+' ürün','b-warn')}</h2><div class="list">${al.slice(0,8).map(a=>{const p=S.products[a.pid];if(!p)return '';const t=pr.m[p.cat]??40,sg=suggestPrice(a.neu,t,pr.end),m=marginPct(p.priceK,a.neu);return `<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 200px"><div class="t">${esc(p.name)}</div><div class="d">${esc(a.sup||'Tedarikçi')} · ${TL(a.old)} → ${TL(a.neu)} (+%${a.pct}) · şu anki marj %${m}</div></div>${B('Öneri '+TL(sg),m<t?'b-warn':'b-ok')}<div class="acts"><button class="btn s p" data-a="alApply" data-id="${esc(a.id)}" data-v="${sg}">Fiyatı ${TL(sg)} yap</button><button class="btn s" data-a="alClose" data-id="${esc(a.id)}">Kapat</button></div></div>`}).join('')}</div></div>`+h}}
  return h;
};

/* ================= Fatura / irsaliye okuma ================= */
let INV=null;
async function readInvoice(file){
  sheet('Fatura okunuyor',`<p class="muted" id="invSt">Belge Claude'a gönderiliyor. Bu işlem 20–60 saniye sürebilir; ilk kullanımda izin istenir.</p><div style="height:6px;background:var(--fill);border-radius:3px;overflow:hidden"><div style="height:100%;width:40%;background:var(--blue);animation:ld 1.4s ease-in-out infinite"></div></div><style>@keyframes ld{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}</style>`,null,null,'inv');
  const prompt=`Bu görsel bir Türk tedarikçi faturası ya da irsaliyesidir (ev tekstili, perdelik kumaş, züccaciye veya bebe giyimi). İçindeki bilgileri oku ve YALNIZCA şu biçimde bir JSON nesnesi döndür:
{"supplier":{"name":"","taxNo":""},"documentType":"FATURA veya IRSALIYE","documentNo":"","date":"YYYY-AA-GG","lines":[{"description":"","supplierCode":"","barcode":"","qty":0,"unit":"ADET veya METRE veya TOP","unitPrice":0,"vatRate":0,"lineTotal":0}],"totals":{"net":0,"vat":0,"gross":0}}
Kurallar: Sayıları JSON sayısı olarak yaz (Türkçe 1.250,50 → 1250.5). unitPrice KDV hariç birim fiyattır; faturada yalnızca KDV dahil fiyat varsa KDV'yi düşerek hesapla. lineTotal KDV hariç satır toplamıdır. Metre ile satılan kumaşlarda unit "METRE" ve qty metre cinsindendir. Okuyamadığın ya da belgede olmayan alanı boş metin ya da 0 bırak; ASLA tahmin edip uydurma. Fiyatsız irsaliyede fiyatları 0 bırak.`;
  try{
    const r=await SM.json(prompt,{images:[file],modelTier:'default'});
    if(!r||!Array.isArray(r.lines))throw {code:'invalid_json'};
    INV=normInv(r);reviewInvoice();
  }catch(e){
    const c=e&&e.code;closeSheet();
    toast(c==='not_granted'||c==='sampling_disabled'?'Fatura okuma için Claude erişimine izin verilmedi.':c==='rate_limited'?'Kullanım sınırına ulaşıldı; biraz sonra tekrar deneyin.':c==='image_rejected'?'Bu görsel okunamadı; daha net bir fotoğraf deneyin.':c==='refused'?'Belge okunamadı.':'Fatura okunamadı. Daha net bir fotoğrafla tekrar deneyin ya da elle girin.',1);
  }
}
const num=v=>{const n=typeof v==='number'?v:Number(String(v??'').replace(/\./g,'').replace(',','.'));return Number.isFinite(n)?n:0};
function sim(a,b){const t=x=>new Set(String(x||'').toLocaleLowerCase('tr').split(/[^a-zçğıöşü0-9]+/i).filter(w=>w.length>2));const A=t(a),Bs=t(b);if(!A.size||!Bs.size)return 0;let k=0;A.forEach(w=>{if(Bs.has(w))k++});return k/Math.max(A.size,Bs.size)}
const smKey=(sup,code)=>('k_'+String(sup||'').toLocaleLowerCase('tr')+'_'+String(code||'')).replace(/[^A-Za-z0-9_\-.~:@+]/g,'_').slice(0,150);
function normInv(r){
  const sup=String(r.supplier?.name||'').trim();
  const lines=r.lines.map(l=>{
    const unit=/METRE|TOP/i.test(l.unit||'')?'m':'a',qty=unit==='m'?Math.round(num(l.qty)*100):Math.round(num(l.qty)),costK=Math.round(num(l.unitPrice)*100);
    let pid='';const bc=String(l.barcode||'').replace(/\D/g,'');
    if(bc&&byBC(bc))pid=byBC(bc)[0];
    else if(l.supplierCode&&S.smap[smKey(sup,l.supplierCode)])pid=S.smap[smKey(sup,l.supplierCode)].pid;
    let how=pid?'eş':'';
    if(!pid){let best=0;for(const p of vals('products')){const v=sim(l.description,p.name+' '+(p.color||''));if(v>best){best=v;pid=v>=0.5?p.id:pid}}how=pid?'benzer':''}
    return {desc:String(l.description||'').trim(),code:String(l.supplierCode||'').trim(),bc,unit,qty,costK,kdv:num(l.vatRate)||'',lineK:Math.round(num(l.lineTotal)*100),pid:pid||'new',how,skip:false};
  });
  return {sup,tax:String(r.supplier?.taxNo||''),type:String(r.documentType||''),no:String(r.documentNo||'').trim(),date:/^\d{4}-\d\d-\d\d$/.test(r.date||'')?r.date:today(),lines,net:Math.round(num(r.totals?.net)*100),gross:Math.round(num(r.totals?.gross)*100)};
}
function reviewInvoice(){
  const v=INV,sumK=v.lines.filter(l=>!l.skip).reduce((a,l)=>a+(l.lineK||amt(l.costK,l.qty,l.unit)),0),dup=vals('invoices').find(x=>x.no&&x.no===v.no&&x.sup.toLocaleLowerCase('tr')===v.sup.toLocaleLowerCase('tr'));
  const diff=v.net?sumK-v.net:0,ps=vals('products').sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  sheet('Faturayı kontrol et',`
   ${dup?`<div id="note" class="show" style="display:block;background:color-mix(in srgb,var(--red) 14%,var(--card))">Bu belge (${esc(v.no)}) ${fD(dup.date)} tarihinde zaten işlenmiş. Tekrar işlerseniz stok iki kez artar.</div>`:''}
   <div class="cols"><label class="field"><span>Tedarikçi</span><input name="sup" value="${esc(v.sup)}"></label><label class="field"><span>Belge no</span><input name="no" value="${esc(v.no)}"></label><label class="field"><span>Tarih</span><input name="date" type="date" value="${esc(v.date)}"></label></div>
   ${v.net?`<p class="muted">Satır toplamı ${TL(sumK)} · fatura ara toplamı ${TL(v.net)} ${Math.abs(diff)>1?B('Fark '+TL(diff),'b-warn'):B('Tutuyor','b-ok')}</p>`:''}
   <p class="muted">Yapay zekanın okuduğu satırları kontrol edin. Onaylamadan stok ve maliyet değişmez.</p>
   <div class="list">${v.lines.map((l,k)=>`<div class="row" style="flex-direction:column;align-items:stretch;gap:8px${l.skip?';opacity:.45':''}">
     <div style="display:flex;gap:8px;align-items:center"><div class="m"><div class="t">${esc(l.desc||'Okunamadı')}</div><div class="d">${esc([l.code,l.bc].filter(Boolean).join(' · '))}${l.how?' · '+(l.how==='eş'?'eşleşti':'benzer ürün önerildi'):''}</div></div><label class="chk" style="padding:0"><input type="checkbox" data-iv="skip" data-i="${k}" ${l.skip?'':'checked'} aria-label="Satırı işle"></label></div>
     <select data-iv="pid" data-i="${k}" aria-label="Ürün eşleştirme"><option value="new" ${l.pid==='new'?'selected':''}>+ Yeni ürün olarak ekle</option>${ps.map(p=>`<option value="${esc(p.id)}" ${l.pid===p.id?'selected':''}>${esc(p.name)}${p.color?' · '+esc(p.color):''}</option>`).join('')}</select>
     <div class="cols"><label class="field" style="margin:0"><span>Miktar (${l.unit==='m'?'metre':'adet'})</span><input data-iv="qty" data-i="${k}" inputmode="decimal" value="${esc(q2in(l.qty,l.unit))}"></label><label class="field" style="margin:0"><span>Birim maliyet (₺)</span><input data-iv="cost" data-i="${k}" inputmode="decimal" value="${esc(nf.format(l.costK/100))}"></label>${l.pid!=='new'&&S.products[l.pid]&&costOf(l.pid)!=null&&l.costK>costOf(l.pid)?`<div class="field" style="margin:0;justify-content:flex-end;align-items:flex-start">${B('Zam +%'+Math.round((l.costK-costOf(l.pid))*1000/costOf(l.pid))/10,'b-warn')}</div>`:''}</div></div>`).join('')}</div>`,'Onayla ve stoka al',async f=>{
    const lines=INV.lines.filter(l=>!l.skip&&l.qty>0);if(!lines.length)return toast('İşlenecek satır yok.',1);
    if(dup&&!(await ask('Bu belge daha önce işlenmiş. Yine de tekrar işlensin mi?','Yine de işle',1)))return false;
    const sup=f.sup.trim(),no=f.no.trim(),date=f.date||today(),at=nowISO();let n=lines.filter(l=>l.doneId).length,nw=INV.nw||0;
    // Uzun faturalarda (yüzlerce kayıt) işlem yarıda kalabilir (telefon ekranı kapanır, bağlantı kopar): her satır işlenince işaretlenir,
    // "Onayla"ya yeniden basınca kaldığı yerden sürer; aynı ürün iki kez açılmaz.
    if(INV.calisiyor)return false;INV.calisiyor=1;const ok=$('#shOk'),yaz=t=>{if(ok)ok.textContent=t};note('Fatura işleniyor; bitene kadar bu ekrandan ayrılmayın.');try{
    for(const l of lines){if(l.doneId)continue;let pid=l.pid;yaz('İşleniyor '+(n+1)+'/'+lines.length);
      if(pid==='new'){pid=l.yeniId||(l.yeniId=rid());const pr=PR(),cat=l.unit==='m'?'Ev Tekstili':'Diğer';
        if(!S.products[pid]){if(!(await put('products',pid,{name:l.desc||'Yeni ürün',cat,unit:l.unit==='m'?'metre':'adet',color:'',size:'',bc:l.bc&&!bcUsed(l.bc)?l.bc:newEAN(),priceK:l.costK?suggestPrice(l.costK,pr.m[cat]??40,pr.end):0,stock0:0,min:l.unit==='m'?500:2,kdv:l.kdv!==''?l.kdv:KDV(cat),at})))break;nw++;INV.nw=nw}}
      if(!l.adjId){const aid=rid();if(!(await put('adj',aid,{pid,qty:l.qty,why:'Faturadan mal kabul'+(no?' ('+no+')':''),at,date})))break;l.adjId=aid}
      if(l.costK>0)await saveCost(pid,l.costK,sup,'Fatura '+no);
      if(l.code&&sup)await put('smap',smKey(sup,l.code),{pid,sup,code:l.code});
      {const pp=S.products[pid];if(pp){const ek=[l.code,l.bc].map(x=>String(x||'').trim().replace(/\s+/g,'')).filter(x=>x&&x!==pp.bc&&/^[\x21-\x7e]{3,40}$/.test(x)&&!(pp.kodlar||[]).includes(x)&&!byBC(x));if(ek.length){const x={...clone(pp),kodlar:[...(pp.kodlar||[]),...ek].slice(0,10)};delete x.id;await put('products',pid,x)}}}
      l.doneId=pid;n++}}finally{INV.calisiyor=0}
    note('');if(n<lines.length){yaz('Kaldığı yerden devam et');toast(n+'/'+lines.length+' satır stoğa alındı; bağlantı kesildi. “Kaldığı yerden devam et”e basın, işlenenler tekrar eklenmez.',1);return false}
    await put('invoices',rid(),{sup,no,date,net:INV.net,gross:INV.gross,n,at});
    INV=null;toast(n+' satır stoka alındı'+(nw?', '+nw+' yeni ürün açıldı (fiyatlarını kontrol edin)':''));return true},'inv');
}

/* ================= Müşteri (vergi bilgileri ile) ================= */
function custSheet(id,after){
  const x=id?S.customers[id]:{kvkk:{}};
  sheet(id?'Müşteriyi düzenle':'Yeni müşteri',`
   <label class="field"><span>Ad soyad / unvan</span><input name="name" required value="${esc(x.name||'')}" autocomplete="off"></label>
   <label class="field"><span>Cep telefonu</span><input name="phone" type="tel" inputmode="tel" placeholder="05xx xxx xx xx" value="${esc(x.phone||'')}"></label>
   <label class="field"><span>Adres</span><textarea name="addr" rows="2">${esc(x.addr||'')}</textarea></label>
   <label class="field"><span>Not</span><input name="note" value="${esc(x.note||'')}"></label>
   ${MODS().efat?`<details ${x.tax?'open':''}><summary>Fatura bilgileri</summary><div class="cols"><label class="field"><span>TCKN / VKN</span><input name="tax" inputmode="numeric" value="${esc(x.tax||'')}"></label><label class="field"><span>Vergi dairesi</span><input name="vd" value="${esc(x.vd||'')}"></label></div><label class="field"><span>Fatura adresi (farklıysa)</span><input name="faddr" value="${esc(x.faddr||'')}"></label></details>`:''}
   <h3 style="font-size:16px;margin:8px 0 4px">KVKK ve iletişim onayları</h3>
   <label class="chk"><input type="checkbox" name="proc" ${x.kvkk?.proc?'checked':''}> Aydınlatma metni müşteriye okundu; kişisel verilerin işlenmesine onay alındı.</label>
   <label class="chk"><input type="checkbox" name="wa" ${x.kvkk?.wa?'checked':''}> Taksit, teslimat ve montaj bilgilendirmesi için WhatsApp onayı verdi.</label>
   <label class="chk"><input type="checkbox" name="mkt" ${x.kvkk?.mkt?'checked':''}> Kampanya mesajları için onay verdi.</label>
   ${id&&ADMIN?`<div class="acts" style="margin-top:12px"><button type="button" class="btn d" data-a="delCust" data-id="${esc(id)}">Müşteriyi sil</button></div>`:''}`,'Kaydet',async f=>{
    const name=f.name.trim();if(!name)return toast('Ad soyad gerekli.',1);
    const phone=f.phone.trim();if(phone&&!wa(phone))return toast('Telefon numarasını kontrol edin.',1);
    const tax=(f.tax||'').replace(/\D/g,'');if(tax&&tax.length!==10&&tax.length!==11)return toast('TCKN 11, VKN 10 haneli olmalı.',1);
    const old=x.kvkk||{},k={proc:!!f.proc,wa:!!f.wa,mkt:!!f.mkt},log=(old.log||[]).slice(-20);
    ['proc','wa','mkt'].forEach(t=>{if(!!old[t]!==k[t])log.push({t,v:k[t],at:nowISO()})});
    const cid=id||rid(),o={...(id?clone(x):{at:nowISO()}),name,phone,addr:f.addr.trim(),note:f.note.trim(),kvkk:{...k,log}};
    if(f.tax!=null){o.tax=tax;o.vd=(f.vd||'').trim();o.faddr=(f.faddr||'').trim()}
    if(!(await put('customers',cid,o)))return false;
    toast('Müşteri kaydedildi');if(after)after(cid);return true});
}

/* ================= Sipariş ================= */
const lq=(l,q)=>fq(q,l.u==='m'?'m':'a');
function orderSheet(id){
  const o=S.orders[id];if(!o)return;const d=delStat(o),bal=obal(o),inv=o.inv;
  const canDel=o.status!=='cancel'&&o.lines.some(l=>(l.del||0)<l.qty-(l.ret||0)),canRet=o.status!=='cancel'&&o.lines.some(l=>(l.ret||0)<l.qty);
  sheet(id,`<div class="acts" style="margin-bottom:10px">${B(d[0],d[1])}${B(o.type==='inst'?'Taksitli':o.type==='card'?'Kart':'Nakit','b-blue')}${o.dowry?B('Çeyizden',''):''}${o.curtain?B('Perde siparişi',''):''}${MODS().efat?B(inv?'Fatura '+inv.no:'Faturası kesilmedi',inv?'b-ok':''):''}</div>
   <div class="muted">${fD(o.date)} · ${esc(cname(o.cid))}</div>
   <div class="list" style="margin-top:8px">${o.lines.map(l=>{const left=l.qty-(l.ret||0);return `<div class="row"><div class="m"><div class="t">${esc(l.name)}</div><div class="d">${esc(l.var||'')} · ${l.u==='m'?fq(l.qty,'m')+' × '+TL(l.priceK)+'/m':l.qty+' × '+TL(l.priceK)} · ${left?'teslim '+lq(l,Math.min(l.del||0,left))+' / '+lq(l,left):'tamamı iade'}${l.ret?' · iade '+lq(l,l.ret):''}</div></div><div class="k num">${TL(lineAmt(l))}</div></div>`}).join('')}</div>
   ${o.discK?`<div class="tot"><span>İndirim</span><span class="num">−${TL(o.discK)}</span></div>`:''}
   <div class="tot b"><span>Toplam</span><span class="num">${TL(o.totalK)}</span></div>
   ${o.type==='inst'?`<div class="tot"><span>Peşinat</span><span class="num">${TL(o.downK)}</span></div>${o.surK?`<div class="tot"><span>Vade farkı</span><span class="num">${TL(o.surK)}</span></div>`:''}<div class="tot"><span>Kalan borç</span><span class="num" style="font-weight:600">${TL(bal)}</span></div>
    <h3 style="font-size:16px;margin:14px 0 4px">Taksitler</h3><div class="list">${o.inst.map(i=>{const s=iStat(i);return `<div class="row"><div class="m"><div class="t">${i.no}. taksit · ${fD(i.due)}</div>${i.paid&&i.paid<i.amt?`<div class="d">Ödenen ${TL(i.paid)}</div>`:''}</div>${B(s[0],s[1])}<div class="k num">${TL(i.amt)}</div></div>`}).join('')}</div>`:''}
   ${(o.returns||[]).length?`<h3 style="font-size:16px;margin:14px 0 4px">İadeler</h3><div class="list">${o.returns.map(r=>{const l=o.lines[r.idx]||{};return `<div class="row"><div class="m"><div class="t">${lq(l,r.qty)} · ${esc(l.name||'')}</div><div class="d">${fD(r.date)} · borçtan düşülen ${TL(r.credit-r.refund)} · iade edilen ${TL(r.refund)}</div></div></div>`}).join('')}</div>`:''}
   ${MODS().efat&&o.status!=='cancel'?`<h3 style="font-size:16px;margin:14px 0 4px">Fatura</h3>${inv?`<p class="muted">${esc(inv.type)} · ${esc(inv.no)} · ${fD(inv.date)}</p>`:`<p class="muted">${invHint(o)}</p>`}`:''}
   <div class="acts" style="margin-top:16px">${canDel?`<button type="button" class="btn" data-a="deliver" data-id="${esc(id)}">Teslimat gir</button>`:''}${canRet?`<button type="button" class="btn" data-a="ret" data-id="${esc(id)}">İade al</button>`:''}${o.cid&&bal?`<button type="button" class="btn p" data-a="collect" data-id="${esc(o.cid)}">Tahsilat al</button>`:''}${MODS().efat&&o.status!=='cancel'?`<button type="button" class="btn" data-a="invRec" data-id="${esc(id)}">${inv?'Fatura bilgisini düzelt':'Fatura kesildi olarak işaretle'}</button>`:''}${ADMIN&&o.status!=='cancel'&&!(o.pays||[]).some(p=>p.kind!=='sale')&&!(o.returns||[]).length?`<button type="button" class="btn d" data-a="cancel" data-id="${esc(id)}">Siparişi iptal et</button>`:''}</div>`,null);
}
function invHint(o){const c=S.customers[o.cid];if(!c)return 'Perakende satış: e-Arşiv fatura “nihai tüketici” olarak kesilebilir.';if(!c.tax)return 'Müşterinin TCKN/VKN bilgisi yok. Fatura bilgilerini müşteri kartından ekleyin.';return c.tax.length===10?'VKN kayıtlı: alıcı e-Fatura kullanıcısıysa e-Fatura, değilse e-Arşiv kesilir. Entegratör portalınızdan sorgulayın.':'TCKN kayıtlı: e-Arşiv fatura kesilir.'}
function deliverSheet(id){
  const o=S.orders[id];
  sheet('Teslimat gir',`<p class="muted">Bugün teslim edilen miktarları yazın.</p><div class="list">${o.lines.map((l,k)=>{const r=l.qty-(l.ret||0)-(l.del||0);return r>0?`<div class="row"><div class="m"><div class="t">${esc(l.name)}</div><div class="d">Bekleyen ${lq(l,r)}</div></div><input name="d${k}" inputmode="decimal" style="width:86px" value="${esc(q2in(r,l.u==='m'?'m':'a'))}" aria-label="${esc(l.name)} teslim miktarı"></div>`:''}).join('')}</div>`,'Teslim et',async f=>{
    const o2=clone(o);let n=0;o2.lines.forEach((l,k)=>{const r=l.qty-(l.ret||0)-(l.del||0),v=Math.max(0,Math.min(r,parseQ(f['d'+k],l.u==='m'?'m':'a')||0));if(v){l.del=(l.del||0)+v;n++}});
    if(!n)return toast('Teslim miktarı girin.',1);o2.dels=[...(o2.dels||[]),{date:today(),n}];await put('orders',id,o2);toast('Teslimat kaydedildi');return true});
}
function returnSheet(id){
  const o=S.orders[id];
  sheet('İade al',`<p class="muted">${o.type==='inst'?'İade tutarı önce kalan borçtan (son vadeden başlayarak) düşülür; borç yetmezse kalan nakit iade edilir.':'İade tutarı '+(o.type==='card'?'karta':'nakit')+' geri ödenir.'}</p><div class="list">${o.lines.map((l,k)=>{const r=l.qty-(l.ret||0);return r>0?`<div class="row"><div class="m"><div class="t">${esc(l.name)}</div><div class="d">İade edilebilir ${lq(l,r)}${l.u==='m'?' · metre yazın':''}</div></div><input name="r${k}" inputmode="decimal" style="width:86px" placeholder="0" aria-label="${esc(l.name)} iade miktarı"></div>`:''}).join('')}</div>`,'İadeyi onayla',async f=>{
    const o2=clone(o),at=nowISO();let any=0;const back=[];
    for(let k=0;k<o2.lines.length;k++){const l=o2.lines[k],v=Math.max(0,Math.min(l.qty-(l.ret||0),parseQ(f['r'+k],l.u==='m'?'m':'a')||0));if(!v)continue;any=1;
      const credit=netLine(o2,l,v);l.ret=(l.ret||0)+v;l.del=Math.min(l.del||0,l.qty-l.ret);if(l.rem)back.push(l.rem);
      const refund=o2.type==='inst'?offset(o2.inst,credit):credit;
      if(refund>0)o2.pays.push({at,date:today(),amt:-refund,method:o2.type==='card'?'card':'cash',kind:'refund'});
      o2.returns=[...(o2.returns||[]),{at,date:today(),idx:k,qty:v,credit,refund}]}
    if(!any)return toast('İade miktarı girin.',1);
    if(!(await ask('İade kaydedilsin mi? Bu işlem geri alınamaz.','İade al',1)))return false;
    await put('orders',id,o2);for(const r of back)if(S.parca[r])await put('parca',r,{...clone(S.parca[r]),st:'stok'});toast('İade kaydedildi');return true});
}

/* ================= MODÜL 11: Perde / özel dikim ================= */
R.perde='Perde ve dikim';
const CST=['Ölçü alındı','Teklif verildi','Onaylandı','Kesimde','Dikimde','Hazır','Montaj planlandı','Takıldı'];
const CTYPES=['Tül','Fon','Güneşlik','Stor'],PLEATS=['Düz','Kalem pile','Amerikan pile','Boru pile','Roma'];
const stCol=s=>s>=7?'b-ok':s>=6?'b-blue':s>=2?'b-warn':'';
function winCalc(w){const r=curtainCalc(w,CUR()),p=S.products[w.pid];const fabK=p?amt(p.priceK,r.fab,'m'):0,sewK=w.sewK??Math.round(CUR().sew*(+w.w||0)/100);return {...r,fabK,sewK,tot:fabK+sewK,p}}
function jobTotals(j){let fab=0,sew=0;(j.rooms||[]).forEach(r=>(r.wins||[]).forEach(w=>{const c=winCalc(w);fab+=c.fabK;sew+=c.sewK}));return {fab,sew,tot:fab+sew}}
V.perde=()=>{
  if(UI.cj&&S.curtain[UI.cj])return jobDetail(UI.cj);
  const sg=UI.seg.cur||'act',t=today();
  if(sg==='cal'){const js=vals('curtain').filter(j=>j.mont&&j.mont.date>=t&&!j.cancel).sort((a,b)=>(a.mont.date+a.mont.time)<(b.mont.date+b.mont.time)?-1:1),days={};js.forEach(j=>(days[j.mont.date]=days[j.mont.date]||[]).push(j));
    return `<div class="bar"><button class="btn p" data-a="newJob">Yeni ölçü</button><span class="sp"></span>${SEG('cur',[['act','Aktif işler'],['cal','Montaj takvimi'],['all','Tümü']],sg)}</div>${Object.keys(days).map(d=>`<div class="card"><h2>${fD(d)} ${d===t?B('Bugün','b-blue'):''}</h2><div class="list">${days[d].map(j=>`<button class="row" data-a="openJob" data-id="${esc(j.id)}"><div class="m"><div class="t">${esc(j.mont.time||'')} · ${esc(cname(j.cid))}</div><div class="d">${esc(j.mont.tech||'Usta atanmadı')} · ${j.mont.dur||60} dk · ${esc(j.addr||'')}</div></div>${B(CST[j.st||0],stCol(j.st||0))}</button>`).join('')}</div></div>`).join('')||'<div class="card"><p class="empty">Planlanmış montaj yok.</p></div>'}`}
  const js=vals('curtain').filter(j=>sg==='all'||(!j.cancel&&(j.st||0)<7)).sort((a,b)=>b.at<a.at?-1:1);
  return `<div class="bar"><button class="btn p" data-a="newJob">Yeni ölçü</button><button class="btn" data-a="calcOnly">Metraj hesapla</button><span class="sp"></span>${SEG('cur',[['act','Aktif işler'],['cal','Montaj takvimi'],['all','Tümü']],sg)}</div>
  <div class="card"><div class="list">${js.map(j=>{const n=(j.rooms||[]).reduce((a,r)=>a+(r.wins||[]).length,0);return `<button class="row" data-a="openJob" data-id="${esc(j.id)}"><div class="m"><div class="t">${esc(cname(j.cid))}</div><div class="d">${(j.rooms||[]).length} oda · ${n} pencere · ölçü ${fD(j.date)}${j.mont?.date?' · montaj '+fD(j.mont.date):''}</div></div>${j.cancel?B('İptal','b-bad'):B(CST[j.st||0],stCol(j.st||0))}<div class="k num">${TL(jobTotals(j).tot)}</div></button>`}).join('')||'<p class="empty">Perde işi yok. “Yeni ölçü” ile müşterinin evindeki ölçüleri oda oda kaydedin.</p>'}</div></div>`;
};
function jobDetail(id){
  const j=S.curtain[id],st=j.st||0,tt=jobTotals(j),cu=S.customers[j.cid]||{};
  const msg=`Merhaba ${cu.name||''}, ${SET().name||'MARİFA'} perde siparişinizin durumu: ${CST[st]}.`+(j.mont?.date?` Montaj: ${fD(j.mont.date)} ${j.mont.time||''}.`:'')+' İyi günler dileriz.',lk=cu.kvkk?.wa?waLink(cu.phone,msg):'';
  return `<button class="back" data-a="backJob">‹ Perde işleri</button>
  <div class="card"><h2>${esc(cname(j.cid))} ${j.cancel?B('İptal','b-bad'):B(CST[st],stCol(st))}</h2><div class="muted">${esc(j.addr||'Adres yok')} · ölçü ${fD(j.date)}${j.oid?' · sipariş '+esc(j.oid):''}</div>
   <div style="display:flex;gap:4px;margin:16px 0 6px">${CST.map((s,i)=>`<div title="${s}" style="flex:1;height:6px;border-radius:3px;background:${i<=st?'var(--blue)':'var(--fill)'}"></div>`).join('')}</div>
   <div class="muted">${st<7?'Sıradaki aşama: <b>'+CST[st+1]+'</b>':'İş tamamlandı'}</div>
   <div class="acts" style="margin-top:14px">${!j.cancel&&st<7?`<button class="btn p" data-a="jobNext" data-id="${esc(id)}">${CST[st+1]} olarak işaretle</button>`:''}<button class="btn" data-a="room" data-id="${esc(id)}">Oda ekle</button><button class="btn" data-a="mont" data-id="${esc(id)}">Montaj planla</button><button class="btn" data-a="workOrder" data-id="${esc(id)}">İş emri indir</button>${!j.oid&&tt.tot?`<button class="btn" data-a="jobSale" data-id="${esc(id)}">Satışa aktar</button>`:''}${lk?`<a class="btn g" href="${esc(lk)}" target="_blank" rel="noopener">WhatsApp ile durum bildir</a>`:''}<button class="btn" data-a="jobEdit" data-id="${esc(id)}">Düzenle</button></div>
   ${j.mont?.date?`<p class="muted" style="margin-top:10px">Montaj: <b>${fD(j.mont.date)} ${esc(j.mont.time||'')}</b> · ${esc(j.mont.tech||'usta atanmadı')} · ${j.mont.dur||60} dk</p>`:''}
  </div>
  <div class="grid" style="margin-top:16px"><div class="card kpi"><div class="l">Kumaş</div><div class="v num">${TL(tt.fab)}</div></div><div class="card kpi"><div class="l">Dikim ve montaj</div><div class="v num">${TL(tt.sew)}</div></div><div class="card kpi hero"><div class="l">Teklif toplamı</div><div class="v num">${TL(tt.tot)}</div></div></div>
  ${(j.rooms||[]).map((r,ri)=>`<div class="card"><h2>${esc(r.name)}<button class="r btn s" data-a="win" data-id="${esc(id)}" data-r="${ri}">Pencere ekle</button></h2><div class="list">${(r.wins||[]).map((w,wi)=>{const c=winCalc(w);return `<button class="row" data-a="win" data-id="${esc(id)}" data-r="${ri}" data-w="${wi}"><div class="m"><div class="t">${esc(w.label||'Pencere')} · ${esc(w.type)} · ${esc(w.pleat||'')} 1:${String(w.ratio).replace('.',',')}</div><div class="d">${w.w}×${w.h} cm · ${c.mode==='panel'?c.panels+' panel × '+fq(c.cut,'m')+' = ':''}${fq(c.fab,'m')} kumaş${c.hooks?' · '+c.hooks+' kanca':''} · ray ${fq(c.rail,'m')}${c.p?' · '+esc(c.p.name):' · kumaş seçilmedi'}${c.warn.length?' · ⚠ '+esc(c.warn[0]):''}</div></div><div class="k num">${TL(c.tot)}</div></button>`}).join('')||'<p class="empty">Bu odada pencere yok.</p>'}</div></div>`).join('')}`;
}
function jobSheet(id){
  const j=id?S.curtain[id]:{date:today()};
  sheet(id?'Ölçü bilgileri':'Yeni ölçü',`<label class="field"><span>Müşteri</span><select name="cid" required><option value="">Seçin</option>${vals('customers').sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(x=>`<option value="${esc(x.id)}" ${x.id===j.cid?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
   <label class="field"><span>Adres</span><textarea name="addr" rows="2">${esc(j.addr||S.customers[j.cid]?.addr||'')}</textarea></label>
   <div class="cols"><label class="field"><span>Ölçü tarihi</span><input name="date" type="date" value="${esc(j.date||today())}"></label><label class="field"><span>Ölçüyü alan</span><input name="by" value="${esc(j.by||'')}"></label></div>
   <label class="field"><span>Not</span><input name="note" value="${esc(j.note||'')}"></label>
   ${id&&!j.cancel?`<button type="button" class="btn d" data-a="jobCancel" data-id="${esc(id)}">İşi iptal et</button>`:''}`,id?'Kaydet':'Oluştur',async f=>{
    if(!f.cid)return toast('Müşteri seçin. Yoksa önce Müşteriler bölümünden ekleyin.',1);
    const nid=id||rid(),o={...(id?clone(j):{st:0,rooms:[{name:'Salon',wins:[]}],log:[{st:0,at:nowISO()}],at:nowISO()}),cid:f.cid,addr:f.addr.trim(),date:f.date||today(),by:f.by.trim(),note:f.note.trim()};
    await put('curtain',nid,o);UI.cj=nid;if(route()!=='perde')location.hash='perde';else schedule();return true});
}
function winForm(w){
  const fab=vals('products').filter(p=>U(p)==='m').sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  return `<div class="cols"><label class="field"><span>Etiket</span><input name="label" value="${esc(w.label||'')}" placeholder="Balkon kapısı"></label><label class="field"><span>Tür</span><select name="type">${CTYPES.map(x=>`<option ${x===w.type?'selected':''}>${x}</option>`).join('')}</select></label></div>
   <div class="cols"><label class="field"><span>Genişlik (cm)</span><input name="w" inputmode="numeric" required value="${esc(w.w||'')}"></label><label class="field"><span>Yükseklik (cm)</span><input name="h" inputmode="numeric" required value="${esc(w.h||'')}"></label></div>
   <div class="cols"><label class="field"><span>Pile</span><select name="pleat">${PLEATS.map(x=>`<option ${x===w.pleat?'selected':''}>${x}</option>`).join('')}</select></label><label class="field"><span>Pile sıklığı</span><select name="ratio">${[1,1.5,2,2.5,3].map(x=>`<option value="${x}" ${+w.ratio===x?'selected':''}>1:${String(x).replace('.',',')}</option>`).join('')}</select></label></div>
   <label class="field"><span>Kumaş (metre ürünler)</span><select name="pid"><option value="">Sonra seçilecek</option>${fab.map(p=>`<option value="${esc(p.id)}" ${p.id===w.pid?'selected':''}>${esc(p.name)}${p.color?' · '+esc(p.color):''} · ${TL(p.priceK)}/m</option>`).join('')}</select></label>
   <div class="cols"><label class="field"><span>Kumaş eni (cm)</span><input name="fw" inputmode="numeric" value="${esc(w.fw||'')}"></label><label class="field"><span>Desen raporu (cm)</span><input name="rep" inputmode="numeric" value="${esc(w.rep||'')}" placeholder="yoksa boş"></label></div>
   <div class="cols"><label class="field"><span>Açılış</span><select name="side">${['Ortadan','Tek sağ','Tek sol','Çift kanat'].map(x=>`<option ${x===w.side?'selected':''}>${x}</option>`).join('')}</select></label><label class="field"><span>Dikim + montaj (₺)</span><input name="sew" inputmode="decimal" value="${w.sewK!=null?esc(nf.format(w.sewK/100)):''}" placeholder="otomatik"></label></div>
   <div id="wcOut"></div>`;
}
function readWin(f){return {label:(f.label||'').trim(),type:f.type,w:parseInt(f.w)||0,h:parseInt(f.h)||0,pleat:f.pleat,ratio:parseFloat(f.ratio)||2,pid:f.pid||'',fw:parseInt(f.fw)||0,rep:parseInt(f.rep)||0,side:f.side,...(f.sew&&String(f.sew).trim()?{sewK:parseTL(f.sew)}:{})}}
function updWin(){const f=$('#sf');if(!f||!$('#wcOut'))return;const o={};f.querySelectorAll('[name]').forEach(x=>o[x.name]=x.value);
  const pf=S.products[o.pid];if(pf&&document.activeElement?.name==='pid'&&!o.fw){const m=String(pf.size||'').match(/(\d{2,3})/);if(m){f.querySelector('[name=fw]').value=m[1];o.fw=m[1]}}
  const w=readWin(o);if(!w.w||!w.h||!w.fw){$('#wcOut').innerHTML='<p class="muted">Genişlik, yükseklik ve kumaş enini girince metraj burada hesaplanır.</p>';return}
  const c=winCalc(w);
  $('#wcOut').innerHTML=`<div class="card" style="background:var(--fill);border:0;box-shadow:none"><div class="muted">Gereken kumaş</div><div class="big num">${fq(c.fab,'m')}</div><div class="muted">${c.mode==='panel'?c.panels+' panel × '+fq(c.cut,'m')+' kesim boyu':c.mode==='stor'?c.panels+' parça × '+fq(c.cut,'m'):'Boydan kullanım · kesim boyu '+fq(c.cut,'m')}${c.hooks?' · '+c.hooks+' kanca':''} · ray/korniş ≈ ${fq(c.rail,'m')}</div>${c.warn.map(x=>`<p style="color:var(--orange);margin:6px 0 0">${esc(x)}</p>`).join('')}${c.p?`<div class="tot"><span>Kumaş</span><span class="num">${TL(c.fabK)}</span></div>`:''}<div class="tot"><span>Dikim + montaj</span><span class="num">${TL(c.sewK)}</span></div><div class="tot b"><span>Toplam</span><span class="num">${TL(c.tot)}</span></div><p class="muted" style="margin:8px 0 0">Paylar: üst ${CUR().ust}, etek ${CUR().etek}, yan kıvrım ${CUR().yan}, dikiş ${CUR().dikis} cm (Ayarlar'dan değişir).</p></div>`}
function winSheet(id,ri,wi){
  const j=S.curtain[id],w=wi!=null?j.rooms[ri].wins[wi]:{type:'Tül',pleat:'Kalem pile',ratio:2.5,fw:300,side:'Ortadan'};
  sheet(wi!=null?'Pencereyi düzenle':j.rooms[ri].name+' · pencere ekle',winForm(w)+(wi!=null?`<button type="button" class="btn d" data-a="winDel" data-id="${esc(id)}" data-r="${ri}" data-w="${wi}">Pencereyi sil</button>`:''),'Kaydet',async f=>{
    const nw=readWin(f);if(!nw.w||!nw.h)return toast('Genişlik ve yüksekliği girin.',1);if(!nw.fw)return toast('Kumaş enini girin.',1);
    const o=clone(j);if(wi!=null)o.rooms[ri].wins[wi]=nw;else o.rooms[ri].wins.push(nw);await put('curtain',id,o);return true},'win');
  setTimeout(updWin,30);
}
function calcOnly(){sheet('Metraj hesapla',winForm({type:'Tül',pleat:'Kalem pile',ratio:2.5,fw:300,side:'Ortadan'}),null,null,'win');setTimeout(updWin,30)}
function montSheet(id){
  const j=S.curtain[id],m=j.mont||{date:addDays(today(),3),time:'10:00',dur:90};
  const techs=[...new Set(vals('curtain').map(x=>x.mont?.tech).filter(Boolean))];
  sheet('Montaj planla',`<div class="cols"><label class="field"><span>Tarih</span><input name="date" type="date" required value="${esc(m.date)}"></label><label class="field"><span>Saat</span><input name="time" type="time" value="${esc(m.time||'10:00')}"></label><label class="field"><span>Süre (dk)</span><input name="dur" inputmode="numeric" value="${esc(m.dur||90)}"></label></div>
   <label class="field"><span>Usta</span><input name="tech" list="techs" value="${esc(m.tech||'')}"><datalist id="techs">${techs.map(t=>`<option value="${esc(t)}">`).join('')}</datalist></label>`,'Kaydet',async f=>{
    if(!f.date)return toast('Tarih seçin.',1);
    const mm=t=>{const [h,mi]=String(t||'00:00').split(':').map(Number);return h*60+mi},s=mm(f.time),e=s+(parseInt(f.dur)||90),tech=f.tech.trim();
    if(tech){const clash=vals('curtain').find(x=>x.id!==id&&!x.cancel&&x.mont&&x.mont.date===f.date&&x.mont.tech===tech&&mm(x.mont.time)<e&&mm(x.mont.time)+(x.mont.dur||90)>s);
      if(clash)return toast(tech+' o saatte '+cname(clash.cid)+' montajında ('+clash.mont.time+'). Başka saat seçin.',1)}
    const o=clone(j);o.mont={date:f.date,time:f.time,dur:parseInt(f.dur)||90,tech};if((o.st||0)<6&&(o.st||0)>=5){o.st=6;o.log=[...(o.log||[]),{st:6,at:nowISO()}]}
    await put('curtain',id,o);toast('Montaj planlandı');return true});
}
async function workOrder(id){
  const j=S.curtain[id],cu=S.customers[j.cid]||{},tt=jobTotals(j);
  const rows=(j.rooms||[]).map(r=>`<h2>${esc(r.name)}</h2><table><tr><th>Pencere</th><th>Ölçü</th><th>Tür / pile</th><th>Kumaş</th><th>Kesim</th><th>Toplam</th><th>Kanca</th><th>Açılış</th></tr>${(r.wins||[]).map(w=>{const c=winCalc(w);return `<tr><td>${esc(w.label||'—')}</td><td>${w.w} × ${w.h} cm</td><td>${esc(w.type)} · ${esc(w.pleat)} 1:${String(w.ratio).replace('.',',')}</td><td>${c.p?esc(c.p.name+(c.p.color?' · '+c.p.color:'')):'—'}<br><small>en ${w.fw} cm${w.rep?' · rapor '+w.rep+' cm':''}</small></td><td>${c.mode==='panel'?c.panels+' × '+c.cut+' cm':c.cut+' cm boy'}</td><td><b>${fq(c.fab,'m')}</b></td><td>${c.hooks||'—'}</td><td>${esc(w.side||'')}</td></tr>`}).join('')}</table>`).join('');
  const html=`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>İş emri ${esc(cu.name||'')}</title><style>body{font:13px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;margin:24px}h1{font-size:22px;margin:0}h2{font-size:15px;margin:18px 0 6px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:6px;text-align:left;vertical-align:top}th{background:#f2f2f7}.m{color:#555}.box{border:1px dashed #999;height:120px;margin-top:8px}@media print{body{margin:10mm}}</style></head><body><h1>${esc(SET().name||'MARİFA')} · Terzi iş emri</h1><p class="m">${fD(today())} · Durum: ${CST[j.st||0]}${j.oid?' · Sipariş '+esc(j.oid):''}</p><p><b>${esc(cu.name||'')}</b> · ${esc(cu.phone||'')}<br>${esc(j.addr||'')}</p>${j.note?`<p>Not: ${esc(j.note)}</p>`:''}${rows}<p class="m">Paylar: üst ${CUR().ust} cm, etek ${CUR().etek} cm, yan kıvrım ${CUR().yan} cm, dikiş payı ${CUR().dikis} cm.</p>${j.mont?.date?`<p><b>Montaj:</b> ${fD(j.mont.date)} ${esc(j.mont.time||'')} · ${esc(j.mont.tech||'')}</p>`:''}<h2>Kroki / notlar</h2><div class="box"></div><p class="m">Terzi imza: ____________ &nbsp; Teslim tarihi: ____________</p></body></html>`;
  await save('MARIFA_IsEmri_'+String(cu.name||'musteri').replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/g,'_')+'_'+today().replace(/-/g,'')+'.html',html);
}

/* ================= Ayarlar ================= */
V.ayarlar=()=>{
  const s=SET(),md=MODS(),pr=PR(),fb=FAB(),cr=CUR(),dis=ADMIN?'':'disabled';
  const MODL=[['ocr','Faturadan mal kabul (yapay zeka ile okuma)'],['price','Satış fiyatı önerici'],['fabric','Top ve parça kumaş takibi'],['alarm','Toptancı zam uyarısı'],['curtain','Perde ölçü, iş emri ve montaj'],['efat','Fatura bilgileri ve fatura listesi']];
  return `<form id="setF"><div class="two"><div>
   <div class="card"><h2>Mağaza bilgileri</h2>
    <label class="field"><span>Mağaza adı</span><input name="name" value="${esc(s.name||'')}" placeholder="MARİFA Ev Tekstili" ${dis}></label>
    <label class="field"><span>Telefon</span><input name="phone" value="${esc(s.phone||'')}" ${dis}></label>
    <div class="cols"><label class="field"><span>Varsayılan vade farkı (%)</span><input name="rate" inputmode="decimal" value="${esc(String((s.rateBps||0)/100).replace('.',','))}" ${dis}></label><label class="field"><span>Metre satış adımı (cm)</span><input name="step" inputmode="numeric" value="${esc(s.step||5)}" ${dis}></label></div></div>
   <div class="card"><h2>Modüller</h2>${MODL.map(([k,t])=>`<label class="chk"><input type="checkbox" name="mod_${k}" ${md[k]?'checked':''} ${dis}> ${t}</label>`).join('')}${MODE==='db'&&!SM?'<p class="muted">Fatura okuma bu görünümde kullanılamıyor.</p>':''}</div>
   <div class="card"><h2>Fiyat ve marj</h2><p class="muted">Önerilen fiyat = maliyet ÷ (1 − hedef marj), sonra fiyat sonu kuralına yuvarlanır.</p>
    <div class="cols">${CATS.map(c=>`<label class="field"><span>${c} hedef marj %</span><input name="m_${c}" inputmode="numeric" value="${esc(pr.m[c]??40)}" ${dis}></label>`).join('')}</div>
    <div class="cols"><label class="field"><span>En düşük marj %</span><input name="pmin" inputmode="numeric" value="${esc(pr.min)}" ${dis}></label><label class="field"><span>Fiyat sonu</span><select name="pend" ${dis}>${[['90',',90'],['99',',99'],['00','Tam lira'],['5',"5'in katı"]].map(([v,l])=>`<option value="${v}" ${pr.end===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="field"><span>Zam uyarısı eşiği %</span><input name="alarm" inputmode="numeric" value="${esc(s.alarmPct??5)}" ${dis}></label></div></div>
  </div><div>
   <div class="card"><h2>Kumaş ve perde</h2><div class="cols"><label class="field"><span>Parçaya ayırma eşiği (cm)</span><input name="th" inputmode="numeric" value="${esc(fb.th)}" ${dis}></label><label class="field"><span>Parça indirimi %</span><input name="pdisc" inputmode="numeric" value="${esc(fb.disc)}" ${dis}></label></div>
    <div class="cols"><label class="field"><span>Üst bask (cm)</span><input name="ust" inputmode="numeric" value="${esc(cr.ust)}" ${dis}></label><label class="field"><span>Etek payı (cm)</span><input name="etek" inputmode="numeric" value="${esc(cr.etek)}" ${dis}></label><label class="field"><span>Yan kıvrım (cm)</span><input name="yan" inputmode="numeric" value="${esc(cr.yan)}" ${dis}></label><label class="field"><span>Dikiş payı (cm)</span><input name="dikis" inputmode="numeric" value="${esc(cr.dikis)}" ${dis}></label></div>
    <label class="field"><span>Dikim + montaj ücreti (₺ / metre genişlik)</span><input name="sew" inputmode="decimal" value="${esc(nf.format(cr.sew/100))}" ${dis}></label></div>
   <div class="card"><h2>KDV oranları</h2><p class="muted">Kategori varsayılanlarıdır; ürün kartında değiştirilebilir. Oranları mali müşavirinizle kontrol edin.</p><div class="cols">${CATS.map(c=>`<label class="field"><span>${c} %</span><input name="k_${c}" inputmode="numeric" value="${esc(KDV(c))}" ${dis}></label>`).join('')}</div></div>
   ${ADMIN?'<button class="btn p w">Ayarları kaydet</button>':'<p class="muted">Ayarları yönetici değiştirebilir.</p>'}
  </div></div></form>
  <div class="two" style="margin-top:16px"><div>
   <div class="card"><h2>Excel raporları</h2><div class="list">
    ${[['xp','Ürünler ve stok'],['xc','Müşteriler ve bakiyeler'],['xi','Taksit vade listesi'],['xs','Satışlar (bu ay)'],['xk','Kasa hareketleri (bu ay)'],...(md.fabric?[['xr','Toplar ve parça kumaşlar']]:[]),...(md.efat?[['xf','Fatura listesi (bu ay, muhasebe için)']]:[])].map(([a,t])=>`<button class="row" data-a="${a}"><div class="m"><div class="t">${t}</div><div class="d">.xlsx</div></div><span style="color:var(--blue)">İndir</span></button>`).join('')}
   </div>${DL?'':'<p class="muted">Bu görünümde dosya indirme kullanılamıyor.</p>'}</div>
   ${md.efat?`<div class="card"><h2>e-Fatura / e-Arşiv</h2><p class="muted">Bu uygulama faturayı doğrudan GİB'e göndermez; bunun için anlaşmalı bir özel entegratör ve sunucu tarafı bağlantı gerekir (Modül 11 promptu). Burada müşteri vergi bilgilerini tutabilir, satışları “fatura kesildi” olarak işaretleyip fatura numarasını kaydedebilir ve aylık fatura listesini KDV dökümüyle Excel'e alabilirsiniz.</p></div>`:''}
  </div><div>
   <div class="card"><h2>Yetkiler</h2><p class="muted">${MODE==='db'?`Veriler bulutta saklanır. Personeli sayfaya <b>Katkıda bulunan (Contributor)</b> olarak ekleyin: satış, tahsilat, stok ve perde işlerini yapabilir; maliyet, kâr, fatura okuma ve zam uyarılarını göremez.`:'Bu görünümde veriler yalnızca bu tarayıcıda saklanır.'}</p><p>Şu anki görünüm: <b>${ADMIN?'Yönetici':'Personel'}</b></p></div>
   <div class="card"><h2>Yedekleme</h2><p class="muted">Tüm verilerin bir kopyasını dosya olarak saklayın. Haftada en az bir kez önerilir.</p><div class="acts"><button class="btn" data-a="backup">Yedek indir</button>${ADMIN?'<button class="btn" data-a="restore">Yedekten geri yükle</button>':''}</div></div>
  </div></div>`;
};
let setX=(o,f)=>o;
function saveSettings(form){
  const f={};form.querySelectorAll('[name]').forEach(x=>f[x.name]=x.type==='checkbox'?x.checked:x.value);
  const n=(v,d)=>{const x=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(x)?x:d};
  const o={...clone(SET()),name:f.name.trim(),phone:f.phone.trim(),rateBps:Math.round(n(f.rate,0)*100),step:Math.max(1,Math.round(n(f.step,5))),alarmPct:n(f.alarm,5),
    mods:Object.fromEntries(['ocr','price','fabric','alarm','curtain','efat'].map(k=>[k,!!f['mod_'+k]])),
    price:{m:Object.fromEntries(CATS.map(c=>[c,n(f['m_'+c],40)])),min:n(f.pmin,20),end:f.pend},
    fab:{th:Math.round(n(f.th,150)),disc:n(f.pdisc,30)},
    cur:{ust:Math.round(n(f.ust,5)),etek:Math.round(n(f.etek,10)),yan:Math.round(n(f.yan,5)),dikis:Math.round(n(f.dikis,3)),sew:parseTL(f.sew)||0},
    kdv:Object.fromEntries(CATS.map(c=>[c,n(f['k_'+c],20)]))};
  put('settings','main',setX(o,f)).then(ok=>ok&&toast('Ayarlar kaydedildi'));
}
EXP.xr=()=>xlsx('TopParca','Toplar',[{h:'Tür',w:8},{h:'Kumaş',w:30},{h:'Top / parça no',w:16},{h:'Gelen (m)',w:10,t:'n'},{h:'Kalan (m)',w:10,t:'n'},{h:'Durum',w:12},{h:'Fiyat',w:12,t:'m'}],
  [...vals('rolls').map(r=>['Top',S.products[r.pid]?.name||'',r.no,r.len/100,rollRem(r)/100,r.st==='bitti'?'Bitti':'Aktif','']),...vals('parca').map(x=>['Parça',x.name,x.bc,x.cm/100,x.st==='stok'?x.cm/100:0,x.st==='stok'?'Stokta':'Satıldı',x.priceK])]);
EXP.xf=()=>{const m=today().slice(0,7),rows=[];
  vals('orders').filter(o=>o.date.slice(0,7)===m&&o.status!=='cancel').sort((a,b)=>a.at<b.at?-1:1).forEach(o=>{const c=S.customers[o.cid]||{},by={};
    o.lines.forEach(l=>{const q=l.qty-(l.ret||0);if(!q)return;const g=netLine(o,l,q),r=l.kdv??20;by[r]=(by[r]||0)+g});
    Object.entries(by).forEach(([r,g])=>{const mat=Math.round(g*100/(100+ +r));rows.push([o.date,o.id,c.name||'Nihai tüketici',c.tax||'',c.vd||'',c.tax?.length===10?'e-Fatura / e-Arşiv (sorgulayın)':'e-Arşiv',+r,mat,g-mat,g,o.inv?.no||''])})});
  return xlsx('FaturaListesi','Faturalar',[{h:'Tarih',w:12,t:'d'},{h:'Sipariş no',w:16},{h:'Alıcı',w:24},{h:'TCKN / VKN',w:14},{h:'Vergi dairesi',w:14},{h:'Belge türü',w:24},{h:'KDV %',w:7,t:'n'},{h:'Matrah',w:14,t:'m'},{h:'KDV',w:12,t:'m'},{h:'KDV dahil',w:14,t:'m'},{h:'Fatura no',w:18}],rows)};
A.xr=()=>EXP.xr();A.xf=()=>EXP.xf();

/* ================= Eylemler ================= */
Object.assign(A,{
  more:()=>sheet('Diğer bölümler',`<div class="list">${[['urunler','Ürünler'],['katalog','Kumaş kataloğu'],...(MODS().curtain?[['perde','Perde ve dikim']]:[]),['ceyiz','Çeyiz listeleri'],['kasa','Kasa'],['ayarlar','Ayarlar ve raporlar']].map(([h,t])=>`<a class="row" href="#${h}" style="color:inherit"><div class="m"><div class="t">${t}</div></div><span style="color:var(--sub)">›</span></a>`).join('')}</div>`,null),
  prod:b=>prodSheet(b.dataset.id||null),
  adj:b=>adjSheet(b.dataset.id),
  scan:scanSheet,
  cust:b=>custSheet(b.dataset.id||null,id=>{if(!b.dataset.id){UI.cust=id;schedule()}}),
  custNewSale:()=>custSheet(null,id=>{UI.cid=id;schedule()}),
  order:b=>orderSheet(b.dataset.id),
  deliver:b=>deliverSheet(b.dataset.id),
  ret:b=>returnSheet(b.dataset.id),
  meter:b=>{const l=UI.cart[+b.dataset.i];meterSheet(l.pid,+b.dataset.i)},
  mq:b=>{const i=$('#mIn');i.value=q2in(+b.dataset.v,'m');i.dispatchEvent(new Event('input',{bubbles:true}))},
  rmLine:b=>{UI.cart.splice(+b.dataset.i,1);schedule()},
  applySugg:b=>{const i=$('#sf [name=price]');if(i){i.value=nf.format(+b.dataset.v/100);updHint()}},
  askPrice:priceAsk,
  parcalar:parcaSheet,
  sellParca:b=>{closeSheet();addParca(b.dataset.id)},
  newRoll:b=>{const pid=b.dataset.id,p=S.products[pid];sheet('Top ekle',`<p class="muted">${esc(p.name)}</p><div class="cols"><label class="field"><span>Top uzunluğu (metre)</span><input name="len" inputmode="decimal" required></label><label class="field"><span>Kaç top geldi?</span><input name="cnt" inputmode="numeric" value="1"></label><label class="field"><span>Parti / lot no</span><input name="no"></label></div><label class="chk"><input type="checkbox" name="add" checked> Uzunluğu stoka ekle (yeni gelen top)</label>`,'Ekle',async f=>{const len=parseQ(f.len,'m');if(!(len>0))return toast('Uzunluğu girin.',1);const N=Math.max(1,Math.min(50,parseInt(f.cnt)||1)),base=vals('rolls').filter(r=>r.pid===pid).length;for(let i=1;i<=N;i++){const no=(f.no.trim()?f.no.trim()+'-':'T')+String(f.no.trim()?i:base+i).padStart(f.no.trim()?1:3,'0');await put('rolls',rid(),{pid,no,seq:i+'/'+N,len,cuts:[],st:'ok',bc:newEAN(),at:nowISO()})}if(f.add)await put('adj',rid(),{pid,qty:len*N,why:'Mal kabul ('+N+' top)',at:nowISO(),date:today()});toast(N+' top eklendi; etiketleri kuyrukta');prodSheet(pid);return false})},
  splitRoll:b=>{const r=S.rolls[b.dataset.id],p=S.products[r.pid],rem=rollRem(r),fb=FAB(),pk=Math.round(amt(p.priceK,rem,'m')*(100-fb.disc)/100);
    sheet('Parçaya ayır',`<p class="muted">${esc(p.name)} · top ${esc(r.no)} · kalan ${fq(rem,'m')}</p><label class="field"><span>Parça uzunluğu (metre)</span><input name="cm" inputmode="decimal" value="${esc(q2in(rem,'m'))}"></label><label class="field"><span>Parça satış fiyatı (₺)</span><input name="pr" inputmode="decimal" value="${esc(nf.format(pk/100))}"></label><p class="muted">Varsayılan: metre fiyatının %${fb.disc} altı. Parça kendi barkoduyla bütün olarak satılır; uzunluğu ana stoktan düşülür.</p>`,'Ayır',async f=>{
      const cm=parseQ(f.cm,'m'),pr=parseTL(f.pr);if(!(cm>0)||cm>rem)return toast('Uzunluk 0 ile '+fq(rem,'m')+' arasında olmalı.',1);if(!(pr>=0))return toast('Fiyatı kontrol edin.',1);
      const pid2=rid(),o=clone(r);o.cuts=[...(o.cuts||[]),{cm,why:'Parçaya ayrıldı',ref:pid2,at:nowISO()}];if(rollRem(o)<=0)o.st='bitti';
      await put('rolls',r.id,o);await put('parca',pid2,{pid:r.pid,name:p.name+(p.color?' · '+p.color:''),cm,priceK:pr,bc:newEAN(),roll:r.id,st:'stok',kdv:p.kdv??KDV(p.cat),at:nowISO()});
      if(ADMIN&&costOf(r.pid)!=null)await put('costs','p-'+pid2,{costK:amt(costOf(r.pid),cm,'m')});
      await put('adj',rid(),{pid:r.pid,qty:-cm,why:'Parçaya ayrıldı (top '+r.no+')',at:nowISO(),date:today()});toast('Parça ayrıldı; etiketini basabilirsiniz');prodSheet(r.pid);return false})},
  alApply:async b=>{const a=S.alerts[b.dataset.id],p=S.products[a.pid];if(!p)return;if(!(await ask(p.name+' satış fiyatı '+TL(p.priceK)+' → '+TL(+b.dataset.v)+' olsun mu? Raf etiketini yeniden basmayı unutmayın.','Uygula')))return;await put('products',a.pid,{...clone(p),priceK:+b.dataset.v});await put('alerts',a.id,{...clone(a),st:'done'});toast('Fiyat güncellendi')},
  alClose:b=>{const a=S.alerts[b.dataset.id];put('alerts',a.id,{...clone(a),st:'closed'})},
  invoice:()=>$('#invFile').click(),
  invRec:b=>{const o=S.orders[b.dataset.id],c=S.customers[o.cid],inv=o.inv||{type:c?.tax?.length===10?'e-Fatura':'e-Arşiv',date:today()};
    sheet('Fatura bilgisi',`<p class="muted">${invHint(o)}</p><div class="cols"><label class="field"><span>Belge türü</span><select name="type">${['e-Arşiv','e-Fatura','Kâğıt fatura'].map(x=>`<option ${x===inv.type?'selected':''}>${x}</option>`).join('')}</select></label><label class="field"><span>Fatura no</span><input name="no" value="${esc(inv.no||'')}" placeholder="ABC2026000000001"></label><label class="field"><span>Tarih</span><input name="date" type="date" value="${esc(inv.date||today())}"></label></div>`,'Kaydet',async f=>{if(!f.no.trim())return toast('Fatura numarasını girin.',1);await put('orders',b.dataset.id,{...clone(o),inv:{type:f.type,no:f.no.trim(),date:f.date||today()}});toast('Fatura bilgisi kaydedildi');return true})},
  newJob:()=>jobSheet(null),
  jobEdit:b=>jobSheet(b.dataset.id),
  openJob:b=>{UI.cj=b.dataset.id;if(route()!=='perde')location.hash='perde';else schedule();window.scrollTo(0,0)},
  backJob:()=>{UI.cj=null;schedule()},
  calcOnly,
  room:b=>{const id=b.dataset.id;sheet('Oda ekle',`<label class="field"><span>Oda adı</span><input name="n" required list="rooms"><datalist id="rooms">${['Salon','Oturma odası','Yatak odası','Çocuk odası','Mutfak','Balkon'].map(x=>`<option value="${x}">`).join('')}</datalist></label>`,'Ekle',async f=>{if(!f.n.trim())return toast('Oda adını yazın.',1);const o=clone(S.curtain[id]);o.rooms=[...(o.rooms||[]),{name:f.n.trim(),wins:[]}];await put('curtain',id,o);return true})},
  win:b=>winSheet(b.dataset.id,+b.dataset.r,b.dataset.w!=null?+b.dataset.w:null),
  winDel:async b=>{if(!(await ask('Pencere silinsin mi?','Sil',1)))return;const o=clone(S.curtain[b.dataset.id]);o.rooms[+b.dataset.r].wins.splice(+b.dataset.w,1);await put('curtain',b.dataset.id,o);closeSheet()},
  jobNext:async b=>{const id=b.dataset.id,o=clone(S.curtain[id]),n=(o.st||0)+1;if(n===2&&!o.oid&&!(await ask('Sipariş henüz satışa aktarılmadı. Yine de “Onaylandı” yapılsın mı?','Devam')))return;if(n===6&&!o.mont?.date){montSheet(id);return}o.st=n;o.log=[...(o.log||[]),{st:n,at:nowISO()}];await put('curtain',id,o);toast(CST[n])},
  jobCancel:async b=>{if(!(await ask('Perde işi iptal edilsin mi?','İptal et',1)))return;const o=clone(S.curtain[b.dataset.id]);o.cancel=true;await put('curtain',b.dataset.id,o);closeSheet()},
  mont:b=>montSheet(b.dataset.id),
  workOrder:b=>workOrder(b.dataset.id),
  jobSale:b=>{const id=b.dataset.id,j=S.curtain[id],fab={};let sew=0;
    (j.rooms||[]).forEach(r=>(r.wins||[]).forEach(w=>{const c=winCalc(w);sew+=c.sewK;if(c.p)fab[w.pid]=(fab[w.pid]||0)+c.fab}));
    UI.cart=Object.entries(fab).map(([pid,cm])=>{const p=S.products[pid];return{pid,name:p.name,var:pvar(p),priceK:p.priceK,qty:cm,u:'m'}});
    if(sew)UI.cart.push({pid:'',name:'Perde dikim ve montaj',var:'Hizmet',priceK:sew,qty:1,u:'a',svc:true,kdv:20});
    UI.cid=j.cid;UI.curtain=id;UI.later=true;location.hash='satis'}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.sq!=null){const v=parseQ(t.value,'m');if(v>=0)UI.scan.lines[+t.dataset.sq].qty=v;return}
  if(t.dataset.iv&&INV){const l=INV.lines[+t.dataset.i];if(t.dataset.iv==='qty')l.qty=parseQ(t.value,l.unit)||0;if(t.dataset.iv==='cost')l.costK=parseTL(t.value)||0;return}
  if(sheetKind==='ask'){updAsk();return}
  if(sheetKind==='win'){updWin();return}
  if(t.id==='mIn'&&sheetPid){const p=S.products[sheetPid],cm=parseQ(t.value,'m');const e2=$('#mTot');if(e2)e2.lastElementChild.textContent=cm>0?TL(amt(p.priceK,cm,'m')):'—';return}
  if(t.closest&&t.closest('#sheet')&&['cost','price','cat'].includes(t.name))updHint();
});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.iv&&INV){const l=INV.lines[+t.dataset.i];if(t.dataset.iv==='skip'){l.skip=!t.checked;reviewInvoice()}if(t.dataset.iv==='pid'){l.pid=t.value;l.how='';reviewInvoice()}return}
  if(sheetKind==='ask'&&t.id==='paP'){updAsk();return}
  if(sheetKind==='win'){updWin();return}
  if(t.closest&&t.closest('#sheet')&&t.name==='cat')updHint();
});
$('#invFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)readInvoice(f)});
window.addEventListener('hashchange',()=>{UI.cj=route()==='perde'?UI.cj:null});
const titleOf=()=>route()==='perde'&&UI.cj&&S.curtain[UI.cj]?cname(S.curtain[UI.cj].cid):null;
new MutationObserver(()=>{const t=titleOf();if(t&&$('#title').textContent!==t)$('#title').textContent=t;document.querySelectorAll('#nav a[data-r=perde]').forEach(a=>a.hidden=!MODS().curtain)}).observe($('#view'),{childList:true});

