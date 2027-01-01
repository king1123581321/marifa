/* ================= Modül 49 — Yapay zekâ satış deneyimi · Paket 3: Çevrimdışı görsel araçlar =================
   1) Çevrimdışı OCR (Tesseract, tr+eng) fatura/irsaliye okuma: sonuç doğrudan yazılmaz → güven ve kuruş/cm doğrulama tablosu → mevcut "Faturayı kontrol et" onayı.
   2) Kumaş stüdyosunda "Yapay zekâ ile otomatik temizle" (U²-Netp, onnxruntime-web, cihazda): ilerleme, önce/sonra, geri al.
   Kitaplıklar web/vendor altında (scripts/vendor.js indirir; dış CDN yok) ve YALNIZCA kullanılınca yüklenir. Önek: OCR*, ARK*. Hiçbir görsel dışarı gönderilmez. */
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Yapay/.test(n)),it=['ai_gorsel','Çevrimdışı OCR ve arka plan kaldırma','a:ocrOku,arkAI'];if(g){g[1].push(it);FEATS.push({k:it[0],n:it[1],g:g[0],...featSpec(it[2])})}}
const GRS_ACIK=()=>typeof ffOn!=='function'||ffOn('ai_gorsel');
const VAR_MI={};async function varMi(yol){if(yol in VAR_MI)return VAR_MI[yol];try{const r=await fetch(yol,{method:'HEAD',cache:'no-store'});VAR_MI[yol]=r.ok}catch(e){VAR_MI[yol]=false}return VAR_MI[yol]}
const PAKET_YOK='Çevrimdışı paket bu kurulumda yok (web/vendor). Bilgisayar/sunucu sürümünde “node scripts/vendor.js” ile indirilir; telefon uygulamasında bulunmaz. Bu arada yapay zekâ ile okuma ya da elle giriş kullanılabilir.';
const ILR=(id,etiket)=>`<div id="${id}" style="margin:10px 0"><div class="muted" style="font-size:13px" id="${id}T" aria-live="polite">${esc(etiket)}</div><div role="progressbar" aria-label="${esc(etiket)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="${id}B" style="height:8px;border-radius:4px;background:var(--fill);overflow:hidden;margin-top:6px"><span style="display:block;height:100%;width:0;background:var(--blue);transition:width .2s"></span></div></div>`;
function ilerle(id,yuzde,metin){const b=$('#'+id+'B'),t=$('#'+id+'T');if(b){b.setAttribute('aria-valuenow',Math.round(yuzde));b.firstElementChild.style.width=Math.max(0,Math.min(100,yuzde))+'%'}if(t&&metin)t.textContent=metin}

/* ================= 1) Çevrimdışı OCR ================= */
let OCR_T=null;
async function ocrMotor(id){if(window.Tesseract&&OCR_T)return OCR_T;await loadScript('vendor/tesseract/tesseract.min.js');
  OCR_T=await Tesseract.createWorker(['tur','eng'],1,{workerPath:'vendor/tesseract/worker.min.js',corePath:'vendor/tesseract/',langPath:'vendor/tesseract/lang',gzip:true,workerBlobURL:false,cacheMethod:'none',
    logger:m=>{if(m&&m.status)ilerle(id,(m.progress||0)*100,{'loading tesseract core':'OCR motoru yükleniyor…','initializing tesseract':'Hazırlanıyor…','loading language traineddata':'Türkçe ve İngilizce dil verisi yükleniyor…','initializing api':'Hazırlanıyor…','recognizing text':'Metin okunuyor…'}[m.status]||m.status)}});return OCR_T}
function ocrSatirlar(d){if(Array.isArray(d.lines)&&d.lines.length)return d.lines.map(l=>({text:l.text,conf:l.confidence}));const out=[];
  for(const b of d.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[])out.push({text:l.text,conf:l.confidence});
  return out.length?out:String(d.text||'').split('\n').map(t=>({text:t,conf:d.confidence||0}))}
const fatSay35=fatSayfalar;fatSayfalar=function(...a){const r=fatSay35.apply(this,a);try{const b=$('#ocrOku');if(b)b.disabled=!FAT.sayfa.length}catch(e){}return r};
const inv35=A.invoice;A.invoice=async()=>{if(!FAT_ON())return;const ocr=GRS_ACIK()&&await varMi('vendor/tesseract/tesseract.min.js');
  if(!fatAI()){if(!ocr)return toast('Yapay zekâ bağlı değil ve çevrimdışı OCR paketi yok. '+PAKET_YOK,1);
    fatKapa();const d=document.createElement('div');d.id='fatDlg';d.innerHTML=`<style>${OKU_CSS.replace(/#okuDlg/g,'#fatDlg')}#fatDlg .bx{max-width:560px}</style><div class="bx" role="dialog" aria-modal="true" aria-label="Fatura ya da irsaliyeden ürün ekle"><h2>📄 Fatura / irsaliyeden ekle<button type="button" data-a="fatKapat" aria-label="Kapat">×</button></h2>
      <div class="acts" style="margin:12px 0"><label class="btn s" style="cursor:pointer">🖥 Dosya seç<input id="fatDosya" type="file" accept="image/*,.xlsx,.xls,.csv,.ods,application/pdf" multiple hidden></label></div><div id="fatL" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px"></div></div>`;
    d.addEventListener('click',e=>{if(e.target===d)fatKapa()});document.body.appendChild(d)}
  else await inv35();
  const bx=$('#fatDlg .bx');if(!bx||!ocr)return;
  bx.insertAdjacentHTML('beforeend',`<button type="button" class="btn${fatAI()?'':' p'}" id="ocrOku" data-a="ocrOku" style="width:100%;margin-top:8px" ${FAT.sayfa.length?'':'disabled'}>🔤 Çevrimdışı OCR ile oku (internetsiz)</button><p class="muted" style="font-size:13px;margin:6px 0 0">Çevrimdışı OCR bu bilgisayarda çalışır, görsel dışarı gitmez. Net, düz çekilmiş sayfalarda iyi sonuç verir; her satır güven puanıyla gösterilir.</p>`);fatSayfalar()};
A.ocrOku=async b=>{if(!FAT.sayfa.length)return;b.disabled=true;const bx=$('#fatDlg .bx');bx&&bx.insertAdjacentHTML('beforeend',ILR('ocrI','OCR motoru yükleniyor…'));
  try{const w=await ocrMotor('ocrI'),tum=[];for(let i=0;i<FAT.sayfa.length;i++){ilerle('ocrI',0,`Sayfa ${i+1}/${FAT.sayfa.length} okunuyor…`);const {data}=await w.recognize(FAT.sayfa[i].url,{},{text:true,blocks:true});tum.push(...ocrSatirlar(data))}
    const r=OCR_AYRIS.ayristir(tum);if(!r.lines.length){toast('Sayfada ürün satırı bulunamadı. Daha net çekin ya da yapay zekâ ile okuyun.',1);b.disabled=false;$('#ocrI')?.remove();return}
    fatKapa();ocrOnizle(r)}
  catch(e){toast('Çevrimdışı OCR çalışmadı: '+(e.message||e)+'. '+PAKET_YOK,1);b.disabled=false;$('#ocrI')?.remove()}};
let OCR_R=null;
function ocrOnizle(r){OCR_R=r;r.lines.forEach(l=>{if(l.sec==null)l.sec=l.guven>=60});const sum=r.lines.filter(l=>l.sec).reduce((a,l)=>a+Math.round(l.lineTotal*100),0);
  const roz=g=>UX.rozet('%'+g,g>=80?'ok':g>=60?'uyari':'kotu'),birim=l=>l.unit==='ADET'?String(l.qty).replace('.',',')+' adet':fq(Math.round(l.qty*100),'m')+' ('+Math.round(l.qty*100)+' cm)';
  sheet('OCR sonucu · kontrol',`<p class="muted" style="margin-top:0">${esc(r.supplier.name||'Tedarikçi okunamadı')}${r.supplier.taxNo?' · VKN '+esc(r.supplier.taxNo):''}${r.documentNo?' · '+esc(r.documentNo):''}${r.date?' · '+esc(fD(r.date)):''}</p>
   <p class="muted" style="font-size:13px">Henüz hiçbir şey kaydedilmedi. Güveni düşük (%60 altı) satırlar işaretsiz gelir. Sonraki adımda ürün eşleştirme ve son onay vardır.</p>
   <div style="overflow-x:auto" tabindex="0" role="region" aria-label="OCR satırları"><table class="tcTab"><thead><tr><th><span class="sr-only">Seç</span></th><th>Ürün</th><th>Miktar</th><th class="r">Birim</th><th class="r">Tutar</th><th>Güven</th><th>Doğrulama</th></tr></thead><tbody>
   ${r.lines.map((l,i)=>`<tr style="${l.sec?'':'opacity:.55'}"><td><input type="checkbox" data-ocr="${i}" ${l.sec?'checked':''} aria-label="${esc(l.description)} satırını kullan"></td><td>${esc(l.description)}${l.barcode?'<div class="muted" style="font-size:12px">'+esc(l.barcode)+'</div>':''}</td><td style="white-space:nowrap">${esc(birim(l))}</td><td class="r">${TL(Math.round(l.unitPrice*100))}</td><td class="r">${TL(Math.round(l.lineTotal*100))}</td><td>${roz(l.guven)}</td><td>${l.tutarli?UX.rozet('Tutuyor','ok'):UX.rozet('Kontrol edin','uyari')}${l.not?'<div class="muted" style="font-size:12px">'+esc(l.not)+'</div>':''}</td></tr>`).join('')}</tbody></table></div>
   <div class="tsTop"><div>Seçili satır toplamı<b>${TL(sum)}</b></div><div>Faturada ara toplam<b>${r.totals.net?TL(r.totals.net):'—'}</b></div><div>Fark<b style="color:${r.totals.net&&Math.abs(sum-r.totals.net)>100?'var(--red)':'inherit'}">${r.totals.net?TL(sum-r.totals.net):'—'}</b></div></div>`,
   'Kontrol ettim → ürün eşleştirme',async()=>{const ls=OCR_R.lines.filter(l=>l.sec);if(!ls.length)return toast('En az bir satır seçin.',1);
    INV=normInv({...OCR_R,lines:ls,totals:{net:OCR_R.totals.net/100,vat:OCR_R.totals.vat/100,gross:OCR_R.totals.gross/100}});INV.kaynak='ocr';audit('Çevrimdışı OCR ile fatura okundu',(OCR_R.supplier.name||'')+' · '+ls.length+' satır');setTimeout(()=>reviewInvoice(),50);return true})}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.ocr!=null&&OCR_R){OCR_R.lines[+t.dataset.ocr].sec=t.checked;ocrOnizle(OCR_R)}});

/* ================= 2) Kumaş stüdyosu: yapay zekâ ile arka plan kaldırma (U²-Netp) ================= */
let ARK_S=null;
async function arkOturum(id){if(ARK_S)return ARK_S;await loadScript('vendor/ort/ort.wasm.min.js');if(!window.ort)throw new Error('onnxruntime yüklenemedi');
  ort.env.wasm.wasmPaths=new URL('vendor/ort/',location.href).href;ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
  ilerle(id,2,'Model indiriliyor (yaklaşık 4,5 MB, yalnızca ilk sefer)…');const r=await fetch('vendor/modeller/u2netp.onnx');if(!r.ok)throw new Error('model dosyası yok');
  const top=+r.headers.get('content-length')||4574861,rd=r.body.getReader(),ps=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;ps.push(value);n+=value.length;ilerle(id,5+n/top*60,'Model indiriliyor… %'+Math.round(n/top*100))}
  const buf=new Uint8Array(n);let o=0;for(const p of ps){buf.set(p,o);o+=p.length}
  ilerle(id,70,'Model hazırlanıyor…');ARK_S=await ort.InferenceSession.create(buf,{executionProviders:['wasm'],graphOptimizationLevel:'all'});return ARK_S}
async function arkCalistir(id){const s=await arkOturum(id),src=FST.bmp,W=src.width,H=src.height,N=320;ilerle(id,78,'Arka plan ayrıştırılıyor…');
  const c=cvs(N,N),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,N,N);const px=x.getImageData(0,0,N,N).data,f=new Float32Array(3*N*N),ort_m=[0.485,0.456,0.406],sd=[0.229,0.224,0.225];
  let mx=0;for(let i=0;i<N*N;i++)for(let k=0;k<3;k++){const v=px[i*4+k]/255;if(v>mx)mx=v}mx=mx||1;
  for(let i=0;i<N*N;i++)for(let k=0;k<3;k++)f[k*N*N+i]=(px[i*4+k]/255/mx-ort_m[k])/sd[k];
  const out=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',f,[1,3,N,N])}),m=out[s.outputNames[0]].data;let a=Infinity,b=-Infinity;for(const v of m){if(v<a)a=v;if(v>b)b=v}
  ilerle(id,92,'Görsel hazırlanıyor…');const mk=cvs(N,N),mx2=mk.getContext('2d'),md=mx2.createImageData(N,N);for(let i=0;i<N*N;i++){md.data[i*4+3]=Math.round((m[i]-a)/((b-a)||1)*255)}mx2.putImageData(md,0,0);
  const sk=Math.min(1,1600/Math.max(W,H)),w=Math.round(W*sk),h=Math.round(H*sk),o=cvs(w,h),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);g.globalCompositeOperation='destination-in';g.drawImage(mk,0,0,w,h);g.globalCompositeOperation='source-over';
  ilerle(id,100,'Tamam');return o}
let ARK_GERI=-1;
const fstC49=fstCompute;fstCompute=async function(...a){const r=await fstC49.apply(this,a);if(FST.aiCutAktif&&FST.aiCut)FST.out.cut=FST.aiCut;return r};
const fstD49=fstDraw;fstDraw=function(...a){const r=fstD49.apply(this,a);try{if(!GRS_ACIK())return r;const acts=$('#shB .acts');if(acts&&!$('#arkBtn'))acts.insertAdjacentHTML('afterbegin',`<button type="button" class="btn p" id="arkBtn" data-a="arkAI">${FST.aiCutAktif?'✓ Yapay zekâ ile temizlendi':'✨ Yapay zekâ ile otomatik temizle'}</button>`)}catch(e){}return r};
A.arkAI=async b=>{if(!(await varMi('vendor/modeller/u2netp.onnx'))||!(await varMi('vendor/ort/ort.wasm.min.js')))return toast(PAKET_YOK+' Elle seçim araçları (kumaşa dokunma, hassasiyet) kullanılabilir.',1);
  if(FST.aiCutAktif){FST.mode='cut';return fstDraw()}b.disabled=true;b.insertAdjacentHTML('afterend',ILR('arkI','Hazırlanıyor…'));
  try{const o=await arkCalistir('arkI');ksKaydet();ARK_GERI=KS_GEC.length;FST.aiCut=o;FST.aiCutAktif=true;FST.out.cut=o;FST.mode='cut';
    const bl=await new Promise(r=>o.toBlob(r,'image/png'));if(bl&&bl.size>2*1048576)toast('Temizlenmiş görsel büyük ('+(bl.size/1048576).toFixed(1).replace('.',',')+' MB); kaydederken küçültülür.',1);else toast('Arka plan kaldırıldı · beğenmezseniz Geri al');
    fstDraw()}catch(e){toast('Otomatik temizleme yapılamadı: '+(e.message||e)+'. Elle seçim araçlarını kullanabilirsiniz.',1);$('#arkI')?.remove();b.disabled=false}};
const ksGeri49=A.ksGeri;A.ksGeri=async(...a)=>{if(FST.aiCutAktif&&KS_GEC.length===ARK_GERI){FST.aiCutAktif=false;FST.aiCut=null;ARK_GERI=-1}return ksGeri49(...a)};
const fab49=fabStudio;fabStudio=async function(...a){FST.aiCut=null;FST.aiCutAktif=false;ARK_GERI=-1;return fab49.apply(this,a)};
