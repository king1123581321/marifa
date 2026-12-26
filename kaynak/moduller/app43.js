/* ================= Modül 57 — Önce müşteri: satış ve siparişte kayıtlı müşteri seçimi, tabletten ya da QR ile kayıt =================
   - Satış ve Sipariş ekranlarının üstünde müşteri çubuğu: seçili müşteri ya da [Müşteri seç] [+ Yeni] [Tabletten] [QR ile].
   - Sipariş (ölçüye dikim, teklif, ön sipariş) müşterisiz başlamaz: önce müşteri seçme penceresi açılır, seçilince kaldığı yerden devam eder.
   - Satışı tamamlarken müşteri seçilmemişse sorulur. Kısa satışta "Perakende (kayıtsız)" seçilebilir; taksit ve dikim kalemi varsa seçilemez.
   - Kayıt: ad soyad ve cep telefonu zorunlu, adres isteğe bağlı; aydınlatma metni onayı zorunlu; WhatsApp/SMS bilgilendirme ve kampanya izinleri ayrı ve isteğe bağlı (kvkk.proc/wa/mkt + log).
   - Kayıt yolları: personel girer (custSheet), müşteri tablette doldurur (kiosk), müşteri kendi telefonundan QR ile (sunucuda qrKayit; claude.ai sayfasında WhatsApp QR'ı).
   Önek: MG*. */
const MG_METIN=()=>SET().kvkkMetin||`${SET().name||'Mağazamız'} olarak ad soyad, telefon ve (verirseniz) adres bilgilerinizi; satış, sipariş, teslimat, taksit ve garanti işlemlerinin yürütülmesi amacıyla KVKK md. 5/2-c (sözleşmenin ifası) ve md. 5/2-ç (hukuki yükümlülük) kapsamında işliyoruz. Bilgileriniz yalnızca bu amaçlarla, kanunen yetkili kurumlar ve kargo/kurulum hizmeti aldığımız firmalarla paylaşılır. KVKK md. 11 kapsamındaki haklarınız (bilgi isteme, düzeltme, silme, itiraz) için mağazamıza başvurabilirsiniz. Kampanya mesajları yalnızca ayrıca onay verirseniz gönderilir ve istediğiniz an geri alınabilir.`;
const mgMetinHTML=()=>`<details style="margin:6px 0"><summary style="cursor:pointer;color:var(--blue)">Aydınlatma metnini oku</summary><p class="muted" style="font-size:13px;white-space:pre-wrap">${esc(MG_METIN())}</p></details>`;
let MG_DEVAM=null,MG_T=0;
/** Müşteri gerekiyorsa seçtirir, seçilince devam(cid) çağrılır. zorunlu: perakende seçeneği yok */
function mgGerekli(devam,zorunlu){if(UI.cid&&S.customers[UI.cid])return devam(UI.cid);MG_DEVAM={f:devam,zorunlu:!!zorunlu};pickCust();mgIzle()}
function mgIzle(){clearInterval(MG_T);const bas=Date.now();MG_T=setInterval(()=>{if(!MG_DEVAM||Date.now()-bas>40*60e3){clearInterval(MG_T);return}
  if(UI.cid&&S.customers[UI.cid]){const d=MG_DEVAM;MG_DEVAM=null;clearInterval(MG_T);setTimeout(()=>{try{d.f(UI.cid)}catch(e){}},300)}},500)}
/* Müşteri seçme penceresine kayıt yolları; zorunluysa perakende gizli */
const pick57=pickCust;pickCust=function(...a){const r=pick57.apply(this,a);try{const ac=$('#shB .acts');if(ac&&!$('#mgYol')){
  ac.insertAdjacentHTML('afterend',`<div class="acts" id="mgYol" style="margin:-4px 0 12px;flex-wrap:wrap"><button type="button" class="btn" data-a="mgTablet">🧾 Tabletten müşteri doldursun</button><button type="button" class="btn" data-a="mgQr">📱 QR ile kendisi kaydolsun</button></div>`);
  if(MG_DEVAM&&MG_DEVAM.zorunlu){const p=ac.querySelector('[data-a=setCust][data-id=""]');if(p)p.remove();ac.insertAdjacentHTML('afterend','<p class="muted" style="font-size:13px;margin:0 0 10px">Bu işlem için kayıtlı müşteri gerekli.</p>')}
  else if(MG_DEVAM){const p=ac.querySelector('[data-a=setCust][data-id=""]');if(p)p.textContent='Perakende (kayıtsız) devam et'}
  const t=$('#shT');if(t&&MG_DEVAM)t.textContent='Önce müşteri seçin'}}catch(e){}return r};
A.mgTablet=()=>{closeSheet();kiosk();if(MG_DEVAM)mgIzle()};
A.mgQr=()=>{if(typeof BQ_ON==='function'&&BQ_ON())A.qrKayit();else qrSheet();if(MG_DEVAM)mgIzle()};
A.mgSec=()=>{MG_DEVAM=null;pickCust()};A.mgYeni=()=>A.custNewSale();A.mgBirak=()=>{UI.cid='';UI.perakende=false;schedule()};
/* Perakende seçimi: setCust '' */
const setCust57=A.setCust;A.setCust=b=>{const id=b.dataset.id;if(!id){if(MG_DEVAM&&MG_DEVAM.zorunlu)return toast('Bu işlem için kayıtlı müşteri gerekli.',1);UI.perakende=true;const d=MG_DEVAM;MG_DEVAM=null;setCust57(b);if(d)setTimeout(()=>d.f(''),250);return}UI.perakende=false;setCust57(b)};
/* Yeni müşteri formu: telefon zorunlu, aydınlatma onayı zorunlu, aydınlatma metni */
const cust57=custSheet;custSheet=function(id,after,...r){const x=cust57.call(this,id,after,...r);try{
  if(!id&&!$('#mgUst')){$('#shB').insertAdjacentHTML('afterbegin',`<div class="acts" id="mgUst" style="margin-bottom:12px;flex-wrap:wrap"><button type="button" class="btn p" data-a="mgTablet">🧾 Müşteriye doldurt (tablet)</button><button type="button" class="btn" data-a="mgQr">📱 QR ile kendisi doldursun</button></div><p class="muted" style="font-size:13px;margin:-4px 0 12px">Ya da bilgileri aşağıya siz yazın.</p>`)}
  const tel=$('#shB [name=phone]');if(tel){tel.required=true;const s=tel.closest('label')?.querySelector('span');if(s)s.textContent='Cep telefonu *'}
  const ad=$('#shB [name=name]')?.closest('label')?.querySelector('span');if(ad)ad.textContent='Ad soyad *';
  const ad2=$('#shB [name=addr]')?.closest('label')?.querySelector('span');if(ad2)ad2.textContent='Adres (isteğe bağlı)';
  const pr=$('#shB [name=proc]')?.closest('label');if(pr&&!$('#shB details.mgM')){pr.insertAdjacentHTML('beforebegin',mgMetinHTML().replace('<details','<details class="mgM"'));pr.lastChild.textContent=' Aydınlatma metni müşteriye okundu; kişisel verilerin işlenmesine onay alındı. *'}
  const w=$('#shB [name=wa]')?.closest('label');if(w)w.lastChild.textContent=' WhatsApp/SMS ile taksit, teslimat ve montaj bilgilendirmesi almak istiyor (isteğe bağlı).';
  const m=$('#shB [name=mkt]')?.closest('label');if(m)m.lastChild.textContent=' Kampanya ve indirimlerden haberdar olmak istiyor (isteğe bağlı).';
  const f0=onSub;onSub=async f=>{if(!String(f.name||'').trim())return toast('Ad soyad gerekli.',1);if(!wa(f.phone||''))return toast('Cep telefonu gerekli (05xx xxx xx xx).',1);
    if(!id&&!f.proc)return toast('Aydınlatma onayı alınmadan kayıt yapılamaz.',1);
    const d=String(f.phone).replace(/\D/g,'').slice(-10),ex=vals('customers').find(c=>c.id!==id&&String(c.phone||'').replace(/\D/g,'').slice(-10)===d);
    if(ex&&!id){if(await ask(`Bu telefon “${ex.name}” adına kayıtlı. O müşteri seçilsin mi?`,'Seç')){UI.cid=ex.id;UI.perakende=false;schedule();return true}return false}
    return f0(f)}}catch(e){}return x};
/* Tablet formu: aydınlatma metni */
const kiosk57=kiosk;kiosk=function(...a){const r=kiosk57.apply(this,a);try{const k=$('#kiosk'),pr=k&&k.querySelector('[name=proc]')?.closest('label');if(pr&&!k.querySelector('details'))pr.insertAdjacentHTML('beforebegin',mgMetinHTML());
  const w=k&&k.querySelector('[name=wa]')?.closest('label');if(w)w.append(' (isteğe bağlı)');const m=k&&k.querySelector('[name=mkt]')?.closest('label');if(m)m.append(' (isteğe bağlı)')}catch(e){}return r};

/* ---------- Siparişlerde zorunluluk ---------- */
const mtm57=A.mtm;A.mtm=b=>mgGerekli(()=>mtm57(b),true);
const quote57=quoteSheet;quoteSheet=function(...a){if(!UI.cart.length)return quote57.apply(this,a);return mgGerekli(()=>quote57.apply(this,a),true)};
const pre57=preSheet;preSheet=function(cid,id,...r){if(id||cid)return pre57.call(this,cid,id,...r);return mgGerekli(c=>pre57.call(this,c,id,...r),true)};
/* Satışı tamamlarken: müşteri yoksa sor; taksit/dikim varsa kayıtlı müşteri zorunlu */
const sell57=sell;sell=async function(...a){const zor=UI.pay==='inst'||UI.cart.some(l=>l.meas||l.svc);
  if(!UI.cid&&(zor||!UI.perakende)){mgGerekli(()=>{if(UI.cid||UI.perakende)sell()},zor);return}
  const r=await sell57.apply(this,a);if(!UI.cart.length)UI.perakende=false;return r};

/* ---------- Satış ve Sipariş ekranlarında müşteri çubuğu ---------- */
function mgCubuk(){const c=S.customers[UI.cid];
  if(c)return `<div class="card" id="mgBar" style="display:flex;align-items:center;gap:12px;padding:12px 14px;margin-bottom:12px"><div style="flex:1;min-width:0"><div class="muted" style="font-size:12px">Müşteri</div><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.name)}</div><div class="muted" style="font-size:12px">${c.kvkk&&c.kvkk.wa?'WhatsApp ✓':'WhatsApp ✗'} · ${c.kvkk&&c.kvkk.mkt?'Kampanya ✓':'Kampanya ✗'}</div></div><button type="button" class="btn s" data-a="mgSec">Değiştir</button><button type="button" class="btn s" data-a="mgBirak" aria-label="Müşteriyi kaldır">✕</button></div>`;
  return `<div class="card" id="mgBar" style="padding:12px 14px;margin-bottom:12px"><div style="font-weight:600;margin-bottom:8px">${UI.perakende?'Perakende (kayıtsız) satış':'Önce müşteriyi seçin'}</div><div class="acts" style="flex-wrap:wrap"><button type="button" class="btn s p" data-a="mgSec">Müşteri seç</button><button type="button" class="btn s" data-a="mgYeni">+ Yeni müşteri</button><button type="button" class="btn s" data-a="mgTablet">🧾 Tabletten</button><button type="button" class="btn s" data-a="mgQr">📱 QR ile</button></div></div>`}
const satis57=V.satis;V.satis=()=>{const h=satis57();if(['tailor','screen'].includes(ROLE))return h;return mgCubuk()+h};
const teklif57=V.teklif;V.teklif=()=>{const h=teklif57();if(['tailor','screen'].includes(ROLE))return h;return mgCubuk()+h};
