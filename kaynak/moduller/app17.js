/* ================= Modül 31: Müşteri QR öz-kayıt + terzi fiyat izni =================
   Elden taksitte müşteri, kasadaki QR kodu kendi telefonuyla okutup kimlik, iletişim, adres ve KVKK onaylarını kendisi doldurur.
   Telefon, görevlinin WhatsApp/SMS ile gönderdiği 6 haneli kodla doğrulanır. Yalnızca yerel/bulut sunuculu sürümde çalışır. */
if(window.MARIFA_LOCAL)COLS.push('basvuru');if(!S.basvuru)S.basvuru={};
const BQ_ON=()=>!!window.MARIFA_LOCAL&&(typeof ffOn!=='function'||ffOn('m_qrkayit'));
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Müşteri/.test(n));if(g)g[1].push(['m_qrkayit','Müşteri QR kaydı','a:qrKayit'])}
let BQ=null,BQT=null,BQSIG='';
const isLocalHost=()=>/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
A.qrKayit=async()=>{if(!BQ_ON())return toast('Bu özellik yalnızca MARİFA sunucusuyla çalışır.',1);
  let r;try{r=await window.MARIFA_LOCAL.call('/api/basvuru/yeni',{})}catch(e){return toast(e.message,1)}
  const base=window.MARIFA_API_BASE||(!isLocalHost()?location.origin:(r.guvenli&&r.adresler[0])||'');
  if(!base)return sheet('Telefonlar bağlanamıyor',`<p>Müşterinin telefonu bu bilgisayara ulaşamıyor. Mağaza bilgisayarında MARİFA'yı masaüstü uygulamasıyla çalıştırın (telefon bağlantısı için sertifikayı kendisi kurar) ya da bulut adresinizi kullanın.</p>`,null);
  const url=base+'/basvuru.html#t='+r.t;BQ={id:r.id,url,alt:r.adresler.filter(a=>a!==base)};BQSIG='';
  sheet('Müşteri QR kaydı',`<p class="muted" style="margin-top:0">Müşteri telefonunun kamerasıyla bu kodu okutsun. Bağlantı 30 dakika geçerlidir ve tek kullanımlıktır.</p>
    <div id="bqQR" style="display:grid;place-items:center;background:#fff;border-radius:16px;padding:16px;margin:8px 0"></div>
    <p class="muted" style="font-size:13px;word-break:break-all;text-align:center">${esc(url.replace(/#.*/,''))}</p>
    ${isLocalHost()?'<p class="muted" style="font-size:13px">Müşteri telefonu mağaza Wi‑Fi’sine bağlı olmalı. İlk açılışta "bağlantı güvenli değil" uyarısı çıkarsa "Gelişmiş › Devam et" seçilmeli.</p>':''}
    <div id="bqSt" style="margin-top:12px"></div>`,null);
  try{await qrReady();const b=$('#bqQR');if(b&&window.QRCode)new window.QRCode(b,{text:url,width:240,height:240,correctLevel:window.QRCode.CorrectLevel.M})}catch(e){}
  bqTick();clearInterval(BQT);BQT=setInterval(bqTick,1500)};
function bqTick(){const box=$('#bqSt');if(!box||!BQ){clearInterval(BQT);return}const d=S.basvuru[BQ.id];const sig=d?d.st+'|'+(d.kod||'')+'|'+(d.deneme||0):'yok';if(sig===BQSIG)return;BQSIG=sig;box.innerHTML=bqHTML(d)}
function bqHTML(d){if(!d||d.st==='bekle')return '<p class="muted">⏳ Müşterinin formu doldurması bekleniyor…</p>';
  const f=d.form||{};const sum=`<div class="row"><div class="m"><div class="t">${esc(f.ad||'')}</div><div class="d">${esc(f.tel||'')}${f.tc?' · TCKN '+esc(f.tc.slice(0,3)+'*****'+f.tc.slice(-3)):''}<br>${esc([f.mah,f.adres,(f.ilce||'')+'/'+(f.il||'')].filter(Boolean).join(', '))}</div></div></div>
    <p class="muted" style="font-size:13px">Onaylar: aydınlatma ✓ · WhatsApp/SMS ${f.onay?.wa?'✓':'✗'} · kampanya ${f.onay?.mkt?'✓':'✗'}</p>`;
  if(d.st==='dolu'){const w=wa(f.tel),msg=`${SET().name||'MARİFA'} doğrulama kodunuz: ${d.kod}`;
    return sum+`<div class="card" style="background:var(--fill);margin-top:8px"><p style="margin:0 0 6px">Doğrulama kodu</p><div class="num" style="font-size:30px;font-weight:700;letter-spacing:6px">${esc(d.kod||'')}</div>
      <p class="muted" style="font-size:13px">Kodu müşterinin numarasına gönderin; müşteri kendi ekranına yazsın.${d.deneme?' Hatalı deneme: '+d.deneme:''}</p>
      <div class="acts"><a class="btn p" href="https://wa.me/${w}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp ile gönder</a><a class="btn" href="sms:+${w}?body=${encodeURIComponent(msg)}">SMS ile gönder</a><button type="button" class="btn s" data-a="bqKod">Yeni kod</button></div></div>`}
  if(d.st==='dogru')return sum+`<p style="color:#248a3d;font-weight:600">✓ Telefon numarası doğrulandı</p><div class="acts"><button type="button" class="btn p" data-a="bqSave">Müşteriyi kaydet${route()==='satis'?' ve satışa devam et':''}</button></div>`;
  if(d.st==='kayit')return '<p style="color:#248a3d;font-weight:600">✓ Müşteri kaydedildi</p>';return ''}
A.bqKod=async()=>{if(!BQ)return;try{await window.MARIFA_LOCAL.call('/api/basvuru/yenikod',{id:BQ.id});toast('Yeni kod oluşturuldu.')}catch(e){toast(e.message,1)}};
A.bqSave=async()=>{if(!BQ)return;const d=S.basvuru[BQ.id];if(!d||d.st!=='dogru'||!d.form)return;const f=d.form,at=nowISO();
  const digits=s=>String(s||'').replace(/\D/g,'').slice(-10);const ex=Object.entries(S.customers).find(([,c])=>c.phone&&digits(c.phone)===digits(f.tel));
  let cid=ex?ex[0]:rid();if(ex&&!(await ask(`Bu telefon "${ex[1].name}" adlı kayıtlı müşteriye ait. Bilgileri güncellensin mi?`,'Güncelle')))return;
  const old=ex?clone(ex[1]):{at};delete old.id;const log=[...((old.kvkk||{}).log||[])].slice(-20);
  const k={proc:true,wa:!!f.onay?.wa,mkt:!!f.onay?.mkt};['proc','wa','mkt'].forEach(t=>{if(!!(old.kvkk||{})[t]!==k[t])log.push({t,v:k[t],at,src:'QR öz-kayıt'})});
  const addr=[f.mah,f.adres,(f.ilce||'')+'/'+(f.il||'')].filter(Boolean).join(', ');
  const o={...old,name:f.ad,phone:f.tel,addr,kvkk:{...k,log},telOk:{at:d.dogrulandi||at,src:'kod'},src:'qr'};
  if(f.tc){o.tax=f.tc}if(f.eposta)o.email=f.eposta;if(f.dogum)o.birth=f.dogum;if(f.is)o.job=f.is;
  if(!(await put('customers',cid,o)))return;
  const y=clone(d);delete y.id;y.st='kayit';y.cid=cid;y.form=null;await put('basvuru',BQ.id,y);
  if(typeof audit==='function')audit('Müşteri QR öz-kayıtla eklendi',f.ad,'customers/'+cid);
  clearInterval(BQT);BQ=null;closeSheet();UI.cid=cid;toast('Müşteri kaydedildi.');schedule()};
const satis31=V.satis;V.satis=()=>{const h=satis31();if(!BQ_ON()||UI.pay!=='inst'||UI.cid)return h;
  return h.replace('<h2>Ödeme</h2>','<h2>Ödeme</h2><button type="button" class="row" data-a="qrKayit" style="border-top:1px solid var(--line)"><div class="m"><div class="d">Elden taksit</div><div class="t">📱 Müşteri bilgilerini QR ile kendisi doldursun</div></div></button>')};
const must31=V.musteriler;V.musteriler=()=>{const h=must31();if(!BQ_ON()||UI.cust)return h;return h.replace('<div class="bar">','<div class="bar"><button class="btn" data-a="qrKayit">📱 QR ile kayıt</button>')};

/* ---- Ana kullanıcı ayarları: terzi fiyat izni + aydınlatma metni ---- */
const isOwner31=()=>typeof ROLE!=='undefined'&&ROLE==='owner';
A.tailorPrice=async b=>{if(!isOwner31())return;const on=!SET().tailorPrice;await put('settings','main',{...clone(SET()),tailorPrice:on});if(typeof audit==='function')audit('Terzi fiyat izni',on?'açıldı':'kapatıldı');toast(on?'Terzi artık dikim tutarlarını görecek.':'Terzi fiyatları görmeyecek.')};
A.kvkkMetin=()=>{if(!isOwner31())return;sheet('Müşteri formu aydınlatma metni',`<p class="muted">Müşterinin QR formunda gösterilir. Boş bırakılırsa hazır metin kullanılır. {MAGAZA} yazdığınız yere mağaza adı gelir. Metni bir hukukçuya kontrol ettirmeniz önerilir.</p><label class="field"><textarea name="t" rows="12">${esc(SET().kvkkMetin||'')}</textarea></label>`,'Kaydet',async f=>{await put('settings','main',{...clone(SET()),kvkkMetin:String(f.t||'').slice(0,6000)});toast('Kaydedildi.');return true})};
const ayar31=V.ayarlar;V.ayarlar=()=>{const h=ayar31();if(!isOwner31())return h;
  return h+`<div class="card" style="margin-top:16px"><h2>Terzi ve müşteri formu</h2>
    <div class="row"><div class="m"><div class="t">Terzi fiyatları görebilsin</div><div class="d">Açıkken terzi ekranında dikim tutarı ve sipariş toplamı görünür. Müşteri telefonu yine gizli kalır.</div></div><button class="btn ${SET().tailorPrice?'p':'s'}" data-a="tailorPrice">${SET().tailorPrice?'Açık':'Kapalı'}</button></div>
    ${window.MARIFA_LOCAL?`<div class="row"><div class="m"><div class="t">Müşteri QR formu aydınlatma metni</div><div class="d">${SET().kvkkMetin?'Özel metin kullanılıyor':'Hazır metin kullanılıyor'}</div></div><button class="btn s" data-a="kvkkMetin">Düzenle</button></div>`:''}</div>`};
