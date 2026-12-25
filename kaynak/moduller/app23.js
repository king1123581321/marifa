/* ================= Modül 37 (UX Paket 2): eşitleme çakışması karşılaştırma + entegrasyon kilitleri =================
   - Çakışmalar: Mağaza ve bulut hâli yan yana, değişen alanlar vurgulu; "Mağazayı tut / Bulutu al".
   - Çoklu sunucu koruması: Trendyol ve online satış hangi sunucuda çalışıyor, sahip kilidi buraya alabilir.
   Yalnızca MARİFA sunucusuyla (yerel/bulut) çalışan sürümde görünür. Önek: CF*, KLT* */
const CF_ALAN={name:'Ad',priceK:'Satış fiyatı',stock0:'Açılış stoğu',bc:'Barkod',color:'Renk',size:'Beden',cat:'Kategori',unit:'Birim',phone:'Telefon',addr:'Adres',status:'Durum',totalK:'Toplam',lines:'Satırlar',pays:'Ödemeler',inst:'Taksitler',qty:'Miktar',why:'Açıklama',note:'Not',at:'Zaman',date:'Tarih',kdv:'KDV %',min:'Kritik stok',web:'Sitede',pub:'Katalogda'};
function cfDeger(k,v){if(v==null||v==='')return '<span class="muted">—</span>';if(/K$/.test(k)&&Number.isInteger(v))return esc(TL(v));if(typeof v==='boolean')return v?'Evet':'Hayır';if(Array.isArray(v))return esc(v.length+' kayıt');if(typeof v==='object')return '<code style="font-size:12px;word-break:break-all">'+esc(JSON.stringify(v).slice(0,180))+'</code>';return esc(String(v).slice(0,200))}
A.cfFark=b=>{const c=S.conflicts[b.dataset.id];if(!c)return;const L=c.local||{},Cl=c.cloud||{},ks=[...new Set([...Object.keys(L),...Object.keys(Cl)])].filter(k=>k!=='id');
  const fark=k=>JSON.stringify(L[k]??null)!==JSON.stringify(Cl[k]??null),sirali=ks.sort((a,b)=>(fark(b)?1:0)-(fark(a)?1:0)||(CF_ALAN[a]?0:1)-(CF_ALAN[b]?0:1)),n=ks.filter(fark).length;
  sheet('Çakışmayı karşılaştır',`<p class="muted" style="margin-top:0">${esc(cfLabel(c))} · ${esc(c.store||'Mağaza')} · ${esc(hm(c.at))}. Şu an <b>mağazadaki hâl</b> geçerli. ${n} alan farklı.</p>
   ${c.local==null?'<p><b>Mağazada bu kayıt silinmişti.</b></p>':''}${c.cloud==null?'<p><b>Bulutta bu kayıt yoktu / silinmişti.</b></p>':''}
   <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid var(--line)">Alan</th><th style="text-align:left;padding:6px;border-bottom:1px solid var(--line)">Mağaza (geçerli)</th><th style="text-align:left;padding:6px;border-bottom:1px solid var(--line)">Bulut</th></tr></thead><tbody>
   ${sirali.map(k=>{const f=fark(k);return `<tr style="${f?'background:color-mix(in srgb,var(--orange,#f59e0b) 14%,transparent)':''}"><td style="padding:6px;border-bottom:1px solid var(--line);font-weight:${f?700:400}">${f?'● ':''}${esc(CF_ALAN[k]||k)}</td><td style="padding:6px;border-bottom:1px solid var(--line)">${cfDeger(k,L[k])}</td><td style="padding:6px;border-bottom:1px solid var(--line)">${cfDeger(k,Cl[k])}</td></tr>`}).join('')}</tbody></table></div>
   <div class="acts" style="margin-top:12px"><button type="button" class="btn p" data-a="cfKeepK" data-id="${esc(c.id)}">Mağazayı tut</button><button type="button" class="btn" data-a="cfCloudK" data-id="${esc(c.id)}">Bulutu al</button></div>`,null)};
A.cfKeepK=async b=>{await A.cfKeep(b);closeSheet()};
A.cfCloudK=async b=>{const id=b.dataset.id;await A.cfCloud(b);setTimeout(()=>{if(!S.conflicts[id])closeSheet()},600)};

/* ---- Entegrasyon kilitleri ---- */
let KLT=null,KLTT=0;
async function kltYukle(){if(!window.MARIFA_LOCAL||!ADMIN)return;KLTT=Date.now();try{const d=await window.MARIFA_LOCAL.call('/api/online/durum');KLT=d.kilit||null}catch(e){}}
const KLT_AD={online:'Online satış (site, sipariş bildirimleri, sabah listesi)',trendyol:'Trendyol (stok/fiyat gönderimi, sipariş çekme)'};
function kltSatir(k){const x=KLT&&KLT[k];const own=typeof ROLE!=='undefined'&&ROLE==='owner';
  const d=!x?'Hiçbir sunucuda açık değil':x.bizde?'<b style="color:var(--green)">Bu sunucuda çalışıyor</b>':'<b style="color:var(--red)">'+esc(x.sunucu)+' üzerinde çalışıyor</b> · bu sunucu bu işi yapmaz';
  return `<div class="row"><div class="m"><div class="t">${esc(KLT_AD[k])}</div><div class="d">${d}</div></div>${own&&x&&!x.bizde?`<button class="btn s" data-a="kltAl" data-k="${k}">Buraya al</button>`:''}</div>`}
A.kltAl=async b=>{const k=b.dataset.k,x=KLT&&KLT[k];if(!(await ask(`${KLT_AD[k]} şu an ${x?x.sunucu:'başka sunucu'} üzerinde çalışıyor. Buraya alınırsa orada durur. İki sunucuda birden açık kalırsa siparişler ve mesajlar iki kez işlenir. Devam edilsin mi?`,'Buraya al',1)))return;
  try{await window.MARIFA_LOCAL.call('/api/online/kilit',{k});toast('Kilit bu sunucuya alındı');await kltYukle();schedule()}catch(e){toast(e.message,1)}};
// yerel.js derlemede en sonda geldiği için (çakışma listesi orada) sarmalama tüm modüller yüklendikten sonra yapılır
setTimeout(()=>{const ayar37=V.ayarlar;V.ayarlar=()=>{let h=ayar37();if(!ADMIN||!window.MARIFA_LOCAL)return h;
  if(Date.now()-KLTT>30000)kltYukle().then(()=>schedule());
  // çakışma satırlarına "Karşılaştır" düğmesi
  h=h.replace(/<button class="btn s" data-a="cfKeep" data-id="([^"]*)">/g,'<button class="btn s p" data-a="cfFark" data-id="$1">Karşılaştır</button><button class="btn s" data-a="cfKeep" data-id="$1">');
  const cfs=typeof cfLabel==='function'?vals('conflicts').sort((a,b)=>String(b.at).localeCompare(String(a.at))):[];
  if(cfs.length&&!h.includes('data-a="cfFark"'))h+=`<div class="card" style="margin-top:16px"><h2>Eşitleme çakışmaları (${cfs.length})</h2><p class="muted" style="margin-top:0">Aynı kayıt hem mağazada hem bulutta değişti; mağazadaki hâli geçerli oldu. Karşılaştırıp karar verin.</p><div class="list">${cfs.map(c=>`<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 200px"><div class="t">${esc(cfLabel(c))}</div><div class="d">${esc(c.store||'')} · ${esc(hm(c.at))}</div></div><div class="acts" style="margin:0"><button class="btn s p" data-a="cfFark" data-id="${esc(c.id)}">Karşılaştır</button><button class="btn s" data-a="cfKeep" data-id="${esc(c.id)}">Mağazadaki kalsın</button></div></div>`).join('')}</div></div>`;
  if(typeof LMODE!=='undefined'&&LMODE!=='yerel'||(KLT&&(KLT.online&&!KLT.online.bizde||KLT.trendyol&&!KLT.trendyol.bizde)))
    h+=`<div class="card" style="margin-top:16px"><h2>Çoklu sunucu koruması</h2><p class="muted" style="margin-top:0">Trendyol ve online satış ayarları her sunucuda ayrı tutulur ve eşitlenmez. Aynı iş iki sunucuda birden çalışmasın diye yalnızca kilidi tutan sunucu çalışır.</p>${KLT?kltSatir('online')+kltSatir('trendyol'):'<p class="muted">Durum alınıyor…</p>'}</div>`;
  return h};if(route()==='ayarlar')schedule()},0);
// Online siparişler ekranında: kilit başka sunucudaysa uyarı
const onl37=V.online;if(onl37)V.online=()=>{const h=onl37();if(!ADMIN||!KLT)return h;const u=['online','trendyol'].filter(k=>KLT[k]&&!KLT[k].bizde).map(k=>KLT_AD[k].split(' (')[0]+': '+KLT[k].sunucu);
  return u.length?`<div class="card" style="background:var(--warn-bg,#fff8e1);margin-bottom:12px"><b>Bu işler başka sunucuda çalışıyor:</b> ${esc(u.join(' · '))}. Siparişler oradan alınır; burada yalnızca görüntülenir.</div>`+h:h};
