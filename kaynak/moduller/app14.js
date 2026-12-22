
/* ================= MODÜL 28: Satış bekletme, indirim onayı, kefil, tahsilat takibi ve kara liste ================= */
COLS.push('parked');S.parked={};

/* ---- 1) Satış bekletme ---- */
A.park=()=>{if(!UI.cart.length)return;sheet('Satışı beklet',`<p class="muted">${UI.cart.length} kalem · ${TL(UI.cart.reduce((a,l)=>a+lineAmt(l),0))}</p><label class="field"><span>Not (müşteri adı, tarif…)</span><input name="n" placeholder="Örn. Mavi montlu hanım, kartını getirecek" value="${esc(UI.cid&&S.customers[UI.cid]?S.customers[UI.cid].name:'')}"></label>`,'Beklet',async f=>{
  const id=rid(),d={at:new Date().toISOString(),by:SELLER||'',note:(f.n||'').trim().slice(0,80),cart:clone(UI.cart),cid:UI.cid||'',disc:UI.disc||'',pay:UI.pay,down:UI.down||'',br:typeof BCUR==='function'?BCUR():''};
  if(await put('parked',id,d)===false)return false;UI.cart=[];UI.cid='';UI.disc='';UI.down='';toast('Satış bekletmeye alındı');schedule();return true})};
A.parkList=()=>{const ps=vals('parked').sort((a,b)=>a.at<b.at?1:-1);
  sheet('Bekleyen satışlar',`<div class="list">${ps.map(p=>{const tot=(p.cart||[]).reduce((a,l)=>a+lineAmt(l),0),mins=Math.max(0,Math.round((Date.now()-Date.parse(p.at))/60000));return `<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 180px"><div class="t">${esc(p.note||((p.cart||[])[0]||{}).name||'Satış')}</div><div class="d">${(p.cart||[]).length} kalem · ${TL(tot)} · ${mins<60?mins+' dk':Math.round(mins/60)+' sa'} önce${p.by?' · '+esc(p.by):''}</div></div><div class="acts" style="margin:0"><button type="button" class="btn s p" data-a="unpark" data-id="${esc(p.id)}">Geri al</button><button type="button" class="btn s d" data-a="parkDel" data-id="${esc(p.id)}">Sil</button></div></div>`}).join('')||'<p class="empty">Bekleyen satış yok.</p>'}</div>`)};
A.unpark=async b=>{const p=S.parked[b.dataset.id];if(!p)return;if(UI.cart.length&&!(await ask('Şu anki sepet bekleyen satışla birleştirilsin mi?','Birleştir')))return;
  for(const l of p.cart||[]){const ex=l.pid&&l.u!=='m'&&UI.cart.find(x=>x.pid===l.pid&&x.u!=='m');if(ex)ex.qty+=l.qty;else UI.cart.push(l)}
  if(p.cid&&!UI.cid)UI.cid=p.cid;if(p.disc&&!UI.disc)UI.disc=p.disc;if(p.pay)UI.pay=p.pay;if(p.down&&!UI.down)UI.down=p.down;
  await del('parked',p.id);closeSheet();location.hash='#satis';toast('Satış geri alındı');schedule()};
A.parkDel=async b=>{if(!(await ask('Bekleyen satış silinsin mi?','Sil',1)))return;await del('parked',b.dataset.id);A.parkList()};

/* ---- 2) İndirim sınırı ve yönetici onayı (PIN) ---- */
const DISC=()=>Object.assign({max:0},SET().disc||{});
async function apprHash(pin,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(pin)),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:300000},k,256);return btoa(String.fromCharCode(...new Uint8Array(b)))}
function discPct(){const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),list=UI.cart.reduce((a,l)=>a+(l.pid&&S.products[l.pid]?amt(S.products[l.pid].priceK,l.qty,l.u):lineAmt(l)),0),disc=Math.min(sub,Math.max(0,parseTL(UI.disc)||0));
  return list?Math.round((list-(sub-disc))*1000/list)/10:0}
let APPROVED=null;
function askPin(why){return new Promise(ok=>{const d=DISC();if(!d.h){toast('Yönetici onayı gerekli. Yönetici Ayarlar › Satış kontrolleri\'nden onay PIN\'i belirlemeli.',1);return ok(false)}
  let done=false;sheet('Yönetici onayı',`<p>${esc(why)}</p><label class="field"><span>Yönetici PIN'i</span><input name="p" type="password" inputmode="numeric" autocomplete="off" required style="font-size:22px;letter-spacing:.3em;text-align:center"></label>`,'Onayla',async f=>{
    const n=(window.__pinFail=window.__pinFail||{n:0,t:0});if(n.t>Date.now()){toast('Çok fazla hatalı deneme. Biraz bekleyin.',1);return false}
    if(await apprHash(f.p,d.s)!==d.h){n.n++;if(n.n>=5){n.t=Date.now()+60000*n.n;n.n=0}toast('PIN yanlış.',1);return false}
    n.n=0;done=true;audit('Yönetici onayı',why);ok(true);return true});
  const t=setInterval(()=>{if(!document.querySelector('#sheet.on')){clearInterval(t);if(!done)ok(false)}},300)})}
function belowCost(){if(!ADMIN)return [];const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),disc=Math.min(sub,Math.max(0,parseTL(UI.disc)||0)),f=sub?(sub-disc)/sub:1;
  return UI.cart.filter(l=>{if(!l.pid)return false;const ck=costOf(l.pid);return ck!=null&&lineAmt(l)*f<amt(ck,l.qty,l.u)})}

/* ---- 3) Kefil ---- */
A.guarEdit=()=>{const g=UI.guar||{};sheet('Kefil',`<label class="field"><span>Ad soyad</span><input name="name" value="${esc(g.name||'')}" required></label><label class="field"><span>Telefon</span><input name="phone" inputmode="tel" value="${esc(g.phone||'')}"></label><label class="field"><span>Adres</span><input name="addr" value="${esc(g.addr||'')}"></label><label class="field"><span>Yakınlığı</span><input name="rel" placeholder="Eşi, kardeşi, iş arkadaşı…" value="${esc(g.rel||'')}"></label><label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="kvkk" ${g.kvkk?'checked':''} required style="width:auto"> <span style="margin:0">Kefil, bilgilerinin bu satış için işlenmesine onay verdi (KVKK)</span></label>`,'Kaydet',f=>{UI.guar={name:f.name.trim(),phone:(f.phone||'').trim(),addr:(f.addr||'').trim(),rel:(f.rel||'').trim(),kvkk:!!f.kvkk,at:new Date().toISOString()};schedule();return true},null)};
A.guarDel=()=>{UI.guar=null;schedule()};

/* ---- 4) Kara liste ---- */
A.blackEdit=b=>{if(!ADMIN)return;const id=b.dataset.id,c=S.customers[id];if(!c)return;const bl=c.black||{};
  sheet('Kara liste',`<p class="muted">${esc(c.name)}</p><label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="on" ${bl.on?'checked':''} style="width:auto"> <span style="margin:0">Bu müşteriye taksitli satış yapılmasın</span></label><label class="field"><span>Neden (yalnızca yöneticiler görür)</span><input name="r" value="${esc(bl.r||'')}" placeholder="Örn. 3 taksit ödenmedi, icraya verildi"></label>`,'Kaydet',async f=>{
    const n=clone(c);if(f.on)n.black={on:true,r:(f.r||'').trim().slice(0,120),at:new Date().toISOString()};else delete n.black;await put('customers',id,n);audit(f.on?'Kara listeye alındı':'Kara listeden çıkarıldı',c.name);toast('Kaydedildi');return true})};

/* ---- Satış ekranı ---- */
const satis28=V.satis;V.satis=()=>{let h=satis28();const np=vals('parked').length,cu=S.customers[UI.cid];
  if(np)h=`<button class="card row" data-a="parkList" style="width:100%;margin-bottom:12px;background:color-mix(in srgb,var(--orange) 12%,var(--card))"><div class="m"><div class="t">Bekleyen satışlar (${np})</div><div class="d">${esc(vals('parked').sort((a,b)=>a.at<b.at?1:-1).slice(0,3).map(p=>p.note||((p.cart||[])[0]||{}).name||'').join(' · '))}</div></div><div class="k">Aç ›</div></button>`+h;
  if(UI.cart.length)h=h.replace(/(<div class="card" id="cartCard"><h2>Sepet )/,'$1<button class="r btn s" data-a="park" style="margin-right:6px">Beklet</button>');
  let extra='';
  if(cu&&cu.black&&cu.black.on)extra+=`<div class="card" style="margin-top:12px;padding:14px 16px;background:color-mix(in srgb,var(--red) 12%,var(--card))"><b>Kara listede</b><div class="muted" style="font-size:14px">${ADMIN&&cu.black.r?esc(cu.black.r):'Taksitli satış yapılamaz. Peşin satış yapılabilir.'}</div></div>`;
  if(UI.pay==='inst'){const g=UI.guar;extra+=`<div class="card" style="margin-top:12px;padding:12px 16px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1"><b>Kefil</b><div class="muted" style="font-size:14px">${g?esc(g.name)+(g.rel?' · '+esc(g.rel):'')+(g.phone&&ADMIN?' · '+esc(g.phone):''):'İsteğe bağlı'}</div></div>${g?'<button class="btn s" data-a="guarEdit">Düzenle</button><button class="btn s d" data-a="guarDel">Kaldır</button>':'<button class="btn s" data-a="guarEdit">Kefil ekle</button>'}</div></div>`}
  const pct=discPct(),mx=DISC().max;if(!ADMIN&&mx&&pct>mx)extra+=`<div class="card" style="margin-top:12px;padding:14px 16px;background:color-mix(in srgb,var(--orange) 12%,var(--card))"><b>İndirim %${String(pct).replace('.',',')}</b><div class="muted" style="font-size:14px">Personel için sınır %${mx}. Satışı tamamlarken yönetici onayı istenecek.</div></div>`;
  const bc=belowCost();if(bc.length)extra+=`<div class="card" style="margin-top:12px;padding:14px 16px;background:color-mix(in srgb,var(--red) 10%,var(--card))"><b>Maliyetin altında satış</b><div class="muted" style="font-size:14px">${bc.map(l=>esc(l.name)).join(', ')}</div></div>`;
  if(extra){const i=h.indexOf('<button class="btn p w" style="margin-top:14px;min-height:52px');h=i>=0?h.slice(0,i)+extra+h.slice(i):h+extra}
  return h};
const sell28=sell;sell=async function(){const cu=S.customers[UI.cid];
  if(UI.pay==='inst'&&cu&&cu.black&&cu.black.on){if(!ADMIN)return toast('Bu müşteri kara listede; taksitli satış yapılamaz.',1);if(!(await ask(cu.name+' kara listede. Yine de taksitli satış yapılsın mı?','Yine de sat',1)))return;audit('Kara listedeki müşteriye taksitli satış',cu.name)}
  const pct=discPct(),mx=DISC().max;if(!ADMIN&&mx&&pct>mx){if(!(await askPin('İndirim %'+String(pct).replace('.',',')+' (sınır %'+mx+')')))return}
  const bc=belowCost();if(bc.length&&!(await ask('Şu ürünler maliyetinin altında satılıyor: '+bc.map(l=>l.name).join(', ')+'. Devam edilsin mi?','Devam et')))return;
  const guar=UI.pay==='inst'&&UI.guar?clone(UI.guar):null,had=new Set(Object.keys(S.orders));await sell28();
  const nid=Object.keys(S.orders).find(k=>!had.has(k));if(nid){if(guar){await put('orders',nid,{...clone(S.orders[nid]),guar});}UI.guar=null}};

/* ---- Tahsilat takip aşamaları ---- */
const COLST=[['normal','Normal'],['arandi','Arandı'],['soz','Söz verdi'],['ihtar','İhtar gönderildi'],['avukat','Avukatta'],['icra','İcrada'],['kapandi','Kapandı']];
const colName=k=>(COLST.find(x=>x[0]===k)||COLST[0])[1];
A.colStage=b=>{const o=S.orders[b.dataset.id];if(!o)return;const cs=o.col||{st:'normal',log:[]};
  sheet('Tahsilat takibi · '+o.id,`<p class="muted">${esc(cname(o.cid))} · kalan ${TL(obal(o))}</p><div class="field"><span>Aşama</span><select name="st">${COLST.map(([k,n])=>`<option value="${k}" ${cs.st===k?'selected':''}>${n}</option>`).join('')}</select></div><label class="field"><span>Not</span><input name="t" placeholder="Örn. 25'inde ödeyeceğini söyledi"></label>${cs.log&&cs.log.length?`<div class="list">${cs.log.slice().reverse().slice(0,12).map(l=>`<div class="row"><div class="m"><div class="t">${esc(colName(l.st))}${l.t?' · '+esc(l.t):''}</div><div class="d">${esc(fD((l.at||'').slice(0,10)))}${l.by?' · '+esc(l.by):''}</div></div></div>`).join('')}</div>`:''}
   <div class="acts" style="margin-top:10px"><button type="button" class="btn s" data-a="colLetter" data-id="${esc(o.id)}">Ödeme ihtar mektubu (PDF)</button></div>`,'Kaydet',async f=>{
    const n=clone(o);n.col={st:f.st,log:[...(cs.log||[]),{st:f.st,t:(f.t||'').trim().slice(0,160),at:new Date().toISOString(),by:SELLER||''}]};await put('orders',o.id,n);
    if(['avukat','icra'].includes(f.st)&&ADMIN){const c=S.customers[o.cid];if(c&&!(c.black&&c.black.on)&&(await ask('Müşteri kara listeye de alınsın mı? Yeni taksitli satış yapılamaz.','Kara listeye al'))){await put('customers',c.id,{...clone(c),black:{on:true,r:colName(f.st)+' · '+o.id,at:new Date().toISOString()}})}}
    audit('Tahsilat aşaması: '+colName(f.st),o.id);toast('Kaydedildi');return true})};
A.colLetter=async b=>{const o=S.orders[b.dataset.id];if(!o)return;const c=S.customers[o.cid]||{},s=SET(),t=today(),late=(o.inst||[]).filter(i=>!i.off&&i.paid<i.amt&&i.due<t);
  try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  const W=1240,H=1754,M=110,{jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'}),cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';let y=M;
  const wrap=(str,lh)=>{for(const para of String(str).split('\n')){let line='';for(const w of para.split(' ')){const t2=line?line+' '+w:w;if(x.measureText(t2).width>W-2*M&&line){x.fillText(line,M,y);y+=lh;line=w}else line=t2}x.fillText(line,M,y);y+=lh}};
  x.font='700 34px system-ui,sans-serif';x.fillText(s.name||'MARİFA',M,y);y+=40;x.font='400 22px system-ui,sans-serif';x.fillStyle='#555';if(s.addr){x.fillText(s.addr,M,y);y+=30}if(s.phone){x.fillText(s.phone,M,y);y+=30}
  y+=30;x.fillStyle='#111';x.textAlign='right';x.fillText(fD(t),W-M,y);x.textAlign='left';y+=50;x.font='600 24px system-ui,sans-serif';x.fillText('Sayın '+(c.name||''),M,y);y+=34;x.font='400 22px system-ui,sans-serif';if(c.addr){x.fillText(c.addr,M,y);y+=30}
  y+=30;x.font='700 28px system-ui,sans-serif';x.fillText('Konu: Gecikmiş taksit ödemeleri',M,y);y+=50;x.font='400 24px system-ui,sans-serif';
  const sum=late.reduce((a,i)=>a+i.amt-(i.paid||0),0);
  wrap(fD(o.date)+' tarihli '+o.id+' numaralı taksitli satış sözleşmesine göre aşağıdaki taksitleriniz vadesinde ödenmemiştir:',34);y+=10;
  for(const i of late){x.fillText(fD(i.due)+' vadeli taksit',M+20,y);x.textAlign='right';x.fillText(TL(i.amt-(i.paid||0)),W-M,y);x.textAlign='left';y+=34}
  x.font='700 24px system-ui,sans-serif';x.fillText('Toplam gecikmiş tutar',M+20,y+6);x.textAlign='right';x.fillText(TL(sum),W-M,y+6);x.textAlign='left';y+=60;x.font='400 24px system-ui,sans-serif';
  wrap(((s.letter||{}).text)||'Gecikmiş tutarın bu yazının tarihinden itibaren 7 gün içinde ödenmesini rica ederiz. Ödeme yapılmaması hâlinde yasal yollara başvurma hakkımız saklıdır. Ödemenizi yaptıysanız bu yazıyı dikkate almayınız.',34);
  y+=60;x.fillText('Saygılarımızla,',M,y);y+=34;x.fillText(s.name||'',M,y);
  pdf.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297);await saveOk('MARIFA_Ihtar_'+o.id+'.pdf',pdf.output('arraybuffer'));
  const n=clone(o);n.col={st:'ihtar',log:[...((o.col||{}).log||[]),{st:'ihtar',t:'İhtar mektubu hazırlandı',at:new Date().toISOString(),by:SELLER||''}]};await put('orders',o.id,n)};
const orderSheet28=orderSheet;orderSheet=function(id){orderSheet28(id);const o=S.orders[id];if(!o||o.type!=='inst')return;const acts=[...$('#shB').querySelectorAll(':scope > .acts')].pop()||$('#shB');
  if(o.guar){const p=document.createElement('p');p.className='muted';p.textContent='Kefil: '+o.guar.name+(o.guar.rel?' ('+o.guar.rel+')':'')+(ADMIN&&o.guar.phone?' · '+o.guar.phone:'');acts.parentNode.insertBefore(p,acts)}
  if(obal(o)>0){const b=document.createElement('button');b.className='btn';b.dataset.a='colStage';b.dataset.id=id;b.textContent='Tahsilat takibi'+(o.col&&o.col.st!=='normal'?' · '+colName(o.col.st):'');acts.appendChild(b)}};
const vade28=V.vade;V.vade=()=>{let h=vade28();const st={};vals('orders').forEach(o=>{if(o.type==='inst'&&o.status!=='cancel'&&o.col&&!['normal','kapandi'].includes(o.col.st)&&obal(o)>0)(st[o.col.st]=st[o.col.st]||[]).push(o)});
  const ks=COLST.filter(([k])=>st[k]);if(!ks.length)return h;
  return `<div class="card" style="margin-bottom:16px"><h2>Takipteki alacaklar</h2><div class="list">${ks.map(([k,n])=>st[k].map(o=>`<button class="row" data-a="colStage" data-id="${esc(o.id)}"><div class="m"><div class="t">${esc(cname(o.cid))}</div><div class="d">${esc(n)} · ${esc(o.id)}${o.col.log&&o.col.log.length?' · '+esc(fD(o.col.log[o.col.log.length-1].at.slice(0,10))):''}</div></div><div class="k num">${TL(obal(o))}</div></button>`).join('')).join('')}</div></div>`+h};
const custDetail28=custDetail;custDetail=function(id){let h=custDetail28(id);const c=S.customers[id];if(!c)return h;
  if(c.black&&c.black.on)h=`<div class="card" style="margin-bottom:12px;padding:14px 16px;background:color-mix(in srgb,var(--red) 12%,var(--card))"><b>Kara listede</b>${ADMIN&&c.black.r?`<div class="muted" style="font-size:14px">${esc(c.black.r)}</div>`:''}</div>`+h;
  const gs=vals('orders').filter(o=>o.guar&&o.guar.phone&&c.phone&&o.guar.phone.replace(/\D/g,'').slice(-10)===c.phone.replace(/\D/g,'').slice(-10)&&obal(o)>0);
  if(gs.length)h+=`<div class="card" style="margin-top:16px"><h2>Kefil olduğu borçlar</h2><div class="list">${gs.map(o=>`<button class="row" data-a="order" data-id="${esc(o.id)}"><div class="m"><div class="t">${esc(cname(o.cid))}</div><div class="d">${esc(o.id)}</div></div><div class="k num">${TL(obal(o))}</div></button>`).join('')}</div></div>`;
  if(!ADMIN)return h;const btn=`<button class="btn" data-a="blackEdit" data-id="${esc(id)}">${c.black&&c.black.on?'Kara listeden çıkar':'Kara liste'}</button>`;
  const i=h.indexOf('<div class="acts"');return i>=0?h.slice(0,i+'<div class="acts"'.length)+h.slice(i+'<div class="acts"'.length).replace('>','>'+btn):h};

/* ---- Ayarlar: satış kontrolleri ---- */
const ayar28=V.ayarlar;V.ayarlar=()=>{let h=ayar28();if(!ADMIN)return h;const d=DISC();
  return h+`<div class="card" style="margin-top:16px"><h2>Satış kontrolleri</h2><form id="dcF"><label class="field"><span>Personelin onaysız verebileceği en yüksek indirim (%) · 0: sınırsız</span><input name="max" inputmode="decimal" value="${esc(String(d.max||0))}"></label>
   <label class="field"><span>Yönetici onay PIN'i (6–8 rakam) ${d.h?'· belirlendi, değiştirmek için yeni yazın':''}</span><input name="pin" type="password" inputmode="numeric" autocomplete="new-password" placeholder="${d.h?'••••':''}"></label>
   <label class="field"><span>İhtar mektubu metni</span><textarea name="letter" rows="3">${esc(((SET().letter||{}).text)||'Gecikmiş tutarın bu yazının tarihinden itibaren 7 gün içinde ödenmesini rica ederiz. Ödeme yapılmaması hâlinde yasal yollara başvurma hakkımız saklıdır. Ödemenizi yaptıysanız bu yazıyı dikkate almayınız.')}</textarea></label>
   <p class="muted">Sınır aşılırsa personel satışı tamamlamak için yönetici PIN'i girer; onaylar denetim kaydına yazılır. İhtar metnini bir hukukçuya kontrol ettirin.</p><button class="btn p">Kaydet</button></form></div>`};
document.addEventListener('submit',async e=>{if(e.target.id!=='dcF')return;e.preventDefault();if(!ADMIN)return;const f=Object.fromEntries(new FormData(e.target)),d={...DISC(),max:Math.max(0,Math.min(100,parseFloat(String(f.max).replace(',','.'))||0))};
  if(f.pin){if(!/^\d{6,8}$/.test(f.pin)||/^(\d)\1+$/.test(f.pin)||'0123456789'.includes(f.pin))return toast('PIN 6–8 rakam olmalı; 111111 ya da 123456 gibi olmasın.',1);const s=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));d.s=s;d.h=await apprHash(f.pin,s)}
  await put('settings','main',{...clone(SET()),disc:d,letter:{text:String(f.letter||'').slice(0,1500)}});audit('Satış kontrolleri değişti','sınır %'+d.max+(f.pin?' · PIN değişti':''));toast('Kaydedildi')});
