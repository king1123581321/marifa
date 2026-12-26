/* ================= Modül 52 — A4 fiş (perakende ve toptan) =================
   Satış fişini A4 kâğıda verir: yazıcı penceresi (Windows uygulaması / tarayıcı) ya da PDF indirme (claude.ai sayfası, telefon).
   Toptan satışta: sipariş ekranında "A4 satış fişi", faturalandırınca isteğe bağlı otomatik açılır; teslim eden/alan imza alanı.
   Maliyet/kâr yazılmaz. Terzi ve müşteri ekranı görmez. Tutar kuruş; metre ürün cm → fq() ile gösterilir. Önek: A4*. */
const A4_ACIK=()=>!['tailor','screen'].includes(ROLE);
const A4_AYAR=()=>({toptanOto:true,perakendeOto:false,...(SET().a4fis||{})});
/** Belge modeli → {baslik,no,tarih,sol,sag,kolon,satirlar,toplam,not,imza} */
function a4Perakende(id){const o=S.orders[id];if(!o)return null;const c=S.customers[o.cid],odeme=o.type==='inst'?`Taksitli · ${(o.inst||[]).length} taksit`:o.type==='card'?'Kart':o.type==='cash'?'Nakit':String(o.type||'');
  const top=[['Ara toplam',(o.lines||[]).reduce((t,l)=>t+lineAmt(l),0)]];if(o.discK)top.push(['İndirim',-o.discK]);top.push(['TOPLAM',o.totalK,1]);if(o.type==='inst'){if(o.downK)top.push(['Peşinat',o.downK]);}
  return {baslik:'Satış fişi',no:o.no||id,tarih:o.date,sol:c&&!c.anon?[c.name,ROLE!=='tailor'&&c.phone?'Tel: '+c.phone:'',c.addr||''].filter(Boolean):['Perakende müşteri'],sag:['Ödeme: '+odeme,o.seller?'Satıcı: '+o.seller:''].filter(Boolean),
    kolon:['Ürün','Miktar','Birim fiyat','Tutar'],satirlar:(o.lines||[]).map(l=>[String(l.name||'')+(l.var?' ('+l.var+')':''),fq(l.qty,l.u),TL(l.priceK)+(l.u==='m'?' /m':''),TL(lineAmt(l))]),
    toplam:top,not:o.type==='inst'?(o.inst||[]).map(i=>`${i.no}. taksit ${fD(i.due)} · ${TL(i.amt)}`).join('   '):'',imza:o.type==='inst'}}
function a4Toptan(id){const w=S.wh_orders[id];if(!w)return null;const f=S.firms[w.firmId]||{},sevk=(w.sevkler||[]).map(s=>s.no).filter(Boolean);
  const top=[['Ara toplam',w.subK||0]];if(w.discK)top.push(['İskonto',-w.discK]);top.push(['KDV',w.kdvK||0],['GENEL TOPLAM',w.totalK||0,1]);
  return {baslik:w.faturaNo?'Toptan satış fişi':'Toptan sipariş fişi',no:w.faturaNo||w.no,tarih:w.faturaTarih||w.tarih,sol:[f.name||'',f.addr||'',f.vkn?'VKN: '+f.vkn+(f.vd?' · '+f.vd:''):'',f.phone?'Tel: '+f.phone:''].filter(Boolean),
    sag:['Sipariş: '+(w.no||''),sevk.length?'İrsaliye: '+sevk.join(', '):'',w.vadeTarihi?'Vade: '+fD(w.vadeTarihi):'',w.kdvDahil?'Fiyatlar KDV dahil':'Fiyatlar KDV hariç'].filter(Boolean),
    kolon:['Ürün','Miktar','Birim fiyat','KDV','Tutar'],satirlar:(w.lines||[]).map(l=>[String(l.name||'')+(l.var?' ('+l.var+')':'')+(l.bc?' · '+l.bc:''),fq(l.qty,l.u),TL(l.unitK||0)+(l.u==='m'?' /m':''),'%'+(l.kdv||0),TL(l.lineK||0)]),
    toplam:top,not:w.not||'',imza:true}}
/** Yazıcı penceresi için HTML (A4) */
function a4Html(m){const s=SET(),sag=m.kolon.map((_,i)=>i>0);
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(m.baslik+' '+m.no)}</title><style>@page{size:A4;margin:14mm}body{font:12.5px/1.45 -apple-system,Segoe UI,Arial,sans-serif;color:#111;margin:0}
  .u{display:flex;justify-content:space-between;gap:20px;margin-bottom:12px}.k{border:1px solid #999;border-radius:6px;padding:8px 10px;flex:1}h1{font-size:20px;margin:0}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border-bottom:1px solid #ccc;padding:5px 4px;text-align:left;vertical-align:top}th{background:#f2f2f2}.r{text-align:right;white-space:nowrap}.t td{font-weight:700;border-top:2px solid #111;font-size:14px}tr{page-break-inside:avoid}.imza{display:flex;justify-content:space-between;margin-top:48px}.imza div{width:40%;border-top:1px solid #111;padding-top:4px;text-align:center}</style></head><body>
  <div class="u"><div><b style="font-size:16px">${esc(s.name||'MARİFA')}</b><br>${esc(s.address||'')}${s.phone?'<br>Tel: '+esc(s.phone):''}${s.vkn?'<br>VKN: '+esc(s.vkn):''}</div><div style="text-align:right"><h1>${esc(m.baslik)}</h1>No: ${esc(m.no)}<br>Tarih: ${esc(fD(m.tarih||today()))}</div></div>
  <div class="u"><div class="k">${m.sol.map(esc).join('<br>')}</div><div class="k">${m.sag.map(esc).join('<br>')}</div></div>
  <table><thead><tr>${m.kolon.map((k,i)=>`<th${sag[i]?' class="r"':''}>${esc(k)}</th>`).join('')}</tr></thead><tbody>${m.satirlar.map(r=>`<tr>${r.map((x,i)=>`<td${sag[i]?' class="r"':''}>${esc(x)}</td>`).join('')}</tr>`).join('')}
  ${m.toplam.map(([e,k,b])=>`<tr${b?' class="t"':''}><td colspan="${m.kolon.length-1}" class="r">${esc(e)}</td><td class="r">${k<0?'−'+TL(-k):TL(k)}</td></tr>`).join('')}</tbody></table>
  ${m.not?`<p style="margin-top:12px">${esc(m.not)}</p>`:''}${m.imza?'<div class="imza"><div>Teslim eden</div><div>Teslim alan</div></div>':''}
  <p style="margin-top:24px;color:#666;font-size:11px">Bu belge bilgi fişidir; mali değeri yoktur.</p></body></html>`}
function a4Yazdir(m){const f=document.createElement('iframe');f.style.cssText='position:fixed;width:0;height:0;border:0';f.title=m.baslik;f.srcdoc=a4Html(m);
  f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('Yazıcı penceresi açılamadı; PDF indirin.',1)}setTimeout(()=>f.remove(),60000)};document.body.appendChild(f)}
/** Aynı belgeyi A4 sayfalara çizer (150 dpi) — PDF için; Türkçe harfler cihaz yazı tipiyle çizildiği için bozulmaz */
function a4Sayfalar(m){const W=1240,H=1754,P=82,F='-apple-system,"Segoe UI",Arial,sans-serif',s=SET(),out=[];let c,x,y;
  const yeni=()=>{c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';x.textBaseline='top';y=P;out.push(c)};
  const yaz=(t,px,X,opt={})=>{x.font=`${opt.b?'700 ':''}${px}px ${F}`;x.fillStyle=opt.renk||'#111';x.textAlign=opt.sag?'right':'left';let tt=String(t);if(opt.max)while(tt.length>1&&x.measureText(tt).width>opt.max)tt=tt.slice(0,-2)+'…';x.fillText(tt,X,y);x.textAlign='left'};
  const kut=(ls,X,w)=>{const h=16+ls.length*30;x.strokeStyle='#999';x.lineWidth=2;x.strokeRect(X,y,w,h);const y0=y;y+=10;ls.forEach(l=>{yaz(l,26,X+14,{max:w-28});y+=30});y=y0;return h};
  yeni();yaz(s.name||'MARİFA',34,P,{b:1});yaz(m.baslik,40,W-P,{b:1,sag:1});y+=46;const y1=y;[s.address,s.phone?'Tel: '+s.phone:'',s.vkn?'VKN: '+s.vkn:''].filter(Boolean).forEach(t=>{yaz(t,24,P,{max:640});y+=30});
  y=y1;yaz('No: '+m.no,26,W-P,{sag:1});y+=32;yaz('Tarih: '+fD(m.tarih||today()),26,W-P,{sag:1});y=Math.max(y+40,y1+100);
  const kw=(W-2*P-30)/2,h=Math.max(kut(m.sol,P,kw),kut(m.sag,P+kw+30,kw));y+=h+24;
  const n=m.kolon.length,gen=n===5?[0.46,0.14,0.16,0.08,0.16]:[0.52,0.14,0.17,0.17],xs=[];let acc=P;gen.forEach(g=>{xs.push(acc);acc+=g*(W-2*P)});
  const sutX=i=>i===0?xs[0]+6:xs[i]+gen[i]*(W-2*P)-6;
  const baslik=()=>{x.fillStyle='#f2f2f2';x.fillRect(P,y,W-2*P,44);y+=9;m.kolon.forEach((k,i)=>yaz(k,24,sutX(i),{b:1,sag:i>0}));y+=44};baslik();
  for(const r of m.satirlar){if(y>H-P-120){yeni();baslik()}r.forEach((v,i)=>yaz(v,24,sutX(i),{sag:i>0,max:gen[i]*(W-2*P)-12}));y+=36;x.strokeStyle='#ccc';x.lineWidth=1;x.beginPath();x.moveTo(P,y-4);x.lineTo(W-P,y-4);x.stroke()}
  if(y>H-P-60-m.toplam.length*40)yeni();y+=8;
  for(const [e,k,b] of m.toplam){if(b){x.strokeStyle='#111';x.lineWidth=3;x.beginPath();x.moveTo(W/2,y);x.lineTo(W-P,y);x.stroke();y+=8}yaz(e,b?30:24,xs[n-1]-(b?90:20),{b,sag:1});yaz(k<0?'−'+TL(-k):TL(k),b?30:24,W-P-6,{b,sag:1});y+=b?44:36}
  if(m.not){y+=12;const ks=String(m.not).match(/.{1,95}(\s|$)/g)||[];for(const k of ks){if(y>H-P-40)yeni();yaz(k.trim(),22,P);y+=30}}
  if(m.imza){if(y>H-P-160)yeni();y=Math.max(y+90,y);x.strokeStyle='#111';x.lineWidth=2;[[P,'Teslim eden'],[W-P-420,'Teslim alan']].forEach(([X,t])=>{x.beginPath();x.moveTo(X,y);x.lineTo(X+420,y);x.stroke();y+=8;yaz(t,22,X+210-x.measureText(t).width/2);y-=8});y+=50}
  out.forEach((cv,i)=>{const g=cv.getContext('2d');g.font=`18px ${F}`;g.fillStyle='#666';g.textBaseline='bottom';g.fillText('Bu belge bilgi fişidir; mali değeri yoktur.',P,H-40);g.textAlign='right';g.fillText((i+1)+' / '+out.length,W-P,H-40)});
  return out}
async function a4Pdf(m){try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'});a4Sayfalar(m).forEach((c,i)=>{if(i)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',0,0,210,297)});
  const ad=(m.baslik+' '+m.no).replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü -]+/g,' ').replace(/\s+/g,' ').trim()+'.pdf',data=new Uint8Array(pdf.output('arraybuffer'));
  if(typeof saveOk==='function'&&DL){if(await saveOk(ad,data))toast('PDF kaydedildi')}else{const u=URL.createObjectURL(new Blob([data],{type:'application/pdf'})),a=document.createElement('a');a.href=u;a.download=ad;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}}
/** Seçim: telefonda/claude.ai sayfasında PDF öne çıkar; bilgisayarda yazıcı */
function a4Cikar(m){if(!m)return;const tel=/iPhone|iPad|Android/i.test(navigator.userAgent),claudeSayfa=!!(window.claude&&window.claude.use)&&!window.MARIFA_LOCAL;
  if(!tel&&!claudeSayfa)return a4Yazdir(m); // Windows uygulaması / mağaza tarayıcısı: doğrudan yazıcı penceresi
  sheet('A4 fiş · '+m.no,`<p class="muted" style="margin-top:0">${esc(m.baslik)} · ${m.satirlar.length} kalem · ${TL(m.toplam[m.toplam.length-1][1])}</p><div style="display:grid;gap:8px"><button type="button" class="btn p" data-a="a4PdfB">⬇ PDF indir (A4)</button><button type="button" class="btn" data-a="a4YazB">🖨 Yazıcıya gönder</button></div><p class="muted" style="font-size:13px">Telefondan yazdırmak için PDF'i açıp Paylaş › Yazdır'ı (AirPrint) kullanabilirsiniz.</p>`,'',null);A4_M=m}
let A4_M=null;A.a4PdfB=b=>{if(!A4_M)return;b.disabled=true;a4Pdf(A4_M).finally(()=>{b.disabled=false})};A.a4YazB=()=>{if(A4_M)a4Yazdir(A4_M)};
A.a4Fis=b=>{if(!A4_ACIK())return;const id=b.dataset.id;a4Cikar(b.dataset.t==='wh'?a4Toptan(id):a4Perakende(id))};

/* ---------- Düğmeler ---------- */
const a4Btn=(id,t,l)=>`<button type="button" class="btn" data-a="a4Fis" data-id="${esc(id)}" data-t="${t}">📄 ${l||'A4 fiş'}</button>`;
const rc52=receipt;receipt=function(id,o,...r){const x=rc52.call(this,id,o,...r);try{if(A4_ACIK()){const a=$('#shB .acts');if(a&&!$('#shB [data-a=a4Fis]'))a.insertAdjacentHTML('beforeend',a4Btn(id,'o'));if(A4_AYAR().perakendeOto)setTimeout(()=>a4Cikar(a4Perakende(id)),400)}}catch(e){}return x};
const os52=orderSheet;orderSheet=function(id,...r){const x=os52.call(this,id,...r);try{if(A4_ACIK()&&S.orders[id]&&!$('#shB [data-a=a4Fis]')){const b=$('#shB');b&&b.insertAdjacentHTML('beforeend',`<div class="acts" style="margin-top:10px">${a4Btn(id,'o')}</div>`)}}catch(e){}return x};
const tsGor52=tsGor;tsGor=function(id,...r){const x=tsGor52.call(this,id,...r);try{const w=S.wh_orders[id];if(A4_ACIK()&&w&&w.durum!=='iptal'){const y=$('#shB [data-a=tsBilgiYaz]');if(y&&!$('#shB [data-a=a4Fis]'))y.insertAdjacentHTML('beforebegin',a4Btn(id,'wh',w.faturaNo?'A4 satış fişi':'A4 sipariş fişi'))}}catch(e){}return x};
// Faturalandırınca A4 fiş (Ayarlar'dan kapatılabilir)
const a4Put=put;put=async function(c,id,o,...r){const once=c==='wh_orders'&&S.wh_orders[id]?S.wh_orders[id].durum:null,res=await a4Put.call(this,c,id,o,...r);
  try{if(c==='wh_orders'&&o&&o.durum==='faturalandi'&&once&&once!=='faturalandi'&&A4_ACIK()&&A4_AYAR().toptanOto)setTimeout(()=>a4Cikar(a4Toptan(id)),700)}catch(e){}return res};
/* ---------- Ayarlar ---------- */
const ayar52=V.ayarlar;V.ayarlar=()=>{const h=ayar52();if(!ADMIN)return h;const a=A4_AYAR();
  return h+`<div class="card" style="margin-top:16px" id="a4Kart"><h2>A4 fiş</h2><p class="muted">Satış ve toptan satış fişini A4 kâğıda yazdırır ya da PDF olarak indirir. Maliyet ve kâr yazılmaz.</p>
   <label class="chk"><input type="checkbox" data-a4a="toptanOto" ${a.toptanOto?'checked':''}> Toptan satış faturalandırılınca A4 fişi aç</label>
   <label class="chk"><input type="checkbox" data-a4a="perakendeOto" ${a.perakendeOto?'checked':''}> Perakende satıştan sonra A4 fişi aç</label></div>`};
document.addEventListener('change',async e=>{const k=e.target.dataset&&e.target.dataset.a4a;if(!k||!ADMIN)return;await put('settings','main',{...clone(SET()),a4fis:{...A4_AYAR(),[k]:e.target.checked}});audit('A4 fiş ayarı',k+': '+(e.target.checked?'açık':'kapalı'));toast('Kaydedildi')});
