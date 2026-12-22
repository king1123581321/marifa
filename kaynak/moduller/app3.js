
/* ================= MODÜL 12 ================= */
const TXO=()=>({fw:240,pay:5,kapak:15,lastik:10,cekme:0,pick:'max',...(SET().tx||{})});
function presets(){const m={};TXP.forEach(p=>m[p.id]={...p});Object.entries(S.presets||{}).forEach(([id,o])=>{m[id]={...(m[id]||{}),...o,id}});return m}
const TXCATS=['Nevresim','Düz çarşaf','Lastikli çarşaf','Yastık kılıfı','Takım','Döşek yüzü','Döşek mitili','Yorgan mitili','Yastık mitili'];
const TXTYPE={Nevresim:'zarf','Düz çarşaf':'duz','Lastikli çarşaf':'lastik','Yastık kılıfı':'yastik','Döşek yüzü':'zarf','Döşek mitili':'zarf','Yorgan mitili':'zarf','Yastık mitili':'yastik'};
function need(p,qty){const o=TXO(),r=txCalc(p,o,qty,presets()),tbl=p.tbl?(o.cekme?Math.ceil(p.tbl*(1+o.cekme/100)):p.tbl)*qty:0;
  const pick=!tbl?'f':o.pick==='tbl'?'t':o.pick==='f'?'f':(tbl>=r.cm?'t':'f');return {...r,tbl,use:pick==='t'?tbl:r.cm,pick,diff:tbl?r.cm-tbl:0}}
const okImg=s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
const photo=pid=>{const x=S.photos&&S.photos[pid];return x&&okImg(x.img)?x.img:''};
async function thumb(file,max=520){const b=await createImageBitmap(file),s=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.72)}
let photoFor=null;

/* ---- Satıcı kapısı: cihazdaki satıcı adı ---- */
const SELLER_K='marifa.seller';
let SELLER='';try{SELLER=localStorage.getItem(SELLER_K)||''}catch(e){}
function sellerSheet(){sheet('Satıcı',`<p class="muted">Bu cihazda satış yapan kişinin adı. Satış ve tahsilatlar bu adla kaydedilir; günlük satıcı raporu buna göre çıkar.</p><label class="field"><span>Satıcı adı</span><input name="n" value="${esc(SELLER)}" list="sellers" required><datalist id="sellers">${[...new Set(vals('orders').map(o=>o.by).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>`,'Kaydet',f=>{SELLER=f.n.trim();try{localStorage.setItem(SELLER_K,SELLER)}catch(e){}schedule();return true})}

/* ---- Müşteri kapısı: kiosk formu ve QR ---- */
function kiosk(){
  const k=document.createElement('div');k.id='kiosk';
  k.innerHTML=`<style>#kiosk{position:fixed;inset:0;z-index:70;background:var(--bg);overflow:auto;padding:max(24px,env(safe-area-inset-top)) 20px 40px}#kiosk .in{max-width:520px;margin:0 auto}#kiosk h1{font-size:32px;margin:12px 0 6px}#kiosk input{font-size:18px;min-height:52px}</style>
  <div class="in"><div style="display:flex;justify-content:space-between;align-items:center"><b style="letter-spacing:.04em">${esc(SET().name||'MARİFA')}</b><button class="back" type="button" id="kx">Satıcıya dön</button></div>
  <h1>Bilgilerinizi yazın</h1><p class="muted">Siparişiniz ve taksit hatırlatmalarınız için kullanılır.</p>
  <form id="kf" class="card" novalidate><div class="cols"><label class="field"><span>Ad *</span><input name="ad" required autocomplete="given-name"></label><label class="field"><span>Soyad *</span><input name="soyad" required autocomplete="family-name"></label></div>
  <label class="field"><span>Cep telefonu *</span><input name="tel" type="tel" inputmode="tel" required placeholder="05xx xxx xx xx" autocomplete="tel"></label>
  <label class="field"><span>Adres (isteğe bağlı)</span><textarea name="adres" rows="3" autocomplete="street-address"></textarea></label>
  <label class="chk"><input type="checkbox" name="proc"> Kişisel verilerimin sipariş ve ödeme takibi için işlenmesine onay veriyorum. *</label>
  <label class="chk"><input type="checkbox" name="wa"> Taksit, teslimat ve montaj bilgilendirmesini WhatsApp'tan almak istiyorum.</label>
  <label class="chk"><input type="checkbox" name="mkt"> Kampanyalardan haberdar olmak istiyorum.</label>
  <button class="btn p w" style="min-height:52px;font-size:17px;margin-top:10px">Gönder</button></form></div>`;
  document.body.appendChild(k);k.querySelector('[name=ad]').focus();
  k.querySelector('#kx').onclick=()=>k.remove();
  k.querySelector('#kf').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
    const ad=(f.ad||'').trim(),so=(f.soyad||'').trim(),tel=(f.tel||'').trim();
    if(!ad||!so)return toast('Ad ve soyad gerekli.',1);if(!wa(tel))return toast('Telefon numarasını kontrol edin.',1);if(!f.proc)return toast('Devam etmek için kişisel veri onayı gerekli.',1);
    await intake({name:ad+' '+so,phone:tel,addr:(f.adres||'').trim(),wa:!!f.wa,mkt:!!f.mkt});k.remove()};
}
async function intake(x){
  const d=wa(x.phone),ex=vals('customers').find(c=>wa(c.phone)===d);const at=nowISO();
  if(ex){const o=clone(S.customers[ex.id]),old=o.kvkk||{},log=(old.log||[]).slice(-20);const k={proc:true,wa:x.wa||!!old.wa,mkt:x.mkt||!!old.mkt};['proc','wa','mkt'].forEach(t=>{if(!!old[t]!==k[t])log.push({t,v:k[t],at,src:'müşteri formu'})});
    if(x.addr&&!o.addr)o.addr=x.addr;o.kvkk={...k,log};await put('customers',ex.id,o);UI.cid=ex.id;toast('Kayıtlı müşteri bulundu: '+o.name+(x.name.toLocaleLowerCase('tr')!==o.name.toLocaleLowerCase('tr')?' (girilen ad: '+x.name+')':''))}
  else{const id=rid();await put('customers',id,{name:x.name,phone:x.phone,addr:x.addr||'',note:'Müşteri formundan',kvkk:{proc:true,wa:!!x.wa,mkt:!!x.mkt,log:[{t:'proc',v:true,at,src:'müşteri formu'}]},at});UI.cid=id;toast('Müşteri kaydedildi ve satışa bağlandı')}
  schedule();
}
function parseIntake(t){const g=re=>{const m=t.match(re);return m?m[1].trim():''};
  let name=g(/ad(?:ı)?\s*soyad(?:ı)?\s*[:：]\s*(.+)/i)||[g(/^\s*ad\s*[:：]\s*(.+)$/im),g(/soyad\s*[:：]\s*(.+)/i)].filter(Boolean).join(' ');
  const phone=g(/telefon\s*[:：]\s*([+\d\s()-]{10,})/i)||((t.match(/(\+?9?0?\s*5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2})/)||[])[1]||'');
  return {name,phone:phone.replace(/\s+/g,' ').trim(),addr:g(/adres\s*[:：]\s*([\s\S]+?)(?:\n\s*\n|$)/i)}}
function qrUrl(){const shop=wa(SET().phone);const txt=`${SET().name||'MARİFA'} müşteri kaydı\nAd Soyad: \nTelefon: \nAdres (isteğe bağlı): \nDavet kodu (varsa): \nKişisel verilerimin sipariş ve ödeme takibi için işlenmesine onay veriyorum.`;return shop?'https://wa.me/'+shop+'?text='+encodeURIComponent(txt):''}
window.qrUrl=qrUrl;
async function qrSheet(){
  const url=qrUrl();
  sheet('QR ile müşteri bilgisi',`${url?`<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center"><div id="qrBox" style="background:#fff;padding:12px;border-radius:16px;width:244px;height:244px"></div><div style="flex:1;min-width:200px"><p style="margin-top:0"><b>Müşteri kendi telefonuyla okutsun.</b> WhatsApp'ta hazır bir mesaj açılır; adını, telefonunu ve isterse adresini yazıp mağazaya gönderir.</p><p class="muted">Gelen mesajı kopyalayıp aşağıya yapıştırın; bilgiler müşteri kartına dolar.</p></div></div>`:`<p>QR için önce Ayarlar'da mağazanın WhatsApp numarasını girin.</p>`}
   <label class="field" style="margin-top:14px"><span>WhatsApp'tan gelen mesaj</span><textarea name="msg" rows="5" placeholder="Ad Soyad: Ayşe Demir&#10;Telefon: 0532 …"></textarea></label>
   <p class="muted">Müşteri yanınızdaysa “Müşteriye doldurt” ile formu bu cihazda da açabilirsiniz.</p><button type="button" class="btn" data-a="kiosk">Müşteriye doldurt</button>`,'Bilgileri al',async f=>{
    const x=parseIntake(f.msg||'');if(!x.name||!wa(x.phone))return toast('Mesajda ad soyad ve telefon bulunamadı.',1);
    const consent=/onay/i.test(f.msg||'');
    if(!consent&&!(await ask('Mesajda kişisel veri onayı görünmüyor. Müşteriden sözlü onay aldıysanız devam edin.','Onay alındı')))return false;
    await intake({...x,wa:true,mkt:false});return true});
  if(url){try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js');const b=$('#qrBox');if(b&&window.QRCode)new window.QRCode(b,{text:url,width:220,height:220,correctLevel:window.QRCode.CorrectLevel.M})}catch(e){const b=$('#qrBox');if(b)b.textContent='QR oluşturulamadı.'}}
}

/* ---- Etiket + kumaş fotoğrafı ---- */
let LBL=null;
document.addEventListener('change',e=>{const t=e.target;if(t.id!=='lvL'&&t.id!=='lvF')return;const f=t.files[0];if(!f)return;const u=URL.createObjectURL(f);$('#'+t.id+'i').innerHTML=`<img src="${u}" alt="">`;$('#'+t.id+'d').textContent='Fotoğraf hazır · değiştirmek için dokunun'});
function labelAsk(imgs){return SM.json(`Birinci görsel bir kumaş topu etiketi${imgs.length>1?', ikinci görsel kumaşın kendisidir':''}. YALNIZCA şu JSON'u döndür:
{"supplier":"","supplierCode":"","articleName":"","variantNo":"","color":"","pattern":"","widthCm":0,"composition":"","gsm":0,"rollLengthM":0,"lotNo":"","barcode":"","dominantColors":[{"hex":"#","name":""}],"patternType":"DÜZ|ÇİZGİLİ|KARELİ|ÇİÇEKLİ|GEOMETRİK|DOKULU","styleTags":[""]}
Kurallar: Etikette yazmayanı boş ya da 0 bırak, tahmin etme. Türk top etiketlerinde ÜRÜN KODU / FİRMA (tedarikçi), KUMAŞ TİPİ (kumaş adı), RENK KODU, RENK ADI, PARTİ NO (lot), METRE, EN, KALİTE alanları olabilir; barkod numarası çizgilerin altındaki rakamlardır. variantNo: kumaşın varyant / desen numarası; etikette VARYANT, DESEN NO ya da renk adının başındaki V-90 gibi kod olarak geçer; renk kodu da varsa ikisini ' / ' ile yaz (örn. V-90 / 7736). variantNo'yu MUTLAKA ara, etikette yoksa boş bırak. rollLengthM metre cinsinden (Türkçe 50,5 → 50.5). dominantColors en fazla 3, Türkçe renk adıyla; yalnızca kumaş görselinden.`,{images:imgs,modelTier:'default'})}
async function labelFromFile(f,code){if(!(SM&&SMI))return prodSheet(null,code);sheet('Etiket okunuyor',`<p class="muted">Claude etiketteki bilgileri okuyor… 20–60 saniye sürebilir. Siz onaylamadan stok değişmez.</p>`,null);try{const r=await labelAsk([f]);LBL={...r,barcode:String(r.barcode||'').replace(/\D/g,'')||code||'',photo:''};labelReview()}catch(e){toast('Etiket okunamadı; bilgileri elle girin.',1);prodSheet(null,code)}}
function labelVisionSheet(){
  sheet('Etiket ve kumaş fotoğrafı',`<p class="muted">Top etiketinin ve kumaşın fotoğrafını çekin. Claude etiketten ürün bilgisini, kumaştan renk ve deseni okur; siz kontrol etmeden stok değişmez.</p>
   <style>.lvp{display:flex;align-items:center;gap:14px;padding:14px;border-radius:16px;background:var(--fill);cursor:pointer;margin-bottom:10px;min-height:76px}.lvp input{position:absolute;opacity:0;width:1px;height:1px}.lvp .ic{width:56px;height:56px;border-radius:12px;background:var(--card);display:grid;place-items:center;flex:none;overflow:hidden}.lvp .ic img{width:100%;height:100%;object-fit:cover}.lvp .ic svg{width:28px;height:28px;fill:none;stroke:var(--blue);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.lvp b{display:block;font-size:16px}.lvp small{color:var(--sub);font-size:13.5px}.lvp:focus-within{outline:2px solid var(--blue)}</style>
   ${[['lvL','1. Top etiketini çekin','Barkod ve yazılar ekranı dolduracak kadar yakından, gölgesiz'],['lvF','2. Kumaşı çekin (isteğe bağlı)','Renk ve desen için. Etiket fotoğrafında kumaş görünüyorsa atlayabilirsiniz']].map(([id,t,d])=>`<label class="lvp"><input type="file" id="${id}" accept="image/*" capture="environment"><span class="ic" id="${id}i"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span><span><b id="${id}t">${t}</b><small id="${id}d">${d}</small></span></label>`).join('')}`,'Oku',async()=>{
    const l=$('#lvL').files[0],fb=$('#lvF').files[0];if(!l)return toast('Etiket fotoğrafı gerekli.',1);
    const lim=await SM.limits().catch(()=>null),imgs=[l];if(fb&&(lim?.images?.maxCount||1)>=2)imgs.push(fb);
    const ph=await thumb(fb||l);
    $('#shB').innerHTML='<p class="muted">Okunuyor… 20–60 saniye sürebilir.</p>';
    try{
      const r=await labelAsk(imgs);
      LBL={...r,photo:ph,file:fb||null};labelReview();return false;
    }catch(e){toast(e&&e.code==='not_granted'?'Claude erişimine izin verilmedi.':'Etiket okunamadı; daha net bir fotoğraf deneyin.',1);labelVisionSheet();return false}
  },'lv');
}
function labelReview(){
  const r=LBL,ms=vals('products').filter(p=>U(p)==='m').sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  const bc=String(r.barcode||'').replace(/\D/g,''),hit=bc&&byBC(bc);let guess=hit?hit[0]:'';
  if(!guess&&r.supplierCode&&S.smap[smKey(r.supplier,r.supplierCode)])guess=S.smap[smKey(r.supplier,r.supplierCode)].pid;
  const rv=trUp(r.variantNo||'');if(!guess&&rv){const h=ms.find(p=>p.vno&&trUp(p.vno)===rv&&sim(r.articleName||'',p.name)>=.4);if(h)guess=h.id}
  if(!guess){let best=0;ms.forEach(p=>{if(rv&&p.vno&&trUp(p.vno)!==rv)return;const v=sim((r.articleName||'')+' '+(r.color||''),p.name+' '+(p.color||''));if(v>best&&v>=.5){best=v;guess=p.id}})}
  const cols=(Array.isArray(r.dominantColors)?r.dominantColors:[]).filter(c=>/^#[0-9a-f]{6}$/i.test(c.hex||'')).slice(0,3);
  sheet('Etiketi kontrol et',`${r.photo?`<img src="${r.photo}" alt="Kumaş" style="width:100%;max-height:220px;object-fit:cover;border-radius:16px;margin-bottom:8px">`:''}${r.file?`<button type="button" class="btn s" data-a="lblStudio" style="margin-bottom:12px">${r.sw?'Kumaş görselini değiştir':'Kumaş görselini hazırla: yatakta / arka plansız'}</button>`:''}
   ${cols.length?`<div class="acts" style="margin-bottom:12px">${cols.map(c=>`<span class="badge"><i style="width:12px;height:12px;border-radius:50%;background:${c.hex};margin-right:6px;border:1px solid var(--line)"></i>${esc(c.name||c.hex)}</span>`).join('')}${r.patternType?B(String(r.patternType),'b-blue'):''}</div>`:''}
   <label class="field"><span>Eşleştir</span><select name="pid"><option value="new">+ Yeni kumaş olarak ekle</option>${ms.map(p=>`<option value="${esc(p.id)}" ${p.id===guess?'selected':''}>${esc(p.name)}${p.vno?' · Var. '+esc(p.vno):''}${p.color?' · '+esc(p.color):''}</option>`).join('')}</select></label>
   <div class="cols"><label class="field"><span>Kumaş adı</span><input name="name" value="${esc(r.articleName||'')}"></label><label class="field"><span>Varyant no (zorunlu)</span><input name="vno" required value="${esc(r.variantNo||'')}" placeholder="Örn. V-90" style="${r.variantNo?'':'border:1.5px solid var(--orange)'}"></label><label class="field"><span>Renk / desen</span><input name="color" value="${esc([r.color,r.pattern].filter(x=>x&&x!==r.variantNo).join(' · '))}"></label></div>${r.variantNo?'':'<p style="color:#b25000;margin:-4px 0 10px;font-size:14px">Etikette varyant numarası okunamadı; etiketten bakıp yazın.</p>'}
   <div class="cols"><label class="field"><span>Tedarikçi</span><input name="sup" value="${esc(r.supplier||'')}"></label><label class="field"><span>Tedarikçi kodu</span><input name="code" value="${esc(r.supplierCode||'')}"></label><label class="field"><span>En (cm)</span><input name="w" inputmode="numeric" value="${esc(r.widthCm||'')}"></label></div>
   <div class="cols"><label class="field"><span>İçerik</span><input name="comp" value="${esc(r.composition||'')}"></label><label class="field"><span>Lot</span><input name="lot" value="${esc(r.lotNo||'')}"></label><label class="field"><span>Barkod</span><input name="bc" value="${esc(bc)}"></label></div>
   <div class="cols"><label class="field"><span>Top uzunluğu (m)</span><input name="len" inputmode="decimal" value="${esc(r.rollLengthM?String(r.rollLengthM).replace('.',','):'')}"></label><label class="field"><span>Satış fiyatı (₺/m)</span><input name="price" inputmode="decimal" placeholder="mevcut ürün için boş bırakın"></label>${ADMIN?'<label class="field"><span>Maliyet (₺/m)</span><input name="cost" inputmode="decimal"></label>':''}</div>
   <label class="chk"><input type="checkbox" name="roll" checked> Top olarak kaydet ve uzunluğu stoka ekle</label>`,'Onayla',async f=>{
    const vno=(f.vno||'').trim();if(!vno)return toast('Varyant numarasını yazın.',1);
    const len=parseQ(f.len,'m');if(f.roll&&!(len>0))return toast('Top uzunluğunu girin.',1);
    let pid=f.pid;const at=nowISO();
    if(pid==='new'){if(!f.name.trim())return toast('Kumaş adı gerekli.',1);const pr=parseTL(f.price);pid=rid();
      await put('products',pid,{...(r.ptype?{ptype:r.ptype}:/D[ÜU]Z/i.test(r.patternType||'')?{ptype:'duz'}:r.patternType?{ptype:'desen'}:{}),name:f.name.trim(),cat:'Ev Tekstili',unit:'metre',vno,color:f.color.trim(),size:f.w?'En '+parseInt(f.w):'',bc:f.bc&&!bcUsed(f.bc)?f.bc:newEAN(),priceK:pr>0?pr:0,stock0:0,min:500,kdv:KDV('Ev Tekstili'),comp:f.comp.trim(),tags:[r.patternType,...(Array.isArray(r.styleTags)?r.styleTags:[])].filter(Boolean).map(String).slice(0,6),colors:cols,at})}
    else{const p=clone(S.products[pid]);if(!p.vno)p.vno=vno;else if(trUp(p.vno)!==trUp(vno)&&!(await ask('Seçtiğiniz ürünün varyantı '+p.vno+', etiketteki '+vno+'. Yine de bu ürüne eklensin mi?','Ekle')))return false;if(parseTL(f.price)>0)p.priceK=parseTL(f.price);if(!p.comp&&f.comp)p.comp=f.comp.trim();if(cols.length)p.colors=cols;await put('products',pid,p)}
    if(f.roll){const n=vals('rolls').filter(x=>x.pid===pid).length+1;await put('rolls',rid(),{pid,no:f.lot.trim()||('T'+String(n).padStart(3,'0')),len,cuts:[],st:'ok',bc:newEAN(),at});await put('adj',rid(),{pid,qty:len,why:'Etiketten mal kabul'+(f.lot?' (lot '+f.lot+')':''),at,date:today()})}
    if(r.photo)await put('photos',pid,{img:r.photo,at});if(r.sw)await put('photos','sw-'+pid,{img:r.sw,at});
    if(ADMIN&&f.cost&&parseTL(f.cost)>0)await saveCost(pid,parseTL(f.cost),f.sup.trim(),'Etiket');
    if(f.code&&f.sup)await put('smap',smKey(f.sup,f.code),{pid,sup:f.sup.trim(),code:f.code.trim()});
    LBL=null;toast(pid===f.pid?'Kumaş güncellendi':'Yeni kumaş eklendi'+(parseTL(f.price)>0?'':'; satış fiyatını girin'));return true},'lv');
}

/* ---- Kumaş kataloğu ---- */
function catalogHTML(needCm,pickAct){
  const c=calc(),xs=vals('products').filter(p=>U(p)==='m').map(p=>({p,st:c.st[p.id]??0})).sort((a,b)=>(needCm?(b.st>=needCm)-(a.st>=needCm):0)||a.p.name.localeCompare(b.p.name,'tr'));
  return `<div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${xs.map(({p,st})=>{const ok=!needCm||st>=needCm,img=photo(p.id),cl=(p.colors||[]).filter(x=>/^#[0-9a-f]{6}$/i.test(x.hex||''));return `<button type="button" class="card" data-a="${pickAct}" data-id="${esc(p.id)}" ${ok?'':'aria-disabled="true"'} style="padding:0;overflow:hidden;text-align:left;cursor:pointer;opacity:${ok?1:.45};border-radius:16px">
    <div style="aspect-ratio:1;background:${img?'#ddd':cl[0]?cl[0].hex:'var(--fill)'}">${img?`<img src="${img}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`:''}</div>
    <div style="padding:10px 12px"><div class="t" style="font-weight:600;font-size:14.5px;line-height:1.25">${esc(p.name)}</div><div class="d" style="font-size:12.5px;color:var(--sub)">${esc(p.color||'')}</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><b class="num" style="font-size:14px">${TL(p.priceK)}/m</b>${B(fq(st,'m'),ok?(st<=(p.min||0)?'b-warn':''):'b-bad')}</div>${!ok?'<div style="color:var(--red);font-size:12px;font-weight:600;margin-top:4px">Yetersiz</div>':''}</div></button>`}).join('')||'<p class="empty">Metre ile satılan kumaş yok.</p>'}</div>`;
}
V.katalog=()=>`<div class="bar"><button class="btn p" data-a="mtm">Ölçüye dikim siparişi</button>${ADMIN&&SM&&SMI&&MODS().vision?'<button class="btn" data-a="labelVision">Etiket + kumaş fotoğrafı</button>':''}</div>${catalogHTML(0,'catPick')}`;
R.katalog='Kumaş kataloğu';

/* ---- Önce ölçü → sonra kumaş ---- */
function mtmSheet(){
  const M=UI.mtm||(UI.mtm={step:1,cat:'Nevresim',id:'nv-cift',qty:1,custom:null,fab:''}),P=presets();
  const p=M.custom||P[M.id],n=p?need(p,M.qty):null;
  const head=`<div style="display:flex;gap:6px;margin-bottom:14px">${['Ölçü','Kumaş','Özet'].map((s,i)=>`<div style="flex:1"><div style="height:4px;border-radius:2px;background:${i<M.step?'var(--blue)':'var(--fill)'}"></div><div class="muted" style="font-size:12.5px;margin-top:4px">${i+1}. ${s}</div></div>`).join('')}</div>`;
  const sum=n?`<div class="card" style="background:var(--fill);border:0;box-shadow:none;padding:14px"><div class="muted">${esc(p.name)}${M.qty>1?' × '+M.qty:''}${p.type!=='takim'&&p.w?' · '+p.w+' × '+p.l+(p.h?' × '+p.h:'')+' cm':''}</div><div class="big num">${fq(n.use,'m')}</div><div class="muted">Formül ${fq(n.cm,'m')} (${esc(n.note)})${n.tbl?' · tablo '+fq(n.tbl,'m'):''} · ${n.pick==='t'?'tablo değeri':'formül'} kullanılıyor</div>${n.tbl&&Math.abs(n.diff)>5?B('Tablo ile formül farkı '+(n.diff>0?'+':'')+n.diff+' cm','b-warn'):''}${n.warn.map(w=>`<p style="color:var(--orange);margin:6px 0 0">${esc(w)}</p>`).join('')}</div>`:'';
  if(M.step===1){
    const list=Object.values(P).filter(x=>x.cat===M.cat&&x.active!==false);
    sheet('Ölçüye dikim',head+`<div class="field"><span>Ürün</span><select id="mtC">${TXCATS.map(c=>`<option ${c===M.cat?'selected':''}>${c}</option>`).join('')}<option value="__ozel" ${M.custom?'selected':''}>Özel ölçü</option></select></div>
     ${M.custom?`<div class="cols"><label class="field"><span>Tür</span><select id="mtT">${Object.keys(TXTYPE).map(c=>`<option ${c===M.custom.cat?'selected':''}>${c}</option>`).join('')}</select></label><label class="field"><span>En (cm)</span><input id="mtW" inputmode="numeric" value="${esc(M.custom.w||'')}"></label><label class="field"><span>Boy (cm)</span><input id="mtL" inputmode="numeric" value="${esc(M.custom.l||'')}"></label>${['lastik','zarf'].includes(M.custom.type)?`<label class="field"><span>${M.custom.type==='lastik'?'Yatak yüksekliği':'Yükseklik (döşek)'} (cm)</span><input id="mtH" inputmode="numeric" value="${esc(M.custom.h||'')}"></label>`:''}</div>`
      :`<div class="list">${list.map(x=>`<button type="button" class="row" data-a="mtmPick" data-id="${esc(x.id)}" style="${x.id===M.id?'background:color-mix(in srgb,var(--blue) 8%,transparent);border-radius:12px;padding-inline:10px':''}"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${x.type==='takim'?'Takım':x.w+' × '+x.l+(x.h?' · h '+x.h:'')+' cm'}${x.sew?' · dikim '+TL(x.sew):''}</div></div><div class="k num">${fq(need(x,1).use,'m')}</div></button>`).join('')}</div>`}
     <label class="field" style="margin-top:12px"><span>Adet</span><input id="mtQ" inputmode="numeric" value="${M.qty}"></label>${sum}`,'Kumaş seç →',()=>{if(!n||!(n.use>0))return toast('Ölçüyü tamamlayın.',1);M.step=2;mtmSheet();return false},'mtm');
  }else if(M.step===2){
    sheet('Kumaş seçin',head+sum+`<p class="muted" style="margin:12px 0">Yalnızca ${fq(n.use,'m')} karşılayan kumaşlar seçilebilir.</p>`+catalogHTML(n.use,'mtmFab')+`<button type="button" class="btn" style="margin-top:14px" data-a="mtmBack">← Ölçüye dön</button>`,null,null,'mtm');
  }else{
    const f=S.products[M.fab],fabK=amt(f.priceK,n.use,'m'),sew=(p.sew||0)*M.qty;
    const rolls=vals('rolls').filter(r=>r.pid===f.id&&r.st!=='bitti'&&rollRem(r)>=n.use).sort((a,b)=>rollRem(a)-rollRem(b));
    sheet('Sipariş özeti',head+sum+`<div class="row" style="margin-top:10px">${photo(f.id)?`<img src="${photo(f.id)}" alt="" style="width:56px;height:56px;border-radius:12px;object-fit:cover">`:''}<div class="m"><div class="t">${esc(f.name)}</div><div class="d">${esc(f.color||'')} · ${TL(f.priceK)}/m</div></div><button type="button" class="btn s" data-a="mtmBack2">Değiştir</button></div>
     ${rolls.length?`<label class="field"><span>Top</span><select name="roll"><option value="">Belirtme</option>${rolls.map((r,i)=>`<option value="${esc(r.id)}" ${i===0?'selected':''}>Top ${esc(r.no)} · kalan ${fq(rollRem(r),'m')}</option>`).join('')}</select></label>`:''}
     <label class="field"><span>Dikim ücreti (₺, toplam)</span><input name="sew" inputmode="decimal" value="${esc(nf.format(sew/100))}"></label>
     <div class="tot"><span>Kumaş ${fq(n.use,'m')}</span><span class="num">${TL(fabK)}</span></div><div class="tot b"><span>Toplam</span><span class="num" id="mtTot">${TL(fabK+sew)}</span></div>`,'Sepete ekle',f2=>{
      const sk=parseTL(f2.sew)||0;UI.cart.push({pid:f.id,name:f.name,var:[pvar(f),p.name].filter(Boolean).join(' · '),priceK:f.priceK,qty:n.use,u:'m',roll:f2.roll||''});
      UI.cart.push({pid:'',name:'Dikim: '+p.name+(M.qty>1?' × '+M.qty:''),var:fq(n.use,'m')+' '+f.name,priceK:sk,qty:1,u:'a',svc:true,kdv:KDV('Ev Tekstili'),meas:{pid:M.custom?'':M.id,name:p.name+(M.qty>1?' × '+M.qty:''),w:p.w||0,l:p.l||0,h:p.h||0,cm:n.use,fab:f.id}});
      UI.later=true;UI.mtm=null;toast('Sepete eklendi');if(route()!=='satis')location.hash='satis';else schedule();return true},'mtm');
  }
  setTimeout(()=>{const t=$('#mtW')||$('#mtQ');if(t&&M.step===1&&!$('#sheet').contains(document.activeElement))t.focus()},250);
}
function mtmInput(t){const M=UI.mtm;if(!M)return;
  if(t.id==='mtC'){if(t.value==='__ozel')M.custom={cat:'Nevresim',type:'zarf',name:'Özel ölçü',w:'',l:'',h:''};else{M.custom=null;M.cat=t.value;const f=Object.values(presets()).find(x=>x.cat===M.cat&&x.active!==false);M.id=f?f.id:''}mtmSheet();return}
  if(t.id==='mtT'){M.custom.cat=t.value;M.custom.type=TXTYPE[t.value];M.custom.name='Özel '+t.value.toLocaleLowerCase('tr');if(t.value==='Yastık mitili')M.custom.kapak=false;else delete M.custom.kapak;mtmSheet();return}
  const k={mtW:'w',mtL:'l',mtH:'h'}[t.id];if(k){M.custom[k]=parseInt(t.value)||'';refreshMtm();return}
  if(t.id==='mtQ'){M.qty=Math.max(1,Math.min(99,parseInt(t.value)||1));refreshMtm()}
  if(t.name==='sew'&&M.step===3){const n=need(M.custom||presets()[M.id],M.qty),f=S.products[M.fab];$('#mtTot').textContent=TL(amt(f.priceK,n.use,'m')+(parseTL(t.value)||0))}}
let mtmT=0;function refreshMtm(){clearTimeout(mtmT);mtmT=setTimeout(()=>{const a=document.activeElement,id=a&&a.id,v=a&&a.value;mtmSheet();if(id){const e=document.getElementById(id);if(e){e.focus();e.value=v}}},350)}

/* ---- Ölçü tablosu ayarları ---- */
function presetSheet(){
  const P=presets(),o=TXO();
  sheet('Ölçü ve metraj tablosu',`<p class="muted">Kumaş eni ${o.fw} cm · dikiş payı ${o.pay} · kapak ${o.kapak} · lastik payı ${o.lastik} cm${o.cekme?' · çekme %'+o.cekme:''}. Satıra dokunup tablo değerini, dikim ücretini ya da ölçüyü değiştirin.</p>
   ${TXCATS.map(c=>`<h3 style="font-size:15px;margin:14px 0 2px">${c}</h3><div class="list">${Object.values(P).filter(x=>x.cat===c).map(x=>{const n=need(x,1);return `<button type="button" class="row" data-a="presetEdit" data-id="${esc(x.id)}" style="${x.active===false?'opacity:.45':''}"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${x.type==='takim'?esc(n.note):x.w+' × '+x.l+(x.h?' · h '+x.h:'')+' cm'}${x.sew?' · dikim '+TL(x.sew):''}</div></div>${n.tbl&&Math.abs(n.diff)>5?B('Formül '+n.cm,'b-warn'):''}<div class="k num">${n.tbl?fq(n.tbl,'m'):fq(n.cm,'m')}</div></button>`}).join('')}</div>`).join('')}
   <button type="button" class="btn" style="margin-top:12px" data-a="presetEdit">+ Yeni ölçü ekle</button>`,null);
}
function presetEdit(id){
  const x=id?presets()[id]:{cat:'Nevresim',type:'zarf',name:'',w:'',l:'',h:0,tbl:''},isDef=id&&TXP.some(p=>p.id===id);
  sheet(id?x.name:'Yeni ölçü',`${!id?`<label class="field"><span>Kategori</span><select name="cat">${Object.keys(TXTYPE).map(c=>`<option>${c}</option>`).join('')}</select></label><label class="field"><span>Ad</span><input name="name" required></label>`:''}
   ${x.type!=='takim'?`<div class="cols"><label class="field"><span>En (cm)</span><input name="w" inputmode="numeric" value="${esc(x.w)}"></label><label class="field"><span>Boy (cm)</span><input name="l" inputmode="numeric" value="${esc(x.l)}"></label><label class="field"><span>Yükseklik (cm)</span><input name="h" inputmode="numeric" value="${esc(x.h||'')}"></label></div>`:''}
   <div class="cols"><label class="field"><span>Mağaza tablosu metrajı (cm)</span><input name="tbl" inputmode="numeric" value="${esc(x.tbl||'')}"></label><label class="field"><span>Dikim ücreti (₺)</span><input name="sew" inputmode="decimal" value="${x.sew?esc(nf.format(x.sew/100)):''}"></label></div>
   ${id?`<label class="chk"><input type="checkbox" name="act" ${x.active!==false?'checked':''}> Listede göster</label>`:''}
   ${id&&!isDef?`<button type="button" class="btn d" data-a="presetDel" data-id="${esc(id)}">Sil</button>`:''}`,'Kaydet',async f=>{
    const o={};if(!id){if(!f.name.trim())return toast('Ad gerekli.',1);o.cat=f.cat;o.type=TXTYPE[f.cat];o.name=f.name.trim();if(f.cat==='Yastık mitili')o.kapak=false}
    if(f.w!=null){o.w=parseInt(f.w)||0;o.l=parseInt(f.l)||0;o.h=parseInt(f.h)||0}
    o.tbl=parseInt(f.tbl)||0;o.sew=parseTL(f.sew)||0;if(id)o.active=!!f.act;
    await put('presets',id||('c-'+rid()),{...(S.presets[id]?clone(S.presets[id]):{}),...o});presetSheet();return false});
}

/* ---- Satış ekranı ve ürünler: yeni düğmeler ---- */
const satis0=V.satis;
V.satis=()=>{let h=satis0();
  const bar=`<div class="bar">${MODS().mtm?'<button class="btn p" data-a="mtm">Ölçüye dikim</button>':''}${MODS().gate?'<button class="btn" data-a="qr">QR ile müşteri</button><button class="btn" data-a="kiosk">Müşteriye doldurt</button>':''}<span class="sp"></span>${MODS().gate?`<button class="btn s" data-a="seller">${SELLER?'Satıcı: '+esc(SELLER):'Satıcı seç'}</button>`:''}</div>`;
  return bar+h};
const urun0=V.urunler;
V.urunler=()=>urun0().replace('<button class="btn" data-a="scan">',`${ADMIN&&SM&&SMI&&MODS().vision?'<button class="btn" data-a="labelVision">Etiket + kumaş fotoğrafı</button>':''}<a class="btn" href="#katalog">Kumaş kataloğu</a><button class="btn" data-a="scan">`);
const ozet1=V.ozet;
V.ozet=()=>{let h=ozet1();if(!MODS().gate)return h;const t=today(),by={};vals('orders').filter(o=>o.date===t&&o.status!=='cancel').forEach(o=>{const k=o.by||'Belirtilmedi';by[k]=(by[k]||0)+o.totalK});
  const ks=Object.keys(by);if(ks.length>1||(ks.length&&ks[0]!=='Belirtilmedi'))h+=`<div class="card" style="margin-top:16px"><h2>Bugün satıcı bazında</h2><div class="list">${ks.sort((a,b)=>by[b]-by[a]).map(k=>`<div class="row"><div class="m"><div class="t">${esc(k)}</div></div><div class="k num">${TL(by[k])}</div></div>`).join('')}</div></div>`;return h};
const ayar0=V.ayarlar;
V.ayarlar=()=>{const o=TXO(),dis=ADMIN?'':'disabled';return ayar0().replace('<div class="card"><h2>KDV oranları</h2>',`<div class="card"><h2>Ev tekstili ölçü ve metraj</h2><div class="cols"><label class="field"><span>Kumaş eni (cm)</span><input name="tx_fw" inputmode="numeric" value="${o.fw}" ${dis}></label><label class="field"><span>Dikiş payı (cm)</span><input name="tx_pay" inputmode="numeric" value="${o.pay}" ${dis}></label><label class="field"><span>Yastık kapağı (cm)</span><input name="tx_kapak" inputmode="numeric" value="${o.kapak}" ${dis}></label><label class="field"><span>Lastik payı (cm)</span><input name="tx_lastik" inputmode="numeric" value="${o.lastik}" ${dis}></label><label class="field"><span>Çekme payı %</span><input name="tx_cekme" inputmode="numeric" value="${o.cekme}" ${dis}></label></div>
   <label class="field"><span>Satışta kullanılacak metraj</span><select name="tx_pick" ${dis}><option value="max" ${o.pick==='max'?'selected':''}>Tablo ve formülden büyük olan (kumaş yetmeme riskine karşı)</option><option value="tbl" ${o.pick==='tbl'?'selected':''}>Mağaza tablosu</option><option value="f" ${o.pick==='f'?'selected':''}>Formül</option></select></label>
   <button type="button" class="btn" data-a="presets">Ölçü tablosunu aç</button></div><div class="card"><h2>KDV oranları</h2>`)
   .replace(`<label class="chk"><input type="checkbox" name="mod_efat"`,`${[['mtm','Ölçüye dikim (önce ölçü, sonra kumaş)'],['vision','Etiket + kumaş fotoğrafıyla stok'],['gate','Satıcı adı, QR ve müşteri formu']].map(([k,t])=>`<label class="chk"><input type="checkbox" name="mod_${k}" ${MODS()[k]!==false?'checked':''} ${dis}> ${t}</label>`).join('')}<label class="chk"><input type="checkbox" name="mod_efat"`)
   .replace('<label class="field"><span>Telefon</span>','<label class="field"><span>Telefon (WhatsApp, QR kaydı için)</span>')};
setX=(o,f)=>{const n=(v,d)=>{const x=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(x)?x:d};
  return {...o,tx:{fw:Math.round(n(f.tx_fw,240)),pay:Math.round(n(f.tx_pay,5)),kapak:Math.round(n(f.tx_kapak,15)),lastik:Math.round(n(f.tx_lastik,10)),cekme:n(f.tx_cekme,0),pick:f.tx_pick||'max'},mods:{...o.mods,mtm:!!f.mod_mtm,vision:!!f.mod_vision,gate:!!f.mod_gate}}};

/* ---- Ürün fotoğrafı ---- */
const prodSheet0=prodSheet;
prodSheet=function(id,bc){prodSheet0(id,bc);if(!id)return;const img=photo(id);const h=$('#hint');if(h)h.insertAdjacentHTML('beforebegin',`<div class="row" style="border:0;margin-bottom:10px">${img?`<img src="${img}" alt="" style="width:72px;height:72px;border-radius:14px;object-fit:cover">`:''}<button type="button" class="btn s" data-a="prodPhoto" data-id="${esc(id)}">${img?'Fotoğrafı değiştir':'Fotoğraf ekle (katalog için)'}</button></div>`)};

Object.assign(A,{
  seller:sellerSheet,kiosk:()=>{closeSheet();kiosk()},qr:qrSheet,
  labelVision:labelVisionSheet,
  mtm:()=>{UI.mtm=null;mtmSheet()},
  mtmPick:b=>{UI.mtm.id=b.dataset.id;mtmSheet()},
  mtmFab:b=>{if(b.getAttribute('aria-disabled'))return toast('Bu kumaşın stoğu yetmiyor.',1);UI.mtm.fab=b.dataset.id;UI.mtm.step=3;mtmSheet()},
  mtmBack:()=>{UI.mtm.step=1;mtmSheet()},mtmBack2:()=>{UI.mtm.step=2;mtmSheet()},
  catPick:b=>prodSheet(b.dataset.id),
  presets:presetSheet,presetEdit:b=>presetEdit(b.dataset.id||null),
  presetDel:async b=>{await del('presets',b.dataset.id);presetSheet()},
  prodPhoto:b=>{photoFor=b.dataset.id;$('#prodPhotoIn').click()}
});
document.addEventListener('input',e=>{if(sheetKind==='mtm')mtmInput(e.target)});
document.addEventListener('change',e=>{if(sheetKind==='mtm'&&['mtC','mtT'].includes(e.target.id))mtmInput(e.target)});
$('#prodPhotoIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!photoFor)return;try{const img=await thumb(f);await put('photos',photoFor,{img,at:nowISO()});toast('Fotoğraf kaydedildi');prodSheet(photoFor)}catch(x){toast('Fotoğraf işlenemedi.',1)}});

window.claude?.hot?.snapshot?.(()=>({cart:UI.cart,cid:UI.cid,pay:UI.pay,down:UI.down,n:UI.n,disc:UI.disc,cust:UI.cust,dw:UI.dw,cj:UI.cj,curtain:UI.curtain}));
COLS.forEach(c=>{if(!S[c])S[c]={}});
const start=d=>{if(d&&d.cart)Object.assign(UI,d);render();boot()};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
