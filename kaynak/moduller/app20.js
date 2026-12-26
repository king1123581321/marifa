/* ================= Modül 34: İnternet sitesi + online siparişler (site ve Trendyol) =================
   Ürünler tek tek ya da toplu olarak internet sitesine eklenir; site üzerinden kartla (iyzico) satış yapılır.
   Site ve Trendyol siparişleri "Online siparişler" bölümüne düşer; sahip ve görevli personele mesaj + sesli arama gider.
   Sipariş "Paketlendi" ve "Kargoya teslim edildi" işaretlenene kadar ekranın üstündeki uyarı kapanmaz.
   Yalnızca MARİFA sunucusuyla (yerel/bulut) çalışır. */
if(window.MARIFA_LOCAL)COLS.push('online');if(!S.online)S.online={};
MET.online='Kart (internet sitesi)';MET.trendyol='Trendyol';
R.online='Online siparişler';
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Bölüm/.test(n));if(g)g[1].push(['b_online','Online siparişler','r:online'])}
const ONL=()=>!!window.MARIFA_LOCAL;
let OND=null,ONDT=0;
async function onDurum(f){if(!ONL())return null;if(!f&&OND&&Date.now()-ONDT<60e3)return OND;ONDT=Date.now();try{OND=await window.MARIFA_LOCAL.call('/api/online/durum')}catch(e){OND=OND||{sorumlu:ADMIN}}return OND}
const onBekleyen=()=>vals('online').filter(d=>d.tip!=='ayirt'&&(d.durum==='yeni'||d.durum==='paket')).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
const ONDS={yeni:['Paketlenmedi','b-bad'],paket:['Paketlendi · kargo bekliyor','b-warn'],kargo:['Kargoya teslim edildi','b-ok'],iptal:['İptal edildi','']};
const ONK={site:'İnternet sitesi',trendyol:'Trendyol'};
const onZ=i=>{const t=new Date(i);return isNaN(t)?'':t.toLocaleDateString('tr-TR')+' '+t.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})};
const siteUrl=()=>((OND&&OND.adres)||(isLocalHost()?'':location.origin)||'').replace(/\/+$/,'')+'/site.html';

/* ---- Menü bağlantısı ---- */
function onNav(){const a=$('#nav a[data-r=ayarlar]');if(!a||!ONL())return;let l=$('#nav a[data-r=online]');
  if(!l){a.insertAdjacentHTML('beforebegin','<a href="#online" data-r="online"><svg viewBox="0 0 24 24"><path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/></svg>Online<i class="onc" style="font-style:normal;background:var(--red,#c62828);color:#fff;border-radius:999px;padding:0 6px;margin-left:4px;font-size:12px" hidden></i></a>');l=$('#nav a[data-r=online]')}
  const n=onBekleyen().length,i=l.querySelector('.onc');if(i){i.hidden=!n;i.textContent=n}l.toggleAttribute('aria-current',route()==='online')}

/* ---- Kapanmayan uyarı ---- */
function onBanner(){if(!ONL()||!OND||!OND.sorumlu)return;const v=$('#view');if(!v||$('#onBan'))return;const xs=onBekleyen();if(!xs.length||route()==='online')return;
  const y=xs.filter(d=>d.durum==='yeni').length,p=xs.length-y;
  v.insertAdjacentHTML('afterbegin',`<a id="onBan" href="#online" class="card" style="display:flex;gap:10px;align-items:center;background:#fdecea;border:1px solid #f5c2c0;color:#8c1d18;margin-bottom:12px;text-decoration:none"><span style="font-size:22px">🔔</span><span style="flex:1"><b>${xs.length} online sipariş kargoya verilmedi</b><br><span style="font-size:13px">${y?y+' paketlenmedi':''}${y&&p?' · ':''}${p?p+' paketlendi, kargo bekliyor':''} — kargoya teslim edilince bu uyarı kapanır</span></span><span>›</span></a>`)}
new MutationObserver(()=>{onNav();onBanner()}).observe($('#view'),{childList:true});

/* ---- Yeni sipariş gelince: sesli uyarı + tarayıcı bildirimi ---- */
let ONSEEN=null;
function onBip(){try{const c=new (window.AudioContext||window.webkitAudioContext)(),t=c.currentTime;[0,.25,.5].forEach((d,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=[880,1175,880][i];g.gain.setValueAtTime(.18,t+d);g.gain.exponentialRampToValueAtTime(.001,t+d+.22);o.connect(g);g.connect(c.destination);o.start(t+d);o.stop(t+d+.24)});setTimeout(()=>c.close(),1500)}catch(e){}}
setInterval(async()=>{if(!ONL()||!STARTED)return;await onDurum();const ids=vals('online').map(d=>d.id);
  if(ONSEEN===null){ONSEEN=new Set(ids);onNav();return}
  const yeni=vals('online').filter(d=>!ONSEEN.has(d.id)&&d.durum==='yeni');ids.forEach(i=>ONSEEN.add(i));onNav();
  if(yeni.length&&OND&&OND.sorumlu){onBip();toast('🛒 Yeni online sipariş: '+yeni.map(d=>d.no).join(', '));
    try{if('Notification' in window&&Notification.permission==='granted')yeni.forEach(d=>new Notification('Yeni '+ONK[d.kanal]+' siparişi',{body:d.no+' · '+TL(d.tutarK)+' · '+(d.ad||''),tag:d.id,requireInteraction:true}))}catch(e){}
    if(!$('#onBan'))onBanner()}},4000);

/* ---- Online siparişler bölümü ---- */
UI.onSeg=UI.onSeg||'bekle';
V.online=()=>{if(!ONL())return '<div class="card"><p class="empty">Online siparişler yalnızca MARİFA sunucusuyla (yerel ya da bulut) çalışır.</p></div>';
  if(!OND)onDurum().then(()=>schedule());
  const sg=UI.onSeg,all=vals('online').sort((a,b)=>String(b.at).localeCompare(String(a.at))),xs=sg==='ayirt'?ayListe():sg==='bekle'?onBekleyen():sg==='kargo'?all.filter(d=>d.durum==='kargo').slice(0,100):all.slice(0,150);
  const d=OND||{},uy=[];
  if(ADMIN&&d.siteAcik===false)uy.push('İnternet sitesi kapalı.');if(ADMIN&&d.ty&&d.tySiparis===false)uy.push('Trendyol siparişleri çekilmiyor.');if(ADMIN&&d.tyHata)uy.push('Trendyol: '+d.tyHata);if(ADMIN&&d.sonHata&&Date.now()-Date.parse(d.sonHata.at)<864e5)uy.push('Son bildirim hatası: '+d.sonHata.m);
  return `<div class="bar">${SEG('onSeg',[['bekle','Kargo bekleyen ('+onBekleyen().length+')'],['kargo','Kargoya verilen'],['ayirt','Ayırtmalar ('+ayAktif().length+')'],['hepsi','Tümü']],sg)}<span class="sp"></span>${ADMIN&&d.ty?'<button class="btn s" data-a="onCek">Trendyol’u şimdi kontrol et</button>':''}${ADMIN?`<a class="btn s" target="_blank" rel="noopener" href="${esc(siteUrl())}">Siteyi aç</a>`:''}</div>
   ${uy.length?`<div class="card" style="background:var(--warn-bg,#fff8e1)"><p style="margin:0">${uy.map(esc).join('<br>')}</p></div>`:''}
   ${'Notification' in window&&Notification.permission==='default'?'<div class="card"><div class="row"><div class="m"><div class="t">Bu cihazda bildirim al</div><div class="d">Yeni sipariş gelince ekranda bildirim çıksın</div></div><button class="btn s p" data-a="onIzin">Aç</button></div></div>':''}
   <div class="list">${xs.map(d=>d.tip==='ayirt'?ayKart(d):onKart(d)).join('')||`<div class="card"><p class="empty">${sg==='bekle'?'Kargo bekleyen sipariş yok 👍':sg==='ayirt'?'Bekleyen ayırtma yok.':'Sipariş yok.'}</p></div>`}</div>`};
function onKart(d){const [t,c]=ONDS[d.durum]||['',''];return `<div class="card" style="margin-bottom:10px">
  <div class="row" style="border:0;padding-top:0"><div class="m"><div class="t">${esc(d.no)} ${B(ONK[d.kanal]||d.kanal,d.kanal==='trendyol'?'b-warn':'b-blue')}</div><div class="d">${esc(onZ(d.at))} · ${esc(d.ad||'')}${d.il?' · '+esc([d.ilce,d.il].filter(Boolean).join('/')):''}</div></div>${B(t,c)}</div>
  ${(d.satirlar||[]).map(l=>`<div class="row"><div class="m"><div class="t">${esc(l.n)}${l.pid?'':' <span class="muted">(MARİFA’da eşleşmedi)</span>'}</div><div class="d">${esc(l.var||'')}</div></div><div class="k num">× ${l.q}</div></div>`).join('')}
  <div class="row"><div class="m"><div class="t">Toplam</div><div class="d">${d.kargoK?'Kargo '+TL(d.kargoK)+' dahil':''}${d.odeme&&d.odeme.inceleme?' · ödeme iyzico incelemesinde':''}</div></div><div class="k num"><b>${TL(d.tutarK)}</b></div></div>
  ${d.adres?`<p class="muted" style="margin:8px 0">📍 ${esc(d.adres)}${d.tel&&ADMIN?' · ☎ '+esc(d.tel):''}${d.not?'<br>Not: '+esc(d.not):''}</p>`:''}
  ${d.firma||d.takip?`<p class="muted" style="margin:4px 0">🚚 ${esc(d.firma||'')} ${d.takip?'· takip '+esc(d.takip):''}</p>`:''}
  ${(d.log||[]).length>1?`<p class="muted" style="font-size:12px;margin:4px 0">${d.log.slice(1).map(x=>esc((ONDS[x.d]||[x.d])[0]+' · '+onZ(x.at)+' · '+(x.by||''))).join('<br>')}</p>`:''}
  <div class="acts">${d.durum==='yeni'?`<button class="btn p" data-a="onPaket" data-id="${esc(d.id)}">📦 Paketlendi</button>`:''}${d.durum==='yeni'||d.durum==='paket'?`<button class="btn ${d.durum==='paket'?'p':''}" data-a="onKargo" data-id="${esc(d.id)}">🚚 Kargoya teslim edildi</button>`:''}${d.durum!=='yeni'&&d.durum!=='iptal'&&ADMIN?`<button class="btn s" data-a="onGeri" data-id="${esc(d.id)}">Geri al</button>`:''}${d.durum!=='iptal'?`<button class="btn s" data-a="onFis" data-id="${esc(d.id)}">🖨 Kargo fişi</button>`:''}</div></div>`}
async function onIsaretle(id,durum,ek){try{await window.MARIFA_LOCAL.call('/api/online/isaretle',{id,durum,...(ek||{})});toast(durum==='paket'?'Paketlendi olarak işaretlendi':durum==='kargo'?'Kargoya teslim edildi':'Geri alındı');return true}catch(e){toast(e.message,1);return false}}
A.onPaket=b=>onIsaretle(b.dataset.id,'paket');
A.onKargo=b=>{const d=S.online[b.dataset.id];if(!d)return;sheet('Kargoya teslim edildi',`<p class="muted" style="margin-top:0">${esc(d.no)} · ${esc(d.ad||'')}</p>
  <label class="field"><span>Kargo firması</span><input name="firma" value="${esc(d.firma||(SET().kargo||''))}" placeholder="Örn. Yurtiçi, Aras, MNG"></label>
  <label class="field"><span>Takip numarası (isteğe bağlı)</span><input name="takip" value="${esc(d.takip||'')}" autocomplete="off"></label>${d.kanal==='site'?'<p class="muted">Müşteriye kargo bilgisi SMS ile gider (Netgsm bağlıysa).</p>':''}`,'Kargoya teslim edildi',async f=>onIsaretle(d.id,'kargo',{firma:f.firma,takip:f.takip}))};
A.onGeri=async b=>{if(await ask('Sipariş "Paketlenmedi" durumuna geri alınsın mı?','Geri al',1))onIsaretle(b.dataset.id,'yeni')};
A.onCek=async b=>{b.disabled=true;try{const r=await window.MARIFA_LOCAL.call('/api/online/simdi',{});toast(r.yeni?r.yeni+' yeni Trendyol siparişi alındı':'Yeni Trendyol siparişi yok')}catch(e){toast(e.message,1)}finally{b.disabled=false;onDurum(1).then(()=>schedule())}};
A.onIzin=async()=>{try{await Notification.requestPermission()}catch(e){}schedule()};
A.onFis=b=>{const d=S.online[b.dataset.id];if(!d)return;const s=SET(),h=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(d.no)}</title><style>body{font:14px system-ui,sans-serif;margin:16mm}h1{font-size:20px;margin:0 0 6px}.b{border:2px solid #000;padding:12px;margin:10px 0}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ccc;padding:4px}</style></head><body>
  <h1>${esc(d.no)}</h1><div>${esc(ONK[d.kanal])} · ${esc(onZ(d.at))}</div><div class="b"><b>ALICI</b><br><span style="font-size:18px">${esc(d.ad||'')}</span><br>${esc(d.adres||'')}<br>${esc([d.ilce,d.il].filter(Boolean).join(' / '))}${d.tel?'<br>Tel: '+esc(d.tel):''}</div>
  <div class="b"><b>GÖNDEREN</b><br>${esc(s.name||'')}<br>${esc(s.address||'')}${s.phone?'<br>Tel: '+esc(s.phone):''}</div><table>${(d.satirlar||[]).map(l=>`<tr><td>${esc(l.n)} ${esc(l.var||'')}</td><td style="text-align:right">× ${l.q}</td></tr>`).join('')}</table>${d.not?'<p>Not: '+esc(d.not)+'</p>':''}</body></html>`;
  const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';f.srcdoc=h;f.onload=()=>{try{f.contentWindow.print()}catch(e){}setTimeout(()=>f.remove(),60000)};document.body.appendChild(f)};

/* ---- Ürünleri internet sitesine ekleme ---- */
let WEBQ=false;
const ps34=prodSheet;prodSheet=function(id,bc){ps34(id,bc);WEBQ=!id&&ONL();if(!id||!ONL())return;const p=S.products[id];if(!p)return;const a=$('#shB .acts');
  (a||$('#shB')).insertAdjacentHTML('beforeend',`<button type="button" class="btn s ${p.web?'p':''}" data-a="webTek" data-id="${esc(id)}">🌐 İnternet sitesi: ${p.web?'Satışta':'Yok'}</button>`)};
const put34=put;put=async function(c,id,o){const yeni=c==='products'&&!S.products[id]&&WEBQ;const r=await put34(c,id,o);
  if(r&&yeni){WEBQ=false;const p=o;if(p&&ADMIN&&!p.svc)setTimeout(async()=>{if(await ask('“'+p.name+'” internet sitesine de eklensin mi? Sitede kartla satılabilir.','Siteye ekle')){const x=clone(S.products[id]||p);delete x.id;x.web=true;x.webBilgi=vtDurumla(x,true,id);if(await put34('products',id,x))toast('İnternet sitesine eklendi'+(photo(id)?'':' · ürüne fotoğraf eklerseniz sitede görünür'))}},600)}
  return r};
A.webTek=b=>{const id=b.dataset.id,p=S.products[id];if(!p)return;if(p.unit==='metre')return toast('Metre ile satılan kumaşlar şimdilik sitede satılamaz.',1);
  sheet('İnternet sitesi',`<p class="muted" style="margin-top:0">${esc(p.name)} · ${TL(p.priceK)} · stok ${fq(calc().st[id]??0,U(p))}</p><label class="chk"><input type="checkbox" name="web" ${p.web?'checked':''}> İnternet sitesinde satılsın</label>
   <label class="field"><span>Sitede görünecek açıklama (isteğe bağlı)</span><textarea name="acik" rows="3" maxlength="600">${esc(p.webAcik||'')}</textarea></label>${photo(id)?'':'<p class="muted">Ürünün fotoğrafı yok; fotoğraf eklerseniz sitede görünür.</p>'}`,'Kaydet',async f=>{const x=clone(p);delete x.id;x.web=!!f.web;x.webAcik=(f.acik||'').trim().slice(0,600);await put('products',id,x);toast(x.web?'Sitede satışta':'Siteden kaldırıldı');return true})};
let WEBS={};
A.webSec=()=>{WEBS={};const ps=vals('products').filter(p=>!p.svc).sort((a,b)=>a.name.localeCompare(b.name,'tr')),st=calc().st;ps.forEach(p=>WEBS[p.id]=!!p.web);
  sheet('Sitede satılacak ürünler',`<p class="muted" style="margin-top:0">İşaretli ürünler internet sitesinde kartla satılır. Fiyat ve stok MARİFA’dan otomatik gelir; stok bitince “Tükendi” görünür.</p><input id="webAra" type="search" placeholder="Ürün ara" style="margin-bottom:8px"><div class="acts" style="margin-bottom:8px"><button type="button" class="btn s" data-a="webHep" data-v="1">Görünenleri seç</button><button type="button" class="btn s" data-a="webHep" data-v="0">Görünenleri kaldır</button></div>
   <div class="list" id="webL">${ps.map(p=>`<label class="row chk" data-n="${esc((p.name+' '+pvar(p)+' '+(p.bc||'')).toLocaleLowerCase('tr'))}" style="cursor:pointer"><input type="checkbox" data-web="${esc(p.id)}" ${p.web?'checked':''}><span class="m"><span class="t">${esc(p.name)}</span><span class="d">${esc(pvar(p))} · ${TL(p.priceK)} · stok ${fq(st[p.id]??0,U(p))}${photo(p.id)?'':' · fotoğraf yok'}</span></span></label>`).join('')||'<p class="muted">Ürün yok.</p>'}</div>`,'Kaydet',async()=>{let n=0;for(const p of ps){const v=!!WEBS[p.id];if(v!==!!p.web){const x=clone(p);delete x.id;x.web=v;x.webBilgi=vtDurumla(x,v,p.id);if(await put('products',p.id,x))n++}}toast(n?n+' ürün güncellendi':'Değişiklik yok');return true})};
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.web)WEBS[t.dataset.web]=t.checked});
document.addEventListener('input',e=>{if(e.target.id==='webAra'){const q=e.target.value.toLocaleLowerCase('tr').trim();document.querySelectorAll('#webL [data-n]').forEach(r=>r.hidden=!!q&&!r.dataset.n.includes(q))}});
A.webHep=b=>{document.querySelectorAll('#webL [data-n]').forEach(r=>{if(r.hidden)return;const c=r.querySelector('input');c.checked=b.dataset.v==='1';WEBS[c.dataset.web]=c.checked})};

/* ---- Ayarlar ---- */
let ONA=null;
async function onAyarAl(){try{ONA=await window.MARIFA_LOCAL.call('/api/online/ayar');return ONA}catch(e){toast(e.message,1);return null}}
const ISOWN=()=>typeof ROLE!=='undefined'&&ROLE==='owner';
const kurIn=k=>k?nf.format(k/100):'';
A.siteCfg=async()=>{const a=await onAyarAl();if(!a)return;const s=a.site,t=s.satici||{};
  sheet('İnternet sitesi',`<label class="chk"><input type="checkbox" name="acik" ${s.acik?'checked':''}> Site açık (müşteriler alışveriş yapabilir)</label>
   <label class="field"><span>Site adresi (alan adınız, https://…)</span><input name="adres" value="${esc(s.adres)}" placeholder="https://magaza.alanadiniz.com" inputmode="url"></label>
   <div class="cols"><label class="field"><span>Kargo ücreti (₺)</span><input name="kargo" inputmode="decimal" value="${esc(kurIn(s.kargoK))}"></label><label class="field"><span>Bu tutar ve üstü kargo ücretsiz (₺)</span><input name="ucretsiz" inputmode="decimal" value="${esc(kurIn(s.ucretsizK))}"></label><label class="field"><span>Kargoya veriliş süresi</span><input name="sure" value="${esc(s.sure||'1–3 iş günü')}"></label></div>
   <h3 style="font-size:15px;margin:12px 0 2px">Satıcı bilgileri (sitede ve sözleşmede yazılması yasal zorunluluk)</h3>
   <label class="field"><span>Unvan / ad soyad</span><input name="unvan" value="${esc(t.unvan||'')}"></label><label class="field"><span>Adres</span><input name="sadres" value="${esc(t.adres||SET().address||'')}"></label>
   <div class="cols"><label class="field"><span>Telefon</span><input name="stel" value="${esc(t.tel||SET().phone||'')}"></label><label class="field"><span>E-posta</span><input name="seposta" type="email" value="${esc(t.eposta||'')}"></label><label class="field"><span>Vergi dairesi</span><input name="vd" value="${esc(t.vd||'')}"></label><label class="field"><span>Vergi / T.C. no</span><input name="vkn" value="${esc(t.vkn||'')}"></label><label class="field"><span>MERSİS no (şirketse)</span><input name="mersis" value="${esc(t.mersis||'')}"></label></div>
   <h3 style="font-size:15px;margin:12px 0 2px">Kartla ödeme: iyzico</h3><p class="muted" style="margin:0 0 6px">iyzico panelinde Ayarlar › Firma Ayarları’ndaki API anahtarı ve güvenlik anahtarını yazın. Kart bilgisi MARİFA’ya gelmez. ${s.iyzKey?'Kayıtlı anahtar: '+esc(s.iyzKey):'Henüz bağlı değil.'}</p>
   <div class="cols"><label class="field"><span>API anahtarı</span><input name="iyzKey" autocomplete="off" placeholder="${s.iyzKey?'(değiştirmek için yazın)':''}"></label><label class="field"><span>Güvenlik anahtarı</span><input name="iyzSecret" type="password" autocomplete="new-password"></label></div>
   <label class="chk"><input type="checkbox" name="canli" ${a.canli?'checked':''}> Canlı mod (işaretli değilse iyzico deneme ortamı kullanılır, karttan para çekilmez)</label>
   ${s.iyzKey?'<label class="chk"><input type="checkbox" name="iyzKaldir"> iyzico bağlantısını kaldır</label>':''}
   <p class="muted">Ön bilgilendirme formu, mesafeli satış sözleşmesi ve KVKK metni sitede bu bilgilerle otomatik oluşur. Yayına almadan önce bir hukukçuya kontrol ettirmenizi öneririm.</p>`,'Kaydet',async f=>{
    try{await window.MARIFA_LOCAL.call('/api/online/ayar',{site:{acik:!!f.acik,adres:f.adres,kargo:f.kargo,ucretsiz:f.ucretsiz,sure:f.sure,satici:{unvan:f.unvan,adres:f.sadres,tel:f.stel,eposta:f.seposta,vd:f.vd,vkn:f.vkn,mersis:f.mersis},iyzKey:f.iyzKey,iyzSecret:f.iyzSecret,canli:!!f.canli,iyzKaldir:!!f.iyzKaldir}});await onDurum(1);toast('Kaydedildi');schedule();return true}catch(e){toast(e.message,1);return false}})};
let BKS=[];
function bkHTML(){const us=vals('users').filter(u=>['owner','admin','staff'].includes(u.role));return BKS.map((k,i)=>`<div class="cols" style="align-items:end"><label class="field"><span>Ad</span><input data-bk="${i}" data-f="ad" value="${esc(k.ad||'')}"></label><label class="field"><span>Cep telefonu</span><input data-bk="${i}" data-f="tel" type="tel" inputmode="tel" value="${esc(k.tel||'')}" placeholder="05XX…"></label><label class="field"><span>MARİFA kullanıcısı</span><select data-bk="${i}" data-f="uid"><option value="">—</option>${us.map(u=>`<option value="${esc(u.id)}" ${u.id===k.uid?'selected':''}>${esc(u.name||u.email||u.id)}</option>`).join('')}</select></label><button type="button" class="btn s d" data-a="bkSil" data-i="${i}" style="margin-bottom:12px">Sil</button></div>`).join('')}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.bk!=null&&BKS[+t.dataset.bk])BKS[+t.dataset.bk][t.dataset.f]=t.value});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.bk!=null&&BKS[+t.dataset.bk])BKS[+t.dataset.bk][t.dataset.f]=t.value});
A.bkEkle=()=>{if(BKS.length>=8)return;BKS.push({ad:'',tel:'',uid:''});$('#bkL').innerHTML=bkHTML()};
A.bkSil=b=>{BKS.splice(+b.dataset.i,1);$('#bkL').innerHTML=bkHTML()};
A.bilCfg=async()=>{const a=await onAyarAl();if(!a)return;const n=a.bildir,w=n.wa;BKS=(n.kisiler||[]).map(k=>({...k}));if(!BKS.length)BKS=[{ad:SET().owner||'Mağaza sahibi',tel:SET().phone||'',uid:ME&&ME.uid||''}];
  sheet('Online sipariş bildirimleri',`<p class="muted" style="margin-top:0">Site ya da Trendyol’dan sipariş gelince bu kişilere mesaj gider ve telefonları aranır. MARİFA kullanıcısı seçilen kişiler uygulamada kapanmayan uyarıyı görür (yöneticiler her zaman görür).</p>
   <div id="bkL">${bkHTML()}</div><button type="button" class="btn s" data-a="bkEkle">+ Kişi ekle</button>
   <label class="field" style="margin-top:12px"><span>Mesaj kanalı</span><select name="kanal"><option value="wa" ${n.kanal==='wa'?'selected':''}>WhatsApp (olmazsa SMS)</option><option value="sms" ${n.kanal==='sms'?'selected':''}>Yalnızca SMS (Netgsm)</option><option value="ikisi" ${n.kanal==='ikisi'?'selected':''}>WhatsApp + SMS</option></select></label>
   <label class="chk"><input type="checkbox" name="arama" ${n.arama?'checked':''}> Sipariş gelince otomatik ara (Netgsm sesli mesaj)</label>
   <div class="cols"><label class="field"><span>Arama saatleri başlangıç</span><input name="aramaBas" type="time" value="${esc(n.aramaBas)}"></label><label class="field"><span>bitiş</span><input name="aramaBit" type="time" value="${esc(n.aramaBit)}"></label></div><p class="muted" style="margin-top:0">Bu saatler dışında gelen siparişte arama sabah başlangıç saatinde yapılır; mesaj hemen gider.</p>
   <label class="chk"><input type="checkbox" name="liste" ${n.liste?'checked':''}> Her sabah kargoya verilecek ürün listesini gönder</label><label class="field"><span>Liste saati</span><input name="listeSaat" type="time" value="${esc(n.listeSaat)}"></label>
   <h3 style="font-size:15px;margin:12px 0 2px">WhatsApp Business (Meta Cloud API)</h3><p class="muted" style="margin:0 0 6px">Otomatik WhatsApp için Meta’da onaylı iki şablon gerekir: <b>${esc(w.sablonSiparis)}</b> (gövde: “Yeni sipariş: {{1}}”) ve <b>${esc(w.sablonListe)}</b> (gövde: “Bugün kargoya verilecekler: {{1}}”), kategori “Yardımcı program (Utility)”, dil Türkçe. ${w.token?'Erişim anahtarı kayıtlı.':'Henüz bağlı değil.'}</p>
   <div class="cols"><label class="field"><span>Telefon numarası kimliği (Phone number ID)</span><input name="phoneId" inputmode="numeric" value="${esc(w.phoneId)}"></label><label class="field"><span>Kalıcı erişim anahtarı (token)</span><input name="token" type="password" autocomplete="new-password" placeholder="${w.token?'(değiştirmek için yazın)':''}"></label><label class="field"><span>Sipariş şablonu adı</span><input name="sablonSiparis" value="${esc(w.sablonSiparis)}"></label><label class="field"><span>Liste şablonu adı</span><input name="sablonListe" value="${esc(w.sablonListe)}"></label></div>
   ${w.token?'<label class="chk"><input type="checkbox" name="waKaldir"> WhatsApp bağlantısını kaldır</label>':''}
   <div class="acts"><button type="button" class="btn s" data-a="onDene" data-t="mesaj">Deneme mesajı</button><button type="button" class="btn s" data-a="onDene" data-t="arama">Deneme araması</button><button type="button" class="btn s" data-a="onDene" data-t="liste">Kargo listesini şimdi gönder</button></div><p class="muted" style="font-size:13px">Denemeler listedeki ilk kişiye gider. Önce Kaydet’e basın.</p>`,'Kaydet',async f=>{
    try{await window.MARIFA_LOCAL.call('/api/online/ayar',{bildir:{kisiler:BKS.filter(k=>k.tel||k.ad),kanal:f.kanal,arama:!!f.arama,aramaBas:f.aramaBas,aramaBit:f.aramaBit,liste:!!f.liste,listeSaat:f.listeSaat,wa:{phoneId:f.phoneId,token:f.token,sablonSiparis:f.sablonSiparis,sablonListe:f.sablonListe,kaldir:!!f.waKaldir}}});await onDurum(1);toast('Kaydedildi');schedule();return true}catch(e){toast(e.message,1);return false}})};
A.onDene=async b=>{b.disabled=true;try{const r=await window.MARIFA_LOCAL.call('/api/online/dene',{tur:b.dataset.t});toast(r.bilgi||(b.dataset.t==='arama'?'Arama başlatıldı':r.kanal?'Mesaj gönderildi ('+(r.kanal==='wa'?'WhatsApp':'SMS')+')':'Liste gönderildi'))}catch(e){toast(e.message,1)}finally{b.disabled=false}};
A.tySip=async b=>{try{await window.MARIFA_LOCAL.call('/api/online/ayar',{ty:{siparis:b.dataset.v==='1',sadeceYeni:true}});await onDurum(1);schedule()}catch(e){toast(e.message,1)}};
const ayar34=V.ayarlar;V.ayarlar=()=>{const h=ayar34();if(!ADMIN||!ONL())return h;const d=OND;if(!d)onDurum().then(()=>schedule());const own=ISOWN(),nw=vals('products').filter(p=>p.web).length;
  return h+`<div class="card" style="margin-top:16px"><h2>İnternet sitesi ve online siparişler</h2>
   <div class="row"><div class="m"><div class="t">İnternet sitesi</div><div class="d">${d?(d.siteAcik?'Açık':'Kapalı')+' · '+(d.iyzico?'kartla ödeme '+(d.canli?'canlı':'deneme modunda'):'kartla ödeme bağlı değil'):'…'} · ${nw} ürün satışta</div></div>${own?'<button class="btn s" data-a="siteCfg">Ayarla</button>':''}</div>
   <div class="row"><div class="m"><div class="t">Sitede satılan ürünler</div><div class="d">Yeni ürün eklerken de sorulur</div></div><button class="btn s" data-a="webSec">Ürün seç</button><a class="btn s" target="_blank" rel="noopener" href="${esc(siteUrl())}">Siteyi aç</a></div>
   <div class="row"><div class="m"><div class="t">Sipariş bildirimleri</div><div class="d">WhatsApp ${d&&d.wa?'bağlı':'bağlı değil'} · SMS ${d&&d.sms?'bağlı':'bağlı değil'} · arama Netgsm ile · her sabah kargo listesi</div></div>${own?'<button class="btn s" data-a="bilCfg">Ayarla</button>':''}</div>
   ${d&&d.ty?`<div class="row"><div class="m"><div class="t">Trendyol siparişleri</div><div class="d">${d.tySiparis?'3 dakikada bir kontrol edilir':'Kapalı'}${d.tySon?' · son kontrol '+esc(onZ(d.tySon.at).slice(-5)):''}${d.tyHata?' · hata: '+esc(d.tyHata):''}</div></div>${own?`<div class="seg"><button class="${d.tySiparis?'on':''}" data-a="tySip" data-v="1">Açık</button><button class="${d.tySiparis?'':'on'}" data-a="tySip" data-v="0">Kapalı</button></div>`:''}</div>`:''}</div>`};
