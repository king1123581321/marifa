
/* ================= MODÜL 26: Satış kısayolları, hazır sepetler, sabit sepet çubuğu ================= */
(()=>{const st=document.createElement('style');st.textContent=`
.qkg{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));margin-top:10px}
.qk{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:4px;min-height:78px;padding:10px 10px 9px 14px;border-radius:14px;border:1px solid var(--line);background:var(--card);text-align:left;font:inherit;color:inherit;cursor:pointer;overflow:hidden;transition:transform .12s var(--ease,ease)}
.qk:active{transform:scale(.96)}
.qk::before{content:'';position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--qc,var(--blue,#0a84ff))}
.qk .n{font-weight:600;font-size:14px;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.qk .v{font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qk .p{font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
.qk .c{position:absolute;top:6px;right:6px;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--qc,var(--blue,#0a84ff));color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
.qk.out{opacity:.55}
.qk.bk{background:color-mix(in srgb,var(--qc,#0a84ff) 9%,var(--card))}
.qkt{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-top:4px}.qkt::-webkit-scrollbar{display:none}
.qkt button{flex:none;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:14px;padding:7px 13px;border-radius:999px;cursor:pointer}
.qkt button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:transparent}
#cartBar{position:fixed;left:50%;transform:translate(-50%,120%);z-index:30;width:min(560px,calc(100% - 24px));display:flex;align-items:center;gap:12px;padding:10px 10px 10px 16px;border-radius:18px;background:color-mix(in srgb,var(--card) 88%,transparent);backdrop-filter:blur(20px) saturate(180%);-webkit-backdrop-filter:blur(20px) saturate(180%);border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.18);transition:transform .25s var(--ease,ease);bottom:16px}
#cartBar.on{transform:translate(-50%,0)}
#cartBar .m{flex:1;min-width:0;cursor:pointer}#cartBar .t{font-weight:600}#cartBar .d{font-size:13px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cartBar .btn{min-height:44px}
.qkcol{display:flex;gap:6px;flex-wrap:wrap}.qkcol button{width:30px;height:30px;border-radius:50%;border:2px solid transparent;cursor:pointer}.qkcol button[aria-pressed=true]{border-color:var(--ink)}
`;document.head.appendChild(st)})();
const QCOL=['#0A84FF','#30D158','#FF9F0A','#FF375F','#BF5AF2','#64D2FF','#FFD60A','#8E8E93'];
const QK=()=>Object.assign({groups:[],baskets:[]},SET().quick||{});
const saveQK=async q=>{await put('settings','main',{...clone(SET()),quick:q})};
function topSold(n){const from=addDays(today(),-30),cnt={};for(const o of Object.values(S.orders)){if(o.status==='cancel'||(o.date||'')<from)continue;for(const l of o.lines||[])if(l.pid&&S.products[l.pid])cnt[l.pid]=(cnt[l.pid]||0)+1}
  return Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([id])=>id)}
function qkGroupsAll(){const q=QK(),gs=[];const top=topSold(12);if(top.length)gs.push({id:'_top',name:'Sık satılanlar',items:top.map(pid=>({t:'p',id:pid}))});
  if(q.baskets.length)gs.push({id:'_bk',name:'Hazır sepetler',items:q.baskets.map(b=>({t:'b',id:b.id}))});
  q.groups.forEach(g=>gs.push(g));return gs}
function qkTile(it,color){const c=calc();
  if(it.t==='b'){const b=QK().baskets.find(x=>x.id===it.id);if(!b)return '';const ls=b.lines.filter(l=>S.products[l.pid]);const tot=ls.reduce((a,l)=>a+amt(S.products[l.pid].priceK,l.qty,l.u),0);const out=ls.some(l=>(c.st[l.pid]??0)<l.qty);
    return `<button class="qk bk${out?' out':''}" style="--qc:${esc(b.color||color||QCOL[4])}" data-a="qkAdd" data-b="${esc(b.id)}"><div><div class="n">📦 ${esc(b.name)}</div><div class="v">${ls.length} ürün${out?' · stok eksik':''}</div></div><div class="p">${TL(tot)}</div></button>`}
  const p=S.products[it.id];if(!p)return '';const s=c.st[it.id]??0,inC=UI.cart.filter(l=>l.pid===it.id).reduce((a,l)=>a+(l.u==='m'?1:l.qty),0);
  return `<button class="qk${s<=0?' out':''}" style="--qc:${esc(it.c||color||QCOL[0])}" data-a="qkAdd" data-id="${esc(it.id)}">${inC?`<span class="c">${inC}</span>`:''}<div><div class="n">${esc(p.name)}</div><div class="v">${esc(pvar(p)||p.cat||'')}</div></div><div class="p">${TL(p.priceK)}${U(p)==='m'?'/m':''}${s<=0?' · <span style="color:var(--red)">stok yok</span>':''}</div></button>`}
function qkCard(){const gs=qkGroupsAll();if(!gs.length&&!ADMIN)return '';
  let cur=UI.qkg;if(!gs.some(g=>g.id===cur))cur=UI.qkg=(gs[0]||{}).id;const g=gs.find(x=>x.id===cur);
  return `<div class="card" id="qkCard"><div class="bar" style="margin-bottom:0"><h2 style="margin:0">Kısayollar</h2><span class="sp"></span>${UI.cart.length&&ADMIN?'<button class="btn s" data-a="bkSave">Hazır sepet yap</button>':''}${ADMIN?'<button class="btn s" data-a="qkEdit">Düzenle</button>':''}</div>
   ${gs.length?`<div class="qkt" role="tablist">${gs.map(x=>`<button type="button" data-a="qkTab" data-id="${esc(x.id)}" aria-pressed="${x.id===cur}">${esc(x.name)}</button>`).join('')}</div>
   <div class="qkg">${g?g.items.map(it=>qkTile(it,g.color)).join('')||'<p class="muted">Bu grupta ürün yok. Düzenle ile ekleyin.</p>':''}</div>`:'<p class="muted" style="margin-top:8px">Sık sattığınız ürünler için tek dokunuşla ekleme düğmeleri oluşturun: <b>Düzenle</b> › Yeni grup. Sepeti doldurup <b>Sepeti hazır sepet yap</b> ile set ürünleri de tek dokunuşla eklenecek hâle getirebilirsiniz.</p>'}</div>`}
A.qkTab=b=>{UI.qkg=b.dataset.id;schedule()};
A.qkAdd=b=>{if(b.dataset.b)return addBasket(b.dataset.b);const p=S.products[b.dataset.id];if(!p)return;addToCart(b.dataset.id)};
function addBasket(id){const bk=QK().baskets.find(x=>x.id===id);if(!bk)return;let n=0;const c=calc();
  for(const l of bk.lines){const p=S.products[l.pid];if(!p)continue;n++;
    if(l.u==='m'){const ex=UI.cart.find(x=>x.pid===l.pid&&x.u==='m'&&!x.roll);if(ex)ex.qty+=l.qty;else UI.cart.push({pid:l.pid,name:p.name,var:pvar(p),priceK:p.priceK,qty:l.qty,u:'m',roll:''})}
    else{const ex=UI.cart.find(x=>x.pid===l.pid&&x.u!=='m');if(ex)ex.qty+=l.qty;else UI.cart.push({pid:l.pid,name:p.name,var:pvar(p),priceK:p.priceK,qty:l.qty,u:'a'})}}
  const short=bk.lines.filter(l=>S.products[l.pid]&&(c.st[l.pid]??0)<(UI.cart.find(x=>x.pid===l.pid)||{}).qty);
  toast(bk.name+' eklendi · '+n+' ürün'+(short.length?' · '+short.length+' üründe stok yetersiz':''));schedule()}
const satis26=V.satis;V.satis=()=>{let h=satis26();const qc=qkCard();
  h=h.replace('<div class="card"><h2>Sepet','<div class="card" id="cartCard"><h2>Sepet');
  if(qc){const i=h.indexOf('<div class="card" id="cartCard">');h=i>=0?h.slice(0,i)+qc+h.slice(i):h+qc}
  return h};

/* ---- Hazır sepet: mevcut sepetten ---- */
A.bkSave=()=>{if(!ADMIN)return;const ls=UI.cart.filter(l=>l.pid&&S.products[l.pid]);if(!ls.length)return toast('Sepette kayıtlı ürün yok.',1);let col=QCOL[4];
  sheet('Hazır sepet',`<p class="muted">${ls.map(l=>esc(l.name)+' × '+(l.u==='m'?fq(l.qty,'m'):l.qty)).join('<br>')}</p><label class="field"><span>Ad</span><input name="n" required placeholder="Örn. Çift kişilik nevresim seti"></label><div class="field"><span>Renk</span><div class="qkcol" id="bkCol">${QCOL.map(c=>`<button type="button" style="background:${c}" data-c="${c}" aria-pressed="${c===col}"></button>`).join('')}</div></div><p class="muted">Fiyatlar her eklemede ürünün güncel fiyatından hesaplanır.</p>`,'Kaydet',async f=>{const q=clone(QK());const id=rid();q.baskets.push({id,name:f.n.trim().slice(0,40),color:col,lines:ls.map(l=>({pid:l.pid,qty:l.qty,u:l.u==='m'?'m':'a'}))});await saveQK(q);UI.qkg='_bk';toast('Hazır sepet kaydedildi');return true});
  setTimeout(()=>{const el=$('#bkCol');if(el)el.onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;col=b.dataset.c;el.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}},0)};

/* ---- Düzenleme ---- */
let QE=null;
A.qkEdit=()=>{if(!ADMIN)return;QE=clone(QK());qkEditSheet()};
function qkEditSheet(){const q=QE;
  sheet('Satış kısayolları',`<h3 style="margin:0 0 6px">Gruplar</h3><div class="list">${q.groups.map((g,i)=>`<div class="row"><span style="width:12px;height:12px;border-radius:50%;background:${esc(g.color||QCOL[0])};flex:none"></span><div class="m"><div class="t">${esc(g.name)}</div><div class="d">${g.items.length} kısayol</div></div><div class="acts" style="margin:0"><button type="button" class="btn s" data-a="qeUp" data-i="${i}" ${i?'':'disabled'}>↑</button><button type="button" class="btn s" data-a="qeG" data-i="${i}">Düzenle</button></div></div>`).join('')||'<p class="muted">Henüz grup yok. "Sık satılanlar" grubu satışlarınızdan kendiliğinden oluşur.</p>'}</div>
   <button type="button" class="btn w" style="margin-top:8px" data-a="qeG" data-i="-1">Yeni grup</button>
   <h3 style="margin:18px 0 6px">Hazır sepetler</h3><div class="list">${q.baskets.map((b,i)=>`<div class="row"><span style="width:12px;height:12px;border-radius:50%;background:${esc(b.color||QCOL[4])};flex:none"></span><div class="m"><div class="t">${esc(b.name)}</div><div class="d">${b.lines.map(l=>esc((S.products[l.pid]||{}).name||'silinmiş ürün')+' × '+(l.u==='m'?fq(l.qty,'m'):l.qty)).join(', ')}</div></div><button type="button" class="btn s d" data-a="qeBkDel" data-i="${i}">Sil</button></div>`).join('')||'<p class="muted">Sepete ürünleri ekleyip "Sepeti hazır sepet yap" deyin.</p>'}</div>`,'Kaydet',async()=>{await saveQK(QE);QE=null;toast('Kısayollar kaydedildi');return true})}
A.qeUp=b=>{const i=+b.dataset.i;if(i>0){const g=QE.groups;[g[i-1],g[i]]=[g[i],g[i-1]]}qkEditSheet()};
A.qeBkDel=b=>{QE.baskets.splice(+b.dataset.i,1);QE.groups.forEach(g=>g.items=g.items.filter(it=>it.t!=='b'||QE.baskets.some(x=>x.id===it.id)));qkEditSheet()};
let QG=null,QGi=-1;
A.qeG=b=>{QGi=+b.dataset.i;QG=QGi>=0?clone(QE.groups[QGi]):{id:rid(),name:'',color:QCOL[QE.groups.length%QCOL.length],items:[]};UI.qeq='';qkGroupSheet()};
function qkGroupSheet(){const g=QG,q=(UI.qeq||'').trim();
  const res=q?vals('products').filter(p=>match(q,p.name,p.bc,p.color,p.size,p.cat,p.vno)&&!g.items.some(it=>it.t==='p'&&it.id===p.id)).slice(0,8):[];
  sheet(g.name?'Grup: '+g.name:'Yeni grup',`<label class="field"><span>Grup adı</span><input id="qeName" value="${esc(g.name)}" placeholder="Örn. Nevresim, Havlu, Bebe"></label>
   <div class="field"><span>Renk</span><div class="qkcol" id="qeCol">${QCOL.map(c=>`<button type="button" style="background:${c}" data-c="${c}" aria-pressed="${c===g.color}"></button>`).join('')}</div></div>
   <h3 style="margin:14px 0 6px">Kısayollar (${g.items.length})</h3><div class="list">${g.items.map((it,i)=>{const nm=it.t==='b'?'📦 '+((QE.baskets.find(x=>x.id===it.id)||{}).name||'silinmiş sepet'):((S.products[it.id]||{}).name||'silinmiş ürün');const v=it.t==='p'&&S.products[it.id]?pvar(S.products[it.id]):'';return `<div class="row"><div class="m"><div class="t">${esc(nm)}</div>${v?`<div class="d">${esc(v)}</div>`:''}</div><div class="acts" style="margin:0"><button type="button" class="btn s" data-a="qgUp" data-i="${i}" ${i?'':'disabled'}>↑</button><button type="button" class="btn s d" data-a="qgDel" data-i="${i}">Çıkar</button></div></div>`}).join('')||'<p class="muted">Aşağıdan ürün arayıp ekleyin.</p>'}</div>
   <label class="field" style="margin-top:12px"><span>Ürün ekle</span><input id="qeQ" value="${esc(UI.qeq||'')}" placeholder="Ürün adı, barkod, renk…" autocomplete="off"></label>
   <div class="list">${res.map(p=>`<button type="button" class="row" data-a="qgAdd" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${esc(pvar(p))}</div></div><div class="k num">+ ${TL(p.priceK)}</div></button>`).join('')}</div>
   ${QE.baskets.length?`<div class="field"><span>Hazır sepet ekle</span><div class="qkt">${QE.baskets.filter(b=>!g.items.some(it=>it.t==='b'&&it.id===b.id)).map(b=>`<button type="button" data-a="qgAddB" data-id="${esc(b.id)}">📦 ${esc(b.name)}</button>`).join('')}</div></div>`:''}
   ${QGi>=0?'<button type="button" class="btn w d" style="margin-top:14px" data-a="qgRemove">Grubu sil</button>':''}`,'Tamam',()=>{g.name=($('#qeName')?.value||'').trim().slice(0,30);if(!g.name){toast('Grup adı yazın.',1);return false}if(QGi>=0)QE.groups[QGi]=g;else QE.groups.push(g);qkEditSheet();return false});
  setTimeout(()=>{const n=$('#qeName');if(n)n.oninput=()=>{g.name=n.value};const c=$('#qeCol');if(c)c.onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;g.color=b.dataset.c;c.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
    const s=$('#qeQ');if(s){s.oninput=()=>{UI.qeq=s.value;clearTimeout(s._t);s._t=setTimeout(()=>{const pos=s.selectionStart;qkGroupSheet();const s2=$('#qeQ');if(s2){s2.focus();try{s2.setSelectionRange(pos,pos)}catch(e){}}},250)};if(UI.qeq)s.focus()}},0)}
A.qgAdd=b=>{QG.items.push({t:'p',id:b.dataset.id});UI.qeq='';qkGroupSheet()};
A.qgAddB=b=>{QG.items.push({t:'b',id:b.dataset.id});qkGroupSheet()};
A.qgDel=b=>{QG.items.splice(+b.dataset.i,1);qkGroupSheet()};
A.qgUp=b=>{const i=+b.dataset.i,a=QG.items;if(i>0)[a[i-1],a[i]]=[a[i],a[i-1]];qkGroupSheet()};
A.qgRemove=async()=>{if(!(await ask('"'+(QG.name||'Grup')+'" grubu silinsin mi? Ürünler silinmez.','Sil',1)))return;QE.groups.splice(QGi,1);qkEditSheet()};

/* ---- Sabit sepet çubuğu: satış ekranında sepet hep elinizin altında ---- */
(()=>{const bar=document.createElement('div');bar.id='cartBar';bar.innerHTML='<div class="m" data-a="cbGo"><div class="t"></div><div class="d"></div></div><button class="btn p" data-a="cbGo">Sepet</button>';document.body.appendChild(bar);
  let vis=false;const io='IntersectionObserver' in window?new IntersectionObserver(es=>{es.forEach(e=>{if(e.target.id==='cartCard')vis=e.isIntersecting})},{threshold:.15}):null;let obs=null;
  const tick=()=>{const on=location.hash.replace('#','').split('/')[0]==='satis'&&UI.cart&&UI.cart.length>0;const cc=document.getElementById('cartCard');
    if(io&&cc&&cc!==obs){if(obs)io.unobserve(obs);io.observe(cc);obs=cc}
    const show=on&&!vis&&!document.querySelector('#sheet.on');bar.classList.toggle('on',show);if(!on){const t=document.getElementById('toast');if(t&&t.style.bottom)t.style.bottom='';return}
    const n=UI.cart.reduce((a,l)=>a+(l.u==='m'?1:l.qty),0),sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.min(sub,Math.max(0,parseTL(UI.disc)||0));
    bar.querySelector('.t').textContent=n+' ürün · '+TL(sub-disc).replace(/\s+/g,' ');bar.querySelector('.d').textContent=UI.cart.slice(-3).map(l=>l.name).reverse().join(', ');
    const nav=document.getElementById('nav');const navH=nav&&getComputedStyle(nav).position==='fixed'&&nav.getBoundingClientRect().top>innerHeight/2?nav.offsetHeight:0;bar.style.bottom=(navH+12)+'px';const t=document.getElementById('toast');if(t)t.style.bottom=show?(navH+12+bar.offsetHeight+10)+'px':''};
  setInterval(tick,300)})();
A.cbGo=()=>{const c=document.getElementById('cartCard');if(c)c.scrollIntoView({behavior:'smooth',block:'start'})};
