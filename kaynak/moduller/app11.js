
/* ================= MODÜL 25: Satış hedefleri, kârlılık analizi, cari hesap ekstresi ================= */
const GOALS=()=>Object.assign({d:0,m:0,y:0},SET().goals||{});
const dim=d=>new Date(+d.slice(0,4),+d.slice(5,7),0).getDate();
const doy=d=>Math.round((Date.parse(d)-Date.parse(d.slice(0,4)+'-01-01'))/864e5)+1;
const diy=d=>{const y=+d.slice(0,4);return (y%4===0&&y%100!==0)||y%400===0?366:365};
function salesIn(pre){let s=0;for(const o of Object.values(S.orders)){if(o.status==='cancel'||!o.date||!o.date.startsWith(pre))continue;s+=o.lines?o.lines.reduce((a,l)=>{const q=l.qty-(l.ret||0);return a+(q>0?netLine(o,l,q):0)},0):o.totalK||0}return s}
function goalBar(lbl,done,goal,proj,sub){const p=goal?Math.min(100,Math.round(done*100/goal)):0,ok=goal&&done>=goal;
  return `<div style="margin:10px 0 14px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${lbl}</b><span class="num">${TL(done)}${goal?' / '+TL(goal):''}</span></div>
  ${goal?`<div style="height:10px;border-radius:6px;background:var(--line);overflow:hidden;margin:6px 0 4px"><div style="height:100%;width:${p}%;background:${ok?'var(--green)':proj>=goal?'var(--accent,#0a84ff)':'var(--orange,#ff9f0a)'};border-radius:6px"></div></div>
  <div class="muted" style="font-size:13px">%${p}${ok?' · hedef tamamlandı 🎉':sub?' · '+sub:''}</div>`:'<div class="muted" style="font-size:13px">Hedef belirlenmedi</div>'}</div>`}
function goalCard(){const g=GOALS(),t=today();if(!g.d&&!g.m&&!g.y&&!ADMIN)return '';
  const d=salesIn(t),m=salesIn(t.slice(0,7)),y=salesIn(t.slice(0,4)),dm=+t.slice(8,10),DM=dim(t),dy=doy(t),DY=diy(t);
  const pm=Math.round(m/dm*DM),py=Math.round(y/dy*DY);
  const need=(goal,done,left)=>goal>done&&left>0?'günde '+TL(Math.ceil((goal-done)/left))+' gerekiyor':'';
  let h=goalBar('Bugün',d,g.d,0,g.d>d?'kalan '+TL(g.d-d):'');
  if(ADMIN){h+=goalBar('Bu ay',m,g.m,pm,g.m?'bu hızla ay sonu '+TL(pm)+(need(g.m,m,DM-dm+1)?' · '+need(g.m,m,DM-dm+1):''):'');
    h+=goalBar('Bu yıl',y,g.y,py,g.y?'bu hızla yıl sonu '+TL(py):'')}
  return `<div class="card" style="margin-top:16px"><h2>Satış hedefi${ADMIN?' <a class="r" href="#ozet" data-a="goalEdit">Hedefleri düzenle</a>':''}</h2>${!g.d&&!g.m&&!g.y?'<p class="muted">Günlük, aylık ve yıllık satış hedefi belirleyin; ilerlemeyi ve bu hızla ay sonunda nereye varacağınızı burada görün.</p>':''}${h}</div>`}
A.goalEdit=(b,e)=>{e&&e.preventDefault&&e.preventDefault();if(!ADMIN)return;const g=GOALS();
  sheet('Satış hedefleri',`<label class="field"><span>Günlük hedef (TL)</span><input name="d" inputmode="decimal" value="${g.d?esc(String(g.d/100)):''}"></label><label class="field"><span>Aylık hedef (TL)</span><input name="m" inputmode="decimal" value="${g.m?esc(String(g.m/100)):''}"></label><label class="field"><span>Yıllık hedef (TL)</span><input name="y" inputmode="decimal" value="${g.y?esc(String(g.y/100)):''}"></label><p class="muted">Personel yalnızca günlük hedefi ve ilerlemeyi görür; tutarlar KDV dahil satış toplamıdır.</p>`,'Kaydet',async f=>{const n=k=>Math.max(0,parseTL(f[k]||'0')||0);await put('settings','main',{...clone(SET()),goals:{d:n('d'),m:n('m'),y:n('y')}});toast('Hedefler kaydedildi');return true})};
const ozet25=V.ozet;V.ozet=()=>{const h=ozet25(),gc=goalCard();if(!gc)return h;const k=h.indexOf('<div class="card"><h2>Son satışlar');return k>0?h.slice(0,k)+gc.replace('margin-top:16px','margin-bottom:16px')+h.slice(k):h+gc};

/* ---- Kâr / zarar analizi: kategori ve ürün bazında ---- */
function profitIn(from,to){const cats={},prods={};let rev=0,cost=0,miss=0,disc=0;
  for(const o of Object.values(S.orders)){if(o.status==='cancel'||!o.date||o.date<from||o.date>to)continue;const sn=S.costs['o-'+o.id];
    (o.lines||[]).forEach((l,k)=>{const q=l.qty-(l.ret||0);if(q<=0)return;const n=netLine(o,l,q),g=amt(l.priceK,q,l.u);disc+=g-n;const p=l.pid?S.products[l.pid]:null,cat=(p&&p.cat)||(l.rem?'Parça kumaş':l.cat||'Diğer');
      const ck=sn?.c?.[k]??(l.pid?costOf(l.pid):null),c=ck==null?null:amt(ck,q,l.u);rev+=n;if(c==null)miss++;else cost+=c;
      const C=cats[cat]=cats[cat]||{rev:0,cost:0,miss:0,q:0};C.rev+=n;if(c==null)C.miss++;else C.cost+=c;
      if(l.pid){const P=prods[l.pid]=prods[l.pid]||{rev:0,cost:0,miss:0,q:0,u:l.u};P.rev+=n;P.q+=q;if(c==null)P.miss++;else P.cost+=c}})}
  return {cats,prods,rev,cost,miss,disc,prof:rev-cost}}
const pct=(a,b)=>b?Math.round(a*1000/b)/10:0;
function profitView(){const per=UI.seg.kp||'ay',t=today();let from,to=t,lbl;
  if(per==='ay'){from=t.slice(0,7)+'-01';lbl='Bu ay'}else if(per==='gecen'){const d=new Date(+t.slice(0,4),+t.slice(5,7)-2,1);from=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';to=from.slice(0,8)+String(dim(from)).padStart(2,'0');lbl='Geçen ay'}else if(per==='30'){from=addDays(t,-29);lbl='Son 30 gün'}else{from=t.slice(0,4)+'-01-01';lbl='Bu yıl'}
  const r=profitIn(from,to),exp=vals('expenses').filter(x=>(x.date||'')>=from&&(x.date||'')<=to).reduce((a,x)=>a+(x.amtK||0),0);
  const cats=Object.entries(r.cats).sort((a,b)=>(b[1].rev-b[1].cost)-(a[1].rev-a[1].cost)),maxP=Math.max(1,...cats.map(([,c])=>Math.abs(c.rev-c.cost)));
  const prods=Object.entries(r.prods).map(([id,x])=>({id,p:S.products[id],...x,pr:x.rev-x.cost})).filter(x=>x.p);
  const best=prods.filter(x=>!x.miss).sort((a,b)=>b.pr-a.pr).slice(0,10),worst=prods.filter(x=>!x.miss&&pct(x.pr,x.rev)<10).sort((a,b)=>pct(a.pr,a.rev)-pct(b.pr,b.rev)).slice(0,8);
  const row=(x)=>`<button class="row" data-a="prod" data-id="${esc(x.id)}"><div class="m"><div class="t">${esc(x.p.name)}</div><div class="d">${esc(pvar(x.p))}${pvar(x.p)?' · ':''}${x.u==='m'?fq(x.q,'m'):x.q+' adet'} · ciro ${TL(x.rev)}</div></div><div class="k num" style="text-align:right">${TL(x.pr)}<div class="muted" style="font-size:12px">%${pct(x.pr,x.rev)}</div></div></button>`;
  return `<div class="bar">${SEG('kp',[['ay','Bu ay'],['gecen','Geçen ay'],['30','30 gün'],['yil','Bu yıl']],per)}</div>
  <div class="grid"><div class="card kpi hero"><div class="l">${lbl} brüt kâr</div><div class="v num">${TL(r.prof)}</div><div class="s">Ciro ${TL(r.rev)} · marj %${pct(r.prof,r.rev)}</div></div>
   <div class="card kpi"><div class="l">Satılan malın maliyeti</div><div class="v num">${TL(r.cost)}</div><div class="s">${r.miss?r.miss+' kalemde maliyet girilmemiş':'Tüm kalemlerde maliyet var'}</div></div>
   <div class="card kpi"><div class="l">Verilen indirim</div><div class="v num">${TL(r.disc)}</div><div class="s">Liste fiyatına göre</div></div>
   <div class="card kpi"><div class="l">Giderler düşülünce</div><div class="v num" style="color:${r.prof-exp<0?'var(--red)':'inherit'}">${TL(r.prof-exp)}</div><div class="s">Giderler ${TL(exp)}</div></div></div>
  <div class="card" style="margin-top:16px"><h2>Kategoriye göre kâr</h2>${cats.length?cats.map(([k,c])=>{const pr=c.rev-c.cost;return `<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(k)}</b><span class="num">${TL(pr)} <span class="muted">· %${pct(pr,c.rev)}</span></span></div><div style="height:8px;border-radius:5px;background:var(--line);overflow:hidden;margin-top:5px"><div style="height:100%;width:${Math.round(Math.abs(pr)*100/maxP)}%;background:${pr<0?'var(--red)':'var(--green)'}"></div></div><div class="muted" style="font-size:12px;margin-top:3px">Ciro ${TL(c.rev)} · maliyet ${TL(c.cost)}${c.miss?' · '+c.miss+' kalemde maliyet yok':''}</div></div>`}).join(''):'<p class="empty">Bu dönemde satış yok.</p>'}</div>
  <div class="card" style="margin-top:16px"><h2>En çok kazandıran ürünler</h2><div class="list">${best.map(row).join('')||'<p class="empty">Maliyeti girilmiş satış yok.</p>'}</div></div>
  ${worst.length?`<div class="card" style="margin-top:16px"><h2>Düşük marjlı ürünler <span class="muted" style="font-weight:400">(%10'un altı)</span></h2><p class="muted">Fiyatını gözden geçirin ya da indirim vermeyin.</p><div class="list">${worst.map(row).join('')}</div></div>`:''}`}
const fin25=V.finans;V.finans=()=>{let h=fin25();if(!ADMIN)return h;
  h=h.replace(/(<button type="button" data-a="seg" data-k="fin" data-v="analiz"[^>]*>[^<]*<\/button>)/,`$1<button type="button" data-a="seg" data-k="fin" data-v="kar" aria-pressed="${(UI.seg.fin||'')==='kar'}">Kâr / zarar</button><button type="button" data-a="seg" data-k="fin" data-v="cari" aria-pressed="${(UI.seg.fin||'')==='cari'}">Toptancı cari</button>`);
  const sg=UI.seg.fin;if(sg!=='kar'&&sg!=='cari')return h;
  const m=h.match(/<div class="seg[^"]*" role="group">[\s\S]*?<\/div>/);const segs=m?m[0]:'';
  return `<div class="bar">${segs}</div>`+(sg==='kar'?profitView():supView())};

/* ---- Toptancı cari ---- */
function supAgg(){const m={};const k=s=>{const n=String(s||'Belirtilmemiş').trim();const key=n.toLocaleLowerCase('tr');return m[key]=m[key]||{name:n,inv:0,invN:0,pay:0,open:0,last:''}};
  vals('invoices').forEach(i=>{const x=k(i.sup);x.inv+=i.gross||0;x.invN++;if((i.date||'')>x.last)x.last=i.date});
  vals('payables').forEach(p=>{const x=k(p.sup);x.pay+=p.paidK||0;x.open+=Math.max(0,(p.amtK||0)-(p.paidK||0));if((p.due||'')>x.last)x.last=p.due});
  return Object.values(m).sort((a,b)=>b.open-a.open||b.inv-a.inv)}
function supView(){const ss=supAgg(),open=ss.reduce((a,x)=>a+x.open,0);
  return `<div class="grid"><div class="card kpi hero"><div class="l">Toptancılara açık ödeme</div><div class="v num">${TL(open)}</div><div class="s">${ss.filter(x=>x.open).length} toptancı</div></div></div>
  <div class="card" style="margin-top:16px"><h2>Toptancılar</h2><div class="list">${ss.map(x=>`<button class="row" data-a="supStmt" data-id="${esc(x.name)}"><div class="m"><div class="t">${esc(x.name)}</div><div class="d">${x.invN} fatura · ${TL(x.inv)} · ödenen ${TL(x.pay)}</div></div><div class="k num">${x.open?TL(x.open):B('Borç yok','b-ok')}</div></button>`).join('')||'<p class="empty">Toptancı faturası ya da ödemesi yok.</p>'}</div>
  <p class="muted" style="margin-top:10px">Fatura tutarları, faturayı okuttuğunuzda kaydedilir. Açık ödeme: çek, senet ve vadeli faturalardan kalan.</p></div>`}
A.supStmt=b=>{const name=b.dataset.id,key=name.toLocaleLowerCase('tr'),eqs=s=>String(s||'Belirtilmemiş').trim().toLocaleLowerCase('tr')===key;
  const rows=[];vals('invoices').filter(i=>eqs(i.sup)).forEach(i=>rows.push({d:i.date||'',t:'Fatura'+(i.no?' '+i.no:''),b:i.gross||0,a:0}));
  vals('payables').filter(p=>eqs(p.sup)).forEach(p=>{rows.push({d:p.due||'',t:({cek:'Çek',senet:'Senet',acik:'Vadeli fatura'}[p.type]||'Ödeme')+(p.no?' '+p.no:'')+((p.amtK||0)>(p.paidK||0)?' · '+TL(p.amtK-(p.paidK||0))+' açık':' · ödendi'),b:0,a:p.paidK||0})});
  rows.sort((x,y)=>x.d<y.d?-1:1);stmtSheet(name,'Toptancı cari ekstresi',rows,'Fatura','Ödenen',null)};

/* ---- Müşteri cari hesap ekstresi ---- */
function custRows(id){const rows=[];
  vals('orders').filter(o=>o.cid===id).forEach(o=>{const lines=(o.lines||[]).filter(l=>l.qty-(l.ret||0)>0);
    if(o.status==='cancel'){rows.push({d:o.date,t:o.id+' · iptal edildi',b:0,a:0,x:1});return}
    const tot=(o.lines||[]).reduce((a,l)=>{const q=l.qty-(l.ret||0);return a+(q>0?netLine(o,l,q):0)},0);
    rows.push({d:o.date,t:o.id+' · '+(lines.slice(0,2).map(l=>l.name).join(', ')+(lines.length>2?' +'+(lines.length-2):''))+(o.type==='inst'?' (taksitli)':''),b:tot,a:0});
    (o.pays||[]).forEach(p=>{if(!p.amt)return;rows.push({d:p.date||(p.at||'').slice(0,10),t:(p.amt<0?'İade':({sale:'Ödeme',down:'Peşinat',coll:'Taksit tahsilatı',refund:'İade'}[p.kind]||'Ödeme'))+(p.method?' · '+({cash:'nakit',card:'kart',iban:'havale',bal:'hediye bakiyesi',dep:'kapora'}[p.method]||p.method):''),b:p.amt<0?-p.amt:0,a:p.amt>0?p.amt:0})});
    (o.inst||[]).filter(i=>i.off).forEach(i=>rows.push({d:i.due,t:'Mahsup (taksit kapatıldı)',b:0,a:Math.max(0,i.amt-(i.paid||0))}))});
  return rows.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0)}
A.custStmt=b=>{const id=b.dataset.id,c=S.customers[id];if(!c)return;stmtSheet(c.name,'Cari hesap ekstresi',custRows(id),'Borç','Alacak',c)};
let STMT=null;
function stmtSheet(name,title,rows,bl,al,cust){const from=UI.stFrom||'';STMT={name,title,rows,bl,al,cust};
  const rs=rows.filter(r=>!from||r.d>=from);let run=0;const pre=rows.filter(r=>from&&r.d<from).reduce((a,r)=>a+r.b-r.a,0);run=pre;
  const tb=rs.reduce((a,r)=>a+r.b,0),ta=rs.reduce((a,r)=>a+r.a,0);
  const body=`<div class="muted" style="margin-bottom:8px">${esc(title)}${cust&&cust.phone&&ADMIN?' · '+esc(cust.phone):''}</div>
  <label class="field"><span>Başlangıç tarihi (boş: tümü)</span><input type="date" id="stFrom" value="${esc(from)}"></label>
  <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:left;border-bottom:1px solid var(--line)"><th style="padding:6px 4px">Tarih</th><th>Açıklama</th><th style="text-align:right">${bl}</th><th style="text-align:right">${al}</th><th style="text-align:right">Bakiye</th></tr></thead><tbody>
  ${from&&pre?`<tr><td style="padding:6px 4px" colspan="4" class="muted">Devreden bakiye</td><td class="num" style="text-align:right">${TL(pre)}</td></tr>`:''}
  ${rs.map(r=>{run+=r.b-r.a;return `<tr style="border-bottom:1px solid var(--line)${r.x?';opacity:.5':''}"><td style="padding:6px 4px;white-space:nowrap">${fD(r.d)}</td><td>${esc(r.t)}</td><td class="num" style="text-align:right">${r.b?TL(r.b):''}</td><td class="num" style="text-align:right">${r.a?TL(r.a):''}</td><td class="num" style="text-align:right">${TL(run)}</td></tr>`}).join('')||'<tr><td colspan="5" class="muted" style="padding:10px 4px">Hareket yok</td></tr>'}
  </tbody><tfoot><tr style="font-weight:600"><td colspan="2" style="padding:8px 4px">Toplam</td><td class="num" style="text-align:right">${TL(tb)}</td><td class="num" style="text-align:right">${TL(ta)}</td><td class="num" style="text-align:right">${TL(run)}</td></tr></tfoot></table></div>
  ${cust?`<p class="muted" style="margin-top:8px">Güncel taksit borcu: <b class="num">${TL(calc().bal[cust.id]||0)}</b></p>`:''}
  <div class="acts" style="margin-top:12px"><button class="btn p" data-a="stmtPdf">PDF indir</button>${cust&&cust.phone&&ADMIN&&waLink(cust.phone,'x')?`<a class="btn g" href="${esc(waLink(cust.phone,stmtText(rs,run)))}" target="_blank" rel="noopener">WhatsApp ile gönder</a>`:''}</div>`;
  sheet(name,body);setTimeout(()=>{const el=$('#stFrom');if(el)el.onchange=()=>{UI.stFrom=el.value;stmtSheet(name,title,rows,bl,al,cust)}},0)}
function stmtText(rs,bal){const s=STMT;return `${SET().name||'MARİFA'} · ${s.title}\n${s.name}\n\n`+rs.filter(r=>!r.x).slice(-15).map(r=>`${fD(r.d)}  ${r.t}  ${r.b?s.bl+' '+TL(r.b):s.al+' '+TL(r.a)}`).join('\n')+`\n\nBakiye: ${TL(bal)}`}
A.stmtPdf=async()=>{const s=STMT;if(!s)return;try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  const from=UI.stFrom||'',rs=s.rows.filter(r=>!from||r.d>=from),pre=s.rows.filter(r=>from&&r.d<from).reduce((a,r)=>a+r.b-r.a,0);
  const W=1240,H=1754,M=90,LH=40,CB=W-M-420,CA=W-M-210,CR=W-M,{jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'});let cv,x,y,page=0,run=pre;
  const np=()=>{if(cv){pdf.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297);pdf.addPage()}cv=document.createElement('canvas');cv.width=W;cv.height=H;x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';page++;
    x.font='700 40px system-ui,sans-serif';x.fillText(SET().name||'MARİFA',M,M+20);x.font='400 26px system-ui,sans-serif';x.fillStyle='#555';x.fillText(s.title+' · '+s.name,M,M+64);x.fillText(fD(today())+(from?' · '+fD(from)+' sonrası':'')+' · sayfa '+page,M,M+100);
    y=M+170;x.font='600 24px system-ui,sans-serif';x.fillStyle='#111';[['Tarih',M],['Açıklama',M+170],[s.bl,CB],[s.al,CA],['Bakiye',CR]].forEach(([t,px],i)=>{x.textAlign=i>=2?'right':'left';x.fillText(t,px,y)});x.textAlign='left';y+=14;x.fillRect(M,y,W-2*M,2);y+=LH;x.font='400 24px system-ui,sans-serif'};
  const fit=(t,w)=>{if(x.measureText(t).width<=w)return t;while(t.length>3&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'};
  np();if(from&&pre){x.fillText('Devreden bakiye',M+170,y);x.textAlign='right';x.fillText(TL(pre),CR,y);x.textAlign='left';y+=LH}
  for(const r of rs){if(y>H-M-80)np();run+=r.b-r.a;x.fillStyle=r.x?'#999':'#111';x.fillText(fD(r.d),M,y);{const dw=CB-170-M-190;let t1=r.t,t2='';if(x.measureText(t1).width>dw){const w=r.t.split(' ');t1='';let i=0;while(i<w.length&&x.measureText((t1?t1+' ':'')+w[i]).width<=dw)t1+=(t1?' ':'')+w[i++];t2=fit(w.slice(i).join(' '),dw)}x.fillText(t1||fit(r.t,dw),M+170,y);if(t2){x.fillStyle='#555';x.fillText(t2,M+170,y+LH-6);x.fillStyle=r.x?'#999':'#111';r._2=1}}x.textAlign='right';if(r.b)x.fillText(TL(r.b),CB,y);if(r.a)x.fillText(TL(r.a),CA,y);x.fillText(TL(run),CR,y);x.textAlign='left';y+=LH+(r._2?LH-6:0);delete r._2}
  y+=10;x.fillStyle='#111';x.fillRect(M,y-30,W-2*M,2);x.font='700 26px system-ui,sans-serif';x.fillText('Bakiye',M,y+10);x.textAlign='right';x.fillText(TL(run),CR,y+10);x.textAlign='left';
  pdf.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297);
  await saveOk('MARIFA_Ekstre_'+s.name.replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/g,'_').slice(0,40)+'_'+today().replace(/-/g,'')+'.pdf',pdf.output('arraybuffer'))};
const custDetail25=custDetail;custDetail=function(id){let h=custDetail25(id);if(!S.customers[id])return h;
  const btn=`<button class="btn" data-a="custStmt" data-id="${esc(id)}">Hesap ekstresi</button>`;
  const i=h.indexOf('<div class="acts"');return i>=0?h.slice(0,i+'<div class="acts"'.length)+h.slice(i+'<div class="acts"'.length).replace('>','>'+btn):h+`<div class="acts" style="margin-top:12px">${btn}</div>`};
