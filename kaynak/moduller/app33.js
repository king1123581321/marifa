/* ================= Modül 47 — Yapay zekâ satış deneyimi · Paket 1: Akıllı arama =================
   Motor: server/arama.js (ARA_MOTOR; aynı dosya sunucuda ve burada). Sunucuda Meilisearch tanımlıysa sorgu oraya gider ("Akıllı arama"),
   değilse ya da erişilemezse tarayıcıdaki yerel motor çalışır ("Yerel arama"). Önek: ARA*. Terzi ve müşteri ekranı arama yapmaz.
   İndekste maliyet/kâr yoktur; müşteri adresi indekslenmez. */
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Yapay/.test(n)),it=['ai_arama','Akıllı arama (yazım hatası ve eş anlamlı)','c:.araRoz'];if(g){g[1].push(it);FEATS.push({k:it[0],n:it[1],g:g[0],...featSpec(it[2])})}}
const ARA_ACIK=()=>(typeof ffOn!=='function'||ffOn('ai_arama'))&&!(typeof ROLE!=='undefined'&&(ROLE==='tailor'||ROLE==='ekran'));
const ARA_CSS=`.araRoz{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--sub);margin:6px 2px 0}.araRoz i{width:8px;height:8px;border-radius:50%;background:var(--green)}.araRoz.yerel i{background:var(--sub)}
.araOn{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:14px;margin:6px 2px}.araOn button{border:0;background:none;color:var(--blue);font:inherit;font-weight:600;text-decoration:underline;cursor:pointer;padding:4px 2px;min-height:32px}`;
(()=>{const s=document.createElement('style');s.textContent=ARA_CSS;document.head.appendChild(s)})();

/* ---------- Yerel motor (tarayıcı) ---------- */
let ARA_M=null,ARA_T=0,ARA_KIRLI=true;
const araPvar=p=>[p.color,p.size,p.vno?'Var. '+p.vno:''].filter(Boolean).join(' · ');
function araKur(){if(ARA_M&&!ARA_KIRLI&&Date.now()-ARA_T<4000)return ARA_M;const es=(SET().esAnlam||[]).filter(g=>Array.isArray(g)&&g.length>1);ARA_M=new ARA_MOTOR.Motor(es);
  for(const [id,p] of Object.entries(S.products||{}))ARA_M.ekle({id:'u:'+id,tur:'urun',baslik:p.name||'',alt:araPvar(p),metin:p.cat||'',kod:[p.bc,p.vno],veri:{pid:id}});
  for(const [id,c] of Object.entries(S.customers||{}))if(!c.anon){const t=String(c.phone||'').replace(/\D/g,'');ARA_M.ekle({id:'m:'+id,tur:'musteri',baslik:c.name||'',kod:t?[t,t.slice(-10)]:[],veri:{cid:id}})}
  for(const [id,o] of Object.entries(S.orders||{})){const cu=(S.customers[o.cid]||{}).name||'';ARA_M.ekle({id:'s:'+id,tur:'siparis',baslik:id,alt:[cu,o.date].filter(Boolean).join(' · '),metin:cu,kod:[id],veri:{oid:id}})}
  ARA_T=Date.now();ARA_KIRLI=false;return ARA_M}
const putARA=put;put=async function(c,id,o){const r=await putARA(c,id,o);if(['products','customers','orders','settings'].includes(c))ARA_KIRLI=true;return r};

/* ---------- Sunucu durumu ve Meilisearch sorgusu ---------- */
let ARA_D=null,ARA_DT=0;
async function araDurum(zorla){if(!window.MARIFA_LOCAL)return null;if(!zorla&&ARA_D&&Date.now()-ARA_DT<60e3)return ARA_D;ARA_DT=Date.now();try{ARA_D=await window.MARIFA_LOCAL.call('/api/arama/durum')}catch(e){ARA_D=null}return ARA_D}
let ARA_SON={k:'',r:null},ARA_BEK='';
/** Eşzamanlı arama: Meilisearch açıksa önbellekteki sunucu sonucunu (yoksa yerel sonucu) döndürür ve arka planda sunucuyu sorgular */
function araYap(q,turler,limit){const k=JSON.stringify([q,turler||null,limit||20]);
  if(ARA_D&&ARA_D.motor==='akilli'){if(ARA_SON.k===k&&ARA_SON.r)return ARA_SON.r;
    if(ARA_BEK!==k){ARA_BEK=k;window.MARIFA_LOCAL.call('/api/arama/sorgu',{q,turler,limit}).then(r=>{ARA_SON={k,r};ARA_BEK='';if(r.motor!=='akilli'){ARA_D={...ARA_D,motor:'yerel'}}schedule()}).catch(()=>{ARA_BEK='';ARA_D={...ARA_D,motor:'yerel'};schedule()})}}
  return {motor:'yerel',...araKur().ara(q,{turler,limit})}}
const araRozet=m=>`<span class="araRoz ${m==='akilli'?'':'yerel'}" role="status"><i aria-hidden="true"></i>${m==='akilli'?'Akıllı arama':'Yerel arama'}</span>`;
const araOneriHTML=(o,a)=>o?`<div class="araOn">Bunu mu demek istediniz: <button type="button" data-a="${a}" data-v="${esc(o)}">${esc(o)}</button></div>`:'';
setTimeout(()=>araDurum(),2500);

/* ---------- Satış ekranı arama sonuçları ---------- */
const satisARA=V.satis;V.satis=()=>{let h=satisARA();const q=(UI.sq||'').trim();if(!q||!ARA_ACIK())return h;
  const r=araYap(q,['urun'],12),c=calc(),ps=r.sonuc.map(s=>S.products[(s.veri&&s.veri.pid)||s.id.slice(2)]).filter(Boolean);
  const satir=p=>{const s=c.st[p.id]??0;return `<button class="row" data-a="add" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))} · ${esc(p.bc||'')}</div></div>${B(fq(s,U(p)),s<=0?'b-bad':s<=(p.min||0)?'b-warn':'')}<div class="k num">${TL(p.priceK)}${U(p)==='m'?'/m':''}</div></button>`};
  const liste=`<div class="list">${ps.map(satir).join('')||'<p class="empty">Eşleşen ürün yok.</p>'}</div>${araRozet(r.motor)}${araOneriHTML(r.oneri,'araOneri')}`;
  // Arama kutusundan sonraki ilk liste (iç içe div'leri sayarak) yerinde değiştirilir
  const a=h.indexOf('id="sq"'),i=a<0?-1:h.indexOf('<div class="list">',a);if(i<0)return h;let d=0,j=i;const re=/<\/?div\b/g;re.lastIndex=i;let m;
  while((m=re.exec(h))){d+=m[0]==='<div'?1:-1;if(!d){j=h.indexOf('>',m.index)+1;break}}return h.slice(0,i)+liste+h.slice(j)};
A.araOneri=b=>{UI.sq=b.dataset.v;const i=$('#sq');if(i)i.value=b.dataset.v;schedule()};

/* ---------- Ctrl+K / Cmd+K paleti ---------- */
const kpARA=kpAra;kpAra=function(q){const out=kpARA(q);try{if(!ARA_ACIK()||!String(q||'').trim())return out;const r=araYap(String(q).trim(),['urun','musteri','siparis'],14),ek=[];
  if(r.oneri)ek.push({t:'Bunu mu demek istediniz: '+r.oneri,d:'Aramayı düzelt',ik:'💡',f:()=>{setTimeout(()=>{kpAc&&kpAc();const i=$('#kpQ');if(i){i.value=r.oneri;i.dispatchEvent(new Event('input',{bubbles:true}))}},50)}});
  for(const s of r.sonuc){if(s.tur==='urun'){const p=S.products[s.veri.pid];if(p)ek.push({t:p.name,d:[pvar(p),p.bc,TL(p.priceK)].filter(Boolean).join(' · '),ik:'📦',f:()=>{location.hash='#urunler';setTimeout(()=>prodSheet(p.id),120)}})}
    else if(s.tur==='musteri'){const c=S.customers[s.veri.cid];if(c)ek.push({t:c.name,d:'Müşteri'+(c.phone?' · '+c.phone:''),ik:'👤',f:()=>{location.hash='#musteriler';setTimeout(()=>A.openCust({dataset:{id:c.id}}),120)}})}
    else if(s.tur==='siparis'){const o=S.orders[s.veri.oid];if(o)ek.push({t:o.id,d:'Satış · '+(S.customers[o.cid]?.name||'')+' · '+TL(o.totalK),ik:'🧾',f:()=>{location.hash='#satis';setTimeout(()=>orderSheet(o.id),120)}})}}
  // Akıllı sonuçlar önce; paletin kendi ürün/müşteri/satış satırlarından tekrar edenler çıkarılır
  const anah=new Set(ek.map(x=>x.ik+x.t));const kalan=out.filter(x=>!(['📦','👤','🧾'].includes(x.ik))||!anah.has(x.ik+x.t));
  const ekran=kalan.filter(x=>!['📦','👤','🧾'].includes(x.ik));return [...ekran.slice(0,6),...ek,...kalan.filter(x=>['📦','👤','🧾'].includes(x.ik))].slice(0,24)}catch(e){return out}};
// Palet altına kaynak rozeti
new MutationObserver(()=>{const l=$('#kpL');if(!l||!ARA_ACIK())return;const d=$('#kpDlg');if(d&&!d.querySelector('.araRoz')){l.insertAdjacentHTML('afterend',araRozet(ARA_D&&ARA_D.motor==='akilli'?'akilli':'yerel'))}}).observe(document.body,{childList:true});

/* ---------- Ayarlar: Akıllı arama (durum, eş anlamlılar, Meilisearch) ---------- */
let ARA_AY=null;
async function araAyarYukle(){await araDurum(true);if(typeof ROLE!=='undefined'&&ROLE==='owner'&&window.MARIFA_LOCAL){try{ARA_AY=await window.MARIFA_LOCAL.call('/api/ai-satis/ayar')}catch(e){ARA_AY=null}}schedule()}
function araKart(){if(!ADMIN)return '';const d=ARA_D,es=(SET().esAnlam||[]);
  return `<div class="card" style="margin-top:16px" id="araKart"><h2>Akıllı arama</h2><p class="muted">Satış ekranında ve Ctrl+K aramasında yazım hatalarını ve eş anlamlıları tanır (ör. “nevresm” → nevresim, “pike” → yatak örtüsü). Türkçe harfler fark etmez.</p>
   <div class="row"><div class="m"><div class="t">Durum</div><div class="d">${window.MARIFA_LOCAL?(d?(d.motor==='akilli'?'Meilisearch bağlı · ':'Yerel motor · ')+d.belge+' kayıt indekslendi'+(d.meili&&d.meili.hata?' · Meilisearch hatası: '+esc(d.meili.hata):''):'Okunuyor…'):'Bu sürümde tarayıcıdaki yerel motor çalışır'}</div></div>${window.MARIFA_LOCAL?'<button type="button" class="btn s" data-a="araIndeks">Yeniden indeksle</button>':''}</div>
   <div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 220px"><div class="t">Eş anlamlılar</div><div class="d">${es.length?es.slice(0,4).map(g=>esc(g.join(' = '))).join(' · ')+(es.length>4?' …':''):'Hazır sözlük kullanılıyor (pike, zıbın, nevresim, tencere, havlu …)'}</div></div><button type="button" class="btn s" data-a="araEs">Düzenle</button></div>
   ${typeof ROLE!=='undefined'&&ROLE==='owner'&&window.MARIFA_LOCAL?`<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 220px"><div class="t">Meilisearch (isteğe bağlı)</div><div class="d">${ARA_AY&&ARA_AY.meiliUrl?esc(ARA_AY.meiliUrl)+(ARA_AY.meiliKey?' · anahtar '+esc(ARA_AY.meiliKey):''):'Tanımlı değil · yerel motor yeterlidir; çok büyük kataloglar için önerilir'}</div></div><button type="button" class="btn s" data-a="araMeili">Ayarla</button></div>`:''}</div>`}
const ayarARA=V.ayarlar;V.ayarlar=()=>{const h=ayarARA();if(!ADMIN)return h;if(!ARA_D&&window.MARIFA_LOCAL&&Date.now()-ARA_DT>60e3)araAyarYukle();return h+araKart()};
A.araIndeks=async b=>{b.disabled=true;try{const r=await window.MARIFA_LOCAL.call('/api/arama/yeniden-indeksle',{});toast(r.belge+' kayıt indekslendi'+(r.meili&&r.meili.ok?' · Meilisearch güncellendi':''));await araDurum(true)}catch(e){toast(e.message,1)}b.disabled=false;schedule()};
A.araEs=()=>{if(!ADMIN)return;const es=(SET().esAnlam||[]);
  sheet('Eş anlamlılar',`<p class="muted" style="margin-top:0">Her satıra aynı anlama gelen kelimeleri “=” ile yazın. Hazır sözlük her zaman geçerlidir; buradakiler ona eklenir.</p>
   <label class="field"><span>Eş anlamlılar</span><textarea name="es" rows="10" placeholder="pike = yatak örtüsü&#10;bebe body = zıbın&#10;nevresim = çarşaf takımı">${esc(es.map(g=>g.join(' = ')).join('\n'))}</textarea></label>
   <details><summary class="muted">Hazır sözlük</summary><p class="muted" style="font-size:13px">${esc(ARA_MOTOR.VARSAYILAN.map(g=>g.join(' = ')).join(' · '))}</p></details>`,'Kaydet',async f=>{
    const g=String(f.es||'').split('\n').map(l=>l.split('=').map(x=>x.trim()).filter(Boolean)).filter(x=>x.length>1).slice(0,300).map(x=>x.slice(0,12).map(w=>w.slice(0,60)));
    await put('settings','main',{...clone(SET()),esAnlam:g});audit('Arama eş anlamlıları güncellendi',g.length+' grup');ARA_KIRLI=true;toast(g.length+' eş anlamlı grubu kaydedildi');return true})};
A.araMeili=()=>{const a=ARA_AY||{};sheet('Meilisearch',`<p class="muted" style="margin-top:0">Mağaza bilgisayarında ya da bulut sunucusunda çalışan bir Meilisearch adresi girin. Anahtar yalnızca bu MARİFA sunucusunda saklanır; burada maskeli görünür. Erişilemezse arama kendiliğinden yerel motora geçer.</p>
   <label class="field"><span>Adres</span><input name="url" value="${esc(a.meiliUrl||'')}" placeholder="http://127.0.0.1:7700" autocomplete="off"></label>
   <label class="field"><span>API anahtarı (isteğe bağlı)</span><input name="key" type="password" autocomplete="new-password" placeholder="${a.meiliKey?esc(a.meiliKey)+' (değiştirmek için yazın)':''}"></label>${a.meiliKey?'<label class="chk"><input type="checkbox" name="sil"> Kayıtlı anahtarı sil</label>':''}`,'Kaydet',async f=>{
    try{const r=await window.MARIFA_LOCAL.call('/api/ai-satis/ayar',{meiliUrl:f.url,...(f.key?{meiliKey:f.key}:{}),...(f.sil?{meiliKeySil:true}:{})});toast(r.meili?(r.meili.ok?'Meilisearch bağlandı · '+r.meili.belge+' kayıt':'Meilisearch’e ulaşılamadı; yerel arama devrede'):'Kaydedildi',r.meili&&!r.meili.ok?1:0);await araAyarYukle();return true}catch(e){toast(e.message,1);return false}})};
