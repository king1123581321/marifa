/* ================= Modül 75 — Kalıcı müşteri kayıt QR'ı =================
   Fiyat listelerine, afişe, vitrine basılan ve hep aynı kalan QR. Yalnızca sunucuya bağlı sürüm (server/basvuru.js).
   - Yönetici Müşteriler ekranından oluşturur; bağlantı `settings.main.kayitQr` içinde durur. Yenilenince eski basılı QR'lar çalışmaz.
   - Müşteri QR'ı okutunca 24 saatlik tek kullanımlık form açılır (saatte en çok 60). Gönderilen başvurular
     Müşteriler ekranında "Bekleyen kayıtlar"da görünür: WhatsApp/SMS ile doğrulama kodu gönder, kaydet ya da sil.
   - Doğrulanmamış numara kaydedilirse müşteri kartında telefon doğrulandı işareti olmaz. KVKK onayları formdan gelir.
   - Fiyat listesinde "Müşteri kayıt QR'ı" ve "Instagram QR'ı" alt bilgide sabit durur (Modül 72). */
const KQ_ON=()=>typeof BQ_ON==='function'&&BQ_ON();
const kqBekleyen=()=>Object.entries(S.basvuru||{}).filter(([id,d])=>id!=='kalici'&&d&&d.kaynak==='kalici'&&(d.st==='dolu'||d.st==='dogru')&&d.form).sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at)));
function kqKart(){if(!KQ_ON())return '';const u=SET().kayitQr,b=kqBekleyen();if(!ADMIN&&!b.length)return '';
  return `<div class="card" id="kqKart"><h2 style="margin-top:0">📋 Kalıcı kayıt QR’ı${b.length?` <span class="badge">${b.length} bekleyen</span>`:''}</h2>
   ${ADMIN?(u?`<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div id="kqQr" style="background:#fff;padding:8px;border-radius:12px;width:150px;height:150px;flex:none"></div>
      <div style="flex:1;min-width:200px"><p class="muted" style="margin:0 0 8px">Fiyat listelerine, afişe ve vitrine basın; müşteri okutup kaydını kendisi doldurur. Hep aynı kalır.</p>
      <div class="acts" style="flex-wrap:wrap;gap:6px"><button type="button" class="btn s" data-a="kqIndir">QR’ı indir (PNG)</button><button type="button" class="btn s" data-a="kqYenile">Yenile</button><button type="button" class="btn s d" data-a="kqKapat">Kapat</button></div></div></div>`
     :`<p class="muted">Basılı listelere koyabileceğiniz, hep aynı kalan müşteri kayıt QR’ı oluşturun.</p><div class="acts"><button type="button" class="btn p" data-a="kqOlustur">Kalıcı QR oluştur</button></div>`):''}
   ${b.length?`<h3>Bekleyen kayıtlar</h3><div class="list">${b.map(([id,d])=>{const f=d.form,w=wa(f.tel),msg=`${SET().name||'MARİFA'} doğrulama kodunuz: ${d.kod}`;
     return `<div class="row" style="flex-wrap:wrap"><div class="m"><div class="t">${esc(f.ad)}</div><div class="d">${esc(f.tel)} · ${esc(f.ilce||'')}/${esc(f.il||'')} · ${d.st==='dogru'?'✓ telefon doğrulandı':'telefon doğrulanmadı'} · ${fD(String(d.at).slice(0,10))}</div></div>
      <div class="bar" style="gap:6px;flex-wrap:wrap">${d.st==='dolu'&&d.kod?`<a class="btn s" href="https://wa.me/${w}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Kodu WhatsApp’la gönder</a>`:''}<button type="button" class="btn s p" data-a="kqKaydet" data-id="${esc(id)}">Kaydet</button><button type="button" class="btn s d" data-a="kqSil" data-id="${esc(id)}">Sil</button></div></div>`}).join('')}</div>`:''}</div>`}
const must75=V.musteriler;V.musteriler=()=>{const h=must75();if(UI.cust)return h;const k=kqKart();if(!k)return h;const i=h.indexOf('<div class="card"');return i<0?k+h:h.slice(0,i)+k+h.slice(i)};
const r75=render;render=function(...a){const s=r75.apply(this,a);setTimeout(async()=>{const b=$('#kqQr');if(!b||b.dataset.b||!SET().kayitQr)return;b.dataset.b=1;const c=await qrCanvas(SET().kayitQr,300);if(c){c.style.cssText='width:134px;height:134px;display:block';b.appendChild(c)}},0);return s};
async function kqYeni(){const r=await window.MARIFA_LOCAL.call('/api/basvuru/kalici-yeni',{});const base=(window.MARIFA_API_BASE||(!isLocalHost()?location.origin:(r.adresler||[])[0])||location.origin).replace(/\/+$/,'');
  await put('settings','main',{...clone(SET()),kayitQr:base+'/basvuru.html#k='+r.k});render()}
A.kqOlustur=async()=>{if(!ADMIN)return;try{await kqYeni();toast('Kalıcı kayıt QR’ı hazır')}catch(e){toast(e.message||'Oluşturulamadı.',1)}};
A.kqYenile=async()=>{if(!ADMIN)return;if(!await ask('Yeni QR oluşturulsun mu? Daha önce basılmış kayıt QR’ları çalışmaz; listeleri yeniden basmanız gerekir.','Yenile',1))return;try{await kqYeni();toast('QR yenilendi')}catch(e){toast(e.message||'Yenilenemedi.',1)}};
A.kqKapat=async()=>{if(!ADMIN)return;if(!await ask('Kalıcı kayıt QR’ı kapatılsın mı? Basılı QR’lar çalışmaz.','Kapat',1))return;try{await window.MARIFA_LOCAL.call('/api/basvuru/kalici-kapat',{});const o=clone(SET());delete o.kayitQr;await put('settings','main',o);toast('Kapatıldı');render()}catch(e){toast(e.message||'Kapatılamadı.',1)}};
A.kqIndir=async()=>{const u=SET().kayitQr;if(!u)return;const q=await qrCanvas(u,900);if(!q)return toast('QR oluşturulamadı.',1);
  const c=document.createElement('canvas');c.width=1000;c.height=1130;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1000,1130);x.drawImage(q,50,50,900,900);x.fillStyle='#231A14';x.textAlign='center';x.font=`700 54px ${SE_SANS}`;x.fillText('Müşteri kaydı · '+(SET().name||'MARİFA'),500,1040);x.font=`500 34px ${SE_SANS}`;x.fillText('Telefonunuzun kamerasıyla okutun',500,1095);
  const bl=await new Promise(ok=>c.toBlob(ok,'image/png'));await saveOk('Musteri_kayit_QR.png',await bl.arrayBuffer())};
A.kqSil=async b=>{const id=b.dataset.id,d=S.basvuru[id];if(!d)return;if(!await ask(`${d.form?.ad||'Bu'} başvurusu silinsin mi? Bilgileri kaydedilmez.`,'Sil',1))return;await del('basvuru',id);toast('Silindi');render()};
A.kqKaydet=async b=>{const id=b.dataset.id,d=S.basvuru[id];if(!d||!d.form)return;const f=d.form,at=nowISO(),dog=d.st==='dogru';
  if(!dog&&!(await ask('Telefon numarası doğrulanmadı. Yine de kaydedilsin mi? (Kartta “doğrulandı” işareti olmaz.)','Kaydet')))return;
  const digits=s=>String(s||'').replace(/\D/g,'').slice(-10);const ex=Object.entries(S.customers).find(([,c])=>c.phone&&digits(c.phone)===digits(f.tel));
  let cid=ex?ex[0]:rid();if(ex&&!(await ask(`Bu telefon "${ex[1].name}" adlı kayıtlı müşteriye ait. Bilgileri güncellensin mi?`,'Güncelle')))return;
  const old=ex?clone(ex[1]):{at};delete old.id;const log=[...((old.kvkk||{}).log||[])].slice(-20);
  const k={proc:true,wa:!!f.onay?.wa,mkt:!!f.onay?.mkt};['proc','wa','mkt'].forEach(t=>{if(!!(old.kvkk||{})[t]!==k[t])log.push({t,v:k[t],at,src:'Kalıcı QR öz-kayıt'})});
  const addr=[f.mah,f.adres,(f.ilce||'')+'/'+(f.il||'')].filter(Boolean).join(', ');
  const o={...old,name:f.ad,phone:f.tel,addr,kvkk:{...k,log},src:'qr'};if(dog)o.telOk={at:d.dogrulandi||at,src:'kod'};
  if(f.tc)o.tax=f.tc;if(f.eposta)o.email=f.eposta;if(f.dogum)o.birth=f.dogum;if(f.is)o.job=f.is;
  if(!(await put('customers',cid,o)))return;
  const y=clone(d);delete y.id;y.st='kayit';y.cid=cid;y.form=null;await put('basvuru',id,y);
  if(typeof audit==='function')audit('Müşteri kalıcı QR ile eklendi',f.ad,'customers/'+cid);toast('Müşteri kaydedildi.');render()};
/* Fiyat listesindeki Instagram adı yöneticide ayarlara da yazılır (listeler hep aynı adla basılsın) */
document.addEventListener('change',async e=>{if(e.target&&e.target.id==='flrIg'&&ADMIN){const v=String(e.target.value||'').trim().replace(/^@/,'').slice(0,40);if(v!==String(SET().ig||'')){await put('settings','main',{...clone(SET()),ig:v});}}});
