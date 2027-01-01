/* ================= Modül 76 — Yeni eklenen ürünler =================
   Ürünler › Yeni eklenenler (#yeniurunler). En son eklenen ürünleri güne göre gruplu, toplu görür ve toplu işlem yapar.
   - Ekleme zamanı `products.at`; eski ürünlerde yoksa ürün kimliğindeki zamandan (rid = Date.now().toString(36)+…) çıkarılır.
     Yeni eklenen ürünlere `at` kendiliğinden yazılır (put sarmalayıcısı).
   - Dönem: bugün, dün, son 7/30/90 gün, tarih aralığı; süzgeç: kategori, tedarikçi, sözcük, yalnızca eksikli (fiyat/foto/kategori/marka).
   - Toplu: etiket sepetine ekle, renkli fiyat listesi (seçilenler), Excel, kategori/marka ata (yalnızca sahip/yönetici + audit).
   - Maliyet ve maliyet değeri yalnızca sahip/yönetici görür (personel maliyet/kâr görmez). */
R.yeniurunler='Yeni eklenenler';
BL_EK.push({r:'yeniurunler',t:'Yeni eklenen ürünler',d:'Son eklenenleri güne göre gör; etiket, liste, kategori toplu işlem'});
BL_BOLUM.push(['yeniurunler','Yeni eklenenler','urun',1]);
const yuPut=put;put=async function(col,id,d,...r){if(col==='products'&&d&&!d.at&&!(S.products&&S.products[id]))d={...d,at:nowISO()};return yuPut.call(this,col,id,d,...r)};
function yuZaman(p){if(p.at){const t=Date.parse(p.at);if(t)return t}const m=/^[0-9a-z]{8}/.exec(String(p.id||''));if(m){const t=parseInt(m[0],36);if(t>1.42e12&&t<=Date.now()+864e5)return t}return 0}
const yuGun=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
UI.yu=UI.yu||{don:'7',kat:'',sup:'',q:'',eksik:false,bas:'',bit:''};let YU_SEC=new Set(),YU_HEPSI=true;
function yuListe(){const f=UI.yu,simdi=new Date(),gun0=new Date(simdi.getFullYear(),simdi.getMonth(),simdi.getDate()).getTime(),G=864e5;
  let a=-Infinity,b=Infinity;if(f.don==='0')a=gun0;else if(f.don==='1'){a=gun0-G;b=gun0}else if(f.don==='ara'){if(f.bas)a=Date.parse(f.bas+'T00:00:00');if(f.bit)b=Date.parse(f.bit+'T00:00:00')+G}else if(f.don!=='hep')a=gun0-(parseInt(f.don,10)-1)*G;
  const q=String(f.q||'').toLocaleLowerCase('tr').trim();
  return vals('products').map(p=>({p,t:yuZaman(p)})).filter(({p,t})=>t&&t>=a&&t<b&&!p.arsiv&&(!f.kat||(p.cat||'Diğer')===f.kat)&&(!f.sup||String(p.sup||'')===f.sup)
    &&(!q||(String(p.name||'')+' '+(p.bc||'')+' '+(p.marka||'')).toLocaleLowerCase('tr').includes(q))&&(!f.eksik||yuEksik(p).length)).sort((x,y)=>y.t-x.t)}
function yuEksik(p){const e=[];if(!(p.priceK>0))e.push('fiyat');if(!photo(p.id))e.push('foto');if(!String(p.cat||'').trim()||p.cat==='Diğer')e.push('kategori');if(!String(p.marka||'').trim())e.push('marka');return e}
const yuSecili=l=>YU_HEPSI?l.map(x=>x.p.id).filter(id=>!YU_SEC.has(id)):l.map(x=>x.p.id).filter(id=>YU_SEC.has(id));
V.yeniurunler=()=>{const f=UI.yu,l=yuListe(),c=calc(),sec=yuSecili(l),ks=new Set(sec);
  const kat=[...new Set(vals('products').map(p=>p.cat||'Diğer'))].sort((a,b)=>a.localeCompare(b,'tr')),sup=[...new Set(vals('products').map(p=>String(p.sup||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
  const stokT=l.reduce((s,{p})=>s+(U(p)==='m'?0:Math.max(0,c.st[p.id]||0)),0),degK=ADMIN?l.reduce((s,{p})=>{const k=S.costs&&S.costs[p.id];const ck=k&&Number.isInteger(k.costK)?k.costK:0;return s+(U(p)==='m'?Math.round(ck*Math.max(0,c.st[p.id]||0)/100):ck*Math.max(0,c.st[p.id]||0))},0):0;
  const eks=l.filter(({p})=>yuEksik(p).length).length,don=[['0','Bugün'],['1','Dün'],['7','7 gün'],['30','30 gün'],['90','90 gün'],['hep','Tümü'],['ara','Tarih aralığı']];
  const gr=new Map();for(const x of l){const g=yuGun(x.t);if(!gr.has(g))gr.set(g,[]);gr.get(g).push(x)}
  const sat=({p})=>{const e=yuEksik(p),fo=photo(p.id),st=c.st[p.id]??0,ck=ADMIN&&S.costs&&S.costs[p.id]&&S.costs[p.id].costK;
    return `<div class="row"><input type="checkbox" data-yu="${esc(p.id)}" ${ks.has(p.id)?'checked':''} aria-label="Seç">
     <div style="width:48px;height:48px;border-radius:8px;overflow:hidden;background:#efe8da;flex:none">${fo?`<img src="${esc(fo)}" alt="" style="width:100%;height:100%;object-fit:cover">`:''}</div>
     <button type="button" class="m" data-a="prod" data-id="${esc(p.id)}" style="background:none;border:0;padding:0;font:inherit;text-align:left;color:inherit;cursor:pointer"><div class="t">${esc(p.name)}</div>
      <div class="d">${esc([p.color,p.size,p.cat||'',p.marka||'',p.bc||''].filter(Boolean).join(' · '))}${e.length?` · <span style="color:#b3261e">eksik: ${e.join(', ')}</span>`:''}</div></button>
     <div style="text-align:right;flex:none"><div class="t">${p.priceK>0?TL(p.priceK)+(U(p)==='m'?'/m':''):'<span style="color:#b3261e">Fiyat yok</span>'}</div><div class="d">Stok ${U(p)==='m'?(st/100).toLocaleString('tr-TR')+' m':st}${ck?' · Mal. '+TL(ck):''}</div><button type="button" class="btn s" data-a="prod" data-id="${esc(p.id)}" aria-label="${esc(p.name)} ürününü düzenle" style="margin-top:6px">✏️ Düzenle</button></div></div>`};
  return `<div class="card"><h2>Yeni eklenen ürünler</h2>
   <div class="chips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${don.map(([k,t])=>`<button type="button" class="chip${f.don===k?' on':''}" data-a="yuDon" data-v="${k}" aria-pressed="${f.don===k}">${t}</button>`).join('')}</div>
   ${f.don==='ara'?`<div class="bar" style="gap:8px;flex-wrap:wrap"><label class="field" style="flex:1"><span>Başlangıç</span><input type="date" id="yuBas" value="${esc(f.bas)}"></label><label class="field" style="flex:1"><span>Bitiş</span><input type="date" id="yuBit" value="${esc(f.bit)}"></label></div>`:''}
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">
    <label class="field"><span>Ara</span><input type="search" id="yuQ" value="${esc(f.q)}" placeholder="Ad, barkod, marka"></label>
    <label class="field"><span>Kategori</span><select id="yuKat"><option value="">Tümü</option>${kat.map(k=>`<option ${f.kat===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
    ${sup.length?`<label class="field"><span>Tedarikçi</span><select id="yuSup"><option value="">Tümü</option>${sup.map(k=>`<option ${f.sup===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label>`:''}</div>
   <label class="chk" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="yuEks" ${f.eksik?'checked':''}> Yalnızca eksiği olanlar (fiyat, fotoğraf, kategori, marka)</label>
   <div style="display:flex;gap:16px;flex-wrap:wrap;margin:10px 0"><div><div class="num" style="font-size:24px;font-weight:700">${l.length}</div><div class="muted">ürün</div></div><div><div class="num" style="font-size:24px;font-weight:700">${stokT}</div><div class="muted">adet stok</div></div>${ADMIN?`<div><div class="num" style="font-size:24px;font-weight:700">${TL(degK)}</div><div class="muted">maliyet değeri</div></div>`:''}<div><div class="num" style="font-size:24px;font-weight:700;color:${eks?'#b3261e':'inherit'}">${eks}</div><div class="muted">eksikli</div></div></div>
   ${l.length?`<div class="acts" style="flex-wrap:wrap;gap:6px;position:sticky;top:0;z-index:2;background:var(--card,#fff);padding:6px 0"><label class="chk" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="yuHepsi" ${YU_HEPSI&&!YU_SEC.size?'checked':''}> Tümünü seç</label><span class="muted" id="yuSay">${sec.length} seçili</span>
     <button type="button" class="btn s" data-a="yuEtiket">🧺 Etiket sepetine</button><button type="button" class="btn s" data-a="yuListe">🎨 Renkli liste</button><button type="button" class="btn s" data-a="yuXls">Excel</button>
     ${ADMIN?'<button type="button" class="btn s" data-a="yuKatAta">Kategori ata</button><button type="button" class="btn s" data-a="yuMarkaAta">Marka ata</button>':''}</div>
   ${[...gr.entries()].map(([g,xs])=>`<h3 style="margin:14px 0 6px">${g===yuGun(Date.now())?'Bugün':g===yuGun(Date.now()-864e5)?'Dün':fD(g)} <span class="muted">· ${xs.length} ürün</span></h3><div class="list">${xs.map(sat).join('')}</div>`).join('')}`
   :'<p class="muted" style="margin-top:12px">Bu dönemde eklenen ürün yok. Dönemi genişletin ya da “Tümü”nü seçin.</p>'}</div>`};
const r76=render;render=function(...a){const s=r76.apply(this,a);setTimeout(()=>{const q=$('#yuQ');if(!q||q.dataset.b)return;q.dataset.b=1;
  q.addEventListener('input',()=>{UI.yu.q=q.value;const p=q.selectionStart;render();const n=$('#yuQ');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(e){}}});
  for(const [id,k] of [['yuKat','kat'],['yuSup','sup'],['yuBas','bas'],['yuBit','bit']])$('#'+id)?.addEventListener('change',e=>{UI.yu[k]=e.target.value;render()});
  $('#yuEks')?.addEventListener('change',e=>{UI.yu.eksik=e.target.checked;render()});
  $('#yuHepsi')?.addEventListener('change',e=>{YU_HEPSI=e.target.checked;YU_SEC=new Set();render()});
  document.querySelectorAll('[data-yu]').forEach(i=>i.addEventListener('change',()=>{const id=i.dataset.yu;if(YU_SEC.has(id))YU_SEC.delete(id);else YU_SEC.add(id);const n=$('#yuSay');if(n)n.textContent=yuSecili(yuListe()).length+' seçili'}))},0);return s};
A.yuDon=b=>{UI.yu.don=b.dataset.v;YU_SEC=new Set();YU_HEPSI=true;render()};
const yuSec=()=>{const s=yuSecili(yuListe());if(!s.length)toast('Önce ürün seçin.',1);return s};
A.yuEtiket=()=>{if(typeof SE_IZIN==='function'&&!SE_IZIN())return;const s=yuSec();if(!s.length)return;const a=esAl();esYaz([...a,...s]);toast(s.length+' ürün etiket sepetine eklendi');if(a.length+s.length>=6)esAc()};
A.yuListe=()=>{const s=yuSec();if(!s.length)return;FLR={...FLR_VARS,...FLR,ids:s,q:'',kat:'',marka:'',stok:false,baslik:FLR.baslik||'Yeni Ürünler'};flrKaydet();location.hash='#renkliliste'};
A.yuXls=async()=>{const s=new Set(yuSec());if(!s.size)return;const c=calc(),ps=yuListe().filter(x=>s.has(x.p.id));
  const cols=[{h:'Eklenme',w:12},{h:'Ürün',w:38},{h:'Kategori',w:14},{h:'Marka',w:14},{h:'Renk / desen',w:14},{h:'Beden / ölçü',w:12},{h:'Barkod',w:16},{h:'Satış fiyatı (₺)',w:15,t:'m'},{h:'Stok',w:10}];
  await xlsx('YeniUrunler_'+yuGun(Date.now()),'Yeni ürünler',cols,ps.map(({p,t})=>[fD(yuGun(t)),p.name,p.cat||'',p.marka||'',p.color||'',p.size||'',p.bc||'',p.priceK>0?p.priceK:'',U(p)==='m'?(c.st[p.id]||0)/100:(c.st[p.id]||0)]))};
async function yuToplu(alan,baslik){if(!ADMIN)return;const s=yuSec();if(!s.length)return;
  sheet(baslik,`<p>${s.length} ürüne yazılacak.</p><label class="field"><span>${alan==='cat'?'Kategori':'Marka'}</span><input name="v" required maxlength="40" list="yuDl"></label><datalist id="yuDl">${[...new Set(vals('products').map(p=>String(p[alan]||'').trim()).filter(Boolean))].map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`,'Uygula',async f=>{const v=String(f.v||'').trim().slice(0,40);if(!v)return false;
    for(const id of s){const p=S.products[id];if(!p||String(p[alan]||'')===v)continue;const x={...clone(p),[alan]:v};delete x.id;await put('products',id,x)}
    audit(alan==='cat'?'Yeni ürünlere toplu kategori':'Yeni ürünlere toplu marka',v+' · '+s.length+' ürün');toast(s.length+' ürün güncellendi');setTimeout(render,0);return true})}
A.yuKatAta=()=>yuToplu('cat','Kategori ata');A.yuMarkaAta=()=>yuToplu('marka','Marka ata');
/* Renkli listede seçili ürünler (ids) süzgeci */
const yuFlr=flrUrunler;flrUrunler=function(){const ids=Array.isArray(FLR.ids)&&FLR.ids.length?new Set(FLR.ids):null;const l=yuFlr();if(!ids)return l;const sz=FLR;if(sz.q||sz.kat||sz.marka)return l.filter(p=>ids.has(p.id));return vals('products').filter(p=>ids.has(p.id)&&(p.priceK||0)>0).sort((a,b)=>String(a.name).localeCompare(String(b.name),'tr',{numeric:true}))};
const yuRl=V.renkliliste;V.renkliliste=()=>{const h=yuRl();if(!(Array.isArray(FLR.ids)&&FLR.ids.length))return h;return h.replace('<p class="muted" id="flrSay">',`<p style="background:#f4efe6;padding:8px 10px;border-radius:8px">Yeni eklenenlerden seçilen ${FLR.ids.length} ürün listeleniyor. <button type="button" class="lnk" data-a="yuIdsTemizle">Tüm ürünlere dön</button></p><p class="muted" id="flrSay">`)};
A.yuIdsTemizle=()=>{delete FLR.ids;flrKaydet();render()};
/* Ürünler ekranına kısayol */
const yuU=V.urunler;V.urunler=()=>{const h=yuU();const n=vals('products').filter(p=>{const t=yuZaman(p);return t&&Date.now()-t<7*864e5}).length;return h.replace('<div class="bar">',`<div class="bar"><a class="btn" href="#yeniurunler">🆕 Yeni eklenenler${n?' ('+n+')':''}</a>`)};
