
/* ================= YEREL SÜRÜM (internetsiz, kendi bilgisayarınızda) ================= */
const LC=window.MARIFA_LOCAL.call;
/* İlk kurulum: hiç hesap yoksa sahip hesabı bu bilgisayardan oluşturulur */
let LSETUP=null,LMODE='yerel';LC('/api/durum').then(d=>{LMODE=d.mode||'yerel';if(STARTED)schedule()}).catch(()=>{});
const showLoginL=showLogin;showLogin=function(msg){
  if(LSETUP===null){LC('/api/durum').then(d=>{LSETUP=d;showLogin(msg)}).catch(()=>{LSETUP={};showLoginL(msg)});return}
  if(!LSETUP.setup)return showLoginL(msg);
  if(!LSETUP.local&&!LSETUP.needCode)return gate(`<div class="card"><h2>Kurulum bekleniyor</h2><p>İlk kurulum, MARİFA'nın kurulu olduğu bilgisayarın kendisinden yapılır. O bilgisayarda “MARİFA” kısayolunu açın.</p></div>`);
  gate(`<form class="card" id="suF"><h2>İlk kurulum</h2><p class="muted">Mağaza sahibinin hesabını oluşturun. Şifreniz düz metin olarak saklanmaz; geri döndürülemez biçimde özetlenir.</p>
    ${LSETUP.needCode?'<label class="field"><span>Kurulum kodu (sunucu kurulumunun sonunda yazan)</span><input name="c" autocomplete="off" required></label>':''}
    <label class="field"><span>E-posta (kullanıcı adı olarak)</span><input name="e" type="email" autocomplete="username" required></label>
    <label class="field"><span>Şifre (en az 10 karakter, harf ve rakam)</span><input name="p" type="password" autocomplete="new-password" required></label>
    <label class="field"><span>Şifre tekrar</span><input name="p2" type="password" autocomplete="new-password" required></label>
    <button class="btn p w">Mağaza sahibi olarak başla</button></form>`);
  $('#suF').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(f.p!==f.p2)return toast('Şifreler aynı değil.',1);
    try{await LC('/api/setup',{email:f.e,password:f.p,code:f.c||''});location.reload()}catch(x){toast(x.message||'Kurulamadı.',1)}}};
document.addEventListener('click',e=>{if(e.target.id==='lgR'){e.stopImmediatePropagation();e.preventDefault();toast('Şifrenizi mağaza sahibi Ayarlar › Kullanıcılar bölümünden sıfırlayabilir.')}},true);

/* Şifre değiştirme (e-posta yerine doğrudan) */
A.pwReset=()=>sheet('Şifre değiştir',`<label class="field"><span>Mevcut şifre</span><input name="o" type="password" autocomplete="current-password" required></label><label class="field"><span>Yeni şifre (en az 10 karakter, harf ve rakam)</span><input name="n" type="password" autocomplete="new-password" required></label><label class="field"><span>Yeni şifre tekrar</span><input name="n2" type="password" autocomplete="new-password" required></label><p class="muted">Diğer cihazlardaki oturumlarınız kapanır.</p>`,'Değiştir',async f=>{if(f.n!==f.n2){toast('Yeni şifreler aynı değil.',1);return false}try{await LC('/api/pw',{old:f.o,new:f.n});toast('Şifre değiştirildi');return true}catch(x){toast(x.message||'Değiştirilemedi.',1);return false}});

/* Kitaplıklar internetten değil, bu bilgisayardan yüklenir */
const VENDOR={'@zxing/library@0.21.3/umd/index.min.js':'zxing.min.js','jspdf/2.5.1/jspdf.umd.min.js':'jspdf.umd.min.js','qrcodejs/1.0.0/qrcode.min.js':'qrcode.min.js'};
const loadScriptL=loadScript;loadScript=function(src){const k=Object.keys(VENDOR).find(x=>String(src).endsWith(x));if(!k)return loadScriptL(src);return loadScriptL('vendor/'+VENDOR[k]).catch(()=>loadScriptL(src))};

/* Bağlantı durumu: internet değil, MARİFA bilgisayarı */
let LSYNC=null;
syncUI=function(){const el=$('#sync');if(!el)return;const live=window.MARIFA_LOCAL.isLive(),ok=fresh.size>=EXPECT&&live;
  let t=!live&&STARTED?'Bağlantı yok':ok?'Eşitlendi':'Eşitleniyor',on=ok;
  if(ok&&LSYNC&&LSYNC.mode==='magaza'){on=LSYNC.online;t=LSYNC.online?(LSYNC.pending?'Buluta gönderiliyor':'Bulutla eşit'):'İnternet yok · yerelde'+(LSYNC.pending?' ('+LSYNC.pending+' bekliyor)':'')}
  el.className=on?'on':'';el.lastElementChild.textContent=t};
setInterval(async()=>{if(!STARTED)return;if(LMODE==='magaza'){try{LSYNC=await LC('/api/esitleme');window.MARIFA_REPLICA_OFFLINE=!LSYNC.online}catch(e){}}syncUI()},5000);
/* İnternet yokken mağazada açılan satışlar ayrı numara alır (bulutla çakışmasın): MRF-2026-M0001 */
const claimNoL=claimNo;claimNo=async function(){if(!window.MARIFA_REPLICA_OFFLINE)return claimNoL();const y=today().slice(0,4),pre='MRF-'+y+'-M';
  let n=Object.keys(S.orders).filter(k=>k.startsWith(pre)).reduce((a,k)=>Math.max(a,+k.slice(pre.length)||0),0)+1;
  for(let k=0;k<30;k++,n++){const id=pre+String(n).padStart(4,'0');try{const ref=DB.doc('orders/'+id),r=await ref.acquire({holder:TAB,ttlMs:10000});if(!r.acquired)continue;const g=await ref.get();if(!g.exists)return id}catch(e){toast(errMsg(e),1);return null}}return null};
/* Eşitleme çakışmaları (yalnızca yönetici) */
COLS.push('conflicts');ADMIN_COLS.push('conflicts');S.conflicts={};
const notifsL=notifs;notifs=function(){const out=notifsL();if(ADMIN)vals('conflicts').forEach(c=>out.push({at:c.at,type:'Eşitleme çakışması',t:cfLabel(c),d:(c.store||'Mağaza')+' · Ayarlar › Eşitleme',c:'b-warn'}));return out};
const CFN={products:'Ürün',orders:'Satış',customers:'Müşteri',cash:'Kasa',adj:'Stok hareketi',dowry:'Çeyiz',settings:'Ayarlar',rolls:'Top kumaş',quotes:'Teklif',preorders:'Ön sipariş',transfers:'Transfer',credits:'Bakiye',coupons:'Kupon',vouchers:'Hediye çeki'};
const cfLabel=c=>{const [col,id]=String(c.p).split('/'),x=c.local||c.cloud||{};return (CFN[col]||col)+': '+(x.name||x.no||id)};
const hm=t=>{try{return new Date(t).toLocaleString('tr-TR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
A.cfKeep=async b=>{await del('conflicts',b.dataset.id);toast('Mağazadaki hâli kaldı')};
A.cfCloud=async b=>{const c=S.conflicts[b.dataset.id];if(!c)return;if(!(await ask('Buluttaki hâl geri yüklensin mi? Mağazada yapılan değişiklik bu kayıtta kaybolur.','Geri yükle',1)))return;const [col,id]=c.p.split('/');if(c.cloud==null)await del(col,id);else await put(col,id,clone(c.cloud));await del('conflicts',b.dataset.id);toast('Buluttaki hâl geri yüklendi')};

/* Kullanıcı hesapları: konsol yerine uygulamadan */
let LACC={},LACCT=0;const accLoad=async()=>{if(!ADMIN)return;LACCT=Date.now();try{const n=(await LC('/api/kullanici/liste',{})).users||{};if(JSON.stringify(n)!==JSON.stringify(LACC)){LACC=n;schedule()}}catch(e){}};
const ayarL=V.ayarlar;V.ayarlar=()=>{let h=ayarL();if(ADMIN&&Date.now()-LACCT>20000)setTimeout(accLoad,0);
  h=h.replace(/Yeni kişi için Firebase konsolunda \(Authentication › Users › Add user\) e-posta ve şifreyle hesap açın\. Kişi ilk girişini yapınca burada “Onay bekliyor” olarak görünür; rolünü seçin\./,'Yeni çalışan için <b>Hesap aç</b>a basın; sonra rolünü seçin. Herkes kendi hesabıyla girer, şifre paylaşmayın.</p><div class="acts" style="margin:8px 0 4px"><button class="btn p" data-a="uAdd">Hesap aç</button><button class="btn" data-a="uQr">📱 QR ile personel ekle</button></div><p class="muted" style="display:none">');
  if(ADMIN){const us=vals('users').filter(u=>u.id!==ME.uid);if(LMODE==='magaza')h=h.replace(/<button class="btn p" data-a="uAdd">Hesap aç<\/button><button class="btn" data-a="uQr">[^<]*<\/button>/,'<span class="muted">Hesaplar bulut adresinden açılır</span>');
    h+=`<div class="card" style="margin-top:16px"><h2>Hesap güvenliği</h2><div class="list">${us.map(u=>{const a=LACC[u.id]||{};return `<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 180px"><div class="t">${esc(u.name||u.email||'')}</div><div class="d">${esc(u.email||'')} · ${a.disabled?'Devre dışı':'Açık'}${a.mfa?' · iki adımlı':''}</div></div><div class="acts" style="margin:0">${a.owner?'':`<button class="btn s" data-a="uPw" data-id="${esc(u.id)}">Şifre sıfırla</button><button class="btn s${a.disabled?'':' d'}" data-a="uOff" data-id="${esc(u.id)}" data-off="${a.disabled?'':'1'}">${a.disabled?'Yeniden aç':'Devre dışı bırak'}</button>${a.mfa&&ROLE==='owner'?`<button class="btn s" data-a="uMfa" data-id="${esc(u.id)}">İki adımlıyı sıfırla</button>`:''}`}</div></div>`}).join('')||'<p class="muted">Başka hesap yok.</p>'}</div><p class="muted" style="margin-top:10px">İşten ayrılan çalışanı hemen devre dışı bırakın; tüm cihazlardaki oturumu anında kapanır.</p></div>`;
    const cf=vals('conflicts').sort((a,b)=>a.at<b.at?1:-1);
    if(LMODE!=='yerel')h+=`<div class="card" style="margin-top:16px"><h2>Eşitleme</h2>${LMODE==='bulut'?'<p>Bu bulut sunucusudur; her yerden erişilir. Mağaza bilgisayarı buna bağlanır ve internet kesilince yerelde çalışmaya devam eder.</p>':`<p>Bu mağaza bilgisayarıdır. İnternet kesilince mağazadaki cihazlar burada çalışmaya devam eder; bağlantı gelince değişiklikler buluta gönderilir.</p><p class="muted">${LSYNC?(LSYNC.online?'Bulut bağlı':'Bulut bağlantısı yok')+(LSYNC.pending?' · '+LSYNC.pending+' değişiklik bekliyor':'')+(LSYNC.last?' · son eşitleme '+esc(hm(LSYNC.last)):''):''}</p>`}
      ${cf.length?`<h3 style="margin-top:12px">Çakışmalar (${cf.length})</h3><p class="muted">İnternet yokken aynı kayıt hem mağazada hem dışarıda değişti. Mağazadaki hâli geçerli oldu; isterseniz buluttaki hâli geri yükleyin.</p><div class="list">${cf.map(c=>`<div class="row" style="flex-wrap:wrap"><div class="m" style="flex:1 1 200px"><div class="t">${esc(cfLabel(c))}</div><div class="d">${esc(c.store||'')} · ${esc(hm(c.at))}</div></div><div class="acts" style="margin:0"><button class="btn s" data-a="cfKeep" data-id="${esc(c.id)}">Mağazadaki kalsın</button><button class="btn s" data-a="cfCloud" data-id="${esc(c.id)}">Buluttakini geri yükle</button></div></div>`).join('')}</div>`:'<p class="muted">Çakışma yok.</p>'}</div>`;
    h+=`<div class="card" style="margin-top:16px" id="aiCard"><h2>Yapay zekâ (fatura ve etiket okuma)</h2><p class="muted" id="aiSt">Kontrol ediliyor…</p><p class="muted">Okuma kendi bilgisayarınızdaki ya da kendi sunucunuzdaki modelle yapılır; fotoğraflar üçüncü bir firmaya gönderilmez. İlk okuma 1–2 dakika sürebilir.</p></div>`;
    h+=`<div class="card" style="margin-top:16px"><h2>Otomatik yedek</h2><p>${LMODE==='bulut'?'Sunucu her gün kendiliğinden yedek alır (son 30 gün). Mağaza bilgisayarı da tüm verinin güncel bir kopyasını tutar ve kendi günlük yedeğini alır; yani veriler iki ayrı yerde durur.':'MARİFA her gün kendiliğinden yedek alır ve son 30 günü saklar: <code>MARIFA\\veri\\yedekler</code> klasörü. Haftada bir bu klasörü bir USB belleğe kopyalayın.'}</p></div>`;
    setTimeout(async()=>{const el=$('#aiSt');if(!el)return;try{const s=await LC('/api/ai/durum');el.innerHTML=s.relay?(s.ok?'<span style="color:var(--green)">Hazır</span> · '+(s.store&&s.own?'önce mağaza bilgisayarında okunur; kapalıysa sunucudaki model ('+esc(s.model)+') okur':s.store?'okuma mağaza bilgisayarında yapılır':'mağaza bilgisayarı kapalı; sunucudaki model okur ('+esc(s.model)+')'):'<span style="color:var(--red)">Yapay zekâ şu an kullanılamıyor.</span> Mağaza bilgisayarı kapalı ve sunucuda model yok.'):!s.ok?'<span style="color:var(--red)">Ollama çalışmıyor.</span> Bilgisayarda Ollama uygulamasını açın.':s.ready?`<span style="color:var(--green)">Hazır</span> · model: ${esc(s.model)}`:`Model indirilmemiş: <code>${esc(s.model)}</code>. kur.bat'ı internet varken bir kez daha çalıştırın.`}catch(e){el.textContent='Durum alınamadı.'}},50)}
  return h};
A.uAdd=()=>sheet('Hesap aç',`<label class="field"><span>Ad</span><input name="n" required></label><label class="field"><span>E-posta (kullanıcı adı)</span><input name="e" type="email" required placeholder="ayse@magaza.local"></label><label class="field"><span>Geçici şifre (en az 10 karakter, harf ve rakam)</span><input name="p" type="password" autocomplete="new-password" required></label><p class="muted">Gerçek bir e-posta olması gerekmez; giriş adı olarak kullanılır. Çalışan ilk girişte Ayarlar › Güvenlik › Şifre değiştir ile kendi şifresini koysun.</p>`,'Aç',async f=>{try{await LC('/api/kullanici/ekle',{email:f.e,password:f.p,name:f.n.trim()});toast('Hesap açıldı · şimdi rolünü seçin');accLoad();return true}catch(x){toast(x.message||'Açılamadı.',1);return false}});
/* QR ile personel kaydı: davet tek kullanımlık, 30 dk; çalışan kendi telefonundan ad, kullanıcı adı ve şifresini yazar (server/katil.js) */
A.uQr=()=>sheet('QR ile personel ekle',`<p class="muted" style="margin-top:0">Çalışan bu QR'ı telefonuyla okutup kendi hesabını açar; şifresini siz görmezsiniz. Davet tek kullanımlık ve 30 dakika geçerli.</p>
  <label class="chk"><input type="checkbox" name="dogrudan"> Onayımı beklemesin, rolü şimdiden ver</label>
  <label class="field"><span>Rol (yalnızca yukarıdaki işaretliyse)</span><select name="rol"><option value="staff">Personel</option><option value="tailor">Terzi</option></select></label>
  <p class="muted">İşaretlemezseniz hesap “Onay bekliyor” olarak açılır; rolünü bu listeden siz verirsiniz.</p>`,'QR oluştur',async f=>{
  let r;try{r=await LC('/api/katil/yeni',{dogrudan:!!f.dogrudan,rol:f.rol})}catch(x){toast(x.message||'Davet açılamadı.',1);return false}
  const taban=(r.adresler||[])[0]||location.origin,u=taban+'/personel.html#t='+r.t;
  sheet('Personel daveti',`<div style="text-align:center"><div id="uQrK" style="display:inline-block;background:#fff;padding:12px;border-radius:14px"></div>
   <p style="margin:10px 0 4px"><b>Çalışanın telefon kamerasıyla okutun</b></p><p class="muted" style="margin:0">${f.dogrudan?'Hesap “'+(f.rol==='tailor'?'Terzi':'Personel')+'” olarak açılır.':'Hesap açılınca bu listede “Onay bekliyor” görünür; rolünü verin.'} Tek kullanımlık · 30 dakika.</p>
   ${r.guvenli?'':'<p class="muted" style="font-size:12.5px">Telefon güvenlik uyarısı gösterirse “Devam et”e basın (mağaza içi bağlantı).</p>'}
   <details style="margin-top:10px;text-align:left"><summary>Bağlantıyı kopyala</summary><input readonly value="${esc(u)}" style="width:100%;margin-top:6px"></details></div>`);
  try{const q=await qrCanvas(u,220),k=$('#uQrK');if(q&&k){const im=new Image(220,220);im.alt='Personel kayıt QR kodu';im.src=q.toDataURL('image/png');k.appendChild(im)}}catch(e){}
  const bas=Date.now(),eski=new Set(Object.keys(S.users||{})),iz=setInterval(()=>{if(!$('#uQrK')||Date.now()-bas>30*60e3)return clearInterval(iz);if(Object.values(S.users||{}).some(x=>x.kaynak==='qr-davet'&&!eski.has(x.id))){clearInterval(iz);closeSheet();accLoad();toast('Yeni personel kaydoldu'+(f.dogrudan?'':' · rolünü verin'))}},1500);
  return false});
A.uPw=b=>sheet('Şifre sıfırla',`<p class="muted">${esc((S.users[b.dataset.id]||{}).email||'')}</p><label class="field"><span>Yeni geçici şifre</span><input name="p" type="password" autocomplete="new-password" required></label><p class="muted">Kişinin açık oturumları kapanır.</p>`,'Sıfırla',async f=>{try{await LC('/api/kullanici/sifre',{uid:b.dataset.id,password:f.p});toast('Şifre sıfırlandı');return true}catch(x){toast(x.message||'Sıfırlanamadı.',1);return false}});
A.uOff=async b=>{const off=!!b.dataset.off;if(off&&!(await ask('Bu hesap devre dışı bırakılsın mı? Açık oturumları hemen kapanır.','Devre dışı bırak',1)))return;try{await LC('/api/kullanici/durdur',{uid:b.dataset.id,off});toast(off?'Devre dışı bırakıldı':'Yeniden açıldı');accLoad()}catch(x){toast(x.message||'Yapılamadı.',1)}};
A.uMfa=async b=>{if(!(await ask('Bu kişinin iki adımlı doğrulaması sıfırlansın mı? (Telefonunu kaybettiyse)','Sıfırla',1)))return;try{await LC('/api/kullanici/mfasifirla',{uid:b.dataset.id});toast('Sıfırlandı');accLoad()}catch(x){toast(x.message||'Yapılamadı.',1)}};

/* Bu bilgisayarda uygulama gibi çalışsın (çevrimdışı önbellek) */
if('serviceWorker' in navigator&&location.protocol==='http:'&&location.hostname==='localhost')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
