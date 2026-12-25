/* ================= Modül 43 (UX Paket 9): rol bazlı Özet göstergeleri · toplu fiyat önizleme özeti + geçmiş ·
   teklif → kapora → satış akışı · mağaza içi imza (yüksek çözünürlük) · kredi limiti yönetici onayı · cari ekstre paylaşımı =================
   Önekler: OZ*, BP*, TK*, SG*, KL*, CE*. Kâr ve maliyet yalnızca yöneticiye gösterilir; tutarlar kuruş. */

/* ---------- 1) Özet: role göre göstergeler ---------- */
function ozGosterge(){const t=today(),dun=addDays(t,-1),os=vals('orders').filter(o=>o.status!=='cancel'),c=calc();
  const gun=d=>os.filter(o=>o.date===d),tt=x=>x.reduce((a,o)=>a+(o.totalK||0),0),bg=gun(t),dg=gun(dun),ciro=tt(bg),dciro=tt(dg);
  const yon=ciro===dciro?0:ciro>dciro?1:-1,fark=dciro?Math.round((ciro-dciro)*100/dciro):null;
  const ks=[UX.kpi(TL(ciro),'Bugünkü satış · '+bg.length+' fiş',fark!=null?'Düne göre %'+Math.abs(fark):'',fark!=null?yon:0)];
  const krit=vals('products').filter(p=>!p.svc&&(c.st[p.id]??0)<=(p.min||0)).length;
  if(ADMIN){let kar=0,eksik=0;bg.forEach(o=>{const sn=S.costs['o-'+o.id];(o.lines||[]).forEach((l,k)=>{const q=(l.qty||0)-(l.ret||0);if(!q)return;const cs=sn&&sn.c?sn.c[k]:(l.pid?costOf(l.pid):null);if(cs==null){eksik++;return}
      const sat=lineAmt({...l,qty:q}),mal=l.u==='m'?Math.round(cs*q/100):cs*q;kar+=sat-mal})});
    ks.push(UX.kpi(TL(kar),'Bugünkü brüt kâr',eksik?eksik+' satırda maliyet yok':''));
    let gec=0,gn=0;os.filter(o=>o.type==='inst').forEach(o=>(o.inst||[]).forEach(i=>{if(!i.off&&i.paid<i.amt&&i.due<t){gec+=i.amt-i.paid;gn++}}));
    ks.push(UX.kpi(TL(gec),'Gecikmiş taksit',gn?gn+' taksit':''));}
  else{const is=vals('orders').filter(o=>typeof inProd==='function'&&inProd(o)&&o.due===t&&ostage(o)!=='teslim').length;ks.push(UX.kpi(String(is),'Bugün teslim edilecek iş'))}
  if(typeof ONL==='function'&&ONL()){const b=onBekleyen().length;ks.push(UX.kpi(String(b),'Kargo bekleyen online sipariş'))}
  ks.push(UX.kpi(String(krit),'Kritik stoktaki ürün'));
  return `<section aria-label="Günün göstergeleri" style="margin-bottom:16px">${UX.kpiler(ks)}</section>`}
const ozet43=V.ozet;V.ozet=()=>{const h=ozet43();try{return ozGosterge()+h}catch(e){return h}};

/* ---------- 2) Toplu fiyat: önizleme özeti + son değişiklikler (geri alınabilir) ---------- */
const bpSheet43=bpSheet;bpSheet=function(...a){const r=bpSheet43.apply(this,a);try{const b=$('#shB');if(!b||!ADMIN)return r;const rs=bpRows();
  if(rs.length){const ys=rs.map(x=>x.o?Math.round((x.n-x.o)*1000/x.o)/10:0),ort=Math.round(ys.reduce((s,y)=>s+y,0)/ys.length*10)/10,mx=Math.max(...ys),mn=Math.min(...ys),dus=rs.filter(x=>x.n<x.o).length;
    const h3=[...b.querySelectorAll('h3')].find(x=>/Önizleme/.test(x.textContent));
    h3&&h3.insertAdjacentHTML('afterend',`<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px">${UX.rozet('Ortalama '+(ort>0?'+':ort<0?'−':'')+'%'+String(Math.abs(ort)).replace('.',','),'')}${UX.rozet('En çok '+(mx>0?'+':mx<0?'−':'')+'%'+String(Math.abs(mx)).replace('.',','),'')}${mn!==mx?UX.rozet('En az '+(mn>0?'+':mn<0?'−':'')+'%'+String(Math.abs(mn)).replace('.',','),''):''}${dus?UX.rozet(dus+' üründe fiyat düşüyor','uyari'):''}${ys.some(y=>Math.abs(y)>=30)?UX.rozet('%30 üzeri değişim var, kontrol edin','kotu'):''}</div>`)}
  const ls=vals('pricelog').sort((x,y)=>x.at<y.at?1:-1).slice(0,5);
  if(ls.length)b.insertAdjacentHTML('beforeend',`<h3 style="font-size:15px;margin:16px 0 4px">Son toplu değişiklikler</h3><div class="list">${ls.map(l=>`<div class="row"><div class="m"><div class="t">${esc(new Date(l.at).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}))} · ${l.n} ürün</div><div class="d">${esc(l.type==='excel'?'Excel fiyat listesi':(l.filter&&(l.filter.cat||l.filter.kw))||'Tüm ürünler')}${l.type==='pct'&&l.val?' · %'+esc(String(l.val)):''}${l.by?' · '+esc(l.by):''}</div></div>${l.undo?UX.rozet('Geri alındı',''):`<button type="button" class="btn s" data-a="bpUndo" data-id="${esc(l.id)}">Geri al</button>`}</div>`).join('')}</div>`)}catch(e){}return r};

/* ---------- 3) Teklif → Kapora → Satış ---------- */
let TK_QID='';
const putTK=put;put=async function(c,id,o){if(c==='preorders'&&TK_QID&&!S.preorders[id]&&o){o={...o,qid:TK_QID};TK_QID=''}return putTK(c,id,o)};
const tkKapora=qid=>vals('preorders').find(p=>p.qid===qid&&p.st==='wait');
const quoteOut43=quoteOut;quoteOut=function(id){const r=quoteOut43(id);try{const q=S.quotes[id],b=$('#shB');if(!q||!b)return r;const k=tkKapora(id),bitti=q.st==='ok',adim=bitti?3:k?2:1;
  b.insertAdjacentHTML('afterbegin',`<div style="margin-bottom:12px">${UX.adimlar(['Teklif','Kapora','Satış'],adim)}${k?`<p class="muted" style="margin:6px 0 0">Alınan kapora: <b>${TL(k.depK||0)}</b> · satışta düşülür</p>`:''}</div>`);
  const a=b.querySelector('.acts');if(a&&!bitti&&!k)a.insertAdjacentHTML('beforeend',q.cid?`<button type="button" class="btn" data-a="tkKapora" data-id="${esc(id)}">💰 Kapora al</button>`:'<span class="muted" style="font-size:13px">Kapora için teklifte müşteri seçili olmalı.</span>')}catch(e){}return r};
A.tkKapora=b=>{const q=S.quotes[b.dataset.id];if(!q||!q.cid)return;TK_QID=q.id;preSheet(q.cid);setTimeout(()=>{const d=$('#shB [name=desc]');if(d&&!d.value)d.value='Teklif '+(q.no||'')+' · '+TL(q.totK)},0)};
const qtConv43=A.qtConv;A.qtConv=b=>{qtConv43(b);const k=tkKapora(b.dataset.id);if(k){UI.dep={id:k.id,amt:k.depK||0};schedule();toast('Teklif sepete yüklendi · '+TL(k.depK||0)+' kapora satışta düşülecek')}};
const closeTK=closeSheet;closeSheet=function(...a){TK_QID='';return closeTK.apply(this,a)};

/* ---------- 4) Mağaza içi imza: çizgi listesi, yüksek çözünürlük, sabit boyutta dışa aktarım ---------- */
sigPad=function(){const cv=$('#sigC');if(!cv)return;let CZ=[],W=0,H=0,d=1,x=null,down=false;
  const boya=(c,g,w,h)=>{g.clearRect(0,0,w,h);g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle='#111';const k=w/(W||w);
    for(const s of CZ){if(s.length===1){g.beginPath();g.arc(s[0][0]*k,s[0][1]*k,1.3*k,0,7);g.fill();continue}for(let i=1;i<s.length;i++){const [a,b,p]=s[i-1],[c2,e,q]=s[i];g.lineWidth=Math.max(1.2,1.6+2.2*((p+q)/2))*k;g.beginPath();g.moveTo(a*k,b*k);g.lineTo(c2*k,e*k);g.stroke()}}};
  const olc=()=>{const r=cv.getBoundingClientRect();if(!r.width)return;const eW=W;W=r.width;H=r.height;d=Math.min(3,devicePixelRatio||1);if(eW&&eW!==W)CZ=CZ.map(s=>s.map(([a,b,p])=>[a*W/eW,b*W/eW,p]));cv.width=Math.round(W*d);cv.height=Math.round(H*d);x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);boya(cv,x,W,H)};
  olc();const ro=new ResizeObserver(()=>{if(cv.isConnected)olc();else ro.disconnect()});ro.observe(cv);
  const pt=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top,e.pressure&&e.pointerType!=='mouse'?e.pressure:.5]};
  cv.style.touchAction='none';
  cv.onpointerdown=e=>{e.preventDefault();down=true;cv.setPointerCapture(e.pointerId);CZ.push([pt(e)]);SIGN.drawn=true;boya(cv,x,W,H)};
  cv.onpointermove=e=>{if(!down)return;const s=CZ[CZ.length-1];for(const v of (e.getCoalescedEvents?e.getCoalescedEvents():[e]))s.push(pt(v));boya(cv,x,W,H)};
  cv.onpointerup=cv.onpointercancel=()=>{down=false};
  // Dışa aktarım her cihazda 900 px genişlik ve beyaz zemin (Retina ekranlarda dosya büyümez)
  const disa=()=>{const c=document.createElement('canvas');c.width=900;c.height=Math.round(900*H/W)||300;const g=c.getContext('2d');boya(c,g,c.width,c.height);const c2=document.createElement('canvas');c2.width=c.width;c2.height=c.height;const y=c2.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,c2.width,c2.height);y.drawImage(c,0,0);return c2.toDataURL('image/png')};
  SIGN={cv:{toDataURL:()=>disa(),get width(){return cv.width},get height(){return cv.height},getContext:k=>cv.getContext(k)},drawn:false,temizle:()=>{CZ=[];SIGN.drawn=false;boya(cv,x,W,H)},geri:()=>{CZ.pop();SIGN.drawn=!!CZ.length;boya(cv,x,W,H)}};
  const tm=$('#shB [data-a=sigClear]');if(tm&&!$('#sgGeri'))tm.insertAdjacentHTML('beforebegin','<button type="button" class="btn s" id="sgGeri" data-a="sgGeri">Geri al</button> ')};
A.sigClear=()=>{SIGN&&SIGN.temizle&&SIGN.temizle()};A.sgGeri=()=>{SIGN&&SIGN.geri&&SIGN.geri()};

/* ---------- 5) Kredi limiti aşımı: personel için yönetici PIN onayı ---------- */
let KL_ONAY='';const klImza=()=>UI.cid+'|'+UI.cart.map(l=>l.pid+':'+l.qty+':'+l.priceK).join(',')+'|'+UI.down+'|'+UI.disc;
const limitCheck43=limitCheck;limitCheck=function(){const r=limitCheck43();if(r&&r.over&&KL_ONAY&&KL_ONAY===klImza())return null;return r};
const sell43=sell;sell=async function(...a){const r=limitCheck43();
  if(r&&r.over&&!ADMIN&&KL_ONAY!==klImza()){const cu=S.customers[UI.cid]||{};
    if(!(await askPin('Kredi limiti aşımı: '+(cu.name||'Müşteri')+' · '+TL(r.after)+' / limit '+TL(r.lim)+' ('+TL(r.after-r.lim)+' fazla)')))return;
    KL_ONAY=klImza();audit('Kredi limiti aşımı yönetici PIN ile onaylandı',(cu.name||'')+' · '+TL(r.after)+' / '+TL(r.lim))}
  try{return await sell43.apply(this,a)}finally{KL_ONAY=''}};
const satis43=V.satis;V.satis=()=>{let h=satis43();if(!ADMIN){const r=limitCheck43();if(r&&r.over)h=h.replace('Peşinatı artırın ya da yöneticiye onaylatın.','Peşinatı artırın ya da satışı tamamlarken yönetici PIN’i ile onaylatın.')}return h};

/* ---------- 6) Cari ekstre: PDF paylaş + onaylı mesajla gönder ---------- */
let CE_PAY=false;
const stmtSheet43=stmtSheet;stmtSheet=function(...a){const r=stmtSheet43.apply(this,a);try{const s=STMT,act=$('#shB .acts');if(act&&s){
  if(navigator.share&&navigator.canShare)act.insertAdjacentHTML('beforeend','<button type="button" class="btn" data-a="cePaylas">📤 PDF paylaş</button>');
  if(s.cust&&ADMIN&&typeof msgSend==='function')act.insertAdjacentHTML('beforeend','<button type="button" class="btn" data-a="ceMesaj">✉️ SMS / WhatsApp</button>')}}catch(e){}return r};
A.cePaylas=async()=>{CE_PAY=true;try{await A.stmtPdf()}finally{CE_PAY=false}};
A.ceMesaj=()=>{const s=STMT;if(!s||!s.cust)return;const from=UI.stFrom||'',rs=s.rows.filter(r=>!from||r.d>=from);let run=s.rows.filter(r=>from&&r.d<from).reduce((a,r)=>a+r.b-r.a,0);rs.forEach(r=>run+=r.b-r.a);
  msgSend({title:'Cari hesap ekstresi',cid:s.cust.id,phone:s.cust.phone,tur:'ekstre',text:stmtText(rs,run),ust:`<p class="muted" style="margin-top:0">${esc(s.name)} · son 15 hareket ve bakiye</p>`})};
// jsPDF kaydetme anında paylaşım isteniyorsa dosyayı paylaş penceresine ver (desteklenmiyorsa normal indirme)
(function ceKanca(){const tak=()=>{const J=window.jspdf&&window.jspdf.jsPDF;if(!J||J.prototype.__ce)return;const kaydet=J.prototype.save;J.prototype.__ce=1;
  J.prototype.save=function(ad,...r){if(!CE_PAY)return kaydet.call(this,ad,...r);try{const f=new File([this.output('blob')],ad||'ekstre.pdf',{type:'application/pdf'});if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:ad||'Ekstre'}).catch(()=>{})}catch(e){}return kaydet.call(this,ad,...r)}};
  const ls=loadScript;loadScript=async function(...a){const r=await ls.apply(this,a);try{tak()}catch(e){}return r}})();
