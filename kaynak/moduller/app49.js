/* ================= Modül 66 — Fotoğraf stüdyosu (yalnızca sahip/yönetici; yerel/bulut sunucu) =================
   - Yapay zekâ anahtarları kartı (yalnızca sahip): Anthropic ve Google Gemini; veri/anahtarlar.json (600), maskeli gösterilir.
   - Stüdyo: ürün fotoğrafı (mevcut ya da yeni seçilen yüksek çözünürlüklü fotoğraf) Gemini görüntü modeline gider:
     "Yüksek kaliteye çevir" (ayrıntı korunur) ve "5 açı oluştur" (ön, sol 45°, sağ 45°, yan/arka, yakın çekim ayrıntı).
   - Sonuçlar önizlenir; seçilenler ONAYLANINCA galeri/<pid> (yalnızca sunucuda) kaydedilir, uygulamadaki küçük fotoğraf (photos/<pid>)
     iyileştirilmiş sürümle güncellenir. Site yüksek çözünürlüklü ana fotoğrafı ve açıları gösterir, "yapay zekâ ile oluşturulmuştur" notuyla.
   - claude.ai sayfasında kullanılamaz (sayfa dış yapay zekâ servisine bağlanamaz). Önek: ST*. */
const ST={pid:'',kaynak:'',sonuc:{ana:'',acilar:[]},sec:new Set(),is:false,ilerle:'',hata:''};
const ST_ACI=['Ön','Sol 45°','Sağ 45°','Yan / arka','Ayrıntı'];
async function stJpeg(src,max,q){const b=src instanceof Blob?src:await urlBlob(src),im=await createImageBitmap(b),s=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}
const stIn=document.createElement('input');stIn.type='file';stIn.accept='image/*';stIn.hidden=true;document.body.appendChild(stIn);
stIn.addEventListener('change',async()=>{const f=stIn.files[0];stIn.value='';if(!f)return;try{ST.kaynak=await stJpeg(f,2048,.92);stCiz()}catch(e){toast('Fotoğraf okunamadı.',1)}});
async function stUret(is,aci){return (await window.MARIFA_LOCAL.call('/api/studyo/uret',{pid:ST.pid,img:ST.sonuc.ana||ST.kaynak,is,aci})).img}
A.stAc=async b=>{if(!ADMIN)return;const pid=b.dataset.id,p=S.products[pid];if(!p)return;
  if(!ONL())return toast('Fotoğraf stüdyosu bilgisayardaki ya da sunucudaki MARİFA’da çalışır (bu görünüm dış yapay zekâ servisine bağlanamaz).',1);
  let d={};try{d=await window.MARIFA_LOCAL.call('/api/studyo/durum')}catch(e){}
  if(!d.hazir)return toast(ROLE==='owner'?'Önce Ayarlar › Yapay Zekâ › Google Gemini anahtarını girin.':'Mağaza sahibinin Google Gemini anahtarını girmesi gerekiyor.',1);
  closeSheet();Object.assign(ST,{pid,kaynak:photo(pid)||'',sonuc:{ana:'',acilar:[]},sec:new Set(),is:false,ilerle:'',hata:''});
  try{const g=await window.MARIFA_LOCAL.call('/api/studyo/galeri?pid='+encodeURIComponent(pid));ST.galeri=g&&(g.ana||(g.acilar||[]).length)?g:null}catch(e){ST.galeri=null}
  sheet('Fotoğraf stüdyosu',stGovde());sheetKind='studyo'};
function stCiz(){if(sheetKind==='studyo'&&$('#shB'))$('#shB').innerHTML=stGovde()}
function stGovde(){const p=S.products[ST.pid];if(!p)return '';const r=ST.sonuc,var_=!!(r.ana||r.acilar.length);
  const kutu=(src,k,ad)=>`<button type="button" class="stK" data-a="stSec" data-k="${k}" aria-pressed="${ST.sec.has(k)}" aria-label="${esc(ad)} seç"><img src="${src}" alt=""><span>${esc(ad)}</span></button>`;
  return `<p class="muted" style="margin-top:0">${esc(p.name)} · yapay zekâ ürünü değiştirmeden fotoğrafı iyileştirir ve farklı açılardan yeni fotoğraflar oluşturur. Sonuçları kaydetmeden önce dikkatle kontrol edin; ürünle birebir uyuşmayanı seçmeyin.</p>
   <div class="stKaynak">${ST.kaynak?`<img src="${ST.kaynak}" alt="Kaynak fotoğraf">`:'<div class="ftKucuk">🖼</div>'}<div><div style="font-weight:600">Kaynak fotoğraf</div><div class="muted" style="font-size:13px">${ST.kaynak?'Daha iyi sonuç için ürünü düz zeminde, gün ışığında çekip yeni fotoğraf seçin.':'Önce bir fotoğraf seçin.'}</div><div class="acts" style="margin-top:6px"><button type="button" class="btn s" data-a="stYeni" ${ST.is?'disabled':''}>Yeni fotoğraf seç</button></div></div></div>
   ${ST.galeri&&!var_?`<p class="muted" style="font-size:13px">Bu ürünün kayıtlı galerisi var (${ST.galeri.ana?'yüksek kalite ana fotoğraf, ':''}${(ST.galeri.acilar||[]).length} açı). Yeniden üretip kaydederseniz yenisiyle değişir. <button type="button" class="btn s d" data-a="stGalSil">Galeriyi sil</button></p>`:''}
   <div class="acts" style="margin:12px 0"><button type="button" class="btn p" data-a="stBasla" data-v="hepsi" ${ST.is||!ST.kaynak?'disabled':''}>✨ İyileştir + 5 açı</button><button type="button" class="btn" data-a="stBasla" data-v="iyi" ${ST.is||!ST.kaynak?'disabled':''}>Sadece iyileştir</button><button type="button" class="btn" data-a="stBasla" data-v="aci" ${ST.is||!ST.kaynak?'disabled':''}>Sadece 5 açı</button></div>
   ${ST.ilerle?`<p style="font-weight:600">${esc(ST.ilerle)}</p>`:''}${ST.hata?`<p style="color:var(--red)">${esc(ST.hata)}</p>`:''}
   ${var_?`<div class="stIzg">${r.ana?kutu(r.ana,'ana','Yüksek kalite'):''}${r.acilar.map((s,i)=>s?kutu(s,'a'+i,ST_ACI[i]):'').join('')}</div>
   <p class="muted" style="font-size:12.5px">Seçili olanlar kaydedilir: yüksek kalite fotoğraf ürünün ana fotoğrafı olur, açılar internet sitesinde ürün galerisinde görünür (sitede “bazı görseller yapay zekâ ile oluşturulmuştur” notu çıkar).</p>
   <div class="acts"><button type="button" class="btn p" data-a="stKaydet" ${ST.is||!ST.sec.size?'disabled':''}>Seçilenleri kaydet (${ST.sec.size})</button></div>`:''}`}
(()=>{const st=document.createElement('style');st.textContent=`.stKaynak{display:flex;gap:12px;align-items:center}.stKaynak img{width:84px;height:84px;object-fit:cover;border-radius:12px;flex:none}
.stIzg{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}.stK{position:relative;border:3px solid var(--line);border-radius:14px;padding:0;overflow:hidden;background:var(--fill);cursor:pointer;aspect-ratio:1}
.stK[aria-pressed=true]{border-color:var(--blue)}.stK img{width:100%;height:100%;object-fit:cover;display:block}.stK span{position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;padding:2px 8px;border-radius:999px}
.stK[aria-pressed=true]::after{content:"✓";position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:50%;background:var(--blue);color:#fff;display:grid;place-items:center;font-size:14px}`;document.head.appendChild(st)})();
A.stYeni=()=>{stIn.click()};
A.stSec=b=>{const k=b.dataset.k;if(ST.sec.has(k))ST.sec.delete(k);else ST.sec.add(k);stCiz()};
A.stBasla=async b=>{if(ST.is||!ST.kaynak)return;const v=b.dataset.v;ST.is=true;ST.hata='';ST.sonuc={ana:'',acilar:[]};ST.sec=new Set();
  const isler=[...(v!=='aci'?[['iyilestir',0]]:[]),...(v!=='iyi'?[0,1,2,3,4].map(i=>['aci',i]):[])];let bit=0,hata=0;
  const yaz=()=>{ST.ilerle=`Üretiliyor ${bit}/${isler.length}… (fotoğraf başına 20–60 sn)`;stCiz()};yaz();
  const tek=async([is,i])=>{for(let d=0;d<3;d++){try{const img=await stUret(is,i),j=await stJpeg(img,is==='iyilestir'?2048:1600,.9);
        if(is==='iyilestir'){ST.sonuc.ana=j;ST.sec.add('ana')}else{ST.sonuc.acilar[i]=j;ST.sec.add('a'+i)}return}
      catch(e){if(d===2){hata++;ST.hata='Bazı fotoğraflar üretilemedi: '+(e.message||e)}else await new Promise(r=>setTimeout(r,/çok sık/i.test(e.message||'')?30e3:3e3))}}};
  try{if(isler[0][0]==='iyilestir'){await tek(isler[0]);bit++;yaz()} // açılar iyileştirilmiş fotoğraftan üretilir
    const kalan=isler.filter(x=>x[0]==='aci');const isci=async()=>{while(kalan.length){await tek(kalan.shift());bit++;yaz()}};await Promise.all([isci(),isci()])}
  finally{ST.is=false;ST.ilerle=hata?'':'Hazır. Beğendiklerinizi seçip kaydedin.';stCiz()}};
A.stKaydet=async()=>{const p=S.products[ST.pid];if(!ADMIN||!p||!ST.sec.size)return;
  const ana=ST.sec.has('ana')?ST.sonuc.ana:undefined,acilar=ST.sonuc.acilar.map((s,i)=>s&&ST.sec.has('a'+i)?s:'').filter(Boolean);
  if(!(await ask(`${p.name}: ${ana?'yüksek kalite ana fotoğraf':''}${ana&&acilar.length?' ve ':''}${acilar.length?acilar.length+' açı fotoğrafı':''} kaydedilsin mi? Sitede yapay zekâ notuyla görünür.`,'Kaydet')))return;
  ST.is=true;ST.ilerle='Kaydediliyor…';stCiz();
  try{await window.MARIFA_LOCAL.call('/api/studyo/galeri',{pid:ST.pid,...(ana?{ana}:{}),acilar});
    if(ana){const k=await stJpeg(ana,520,.8);if(okImg(k))await put('photos',ST.pid,{img:k,at:nowISO(),kaynak:'studyo'})}
    toast('Fotoğraflar kaydedildi'+(p.web?' · internet sitesinde de güncellendi':''));closeSheet()}
  catch(e){ST.hata='Kaydedilemedi: '+(e.message||e)}finally{ST.is=false;ST.ilerle='';stCiz()}};
A.stGalSil=async()=>{const p=S.products[ST.pid];if(!p||!(await ask(p.name+' galerisi (yüksek kalite ve açı fotoğrafları) silinsin mi? Uygulamadaki küçük fotoğraf kalır.','Galeriyi sil',1)))return;
  try{await window.MARIFA_LOCAL.call('/api/studyo/galeri',{pid:ST.pid,sil:true});ST.galeri=null;toast('Galeri silindi');stCiz()}catch(e){toast('Silinemedi: '+(e.message||e),1)}};
/* Ürün kartında ve Fotoğraf ekranında düğme */
const ps66=prodSheet;prodSheet=function(id,...r){const x=ps66(id,...r);try{if(id&&S.products[id]&&ADMIN){const a=$('#shB .acts')||$('#shB');a.insertAdjacentHTML('beforeend',`<button type="button" class="btn s" data-a="stAc" data-id="${esc(id)}">✨ Fotoğraf stüdyosu</button>`)}}catch(e){}return x};
UI.ftSek=UI.ftSek||'eksik';
const foto66=V.fotolar;V.fotolar=()=>{if(!ADMIN||UI.ftSek!=='studyo')return foto66().replace('</div>\n   <div class="card"',`<button type="button" data-a="ftSek" data-v="studyo" aria-pressed="false">✨ Stüdyo</button></div>\n   <div class="card"`);
  const h=foto66().replace('aria-pressed="true">Fotoğrafı eksik','aria-pressed="false">Fotoğrafı eksik').replace('</div>\n   <div class="card"',`<button type="button" data-a="ftSek" data-v="studyo" aria-pressed="true">✨ Stüdyo</button></div>\n   <div class="card"`);
  const i=h.lastIndexOf('<div class="card"');const xs=vals('products').filter(p=>p.name&&!p.svc&&photo(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  return h.slice(0,i)+`<div class="card" style="margin-top:0"><p class="muted" style="margin-top:0">Fotoğrafı olan ürünleri yapay zekâyla yüksek kaliteye çevirin ve 5 farklı açıdan fotoğraf oluşturun.${ONL()?'':' <b>Bu özellik bilgisayardaki ya da sunucudaki MARİFA’da çalışır.</b>'}</p>${xs.map(p=>`<div class="ftSat"><div class="ust"><img src="${photo(p.id)}" alt="" style="width:56px;height:56px;border-radius:12px;object-fit:cover;flex:none"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc([pvar(p),p.cat].filter(Boolean).join(' · '))}</div></div><button type="button" class="btn s" data-a="stAc" data-id="${esc(p.id)}">✨ Stüdyo</button></div></div>`).join('')||'<p class="empty">Fotoğrafı olan ürün yok.</p>'}</div>`};
/* Ayarlar › Yapay Zekâ: anahtarlar (yalnızca sahip; yalnızca sunucuya bağlı sürümde) */
const ayar66=V.ayarlar;V.ayarlar=()=>{const h=ayar66();if(!ONL()||ROLE!=='owner')return h;
  setTimeout(()=>{const k=$('#anahtarKart');if(k&&!k.dataset.y){k.dataset.y='1';A.akYukle()}},60);
  return h+`<div class="card" style="margin-top:16px" id="anahtarKart"><h2>Yapay zekâ anahtarları</h2><p class="muted" style="margin-top:0">Anahtarlar bu bilgisayarda/sunucuda şifreli dosyada saklanır, yalnızca son 4 hanesi görünür. Anahtarı sohbete, mesaja ya da e-postaya yazmayın.</p>
   <label class="field"><span>Yapay zekâ sağlayıcısı (fatura okuma, asistanlar, piyasa fiyatı, fotoğraf bulma)</span><select id="akSag"><option value="">Otomatik (anahtarı olan)</option><option value="anthropic">Anthropic · Claude</option><option value="gemini">Google · Gemini</option></select></label>
   <label class="field"><span>Anthropic anahtarı (sk-ant- ile başlar)</span><input id="akAnt" autocomplete="off" placeholder="sk-ant-…"></label>
   <label class="field"><span>Google Gemini anahtarı (fotoğraf stüdyosu; sağlayıcı Gemini ise diğer işler de)</span><input id="akGem" autocomplete="off" placeholder="Google AI Studio anahtarı"></label>
   <details style="margin:6px 0"><summary class="muted" style="cursor:pointer">Gelişmiş: Gemini metin modeli</summary><label class="field"><span>Model adı (boş bırakılırsa gemini-3.5-flash)</span><input id="akGemM" autocomplete="off" placeholder="gemini-3.5-flash"></label></details>
   <div class="acts"><button type="button" class="btn p" data-a="akKaydet">Kaydet</button><button type="button" class="btn s" data-a="akYukle">Durumu göster</button><button type="button" class="btn s d" data-a="akSil" data-k="anthropic">Anthropic anahtarını sil</button><button type="button" class="btn s d" data-a="akSil" data-k="gemini">Gemini anahtarını sil</button></div><p class="muted" id="akDurum" style="font-size:13px"></p></div>`};
A.akYukle=async()=>{try{const d=await window.MARIFA_LOCAL.call('/api/anahtar');$('#akAnt').value=d.anthropicKey||'';$('#akGem').value=d.geminiKey||'';$('#akSag').value=d.saglayici||'';$('#akGemM').value=d.geminiTextModel||'';
  $('#akDurum').textContent=`Kullanılan: ${d.etkin==='gemini'?'Google Gemini':d.etkin==='anthropic'?'Anthropic Claude':'yok (anahtar girin)'} · Anthropic: ${d.anthropicKey?'kayıtlı':'yok'}${d.anthropicDosyada?' (ayar dosyasında)':''} · Gemini: ${d.geminiKey?'kayıtlı':'yok'}`}catch(e){toast('Okunamadı: '+(e.message||e),1)}};
A.akSil=async b=>{const k=b.dataset.k;if(!(await ask((k==='gemini'?'Gemini':'Anthropic')+' anahtarı silinsin mi?','Anahtarı sil',1)))return;try{await window.MARIFA_LOCAL.call('/api/anahtar',{[k==='gemini'?'geminiSil':'anthropicSil']:true});FT_SUN=null;PZ_SUN=null;toast('Anahtar silindi');A.akYukle()}catch(e){toast('Silinemedi: '+(e.message||e),1)}};

A.akKaydet=async()=>{const a=$('#akAnt').value.trim(),g=$('#akGem').value.trim(),sag=$('#akSag').value,gm=$('#akGemM').value.trim();
  if(a&&!/^•/.test(a)&&!/^sk-ant-/.test(a))return toast('Anthropic anahtarı “sk-ant-” ile başlar. Google anahtarını Gemini kutusuna yazın.',1);
  if(g&&!/^•/.test(g)&&/^sk-ant-/.test(g))return toast('Bu bir Anthropic anahtarı; Anthropic kutusuna yazın.',1);
  try{await window.MARIFA_LOCAL.call('/api/anahtar',{...(a&&!/^•/.test(a)?{anthropicKey:a}:{}),...(g&&!/^•/.test(g)?{geminiKey:g}:{}),saglayici:sag,geminiTextModel:gm});FT_SUN=null;PZ_SUN=null;toast('Anahtarlar kaydedildi');A.akYukle()}catch(e){toast('Kaydedilemedi: '+(e.message||e),1)}};
