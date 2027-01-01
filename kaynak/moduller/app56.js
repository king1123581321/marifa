/* ================= Modül 73 — Kategorileri otomatik ayır =================
   Ürünler › Kategorileri ayır (#kategoriayir). Yalnızca sahip/yönetici.
   - Ürün adına bakarak kategori önerir (internet/yapay zekâ gerekmez): önce mağazanın kendi kuralları
     (`settings.main.katKurallar` [{k:'alez',c:'Alez'}]), sonra hazır ev tekstili/züccaciye/bebe sözlüğü.
   - Öneri mağazada zaten olan bir kategoriye benziyorsa (büyük/küçük harf, ç/c gibi farklar) onun adı kullanılır.
   - Hiçbir şey kendiliğinden değişmez: liste gösterilir, seçilenler onayla yazılır, denetim kaydına tek satır düşer.
   - Metre ürünlerde kumaş/perde önerisi öncelikli. */
R.kategoriayir='Kategorileri ayır';
BL_EK.push({r:'kategoriayir',t:'Kategorileri ayır',d:'Ürün adından kategori öner, onayla toplu yaz'});
BL_BOLUM.push(['kategoriayir','Kategorileri ayır','urun',1]);
const KA_SOZLUK=[
  ['Alez',['alez','sıvı geçirmez']],['Yastık Kılıfı',['yastık kılıf','yastik kilif']],['Kırlent',['kırlent','kirlent','minder']],
  ['Nevresim Takımı',['nevresim']],['Yatak Örtüsü',['yatak örtü','yatak ortu','bedspread']],['Pike',['pike']],['Çarşaf',['çarşaf','carsaf','lastikli']],
  ['Yorgan',['yorgan']],['Yastık',['yastık','yastik']],['Battaniye',['battaniye','polar','welsoft','koltuk şal']],['Uyku Seti',['uyku seti']],
  ['Bornoz',['bornoz']],['Havlu',['havlu','el yüz','plaj']],['Banyo',['banyo paspas','klozet','duş perde','banyo seti']],
  ['Perde',['perde','tül','stor','fon perde','zebra','korniş','kornis']],['Masa Örtüsü',['masa örtü','masa ortu','runner','amerikan servis','peçete']],
  ['Halı & Paspas',['halı','hali','kilim','paspas']],['Koltuk Örtüsü',['koltuk örtü','koltuk ortu','kanepe örtü','çekyat']],['Yatak',['yatak','baza']],
  ['Bebek Giyim',['zıbın','zibin','body','tulum','hastane çıkış','patik','önlük','mama önlüğü','bebek takım','bebe','bebek']],
  ['Çeyiz Seti',['çeyiz','ceyiz']],
  ['Züccaciye',['tabak','bardak','fincan','kase','tencere','tava','çaydanlık','caydanlik','kupa','sürahi','surahi','çatal','kaşık','bıçak','saklama kab','termos','servis','kavanoz','cezve','demlik','yemek takım','kahvaltı takım','çay takım','kek kalıb','fırın kab']],
  ['Dekorasyon',['vazo','mum','çerçeve','cerceve','saat','ayna','biblo','tablo']]];
const kaNorm=s=>String(s||'').toLocaleLowerCase('tr').replace(/[çc]/g,'c').replace(/[ğg]/g,'g').replace(/[ıi]/g,'i').replace(/[öo]/g,'o').replace(/[şs]/g,'s').replace(/[üu]/g,'u').replace(/[^a-z0-9]+/g,' ').trim();
const kaKurallar=()=>(Array.isArray(SET().katKurallar)?SET().katKurallar:[]).filter(r=>r&&r.k&&r.c);
function kaMevcut(){const m=new Map();for(const p of vals('products')){const c=String(p.cat||'').trim();if(c&&c!=='Diğer')m.set(kaNorm(c),c)}return m}
function kaOner(p,mev){const ad=kaNorm(p.name+' '+(p.marka||''));const eslestir=c=>mev.get(kaNorm(c))||[...mev.entries()].find(([k])=>k===kaNorm(c)+'lar'||k===kaNorm(c)+'ler'||kaNorm(c)===k+'lar'||kaNorm(c)===k+'ler')?.[1]||c;
  for(const r of kaKurallar())if(ad.includes(kaNorm(r.k)))return {c:eslestir(r.c),n:'kural'};
  if(U(p)==='m'){if(/perde|tul|fon|stor/.test(ad))return {c:eslestir('Perde'),n:'sözlük'};return {c:eslestir('Kumaş'),n:'metre ürün'}}
  for(const [c,ks] of KA_SOZLUK)if(ks.some(k=>ad.includes(kaNorm(k))))return {c:eslestir(c),n:'sözlük'};
  return null}
UI.kaHep=!!UI.kaHep;let KA_SEC={};
function kaListe(){const mev=kaMevcut();return vals('products').filter(p=>!p.arsiv&&(UI.kaHep||!String(p.cat||'').trim()||p.cat==='Diğer')).map(p=>({p,o:kaOner(p,mev)})).filter(x=>x.o&&x.o.c!==String(x.p.cat||'')).sort((a,b)=>a.o.c.localeCompare(b.o.c,'tr')||String(a.p.name).localeCompare(String(b.p.name),'tr'))}
V.kategoriayir=()=>{if(!ADMIN)return '<div class="card"><p>Kategorileri yalnızca sahip/yönetici değiştirir.</p></div>';
  const l=kaListe(),bos=vals('products').filter(p=>!p.arsiv&&(!String(p.cat||'').trim()||p.cat==='Diğer')).length,kat=[...new Set([...kaMevcut().values(),...l.map(x=>x.o.c)])].sort((a,b)=>a.localeCompare(b,'tr'));
  for(const x of l)if(!(x.p.id in KA_SEC))KA_SEC[x.p.id]=x.o.c;
  const gr={};for(const x of l)(gr[x.o.c]=gr[x.o.c]||[]).push(x);
  return `<div class="card"><h2>Kategorileri ayır</h2><p class="muted">Ürün adına bakarak kategori önerilir. Kontrol edin, istemediklerinizin işaretini kaldırın, sonra “Seçilenleri uygula”ya basın. ${bos} ürünün kategorisi boş ya da “Diğer”.</p>
   <label class="chk" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="kaHep" ${UI.kaHep?'checked':''}> Kategorisi olan ürünleri de yeniden öner</label>
   <details style="margin:8px 0"><summary>Kendi kurallarım (${kaKurallar().length})</summary><p class="muted">Ürün adında bu sözcük geçerse bu kategoriye koy. Hazır sözlükten önce uygulanır.</p>
    <div class="list">${kaKurallar().map((r,i)=>`<div class="row"><div class="m"><div class="t">“${esc(r.k)}” → ${esc(r.c)}</div></div><button type="button" class="btn s d" data-a="kaKuralSil" data-i="${i}">Sil</button></div>`).join('')||'<p class="muted">Henüz kural yok.</p>'}</div>
    <div class="bar" style="gap:8px;flex-wrap:wrap"><input id="kaK" placeholder="Sözcük (ör. alez)" style="flex:1;min-width:120px"><input id="kaC" placeholder="Kategori (ör. Alez)" list="kaKatL" style="flex:1;min-width:120px"><button type="button" class="btn s" data-a="kaKuralEkle">Kural ekle</button></div></details>
   <datalist id="kaKatL">${kat.map(k=>`<option value="${esc(k)}">`).join('')}</datalist>
   ${l.length?`<div class="bar" style="gap:8px;flex-wrap:wrap;margin:8px 0"><button type="button" class="btn s" data-a="kaHepsi" data-v="1">Tümünü seç</button><button type="button" class="btn s" data-a="kaHepsi" data-v="0">Hiçbirini seçme</button></div>
   ${Object.entries(gr).map(([c,xs])=>`<h3 style="margin:14px 0 6px">${esc(c)} <span class="muted">(${xs.length})</span></h3><div class="list">${xs.map(({p,o})=>`<div class="row"><input type="checkbox" data-ka-sec="${esc(p.id)}" ${KA_SEC[p.id]?'checked':''} aria-label="Seç">
     <div class="m"><div class="t">${esc(p.name)}</div><div class="d">Şimdi: ${esc(p.cat||'—')} · ${esc(o.n)}</div></div>
     <input data-ka-c="${esc(p.id)}" value="${esc(KA_SEC[p.id]||o.c)}" list="kaKatL" style="max-width:170px"></div>`).join('')}</div>`).join('')}
   <div class="acts" style="position:sticky;bottom:0;background:var(--card,#fff);padding:10px 0"><button type="button" class="btn p" data-a="kaUygula">Seçilenleri uygula</button></div>`
   :'<p class="muted" style="margin-top:12px">Önerilecek ürün yok. Kendi kurallarınızı ekleyebilir ya da “Kategorisi olan ürünleri de yeniden öner”i açabilirsiniz.</p>'}</div>`};
const r73=render;render=function(...a){const s=r73.apply(this,a);setTimeout(()=>{const h=$('#kaHep');if(!h||h.dataset.b)return;h.dataset.b=1;
  h.addEventListener('change',e=>{UI.kaHep=e.target.checked;KA_SEC={};render()});
  document.querySelectorAll('[data-ka-sec]').forEach(i=>i.addEventListener('change',()=>{const id=i.dataset.kaSec;KA_SEC[id]=i.checked?(document.querySelector(`[data-ka-c="${CSS.escape(id)}"]`)?.value||'').trim()||'':''}));
  document.querySelectorAll('[data-ka-c]').forEach(i=>i.addEventListener('input',()=>{const id=i.dataset.kaC;if(document.querySelector(`[data-ka-sec="${CSS.escape(id)}"]`)?.checked)KA_SEC[id]=i.value.trim()}))},0);return s};
A.kaHepsi=b=>{document.querySelectorAll('[data-ka-sec]').forEach(i=>{i.checked=b.dataset.v==='1';const id=i.dataset.kaSec;KA_SEC[id]=i.checked?(document.querySelector(`[data-ka-c="${CSS.escape(id)}"]`)?.value||'').trim():''})};
A.kaUygula=async()=>{if(!ADMIN)return;const ps=S.products||{};const ds=Object.entries(KA_SEC).filter(([id,c])=>c&&ps[id]&&String(ps[id].cat||'')!==c).map(([id,c])=>[id,String(c).trim().slice(0,40)]).filter(([,c])=>c);
  if(!ds.length)return toast('Değişecek ürün seçilmedi.',1);
  if(!await ask(`${ds.length} ürünün kategorisi değiştirilsin mi?`,'Uygula'))return;
  for(const [id,c] of ds){const x={...clone(ps[id]),cat:c};delete x.id;await put('products',id,x)}
  const say={};ds.forEach(([,c])=>say[c]=(say[c]||0)+1);
  audit('Kategoriler toplu atandı',ds.length+' ürün · '+Object.entries(say).map(([c,n])=>c+' '+n).join(', '));KA_SEC={};toast(ds.length+' ürün ayrıldı');render()};
A.kaKuralEkle=async()=>{if(!ADMIN)return;const k=String($('#kaK')?.value||'').trim().slice(0,30),c=String($('#kaC')?.value||'').trim().slice(0,40);if(k.length<2||!c)return toast('Sözcük ve kategori yazın.',1);
  const l=[...kaKurallar().filter(r=>kaNorm(r.k)!==kaNorm(k)),{k,c}];await put('settings','main',{...clone(SET()),katKurallar:l});audit('Kategori kuralı eklendi','“'+k+'” → '+c);KA_SEC={};render()};
A.kaKuralSil=async b=>{if(!ADMIN)return;const l=kaKurallar();const r=l[+b.dataset.i];if(!r)return;l.splice(+b.dataset.i,1);await put('settings','main',{...clone(SET()),katKurallar:l});audit('Kategori kuralı silindi','“'+r.k+'” → '+r.c);KA_SEC={};render()};
/* Yeni ürün kaydedilirken kategori boşsa öneriyi kendiliğinden yaz (yalnızca boşsa; kullanıcının yazdığına dokunmaz) */
const kaPut=put;put=async function(col,id,d,...r){if(col==='products'&&d&&!String(d.cat||'').trim()&&d.name&&SET().katOto!==false&&!(S.products&&S.products[id])){const o=kaOner(d,kaMevcut());if(o)d={...d,cat:o.c}}return kaPut.call(this,col,id,d,...r)};
