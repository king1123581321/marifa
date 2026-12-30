/* ================= Modül 71 — Marka logoları (etiketler için) =================
   Ürünler › Marka logoları (#markalogo). Herkes görür; logo yükleme/kaldırma ve ürünlere marka atama yalnızca sahip/yönetici.
   Logo dosyası kullanıcının yüklediği resimdir (program logo çizmez): `media/mlogo-<marka>` PNG, en büyük kenar 900 px.
   Markalar ürünlerin `marka` alanından toplanır; yeni marka yazılıp logo yüklenebilir.
   Toplu atama: adında aranan sözcük geçen ürünlere marka yazılır (yalnızca boş olanlara ya da hepsine), denetim kaydına yazılır.
   Etiketlerde kullanımı: tek etiket penceresinde "Logoyu kullan", etiket sepetinde "Marka logosu" (cihazda hatırlanır). */
R.markalogo='Marka logoları';
BL_EK.push({r:'markalogo',t:'Marka logoları',d:'Etiketlerde marka adı yerine logo: yükle, değiştir, ürünlere marka ata'});
BL_BOLUM.push(['markalogo','Marka logoları','urun',1]);
UI.mlQ=UI.mlQ||'';let ML_HEDEF='',ML_ATA='';
function mlListe(){const m=new Map();
  for(const p of vals('products')){const k=String(p.marka||'').trim();if(!k)continue;const s=seSlug(k);if(!s)continue;const o=m.get(s)||{ad:k,n:0};o.n++;m.set(s,o)}
  for(const [id,r] of Object.entries(S.media||{})){if(!id.startsWith('mlogo-')||!r||!r.img)continue;const s=id.slice(6);if(!m.has(s))m.set(s,{ad:r.marka||s,n:0})}
  return [...m.entries()].map(([s,o])=>({s,...o,logo:S.media&&S.media['mlogo-'+s]&&S.media['mlogo-'+s].img})).sort((a,b)=>b.n-a.n||a.ad.localeCompare(b.ad,'tr'))}
V.markalogo=()=>{const l=mlListe();const q=UI.mlQ.toLocaleLowerCase('tr');const g=q?l.filter(x=>x.ad.toLocaleLowerCase('tr').includes(q)):l;
  return `<div class="card"><h2>Marka logoları</h2><p class="muted">Logo yüklenen markalarda etiketin üstünde marka adı yerine logo basılır (renkli etiketler, 6'lı etiketler, termal etiket). Saydam PNG en iyi sonucu verir.</p>
   ${ADMIN?`<div class="bar" style="gap:8px;flex-wrap:wrap"><input id="mlYeni" placeholder="Yeni marka adı (ör. Özdilek)" style="flex:1;min-width:180px"><button type="button" class="btn p" data-a="mlYeniLogo">Logo yükle</button></div>`:'<p class="muted">Logo yalnızca yönetici yükleyebilir.</p>'}
   <label class="field" style="margin-top:10px"><span>Ara</span><input id="mlAra" type="search" value="${esc(UI.mlQ)}" placeholder="Marka adı"></label>
   <div class="list" id="mlList">${g.length?g.map(x=>`<div class="row"><div style="width:96px;height:48px;display:flex;align-items:center;justify-content:center;background:#f4efe6;border-radius:8px;flex:none">${x.logo?`<img src="${esc(x.logo)}" alt="${esc(x.ad)} logosu" style="max-width:88px;max-height:40px">`:'<span class="muted" style="font-size:12px">logo yok</span>'}</div>
      <div class="m"><div class="t">${esc(x.ad)}</div><div class="d">${x.n} ürün</div></div>
      ${ADMIN?`<div class="bar" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn s" data-a="mlYukle" data-s="${esc(x.s)}" data-ad="${esc(x.ad)}">${x.logo?'Değiştir':'Logo yükle'}</button>${x.logo?`<button type="button" class="btn s d" data-a="mlSil" data-s="${esc(x.s)}" data-ad="${esc(x.ad)}">Kaldır</button>`:''}<button type="button" class="btn s" data-a="mlAta" data-ad="${esc(x.ad)}">Ürünlere ata</button></div>`:''}</div>`).join(''):'<p class="muted">Henüz marka yok. Ürünün sepet etiketinde "Marka" alanına yazdığınız markalar burada görünür; yukarıdan yeni marka da ekleyebilirsiniz.</p>'}</div>
   <input type="file" id="mlIn" accept="image/png,image/webp,image/jpeg,image/svg+xml" hidden></div>`};
const r71=render;render=function(...a){const s=r71.apply(this,a);setTimeout(()=>{const ar=$('#mlAra');if(ar&&!ar.dataset.b){ar.dataset.b=1;ar.addEventListener('input',()=>{UI.mlQ=ar.value;const p=ar.selectionStart;render();const n=$('#mlAra');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(e){}}})}
  const fi=$('#mlIn');if(fi&&!fi.dataset.b){fi.dataset.b=1;fi.addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!ADMIN||!ML_HEDEF)return;
    try{const img=await seLogoHazirla(f);const s=seSlug(ML_HEDEF);await put('media','mlogo-'+s,{img,marka:ML_HEDEF,at:nowISO()});audit('Marka logosu yüklendi',ML_HEDEF);toast('Logo kaydedildi');render()}catch(x){toast(x&&x.message==='büyük'?'Dosya 3 MB’tan büyük.':'Logo işlenemedi.',1)}})}},0);return s};
A.mlYukle=b=>{if(!ADMIN)return;ML_HEDEF=b.dataset.ad;$('#mlIn')?.click()};
A.mlYeniLogo=()=>{if(!ADMIN)return;const v=String($('#mlYeni')?.value||'').trim().slice(0,40);if(!v||!seSlug(v))return toast('Önce marka adını yazın.',1);ML_HEDEF=v;$('#mlIn')?.click()};
A.mlSil=async b=>{if(!ADMIN)return;if(!await ask(`${b.dataset.ad} logosu kaldırılsın mı? Etiketlerde yeniden marka adı yazılır.`,'Kaldır',1))return;await del('media','mlogo-'+b.dataset.s);audit('Marka logosu kaldırıldı',b.dataset.ad);toast('Logo kaldırıldı');render()};
A.mlAta=b=>{if(!ADMIN)return;const ad=b.dataset.ad;ML_ATA=ad;
  sheet('Ürünlere marka ata',`<p>Adında aradığınız sözcük geçen ürünlere <b>${esc(ad)}</b> markası yazılır.</p>
   <label class="field"><span>Ürün adında geçen</span><input id="mlAtaQ" value="${esc(ad)}"></label>
   <label class="chk" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="mlAtaHep"> Başka markası olanları da değiştir</label>
   <p class="muted" id="mlAtaN"></p>
   <div class="acts"><button type="button" class="btn p" data-a="mlAtaOk">Ata</button></div>`);
  const say=()=>{const r=mlAtaAday();const e=$('#mlAtaN');if(e)e.textContent=r.length+' ürün değişecek'+(r.length?': '+r.slice(0,4).map(p=>p.name).join(', ')+(r.length>4?' …':''):'')};
  setTimeout(()=>{$('#mlAtaQ')?.addEventListener('input',say);$('#mlAtaHep')?.addEventListener('change',say);say()},0)};
function mlAtaAday(){const q=String($('#mlAtaQ')?.value||'').trim().toLocaleLowerCase('tr'),hep=$('#mlAtaHep')?.checked;if(q.length<2)return [];const ad=ML_ATA;
  return vals('products').filter(p=>String(p.name||'').toLocaleLowerCase('tr').includes(q)&&String(p.marka||'').trim()!==ad&&(hep||!String(p.marka||'').trim()))}
A.mlAtaOk=async()=>{if(!ADMIN||!ML_ATA)return;const ad=ML_ATA,r=mlAtaAday();if(!r.length)return toast('Değişecek ürün yok.',1);
  if(!await ask(`${r.length} ürüne ${ad} markası yazılsın mı?`,'Ata'))return;
  for(const p of r){const x={...clone(p),marka:ad};delete x.id;await put('products',p.id,x)}
  audit('Ürünlere marka atandı',ad+' · '+r.length+' ürün');closeSheet();toast(r.length+' ürüne marka yazıldı');render()};
A.closeSheet=A.closeSheet||(()=>closeSheet());
