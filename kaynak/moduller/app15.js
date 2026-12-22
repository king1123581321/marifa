
/* ================= MODÜL 29: Personel ekranı anahtarları · Bölüm asistanları · Yedek ve güncelleme ================= */

/* ---------------- 1) Personel ekranlarında özellik aç/kapat ---------------- */
const FEAT=[
 ['Bölümler',[
  ['b_ozet','Özet','r:ozet'],['b_satis','Satış','r:satis'],['b_musteri','Müşteriler','r:musteriler'],['b_vade','Vade takip','r:vade'],['b_urun','Ürünler ve stok','r:urunler'],
  ['b_perde','Perde','r:perde'],['b_katalog','Katalog','r:katalog'],['b_ceyiz','Çeyiz','r:ceyiz'],['b_kasa','Kasa','r:kasa'],['b_vitrin','Vitrin','r:vitrin'],['b_etiket','Etiket','r:etiket'],['b_atolye','Atölye','r:atolye']]],
 ['Satış ekranı',[
  ['s_taksit','Taksitli satış','c:[data-a="seg"][data-k="pay"][data-v="inst"]'],['s_indirim','İndirim girme','c:label.field:has(#disc)'],['s_kisayol','Kısayollar ve hazır sepetler','c:#qkCard|a:qkAdd,qkTab,bkSave'],
  ['s_beklet','Satış bekletme','a:park,parkList,unpark,parkDel'],['s_teklif','Teklif hazırlama','a:quote,qtOpen,qtConv,qtPng'],['s_hediye','Hediye çeki ve değişim kartı','a:gtNew,gtPrint,gtPng,giftBuy,giftSet,gcScan,gcUse'],
  ['s_kupon','Kupon kullanma','a:cpnOn'],['s_komut','Sesli / yazılı komut','a:vc,vcMic,vcParse,vcAI'],['s_mtm','Ölçüye dikim','a:mtm,mtmPick'],['s_qr','QR ile müşteri / müşteriye doldurt','a:qr,kiosk'],
  ['s_ekran','Müşteri ekranı bağlama','a:dispStart,dispPair,dispUnpair'],['s_kargo','Kargo','a:ship,shipLbl'],['s_onsiparis','Ön sipariş / kapora','a:preNew,preOpen,preConv'],['s_satici','Satıcı seçimi','a:seller'],['s_foto','Fotoğraftan barkod okuma','a:photo']]],
 ['Müşteriler',[
  ['m_yeni','Müşteri ekleme / düzenleme','a:cust,custNewSale'],['m_tahsilat','Tahsilat alma','a:collect'],['m_ekstre','Hesap ekstresi','a:custStmt,stmtPdf'],['m_puan','Puanlatma ve geri bildirim','a:rate,fbEnter,fbAsk'],
  ['m_davet','Davet kartı','a:refCard'],['m_tebrik','Tebrik ve kupon','a:celeb'],['m_whatsapp','WhatsApp mesajları','c:a[href^="https://wa.me"]']]],
 ['Stok',[
  ['u_yeni','Ürün ekleme / düzenleme','a:prod,prodPhoto,fabPhoto'],['u_sayim','Sayım / mal kabul','a:scan'],['u_etiket','Etiket basma','a:labels,printQ'],['u_top','Top kumaş ve parça','a:newRoll,splitRoll,parcalar,sellParca'],
  ['u_transfer','Şubeler arası transfer','a:trNew,trGo'],['u_sarf','Sarf ve yedek parça','a:supplies,spareAdd']]],
 ['Kasa ve sipariş',[
  ['k_giris','Kasaya giriş / çıkış','a:ent'],['k_gunsonu','Gün sonu','a:closeDay'],['k_vardiya','Vardiya','a:shiftOpen,shiftClose'],
  ['o_iade','İade','a:ret'],['o_iptal','Satış iptali','a:cancel'],['o_teslim','Teslim etme','a:deliver']]],
 ['Yapay zekâ',[['ai_asistan','Bölüm asistanları','c:#aiFab']]]];
const FF=()=>Object.assign({staff:{},users:{}},SET().ff||{});
function ffOn(k){if(ADMIN)return true;const f=FF(),u=window.ME&&f.users[window.ME.uid];if(u&&k in u)return !!u[k];return f.staff[k]!==false}
const featSpec=s=>{const o={r:[],a:[],c:[]};String(s).split('|').forEach(p=>{const i=p.indexOf(':'),t=p.slice(0,i),v=p.slice(i+1);if(t==='c')o.c.push(v);else o[t].push(...v.split(','))});return o};
const FEATS=FEAT.flatMap(([g,l])=>l.map(([k,n,s])=>({k,n,g,...featSpec(s)})));
let ffSig='';const ffStyle=document.createElement('style');document.head.appendChild(ffStyle);
function applyFF(){const off=ADMIN?[]:FEATS.filter(f=>!ffOn(f.k));const sig=(ADMIN?'A':'S')+off.map(f=>f.k).join(',');if(sig===ffSig)return;ffSig=sig;
  ffStyle.textContent=off.map(f=>[...f.a.map(a=>`[data-a="${a}"]`),...f.r.map(r=>`#nav a[data-r="${r}"]`),...f.c].join(',')).filter(Boolean).map(s=>s+'{display:none!important}').join('\n');
  if(!ADMIN&&off.some(f=>f.r.includes(route())))location.hash='#'+(['satis','ozet','musteriler'].find(r=>ffOn(FEATS.find(f=>f.r.includes(r)).k))||'ozet')}
setInterval(()=>{if(MODE!=='wait')applyFF()},800);
window.addEventListener('hashchange',()=>{if(!ADMIN&&MODE!=='wait'&&FEATS.some(f=>!ffOn(f.k)&&f.r.includes(route())))location.hash='#'+(['satis','ozet','musteriler'].find(r=>ffOn(FEATS.find(f=>f.r.includes(r)).k))||'ozet')});
for(const f of FEATS){for(const a of f.a){const o=A[a];if(typeof o==='function')A[a]=function(...x){if(!ffOn(f.k))return toast('Bu özellik yönetici tarafından kapatıldı.',1);return o.apply(this,x)}}
  for(const r of f.r){const v=V[r];if(typeof v==='function')V[r]=function(){if(!ffOn(f.k))return '<div class="card"><p class="empty">Bu bölüm yönetici tarafından kapatıldı.</p></div>';return v.apply(this,arguments)}}}
let FFT='staff';
function ffCard(){const f=FF(),us=vals('users').filter(u=>u.id!==(window.ME&&window.ME.uid)&&['staff'].includes(u.role));const tgt=FFT==='staff'?f.staff:(f.users[FFT]||{});
  const val=k=>FFT==='staff'?tgt[k]!==false:(k in tgt?!!tgt[k]:f.staff[k]!==false);
  return `<div class="card" style="margin-top:16px" id="ffCard"><h2>Personel ekranları</h2><p class="muted">Personelin göreceği bölümleri ve düğmeleri seçin. Kapattıklarınız onların ekranında hiç görünmez ve kullanılamaz. Sizin ekranınız değişmez.</p>
   ${us.length?`<div class="field"><span>Kim için</span><select id="ffT"><option value="staff" ${FFT==='staff'?'selected':''}>Tüm personel (varsayılan)</option>${us.map(u=>`<option value="${esc(u.id)}" ${FFT===u.id?'selected':''}>${esc(u.name||u.email)} (kişiye özel)</option>`).join('')}</select></div>`:''}
   <div class="acts" style="margin:6px 0 10px"><button type="button" class="btn s" data-a="ffAll" data-v="1">Hepsini aç</button><button type="button" class="btn s" data-a="ffAll" data-v="0">Hepsini kapat</button>${FFT!=='staff'?'<button type="button" class="btn s" data-a="ffReset">Varsayılana dön</button>':''}</div>
   ${FEAT.map(([g,l])=>`<h3 style="margin:14px 0 4px;font-size:15px">${esc(g)}</h3><div class="list">${l.map(([k,n])=>`<label class="row" style="cursor:pointer"><div class="m"><div class="t" style="font-weight:500">${esc(n)}</div></div><input type="checkbox" class="ffChk" data-k="${k}" ${val(k)?'checked':''} style="width:auto;transform:scale(1.25)"></label>`).join('')}</div>`).join('')}</div>`}
async function ffSave(mut){const f=clone(FF());mut(f);await put('settings','main',{...clone(SET()),ff:f});audit('Personel ekranı ayarı değişti',FFT==='staff'?'tüm personel':cname?.(FFT)||FFT)}
document.addEventListener('change',e=>{if(e.target.id==='ffT'){FFT=e.target.value;schedule();return}
  if(e.target.classList&&e.target.classList.contains('ffChk')&&ADMIN){const k=e.target.dataset.k,v=e.target.checked;ffSave(f=>{if(FFT==='staff')f.staff[k]=v;else(f.users[FFT]=f.users[FFT]||{})[k]=v})}});
A.ffAll=b=>{const v=b.dataset.v==='1';ffSave(f=>{const t=FFT==='staff'?f.staff:(f.users[FFT]=f.users[FFT]||{});FEATS.forEach(x=>t[x.k]=v)})};
A.ffReset=()=>ffSave(f=>{delete f.users[FFT]});

/* ---------------- 2) Bölüm yapay zekâları ---------------- */
const AIBASE=`Sen MARİFA mağaza yönetim uygulamasının içindeki bir yapay zekâ asistanısın. Mağaza İstanbul'da ev tekstili (nevresim, çarşaf, havlu, perde, kumaş), züccaciye ve bebe giyim satıyor; taksitli satış ve çeyiz müşterisi çok.
Kurallar: Türkçe, kısa ve uygulanabilir yaz; madde işaretleri kullan. Sana verilen verinin dışında rakam uydurma; veri yoksa "veride yok" de. Müşteriler gizlilik için M1, M2 gibi kodlarla verilir; yanıtta da bu kodları kullan.
Tutarlar Türk lirasıdır. Hukuki, vergi ya da tıbbi konularda kesin hüküm verme, uzmana yönlendir. Uygulamada olmayan bir özelliği varmış gibi anlatma.`;
const ASST={
 ozet:{n:'Genel asistan',i:'✦',d:'Günün özeti, öncelikler ve öneriler',k:`Mağaza sahibinin sağ kolusun. Günün durumunu özetler, en önemli 3 işi önerirsin.`,t:['Bugünün özeti ve en önemli 3 iş','Bu hafta satışları artırmak için ne yapayım?','Dünle bugünü karşılaştır']},
 satis:{n:'Satış asistanı',i:'🛒',d:'Sepete öneri, ikna, ödeme seçenekleri',k:`Kasadaki satış danışmanısın. Sepete uygun tamamlayıcı ürünler önerir (nevresime çarşaf, alez, yastık; havluya bornoz), müşteriye ödeme seçeneklerini sade anlatır, itirazlara kibar cevap verirsin. İndirimi ancak yetki varsa öner.`,t:['Bu sepete ne ekleyebilirim?','Müşteriye taksit seçeneklerini nasıl anlatayım?','"Pahalı" diyen müşteriye ne diyeyim?']},
 musteriler:{n:'Müşteri asistanı',i:'👥',d:'Kampanya mesajı, sadakat, geri kazanım',k:`Müşteri ilişkileri uzmanısın. Uzun süredir gelmeyen müşterileri geri kazanma, doğum günü ve evlilik yıldönümü mesajları, kampanya duyuruları yazarsın. Mesajlar WhatsApp için kısa, samimi ve KVKK'ya uygun olmalı (yalnızca izin veren müşteriye).`,t:['Uzun süredir gelmeyenler için mesaj yaz','Yeni sezon kampanya mesajı yaz','En değerli müşterilerim kimler?']},
 vade:{n:'Tahsilat asistanı',i:'📅',d:'Kimi arayayım, nasıl hatırlatayım',k:`Tahsilat sorumlususun. Geciken taksitleri gecikme süresi ve tutara göre önceliklendirir, kibar ama net hatırlatma mesajları yazar, yapılandırma önerirsin. Tehdit içeren dil kullanmazsın; yasal süreç için mağaza sahibine yönlendirirsin.`,t:['Bugün kimleri hangi sırayla aramalıyım?','Nazik bir hatırlatma mesajı yaz','Ödeyemeyen müşteriye yapılandırma önerisi']},
 urunler:{n:'Stok asistanı',i:'📦',d:'Sipariş önerisi, yavaş gidenler, ürün açıklaması',k:`Stok ve satın alma uzmanısın. Kritik stokları, hızlı satanları ve yavaş gidenleri değerlendirir, toptancıya sipariş listesi ve yavaş gidenler için kampanya önerirsin. Ev tekstilinde sezon (çeyiz sezonu ilkbahar-yaz, kış battaniye) etkisini hesaba katarsın.`,t:['Toptancıya ne sipariş vermeliyim?','Yavaş giden ürünler için kampanya öner','Seçili ürün için satış açıklaması yaz']},
 finans:{n:'Finans asistanı',i:'💰',d:'Kâr, gider, nakit akışı yorumu',k:`Mali danışmansın. Kâr/zarar, gider ve nakit akışını yorumlar, marjı artırma ve gideri azaltma önerileri verirsin. Vergi konusunda kesin hüküm vermez, mali müşavire yönlendirirsin.`,t:['Bu ayı yorumla ve 3 öneri ver','Kâr marjımı nasıl artırırım?','Nakit akışımda risk var mı?']},
 kasa:{n:'Kasa asistanı',i:'🧾',d:'Gün sonu kontrolü, kasa farkı',k:`Kasa kontrol sorumlususun. Gün sonu öncesi kontrol listesi verir, kasa farklarının olası nedenlerini sıralarsın.`,t:['Gün sonu kontrol listesi','Kasa farkı çıktı, nereye bakayım?']},
 ceyiz:{n:'Çeyiz asistanı',i:'💍',d:'Bütçeye göre çeyiz listesi',k:`Çeyiz danışmanısın. Bütçe ve ev büyüklüğüne göre mağazadaki ürünlerden çeyiz listesi önerir, öncelik sırası verirsin.`,t:['50.000 TL bütçeyle çeyiz listesi öner','Çeyizde unutulanlar neler?']},
 perde:{n:'Perde asistanı',i:'🪟',d:'Ölçü kontrolü, kumaş hesabı',k:`Perde ustasısın. Pile oranı, kumaş eni, etek ve kapak payını açıklar, ölçü hatalarını yakalamaya yardım edersin.`,t:['Bu ölçüde kaç metre kumaş gerekir?','Ölçü alırken nelere dikkat edilmeli?']},
 atolye:{n:'Atölye asistanı',i:'🧵',d:'İş sırası ve teslim planı',k:`Atölye şefisin. Bekleyen dikim işlerini teslim tarihine göre sıralar, gecikme riskini belirtirsin.`,t:['Bugün hangi işlere öncelik verelim?','Geciken işler için müşteriye mesaj yaz']},
 etiket:{n:'Pazarlama asistanı',i:'📣',d:'Sosyal medya, vitrin, etiket metni',k:`Pazarlama uzmanısın. Instagram/WhatsApp durum metinleri, vitrin düzeni ve etiket sloganları yazarsın.`,t:['Bu hafta için 3 Instagram gönderisi yaz','Vitrin düzeni öner']},
 vitrin:null,katalog:null,
 ayarlar:{n:'Yardım asistanı',i:'❓',d:'Uygulamayı kullanma yardımı',k:`MARİFA kullanım rehberisin. Ayarların ne işe yaradığını, bir işin uygulamada hangi ekrandan yapılacağını adım adım anlatırsın.`,t:['Personeli nasıl eklerim?','Yedekler nerede tutuluyor?','Kuma etiketini nasıl tanıtırım?']}};
ASST.vitrin=ASST.etiket;ASST.katalog=ASST.etiket;
const AIC=()=>Object.assign({},SET().ai||{});
const asstOn=r=>ASST[r]&&ffOn('ai_asistan')&&(AIC()[r]||{}).off!==true&&aiReady();
function aiReady(){return !!(window.MARIFA_LOCAL||(window.MARIFA_AI_URL&&window.firebase)||SM)}
function tokens(){const m=new Map(),r=new Map();return {t:(id,name)=>{if(!m.has(id)){const k='M'+(m.size+1);m.set(id,k);r.set(k,name||k)}return m.get(id)},back:s=>String(s).replace(/\bM(\d{1,4})\b/g,(x)=>r.has(x)?r.get(x):x)}}
const tl=k=>Math.round((k||0)/100);
function digest(r,T){const c=calc(),t=today(),d={tarih:t,rol:ADMIN?'yönetici':'personel'};
  const sales=pre=>Object.values(S.orders).filter(o=>o.status!=='cancel'&&(o.date||'').startsWith(pre)).reduce((a,o)=>a+(o.totalK||0),0);
  d.satis={bugun:tl(sales(t)),dun:tl(sales(addDays(t,-1))),buay:tl(sales(t.slice(0,7)))};
  if(typeof GOALS==='function'){const g=GOALS();if(g.d||g.m)d.hedef={gunluk:tl(g.d),aylik:tl(g.m)}}
  if(['ozet','vade','musteriler'].includes(r)){const late=[];vals('orders').filter(o=>o.type==='inst'&&o.status!=='cancel').forEach(o=>(o.inst||[]).forEach(i=>{if(!i.off&&i.paid<i.amt&&i.due<t)late.push({m:T.t(o.cid,cname(o.cid)),gun:Math.round((Date.parse(t)-Date.parse(i.due))/864e5),tl:tl(i.amt-i.paid),takip:(o.col||{}).st||'normal'})}));
    late.sort((a,b)=>b.gun*b.tl-a.gun*a.tl);d.geciken={adet:late.length,toplam:late.reduce((a,x)=>a+x.tl,0),ilk15:late.slice(0,15)}}
  if(r==='musteriler'||r==='ozet'){const last={};vals('orders').forEach(o=>{if(o.cid&&o.status!=='cancel'&&(!last[o.cid]||o.date>last[o.cid].d))last[o.cid]={d:o.date,t:(last[o.cid]?.t||0)+(o.totalK||0)};else if(o.cid&&last[o.cid])last[o.cid].t+=o.totalK||0});
    d.musteri={toplam:vals('customers').length,gelmeyen90:Object.entries(last).filter(([,x])=>x.d<addDays(t,-90)).slice(0,15).map(([id,x])=>({m:T.t(id,cname(id)),son:x.d})),enDegerli:Object.entries(last).sort((a,b)=>b[1].t-a[1].t).slice(0,8).map(([id,x])=>({m:T.t(id,cname(id)),ciro:tl(x.t)}))};
    if(typeof celebs==='function')try{d.kutlama=celebs().slice(0,8).map(x=>({m:T.t(x.id||x.cid,x.name||cname(x.cid)),tur:x.kind||x.t}))}catch(e){}}
  if(['urunler','ozet','etiket','vitrin','katalog','satis','ceyiz'].includes(r)){const from=addDays(t,-30),sold={};vals('orders').forEach(o=>{if(o.status==='cancel'||(o.date||'')<from)return;(o.lines||[]).forEach(l=>{if(l.pid)sold[l.pid]=(sold[l.pid]||0)+(l.u==='m'?l.qty/100:l.qty)})});
    const ps=vals('products').map(p=>({ad:p.name,var:pvar(p),kat:p.cat||'',fiyat:tl(p.priceK)+(U(p)==='m'?'/m':''),stok:U(p)==='m'?Math.round((c.st[p.id]??0)/100)+' m':(c.st[p.id]??0),min:p.min||0,satis30:Math.round((sold[p.id]||0)*10)/10}));
    d.urun={adet:ps.length,kritik:ps.filter(p=>parseFloat(p.stok)<=p.min).slice(0,20),cokSatan:ps.slice().sort((a,b)=>b.satis30-a.satis30).slice(0,12),satmayan:ps.filter(p=>!p.satis30&&parseFloat(p.stok)>0).slice(0,12)};
    if(r==='ceyiz')d.urun.liste=ps.filter(p=>parseFloat(p.stok)>0).slice(0,80).map(p=>({ad:p.ad,var:p.var,fiyat:p.fiyat,kat:p.kat}))}
  if(r==='satis')d.sepet=UI.cart.map(l=>({ad:l.name,var:l.var||'',adet:l.u==='m'?(l.qty/100)+' m':l.qty,tl:tl(lineAmt(l))}));
  if(r==='finans'&&ADMIN){try{const pi=profitIn(t.slice(0,7)+'-01',t);d.kar={ciro:tl(pi.rev),maliyet:tl(pi.cost),brut:tl(pi.prof),indirim:tl(pi.disc),kategoriler:Object.entries(pi.cats).map(([k,x])=>({k,ciro:tl(x.rev),kar:tl(x.rev-x.cost)}))};
    const pm=new Date(+t.slice(0,4),+t.slice(5,7)-2,1),pf=pm.getFullYear()+'-'+String(pm.getMonth()+1).padStart(2,'0');const pp=profitIn(pf+'-01',pf+'-31');d.gecenAy={ciro:tl(pp.rev),brut:tl(pp.prof)};
    d.gider=tl(vals('expenses').filter(x=>(x.date||'').startsWith(t.slice(0,7))).reduce((a,x)=>a+(x.amtK||0),0));const sv=stockValue();d.stokDegeri={maliyet:tl(sv.cost),satis:tl(sv.ret),yavas:tl(sv.dead)}}catch(e){}}
  if(r==='kasa'){try{const cd=cashDay(t);d.kasa={giris:tl(cd.in||cd.inK),cikis:tl(cd.out||cd.outK)}}catch(e){}}
  if(r==='atolye'||r==='perde'){d.isler=vals('wjobs').filter(w=>w.stage!=='teslim').slice(0,25).map(w=>({is:w.title||w.name||w.kind||'iş',asama:w.stage,teslim:w.due||''}))}
  if(r==='ayarlar')d.not='Kullanıcı uygulama kullanımıyla ilgili soru soruyor.';
  if(!ADMIN)delete d.kar;
  return d}
async function AIQ(system,messages){
  if(window.MARIFA_LOCAL){const r=await window.MARIFA_LOCAL.call('/api/ai/sohbet',{system,messages});return r.text||''}
  if(window.MARIFA_AI_URL&&window.firebase){const tk=await firebase.auth().currentUser.getIdToken();const r=await fetch(window.MARIFA_AI_URL,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tk},body:JSON.stringify({chat:{system,messages}})});const j=await r.json();if(!r.ok)throw new Error(j.error||'Yapay zekâ yanıt vermedi');return j.text||''}
  if(SM){const conv=messages.map(m=>(m.role==='user'?'Kullanıcı: ':'Asistan: ')+m.content).join('\n\n');const j=await SM.json(system+'\n\n'+conv+'\n\nYanıtını {"cevap":"..."} biçiminde ver.');return (j&&(j.cevap||j.answer))||''}
  throw new Error('Yapay zekâ bağlı değil')}
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^#{1,3} (.+)$/gm,'<b>$1</b>').replace(/^[-•*] (.+)$/gm,'• $1').replace(/\n/g,'<br>');
const CHAT={};let CHATR='';
function asstSheet(r,pre){const a=ASST[r];if(!a)return;CHATR=r;const h=CHAT[r]=CHAT[r]||[];
  sheet(a.i+' '+a.n,`<p class="muted" style="margin-top:0">${esc(a.d)}</p><div id="aiLog" style="display:flex;flex-direction:column;gap:10px;max-height:46vh;overflow:auto;margin-bottom:10px">${h.map(m=>`<div style="align-self:${m.role==='user'?'flex-end':'flex-start'};max-width:92%;padding:10px 13px;border-radius:16px;background:${m.role==='user'?'var(--blue,#0a84ff);color:#fff':'var(--bg)'};font-size:15px;line-height:1.45">${m.role==='user'?esc(m.show||m.content):md(m.show||m.content)}</div>`).join('')||''}</div>
   ${h.length?'':`<div class="qkt" style="flex-wrap:wrap">${a.t.map(t=>`<button type="button" data-a="aiTask" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`}
   <div style="display:flex;gap:8px;margin-top:10px"><input id="aiIn" placeholder="Bir şey sorun…" autocomplete="off" style="flex:1"><button type="button" class="btn p" data-a="aiSend">Gönder</button></div>
   ${h.length?'<div class="acts" style="margin-top:8px"><button type="button" class="btn s" data-a="aiNew">Yeni sohbet</button><button type="button" class="btn s" data-a="aiCopy">Son yanıtı kopyala</button></div>':''}
   <p class="muted" style="font-size:12px;margin-top:8px">${window.MARIFA_LOCAL?'Yanıtlar kendi sunucunuzdaki yapay zekâdan gelir.':''} Müşteri adları yapay zekâya gönderilmez; kodla gider.</p>`);
  setTimeout(()=>{const l=$('#aiLog');if(l)l.scrollTop=l.scrollHeight;const i=$('#aiIn');if(i){i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();A.aiSend()}};if(pre){i.value=pre;A.aiSend()}}},30)}
let AIBUSY=false;
A.aiSend=async()=>{const i=$('#aiIn'),q=(i&&i.value||'').trim();if(!q||AIBUSY)return;const r=CHATR,a=ASST[r],h=CHAT[r];AIBUSY=true;
  const T=tokens(),dg=digest(r,T),note=((AIC()[r]||{}).note||'').trim();
  const system=AIBASE+'\n\nGörevin: '+a.k+(note?'\n\nMağaza sahibinin bu asistana özel talimatları (bunlara uy):\n'+note:'')+'\n\nGüncel mağaza verisi (JSON):\n'+JSON.stringify(dg);
  h.push({role:'user',content:q});asstSheet(r);const l=$('#aiLog');if(l){l.insertAdjacentHTML('beforeend','<div id="aiWait" class="muted" style="font-size:14px">Düşünüyor… (yerel modelde 30–90 sn sürebilir)</div>');l.scrollTop=l.scrollHeight}
  try{const ans=await AIQ(system,h.map(m=>({role:m.role,content:m.content})));h.push({role:'assistant',content:ans,show:T.back(ans)})}
  catch(e){h.push({role:'assistant',content:'',show:'⚠️ '+(e.message||'Yanıt alınamadı')})}
  AIBUSY=false;if(CHATR===r&&document.querySelector('#sheet.on'))asstSheet(r)};
A.aiTask=b=>{const i=$('#aiIn');if(i){i.value=b.dataset.t;A.aiSend()}};
A.aiNew=()=>{CHAT[CHATR]=[];asstSheet(CHATR)};
A.aiCopy=()=>{const h=CHAT[CHATR]||[],l=[...h].reverse().find(m=>m.role==='assistant');if(l)navigator.clipboard?.writeText(l.show||l.content).then(()=>toast('Kopyalandı'))};
A.aiOpen=()=>{const r=route();if(!asstOn(r))return toast('Bu bölümde asistan kapalı.',1);asstSheet(r)};
(()=>{const b=document.createElement('button');b.id='aiFab';b.dataset.a='aiOpen';b.title='Bölüm asistanı';b.textContent='✦';
  b.style.cssText='position:fixed;right:16px;z-index:29;width:52px;height:52px;border-radius:50%;border:0;background:linear-gradient(135deg,#5E5CE6,#BF5AF2);color:#fff;font-size:22px;box-shadow:0 8px 24px rgba(94,92,230,.35);cursor:pointer;display:none';document.body.appendChild(b);
  setInterval(()=>{const r=route(),on=MODE!=='wait'&&asstOn(r)&&!document.querySelector('#sheet.on');b.style.display=on?'block':'none';const nav=document.getElementById('nav'),cb=document.getElementById('cartBar');const navH=nav&&getComputedStyle(nav).position==='fixed'&&nav.getBoundingClientRect().top>innerHeight/2?nav.offsetHeight:0;
    b.style.bottom=(navH+16+(cb&&cb.classList.contains('on')?cb.offsetHeight+12:0))+'px'},500)})();

/* Görevlendirme: asistanların her gün kendiliğinden hazırladığı iş listeleri (Özet) */
function dailyTasks(){const t=today(),out=[],T=tokens();
  if(asstOn('vade')&&(AIC().vade||{}).auto!==false){const d=digest('vade',T).geciken;if(d&&d.adet)out.push({r:'vade',t:'Bugün aranacaklar',items:d.ilk15.slice(0,5).map(x=>`${esc(T.back(x.m))} · ${x.gun} gün · ${x.tl.toLocaleString('tr-TR')} ₺`),q:'Bugün kimleri hangi sırayla aramalıyım? Her biri için kısa bir hatırlatma mesajı da yaz.'})}
  if(asstOn('urunler')&&(AIC().urunler||{}).auto!==false){const u=digest('urunler',T).urun;if(u&&u.kritik.length)out.push({r:'urunler',t:'Sipariş verilmesi gerekenler',items:u.kritik.slice(0,5).map(p=>`${esc(p.ad)}${p.var?' · '+esc(p.var):''} · stok ${esc(String(p.stok))}`),q:'Toptancıya ne sipariş vermeliyim? Miktar önerisiyle liste yap.'})}
  if(asstOn('musteriler')&&(AIC().musteriler||{}).auto!==false){const m=digest('musteriler',T).musteri;if(m&&m.gelmeyen90.length)out.push({r:'musteriler',t:'Geri kazanılacak müşteriler',items:m.gelmeyen90.slice(0,5).map(x=>`${esc(T.back(x.m))} · son alışveriş ${fD(x.son)}`),q:'Uzun süredir gelmeyen müşteriler için kısa ve samimi bir WhatsApp mesajı yaz.'})}
  if(asstOn('etiket')&&(AIC().etiket||{}).auto!==false){const u=digest('urunler',T).urun;if(u&&u.satmayan.length)out.push({r:'etiket',t:'Kampanyaya alınacaklar',items:u.satmayan.slice(0,4).map(p=>esc(p.ad)+(p.var?' · '+esc(p.var):'')),q:'Son 30 günde satmayan ürünler için kampanya ve Instagram metni öner.'})}
  return out}
const ozet29=V.ozet;V.ozet=()=>{const h=ozet29();if(!ffOn('ai_asistan')||!aiReady())return h;const ts=dailyTasks();if(!ts.length)return h;
  return h+`<div class="card" style="margin-top:16px"><h2>✦ Asistanların bugünkü görevleri</h2>${ts.map(x=>`<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>${ASST[x.r].i} ${esc(x.t)}</b><button class="btn s" data-a="aiGo" data-r="${x.r}" data-q="${esc(x.q)}">Asistana sor</button></div><div class="muted" style="font-size:14px;margin-top:4px">${x.items.join('<br>')}</div></div>`).join('')}</div>`};
A.aiGo=b=>{const r=b.dataset.r;location.hash='#'+r;setTimeout(()=>asstSheet(r,b.dataset.q),250)};

/* Eğitim: sahip her asistana talimat yazar, aç/kapat ve günlük görev seçer */
function aiCard(){const c=AIC(),ks=[...new Set(Object.keys(ASST).filter(k=>ASST[k]).map(k=>ASST[k].n))].map(n=>Object.keys(ASST).find(k=>ASST[k]&&ASST[k].n===n));
  return `<div class="card" style="margin-top:16px"><h2>✦ Yapay zekâ asistanları</h2><p class="muted">Her bölümün kendi asistanı var. Talimat yazarak onu mağazanıza göre eğitin (ör. "Taksitte en fazla 6 ay öner", "Müşteriye hep 'efendim' diye hitap et"). ${aiReady()?'':'<b>Yapay zekâ bağlı değil:</b> bilgisayar sürümünde Ollama’yı kurun ya da bulutta yapay zekâyı açın.'}</p>
  <div class="list">${ks.map(k=>{const a=ASST[k],x=c[k]||{};return `<details class="row" style="display:block"><summary style="cursor:pointer;list-style:none;display:flex;gap:10px;align-items:center"><span style="font-size:20px">${a.i}</span><div class="m"><div class="t">${esc(a.n)}</div><div class="d">${esc(a.d)}${x.off?' · kapalı':''}${x.note?' · eğitildi':''}</div></div></summary>
   <form class="aiF" data-k="${k}" style="margin-top:10px"><label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="on" ${x.off?'':'checked'} style="width:auto"> <span style="margin:0">Açık</span></label>
   ${['vade','urunler','musteriler','etiket'].includes(k)?`<label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="auto" ${x.auto===false?'':'checked'} style="width:auto"> <span style="margin:0">Her gün Özet'e iş listesi hazırlasın</span></label>`:''}
   <label class="field"><span>Talimatlar (eğitim)</span><textarea name="note" rows="4" placeholder="Bu asistan nasıl davransın, neye dikkat etsin?">${esc(x.note||'')}</textarea></label><button class="btn p s">Kaydet</button></form></details>`}).join('')}</div></div>`}
document.addEventListener('submit',async e=>{if(!e.target.classList||!e.target.classList.contains('aiF'))return;e.preventDefault();if(!ADMIN)return;const k=e.target.dataset.k,f=Object.fromEntries(new FormData(e.target)),c=clone(AIC());
  c[k]={off:!f.on,auto:f.auto!==undefined?true:(['vade','urunler','musteriler','etiket'].includes(k)?false:undefined),note:String(f.note||'').slice(0,2000)};
  await put('settings','main',{...clone(SET()),ai:c});audit('Asistan eğitildi',ASST[k].n);toast(ASST[k].n+' kaydedildi')});

/* ---------------- 3) Yedek ve güncelleme (sunuculu sürümler) ---------------- */
let YD=null,YDT=0;
async function ydLoad(force){if(!window.MARIFA_LOCAL||!ADMIN)return;if(!force&&Date.now()-YDT<8000)return;YDT=Date.now();try{const a=await window.MARIFA_LOCAL.call('/api/yedek/durum');let g={};try{g=await window.MARIFA_LOCAL.call('/api/guncelleme/durum')}catch(e){}YD={...a,gun:g};schedule()}catch(e){}}
function ydCard(){if(!window.MARIFA_LOCAL)return `<div class="card" style="margin-top:16px"><h2>Yedek ve güncelleme</h2><p class="muted">Otomatik Google Drive yedeği ve otomatik güncelleme, MARİFA'nın bilgisayar, telefon ve bulut sürümlerinde çalışır. Bu sürümde <b>Şifreli yedek indir</b> düğmesini kullanın.</p></div>`;
  setTimeout(()=>ydLoad(),0);const y=YD,g=y&&y.gun||{};
  const gs={dogrulandi:'Son güncelleme doğrulandı, veriler eksiksiz.','geri-yuklendi':'Son güncellemeden sonra eksik veri bulundu ve yedek otomatik geri yüklendi.',bekliyor:'Güncelleme bekleniyor.'}[g.state]||(g.state?'Durum: '+g.state:'');
  return `<div class="card" style="margin-top:16px" id="ydCard"><h2>Yedek ve güncelleme</h2>${!y?'<p class="muted">Yükleniyor…</p>':`
   <div class="row"><div class="m"><div class="t">Sürüm ${esc(y.surum||'')}</div><div class="d">${esc(gs)}</div></div></div>
   <div class="row"><div class="m"><div class="t">Otomatik şifreli yedek</div><div class="d">${y.sifre?'Açık · her gün ve her güncellemeden önce':'Kapalı · yedek şifresi belirleyin'}${y.last?' · son: '+esc(new Date(y.last.at).toLocaleString('tr-TR')):''}</div></div>${(typeof ROLE!=='undefined'&&ROLE==='owner')||!window.ME?`<button class="btn s" data-a="ydPw">${y.sifre?'Şifreyi değiştir':'Şifre belirle'}</button>`:''}</div>
   <div class="row"><div class="m"><div class="t">Google Drive</div><div class="d">${y.drive.bagli?'Bağlı · yedekler "MARİFA Yedekler" klasörüne yükleniyor (son 30 saklanır)':y.drive.kod?`Telefonunuzda <b>${esc(y.drive.kod.url)}</b> adresini açıp <b style="font-size:18px;letter-spacing:.1em">${esc(y.drive.kod.user)}</b> kodunu girin`:'Bağlı değil'}${y.last&&y.last.driveErr?' · son yükleme hatası: '+esc(y.last.driveErr):''}</div></div>${(typeof ROLE!=='undefined'&&ROLE==='owner')||!window.ME?(y.drive.bagli?'<button class="btn s d" data-a="ydDriveOff">Kes</button>':'<button class="btn s" data-a="ydDrive">Bağla</button>'):''}</div>
   ${(typeof ROLE!=='undefined'&&ROLE==='owner')&&LMODE!=='bulut'?`<div class="row"><div class="m"><div class="t">Bulut sunucusu</div><div class="d">${LMODE==='magaza'?'Bağlı · internet kesilince bu bilgisayar yerelde devam eder':'Bağlı değil · yalnızca bu bilgisayar'}</div></div><button class="btn s" data-a="ydCloud">${LMODE==='magaza'?'Değiştir':'Bağla'}</button></div>`:''}
   <div class="acts" style="margin-top:10px"><button class="btn p" data-a="ydNow">Şimdi yedekle</button><button class="btn" data-a="ydGet">Son yedeği bu cihaza indir</button></div>
   <p class="muted" style="margin-top:8px">Yedekler uygulamanın "Şifreli yedek" biçimindedir; Ayarlar › Yedekten geri yükle ile ve yedek şifresiyle açılır. Güncellemeden önce yedek alınır; güncellemeden sonra veriler kontrol edilir, eksik varsa yedek kendiliğinden geri yüklenir.</p>`}</div>`}
A.ydPw=()=>sheet('Otomatik yedek şifresi',`<p class="muted">Otomatik yedekler bu şifreyle kilitlenir. <b>Şifreyi unutursanız yedekler açılamaz</b>; güvenli bir yere yazın.</p><label class="field"><span>Şifre (en az 10 karakter, harf ve rakam)</span><input name="p" type="password" autocomplete="new-password" required></label><label class="field"><span>Tekrar</span><input name="p2" type="password" autocomplete="new-password" required></label>`,'Kaydet',async f=>{if(f.p!==f.p2){toast('Şifreler aynı değil.',1);return false}try{await window.MARIFA_LOCAL.call('/api/yedek/sifre',{password:f.p});toast('Otomatik yedek açıldı');ydLoad(true);return true}catch(e){toast(e.message,1);return false}});
A.ydDrive=()=>sheet('Google Drive bağla',`<p class="muted">Google Cloud Console'da "TV ve sınırlı giriş cihazları" türünde bir OAuth istemcisi oluşturun (KURULUM.md › Google Drive). Kimliği ve gizli anahtarı buraya yapıştırın.</p><label class="field"><span>İstemci kimliği (Client ID)</span><input name="cid" required autocomplete="off"></label><label class="field"><span>Gizli anahtar (Client secret)</span><input name="cs" required autocomplete="off"></label>`,'Bağlantı kodu al',async f=>{try{const r=await window.MARIFA_LOCAL.call('/api/drive/baslat',{cid:f.cid,cs:f.cs});
  sheet('Google Drive bağla',`<p>Telefonunuzda ya da bilgisayarınızda <b>${esc(r.url)}</b> adresini açın, Google hesabınızla girin ve şu kodu yazın:</p><div style="font-size:32px;font-weight:700;letter-spacing:.15em;text-align:center;margin:16px 0">${esc(r.user)}</div><p class="muted">Onay verince bu ekran kendiliğinden "Bağlı" olur.</p>`);
  const t=setInterval(async()=>{await ydLoad(true);if(YD&&YD.drive.bagli){clearInterval(t);closeSheet();toast('Google Drive bağlandı · ilk yedek yükleniyor')}if(!document.querySelector('#sheet.on'))clearInterval(t)},4000);return false}catch(e){toast(e.message,1);return false}});
A.ydDriveOff=async()=>{if(!(await ask('Google Drive yedeği kapatılsın mı? Drive’daki eski yedekler silinmez.','Kapat',1)))return;await window.MARIFA_LOCAL.call('/api/drive/kes',{});ydLoad(true)};
A.ydCloud=()=>sheet('Bulut sunucusuna bağlan',`<p class="muted">Bulut kurulumunun sonunda verilen adresi ve eşitleme anahtarını yazın. Boş bırakırsanız bağlantı kaldırılır.</p><label class="field"><span>Bulut adresi</span><input name="url" placeholder="https://…" autocomplete="off"></label><label class="field"><span>Eşitleme anahtarı</span><input name="tk" autocomplete="off"></label>`,'Kaydet',async f=>{try{await window.MARIFA_LOCAL.call('/api/yedek/bulut',{url:f.url,token:f.tk});toast('Kaydedildi. MARİFA’yı yeniden başlatın (sağ alttaki simge › Çıkış, sonra yeniden açın).');return true}catch(e){toast(e.message,1);return false}});
A.ydNow=async()=>{toast('Yedek alınıyor…');try{const r=await window.MARIFA_LOCAL.call('/api/yedek/simdi',{});toast('Yedek alındı'+(r.drive?' · Drive’a yüklendi':r.driveErr?' · Drive hatası':''));ydLoad(true)}catch(e){toast(e.message,1)}};
A.ydGet=async()=>{try{const base=window.MARIFA_API_BASE||'',tk=localStorage.getItem('marifa.tok');const r=await fetch(base+'/api/yedek/son',{headers:Object.assign({'X-MRF':'1'},tk?{authorization:'Bearer '+tk}:{}),credentials:base?'omit':'same-origin'});if(!r.ok)throw new Error('Yedek alınamadı');const txt=await r.text(),name=(r.headers.get('content-disposition')||'').match(/filename="([^"]+)"/)?.[1]||'MARIFA-yedek.json';
  if(window.MARIFA_NATIVE_SAVE){await window.MARIFA_NATIVE_SAVE(name,txt);toast('Yedek telefona kaydedildi: Belgeler/MARIFA')}else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);toast('Yedek indirildi')}}catch(e){toast(e.message,1)}};

const ayar29=V.ayarlar;V.ayarlar=()=>{let h=ayar29();if(!ADMIN)return h;return h+ffCard()+aiCard()+ydCard()};
/* Telefon uygulamasında: yönetici açınca son yedeği günde bir kez telefona da kaydet */
setTimeout(function phoneBk(){if(window.MARIFA_NATIVE_SAVE&&window.MARIFA_LOCAL&&ADMIN&&MODE!=='wait'){const d=today();if(localStorage.getItem('marifa.tbk')!==d){window.MARIFA_LOCAL.call('/api/yedek/son?bilgi=1').then(async i=>{if(i&&i.name&&localStorage.getItem('marifa.tbkn')!==i.name){const tk=localStorage.getItem('marifa.tok'),r=await fetch((window.MARIFA_API_BASE||'')+'/api/yedek/son',{headers:Object.assign({'X-MRF':'1'},tk?{authorization:'Bearer '+tk}:{}),credentials:'omit'});if(r.ok){await window.MARIFA_NATIVE_SAVE(i.name,await r.text());localStorage.setItem('marifa.tbkn',i.name)}}localStorage.setItem('marifa.tbk',d)}).catch(()=>{})}}setTimeout(phoneBk,10*60e3)},20e3);
/* Telefon uygulamasında sunucu değiştirme */
A.srvChange=async()=>{if(!(await ask('Bağlı olunan sunucu değiştirilsin mi? Yeniden giriş yapmanız gerekir.','Değiştir')))return;try{await firebase.auth().signOut()}catch(e){}localStorage.removeItem('marifa.api');localStorage.removeItem('marifa.tok');location.replace('baglan.html')};
const ayar29b=V.ayarlar;V.ayarlar=()=>{const h=ayar29b();if(!window.MARIFA_NATIVE)return h;return h+`<div class="card" style="margin-top:16px"><h2>Bağlantı</h2><div class="row"><div class="m"><div class="t">Sunucu</div><div class="d">${esc(window.MARIFA_API_BASE||'')} · uygulama ${esc(window.MARIFA_APP_VERSION||'')}</div></div><button class="btn s" data-a="srvChange">Değiştir</button></div></div>`};
