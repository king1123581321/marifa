/* ================= Modül 51 — Yapay zekâ satış deneyimi · Paket 5: Onaylı bakım / beden geçişi / mevsimsel yenileme hatırlatmaları =================
   Kuyruk care_reminders (yalnızca sahip/yönetici). Çekirdek server/bakim-cekirdek.js (BAKIM; sunucu ve arayüz aynı kuralları kullanır).
   Hiçbir mesaj onaysız gitmez: bekliyor → onaylandi → gonderildi | iptal. KVKK: bakım = WhatsApp/SMS bilgilendirme onayı; beden/mevsim = + pazarlama onayı (gönderim anında yeniden denetlenir).
   Sunucu varsa toplu gönderim sunucudan (WhatsApp şablonu, yoksa Netgsm; çift sunucu kilidi); yoksa (Firebase/çevrimdışı) tek tek elle WhatsApp/SMS. Önek: HT*. */
COLS.push('care_reminders');if(!S.care_reminders)S.care_reminders={};
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Yapay/.test(n)),it=['ai_hatirlat','Bakım ve yenileme hatırlatmaları','a:htAc,htAyar'];if(g){g[1].push(it);FEATS.push({k:it[0],n:it[1],g:g[0],...featSpec(it[2])})}}
const HT_ACIK=()=>ADMIN&&(typeof ffOn!=='function'||ffOn('ai_hatirlat'));
const HT_DUR=[['bekliyor','Onay bekliyor','uyari'],['onaylandi','Onaylandı','ok'],['gonderildi','Gönderildi',''],['iptal','İptal','kotu']];
let HT={sek:'bekliyor'},HT_D=null;
const htAyar=()=>BAKIM.ayarBirlestir(SET().bakim);
async function htDurum(){if(!window.MARIFA_LOCAL)return HT_D=null;try{HT_D=await window.MARIFA_LOCAL.call('/api/bakim/durum')}catch(e){HT_D=null}return HT_D}
/** Sunucusuz kurulumda (Firebase) kuyruk istemcide üretilir; sunucu varsa sunucu üretir (çift üretim olmasın) */
async function htTara(sessiz){if(!HT_ACIK())return 0;
  if(window.MARIFA_LOCAL){try{const r=await window.MARIFA_LOCAL.call('/api/bakim/tara',{});if(!sessiz)toast(r.uyari||(r.eklenen?r.eklenen+' yeni hatırlatma kuyruğa eklendi':'Yeni hatırlatma yok'));return r.eklenen||0}catch(e){if(!sessiz)toast(e.message,1);return 0}}
  const yeni=BAKIM.adaylar({orders:S.orders,customers:S.customers,products:S.products,care_reminders:S.care_reminders},today(),SET().bakim,SET().name||'MARİFA',nowISO());
  for(const x of yeni)await put('care_reminders',x.id,x.d);if(yeni.length)audit('Hatırlatma kuyruğu tarandı',yeni.length+' yeni kayıt');if(!sessiz)toast(yeni.length?yeni.length+' yeni hatırlatma kuyruğa eklendi':'Yeni hatırlatma yok');return yeni.length}
const htSay=d=>vals('care_reminders').filter(r=>r.durum===d).length;
function htSatir(r){const c=S.customers[r.cid]||{},iz=BAKIM.izin(c,r.tur),ac=r.durum==='bekliyor'||r.durum==='onaylandi',ps=(r.pids||[]).map(p=>S.products[p]?.name).filter(Boolean).join(', ');
  return `<div class="card" style="margin:8px 0;padding:10px" data-ht="${esc(r.id)}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
    <div><b>${esc(c.anon?'Silinmiş müşteri':c.name||'—')}</b> ${UX.rozet(BAKIM.TUR_AD[r.tur]||r.tur,r.pazarlama?'uyari':'')} <span class="muted" style="font-size:13px">· ${esc(fD(r.planlanan))}${r.oid?' · '+esc(r.oid):''}</span></div>
    <div>${iz.ok?UX.rozet(r.pazarlama?'WA + pazarlama onayı':'WA onayı','ok'):UX.rozet(iz.neden,'kotu')}${r.kanal?' '+UX.rozet(r.kanal==='wa'?'WhatsApp':r.kanal==='sms'?'SMS':'Elle','')+'':''}</div></div>
    ${ps?`<div class="muted" style="font-size:13px;margin-top:4px">${esc(ps)}</div>`:''}
    ${ac?`<label class="field" style="margin:8px 0 0"><span class="sr-only">Mesaj metni</span><textarea rows="2" data-htm="${esc(r.id)}" maxlength="900" aria-label="${esc((c.name||'')+' mesaj metni')}">${esc(r.metin||'')}</textarea></label>`:`<p style="margin:6px 0 0;font-size:14px">${esc(r.metin||'')}</p>`}
    ${r.hata?`<p class="muted" style="font-size:12px;color:var(--red)">${esc(r.hata)}</p>`:''}
    <div class="acts" style="margin-top:8px">${r.durum==='bekliyor'?`<button type="button" class="btn s p" data-a="htOnayla" data-id="${esc(r.id)}" ${iz.ok?'':'disabled'}>Onayla</button>`:''}
     ${ac&&iz.ok?`<button type="button" class="btn s" data-a="htElle" data-id="${esc(r.id)}">Elle gönder</button>`:''}
     ${r.durum==='onaylandi'?`<button type="button" class="btn s" data-a="htGeri" data-id="${esc(r.id)}">Onayı geri al</button>`:''}
     ${ac?`<button type="button" class="btn s" data-a="htIptal" data-id="${esc(r.id)}">İptal</button>`:''}</div></div>`}
function htCiz(){const ls=vals('care_reminders').filter(r=>r.durum===HT.sek).sort((a,b)=>a.planlanan<b.planlanan?-1:1),a=htAyar(),d=HT_D,t=today(),hazir=vals('care_reminders').filter(r=>r.durum==='onaylandi'&&r.planlanan<=t).length;
  const kanal=!window.MARIFA_LOCAL?'Sunucusuz kurulum: mesajlar tek tek “Elle gönder” ile WhatsApp/SMS üzerinden gider.':!d?'Sunucu durumu alınamadı.':d.wa?'Toplu gönderim: WhatsApp şablonu “'+a.waSablon+'”'+(d.sms?' (olmazsa Netgsm SMS)':''):d.sms?'Toplu gönderim: Netgsm SMS':'WhatsApp ya da Netgsm bağlı değil; “Elle gönder” kullanılabilir.';
  sheet('🔔 Hatırlatma kuyruğu',`<p class="muted" style="margin-top:0;font-size:13px">Satıştan sonra yıkama/bakım (${a.bakim.gun} gün), bebek beden geçişi (${a.beden.min}–${a.beden.max} gün)${a.mevsim.acik?', mevsimsel yenileme':''}. Mesajlar yalnızca onaylarsanız gider. Pazarlama içerikli olanlar KVKK pazarlama onayı ister.</p>
   <div class="acts" role="group" aria-label="Durum" style="flex-wrap:wrap">${HT_DUR.map(([k,n])=>`<button type="button" class="btn s${HT.sek===k?' p':''}" data-a="htSek" data-k="${k}" aria-pressed="${HT.sek===k}">${n} (${htSay(k)})</button>`).join('')}</div>
   <p class="muted" style="font-size:13px">${esc(kanal)}${d&&d.kilit&&!d.bizde?' · Gönderim '+esc(d.kilit.sunucu)+' üzerinde çalışıyor.':''}${a.otoGonder?' · Otomatik gönderim AÇIK (onaylılar planlanan günde gider).':''}</p>
   <div class="acts" style="flex-wrap:wrap"><button type="button" class="btn s" data-a="htTaraB">↻ Şimdi tara</button>${HT.sek==='bekliyor'&&ls.length?`<button type="button" class="btn s" data-a="htHepsi">Uygun olanların tümünü onayla</button>`:''}
    ${window.MARIFA_LOCAL&&d&&(d.wa||d.sms)?`<button type="button" class="btn s p" data-a="htGonder" ${hazir?'':'disabled'}>Zamanı gelen onaylıları gönder (${hazir})</button>`:''}<button type="button" class="btn s" data-a="htAyar">⚙ Ayarlar</button></div>
   ${ls.length?ls.slice(0,150).map(htSatir).join('')+(ls.length>150?`<p class="muted">İlk 150 kayıt gösteriliyor.</p>`:''):UX.bos({ikon:'🔔',baslik:'Bu bölümde kayıt yok',metin:HT.sek==='bekliyor'?'Yeni satışlardan uygun olanlar burada onayınızı bekler.':''})}`,'',null)}
A.htAc=async()=>{if(!HT_ACIK())return toast('Hatırlatma kuyruğu yalnızca sahip ve yöneticidedir.',1);HT.sek=HT.sek||'bekliyor';htCiz();await htDurum();if(!window.MARIFA_LOCAL)await htTara(true);if($('#shT')?.textContent.startsWith('🔔'))htCiz()};
A.htSek=b=>{HT.sek=b.dataset.k;htCiz()};
A.htTaraB=async b=>{b.disabled=true;await htTara(false);htCiz()};
async function htYaz(id,deg){const r=clone(S.care_reminders[id]);if(!r)return;delete r.id;const m=$(`[data-htm="${CSS.escape(id)}"]`);if(m&&(r.durum==='bekliyor'||r.durum==='onaylandi'))r.metin=m.value.replace(/[\r\n\t]+/g,' · ').trim().slice(0,900);Object.assign(r,deg);await put('care_reminders',id,r)}
A.htOnayla=async b=>{const id=b.dataset.id,r=S.care_reminders[id];if(!BAKIM.izin(S.customers[r.cid],r.tur).ok)return toast('Müşterinin onayı yok.',1);await htYaz(id,{durum:'onaylandi',onayBy:SELLER||'',onayAt:nowISO()});audit('Hatırlatma onaylandı',(S.customers[r.cid]?.name||'')+' · '+(BAKIM.TUR_AD[r.tur]||r.tur),id);htCiz()};
A.htGeri=async b=>{await htYaz(b.dataset.id,{durum:'bekliyor',onayBy:'',onayAt:''});htCiz()};
A.htIptal=async b=>{const id=b.dataset.id;await htYaz(id,{durum:'iptal',iptalAt:nowISO(),iptalBy:SELLER||''});audit('Hatırlatma iptal edildi',S.customers[S.care_reminders[id]?.cid]?.name||'',id);htCiz()};
A.htHepsi=async()=>{const ls=vals('care_reminders').filter(r=>r.durum==='bekliyor'&&BAKIM.izin(S.customers[r.cid],r.tur).ok);if(!ls.length)return toast('Onaylanabilecek kayıt yok.',1);
  if(!(await ask(ls.length+' hatırlatma onaylansın mı? Onaylananlar planlanan günde gönderilmeye hazır olur.','Onayla')))return;
  for(const r of ls){const x=clone(r);delete x.id;x.durum='onaylandi';x.onayBy=SELLER||'';x.onayAt=nowISO();await put('care_reminders',r.id,x)}audit('Hatırlatmalar toplu onaylandı',ls.length+' kayıt');toast(ls.length+' hatırlatma onaylandı');htCiz()};
A.htGonder=async b=>{const t=today(),ls=vals('care_reminders').filter(r=>r.durum==='onaylandi'&&r.planlanan<=t);if(!ls.length)return;
  if(!(await ask(ls.length+' müşteriye hatırlatma mesajı gönderilsin mi? Bu işlem geri alınamaz.','Gönder')))return;b.disabled=true;
  try{const r=await window.MARIFA_LOCAL.call('/api/bakim/gonder',{ids:ls.map(x=>x.id)});toast(r.gonderilen+' mesaj gönderildi'+(r.atlanan.length?' · '+r.atlanan.length+' atlandı ('+r.atlanan[0].neden+')':''),r.atlanan.length&&!r.gonderilen)}
  catch(e){toast(e.message+(/bağlı değil/.test(e.message)?'':''),1)}htCiz()};
A.htElle=b=>{const id=b.dataset.id,r=S.care_reminders[id],c=S.customers[r.cid];if(!c||!BAKIM.izin(c,r.tur).ok)return toast('Müşterinin onayı yok.',1);
  const m=$(`[data-htm="${CSS.escape(id)}"]`),txt=(m?m.value:r.metin).replace(/[\r\n\t]+/g,' · ').trim();
  msgSend({title:'Hatırlatma gönder · '+c.name,phone:c.phone,text:txt,cid:r.cid,tur:r.pazarlama?'pazarlama':'bilgi',sonra:async k=>{const x=clone(S.care_reminders[id]);delete x.id;x.durum='gonderildi';x.kanal='elle';x.metin=txt;x.gonderAt=nowISO();x.onayBy=x.onayBy||SELLER||'';await put('care_reminders',id,x);audit('Hatırlatma elle gönderildi',c.name+' · '+k,id)}})};
document.addEventListener('focusout',e=>{const t=e.target;if(t.dataset&&t.dataset.htm&&S.care_reminders[t.dataset.htm]&&t.value.trim()!==S.care_reminders[t.dataset.htm].metin)htYaz(t.dataset.htm,{})});

/* ---------- Ayarlar ---------- */
A.htAyar=()=>{if(!ADMIN)return;const a=htAyar(),cb=(n,v,l)=>`<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" name="${n}" ${v?'checked':''}> ${l}</label>`,num=(n,v,l)=>`<label class="field"><span>${l}</span><input name="${n}" inputmode="numeric" value="${esc(String(v))}"></label>`;
  sheet('Hatırlatma ayarları',`${cb('acik',a.acik,'Hatırlatma kuyruğu açık')}
   <h3>Yıkama / bakım (bilgilendirme)</h3>${cb('b_acik',a.bakim.acik,'Açık')}<div class="cols">${num('b_gun',a.bakim.gun,'Satıştan kaç gün sonra')}<label class="field"><span>Kategori/ürün sözcükleri (| ile)</span><input name="b_kat" value="${esc(a.bakim.kat)}"></label></div>
   <label class="field"><span>Mesaj</span><textarea name="m_bakim" rows="3">${esc(a.metin.bakim)}</textarea></label>
   <h3>Bebek beden geçişi (pazarlama)</h3>${cb('z_acik',a.beden.acik,'Açık')}<div class="cols">${num('z_min',a.beden.min,'En erken (gün)')}${num('z_max',a.beden.max,'En geç (gün)')}</div><label class="field"><span>Kategori/ürün sözcükleri</span><input name="z_kat" value="${esc(a.beden.kat)}"></label>
   <label class="field"><span>Mesaj</span><textarea name="m_beden" rows="3">${esc(a.metin.beden)}</textarea></label>
   <h3>Mevsimsel yenileme (pazarlama)</h3>${cb('v_acik',a.mevsim.acik,'Açık')}<div class="cols"><label class="field"><span>Sezon başları (AA-GG, virgülle)</span><input name="v_tar" value="${esc(a.mevsim.tarihler.join(', '))}"></label>${num('v_pen',a.mevsim.pencere,'Pencere (± gün)')}</div>
   <label class="field"><span>Kategori/ürün sözcükleri</span><input name="v_kat" value="${esc(a.mevsim.kat)}"></label><label class="field"><span>Mesaj</span><textarea name="m_mevsim" rows="3">${esc(a.metin.mevsim)}</textarea></label>
   <p class="muted" style="font-size:13px">Kullanılabilir alanlar: {ad} (yalnızca ilk ad), {magaza}, {urun}. Satır sonları WhatsApp şablonu kuralı gereği “ · ” ile birleştirilir. Telefon numarası mesaja ve yapay zekâya eklenmez.</p>
   <h3>Gönderim</h3><label class="field"><span>WhatsApp şablon adı (Meta’da onaylı, tek metin parametreli)</span><input name="wa" value="${esc(a.waSablon)}"></label>
   ${cb('oto',a.otoGonder,'Onaylı hatırlatmaları planlanan günde otomatik gönder (önerilmez; varsayılan kapalı)')}`,'Kaydet',async f=>{
    const n=(v,d,lo,hi)=>{const x=parseInt(v,10);return Number.isInteger(x)&&x>=lo&&x<=hi?x:d},tl=String(f.v_tar||'').split(/[,\s]+/).filter(x=>/^\d{2}-\d{2}$/.test(x)).slice(0,6);
    const b={acik:!!f.acik,otoGonder:!!f.oto,waSablon:String(f.wa||'').trim().replace(/[^a-z0-9_]/gi,'').slice(0,60)||a.waSablon,
      bakim:{acik:!!f.b_acik,gun:n(f.b_gun,3,0,60),kat:String(f.b_kat||'').slice(0,300)},beden:{acik:!!f.z_acik,min:n(f.z_min,90,30,365),max:n(f.z_max,120,30,400),kat:String(f.z_kat||'').slice(0,300)},
      mevsim:{acik:!!f.v_acik,tarihler:tl.length?tl:a.mevsim.tarihler,pencere:n(f.v_pen,14,1,45),gecmisGun:a.mevsim.gecmisGun,kat:String(f.v_kat||'').slice(0,300)},
      metin:{bakim:String(f.m_bakim||'').trim().slice(0,600),beden:String(f.m_beden||'').trim().slice(0,600),mevsim:String(f.m_mevsim||'').trim().slice(0,600)}};
    if(b.beden.max<b.beden.min)return toast('Beden geçişi: en geç gün, en erkenden küçük olamaz.',1);
    if(b.otoGonder&&!a.otoGonder&&!(await ask('Otomatik gönderim açılsın mı? Onayladığınız mesajlar planlanan günde siz bakmadan gider.','Aç',1)))return false;
    await put('settings','main',{...clone(SET()),bakim:b});audit('Hatırlatma ayarları güncellendi','oto: '+(b.otoGonder?'açık':'kapalı')+' · bakım '+(b.bakim.acik?'açık':'kapalı')+' · beden '+(b.beden.acik?'açık':'kapalı')+' · mevsim '+(b.mevsim.acik?'açık':'kapalı'));toast('Kaydedildi');setTimeout(()=>A.htAc(),50);return false})};

/* ---------- Giriş noktaları: Ayarlar kartı, bildirim, Ctrl+K, müşteri listesi ---------- */
const ayarHT=V.ayarlar;V.ayarlar=()=>{const h=ayarHT();if(!HT_ACIK())return h;const n=htSay('bekliyor');
  return h+`<div class="card" style="margin-top:16px" id="htKart"><h2>Bakım ve yenileme hatırlatmaları</h2><p class="muted">Satıştan sonra yıkama/bakım, bebek beden geçişi ve mevsim yenileme mesajları onayınızla gider. KVKK onayı olmayan müşteriye hiç önerilmez.</p><div class="acts"><button type="button" class="btn p" data-a="htAc">Kuyruğu aç${n?' ('+n+' bekliyor)':''}</button><button type="button" class="btn" data-a="htAyar">Ayarlar</button></div></div>`};
const notifsHT=notifs;notifs=function(){const out=notifsHT();try{if(HT_ACIK()){const n=htSay('bekliyor');if(n)out.unshift({at:today()+'T00:00:05',type:'Onay bekleyen hatırlatma',t:n+' müşteri mesajı',d:'Ayarlar › Bakım ve yenileme hatırlatmaları',c:'b-warn'})}}catch(e){}return out};
const kpHT=kpAra;kpAra=function(q){const out=kpHT(q);try{if(!HT_ACIK())return out;const n=KP_NORM(q);if(n&&['hatirlat','bakim','yenileme','beden'].some(k=>k.includes(n)||n.includes(k)))out.unshift({t:'Hatırlatma kuyruğu',d:htSay('bekliyor')+' onay bekliyor',ik:'🔔',f:()=>A.htAc()})}catch(e){}return out};
setTimeout(()=>{try{if(window.MARIFA_LOCAL&&HT_ACIK())htDurum()}catch(e){}},3000);
