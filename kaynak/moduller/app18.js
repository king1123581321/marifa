/* ================= Modül 32: Ödeme mesajı, ödeme günü hatırlatıcısı, A4 teslim fişi + taksit çizelgesi =================
   - Her tahsilattan sonra müşteriye "ödenen tutar + kalan borç + sonraki taksit" mesajı (WhatsApp; onay yoksa metin kopyalanır)
   - Vadesi bugün/yarın (ayarlanabilir) olan taksitler için toplu hatırlatıcı; gönderilenler işaretlenir, tekrar gönderilmez
   - Teslimden sonra A4 yazıcıdan 2 nüsha (müşteri + mağaza): ürün teslim fişi ve taksit çizelgesi, ıslak imza alanlarıyla */
const MSGC=()=>({...{after:'sor',days:1},...(SET().msg||{})});
const custBal=cid=>{memo=null;return calc().bal[cid]||0};
const nextInst=cid=>{const xs=[];vals('orders').filter(o=>o.cid===cid&&o.type==='inst'&&o.status!=='cancel').forEach(o=>(o.inst||[]).forEach(i=>{if(!i.off&&i.paid<i.amt)xs.push(i)}));return xs.sort((a,b)=>a.due<b.due?-1:1)[0]||null};
const waOk=cid=>!!(S.customers[cid]?.kvkk?.wa);

/* ---- 1. Ödeme sonrası mesaj ---- */
let PAYQ=new Map(),PAYT=null;
const put32=put;put=async function(c,id,o){const old=c==='orders'?S.orders[id]:null;const r=await put32(c,id,o);
  try{if(r&&c==='orders'&&old&&o&&o.type==='inst'&&o.cid&&(o.pays||[]).length>(old.pays||[]).length&&MSGC().after!=='kapali'){
    const yeni=o.pays.slice((old.pays||[]).length).filter(p=>p.kind==='coll'||p.kind==='inst'||!p.kind).reduce((a,p)=>a+(p.amt||0),0);
    if(yeni>0){PAYQ.set(o.cid,(PAYQ.get(o.cid)||0)+yeni);clearTimeout(PAYT);PAYT=setTimeout(payMsgFlush,900)}}}catch(e){}return r};
function payText(cid,amt){const cu=S.customers[cid]||{},bal=custBal(cid),nx=nextInst(cid);
  return `Merhaba ${cu.name||''}, ${SET().name||'MARİFA'} olarak ${fD(today())} tarihli ${TL(amt)} ödemeniz alınmıştır. Teşekkür ederiz.\nKalan borcunuz: ${TL(bal)}`+(bal>0&&nx?`\nSonraki taksit: ${fD(nx.due)} · ${TL(nx.amt-nx.paid)}`:'')+(bal<=0?'\nTüm taksitleriniz tamamlanmıştır. 🎉':'')}
function payMsgFlush(){const [cid,amt]=[...PAYQ.entries()][0]||[];PAYQ=new Map();if(!cid)return;const txt=payText(cid,amt),cu=S.customers[cid]||{},w=wa(cu.phone);
  if(MSGC().after==='otomatik'&&w&&waOk(cid)){window.open('https://wa.me/'+w+'?text='+encodeURIComponent(txt),'_blank','noopener');return}
  sheet('Ödeme bilgisi mesajı',`<p class="muted" style="margin-top:0">${esc(cu.name||'')} · ${esc(cu.phone||'telefon yok')}</p><pre style="white-space:pre-wrap;font:inherit;background:var(--fill);border-radius:12px;padding:12px">${esc(txt)}</pre>
    ${!waOk(cid)?'<p class="muted">Müşterinin WhatsApp/SMS bilgilendirme onayı yok. Mesajı ancak onay alırsanız gönderin (Müşteri › Düzenle).</p>':''}
    <div class="acts">${w&&waOk(cid)?`<a class="btn p" href="https://wa.me/${w}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">WhatsApp ile gönder</a><a class="btn" href="sms:+${w}?body=${encodeURIComponent(txt)}">SMS</a>`:''}<button type="button" class="btn s" data-a="copyTxt" data-t="${esc(txt)}">Kopyala</button></div>`,null)}
A.copyTxt=b=>{try{navigator.clipboard.writeText(b.dataset.t);toast('Kopyalandı')}catch(e){toast('Kopyalanamadı',1)}};

/* ---- 2. Ödeme günü hatırlatıcısı ---- */
function dueList(){const days=Math.max(0,Math.min(7,MSGC().days)),t=today(),lim=addDays(t,days),out=[];
  for(const o of vals('orders')){if(o.type!=='inst'||o.status==='cancel'||!o.cid)continue;(o.inst||[]).forEach((i,k)=>{if(i.off||i.paid>=i.amt||i.due>lim)return;const late=i.due<t;if(late&&(i.hat||'')>=addDays(t,-6))return;if(!late&&i.hat&&i.hat>=addDays(i.due,-days))return;out.push({o,i,k,late})})}
  return out.sort((a,b)=>a.i.due<b.i.due?-1:1)}
function remText(x){const cu=S.customers[x.o.cid]||{},rest=x.i.amt-x.i.paid;
  return `Merhaba ${cu.name||''}, ${SET().name||'MARİFA'} olarak ${x.late?`${fD(x.i.due)} vadeli ${TL(rest)} tutarındaki taksidinizin ödenmediğini hatırlatırız`:x.i.due===today()?`bugün ödemesi gereken ${TL(rest)} tutarındaki taksidinizi hatırlatırız`:`${fD(x.i.due)} tarihinde ödenecek ${TL(rest)} tutarındaki taksidinizi hatırlatırız`}.${typeof ibanLine==='function'?ibanLine():''} İyi günler dileriz.`}
function remCard(){if(typeof ffOn==='function'&&!ffOn('m_hatirlat'))return '';const xs=dueList();if(!xs.length)return '';
  return `<div class="card" style="margin-top:16px"><h2>📅 Ödeme günü hatırlatıcısı <span class="muted" style="font-weight:400;font-size:14px">${xs.length} taksit</span></h2><div class="list">${xs.slice(0,30).map(x=>{const cu=S.customers[x.o.cid]||{},ok=waOk(x.o.cid)&&wa(cu.phone);
    return `<div class="row"><div class="m"><div class="t">${esc(cu.name||'?')}</div><div class="d">${fD(x.i.due)} · ${TL(x.i.amt-x.i.paid)}${x.late?' · '+B('gecikti','b-bad'):x.i.due===today()?' · '+B('bugün','b-warn'):''}</div></div>${ok?`<button class="btn s" data-a="remSend" data-o="${esc(x.o.id)}" data-k="${x.k}">Hatırlat</button>`:'<span class="muted" style="font-size:13px">onay yok</span>'}</div>`}).join('')}</div>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Gönderilen hatırlatmalar işaretlenir; gecikenlere haftada en fazla bir kez hatırlatma önerilir.</p></div>`}
A.remSend=async b=>{const o=S.orders[b.dataset.o],k=+b.dataset.k;if(!o||!o.inst[k])return;const x={o,i:o.inst[k],k,late:o.inst[k].due<today()},cu=S.customers[o.cid]||{};
  window.open('https://wa.me/'+wa(cu.phone)+'?text='+encodeURIComponent(remText(x)),'_blank','noopener');
  const y=clone(o);delete y.id;y.inst[k].hat=today();y.inst[k].hlog=[...(y.inst[k].hlog||[]),{at:nowISO(),by:SELLER||''}].slice(-10);await put32('orders',o.id,y);schedule()};
const ozet32=V.ozet;V.ozet=()=>ozet32()+remCard();
const vade32=V.vade;V.vade=()=>{const h=vade32(),c=remCard();if(!c)return h;const i=h.indexOf('<div class="card"');return i<0?h+c:h.slice(0,i)+c.replace('margin-top:16px','margin-bottom:16px')+h.slice(i)};
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Müşteri/.test(n));if(g)g[1].push(['m_hatirlat','Ödeme günü hatırlatıcısı','a:remSend'])}

/* ---- 3. A4 teslim fişi + taksit çizelgesi (2 nüsha, ıslak imza) ---- */
function a4Doc(o){const cu=S.customers[o.cid]||{},st=SET(),bank=(typeof banks==='function'?banks():[])[0];
  const q=l=>l.u==='m'?nf.format(l.qty/100)+' m':l.qty+' adet',ret=l=>l.ret?` <small>(${l.ret} iade)</small>`:'';
  const head=nus=>`<div class="hd"><div><b style="font-size:18px">${esc(st.name||'MARİFA')}</b>${st.phone?'<br>Tel: '+esc(st.phone):''}</div><div style="text-align:right"><b>${nus}</b><br>Belge no: ${esc(o.id)}<br>Tarih: ${fD(o.date||today())}</div></div>
    <table class="kv"><tr><td>Müşteri</td><td><b>${esc(cu.name||'')}</b></td><td>T.C. Kimlik No</td><td>${esc(cu.tax||'')}</td></tr><tr><td>Telefon</td><td>${esc(cu.phone||'')}</td><td>Kefil</td><td>${o.guar?esc(o.guar.name+(o.guar.phone?' · '+o.guar.phone:'')):'—'}</td></tr><tr><td>Adres</td><td colspan="3">${esc(cu.addr||'')}</td></tr></table>`;
  const sig=(a)=>`<div class="sg">${a.map(t=>`<div><div class="ln"></div><b>${t}</b><br>Ad soyad / imza / tarih</div>`).join('')}</div>`;
  const sigs=['Teslim alan (müşteri)'].concat(o.guar?['Kefil']:[]).concat(['Teslim eden (mağaza)']);
  const tes=nus=>`<section>${head(nus)}<h1>ÜRÜN TESLİM FİŞİ</h1>
    <table class="t"><tr><th>#</th><th>Ürün</th><th>Miktar</th><th>Birim fiyat</th><th>Tutar</th></tr>${(o.lines||[]).map((l,i)=>`<tr><td>${i+1}</td><td>${esc(l.name)}${l.var?' · '+esc(l.var):''}${ret(l)}</td><td>${q(l)}</td><td>${TL(l.priceK)}</td><td>${TL(lineAmt(l))}</td></tr>`).join('')}
    ${o.discK?`<tr><td colspan="4" class="r">İndirim</td><td>−${TL(o.discK)}</td></tr>`:''}<tr class="tot"><td colspan="4" class="r">TOPLAM</td><td>${TL(o.totalK)}</td></tr>${o.type==='inst'?`<tr><td colspan="4" class="r">Peşinat</td><td>${TL(o.downK||0)}</td></tr>`:''}</table>
    <p>Yukarıda dökümü yapılan ürünleri eksiksiz, hasarsız ve çalışır durumda teslim aldım.</p>${sig(sigs)}</section>`;
  const inst=o.inst||[],paidT=inst.reduce((a,i)=>a+i.paid,0),amtT=inst.reduce((a,i)=>a+i.amt,0);
  const tak=nus=>`<section>${head(nus)}<h1>TAKSİT ÇİZELGESİ</h1>
    <table class="t"><tr><th>Taksit</th><th>Vade tarihi</th><th>Tutar</th><th>Ödenen</th><th>Kalan</th><th>Tahsil eden / imza</th></tr>${inst.map((i,k)=>`<tr><td>${k+1}</td><td>${fD(i.due)}</td><td>${TL(i.amt)}</td><td>${i.paid?TL(i.paid):''}</td><td>${TL(Math.max(0,i.amt-i.paid))}</td><td></td></tr>`).join('')}
    <tr class="tot"><td colspan="2" class="r">TOPLAM</td><td>${TL(amtT)}</td><td>${TL(paidT)}</td><td>${TL(amtT-paidT)}</td><td></td></tr></table>
    ${bank?`<p>Ödeme için: ${esc(bank.bank||'')} · ${esc(bank.holder||'')} · IBAN <b>${esc(ibanFmt(bank.iban||''))}</b></p>`:''}
    <p class="small">${esc((st.contract&&st.contract.text)||'Alıcı, yukarıdaki taksitleri belirtilen vade tarihlerinde ödemeyi kabul ve taahhüt eder. Taksitlerin zamanında ödenmemesi halinde kalan borcun tamamı muaccel hale gelebilir.')}</p>${sig(['Borçlu (müşteri)'].concat(o.guar?['Kefil']:[]).concat(['Mağaza yetkilisi']))}</section>`;
  const nus=['MÜŞTERİ NÜSHASI','MAĞAZA NÜSHASI'],pages=[];for(const n of nus){pages.push(tes(n));if(o.type==='inst'&&inst.length)pages.push(tak(n))}
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(o.id)}</title><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:11pt/1.4 Arial,Helvetica,sans-serif;color:#000;margin:0}section{page-break-after:always;min-height:260mm;display:flex;flex-direction:column}section:last-child{page-break-after:auto}
    .hd{display:flex;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:8px}h1{font-size:16pt;text-align:center;margin:10px 0}
    table{width:100%;border-collapse:collapse;margin:6px 0}td,th{border:1px solid #444;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eee}.kv td:nth-child(odd){width:16%;background:#f6f6f6}.t td:nth-child(n+3){white-space:nowrap}.t td:last-child{min-width:28mm}.r{text-align:right}.tot td{font-weight:bold}
    .small{font-size:9pt}.sg{display:flex;gap:10mm;margin-top:auto;padding-top:14mm}.sg>div{flex:1;font-size:9.5pt}.ln{border-bottom:1px solid #000;height:22mm;margin-bottom:4px}
  </style></head><body>${pages.join('')}</body></html>`}
A.a4Print=b=>{const o=S.orders[b.dataset.id];if(!o)return;if(ROLE16&&ROLE16()==='tailor')return;
  let f=document.getElementById('a4f');if(f)f.remove();f=document.createElement('iframe');f.id='a4f';f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  f.srcdoc=a4Doc(o);f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('Yazdırma açılamadı: '+(e.message||e),1)}};
  if(typeof audit==='function')audit('A4 teslim fişi/taksit çizelgesi yazdırıldı',o.id,'orders/'+o.id)};
const os32=orderSheet;orderSheet=function(id,...r){const x=os32.call(this,id,...r);try{const o=S.orders[id];if(o&&ROLE16()!=='tailor'){const b=$('#shB');if(b&&!$('#a4b'))b.insertAdjacentHTML('beforeend',`<div class="acts" id="a4b" style="margin-top:10px"><button type="button" class="btn" data-a="a4Print" data-id="${esc(id)}">🖨 A4 yazdır: teslim fişi${o.type==='inst'?' + taksit çizelgesi':''} (2 nüsha)</button></div>`)}}catch(e){}return x};

/* ---- Ayarlar ---- */
A.msgAfter=b=>{if(!ADMIN)return;put('settings','main',{...clone(SET()),msg:{...MSGC(),after:b.dataset.v}})};
A.msgDays=b=>{if(!ADMIN)return;put('settings','main',{...clone(SET()),msg:{...MSGC(),days:+b.dataset.v}})};
const ayar32=V.ayarlar;V.ayarlar=()=>{const h=ayar32();if(!ADMIN)return h;const m=MSGC();
  return h+`<div class="card" style="margin-top:16px"><h2>Müşteri mesajları</h2>
    <div class="row"><div class="m"><div class="t">Tahsilattan sonra ödeme mesajı</div><div class="d">Ödenen tutar, kalan borç ve sonraki taksit</div></div><div class="seg"><button class="${m.after==='sor'?'on':''}" data-a="msgAfter" data-v="sor">Sor</button><button class="${m.after==='otomatik'?'on':''}" data-a="msgAfter" data-v="otomatik">WhatsApp'ı aç</button><button class="${m.after==='kapali'?'on':''}" data-a="msgAfter" data-v="kapali">Kapalı</button></div></div>
    <div class="row"><div class="m"><div class="t">Hatırlatma zamanı</div><div class="d">Vadeden kaç gün önce listede görünsün</div></div><div class="seg">${[0,1,2,3].map(d=>`<button class="${m.days===d?'on':''}" data-a="msgDays" data-v="${d}">${d?d+' gün':'Aynı gün'}</button>`).join('')}</div></div>
    <p class="muted" style="font-size:13px;margin:8px 0 0">Mesajlar sizin WhatsApp'ınızdan tek dokunuşla gider. Tamamen kendiliğinden gönderim için WhatsApp Business hesabı bağlanmalıdır.</p></div>`};
