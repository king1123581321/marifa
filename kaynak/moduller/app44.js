/* ================= Modül 58 — Yapay zekâ destekli online mağaza (vitrin 2.0) · Modül 59 — Piyasa fiyatı (yalnızca sahip/yönetici) =================
   Çekirdek: server/vitrin-cekirdek.js (VITRIN; sunucu ve arayüz aynı kuralları kullanır).
   58: Vitrin asistanı ürün sayfası metnini yazar (model eğitilmez; sahibin onayladığı son 20 metin örnek olarak verilir — ai_ornekler, ADMIN_C).
       Personel taslak hazırlar / onaya gönderir; siteye çıkarmak, site fiyatı yalnızca sahip/yönetici (kurallar üç yerde).
       "Ayırt, mağazadan al": sitedeki ayırtmalar Online › Ayırtmalar'da; kod/QR okutulunca sepete gelir, kapora düşülür, satıştan sonra "teslim" işaretlenir.
   59: Ürün eklenince (ve istenince) yapay zekâ internette güncel satış fiyatlarını arar; sonuç yalnızca sahip/yönetici ekranında (piyasa, ADMIN_C).
       Tek tuşla mağaza fiyatı (ve varsa site fiyatı) piyasaya çekilir: pricelog + denetim kaydı; site anında, Trendyol bir sonraki eşitlemede güncellenir.
       Yapay zekâya yalnızca ürünü tanıtan alanlar gider (maliyet, tedarikçi, müşteri, telefon gitmez). Önekler: VT*, AY*, PZ*. */
['ai_ornekler','piyasa'].forEach(c=>{if(!COLS.includes(c))COLS.push(c);if(!S[c])S[c]={}});
const VT=window.VITRIN;
const VT_DUR={taslak:['Taslak',''],onay:['Onay bekliyor','b-warn'],yayinda:['Sitede','b-ok']};
const siteAyar=()=>({ayirtAcik:true,ayirtSaat:48,kaporaYuzde:0,guvenlikStok:0,stil:{},...(SET().siteAyar||{})});
/** web açık/kapalıya göre webBilgi.durum ve kısa adres (slug) */
function vtDurumla(x,web,id){const w={...(x.webBilgi||{})};if(web)w.durum='yayinda';else if(w.durum==='yayinda')w.durum='taslak';
  if(!w.slug)w.slug=VT.slugBenzersiz(w.baslik||x.name,vals('products').filter(q=>q.id!==id).map(q=>(q.webBilgi||{}).slug).filter(Boolean));return w}

/* ---------- Ürün kartı: site sayfası (personel taslak, sahip yayın) ---------- */
let VTAI=null; // son yapay zekâ taslağı (onaylı örnek kaydı için)
A.webTek=b=>vtAc(b.dataset.id);
function vtAc(id){const p=S.products[id];if(!p)return;const w=p.webBilgi||{},u=U(p),st=calc().st[id]??0,d=VT_DUR[w.durum]||VT_DUR.taslak;VTAI=null;
  sheet('İnternet sitesi',`<p class="muted" style="margin-top:0">${esc(p.name)} · mağaza fiyatı ${TL(p.priceK)}${u==='m'?' / m':''} · stok ${fq(st,u)} ${B(p.web?'Sitede':d[0],p.web?'b-ok':d[1])}</p>
   ${ADMIN?`<label class="chk"><input type="checkbox" name="web" ${p.web?'checked':''}> Sitede satışta (yayınla)</label>
   <label class="field"><span>Site fiyatı${u==='m'?' (metre)':''} — boş bırakılırsa mağaza fiyatı</span><input name="wf" inputmode="decimal" value="${p.webPriceK?esc(nf.format(p.webPriceK/100)):''}" placeholder="${esc(nf.format((p.priceK||0)/100))}"></label>`
   :'<p class="muted">Metni hazırlayıp onaya gönderebilirsiniz; siteye çıkarmayı sahip/yönetici yapar.</p>'}
   ${SM?`<div class="acts" style="margin:4px 0 8px"><button type="button" class="btn s" data-a="vtAI" data-id="${esc(id)}">✨ Yapay zekâ ile hazırla</button></div>`:''}
   <label class="field"><span>Başlık</span><input name="baslik" maxlength="70" value="${esc(w.baslik||p.name)}"></label>
   <label class="field"><span>Açıklama</span><textarea name="aciklama" rows="5" maxlength="600">${esc(w.aciklama||p.webAcik||'')}</textarea></label>
   <label class="field"><span>Öne çıkan özellikler (her satıra bir)</span><textarea name="ozellik" rows="3">${esc((w.ozellik||[]).join('\n'))}</textarea></label>
   <label class="field"><span>Bakım</span><input name="bakim" maxlength="200" value="${esc(w.bakim||'')}"></label>
   <label class="field"><span>Etiketler (virgülle)</span><input name="etiket" value="${esc((w.etiket||[]).join(', '))}"></label>
   <details><summary>Arama motorları (Google) için</summary><label class="field"><span>Sayfa başlığı (en fazla 60)</span><input name="seoT" maxlength="60" value="${esc((w.seo||{}).t||'')}"></label>
    <label class="field"><span>Kısa açıklama (en fazla 155)</span><input name="seoD" maxlength="155" value="${esc((w.seo||{}).d||'')}"></label><label class="field"><span>Fotoğraf açıklaması</span><input name="alt" maxlength="120" value="${esc(w.alt||'')}"></label>
    ${w.slug?`<p class="muted">Adres: /urun/${esc(w.slug)}</p>`:''}</details>
   ${photo(id)?'':'<p class="muted">Ürünün fotoğrafı yok; fotoğraf eklerseniz sitede görünür.</p>'}`,ADMIN?'Kaydet':'Onaya gönder',f=>vtKaydet(id,f))}
async function vtKaydet(id,f){const p=S.products[id];if(!p)return false;const x=clone(p);delete x.id;
  const w=VT.bilgiDuzelt({baslik:f.baslik,aciklama:f.aciklama,ozellik:f.ozellik,bakim:f.bakim,etiket:f.etiket,seo:{t:f.seoT,d:f.seoD},alt:f.alt},p),es=p.webBilgi||{};
  w.slug=es.slug||VT.slugBenzersiz(w.baslik,vals('products').filter(q=>q.id!==id).map(q=>(q.webBilgi||{}).slug).filter(Boolean));
  if(ADMIN){const web=!!f.web,wf=String(f.wf||'').trim()?parseTL(f.wf):0;if(String(f.wf||'').trim()&&!(wf>0))return toast('Site fiyatı hatalı',1),false;
    x.web=web;if(wf>0&&wf!==p.priceK)x.webPriceK=wf;else delete x.webPriceK;w.durum=web?'yayinda':(es.durum==='onay'?'onay':'taslak');
    if(web&&!(VT.siteFiyatK(x)>0))return toast('Fiyatı olmayan ürün siteye çıkamaz',1),false}
  else{w.durum='onay';w.hazirlayan=SELLER||''}
  x.webBilgi=w;delete x.webAcik;if(!(await put('products',id,x)))return false;
  if(ADMIN&&VTAI&&VTAI.id===id){const once=VTAI.metin,sonra={baslik:w.baslik,aciklama:w.aciklama,ozellik:w.ozellik,bakim:w.bakim};
    // Sahibin onayladığı metin örnek olur (yalnızca ürün metni). Hiç düzeltilmediyse de onaylı sayılır.
    await put('ai_ornekler',id,{at:nowISO(),ad:p.name,once,sonra,duzeltildi:JSON.stringify(once)!==JSON.stringify(sonra)});
    const xs=vals('ai_ornekler').sort((a,b)=>String(a.at).localeCompare(String(b.at)));for(const o of xs.slice(0,Math.max(0,xs.length-40)))await del('ai_ornekler',o.id)}
  if(ADMIN&&!!p.web!==!!x.web)audit(x.web?'Ürün siteye çıkarıldı':'Ürün siteden kaldırıldı',p.name);
  toast(ADMIN?(x.web?'Kaydedildi · sitede':'Kaydedildi'):'Onaya gönderildi');return true}
A.vtAI=async b=>{const id=b.dataset.id,p=S.products[id];if(!p||!SM)return;b.disabled=true;const t=b.textContent;b.textContent='Yazılıyor…';
  try{const ornek=ADMIN?vals('ai_ornekler').sort((a,c)=>String(a.at).localeCompare(String(c.at))).slice(-20):[];
    let images;if(SMI&&photo(id)){try{images=[await urlBlob(photo(id))]}catch(e){}}
    const r=await SM.json(VT.aiIstem(p,siteAyar().stil,ornek),images?{images}:{}),w=VT.bilgiDuzelt(r,p),fm=$('#shB');if(!fm)return;
    const set=(n,v)=>{const e=fm.querySelector(`[name="${n}"]`);if(e)e.value=v};
    set('baslik',w.baslik);set('aciklama',w.aciklama);set('ozellik',w.ozellik.join('\n'));set('bakim',w.bakim);set('etiket',w.etiket.join(', '));set('seoT',w.seo.t);set('seoD',w.seo.d);set('alt',w.alt);
    VTAI={id,metin:{baslik:w.baslik,aciklama:w.aciklama,ozellik:w.ozellik,bakim:w.bakim}};toast('Taslak hazır; kontrol edip kaydedin')}
  catch(e){toast('Yapay zekâ metni yazamadı: '+(e.message||e),1)}finally{b.disabled=false;b.textContent=t}};

/* ---------- Onay bekleyen site metinleri ve toplu hazırlama (yönetici) ---------- */
A.vtOnaylar=()=>{if(!ADMIN)return;const xs=vals('products').filter(p=>(p.webBilgi||{}).durum==='onay');
  sheet('Onay bekleyen site metinleri',xs.length?`<div class="list">${xs.map(p=>`<div class="row"><div class="m"><div class="t">${esc((p.webBilgi||{}).baslik||p.name)}</div><div class="d">${esc((p.webBilgi||{}).hazirlayan||'')} · ${esc(String((p.webBilgi||{}).aciklama||'').slice(0,90))}</div></div><button type="button" class="btn s" data-a="webTek" data-id="${esc(p.id)}">Aç</button></div>`).join('')}</div>`:'<p class="empty">Onay bekleyen metin yok.</p>')};
A.vtToplu=async b=>{if(!ADMIN||!SM)return toast('Yapay zekâ bu kurulumda kapalı',1);const xs=vals('products').filter(p=>p.web&&!((p.webBilgi||{}).aciklama)).slice(0,25);
  if(!xs.length)return toast('Sitedeki tüm ürünlerin metni var');if(!(await ask(xs.length+' ürünün site metni yapay zekâyla taslak olarak yazılsın mı? Yayındaki ürünlerde metin hemen görünür; sonra tek tek düzeltebilirsiniz.','Yaz')))return;
  b.disabled=true;let n=0;const ornek=vals('ai_ornekler').sort((a,c)=>String(a.at).localeCompare(String(c.at))).slice(-20);
  for(const p of xs){try{b.textContent='Yazılıyor '+(n+1)+'/'+xs.length;const w=VT.bilgiDuzelt(await SM.json(VT.aiIstem(p,siteAyar().stil,ornek)),p),q=S.products[p.id];if(!q)continue;const x=clone(q);delete x.id;
    w.slug=(q.webBilgi||{}).slug||VT.slugBenzersiz(w.baslik,vals('products').filter(z=>z.id!==p.id).map(z=>(z.webBilgi||{}).slug).filter(Boolean));w.durum=q.web?'yayinda':'taslak';x.webBilgi=w;if(await put('products',p.id,x))n++}catch(e){}}
  b.disabled=false;b.textContent='Eksik metinleri yaz';toast(n+' ürünün metni yazıldı')};

/* ---------- Ayırt, mağazadan al ---------- */
const AY_DUR={yeni:['Hazırlanmadı','b-bad'],hazirlaniyor:['Hazırlanıyor','b-warn'],hazir:['Hazır · müşteri bekleniyor','b-warn'],teslim:['Teslim edildi','b-ok'],iptal:['İptal',''],suresi_doldu:['Süresi doldu','']};
const ayAktif=()=>vals('online').filter(d=>d.tip==='ayirt'&&VT.AKTIF.includes(d.durum));
const ayListe=()=>{const a=ayAktif().sort((x,y)=>String(x.sonTarih).localeCompare(String(y.sonTarih)));return a.concat(vals('online').filter(d=>d.tip==='ayirt'&&!VT.AKTIF.includes(d.durum)).sort((x,y)=>String(y.at).localeCompare(String(x.at))).slice(0,30))};
const ayMik=l=>l.u==='m'?fq(l.q,'m'):'× '+l.q;
function ayKart(d){const [t,c]=AY_DUR[d.durum]||[d.durum,''],kalan=Date.parse(d.sonTarih)-Date.now(),akt=VT.AKTIF.includes(d.durum);
  return `<div class="card" style="margin-bottom:10px"><div class="row" style="border:0;padding-top:0"><div class="m"><div class="t">${esc(d.no)} ${B('Ayırt · mağazadan alacak','b-blue')}</div><div class="d">${esc(onZ(d.at))} · ${esc(d.ad||'')}${d.dogrulandi?'':' · telefon doğrulanmadı'}</div></div>${B(t,c)}</div>
  ${(d.satirlar||[]).map(l=>`<div class="row"><div class="m"><div class="t">${esc(l.n)}</div><div class="d">${esc(l.var||'')}</div></div><div class="k num">${esc(ayMik(l))}</div></div>`).join('')}
  <div class="row"><div class="m"><div class="t">Toplam</div><div class="d">${d.kaporaK?'Kapora '+TL(d.kaporaK)+' ödendi (satışta düşülür)':'Ödeme mağazada'}${akt?' · son gün '+esc(onZ(d.sonTarih))+(kalan<6*3600e3?' ⚠':''):''}</div></div><div class="k num"><b>${TL(d.tutarK)}</b></div></div>
  ${d.oid?`<p class="muted" style="margin:4px 0">Satış: ${esc(d.oid)}</p>`:''}
  <div class="acts">${d.durum==='yeni'?`<button class="btn p" data-a="ayHazir" data-id="${esc(d.id)}">✅ Ürünler ayrıldı (hazır)</button>`:''}${akt?`<button class="btn ${d.durum==='hazir'?'p':''}" data-a="ayGetir" data-id="${esc(d.id)}">🛒 Satışa al</button>`:''}${akt&&ADMIN?`<button class="btn d" data-a="ayIptal" data-id="${esc(d.id)}">İptal</button>`:''}${akt&&d.oidBekle?`<button class="btn" data-a="ayTeslim" data-id="${esc(d.id)}">Teslimi işaretle</button>`:''}</div></div>`}
A.ayHazir=async b=>{try{await window.MARIFA_LOCAL.call('/api/online/isaretle',{id:b.dataset.id,durum:'hazir'});toast('Hazır işaretlendi · müşteriye SMS gider (bağlıysa)')}catch(e){toast(e.message,1)}};
A.ayIptal=async b=>{const d=S.online[b.dataset.id];if(!d||!ADMIN)return;if(!(await ask(d.no+' ayırtması iptal edilsin mi? Ürünler yeniden satışa açılır.'+(d.kaporaK?' Kapora ('+TL(d.kaporaK)+') Ön siparişlerde iade/mahsup için bekler.':''),'İptal et',1)))return;
  try{await window.MARIFA_LOCAL.call('/api/online/isaretle',{id:d.id,durum:'iptal'});toast('İptal edildi')}catch(e){toast(e.message,1)}};
A.ayGetir=b=>ayYukle(S.online[b.dataset.id]);
function ayYukle(d){if(!d)return toast('Ayırtma bulunamadı',1);if(!VT.AKTIF.includes(d.durum))return toast(d.no+': '+((AY_DUR[d.durum]||[d.durum])[0]),1);
  UI.cart=(d.satirlar||[]).filter(l=>l.pid&&S.products[l.pid]).map(l=>({pid:l.pid,name:l.n,var:l.var||'',priceK:l.fiyatK,fixP:true,qty:l.q,u:l.u==='m'?'m':'a',...(l.u==='m'?{roll:''}:{})}));
  UI.ayirtId=d.id;if(d.cid&&S.customers[d.cid])UI.cid=d.cid;if(UI.pay==='inst')UI.pay='cash';
  UI.dep=d.kaporaK&&S.preorders&&S.preorders[d.id]&&S.preorders[d.id].st==='wait'?{id:d.id,amt:d.kaporaK}:null;
  closeSheet();if(route()!=='satis')location.hash='satis';else schedule();toast(d.no+' sepete alındı'+(UI.dep?' · kapora düşülecek':''))}
A.ayVazgec=()=>{UI.ayirtId='';UI.cart=[];UI.dep=null;schedule()};
A.ayKod=()=>{const i=$('#ayKodIn'),k=String(i&&i.value||'').trim().toUpperCase();if(!k)return;const d=vals('online').find(x=>x.tip==='ayirt'&&x.ayirtKod===k);if(!d)return toast('Bu kodla ayırtma yok',1);ayYukle(d)};
A.ayTeslim=async b=>{const d=S.online[b.dataset.id];if(!d)return;const o=vals('orders').find(x=>x.ayirt===d.no);if(!o)return toast('Bu ayırtmaya bağlı satış bulunamadı',1);
  try{await window.MARIFA_LOCAL.call('/api/online/isaretle',{id:d.id,durum:'teslim',oid:o.id});toast('Teslim edildi')}catch(e){toast(e.message,1)}};
const scan58=scanCode;scanCode=function(c){const m=String(c||'').trim().toUpperCase().match(/^(?:.*[#=/])?(AY-\d{4}-\d{4})$/);if(m&&ONL()){const d=vals('online').find(x=>x.tip==='ayirt'&&x.ayirtKod===m[1]);if(d)return ayYukle(d)}return scan58(c)};
const sell58=sell;sell=async function(){const ay=UI.ayirtId,had=new Set(Object.keys(S.orders));await sell58();const nid=Object.keys(S.orders).find(k=>!had.has(k));if(!ay||!nid)return;
  UI.ayirtId='';const d=S.online[ay];if(!d)return;const o=clone(S.orders[nid]);delete o.id;o.ayirt=d.no;await put('orders',nid,o);
  try{await window.MARIFA_LOCAL.call('/api/online/isaretle',{id:ay,durum:'teslim',oid:nid});toast(d.no+' teslim edildi')}catch(e){toast('Satış kaydedildi; ayırtma teslim işaretlenemedi: '+e.message,1)}};
const satis58=V.satis;V.satis=()=>{if(UI.ayirtId&&!(UI.cart||[]).length)UI.ayirtId='';const h=satis58(),d=UI.ayirtId&&S.online[UI.ayirtId];if(!d)return h;
  return `<div class="card" style="display:flex;gap:10px;align-items:center;margin-bottom:10px;background:color-mix(in srgb,var(--blue,#1565c0) 10%,var(--card))"><span style="font-size:20px">🏬</span><span style="flex:1"><b>${esc(d.no)}</b> internetten ayırtıldı · ${esc(d.ad||'')}${d.kaporaK?' · kapora '+TL(d.kaporaK):''}</span><button type="button" class="btn s" data-a="ayVazgec">Vazgeç</button></div>`+h};
const teklif58=V.teklif;V.teklif=()=>{const h=teklif58();if(!ONL()||['tailor','screen'].includes(ROLE))return h;const a=ayAktif();
  return `<div class="card" style="margin-bottom:10px"><div class="row" style="border:0;padding:0;gap:8px;flex-wrap:wrap"><div class="m"><div class="t">🏬 Online ayırtmalar</div><div class="d">${a.length?a.length+' ayırtma bekliyor · '+a.filter(d=>d.durum==='yeni').length+' hazırlanmadı':'Bekleyen ayırtma yok'}</div></div>
   <input id="ayKodIn" placeholder="AY-2026-0001" autocomplete="off" style="text-transform:uppercase;max-width:160px" aria-label="Ayırtma kodu"><button type="button" class="btn s" data-a="ayKod">Getir</button>${a.length?'<button type="button" class="btn s" data-a="ayListeAc">Liste</button>':''}</div></div>`+h};
A.ayListeAc=()=>{UI.onSeg='ayirt';location.hash='online'};

/* ---------- Modül 59: Piyasa fiyatı (yalnızca sahip/yönetici) ---------- */
let PZ_SUN=null,PZ_WS=null,PZ_IS=new Set();
async function pzHazir(){if(!ADMIN)return false;if(ONL()){if(PZ_SUN==null){try{PZ_SUN=!!(await window.MARIFA_LOCAL.call('/api/piyasa/durum')).hazir}catch(e){PZ_SUN=false}}return PZ_SUN}
  if(!SM||typeof SM.limits!=='function')return false;if(PZ_WS==null){try{PZ_WS=!!((await SM.limits())||{}).webSearch}catch(e){PZ_WS=false}}return PZ_WS}
async function pzAra(id,sessiz){const p=S.products[id];if(!ADMIN||!p||PZ_IS.has(id))return null;if(!(await pzHazir())){if(!sessiz)toast(ONL()?'İnternette fiyat araştırması için Ayarlar › Yapay zekâ’ya Anthropic anahtarı girin.':'İnternette arama bu kurulumda kullanılamıyor.',1);return null}
  PZ_IS.add(id);try{let o;
    if(ONL())o=await window.MARIFA_LOCAL.call('/api/piyasa/ara',{pid:id});
    else{const r=await SM.json(VT.piyasaIstem(p),{webSearch:true});o={...VT.piyasaOzet(Array.isArray(r&&r.teklifler)?r.teklifler.slice(0,12):[]),not:String(r&&r.not||'').slice(0,300)};audit('Piyasa fiyatı araştırıldı',p.name+' · '+o.n+' satıcı')}
    const kayit={at:nowISO(),by:SELLER||'',n:o.n|0,atilan:o.atilan|0,minK:o.minK|0,maxK:o.maxK|0,medyanK:o.medyanK|0,onerilenK:o.onerilenK|0,fiyatK:p.priceK|0,not:String(o.not||''),
      teklifler:(o.teklifler||[]).slice(0,10).map(t=>({site:String(t.site||'').slice(0,60),url:/^https:\/\//.test(String(t.url||''))?String(t.url).slice(0,400):'',fiyatK:t.fiyatK|0,baslik:String(t.baslik||'').slice(0,140)}))};
    await put('piyasa',id,kayit);return kayit}
  catch(e){if(!sessiz)toast('Fiyat araştırılamadı: '+(e.message||e),1);return null}finally{PZ_IS.delete(id);if(sheetKind==='pz'&&PZ_ID===id)pzCiz()}}
let PZ_ID='';
const pzFark=(a,b)=>b?Math.round((a-b)*100/b):0;
function pzGovde(){const id=PZ_ID,p=S.products[id],z=S.piyasa[id];if(!p)return '';const yap=PZ_IS.has(id);
  const ust=`<p class="muted" style="margin-top:0">${esc(p.name)} · mağaza fiyatı <b>${TL(p.priceK)}</b>${p.webPriceK?' · site '+TL(p.webPriceK):''}${U(p)==='m'?' (metre)':''}<br>Bu bilgi yalnızca sahip ve yöneticiye görünür.</p>`;
  if(yap)return ust+'<p>🔎 İnternette araştırılıyor… (30–90 sn)</p>';
  if(!z)return ust+'<p class="empty">Henüz araştırılmadı.</p><div class="acts"><button type="button" class="btn p" data-a="pzBul">🔎 İnternette fiyat araştır</button></div>';
  if(!z.n)return ust+`<p>Güvenilir fiyat bulunamadı (${esc(onZ(z.at))}).${z.not?'<br><span class="muted">'+esc(z.not)+'</span>':''}</p><div class="acts"><button type="button" class="btn" data-a="pzBul">Yeniden ara</button></div>`;
  const f=pzFark(p.priceK,z.medyanK);
  return ust+`<div class="row"><div class="m"><div class="t">Piyasa (medyan)</div><div class="d">${z.n} satıcı · en düşük ${TL(z.minK)} · en yüksek ${TL(z.maxK)}${z.atilan?' · '+z.atilan+' aykırı fiyat dışarıda':''}</div></div><div class="k num"><b>${TL(z.medyanK)}</b></div></div>
   <div class="row"><div class="m"><div class="t">Sizin fiyatınız</div><div class="d">${f===0?'Piyasayla aynı':f>0?'Piyasanın %'+f+' üstünde':'Piyasanın %'+(-f)+' altında'}</div></div>${B(f>10?'Pahalı':f<-10?'Ucuz':'Uygun',f>10?'b-bad':f<-10?'b-warn':'b-ok')}</div>
   <div class="acts" style="margin:10px 0">${z.medyanK!==p.priceK?`<button type="button" class="btn p" data-a="pzCek" data-k="${z.medyanK}">Piyasa fiyatına çek: ${TL(z.medyanK)}</button>`:''}${z.onerilenK&&z.onerilenK!==z.medyanK&&z.onerilenK!==p.priceK?`<button type="button" class="btn" data-a="pzCek" data-k="${z.onerilenK}">${TL(z.onerilenK)} (,90)</button>`:''}</div>
   <div class="list">${(z.teklifler||[]).map(t=>`<div class="row"><div class="m"><div class="t">${esc(t.site)}</div><div class="d">${esc(t.baslik||'')}</div></div><div class="k num">${TL(t.fiyatK)}</div>${t.url?`<a class="btn s" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Aç</a>`:''}</div>`).join('')}</div>
   <p class="muted" style="font-size:12.5px">${esc(onZ(z.at))} · yapay zekâ internette aradı; fiyatlar değişebilir, karar vermeden bağlantılara bakın.${z.not?' '+esc(z.not):''}</p>
   <div class="acts"><button type="button" class="btn s" data-a="pzBul">Yeniden ara</button>${z.geri&&!z.geri.yapildi?`<button type="button" class="btn s" data-a="pzGeri">Son değişikliği geri al (${TL(z.geri.eskiK)})</button>`:''}</div>`}
function pzCiz(){const b=$('#shB');if(b&&sheetKind==='pz')b.innerHTML=pzGovde()}
A.pzAc=b=>{if(!ADMIN)return;PZ_ID=b.dataset.id;sheet('Piyasa fiyatı',pzGovde());sheetKind='pz'};
A.pzBul=async()=>{const id=PZ_ID;const t=pzAra(id);pzCiz();await t;pzCiz()};
A.pzCek=async b=>{const id=PZ_ID,p=S.products[id],yeni=+b.dataset.k;if(!ADMIN||!p||!(yeni>0)||!Number.isInteger(yeni))return;
  const site=p.webPriceK>0;if(!(await ask(`${p.name}: ${TL(p.priceK)} → ${TL(yeni)}.\nMağaza${site?', site':p.web?' ve site':''}${p.web||site?'':''} fiyatı birlikte değişir; Trendyol bağlıysa sonraki eşitlemede güncellenir.`,'Fiyatı değiştir')))return;
  const x=clone(p);delete x.id;const eskiK=p.priceK,eskiW=p.webPriceK||0;x.priceK=yeni;if(site)x.webPriceK=yeni;
  if(!(await put('products',id,x)))return;
  await put('pricelog',rid(),{at:nowISO(),by:SELLER||'',filter:{kw:'Piyasa fiyatı: '+p.name},type:'piyasa',val:0,rnd:0,prev:{[id]:eskiK},next:{[id]:yeni},n:1});
  audit('Fiyat piyasaya çekildi',p.name+' · '+TL(eskiK)+' → '+TL(yeni));
  const z=clone(S.piyasa[id]||{});delete z.id;z.geri={eskiK,eskiW,yeniK:yeni,at:nowISO()};await put('piyasa',id,z);
  if(ONL())window.MARIFA_LOCAL.call('/api/trendyol/simdi',{}).catch(()=>{});
  toast('Fiyat '+TL(yeni)+' oldu · mağaza ve site güncellendi');pzCiz()};
A.pzGeri=async()=>{const id=PZ_ID,p=S.products[id],z=S.piyasa[id];if(!ADMIN||!p||!z||!z.geri)return;if(!(await ask(p.name+' fiyatı '+TL(z.geri.eskiK)+' olarak geri alınsın mı?','Geri al',1)))return;
  const x=clone(p);delete x.id;x.priceK=z.geri.eskiK;if(z.geri.eskiW)x.webPriceK=z.geri.eskiW;else delete x.webPriceK;if(!(await put('products',id,x)))return;
  audit('Piyasa fiyatı geri alındı',p.name+' · '+TL(z.geri.eskiK));const y=clone(z);delete y.id;y.geri={...z.geri,yapildi:nowISO()};await put('piyasa',id,y);toast('Geri alındı');pzCiz()};
/** Tüm ürünlerin piyasa durumu (yönetici) */
A.pzListe=()=>{if(!ADMIN)return;const xs=vals('piyasa').filter(z=>z.n&&S.products[z.id]).map(z=>({z,p:S.products[z.id],f:pzFark(S.products[z.id].priceK,z.medyanK)})).sort((a,b)=>Math.abs(b.f)-Math.abs(a.f));
  sheet('Piyasa fiyatları',xs.length?`<p class="muted" style="margin-top:0">Piyasadan en çok ayrışan ürünler üstte. Yalnızca sahip/yönetici görür.</p><div class="list">${xs.slice(0,200).map(({z,p,f})=>`<div class="row"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">Siz ${TL(p.priceK)} · piyasa ${TL(z.medyanK)} · ${esc(onZ(z.at).slice(0,10))}</div></div>${B((f>0?'+':'')+f+'%',f>10?'b-bad':f<-10?'b-warn':'b-ok')}<button type="button" class="btn s" data-a="pzAc" data-id="${esc(p.id)}">Aç</button></div>`).join('')}</div>`:'<p class="empty">Henüz araştırılmış ürün yok. Ürün kartında “📈 Piyasa fiyatı”na dokunun.</p>')};
// Ürün kartı düğmeleri
const ps58=prodSheet;prodSheet=function(id,...r){const x=ps58(id,...r);try{if(!id||!S.products[id]||!ADMIN)return x;const z=S.piyasa[id],a=$('#shB .acts')||$('#shB');
  a.insertAdjacentHTML('beforeend',`<button type="button" class="btn s" data-a="pzAc" data-id="${esc(id)}">📈 Piyasa fiyatı${z&&z.medyanK?' · '+TL(z.medyanK):''}</button>`)}catch(e){}return x};
// Yeni ürün eklenince (sahip/yönetici) arka planda araştır
const put58=put;put=async function(c,id,o){const yeni=c==='products'&&id&&!S.products[id];const r=await put58(c,id,o);
  if(r&&yeni&&ADMIN&&SET().piyasaOto!==false&&o&&!o.svc&&o.name&&!PZ_KUYRUK.includes(id))PZ_KUYRUK.push(id);
  return r};
// Yeni ürünler sırayla araştırılır (toplu ekleme/Excel/fatura onayında aynı anda onlarca arama başlamasın): 15 sn'de bir, dakikada en çok 4
const PZ_KUYRUK=[];let PZ_KM=false;
setInterval(async()=>{if(PZ_KM||!PZ_KUYRUK.length||!ADMIN||document.hidden)return;PZ_KM=true;const id=PZ_KUYRUK.shift();
  try{if(SET().piyasaOto!==false&&S.products[id]&&!(S.piyasa&&S.piyasa[id])){const z=await pzAra(id,true);if(z&&z.n&&S.products[id]&&PZ_KUYRUK.length<3)toast('📈 '+S.products[id].name+': piyasa '+TL(z.medyanK)+' ('+z.n+' satıcı) · ürün kartından tek tuşla çekebilirsiniz')}}catch(e){}finally{PZ_KM=false}},15e3);

/* ---------- Ayarlar ---------- */
A.vtAyar=()=>{if(!ADMIN)return;const a=siteAyar(),s=a.stil||{};
  sheet('Online mağaza ayarları',`${ONL()?`<h3 style="font-size:15px;margin:0 0 4px">Ayırt, mağazadan al</h3><label class="chk"><input type="checkbox" name="ayirtAcik" ${a.ayirtAcik!==false?'checked':''}> Sitede “Ayırt, mağazadan al” seçeneği olsun</label>
   <div class="cols"><label class="field"><span>Ayırtma süresi (saat)</span><input name="ayirtSaat" type="number" min="1" max="240" value="${esc(a.ayirtSaat)}"></label><label class="field"><span>Kapora (%) · 0 = yok</span><input name="kaporaYuzde" type="number" min="0" max="50" value="${esc(a.kaporaYuzde)}"></label><label class="field"><span>Sitede gizlenecek güvenlik stoğu</span><input name="guvenlikStok" type="number" min="0" max="99" value="${esc(a.guvenlikStok)}"></label></div>
   <p class="muted" style="margin-top:0">Kapora için iyzico bağlı olmalı. Güvenlik stoğu: mağazada son N adet (metrede N metre) sitede görünmez.</p>`:''}
   <h3 style="font-size:15px;margin:10px 0 4px">Vitrin asistanının dili</h3><label class="field"><span>Ton</span><input name="ton" maxlength="120" value="${esc(s.ton||'')}" placeholder="sıcak, sade, güven veren; abartısız"></label>
   <label class="field"><span>Marka dili / notlar</span><input name="marka" maxlength="200" value="${esc(s.marka||'')}" placeholder="ör. Arnavutköy’ün çeyiz mağazası; samimi ama ciddi"></label><label class="field"><span>Kullanılmayacak sözcükler (virgülle)</span><input name="yasak" maxlength="200" value="${esc((s.yasak||[]).join(', '))}" placeholder="en ucuz, mucize"></label>
   <p class="muted" style="margin-top:0">Onayladığınız son ${vals('ai_ornekler').length} metin örnek olarak kullanılıyor (model eğitilmez).</p>
   <h3 style="font-size:15px;margin:10px 0 4px">Piyasa fiyatı</h3><label class="chk"><input type="checkbox" name="piyasaOto" ${SET().piyasaOto!==false?'checked':''}> Yeni ürün eklenince internetteki fiyatları otomatik araştır (yalnızca sahip/yönetici görür)</label>`,'Kaydet',async f=>{
    const m=clone(SET());delete m.id;const n=(v,a,b,d)=>{v=parseInt(v,10);return Number.isInteger(v)?Math.max(a,Math.min(b,v)):d};
    m.siteAyar={...(m.siteAyar||{}),...(ONL()?{ayirtAcik:!!f.ayirtAcik,ayirtSaat:n(f.ayirtSaat,1,240,48),kaporaYuzde:n(f.kaporaYuzde,0,50,0),guvenlikStok:n(f.guvenlikStok,0,99,0)}:{}),
      stil:{ton:String(f.ton||'').trim().slice(0,120),marka:String(f.marka||'').trim().slice(0,200),yasak:String(f.yasak||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,20)}};
    m.piyasaOto=!!f.piyasaOto;if(!(await put('settings','main',m)))return false;audit('Online mağaza ayarları değişti','ayırtma '+(m.siteAyar.ayirtSaat||'')+' sa · kapora %'+(m.siteAyar.kaporaYuzde||0));toast('Kaydedildi');return true})};
const ayar58=V.ayarlar;V.ayarlar=()=>{const h=ayar58();if(!ADMIN)return h;const on=vals('products').filter(p=>(p.webBilgi||{}).durum==='onay').length,pz=vals('piyasa').filter(z=>z.n).length;
  return h+`<div class="card" style="margin-top:16px"><h2>Yapay zekâ vitrin ve piyasa fiyatı</h2>
   <div class="row"><div class="m"><div class="t">Vitrin asistanı ve ayırtma</div><div class="d">Metin dili${ONL()?' · ayırtma '+siteAyar().ayirtSaat+' saat · kapora %'+siteAyar().kaporaYuzde:''}</div></div><button class="btn s" data-a="vtAyar">Ayarla</button></div>
   ${ONL()?`<div class="row"><div class="m"><div class="t">Onay bekleyen site metinleri</div><div class="d">${on?on+' ürün':'Yok'} · personelin hazırladıkları</div></div><button class="btn s" data-a="vtOnaylar">Aç</button>${SM?'<button class="btn s" data-a="vtToplu">Eksik metinleri yaz</button>':''}</div>`:''}
   <div class="row"><div class="m"><div class="t">Piyasa fiyatları</div><div class="d">${pz} ürün araştırıldı · yeni üründe ${SET().piyasaOto!==false?'otomatik':'kapalı'}</div></div><button class="btn s" data-a="pzListe">Liste</button></div></div>`};
