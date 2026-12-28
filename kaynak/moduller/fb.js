
/* ================= FIREBASE SÜRÜMÜ ================= */
/* Telefonla açılan hesaplar sunucuda 905XXXXXXXXX@tel diye tutulur; ekranda 0532 123 45 67 gibi gösterilir, satıcı adına numara yazılmaz. */
window.kGoster=e=>{const m=/^90(5\d{9})@tel$/.exec(String(e||''));return m?'0'+m[1].replace(/^(\d{3})(\d{3})(\d{2})(\d{2})$/,'$1 $2 $3 $4'):String(e||'')};
window.kKisa=e=>/@tel$/.test(String(e||''))?'Personel':String(e||'').split('@')[0];
COLS.push('wjobs');COLS.forEach(c=>{if(!S[c])S[c]={}});S.users={};
const ADMIN_COLS=['costs','alerts','invoices','smap','payables','acc','recipes','pur_invoices','cari_hareket','care_reminders','ai_ornekler','piyasa'];
const TAILOR_COLS=['wjobs','photos'],SCREEN_COLS=['display','settings','camps','media','photos'];
let MYBR='',MYNAME='',ROLE='none',FS=null,ME=null,STARTED=false,SUBS=[],EXPECT=COLS.length;
ART=location.origin+location.pathname.replace(/index\.html$/,'');

/* ---- Firestore'u uygulamanın veri arayüzüne bağlar ---- */
const strip=d=>{if(d&&typeof d==='object'&&'id' in d){const {id,...r}=d;return r}return d};
function fsAdapter(fs){
  const snapD=s=>({id:s.id,exists:s.exists,data:()=>s.data(),metadata:s.metadata});
  const wrap=ref=>({id:ref.id,path:ref.path,
    get:()=>ref.get().then(snapD),set:d=>ref.set(strip(d)),update:d=>ref.update(strip(d)),delete:()=>ref.delete(),
    onSnapshot:(n,e)=>ref.onSnapshot({includeMetadataChanges:true},s=>n(snapD(s)),e),
    acquire:async({holder,ttlMs})=>{const L=fs.collection('leases').doc(ref.path.replace(/\//g,'__'));
      try{return await fs.runTransaction(async t=>{const s=await t.get(L),now=Date.now(),d=s.exists?s.data():null;if(d&&d.exp>now&&d.holder!==holder)return {acquired:false};t.set(L,{holder,exp:now+(ttlMs||30000)});return {acquired:true}})}catch(x){return {acquired:false}}}});
  return {doc:p=>wrap(fs.doc(p)),collection:c=>{const col=fs.collection(c);return {onSnapshot:(n,e)=>col.onSnapshot({includeMetadataChanges:true},n,e),doc:id=>wrap(id?col.doc(id):col.doc())}}};
}

/* ---- Dosya indirme ve telefonda paylaşım ---- */
const DLX={save:async({filename,data})=>{
  const type=/\.png$/i.test(filename)?'image/png':/\.pdf$/i.test(filename)?'application/pdf':/\.xlsx$/i.test(filename)?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':/\.json$/i.test(filename)?'application/json':/\.html$/i.test(filename)?'text/html':'text/plain';
  const blob=data instanceof Blob?new Blob([data],{type}):new Blob([data],{type});
  if(/\.png$/i.test(filename)&&matchMedia('(pointer:coarse)').matches&&navigator.canShare){const f=new File([blob],filename,{type});if(navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:filename});return {status:'saved'}}catch(e){if(e&&e.name==='AbortError')throw {code:'declined'}}}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return {status:'saved'}}};

/* ---- Fatura / etiket okuma: isteğe bağlı sunucu fonksiyonu ---- */
const AI={limits:async()=>({images:{maxCount:2}}),json:async(prompt,opts)=>{
  const imgs=[];for(const f of ((opts&&opts.images)||[]).slice(0,2)){const d=await thumb(f,1600);imgs.push({type:'image/jpeg',data:d.split(',')[1]})}
  const tok=await ME.getIdToken();let r,j=null;try{r=await fetch(window.MARIFA_AI_URL,{method:'POST',signal:AbortSignal.timeout(270e3),headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({prompt,images:imgs})});j=await r.json()}catch(e){throw {code:'upstream_error',message:e&&e.name==='TimeoutError'?'Yapay zekâ 4,5 dakikada yanıt vermedi':'Sunucuya ulaşılamadı (internet bağlantısını kontrol edin)'}}
  if(!r.ok||!j||j.error)throw {code:r.status===403?'not_granted':'upstream_error',message:j&&j.error};return j}};

/* ---- Giriş ekranı ---- */
function gate(html){let g=$('#gate');if(!g){g=document.createElement('div');g.id='gate';document.body.appendChild(g)}
  g.innerHTML=`<style>#gate{position:fixed;inset:0;z-index:90;background:var(--bg);display:grid;place-items:center;padding:24px;overflow:auto}#gate .in{width:min(420px,100%)}#gate h1{font-size:34px;letter-spacing:.04em;margin:0 0 4px}#gate .card{margin-top:18px}</style><div class="in"><h1>MARİFA</h1><p class="muted">${esc(SET().name||'Mağaza paneli')}</p>${html}</div>`;return g}
function hideGate(){$('#gate')?.remove()}
function showLogin(msg){gate(`<form class="card" id="lgF" novalidate><label class="field"><span>E-posta</span><input name="e" type="email" autocomplete="username" required></label><label class="field"><span>Şifre</span><input name="p" type="password" autocomplete="current-password" required></label>${msg?`<p style="color:var(--red)">${esc(msg)}</p>`:''}<button class="btn p w">Giriş yap</button><button type="button" class="btn w" id="lgR" style="margin-top:8px">Şifremi unuttum</button></form><p class="muted" style="margin-top:14px">Hesabınız yoksa mağaza sahibinden sizin için hesap açmasını isteyin.</p>`);
  $('#lgF').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));try{await firebase.auth().signInWithEmailAndPassword(f.e.trim(),f.p)}catch(x){if(x&&x.code==='auth/multi-factor-auth-required'&&x.resolver)return showMfa(x.resolver);if(x&&x.code==='auth/too-many-requests')return showLogin('Çok fazla hatalı deneme. Güvenlik için hesap geçici olarak kilitlendi; biraz sonra tekrar deneyin ya da şifrenizi sıfırlayın.');showLogin(x&&/password|credential|user/i.test(x.code||'')?'E-posta ya da şifre hatalı.':'Giriş yapılamadı: '+(x.code||x.message||''))}};
  $('#lgR').onclick=async()=>{const e=$('#lgF [name=e]').value.trim();if(!e)return toast('Önce e-posta adresinizi yazın.',1);try{await firebase.auth().sendPasswordResetEmail(e);toast('Şifre sıfırlama bağlantısı gönderildi')}catch(x){toast('Gönderilemedi: '+(x.code||''),1)}}}
function showMfa(res){const h=(res.hints||[]).find(x=>x.factorId==='totp')||res.hints[0];gate(`<form class="card" id="mfF"><h2>İki adımlı doğrulama</h2><p class="muted">Doğrulama uygulamasındaki (Google Authenticator, Microsoft Authenticator vb.) 6 haneli kodu girin.</p><label class="field"><span>Kod</span><input name="c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required style="font-size:24px;letter-spacing:.3em;text-align:center"></label><button class="btn p w">Doğrula</button><button type="button" class="btn w" id="mfX" style="margin-top:8px">Vazgeç</button></form>`);
  setTimeout(()=>$('#mfF [name=c]')?.focus(),50);$('#mfX').onclick=()=>showLogin();
  $('#mfF').onsubmit=async e=>{e.preventDefault();const c=e.target.c.value.replace(/\D/g,'');try{const as=firebase.auth.TotpMultiFactorGenerator.assertionForSignIn(h.uid,c);await res.resolveSignIn(as)}catch(x){toast(x&&x.code==='auth/invalid-verification-code'?'Kod yanlış.':'Doğrulanamadı: '+(x.code||''),1)}}}
function showVerify(u){gate(`<div class="card"><h2>E-postanızı doğrulayın</h2><p>Güvenlik için <b>${esc(u.email||'')}</b> adresine gelen doğrulama bağlantısına tıklamanız gerekiyor.</p><p class="muted">E-posta gelmediyse istenmeyen (spam) klasörüne bakın.</p><button class="btn p w" id="vfS">Doğrulama e-postası gönder</button><button class="btn w" id="vfD" style="margin-top:8px">Doğruladım, devam et</button><button class="btn w" id="lgO" style="margin-top:8px">Çıkış yap</button></div>`);
  $('#lgO').onclick=()=>firebase.auth().signOut();$('#vfS').onclick=async()=>{try{await u.sendEmailVerification();toast('Doğrulama e-postası gönderildi')}catch(x){toast(x.code==='auth/too-many-requests'?'Çok sık istendi; birkaç dakika sonra deneyin.':'Gönderilemedi: '+(x.code||''),1)}};
  $('#vfD').onclick=async()=>{try{await u.reload();if(firebase.auth().currentUser.emailVerified){await firebase.auth().currentUser.getIdToken(true);location.reload()}else toast('Henüz doğrulanmamış görünüyor.',1)}catch(x){toast('Kontrol edilemedi.',1)}}}
function showWaiting(){gate(`<div class="card"><h2>Hesabınız onay bekliyor</h2><p class="muted">Mağaza sahibi Ayarlar › Kullanıcılar bölümünden size rol verince bu ekran kendiliğinden açılır.</p><p class="muted">${esc(ME.email||'')}</p><button class="btn w" id="lgO">Çıkış yap</button></div>`);$('#lgO').onclick=()=>firebase.auth().signOut()}
function showSetup(){gate(`<div class="card"><h2>İlk kurulum</h2><p>Bu mağazada henüz sahip yok. <b>${esc(ME.email||'')}</b> hesabını mağaza sahibi yapalım mı? Sahip; maliyet, kâr ve finans bilgilerini görür ve diğer kullanıcılara rol verir.</p><button class="btn p w" id="stY">Mağaza sahibi olarak başla</button><button class="btn w" id="lgO" style="margin-top:8px">Çıkış yap</button></div>`);
  $('#lgO').onclick=()=>firebase.auth().signOut();
  $('#stY').onclick=async()=>{const b=FS.batch();b.set(FS.doc('users/'+ME.uid),{role:'owner',email:ME.email||'',name:ME.email?ME.email.split('@')[0]:'Sahip',at:nowISO()});b.set(FS.doc('meta/owner'),{uid:ME.uid,at:nowISO()});try{await b.commit()}catch(x){gate(`<div class="card"><h2>Sahip olarak kurulamadı</h2><p>Güvenlik kuralları yalnızca <code>firestore.rules</code> dosyasında yazan sahip e-postasının sahip olmasına izin verir. Bu hesap (${esc(ME.email||'')}) o adres değilse doğru hesapla girin; adres yanlışsa KURULUM.md 6. adımdaki gibi dosyayı düzeltip kuralları yeniden yükleyin.</p><button class="btn w" id="lgO">Çıkış yap</button></div>`);$('#lgO').onclick=()=>firebase.auth().signOut()}}}

/* ---- Oturum ve veri ---- */
boot=async function(){
  const cfg=window.MARIFA_FIREBASE;
  if(!window.firebase||!cfg||!cfg.apiKey||/BURAYA/.test(cfg.apiKey)){gate('<div class="card"><h2>Kurulum eksik</h2><p><code>firebase-config.js</code> dosyasına Firebase proje ayarlarınızı yapıştırın. Ayrıntılar KURULUM.md dosyasında.</p></div>');return}
  firebase.initializeApp(cfg);if(window.MARIFA_APPCHECK_KEY&&firebase.appCheck){try{firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(window.MARIFA_APPCHECK_KEY),true)}catch(e){}}FS=firebase.firestore();try{FS.settings({ignoreUndefinedProperties:true,merge:true})}catch(e){}
  try{await FS.enablePersistence({synchronizeTabs:true})}catch(e){}
  firebase.auth().onAuthStateChanged(async u=>{
    if(!u){ME=null;if(STARTED||window.__wasIn){(async()=>{try{await FS.terminate();await FS.clearPersistence()}catch(e){}try{Object.keys(localStorage).filter(k=>k.startsWith('marifa.')&&!['marifa.disp.code','marifa.lock','marifa.lang'].includes(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}location.reload()})();return}showLogin();return}
    window.__wasIn=true;if(!u.emailVerified){ME=u;showVerify(u);return}
    ME=u;window.ME=u;gate('<p class="muted" style="margin-top:20px">Giriş yapılıyor…</p>');
    const ref=FS.doc('users/'+u.uid);let s=null;try{s=await ref.get()}catch(e){}
    if(!s||!s.exists){let own=null;try{own=await FS.doc('meta/owner').get()}catch(e){}
      if(own&&!own.exists){showSetup()}else{try{await ref.set({role:'none',email:u.email||'',name:(u.email||'').split('@')[0],at:nowISO()})}catch(e){}}}
    ref.onSnapshot(d=>{const r=d.exists?d.data().role:'none';if(d.exists){MYNAME=d.data().name||'';MYBR=d.data().br||''}if(STARTED&&r!==ROLE){location.reload();return}ROLE=r;if(!d.exists)return;if(r==='none'){showWaiting();return}hideGate();startData()},()=>{})
  });
};
function startData(){
  if(STARTED)return;STARTED=true;MODE='db';DB=fsAdapter(FS);ADMIN=['owner','admin'].includes(ROLE);DL=DLX;
  if(ADMIN&&window.MARIFA_AI_URL){SM=AI;SMI=true}
  let lastU='';try{lastU=localStorage.getItem('marifa.sellerUid')||''}catch(e){}
  if(ME&&(!SELLER||lastU!==ME.uid)){SELLER=MYNAME||kKisa(ME.email);try{localStorage.setItem(SELLER_K,SELLER);localStorage.setItem('marifa.sellerUid',ME.uid)}catch(e){}}
  const cols=ROLE==='tailor'?TAILOR_COLS:ROLE==='ekran'?SCREEN_COLS:COLS.filter(c=>ADMIN||!ADMIN_COLS.includes(c));EXPECT=cols.length;
  if(!ADMIN)LOCKBR=MYBR||'MERKEZ';
  if(ROLE==='ekran'){loaded=()=>fresh.has('display')&&fresh.has('settings');document.body.classList.add('ws');location.hash='ekran';const t=setInterval(()=>{if(loaded()){clearInterval(t);A.dispStart()}},300)}
  if(ROLE==='tailor'){loaded=()=>fresh.has('wjobs');document.body.classList.add('ws');location.hash='atolye'}
  const lt=setTimeout(()=>{if(fresh.size<EXPECT)note('Veriye henüz ulaşılamıyor; internet bağlantınızı kontrol edin. Gösterilen bilgiler güncel olmayabilir.')},10000);
  cols.forEach(c=>SUBS.push((c==='cash'&&!ADMIN?{onSnapshot:(n,e)=>FS.collection('cash').where('br','==',LOCKBR).onSnapshot({includeMetadataChanges:true},n,e)}:DB.collection(c)).onSnapshot(s=>{const o={};s.docs.forEach(d=>{o[d.id]={...d.data(),id:d.id}});S[c]=o;if(!s.metadata.fromCache){fresh.add(c);if(fresh.size>=EXPECT){clearTimeout(lt);note('')}}syncUI();schedule()},e=>{fresh.add(c);note('Bazı veriler okunamadı ('+(e&&e.code)+').');syncUI();schedule()})));
  if(ADMIN)SUBS.push(FS.collection('users').onSnapshot(s=>{const o={};s.docs.forEach(d=>o[d.id]={...d.data(),id:d.id});S.users=o;schedule()},()=>{}));
  syncUI();schedule();
}
syncUI=function(){const el=$('#sync');if(!el)return;const ok=fresh.size>=EXPECT;el.className=ok&&navigator.onLine?'on':'';el.lastElementChild.textContent=!navigator.onLine?'Çevrimdışı':ok?'Eşitlendi':'Eşitleniyor'};
addEventListener('online',()=>syncUI());addEventListener('offline',()=>syncUI());

/* ---- Terzi: yalnızca fiyatsız iş kopyaları (wjobs) ---- */
function wDoc(o,items){const cu=S.customers[o.cid]||{},tp=!!SET().tailorPrice;return {no:o.id,first:(cu.name||'').split(' ')[0],due:o.due||'',note:o.wnote||'',items,at:o.at,tot:tp?(o.totalK||0):null}}
let wBusy=false;
async function wSync(){
  if(wBusy||!STARTED||ROLE==='tailor'||!loaded()||!fresh.has('wjobs'))return;wBusy=true;
  try{
    for(const w of vals('wjobs')){const o=S.orders[w.id];if(!o)continue;const wi=STG.indexOf(w.stage||'alindi'),oi=STG.indexOf(ostage(o));
      if(wi>oi){const x=clone(o);delete x.id;x.stage=w.stage;x.prod=true;x.st={...(x.st||{})};STG.slice(oi+1,wi+1).forEach(s=>{if(!x.st[s])x.st[s]=(w.st&&w.st[s])||{at:nowISO(),by:w.tby||''}});x.stlog=[...(x.stlog||[]),{s:w.stage,at:nowISO(),by:w.tby||'atölye'}].slice(-40);await put('orders',w.id,x)}}
    const by={};wjobs().forEach(j=>{(by[j.o.id]=by[j.o.id]||[]).push({title:j.title,dims:j.dims,cm:j.cm,fab:j.fab,fid:j.fid||'',...(SET().tailorPrice&&j.priceK!=null?{priceK:j.priceK}:{})})});
    for(const [oid,items] of Object.entries(by)){const o=S.orders[oid],w=S.wjobs[oid],d=wDoc(o,items),st=ostage(o);
      if(!w){await put('wjobs',oid,{...d,stage:st,st:o.st||{},tby:''});continue}
      const same=JSON.stringify([w.no,w.first,w.due,w.note,w.items,w.tot??null])===JSON.stringify([d.no,d.first,d.due,d.note,d.items,d.tot??null]);
      if(!same||STG.indexOf(st)>STG.indexOf(w.stage||'alindi')){const x=clone(w);delete x.id;Object.assign(x,d);if(STG.indexOf(st)>STG.indexOf(w.stage||'alindi')){x.stage=st;x.st=o.st||{}}await put('wjobs',oid,x)}}
    for(const w of vals('wjobs'))if(!by[w.id])await del('wjobs',w.id);
  }finally{wBusy=false}
}
setInterval(wSync,4000);
const atolye0=V.atolye;
V.atolye=()=>{if(ROLE!=='tailor')return atolye0();const js=vals('wjobs').filter(w=>!['hazir','teslim'].includes(w.stage)).sort((a,b)=>(a.due||'9999')<(b.due||'9999')?-1:1);
  return `<div class="bar"><span class="muted">${js.length} iş · teslim tarihine göre</span><span class="sp"></span><span class="muted">${esc(SELLER||ME?.email||'')}</span><button class="btn s" data-a="logout">Çıkış</button></div>
  <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))">${js.flatMap(w=>(w.items||[]).map((it,k)=>{const s=w.stage||'alindi',dd=w.due?dayDiff(w.due):null,img=it.fid?photo(it.fid):'';return `<div class="card" style="padding:0;overflow:hidden">${img?`<img src="${img}" alt="" style="width:100%;height:150px;object-fit:cover;display:block">`:''}<div style="padding:18px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(w.no)}${w.items.length>1?' · '+(k+1)+'/'+w.items.length:''}</b>${dd!=null?B(dd<0?(-dd)+' gün gecikti':dd===0?'Bugün teslim':fD(w.due),dd<0?'b-bad':dd<=1?'b-warn':''):''}</div>
    <div style="font-size:20px;font-weight:700;margin:8px 0 4px;line-height:1.25">${esc(it.title)}</div><div style="font-size:24px;font-weight:700" class="num">${esc(it.dims)}</div><div class="muted" style="margin-top:6px">${esc(it.fab||'Kumaş seçilmedi')} · ${fq(it.cm,'m')} kumaş${w.first?' · '+esc(w.first):''}</div>${it.priceK!=null?`<div class="num" style="margin-top:6px;font-weight:600">Dikim tutarı: ${TL(it.priceK)}</div>`:''}${k===0&&w.tot!=null?`<div class="muted num" style="margin-top:2px">Sipariş toplamı: ${TL(w.tot)}</div>`:''}${w.note?`<p style="background:var(--fill);border-radius:12px;padding:10px;margin:10px 0 0">${esc(w.note)}</p>`:''}
    ${k===0?`<div style="display:grid;gap:10px;margin-top:14px">${s==='alindi'?`<button class="btn p w" style="min-height:56px;font-size:17px" data-a="tStage" data-id="${esc(w.id)}" data-s="kesildi">Kesildi olarak işaretle</button>`:B('Kesildi','b-ok')}${s==='kesildi'?`<button class="btn g w" style="min-height:56px;font-size:17px" data-a="tStage" data-id="${esc(w.id)}" data-s="dikildi">Dikildi · teslime hazır</button>`:s==='dikildi'?B('Dikildi · mağazaya bildirildi','b-ok'):''}</div>`:''}</div></div>`})).join('')||'<div class="card"><p class="empty">Bekleyen dikim işi yok.</p></div>'}</div>`};
A.tStage=async b=>{const w=S.wjobs[b.dataset.id];if(!w)return;const x=clone(w);delete x.id;const at=nowISO(),by=SELLER||(ME?.email||'').split('@')[0];x.stage=b.dataset.s;x.st={...(x.st||{}),[b.dataset.s]:{at,by}};x.tby=by;if(await put('wjobs',w.id,x)){beep();toast(b.dataset.s==='dikildi'?'Dikildi · mağazaya bildirildi':'Kesildi olarak işaretlendi')}};
A.logout=async()=>{if(await ask('Çıkış yapılsın mı? Bu cihazdaki önbellek de temizlenir.','Çıkış yap')){await audit('Çıkış','');firebase.auth().signOut()}};

/* ---- Kullanıcılar (yönetici) ---- */
const RL={owner:'Mağaza sahibi',admin:'Yönetici',staff:'Personel',tailor:'Terzi / atölye',ekran:'Müşteri ekranı (tablet)',none:'Onay bekliyor'};
const ayar2=V.ayarlar;
V.ayarlar=()=>{let h=ayar2().replace(/Personeli sayfaya <b>Katkıda bulunan \(Contributor\)<\/b> olarak ekleyin: /,'Personeli aşağıdaki Kullanıcılar bölümünden “Personel” rolüyle yetkilendirin: ').replace(/<b>Düzenleyici \(Editor\)<\/b> ve siz, yönetici görünümünü kullanırsınız\./,'“Yönetici” rolündekiler ve siz tüm bilgileri görürsünüz.');
  if(!ADMIN)return h+`<div class="card" style="margin-top:16px"><h2>Hesap</h2><p class="muted">${esc(kGoster(ME?.email))} · ${RL[ROLE]||''}</p><button class="btn" data-a="logout">Çıkış yap</button></div>`;
  const us=vals('users').sort((a,b)=>(a.role==='none'?-1:0)-(b.role==='none'?-1:0)||String(a.email).localeCompare(String(b.email)));
  return h+`<div class="card" style="margin-top:16px"><h2>Kullanıcılar</h2><p class="muted">Yeni kişi için Firebase konsolunda (Authentication › Users › Add user) e-posta ve şifreyle hesap açın. Kişi ilk girişini yapınca burada “Onay bekliyor” olarak görünür; rolünü seçin.</p><div class="list">${us.map(u=>`<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 200px"><div class="t">${esc(u.name||'')}${u.id===ME.uid?' (siz)':''}</div><div class="d">${esc(kGoster(u.email))}</div></div>${u.role==='owner'?B(RL.owner,'b-blue'):`<select data-urole="${esc(u.id)}" style="width:auto" ${u.id===ME.uid?'disabled':''} aria-label="Rol">${['admin','staff','tailor','ekran','none'].map(r=>`<option value="${r}" ${u.role===r?'selected':''}>${RL[r]}</option>`).join('')}</select>`}${multi()&&u.role==='staff'?`<select data-ubr="${esc(u.id)}" style="width:auto" aria-label="Şube">${BRS().map(b=>`<option value="${esc(b.code)}" ${(u.br||'MERKEZ')===b.code?'selected':''}>${esc(b.name)}</option>`).join('')}</select>`:''}<button class="btn s" data-a="uName" data-id="${esc(u.id)}">Adı değiştir</button></div>`).join('')}</div><button class="btn" data-a="logout" style="margin-top:12px">Çıkış yap</button></div>`};
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset.urole)return;const u=clone(S.users[t.dataset.urole]);delete u.id;u.role=t.value;try{await FS.doc('users/'+t.dataset.urole).set(u);toast('Rol güncellendi: '+RL[t.value])}catch(x){toast('Rol değiştirilemedi.',1)}});
A.uName=b=>{const u=S.users[b.dataset.id];sheet('Kullanıcı adı',`<p class="muted">Satış, tahsilat ve atölye işlerinde bu ad görünür.</p><label class="field"><span>Ad</span><input name="n" value="${esc(u.name||'')}"></label>`,'Kaydet',async f=>{const x=clone(u);delete x.id;x.name=f.n.trim();try{await FS.doc('users/'+b.dataset.id).set(x);if(b.dataset.id===ME.uid){SELLER=x.name;try{localStorage.setItem(SELLER_K,SELLER)}catch(e){}}return true}catch(e){toast('Kaydedilemedi.',1);return false}})};
$('#role').insertAdjacentHTML('afterend','');
new MutationObserver(()=>{const r=$('#role');if(r&&ME&&!r.dataset.fb){r.dataset.fb=1}if(r&&ME)r.textContent=(RL[ROLE]||'')+' · '+(SELLER||ME.email||'')}).observe($('#view'),{childList:true});
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ---- Şube kasası: kasa kaydına şube kodu; eski kayıtlar sahip açınca tamamlanır ---- */
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset.ubr)return;const u=clone(S.users[t.dataset.ubr]);delete u.id;u.br=t.value;try{await FS.doc('users/'+t.dataset.ubr).set(u);toast('Şube atandı: '+brName(t.value))}catch(x){toast('Şube atanamadı.',1)}});
const putFB=put;put=async function(c,id,o){if(c==='cash'&&o&&!o.br)o={...o,br:String(id).includes('@')?String(id).split('@')[1]:(ADMIN?DEFBR():LOCKBR)};return putFB(c,id,o)};
let cashMig=false;setInterval(async()=>{if(cashMig||!ADMIN||!STARTED||!fresh.has('cash')||!fresh.has('settings'))return;cashMig=true;for(const [id,d] of Object.entries(S.cash))if(!d.br){const o={...d};delete o.id;await put('cash',id,o)}},5000);

/* ---- Modül 21–24: Firebase'e özel ---- */
window.LBLQR=bc=>location.origin+location.pathname.replace(/[^/]*$/,'')+'fiyat.html?bc='+encodeURIComponent(bc);
const scanFB=scanCode;scanCode=function(c){let s=String(c||'').trim();const m=s.match(/[?&]bc=([^&#]+)/);if(m)s=decodeURIComponent(m[1]);return scanFB(s)};
/* Herkese açık katalog ve fiyat sayfası için maliyetsiz kopya (yalnızca yönetici cihazı yazar) */
const PUBC={};let pubReady=false,pubBusy=false;
async function pubSync(){if(!ADMIN||!STARTED||window.DEMO_ON||pubBusy||!fresh.has('products')||!fresh.has('settings'))return;pubBusy=true;try{
  if(!pubReady){const q=await FS.collection('pub').get();q.docs.forEach(d=>PUBC[d.id]=JSON.stringify(d.data()));pubReady=true}
  const c=calc(),st=SET(),want={};const band=(p,s)=>s<=0?'yok':s<=(U(p)==='m'?300:2)?'az':'var';
  want._shop={name:st.name||'MARİFA',phone:st.phone||'',ig:(IG().handle||''),map:safeUrl(st.mapUrl)||'',hours:st.hours||'',rate:st.rateBps||0};
  for(const p of vals('products')){if(p.pub===false)continue;const img=photo(p.id);want[p.id]={n:p.name,vno:p.vno||'',col:p.color||'',sz:p.size||'',cat:p.cat||'',u:U(p),p:p.priceK||0,s:band(p,c.st[p.id]??0),bc:p.bc||'',care:p.care||'',img:img&&img.length<700000?img:''}}
  for(const [id,d] of Object.entries(want)){const j=JSON.stringify(d);if(PUBC[id]!==j){await FS.doc('pub/'+id).set(d);PUBC[id]=j}}
  for(const id of Object.keys(PUBC))if(!want[id]){await FS.doc('pub/'+id).delete();delete PUBC[id]}
}catch(e){}finally{pubBusy=false}}
setInterval(pubSync,15000);
/* Eğitim modunda kullanıcı yönetimi yazmaz */
const uRoleFB=A.uName;A.uName=b=>{if(window.DEMO_ON)return toast('Eğitim modunda kullanıcı değiştirilemez.',1);return uRoleFB(b)};
const ayarFB=V.ayarlar;V.ayarlar=()=>ayarFB()+(ADMIN?`<div class="card" style="margin-top:16px"><h2>Online katalog ve fiyat sayfası</h2><p>Müşterileriniz giriş yapmadan bakabilir; maliyet ve tedarikçi bilgisi yayımlanmaz.</p><div class="acts"><a class="btn" target="_blank" rel="noopener" href="vitrin.html">Online kataloğu aç</a><button class="btn" data-a="copy" data-t="${esc(location.origin+location.pathname.replace(/[^/]*$/,'')+'vitrin.html')}">Katalog bağlantısını kopyala</button></div><p class="muted">Etiketlerdeki QR kod artık müşterinin telefonunda ürünün fiyat sayfasını açar. Ürün kartındaki “Online katalogda göster” işaretiyle ürünü gizleyebilirsiniz.</p></div>`:'');
document.addEventListener('change',e=>{if(window.DEMO_ON&&(e.target.dataset.urole!=null||e.target.dataset.ubr!=null)){e.stopImmediatePropagation();toast('Eğitim modunda kullanıcı değiştirilemez.',1)}},true);

/* ---- Güvenlik: değiştirilemez denetim kaydı, zaman aşımı, iki adımlı doğrulama ---- */
window.AUDIT_W=async e=>{await FS.collection('audit').add({...e,uid:ME.uid,email:ME.email||'',ts:firebase.firestore.FieldValue.serverTimestamp()})};
window.AUDIT_R=async n=>{const q=await FS.collection('audit').orderBy('ts','desc').limit(n).get();return q.docs.map(d=>d.data())};
const startSec=startData;startData=function(){const was=STARTED;startSec();if(!was&&STARTED&&ROLE!=='ekran')audit('Giriş',(ME.email||'')+' · '+ROLE+' · '+navigator.userAgent.slice(0,80))};
let fbAct=Date.now();['pointerdown','keydown','touchstart','wheel'].forEach(ev=>document.addEventListener(ev,()=>fbAct=Date.now(),{passive:true,capture:true}));
const IDLE=()=>{const v=(SET().sec||{}).idle;return v==null?30:+v};
setInterval(async()=>{if(!STARTED||ROLE==='ekran'||!IDLE())return;if(Date.now()-fbAct>IDLE()*60000){fbAct=Date.now();await audit('Oturum zaman aşımıyla kapandı',IDLE()+' dk');firebase.auth().signOut()}},20000);
const mfaList=()=>{try{return firebase.auth().currentUser.multiFactor.enrolledFactors||[]}catch(e){return []}};
window.SEC_EXTRA=()=>{const on=mfaList().length>0,idle=IDLE();return `<div class="row"><div class="m"><div class="t">İki adımlı doğrulama</div><div class="d">${on?'Açık · girişte doğrulama uygulaması kodu istenir':'Kapalı · şifre ele geçirilse bile hesabı korur'}</div></div>${on?B('Açık','b-ok'):'<button class="btn s p" data-a="mfaOn">Aç</button>'}</div>
  ${ADMIN?`<div class="row"><div class="m"><div class="t">Otomatik çıkış</div><div class="d">Kullanılmayan oturum bu süre sonunda kapanır (müşteri ekranı hariç)</div></div><select id="idleSel" style="width:auto">${[0,10,15,30,60,120].map(m=>`<option value="${m}" ${idle===m?'selected':''}>${m?m+' dakika':'Kapalı'}</option>`).join('')}</select></div>`:''}
  <div class="row"><div class="m"><div class="t">Şifre değiştir</div><div class="d">${esc(ME.email||'')}</div></div><button class="btn s" data-a="pwReset">E-posta gönder</button></div>`};
document.addEventListener('change',async e=>{if(e.target.id==='idleSel'&&ADMIN){await put('settings','main',{...clone(SET()),sec:{...(SET().sec||{}),idle:+e.target.value}});toast('Kaydedildi')}});
A.pwReset=async()=>{try{await firebase.auth().sendPasswordResetEmail(ME.email);toast('Şifre değiştirme bağlantısı gönderildi');audit('Şifre değiştirme istendi','')}catch(x){toast('Gönderilemedi.',1)}};
let MFS=null;
A.mfaOn=async()=>{const G=firebase.auth.TotpMultiFactorGenerator;if(!G)return toast('Bu Firebase sürümünde doğrulama uygulaması desteği yok.',1);
  try{const u=firebase.auth().currentUser,ses=await u.multiFactor.getSession();MFS=await G.generateSecret(ses);const url=MFS.generateQrCodeUrl(u.email||'MARIFA',SET().name||'MARİFA');const q=await qrCanvas(url,220);
    sheet('İki adımlı doğrulama',`<ol style="padding-left:20px;margin-top:0"><li>Telefonunuza Google Authenticator ya da Microsoft Authenticator kurun.</li><li>Uygulamada “+” deyip bu QR kodu okutun.</li><li>Uygulamanın gösterdiği 6 haneli kodu aşağıya yazın.</li></ol><div id="mfQ" style="background:#fff;border-radius:16px;padding:10px;width:240px;height:240px;margin:0 auto"></div><p class="muted" style="text-align:center;font-size:13px">QR okutamıyorsanız anahtar: <code style="user-select:all">${esc(MFS.secretKey)}</code></p><label class="field"><span>6 haneli kod</span><input name="c" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required style="font-size:22px;letter-spacing:.3em;text-align:center"></label><p class="muted" style="font-size:13px">Telefonunuzu kaybederseniz yöneticiden hesabınızı sıfırlamasını isteyin (KURULUM.md).</p>`,'Etkinleştir',async f=>{try{const as=G.assertionForEnrollment(MFS,String(f.c).replace(/\D/g,''));await firebase.auth().currentUser.multiFactor.enroll(as,'Doğrulama uygulaması');
      await FS.doc('users/'+ME.uid).set({mfa:true},{merge:true});await audit('İki adımlı doğrulama açıldı','');toast('İki adımlı doğrulama açıldı · yeniden giriş yapın');setTimeout(()=>firebase.auth().signOut(),1500);return true}catch(x){toast(x.code==='auth/invalid-verification-code'?'Kod yanlış.':'Etkinleştirilemedi: '+(x.code||''),1);return false}});
    if(q){q.style.width='220px';$('#mfQ').appendChild(q)}}
  catch(x){toast(x.code==='auth/requires-recent-login'?'Güvenlik için çıkış yapıp yeniden girin, sonra tekrar deneyin.':x.code==='auth/operation-not-allowed'||x.code==='auth/admin-restricted-operation'?'Firebase konsolunda doğrulama uygulaması (TOTP) açık değil; KURULUM.md 12. adım.':'Başlatılamadı: '+(x.code||x.message),1)}};
