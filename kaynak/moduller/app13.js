
/* ================= MODÜL 27: Stok değeri, müşteri kredi limiti, taksit sözleşmesi ve imza ================= */

/* ---- Stok değeri ve potansiyel kâr ---- */
function stockValue(){const c=calc(),from=addDays(today(),-90),sold=new Set(),cats={};let cost=0,ret=0,miss=0,dead=0,deadN=0,n=0;
  for(const o of Object.values(S.orders)){if(o.status==='cancel'||(o.date||'')<from)continue;for(const l of o.lines||[])if(l.pid)sold.add(l.pid)}
  const deadL=[];
  for(const p of vals('products')){const s=c.st[p.id]??0;if(s<=0)continue;n++;const u=U(p),ck=costOf(p.id),r=amt(p.priceK||0,s,u),k=ck==null?null:amt(ck,s,u);const cat=p.cat||'Diğer';
    const C=cats[cat]=cats[cat]||{cost:0,ret:0,miss:0,n:0};C.n++;C.ret+=r;ret+=r;if(k==null){miss++;C.miss++}else{cost+=k;C.cost+=k}
    if(!sold.has(p.id)&&(p.at||'')<from){deadN++;const v=k??r;dead+=v;deadL.push({p,s,u,v})}}
  return {cost,ret,miss,dead,deadN,n,cats,deadL:deadL.sort((a,b)=>b.v-a.v)}}
function stockView(){const r=stockValue(),cats=Object.entries(r.cats).sort((a,b)=>b[1].ret-a[1].ret);
  return `<div class="grid"><div class="card kpi hero"><div class="l">Stoktaki malın maliyeti</div><div class="v num">${TL(r.cost)}</div><div class="s">${r.n} ürün${r.miss?' · '+r.miss+' üründe maliyet yok':''}</div></div>
   <div class="card kpi"><div class="l">Satış fiyatıyla değeri</div><div class="v num">${TL(r.ret)}</div><div class="s">Etiket fiyatlarıyla</div></div>
   <div class="card kpi"><div class="l">Potansiyel kâr</div><div class="v num">${TL(r.ret-r.cost)}</div><div class="s">Hepsi etiket fiyatından satılırsa${r.miss?' (maliyeti olmayanlar hariç değil)':''}</div></div>
   <div class="card kpi"><div class="l">90 gündür satılmayan</div><div class="v num" style="color:${r.dead?'var(--orange)':'inherit'}">${TL(r.dead)}</div><div class="s">${r.deadN} ürün · bağlı kalan para</div></div></div>
  <div class="card" style="margin-top:16px"><h2>Kategoriye göre stok</h2><div class="list">${cats.map(([k,c])=>`<div class="row"><div class="m"><div class="t">${esc(k)}</div><div class="d">${c.n} ürün · maliyet ${TL(c.cost)}${c.miss?' · '+c.miss+' maliyetsiz':''}</div></div><div class="k num">${TL(c.ret)}</div></div>`).join('')||'<p class="empty">Stokta ürün yok.</p>'}</div></div>
  ${r.deadL.length?`<div class="card" style="margin-top:16px"><h2>Yavaş giden ürünler</h2><p class="muted">Son 90 günde hiç satılmadı. Kampanyaya alın, vitrine çıkarın ya da toptancıya iade etmeyi düşünün.</p><div class="list">${r.deadL.slice(0,20).map(x=>`<button class="row" data-a="prod" data-id="${esc(x.p.id)}"><div class="m"><div class="t">${esc(x.p.name)}</div><div class="d">${esc(pvar(x.p))}${pvar(x.p)?' · ':''}${fq(x.s,x.u)} stokta</div></div><div class="k num">${TL(x.v)}</div></button>`).join('')}</div></div>`:''}`}
const fin27=V.finans;V.finans=()=>{let h=fin27();if(!ADMIN)return h;
  h=h.replace(/(<button type="button" data-a="seg" data-k="fin" data-v="cari"[^>]*>[^<]*<\/button>)/,`$1<button type="button" data-a="seg" data-k="fin" data-v="stok" aria-pressed="${UI.seg.fin==='stok'}">Stok değeri</button>`);
  if(UI.seg.fin!=='stok')return h;const m=h.match(/<div class="seg[^"]*" role="group">[\s\S]*?<\/div>/);return `<div class="bar">${m?m[0]:''}</div>`+stockView()};

/* ---- Müşteri kredi (taksit) limiti ---- */
const limitOf=cid=>{const c=S.customers[cid];if(!c)return 0;if(c.limitK!=null&&c.limitK!=='')return +c.limitK||0;return +((SET().credit||{}).def||0)};
A.custLimit=b=>{if(!ADMIN)return;const id=b.dataset.id,c=S.customers[id];if(!c)return;const bal=calc().bal[id]||0;
  sheet('Kredi limiti',`<p class="muted">${esc(c.name)} · güncel taksit borcu ${TL(bal)}</p><label class="field"><span>Taksitli alışveriş limiti (TL) · boş: mağaza varsayılanı (${TL((SET().credit||{}).def||0)||'yok'})</span><input name="l" inputmode="decimal" value="${c.limitK!=null&&c.limitK!==''?esc(String(c.limitK/100)):''}"></label><p class="muted">Limit, ödenmemiş taksitlerin toplamı için geçerlidir. Aşılırsa personel satışı tamamlayamaz, yönetici onayıyla geçilebilir.</p>`,'Kaydet',async f=>{const v=String(f.l||'').trim();const n={...clone(c)};if(v==='')delete n.limitK;else n.limitK=Math.max(0,parseTL(v)||0);await put('customers',id,n);toast('Limit kaydedildi');return true})};
function limitCheck(){if(UI.pay!=='inst'||!UI.cid)return null;const lim=limitOf(UI.cid);if(!lim)return null;
  const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.min(sub,Math.max(0,parseTL(UI.disc)||0)),tot=sub-disc,down=Math.min(tot,Math.max(0,parseTL(UI.down)||0));
  const bal=calc().bal[UI.cid]||0,after=bal+tot-down;return {lim,bal,after,over:after>lim}}
const satis27=V.satis;V.satis=()=>{let h=satis27();const r=limitCheck();if(!r)return h;
  const box=`<div class="card" style="margin-top:12px;padding:14px 16px;background:color-mix(in srgb,var(${r.over?'--red':'--green'}) 10%,var(--card))"><b>${r.over?'Kredi limiti aşılıyor':'Kredi limiti uygun'}</b><div class="muted" style="font-size:14px">Mevcut borç ${TL(r.bal)} · bu satışla ${TL(r.after)} · limit ${TL(r.lim)}${r.over?' · fazla '+TL(r.after-r.lim):''}</div>${r.over&&!ADMIN?'<div style="font-size:14px;margin-top:4px">Peşinatı artırın ya da yöneticiye onaylatın.</div>':''}</div>`;
  const i=h.indexOf('<button class="btn p w" style="margin-top:14px;min-height:52px');return i>=0?h.slice(0,i)+box+h.slice(i):h+box};
const sell27=sell;sell=async function(){const r=limitCheck();
  if(r&&r.over){if(!ADMIN)return toast('Kredi limiti aşılıyor ('+TL(r.after)+' / '+TL(r.lim)+'). Peşinatı artırın ya da yöneticiye onaylatın.',1);
    if(!(await ask('Kredi limiti '+TL(r.after-r.lim)+' aşılıyor. Yine de satış yapılsın mı?','Onayla ve sat')))return;audit('Kredi limiti aşılarak satış',(S.customers[UI.cid]||{}).name+' · '+TL(r.after)+' / '+TL(r.lim))}
  const had=new Set(Object.keys(S.orders)),cid=UI.cid,pay=UI.pay;await sell27();
  const nid=Object.keys(S.orders).find(k=>!had.has(k));if(nid&&pay==='inst'&&cid&&(SET().contract||{}).auto!==false)setTimeout(()=>contractSheet(nid),900)};
const custDetail27=custDetail;custDetail=function(id){let h=custDetail27(id);const c=S.customers[id];if(!c||!ADMIN)return h;const lim=limitOf(id);
  const btn=`<button class="btn" data-a="custLimit" data-id="${esc(id)}">Kredi limiti${lim?' · '+TL(lim):''}</button>`;
  const i=h.indexOf('<div class="acts"');return i>=0?h.slice(0,i+'<div class="acts"'.length)+h.slice(i+'<div class="acts"'.length).replace('>','>'+btn):h};

/* ---- Taksitli satış sözleşmesi ve dijital imza ---- */
const CONTRACT_DEF=`Alıcı, yukarıda dökümü yapılan ürünleri taksitle satın aldığını, ödeme planındaki tutarları belirtilen tarihlerde ödemeyi kabul eder.
Alıcı, borcun tamamını veya bir kısmını vadesinden önce ödeyebilir.
Ürünler teslim edilmiştir / teslim tarihi sipariş kaydında yazılıdır.
Bu sözleşmenin bir örneği alıcıya verilmiştir.`;
const signOf=(oid,k)=>vals('proofs').filter(p=>p.oid===oid&&p.kind===(k||'imza')).sort((a,b)=>a.at<b.at?1:-1)[0];
function contractText(o){const c=S.customers[o.cid]||{},s=SET();
  return {shop:s.name||'MARİFA',addr:s.addr||'',phone:s.phone||'',cust:c.name||'',cphone:c.phone||'',caddr:c.addr||'',body:(s.contract&&s.contract.text)||CONTRACT_DEF,
    lines:(o.lines||[]).filter(l=>l.qty-(l.ret||0)>0).map(l=>({n:l.name+(l.var?' · '+l.var:''),q:l.u==='m'?fq(l.qty,'m'):l.qty+' adet',t:netLine(o,l,l.qty-(l.ret||0))})),
    tot:o.totalK||0,guar:o.guar||null,down:o.downK||0,sur:o.surK||0,inst:(o.inst||[]).map(i=>({d:i.due,a:i.amt}))}}
let SIGN=null;
function contractSheet(oid){const o=S.orders[oid];if(!o||o.type!=='inst')return;const t=contractText(o),sg0=signOf(oid),gk=t.guar?signOf(oid,'imza-kefil'):null,needG=!!(t.guar&&sg0&&!gk),sg=needG?null:sg0,kind=needG?'imza-kefil':'imza';
  sheet('Taksit sözleşmesi · '+oid,`<div style="font-size:14px;line-height:1.5"><b>${esc(t.shop)}</b> ile <b>${esc(t.cust)}</b> arasında ${fD(o.date)}
   <div class="list" style="margin:8px 0">${t.lines.map(l=>`<div class="row"><div class="m"><div class="t">${esc(l.n)}</div><div class="d">${esc(l.q)}</div></div><div class="k num">${TL(l.t)}</div></div>`).join('')}</div>
   Toplam <b class="num">${TL(t.tot)}</b>${t.sur?' (vade farkı '+TL(t.sur)+' dahil)':''} · peşinat <b class="num">${TL(t.down)}</b>
   <div style="margin:8px 0">${t.inst.map((i,k)=>`${k+1}. taksit ${fD(i.d)} · <span class="num">${TL(i.a)}</span>`).join('<br>')}</div>
   ${t.guar?`<div style="margin:6px 0">Kefil: <b>${esc(t.guar.name)}</b>${t.guar.rel?' ('+esc(t.guar.rel)+')':''} · borcun ödenmesinden alıcıyla birlikte sorumludur.</div>`:''}<p class="muted" style="white-space:pre-line">${esc(t.body)}</p></div>
   ${sg?`<div style="margin-top:10px"><div class="muted">Alıcı imzası · ${esc(fD((sg.at||'').slice(0,10)))}</div><img src="${okImg(sg.img)?sg.img:''}" alt="İmza" style="max-width:100%;height:120px;object-fit:contain;background:#fff;border-radius:12px;border:1px solid var(--line)"></div>`:
   `${needG?'<div class="muted" style="margin-top:10px;color:var(--green)">Alıcı imzaladı ✓</div>':''}<div class="muted" style="margin-top:10px">${needG?'Kefil imzası':'Alıcı imzası'} (parmakla imzalatın)</div><canvas id="sigC" style="width:100%;height:160px;background:#fff;border-radius:12px;border:1px solid var(--line);touch-action:none"></canvas><div class="acts" style="margin-top:6px"><button type="button" class="btn s" data-a="sigClear">Temizle</button></div>`}
   <div class="acts" style="margin-top:12px"><button type="button" class="btn${sg?' p':''}" data-a="conPdf" data-id="${esc(oid)}">PDF indir</button>${!sg&&(S.customers[o.cid]||{}).phone?'':''}</div>`,sg?null:(needG?'Kefil imzasını kaydet':'İmzayı kaydet'),sg?null:async()=>{
    if(!SIGN||!SIGN.drawn){toast('Önce imza attırın.',1);return false}
    const img=SIGN.cv.toDataURL('image/png');const ok=await put('proofs',rid(),{oid,kind,img,at:new Date().toISOString(),by:SELLER||'',uid:window.ME?.uid||''});
    if(ok===false)return false;audit(kind==='imza-kefil'?'Kefil sözleşmeyi imzaladı':'Taksit sözleşmesi imzalandı',oid);toast('İmza kaydedildi');setTimeout(()=>contractSheet(oid),300);return true});
  if(!sg)setTimeout(sigPad,0)}
function sigPad(){const cv=$('#sigC');if(!cv)return;const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);cv.width=r.width*d;cv.height=r.height*d;const x=cv.getContext('2d');x.scale(d,d);x.lineWidth=2.4;x.lineCap=x.lineJoin='round';x.strokeStyle='#111';
  SIGN={cv,drawn:false};let down=false,lx=0,ly=0;const pt=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  cv.onpointerdown=e=>{down=true;cv.setPointerCapture(e.pointerId);[lx,ly]=pt(e);x.beginPath();x.arc(lx,ly,1.1,0,7);x.fillStyle='#111';x.fill();SIGN.drawn=true};
  cv.onpointermove=e=>{if(!down)return;const [nx,ny]=pt(e);x.beginPath();x.moveTo(lx,ly);x.lineTo(nx,ny);x.stroke();lx=nx;ly=ny;SIGN.drawn=true};
  cv.onpointerup=cv.onpointercancel=()=>{down=false}}
A.sigClear=()=>{if(!SIGN)return;const x=SIGN.cv.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,SIGN.cv.width,SIGN.cv.height);x.restore();SIGN.drawn=false};
A.conOpen=b=>contractSheet(b.dataset.id);
A.conPdf=async b=>{const o=S.orders[b.dataset.id];if(!o)return;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  const t=contractText(o),sg=signOf(o.id),W=1240,H=1754,M=100,{jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'});
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';let y=M+20;
  const wrap=(s,w,lh)=>{for(const para of String(s).split('\n')){let line='';for(const wd of para.split(' ')){const t2=line?line+' '+wd:wd;if(x.measureText(t2).width>w&&line){x.fillText(line,M,y);y+=lh;line=wd}else line=t2}x.fillText(line,M,y);y+=lh}};
  x.font='700 38px system-ui,sans-serif';x.fillText('TAKSİTLİ SATIŞ SÖZLEŞMESİ',M,y);y+=50;x.font='400 24px system-ui,sans-serif';x.fillStyle='#444';
  x.fillText('Satıcı: '+t.shop+(t.phone?' · '+t.phone:''),M,y);y+=34;if(t.addr){x.fillText(t.addr,M,y);y+=34}
  x.fillText('Alıcı: '+t.cust+(t.cphone?' · '+t.cphone:''),M,y);y+=34;if(t.caddr){x.fillText(t.caddr,M,y);y+=34}if(t.guar){x.fillText('Kefil: '+t.guar.name+(t.guar.rel?' ('+t.guar.rel+')':'')+(t.guar.phone?' · '+t.guar.phone:''),M,y);y+=34}
  x.fillText('Sözleşme no: '+o.id+' · Tarih: '+fD(o.date),M,y);y+=50;x.fillStyle='#111';x.font='600 24px system-ui,sans-serif';x.fillText('Ürünler',M,y);y+=34;x.font='400 23px system-ui,sans-serif';
  for(const l of t.lines){x.fillText((l.n.length>60?l.n.slice(0,58)+'…':l.n)+' · '+l.q,M,y);x.textAlign='right';x.fillText(TL(l.t),W-M,y);x.textAlign='left';y+=32}
  y+=8;x.fillRect(M,y-20,W-2*M,2);x.font='600 24px system-ui,sans-serif';x.fillText('Toplam'+(t.sur?' (vade farkı '+TL(t.sur)+' dahil)':''),M,y+8);x.textAlign='right';x.fillText(TL(t.tot),W-M,y+8);x.textAlign='left';y+=44;
  x.font='400 23px system-ui,sans-serif';x.fillText('Peşinat',M,y);x.textAlign='right';x.fillText(TL(t.down),W-M,y);x.textAlign='left';y+=44;
  x.font='600 24px system-ui,sans-serif';x.fillText('Ödeme planı',M,y);y+=34;x.font='400 23px system-ui,sans-serif';
  const half=Math.ceil(t.inst.length/2);t.inst.forEach((i,k)=>{const col=k<half?0:1,row=k<half?k:k-half;const yy=y+row*30,xx=M+col*((W-2*M)/2);x.fillText((k+1)+'. taksit  '+fD(i.d),xx,yy);x.textAlign='right';x.fillText(TL(i.a),xx+(W-2*M)/2-30,yy);x.textAlign='left'});y+=half*30+30;
  x.font='400 22px system-ui,sans-serif';x.fillStyle='#333';wrap(t.body,W-2*M,32);y+=30;x.fillStyle='#111';
  x.font='600 23px system-ui,sans-serif';x.fillText('Satıcı',M,y);x.fillText('Alıcı',W/2+20,y);const gsg=t.guar?signOf(o.id,'imza-kefil'):null;if(gsg){const im2=await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=gsg.img});x.fillText('Kefil',M,y+260);if(im2){const h=150,w=Math.min(W/2-M-20,im2.width*h/im2.height);x.drawImage(im2,M,y+280,w,h)}}y+=20;
  if(sg){const im=await new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=sg.img});if(im){const h=170,w=Math.min(W/2-M-20,im.width*h/im.height);x.drawImage(im,W/2+20,y,w,h)}x.font='400 20px system-ui,sans-serif';x.fillStyle='#555';x.fillText('Dijital imza · '+fD((sg.at||'').slice(0,10)),W/2+20,y+200)}
  pdf.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297);await saveOk('MARIFA_Sozlesme_'+o.id+'.pdf',pdf.output('arraybuffer'))};
const orderSheet27=orderSheet;orderSheet=function(id){orderSheet27(id);const o=S.orders[id];if(!o||o.type!=='inst')return;
  const acts=[...$('#shB').querySelectorAll(':scope > .acts')].pop()||$('#shB');const b=document.createElement('button');b.className='btn';b.dataset.a='conOpen';b.dataset.id=id;b.textContent=signOf(id)?'Sözleşme · imzalı ✓':'Sözleşme ve imza';acts.appendChild(b)};
/* Ayarlar: sözleşme metni ve varsayılan limit */
const ayar27=V.ayarlar;V.ayarlar=()=>{let h=ayar27();if(!ADMIN)return h;const s=SET(),ct=s.contract||{},cr=s.credit||{};
  return h+`<div class="card" style="margin-top:16px"><h2>Taksitli satış</h2><form id="conF">
   <label class="field"><span>Varsayılan kredi limiti (TL) · 0: limit yok</span><input name="def" inputmode="decimal" value="${esc(String((cr.def||0)/100))}"></label>
   <label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="auto" ${ct.auto!==false?'checked':''} style="width:auto"> <span style="margin:0">Taksitli satıştan sonra sözleşmeyi imzalatmayı öner</span></label>
   <label class="field"><span>Sözleşme maddeleri</span><textarea name="text" rows="6">${esc(ct.text||CONTRACT_DEF)}</textarea></label>
   <p class="muted">Bu metin örnektir; tüketici mevzuatına uygunluğu için bir hukukçuya kontrol ettirin.</p><button class="btn p">Kaydet</button></form></div>`};
document.addEventListener('submit',async e=>{if(e.target.id!=='conF')return;e.preventDefault();if(!ADMIN)return;const f=Object.fromEntries(new FormData(e.target));
  await put('settings','main',{...clone(SET()),credit:{def:Math.max(0,parseTL(f.def||'0')||0)},contract:{auto:!!f.auto,text:String(f.text||'').slice(0,3000)}});toast('Kaydedildi')});
