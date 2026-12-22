
/* ================= MODÜL 14: teslim tarihi, aşamalar, bildirim, müşteri ekranı, vitrin ================= */
COLS.push('camps','media');COLS.forEach(c=>{if(!S[c])S[c]={}});
R.vitrin='Müşteri vitrini';
const STG=['alindi','kesildi','dikildi','hazir','teslim'];
const STL={alindi:'İşleme alındı',kesildi:'Kesildi',dikildi:'Dikildi',hazir:'Hazır · Teslim alabilirsiniz',teslim:'Teslim edildi'};
const STC={alindi:['Siparişiniz işleme alındı','Siparişiniz güvenle işleme alındı; ölçüleriniz atölyemize iletildi.'],kesildi:['Kumaşınız kesildi','Kumaşınız ölçünüze göre özenle kesildi, dikim sırasına alındı.'],dikildi:['Siparişiniz dikildi','Atölyemizde titizlikle dikildi; son kontroller ve ütü yapılıyor.'],hazir:['Siparişiniz hazır!','Mağazamızdan teslim alabilirsiniz. Sizi bekliyoruz.'],teslim:['Teslim edildi','Bizi tercih ettiğiniz için teşekkür ederiz. Güzel günlerde kullanın.']};
const ostage=o=>o.stage&&STG.includes(o.stage)?o.stage:'alindi';
const inProd=o=>o.status!=='cancel'&&(o.prod||o.due||(delStat(o)[0]!=='Teslim edildi'&&delStat(o)[0]!=='İade edildi'));
const dayDiff=d=>Math.round((new Date(d+'T12:00')-new Date(today()+'T12:00'))/864e5);
const media=k=>{const x=S.media[k];return x&&okImg(x.img)?x.img:''};
const IG=()=>({handle:'',bio:'',...(SET().ig||{})});
const igUrl=h=>{h=String(h||'').replace(/^@/,'').trim();return /^[A-Za-z0-9._]{1,30}$/.test(h)?'https://www.instagram.com/'+h+'/':''};
const tm=iso=>{const d=new Date(iso);return isNaN(d)?'':p2(d.getDate())+'.'+p2(d.getMonth()+1)+'.'+d.getFullYear()+' '+p2(d.getHours())+':'+p2(d.getMinutes())};
const safeUrl=u=>/^https:\/\//i.test(String(u||''))?String(u):'';

/* ---- Satış: teslim tarihi ---- */
const satis1=V.satis;
V.satis=()=>{let h=satis1();const now=new Date(),ts=fD(today())+' '+p2(now.getHours())+':'+p2(now.getMinutes());
  const chips=[['1','Yarın'],['3','+3 gün'],['7','+1 hafta'],['14','+2 hafta']];
  const due=UI.later?`<div class="field" style="margin-top:4px"><span>Teslim tarihi${UI.due?' · '+fD(UI.due)+' ('+(dayDiff(UI.due)===1?'yarın':dayDiff(UI.due)+' gün sonra')+')':''}</span><div class="acts">${chips.map(([d,l])=>`<button type="button" class="btn s" data-a="due" data-v="${d}" ${UI.due===addDays(today(),+d)?'style="background:color-mix(in srgb,var(--blue) 14%,transparent);color:var(--blue)"':''}>${l}</button>`).join('')}<input id="dueIn" data-u="due" type="date" value="${esc(UI.due||'')}" min="${today()}" style="width:auto;min-height:36px;padding:4px 10px" aria-label="Takvimden seç"></div></div>`:'';
  h=h.replace(/(<label class="chk"><input type="checkbox" id="later"[^>]*> Ürünler sonra teslim edilecek<\/label>)/,`<p class="muted" style="margin:0 0 6px">Sipariş tarihi: ${ts}</p>$1${due}`);
  return h};

/* ---- Aşama işaretleme ---- */
function stageHTML(id){const o=S.orders[id],cur=STG.indexOf(ostage(o));
  return `<div id="stg" style="margin-bottom:16px"><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">${STG.slice(0,4).map((s,i)=>{const done=i<=cur,next=i===cur+1,at=o.st&&o.st[s];return `<button type="button" class="card" data-a="stage" data-id="${esc(id)}" data-s="${s}" style="padding:14px;text-align:left;cursor:pointer;margin:0;border-color:${done?'color-mix(in srgb,var(--green) 45%,transparent)':next?'var(--blue)':'var(--line)'};background:${done?'color-mix(in srgb,var(--green) 9%,var(--card))':'var(--card)'};min-height:84px"><div style="display:flex;align-items:center;gap:10px"><span class="ck${done?' on':''}" aria-hidden="true">${done?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':''}</span><b style="font-size:15.5px;line-height:1.2">${STL[s]}</b></div><div class="muted" style="font-size:12.5px;margin-top:6px">${done?(i===0?tm(o.at):at?tm(at.at)+(at.by?' · '+esc(at.by):''):''):next?'İşaretlemek için dokunun':''}</div></button>`}).join('')}</div>
   <style>.ck{width:28px;height:28px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;flex:none;transition:background .3s var(--ease),border-color .3s}.ck.on{background:var(--green);border-color:var(--green)}.ck svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;stroke-dashoffset:0;animation:ckd .45s var(--ease) both}@keyframes ckd{from{stroke-dashoffset:24}}</style>
   <div class="acts" style="margin-top:10px;align-items:center">${o.due?B('Teslim '+fD(o.due)+(ostage(o)!=='teslim'?(dayDiff(o.due)<0?' · '+(-dayDiff(o.due))+' gün gecikti':dayDiff(o.due)===0?' · bugün':' · '+dayDiff(o.due)+' gün kaldı'):''),dayDiff(o.due)<0&&ostage(o)!=='teslim'?'b-bad':dayDiff(o.due)<=1?'b-warn':''):''}<button type="button" class="btn s" data-a="setDue" data-id="${esc(id)}">${o.due?'Teslim tarihini değiştir':'Teslim tarihi ekle'}</button>${cur>=3&&cur<4?`<button type="button" class="btn s g" data-a="stage" data-id="${esc(id)}" data-s="teslim">Teslim edildi</button>`:''}<button type="button" class="btn s" data-a="track" data-id="${esc(id)}">Müşteri ekranı</button><button type="button" class="btn s" data-a="statusPng" data-id="${esc(id)}">Durum kartı (görsel)</button></div></div>`}
const orderSheet1=orderSheet;
orderSheet=function(id){orderSheet1(id);const o=S.orders[id];if(o&&inProd(o))$('#shB').insertAdjacentHTML('afterbegin',stageHTML(id))};
async function setStage(id,s){
  const o=clone(S.orders[id]),cur=STG.indexOf(ostage(o)),i=STG.indexOf(s),at=nowISO();
  if(i<=cur&&i>0){if(!ADMIN)return toast('İşaretlenmiş aşamayı yalnızca yönetici geri alabilir.',1);if(!(await ask(STL[s]+' işareti geri alınsın mı?','Geri al',1)))return;
    o.stage=STG[i-1];STG.slice(i).forEach(x=>{if(o.st)delete o.st[x]});o.stlog=[...(o.stlog||[]),{s,undo:true,at,by:SELLER||''}].slice(-40);await put('orders',id,o);orderSheet(id);return}
  if(i>cur+1)return toast('Önce “'+STL[STG[cur+1]]+'” aşamasını işaretleyin.',1);
  o.stage=s;o.prod=true;o.st={...(o.st||{}),[s]:{at,by:SELLER||''}};o.stlog=[...(o.stlog||[]),{s,at,by:SELLER||''}].slice(-40);
  if(s==='teslim'){o.lines.forEach(l=>{l.del=l.qty-(l.ret||0)});o.dels=[...(o.dels||[]),{date:today(),all:1}]}
  await put('orders',id,o);beep();orderSheet(id);
  if(s==='hazir'){const cu=S.customers[o.cid];if(cu&&cu.kvkk?.wa&&wa(cu.phone)){const map=safeUrl(SET().mapUrl);const msg=`Merhaba ${cu.name}, ${SET().name||'MARİFA'} siparişiniz (${id}) hazır! Mağazamızdan teslim alabilirsiniz.${map?' Yol tarifi: '+map:''} İyi günler dileriz.`;
    setTimeout(()=>sheet('Müşteriye haber verilsin mi?',`<div style="text-align:center;padding:8px 0 4px"><div class="big" style="color:var(--green)">Hazır</div><p class="muted">${esc(cu.name)} · ${esc(cu.phone)}</p></div><pre style="white-space:pre-wrap;background:var(--fill);border-radius:14px;padding:14px;font:14px/1.5 -apple-system,system-ui,sans-serif">${esc(msg)}</pre><div class="acts" style="margin-top:12px"><a class="btn g w" href="${esc(waLink(cu.phone,msg))}" target="_blank" rel="noopener">“Siparişiniz hazır” mesajını WhatsApp'ta aç</a><button type="button" class="btn w" data-a="statusPng" data-id="${esc(id)}">Durum kartını da indir</button></div>`,null),350)}
    else toast('Hazır olarak işaretlendi'+(cu?' · müşterinin WhatsApp onayı yok':''))}
}

/* ---- Bildirim zili ---- */
const SEEN_K='marifa.seen';let SEEN='';try{SEEN=localStorage.getItem(SEEN_K)||''}catch(e){}
function notifs(){const t=today(),out=[],cut=addDays(t,-3);
  vals('orders').forEach(o=>{if(o.status==='cancel')return;if(o.date>=cut)out.push({at:o.at,type:'Yeni sipariş',t:cname(o.cid)+' · '+TL(o.totalK),d:o.id+(o.by?' · '+o.by:''),oid:o.id});
    if(o.due&&inProd(o)&&!['hazir','teslim'].includes(ostage(o))){if(o.due===t)out.push({at:t+'T00:00:01',type:'Bugün teslim',t:cname(o.cid),d:o.id+' · '+STL[ostage(o)],oid:o.id,c:'b-warn'});else if(o.due<t)out.push({at:t+'T00:00:00',type:'Teslim gecikti',t:cname(o.cid),d:o.id+' · '+(-dayDiff(o.due))+' gün · '+STL[ostage(o)],oid:o.id,c:'b-bad'})}});
  vals('customers').forEach(c=>{if(c.note==='Müşteri formundan'&&(c.at||'')>=cut)out.push({at:c.at,type:'Müşteri formu',t:c.name,d:c.phone||'',cid:c.id,c:'b-blue'})});
  return out.sort((a,b)=>a.at<b.at?1:-1).slice(0,40)}
function bell(){let b=$('#bell');if(!b){$('#sync').insertAdjacentHTML('beforebegin',`<button id="bell" data-a="bell" aria-label="Bildirimler" style="position:relative;width:44px;height:44px;border:0;border-radius:50%;background:var(--fill);cursor:pointer;display:grid;place-items:center"><svg viewBox="0 0 24 24" style="width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><span id="bellN" style="position:absolute;top:4px;right:4px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--red);color:#fff;font:700 11px/18px -apple-system,system-ui,sans-serif;display:none"></span></button>`);b=$('#bell')}
  const n=notifs().filter(x=>x.at>SEEN).length,e=$('#bellN');e.textContent=n>9?'9+':n;e.style.display=n?'block':'none'}
let known=null;
function live(){if(!loaded())return;const ids=Object.keys(S.orders);if(known===null){known=new Set(ids);return}
  for(const id of ids)if(!known.has(id)){known.add(id);const o=S.orders[id];if(o&&(o.by||'')!==(SELLER||'')&&Date.now()-new Date(o.at)<180000){toast('Yeni sipariş: '+cname(o.cid)+' · '+TL(o.totalK));chime()}}
  bell()}
setInterval(live,2500);
let AC=null;function chime(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime;[880,1320].forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t+i*.12);g.gain.linearRampToValueAtTime(.08,t+i*.12+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.12+.35);o.connect(g).connect(AC.destination);o.start(t+i*.12);o.stop(t+i*.12+.4)})}catch(e){}}

/* ---- Özet: üretimdeki siparişler ---- */
const ozet3=V.ozet;
V.ozet=()=>{const xs=vals('orders').filter(o=>inProd(o)&&ostage(o)!=='teslim').sort((a,b)=>(a.due||'9999')<(b.due||'9999')?-1:1);let h=ozet3();
  if(!xs.length)return h;return h+`<div class="card" style="margin-top:16px"><h2>Üretim ve teslim ${B(xs.length+' sipariş','b-blue')}</h2><div class="list">${xs.slice(0,10).map(o=>{const s=ostage(o),dd=o.due?dayDiff(o.due):null;return `<button class="row" data-a="order" data-id="${esc(o.id)}"><div class="m"><div class="t">${esc(cname(o.cid))}</div><div class="d">${esc(o.id)} · ${STL[s]}</div></div>${o.due?B(dd<0?(-dd)+' gün gecikti':dd===0?'Bugün teslim':dd===1?'Yarın':fD(o.due),dd<0?'b-bad':dd<=1?'b-warn':''):''}<div style="display:flex;gap:3px">${STG.slice(0,4).map((x,i)=>`<i style="width:18px;height:6px;border-radius:3px;background:${i<=STG.indexOf(s)?'var(--green)':'var(--fill)'}"></i>`).join('')}</div></button>`}).join('')}</div></div>`};

/* ---- Müşteri ekranı (animasyonlu takip) ---- */
function anim(s){
  if(s==='alindi'||s==='teslim')return `<svg viewBox="0 0 160 160" class="a-ring"><circle cx="80" cy="80" r="62" class="glow"/><circle cx="80" cy="80" r="52" class="r"/><path d="M57 82l16 16 31-33" class="c"/></svg>`;
  if(s==='kesildi')return `<svg viewBox="0 0 260 140" class="a-cut"><rect x="10" y="48" width="240" height="44" rx="8" class="fab"/><path d="M10 70H250" class="dash"/><path d="M10 70H250" class="done"/><g class="sc"><g class="b1"><ellipse cx="-14" cy="-12" rx="9" ry="7"/><path d="M-6-8 L22 4"/></g><g class="b2"><ellipse cx="-14" cy="12" rx="9" ry="7"/><path d="M-6 8 L22 -4"/></g><circle r="2.6" class="pin"/></g></svg>`;
  if(s==='dikildi')return `<svg viewBox="0 0 260 140" class="a-sew"><rect x="10" y="78" width="240" height="40" rx="8" class="fab"/><path d="M30 98H230" class="st"/><rect x="40" y="16" width="180" height="22" rx="10" class="arm"/><rect x="122" y="36" width="16" height="14" rx="3" class="arm"/><g class="nd"><path d="M130 50V92" class="ndl"/><circle cx="130" cy="58" r="2" class="eye"/></g></svg>`;
  return `<div class="a-ready"><svg viewBox="0 0 160 160"><circle cx="80" cy="80" r="56" class="bg"/><path d="M55 82l17 17 33-35" class="c"/></svg>${Array.from({length:16},(_,i)=>`<i style="--x:${Math.round(Math.cos(i/16*6.283)*(90+(i%3)*18))}px;--y:${Math.round(Math.sin(i/16*6.283)*(70+(i%4)*14))}px;--r:${i*47}deg;--d:${(i%5)*.06}s;background:${['#34C759','#007AFF','#FF9500','#FF2D55','#5AC8FA'][i%5]}"></i>`).join('')}</div>`;
}
function trackerHTML(o,id){
  const s=ostage(o),i=STG.indexOf(s),cu=S.customers[o.cid]||{},st=SET(),map=safeUrl(st.mapUrl),shop=wa(st.phone),ig=IG(),igu=igUrl(ig.handle);
  const dd=o.due?dayDiff(o.due):null,badge=s==='hazir'?'Teslime hazır':s==='teslim'?'Teslim edildi':dd==null?'':dd<=0?'Çok yakında':dd===1?'Teslime 1 gün kaldı':'Teslime '+dd+' gün kaldı';
  const camps=vals('camps').filter(c=>c.on!==false&&(!c.until||c.until>=today())).sort((a,b)=>(a.sort||0)-(b.sort||0));
  const imgs=[0,1,2,3,4,5].map(k=>media('ig-'+k)).filter(Boolean);
  return `<div class="tk-in">
   <div style="display:flex;justify-content:space-between;align-items:center"><b style="letter-spacing:.05em">${esc(st.name||'MARİFA')}</b><button class="back" type="button" data-a="trkClose">Kapat</button></div>
   <div class="tk-card"><div class="tk-anim" data-s="${s}">${anim(s)}</div>
    <div class="muted" style="text-align:center">${esc([cu.name?'Merhaba '+cu.name.split(' ')[0]:'',id].filter(Boolean).join(' · '))}</div>
    <h1 class="tk-t">${STC[s][0]}</h1><p class="tk-m">${STC[s][1]}</p>
    <div class="tk-steps">${STG.slice(0,4).map((x,k)=>`<div class="tk-step${k<=i?' ok':k===i+1?' on':''}"><span>${k<=i?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':''}</span><small>${['Alındı','Kesildi','Dikildi','Hazır'][k]}</small></div>`).join('<i class="tk-bar"></i>')}</div>
    <div class="tk-dates"><div><small>Sipariş tarihi</small><b>${fD(o.date)}</b></div><div><small>Planlanan teslim</small><b>${o.due?fD(o.due):'—'}</b></div>${badge?`<span class="badge ${s==='hazir'||s==='teslim'?'b-ok':'b-blue'}">${badge}</span>`:''}</div>
    ${s==='hazir'?`<div class="acts" style="margin-top:16px">${map?`<a class="btn p" href="${esc(map)}" target="_blank" rel="noopener">Yol tarifi al</a>`:''}${shop?`<a class="btn g" href="https://wa.me/${shop}" target="_blank" rel="noopener">WhatsApp'tan yaz</a>`:''}</div>`:''}
   </div>
   ${camps.length?`<h2 class="tk-h">Size özel fırsatlar</h2><div class="tk-camps">${camps.map(c=>{const im=media('camp-'+c.id),msg=(c.cta||'Bu kampanya hakkında bilgi almak istiyorum')+': '+c.title;return `<article class="tk-camp">${im?`<img src="${im}" alt="">`:`<div class="ph"></div>`}<div class="tx">${c.badge?`<span class="badge b-ok">${esc(c.badge)}</span>`:''}<b>${esc(c.title)}</b><p>${esc(c.sub||'')}</p>${c.until?`<small>Son gün ${fD(c.until)}</small>`:''}${shop?`<a class="btn s g" href="https://wa.me/${shop}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp'tan sor</a>`:''}</div></article>`}).join('')}</div>`:''}
   ${igu?`<div class="tk-ig"><div style="display:flex;align-items:center;gap:12px">${media('ig-avatar')?`<img src="${media('ig-avatar')}" alt="" class="av">`:'<div class="av"></div>'}<div><b>@${esc(ig.handle.replace(/^@/,''))}</b><div class="muted">${esc(ig.bio||'Yeni ürünler ve kampanyalar için bizi takip edin')}</div></div></div>${imgs.length?`<div class="tk-grid">${imgs.map(m=>`<img src="${m}" alt="">`).join('')}</div>`:''}<a class="tk-igb" href="${esc(igu)}" target="_blank" rel="noopener noreferrer">Instagram'da bizi takip et</a></div>`:''}
  </div>`;
}
const TKCSS=`<style>
#trk{position:fixed;inset:0;z-index:72;background:var(--bg);overflow:auto;padding:max(18px,env(safe-area-inset-top)) 16px 40px;animation:tkIn .45s var(--ease) both}@keyframes tkIn{from{opacity:0;transform:translateY(16px)}}
.tk-in{max-width:520px;margin:0 auto}.tk-card{background:var(--card);border-radius:28px;padding:22px 20px 20px;margin-top:12px;box-shadow:0 10px 40px rgba(0,0,0,.08);border:1px solid var(--line)}
.tk-anim{height:170px;display:grid;place-items:center;position:relative}.tk-anim svg{height:100%;max-width:100%;overflow:visible}
.tk-t{font-size:30px;text-align:center;margin:8px 0 6px}.tk-m{text-align:center;color:var(--sub);margin:0 auto 18px;max-width:34ch}
.a-ring .r{fill:none;stroke:var(--green);stroke-width:8;stroke-linecap:round;stroke-dasharray:327;stroke-dashoffset:327;transform-origin:80px 80px;transform:rotate(-90deg);animation:rd .9s var(--ease) .1s forwards}
.a-ring .c{fill:none;stroke:var(--green);stroke-width:9;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:80;stroke-dashoffset:80;animation:rd .5s cubic-bezier(.34,1.56,.64,1) .85s forwards}
.a-ring .glow{fill:var(--green);opacity:.12;transform-origin:80px 80px;animation:gl 2.4s ease-in-out 1.2s infinite}
@keyframes rd{to{stroke-dashoffset:0}}@keyframes gl{50%{opacity:.03;transform:scale(1.12)}}
.a-cut .fab{fill:light-dark(#F2E8DC,#3a332c)}.a-cut .dash{stroke:light-dark(#b9a68f,#8c7b68);stroke-width:2;stroke-dasharray:6 6}.a-cut .done{stroke:var(--card);stroke-width:3;stroke-dasharray:240;stroke-dashoffset:240;animation:cutl 3.2s linear infinite}
.a-cut .sc{animation:scm 3.2s linear infinite}.a-cut .sc path{stroke:var(--ink);stroke-width:4;stroke-linecap:round}.a-cut .sc ellipse{fill:none;stroke:var(--blue);stroke-width:4}.a-cut .pin{fill:var(--ink)}
.a-cut .b1{animation:bl1 .32s ease-in-out infinite alternate}.a-cut .b2{animation:bl2 .32s ease-in-out infinite alternate}
@keyframes scm{from{transform:translate(10px,70px)}to{transform:translate(250px,70px)}}@keyframes cutl{to{stroke-dashoffset:0}}@keyframes bl1{from{transform:rotate(-10deg)}to{transform:rotate(4deg)}}@keyframes bl2{from{transform:rotate(10deg)}to{transform:rotate(-4deg)}}
.a-sew .fab{fill:light-dark(#E6EEF8,#26303c)}.a-sew .arm{fill:light-dark(#D1D1D6,#48484A)}.a-sew .st{stroke:var(--blue);stroke-width:2.5;stroke-dasharray:7 5;fill:none;clip-path:inset(0 100% 0 0);animation:stw 3s linear infinite}
.a-sew .nd{animation:ndl .28s ease-in-out infinite alternate}.a-sew .ndl{stroke:var(--ink);stroke-width:3;stroke-linecap:round}.a-sew .eye{fill:var(--card)}
@keyframes stw{to{clip-path:inset(0 0 0 0)}}@keyframes ndl{to{transform:translateY(10px)}}
.a-ready{position:relative;height:160px;width:160px}.a-ready svg{width:160px;height:160px}.a-ready .bg{fill:var(--green);transform-origin:80px 80px;animation:pop .6s cubic-bezier(.34,1.56,.64,1) both}.a-ready .c{fill:none;stroke:#fff;stroke-width:10;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:80;stroke-dashoffset:80;animation:rd .45s var(--ease) .45s forwards}
.a-ready i{position:absolute;left:78px;top:78px;width:7px;height:11px;border-radius:2px;opacity:0;animation:cf 1.3s var(--ease) var(--d) forwards}
@keyframes pop{from{transform:scale(.3);opacity:0}}@keyframes cf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),calc(var(--y) + 40px)) rotate(var(--r))}}
.tk-steps{display:flex;align-items:center;gap:4px;margin:4px 0 18px}.tk-bar{flex:1;height:3px;border-radius:2px;background:var(--fill)}
.tk-step{display:flex;flex-direction:column;align-items:center;gap:6px;width:56px}.tk-step span{width:30px;height:30px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;background:var(--card)}
.tk-step.ok span{background:var(--green);border-color:var(--green)}.tk-step.on span{border-color:var(--blue);box-shadow:0 0 0 0 color-mix(in srgb,var(--blue) 45%,transparent);animation:pulse 1.8s ease-out infinite}
.tk-step svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.tk-step small{font-size:12px;color:var(--sub)}
@keyframes pulse{70%{box-shadow:0 0 0 10px transparent}100%{box-shadow:0 0 0 0 transparent}}
.tk-dates{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding-top:14px;border-top:1px solid var(--line)}.tk-dates div{display:flex;flex-direction:column}.tk-dates small{color:var(--sub);font-size:12.5px}.tk-dates .badge{margin-left:auto}
.tk-h{font-size:22px;margin:26px 0 10px}.tk-camps{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px;margin:0 -16px;padding-inline:16px;scroll-padding-inline:16px}
.tk-camp{flex:0 0 82%;scroll-snap-align:start;background:var(--card);border-radius:22px;overflow:hidden;border:1px solid var(--line);box-shadow:0 4px 18px rgba(0,0,0,.06);min-width:0}
.tk-camp img,.tk-camp .ph{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:linear-gradient(135deg,#E9DFD3,#F5F5F7)}.tk-camp .tx{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}.tk-camp b{font-size:18px}.tk-camp p{margin:0;color:var(--sub);font-size:14.5px}.tk-camp small{color:var(--sub)}
.tk-ig{margin-top:22px;background:var(--card);border-radius:22px;padding:16px;border:1px solid var(--line)}.tk-ig .av{width:52px;height:52px;border-radius:50%;object-fit:cover;background:linear-gradient(45deg,#F58529,#DD2A7B,#8134AF);flex:none}
.tk-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:14px 0}.tk-grid img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:14px;display:block}
.tk-igb{display:flex;justify-content:center;align-items:center;min-height:48px;border-radius:14px;color:#fff;font-weight:600;background:linear-gradient(90deg,#F58529,#DD2A7B 50%,#8134AF);margin-top:12px}
</style>`;
function openTracker(id,o){o=o||S.orders[id];if(!o)return;closeSheet();let t=$('#trk');if(!t){t=document.createElement('div');t.id='trk';t.setAttribute('role','dialog');t.setAttribute('aria-label','Müşteri sipariş takibi');document.body.appendChild(t)}t.innerHTML=TKCSS+trackerHTML(o,id)}

/* ---- Durum kartı görseli (WhatsApp'a eklemek için) ---- */
async function statusPng(id){
  const o=S.orders[id],s=ostage(o),st=SET(),cu=S.customers[o.cid]||{},W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),F='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif';
  x.fillStyle='#F5F5F7';x.fillRect(0,0,W,H);x.fillStyle='#fff';x.beginPath();x.roundRect(60,120,W-120,H-220,56);x.fill();
  x.fillStyle='#1D1D1F';x.font=`700 40px ${F}`;x.textAlign='center';x.fillText(st.name||'MARİFA',W/2,90);
  const cx=W/2,cy=360,col=s==='hazir'||s==='teslim'||s==='alindi'?'#34C759':'#007AFF';
  x.fillStyle=col;x.globalAlpha=.12;x.beginPath();x.arc(cx,cy,150,0,7);x.fill();x.globalAlpha=1;x.strokeStyle=col;x.lineWidth=18;x.lineCap='round';x.lineJoin='round';
  if(s==='kesildi'){x.lineWidth=12;x.beginPath();x.ellipse(cx-60,cy-40,34,26,0,0,7);x.ellipse(cx-60,cy+40,34,26,0,0,7);x.stroke();x.strokeStyle='#1D1D1F';x.beginPath();x.moveTo(cx-30,cy-26);x.lineTo(cx+90,cy+22);x.moveTo(cx-30,cy+26);x.lineTo(cx+90,cy-22);x.stroke()}
  else if(s==='dikildi'){x.lineWidth=10;x.setLineDash([26,18]);x.beginPath();x.moveTo(cx-120,cy+50);x.lineTo(cx+120,cy+50);x.stroke();x.setLineDash([]);x.strokeStyle='#1D1D1F';x.lineWidth=12;x.beginPath();x.moveTo(cx,cy-90);x.lineTo(cx,cy+30);x.stroke()}
  else{x.beginPath();x.arc(cx,cy,110,0,7);x.stroke();x.beginPath();x.moveTo(cx-48,cy+4);x.lineTo(cx-12,cy+40);x.lineTo(cx+56,cy-34);x.stroke()}
  x.fillStyle='#1D1D1F';x.font=`700 72px ${F}`;x.fillText(STC[s][0],W/2,620);x.fillStyle='#86868B';x.font=`400 38px ${F}`;
  const words=STC[s][1].split(' ');let line='',y=690;for(const w of words){if(x.measureText(line+w).width>780){x.fillText(line.trim(),W/2,y);line='';y+=52}line+=w+' '}x.fillText(line.trim(),W/2,y);
  const i=STG.indexOf(s),y0=900;['Alındı','Kesildi','Dikildi','Hazır'].forEach((l,k)=>{const px=250+k*193;if(k<3){x.fillStyle=k<i?'#34C759':'#E5E5EA';x.fillRect(px+30,y0-4,133,8)}x.fillStyle=k<=i?'#34C759':'#E5E5EA';x.beginPath();x.arc(px,y0,26,0,7);x.fill();x.fillStyle='#86868B';x.font=`500 28px ${F}`;x.fillText(l,px,y0+70)});
  x.fillStyle='#1D1D1F';x.font=`600 34px ${F}`;x.textAlign='left';x.fillText('Sipariş: '+fD(o.date),140,1080);x.textAlign='right';x.fillText(o.due?'Teslim: '+fD(o.due):'',W-140,1080);
  x.textAlign='center';x.fillStyle='#86868B';x.font=`400 30px ${F}`;x.fillText((cu.name?cu.name+' · ':'')+id,W/2,1170);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));await saveOk('MARIFA_'+id+'_durum.png',blob);
}

/* ---- Vitrin yönetimi ---- */
V.vitrin=()=>{const ig=IG(),cs=vals('camps').sort((a,b)=>(a.sort||0)-(b.sort||0)),dis=ADMIN?'':'disabled';
  return `<div class="bar"><button class="btn p" data-a="campEdit" ${dis}>Kampanya ekle</button><button class="btn" data-a="trkDemo">Müşteri ekranını önizle</button></div>
  <div class="two"><div><div class="card"><h2>Kampanyalar</h2><div class="list">${cs.map(c=>`<button class="row" data-a="campEdit" data-id="${esc(c.id)}">${media('camp-'+c.id)?`<img src="${media('camp-'+c.id)}" alt="" style="width:64px;height:40px;border-radius:8px;object-fit:cover">`:''}<div class="m"><div class="t">${esc(c.title)}</div><div class="d">${esc(c.badge||'')}${c.until?' · son gün '+fD(c.until):''}</div></div>${c.on===false||(c.until&&c.until<today())?B('Kapalı',''):B('Yayında','b-ok')}</button>`).join('')||'<p class="empty">Kampanya yok. Müşteri ekranında takip kartının altında yatay kaydırmalı kartlar olarak görünür.</p>'}</div></div></div>
  <div><div class="card"><h2>Instagram ve mağaza</h2><form id="igF">
   <div class="row" style="border:0">${media('ig-avatar')?`<img src="${media('ig-avatar')}" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover">`:''}<button type="button" class="btn s" data-a="mUp" data-k="ig-avatar" ${dis}>Profil fotoğrafı</button></div>
   <label class="field"><span>Instagram kullanıcı adı</span><input name="handle" value="${esc(ig.handle)}" placeholder="@marifa.home" ${dis}></label>
   <label class="field"><span>Kısa tanıtım</span><input name="bio" value="${esc(ig.bio)}" ${dis}></label>
   <label class="field"><span>Mağaza konum bağlantısı (Google Haritalar)</span><input name="map" value="${esc(SET().mapUrl||'')}" placeholder="https://maps.app.goo.gl/..." ${dis}></label>
   <div class="field"><span>Vitrin görselleri (3 ya da 6)</span><div class="tk-grid" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${[0,1,2,3,4,5].map(k=>`<button type="button" data-a="mUp" data-k="ig-${k}" ${dis} style="aspect-ratio:1;border-radius:14px;border:1px dashed var(--line);background:var(--fill);cursor:pointer;padding:0;overflow:hidden">${media('ig-'+k)?`<img src="${media('ig-'+k)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`:'<span class="muted">+</span>'}</button>`).join('')}</div></div>
   ${ADMIN?'<button class="btn p">Kaydet</button>':''}</form></div></div></div>`};
function campSheet(id){const c=id?S.camps[id]:{on:true,sort:vals('camps').length};
  sheet(id?'Kampanyayı düzenle':'Yeni kampanya',`${id&&media('camp-'+id)?`<img src="${media('camp-'+id)}" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:16px;margin-bottom:10px">`:''}${id?`<button type="button" class="btn s" data-a="mUp" data-k="camp-${esc(id)}">Görsel ${media('camp-'+id)?'değiştir':'ekle'}</button>`:'<p class="muted">Görseli kaydettikten sonra ekleyebilirsiniz.</p>'}
   <label class="field" style="margin-top:12px"><span>Başlık</span><input name="title" required value="${esc(c.title||'')}" placeholder="Nevresim takımlarında yaz fırsatı"></label>
   <label class="field"><span>Kısa açıklama</span><input name="sub" value="${esc(c.sub||'')}"></label>
   <div class="cols"><label class="field"><span>Rozet</span><input name="badge" value="${esc(c.badge||'')}" placeholder="%20 indirim"></label><label class="field"><span>Son gün</span><input name="until" type="date" value="${esc(c.until||'')}"></label><label class="field"><span>Sıra</span><input name="sort" inputmode="numeric" value="${esc(c.sort??0)}"></label></div>
   <label class="field"><span>WhatsApp mesajı</span><input name="cta" value="${esc(c.cta||'')}" placeholder="Bu kampanya hakkında bilgi almak istiyorum"></label>
   <label class="chk"><input type="checkbox" name="on" ${c.on!==false?'checked':''}> Yayında</label>
   ${id?`<button type="button" class="btn d" data-a="campDel" data-id="${esc(id)}">Sil</button>`:''}`,'Kaydet',async f=>{if(!f.title.trim())return toast('Başlık gerekli.',1);const nid=id||rid();
    await put('camps',nid,{title:f.title.trim(),sub:f.sub.trim(),badge:f.badge.trim(),until:f.until||'',sort:parseInt(f.sort)||0,cta:f.cta.trim(),on:!!f.on,at:c.at||nowISO()});if(!id){campSheet(nid);return false}return true})}
let mKey=null;
document.addEventListener('submit',e=>{if(e.target.id!=='igF')return;e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const map=f.map.trim();if(map&&!safeUrl(map))return toast('Konum bağlantısı https:// ile başlamalı.',1);if(f.handle.trim()&&!igUrl(f.handle))return toast('Instagram kullanıcı adını kontrol edin.',1);
  put('settings','main',{...clone(SET()),ig:{handle:f.handle.trim().replace(/^@/,''),bio:f.bio.trim()},mapUrl:map}).then(ok=>ok&&toast('Kaydedildi'))});

Object.assign(A,{
  due:b=>{UI.due=addDays(today(),+b.dataset.v);schedule()},
  stage:b=>setStage(b.dataset.id,b.dataset.s),
  setDue:b=>{const o=S.orders[b.dataset.id];sheet('Teslim tarihi',`<div class="acts" style="margin-bottom:12px">${[['1','Yarın'],['3','+3 gün'],['7','+1 hafta'],['14','+2 hafta']].map(([d,l])=>`<button type="button" class="btn s" data-a="dueSet" data-v="${addDays(today(),+d)}">${l}</button>`).join('')}</div><label class="field"><span>Takvimden seç</span><input name="d" id="dueSheet" type="date" value="${esc(o.due||'')}"></label>`,'Kaydet',async f=>{await put('orders',b.dataset.id,{...clone(o),due:f.d||'',prod:true});orderSheet(b.dataset.id);return false})},
  dueSet:b=>{$('#dueSheet').value=b.dataset.v},
  track:b=>openTracker(b.dataset.id),
  trkClose:()=>{$('#trk')?.remove()},
  trkDemo:()=>{const st=['alindi','kesildi','dikildi','hazir'];const s=st[(UI.demoS=((UI.demoS??-1)+1)%4)];openTracker('MRF-ÖRNEK',{date:today(),due:addDays(today(),3),stage:s,cid:'',lines:[],status:'ok'});toast('Örnek görünüm: '+STC[s][0]+' · tekrar basınca sonraki aşama')},
  statusPng:b=>statusPng(b.dataset.id),
  bell:()=>{const ns=notifs();const last=SEEN;SEEN=nowISO();try{localStorage.setItem(SEEN_K,SEEN)}catch(e){}bell();
    sheet('Bildirimler',`<div class="list">${ns.map(n=>`<button type="button" class="row" data-a="${n.oid?'order':'openCust'}" data-id="${esc(n.oid||n.cid)}"><div class="m"><div class="t">${n.at>last?'<b style="color:var(--blue)">● </b>':''}${esc(n.t)}</div><div class="d">${esc(n.d)} · ${fD(String(n.at).slice(0,10))}</div></div>${B(n.type,n.c||'')}</button>`).join('')||'<p class="empty">Bildirim yok.</p>'}</div>`,null)},
  campEdit:b=>campSheet(b.dataset.id||null),
  campDel:async b=>{if(!(await ask('Kampanya silinsin mi?','Sil',1)))return;await del('camps',b.dataset.id);if(S.media['camp-'+b.dataset.id])await del('media','camp-'+b.dataset.id);closeSheet()},
  mUp:b=>{mKey=b.dataset.k;$('#mediaIn').click()}
});
$('#mediaIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!mKey)return;try{const img=await thumb(f,mKey.startsWith('camp-')?900:mKey==='ig-avatar'?240:520);await put('media',mKey,{img,at:nowISO()});toast('Görsel kaydedildi');if(mKey.startsWith('camp-')&&$('#sheet').classList.contains('on'))campSheet(mKey.slice(5))}catch(x){toast('Görsel işlenemedi.',1)}});
const more2=A.more;A.more=()=>{more2();const l=$('#shB .list');if(l)l.insertAdjacentHTML('beforeend','<a class="row" href="#vitrin" style="color:inherit"><div class="m"><div class="t">Müşteri vitrini ve Instagram</div></div><span style="color:var(--sub)">›</span></a>')};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#trk'))$('#trk').remove()});
bell();
