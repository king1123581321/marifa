/* ================= Modül 33: WhatsApp + Netgsm SMS kanalları, kayıt/imza bağlantısı gönderme, taksitli satış bilgi fişi ================= */
let SMSD=null,SMST=0;
async function smsDurum(){if(!window.MARIFA_LOCAL)return null;if(SMSD&&Date.now()-SMST<6e4)return SMSD;SMST=Date.now();try{SMSD=await window.MARIFA_LOCAL.call('/api/sms/durum')}catch(e){SMSD={bagli:false}}return SMSD}
const smsOk=()=>!!(SMSD&&SMSD.bagli);smsDurum();
async function smsGonder(tel,msg,tur){if(!window.MARIFA_LOCAL)throw new Error('SMS yalnızca MARİFA sunucusuyla gönderilir');return window.MARIFA_LOCAL.call('/api/sms/gonder',{to:tel,msg,tur:tur||'bilgi'})}
let MSGX=null;
/* Ortak gönderim penceresi: o={title,phone,text,cid,izin(true: onay gerekmez, ör. müşterinin istediği bağlantı),tur,sonra} */
function msgSend(o){MSGX=o;const w=wa(o.phone),izin=o.izin||!o.cid||waOk(o.cid);
  sheet(o.title||'Mesaj gönder',`${o.ust||''}<label class="field"><span>Telefon</span><input id="msgTel" type="tel" inputmode="tel" value="${esc(o.phone||'')}" placeholder="05XX XXX XX XX"></label>
    <label class="field"><span>Mesaj</span><textarea id="msgTxt" rows="${Math.min(14,Math.max(4,String(o.text||'').split('\n').length+1))}">${esc(o.text||'')}</textarea></label>
    ${izin?'':'<p class="muted">Müşterinin WhatsApp/SMS bilgilendirme onayı yok. Göndermeden önce onay alın (Müşteri › Düzenle).</p>'}
    <div class="acts"><button type="button" class="btn p" data-a="msgWa">WhatsApp</button>${smsOk()?'<button type="button" class="btn p" data-a="msgNg">SMS (Netgsm)</button>':''}<button type="button" class="btn" data-a="msgSms">Telefonun SMS'i</button><button type="button" class="btn s" data-a="msgCopy">Kopyala</button></div>
    ${!smsOk()&&window.MARIFA_LOCAL&&ADMIN?'<p class="muted" style="font-size:13px">Netgsm ile otomatik SMS için Ayarlar › Netgsm SMS bölümünü doldurun.</p>':''}${o.alt||''}`,null)}
const msgVal=()=>({tel:($('#msgTel')?.value||'').trim(),txt:($('#msgTxt')?.value||'').trim()});
A.msgWa=()=>{const {tel,txt}=msgVal(),w=wa(tel);if(!w)return toast('Telefon numarasını kontrol edin.',1);window.open('https://wa.me/'+w+'?text='+encodeURIComponent(txt),'_blank','noopener');msgDone('WhatsApp')};
A.msgSms=()=>{const {tel,txt}=msgVal(),w=wa(tel);if(!w)return toast('Telefon numarasını kontrol edin.',1);location.href='sms:+'+w+'?body='+encodeURIComponent(txt);msgDone('SMS')};
A.msgNg=async b=>{const {tel,txt}=msgVal();if(!wa(tel))return toast('Telefon numarasını kontrol edin.',1);b.disabled=true;try{await smsGonder(tel,txt,MSGX&&MSGX.tur);toast('SMS gönderildi.');msgDone('Netgsm SMS');closeSheet()}catch(e){toast(e.message,1)}finally{b.disabled=false}};
A.msgCopy=()=>{const {txt}=msgVal();try{navigator.clipboard.writeText(txt);toast('Kopyalandı')}catch(e){toast('Kopyalanamadı',1)}};
function msgDone(k){try{if(MSGX&&MSGX.sonra)MSGX.sonra(k)}catch(e){}}

/* ---- Bağlantı adresi (QR ve SMS/WhatsApp bağlantıları için) ---- */
function linkBase(r){return window.MARIFA_API_BASE||(!isLocalHost()?location.origin:(r.guvenli&&r.adresler[0])||'')}
const UZAK_NOT='<p class="muted" style="font-size:13px">Bağlantıyı müşteri mağaza dışından açacaksa MARİFA’ya bulut adresinden girin; mağaza bilgisayarının adresi yalnızca mağaza Wi‑Fi’sinde açılır.</p>';

/* ---- 1. Kayıt formu bağlantısını telefona gönder (QR penceresine eklenir) ---- */
const qrK33=A.qrKayit;A.qrKayit=async(...a)=>{await qrK33(...a);if(!BQ)return;const b=$('#bqSt');if(!b)return;await smsDurum();
  b.insertAdjacentHTML('beforebegin',`<div class="card" style="background:var(--fill);margin:8px 0"><p style="margin:0 0 8px"><b>Ya da bağlantıyı müşterinin telefonuna gönderin</b></p>
    <input id="bqTel" type="tel" inputmode="tel" placeholder="Müşterinin cep telefonu 05XX…" style="margin-bottom:8px">
    <div class="acts"><button type="button" class="btn" data-a="bqWa">WhatsApp ile gönder</button>${smsOk()?'<button type="button" class="btn" data-a="bqNg">SMS (Netgsm) ile gönder</button>':''}</div>${isLocalHost()||/^https:\/\/(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(BQ.url)?UZAK_NOT:''}</div>`)};
const bqTxt=()=>`${SET().name||'MARİFA'} taksitli alışveriş kayıt formunuz: ${BQ.url}\nFormu doldurduktan sonra size gelecek doğrulama kodunu girmeniz gerekir. Bağlantı 30 dakika geçerlidir.`;
A.bqWa=()=>{const t=$('#bqTel')?.value,w=wa(t);if(!w)return toast('Telefon numarasını kontrol edin.',1);window.open('https://wa.me/'+w+'?text='+encodeURIComponent(bqTxt()),'_blank','noopener');toast('WhatsApp açıldı.')};
A.bqNg=async b=>{const t=$('#bqTel')?.value;if(!wa(t))return toast('Telefon numarasını kontrol edin.',1);b.disabled=true;try{await smsGonder(t,bqTxt(),'kayit-baglantisi');toast('Bağlantı SMS ile gönderildi.')}catch(e){toast(e.message,1)}finally{b.disabled=false}};
// Doğrulama kodunu da Netgsm ile gönderebilme
const bqH33=bqHTML;bqHTML=function(d){let h=bqH33(d);if(d&&d.st==='dolu'&&smsOk())h=h.replace('<button type="button" class="btn s" data-a="bqKod">','<button type="button" class="btn p" data-a="bqKodNg">SMS (Netgsm) ile gönder</button><button type="button" class="btn s" data-a="bqKod">');return h};
A.bqKodNg=async b=>{const d=BQ&&S.basvuru[BQ.id];if(!d||!d.form)return;b.disabled=true;try{await smsGonder(d.form.tel,`${SET().name||'MARİFA'} doğrulama kodunuz: ${d.kod}`,'dogrulama');toast('Kod SMS ile gönderildi.')}catch(e){toast(e.message,1)}finally{b.disabled=false}};

/* ---- 2. Bilgileri görevli doldurduğunda: müşteriye kayıt bilgisi mesajı ---- */
const custS33=custSheet;custSheet=function(id,after){return custS33(id,(cid,...r)=>{const isNew=!id;if(after)after(cid,...r);
  if(isNew&&route()==='satis'&&UI.pay==='inst'){const c=S.customers[cid]||{};if(!c.phone)return;
    setTimeout(()=>msgSend({title:'Müşteriye kayıt bilgisi',cid,phone:c.phone,izin:true,tur:'kayit',ust:'<p class="muted" style="margin-top:0">Müşteri kaydı oluşturuldu. Bilgilerin doğruluğunu müşteriye iletin (isteğe bağlı).</p>',
      text:`Sayın ${c.name}, ${SET().name||'MARİFA'} müşteri kaydınız oluşturuldu.\nTelefon: ${c.phone}${c.addr?'\nAdres: '+c.addr:''}\nBilgilerinizde hata varsa lütfen bize bildirin. Kişisel verileriniz KVKK kapsamında yalnızca alışverişiniz ve taksit takibiniz için kullanılır.`}),500)}})};

/* ---- 3. Taksitli satış bilgi fişi + uzaktan imza bağlantısı ---- */
function infoText(o,link){const c=S.customers[o.cid]||{},t=contractText(o);
  return `Sayın ${c.name||''}, ${SET().name||'MARİFA'} ${fD(o.date||today())} tarihli taksitli alışverişiniz:\n`+t.lines.map(l=>`• ${l.n} (${l.q}) ${TL(l.t)}`).join('\n')+
    `\nToplam: ${TL(o.totalK)}`+(o.downK?`\nPeşinat: ${TL(o.downK)}`:'')+`\nTaksitler:\n`+(o.inst||[]).map((i,k)=>`${k+1}) ${fD(i.due)} · ${TL(i.amt)}`).join('\n')+
    (typeof ibanLine==='function'?'\n'+ibanLine().trim():'')+(link?`\nSözleşmenizi telefonunuzdan imzalamak için: ${link}`:'')+`\nBelge no: ${o.id}. Teşekkür ederiz.`}
async function imzaLink(oid,kind){const o=S.orders[oid];if(!o)throw new Error('Satış bulunamadı');const t=contractText(o);
  const r=await window.MARIFA_LOCAL.call('/api/basvuru/imza-yeni',{oid,kind,metin:t.body,satirlar:t.lines});const b=linkBase(r);if(!b)throw new Error('Müşteri telefonunun ulaşabileceği bir adres yok (bulut adresi ya da masaüstü uygulaması gerekli)');return b+'/imza.html#t='+r.t}
A.infoSend=async b=>{const o=S.orders[b.dataset.id];if(!o)return;const c=S.customers[o.cid]||{};await smsDurum();let link='';
  if(b.dataset.imza==='1'&&window.MARIFA_LOCAL){try{link=await imzaLink(o.id,'imza')}catch(e){toast(e.message,1)}}
  msgSend({title:'Taksitli satış bilgi fişi',cid:o.cid,phone:c.phone,izin:true,tur:'bilgi-fisi',text:infoText(o,link),ust:`<p class="muted" style="margin-top:0">${esc(c.name||'')} · ${esc(o.id)}</p>`,
    alt:!link&&window.MARIFA_LOCAL?`<div class="acts" style="margin-top:8px"><button type="button" class="btn s" data-a="infoSend" data-id="${esc(o.id)}" data-imza="1">İmza bağlantısını da ekle</button></div>`:''})};
A.imzaSend=async b=>{const o=S.orders[b.dataset.id],kind=b.dataset.k||'imza';if(!o)return;await smsDurum();let link;try{link=await imzaLink(o.id,kind)}catch(e){return toast(e.message,1)}
  const kefil=kind==='imza-kefil',ad=kefil?(o.guar?.name||''):(S.customers[o.cid]?.name||''),tel=kefil?(o.guar?.phone||''):(S.customers[o.cid]?.phone||'');
  msgSend({title:kefil?'Kefil imza bağlantısı':'Sözleşme imza bağlantısı',phone:tel,izin:true,tur:'imza-baglantisi',ust:'<p class="muted" style="margin-top:0">Bağlantı 3 gün geçerli ve tek kullanımlıktır. İmza atılınca sözleşmeye kendiliğinden eklenir.</p>'+(/^https:\/\/(10|192\.168|172\.)/.test(link)?UZAK_NOT:''),
    text:`Sayın ${ad}, ${SET().name||'MARİFA'} ${esc(o.id)} numaralı taksitli satış sözleşmesini ${kefil?'kefil olarak ':''}imzalamak için: ${link}`})};
// Sözleşme penceresine gönderim düğmeleri
const conS33=contractSheet;contractSheet=function(oid,...r){const x=conS33(oid,...r);try{const o=S.orders[oid];const b=$('#shB');if(o&&b&&!$('#con33')){
  b.insertAdjacentHTML('beforeend',`<div class="acts" id="con33" style="margin-top:12px"><button type="button" class="btn" data-a="infoSend" data-id="${esc(oid)}">📨 Bilgi fişini gönder</button>${window.MARIFA_LOCAL&&!signOf(oid)?`<button type="button" class="btn" data-a="imzaSend" data-id="${esc(oid)}">✍️ Telefondan imza bağlantısı</button>`:''}${window.MARIFA_LOCAL&&o.guar&&!signOf(oid,'imza-kefil')?`<button type="button" class="btn" data-a="imzaSend" data-id="${esc(oid)}" data-k="imza-kefil">✍️ Kefile imza bağlantısı</button>`:''}</div>`)}}catch(e){}return x};
const os33=orderSheet;orderSheet=function(id,...r){const x=os33.call(this,id,...r);try{const o=S.orders[id];if(o&&o.type==='inst'&&o.cid&&ROLE16()!=='tailor'){const a=$('#a4b');if(a&&!$('#inf33'))a.insertAdjacentHTML('beforeend',`<button type="button" class="btn" id="inf33" data-a="infoSend" data-id="${esc(id)}">📨 Bilgi fişi gönder</button>`)}}catch(e){}return x};
// Sözleşme penceresi otomatik açılmıyorsa bilgi fişi satıştan sonra kendisi açılsın
const put33=put;put=async function(c,id,o){const yeni=c==='orders'&&!S.orders[id];const r=await put33(c,id,o);
  try{if(r&&yeni&&o&&o.type==='inst'&&o.cid&&(SET().contract||{}).auto===false&&MSGC().bilgi!=='kapali')setTimeout(()=>A.infoSend({dataset:{id}}),1200)}catch(e){}return r};

/* ---- 4. Ayarlar: Netgsm ---- */
A.ngCfg=()=>{if(!(typeof ROLE!=='undefined'&&ROLE==='owner'))return;const d=SMSD||{};sheet('Netgsm SMS',`<p class="muted">Netgsm › Ayarlar › API İşlemleri'nden bir API kullanıcısı açın ve onaylı gönderici adınızı (başlık) yazın. Şifre yalnızca bu MARİFA sunucusunda saklanır.</p>
  <label class="field"><span>Kullanıcı adı (abone no, ör. 850…)</span><input name="user" inputmode="numeric" value="${esc(d.user||'')}" autocomplete="off"></label>
  <label class="field"><span>API şifresi</span><input name="pass" type="password" autocomplete="new-password" placeholder="${d.bagli?'(değiştirmek için yazın)':''}"></label>
  <label class="field"><span>Gönderici adı (SMS başlığı)</span><input name="header" maxlength="11" value="${esc(d.header||'')}"></label>
  <label class="field"><span>Deneme SMS'i gönderilecek numara (isteğe bağlı)</span><input name="test" type="tel" inputmode="tel" placeholder="05XX…"></label>
  ${d.bagli?'<div class="acts"><button type="button" class="btn d" data-a="ngOff">Bağlantıyı kaldır</button></div>':''}`,'Kaydet',async f=>{try{await window.MARIFA_LOCAL.call('/api/sms/ayar',{user:f.user,pass:f.pass,header:f.header,test:f.test,magaza:SET().name});SMSD=null;await smsDurum();toast(f.test?'Kaydedildi, deneme SMS’i gönderildi.':'Kaydedildi.');schedule();return true}catch(e){toast(e.message,1);return false}})};
A.ngOff=async()=>{if(!(await ask('Netgsm bağlantısı kaldırılsın mı?','Kaldır',1)))return;try{await window.MARIFA_LOCAL.call('/api/sms/ayar',{kaldir:true});SMSD=null;await smsDurum();closeSheet();schedule()}catch(e){toast(e.message,1)}};
A.msgKanal=b=>{if(!ADMIN)return;put('settings','main',{...clone(SET()),msg:{...MSGC(),kanal:b.dataset.v}})};
const ayar33=V.ayarlar;V.ayarlar=()=>{const h=ayar33();if(!ADMIN||!window.MARIFA_LOCAL)return h;const d=SMSD;if(!d)smsDurum().then(()=>schedule());const k=MSGC().kanal||'wa';
  return h+`<div class="card" style="margin-top:16px"><h2>Netgsm SMS</h2><div class="row"><div class="m"><div class="t">Bağlantı</div><div class="d">${d?.bagli?'Bağlı · başlık: '+esc(d.header):'Bağlı değil'}</div></div>${typeof ROLE!=='undefined'&&ROLE==='owner'?`<button class="btn s" data-a="ngCfg">${d?.bagli?'Değiştir':'Bağla'}</button>`:''}</div>
    <div class="row"><div class="m"><div class="t">Hatırlatma ve ödeme mesajı kanalı</div><div class="d">Netgsm seçilirse tek dokunuşla doğrudan SMS gider</div></div><div class="seg"><button class="${k==='wa'?'on':''}" data-a="msgKanal" data-v="wa">WhatsApp</button><button class="${k==='sms'?'on':''}" data-a="msgKanal" data-v="sms" ${d?.bagli?'':'disabled'}>Netgsm SMS</button></div></div></div>`};
