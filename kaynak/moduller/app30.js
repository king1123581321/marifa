/* ================= Modül 44 (UX Paket 10): denetim kaydı süzgeç + fark · kilit ekranında kullanıcı değiştirme · şifre gücü ·
   personel profilleri · yapay zekâ öneri çipleri ve günlük kota · yedek doğrulama · kurulum listesi ve iki adımlı doğrulama sihirbazı =================
   Önekler: DK*, KK*, SG*, PP*, YZ*, YDV*, KL*. Denetim kaydı yalnızca okunur; hiçbir kayıt değiştirilmez ya da silinmez. */
const DK_CSS=`.dkFark .esk{text-decoration:line-through;color:var(--sub)}.dkFark .yen{font-weight:600}.dkGun{position:sticky;top:-18px;background:var(--card);z-index:1;font-size:13px;color:var(--sub);padding:8px 0 4px;margin:0}
.sgGuc{height:6px;border-radius:3px;background:var(--fill);overflow:hidden;margin-top:6px}.sgGuc>span{display:block;height:100%;transition:width .2s}.sgMet{font-size:13px;margin-top:4px}
.klList .row{min-height:52px}.klList .ok{color:var(--green);font-weight:700}`;
(()=>{const s=document.createElement('style');s.textContent=DK_CSS;document.head.appendChild(s)})();

/* ---------- 1) Denetim kaydı: arama, tür ve kişi süzgeci, tarih, fark görünümü, CSV ---------- */
const DK_TUR=[['hepsi','Hepsi',/./],['satis','Satış / iade',/satış|iade|iptal|tahsilat|taksit/i],['fiyat','Fiyat',/fiyat|zam|indirim/i],['kasa','Kasa',/kasa|gün sonu|vardiya/i],['silme','Silme',/sil|kaldır|anonim|kişisel veri/i],
  ['guvenlik','Giriş & güvenlik',/giriş|çıkış|şifre|pin|kilit|doğrulama|kullanıcı|rol|2fa|yetki/i],['ayar','Ayar & yedek',/ayar|yedek|güncelleme|personel ekranı|eğitim/i],['online','Online',/online|trendyol|site|imza bağlantı/i]];
let DK={xs:[],q:'',tur:'hepsi',kim:'',bas:'',son:''};
function dkFark(d){const m=String(d||'').split(/\s*(?:→|->)\s*/);if(m.length!==2)return esc(d||'');const sol=m[0].split(' · '),es=sol.pop();return `${sol.length?esc(sol.join(' · '))+' · ':''}<span class="dkFark"><span class="esk">${esc(es)}</span> → <span class="yen">${esc(m[1])}</span></span>`}
function dkSuz(){const rx=(DK_TUR.find(t=>t[0]===DK.tur)||DK_TUR[0])[2],q=DK.q.toLocaleLowerCase('tr-TR');
  return DK.xs.filter(e=>{const by=e.by||e.email||'',d=String(e.at||'').slice(0,10);return rx.test(e.ev+' '+(e.d||''))&&(!q||(e.ev+' '+(e.d||'')+' '+by).toLocaleLowerCase('tr-TR').includes(q))&&(!DK.kim||by===DK.kim)&&(!DK.bas||d>=DK.bas)&&(!DK.son||d<=DK.son)})}
function dkCiz(){const b=$('#dkL');if(!b)return;const xs=dkSuz();let gun='',h='';
  for(const e of xs.slice(0,400)){const g=String(e.at||'').slice(0,10);if(g!==gun){gun=g;h+=`<h3 class="dkGun">${esc(fD(g))}</h3>`}
    h+=`<div class="row"><div class="m"><div class="t">${esc(e.ev)}</div><div class="d" style="white-space:normal">${dkFark(e.d)}</div></div><div class="k" style="font-size:12.5px;text-align:right">${esc(String(tm(e.at||'')).slice(-5))}<br><span class="muted">${esc(e.by||e.email||'')}</span></div></div>`}
  b.innerHTML=h||UX.bos({ikon:'🔎',baslik:'Bu süzgece uyan kayıt yok'});$('#dkN').textContent=xs.length+' kayıt'}
A.auditView=async()=>{if(!ADMIN)return;sheet('Denetim kaydı',UX.iskelet(6,44),null);const xs=await auditList(1000);if(xs==null){$('#shB').innerHTML='<p class="muted">Kayıtlar okunamadı.</p>';return}
  DK={...DK,xs};const kis=[...new Set(xs.map(e=>e.by||e.email||'').filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
  $('#shB').innerHTML=`<p class="muted" style="margin-top:0">Kayıtlar sonradan değiştirilemez ya da silinemez${window.AUDIT_W?'':' (Firebase sürümünde)'}. <span id="dkN"></span></p>
   <div class="search"><input id="dkQ" placeholder="Ara: ürün, müşteri, belge no…" value="${esc(DK.q)}" aria-label="Denetim kaydında ara" autocomplete="off"></div>
   <div class="uxCipler" role="group" aria-label="Tür" style="margin:8px 0">${DK_TUR.map(([k,l])=>`<button type="button" class="uxCip" data-a="dkTur" data-v="${k}" aria-pressed="${DK.tur===k}">${l}</button>`).join('')}</div>
   <div class="cols"><label class="field"><span>Kişi</span><select id="dkKim"><option value="">Herkes</option>${kis.map(k=>`<option ${DK.kim===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label><label class="field"><span>Başlangıç</span><input type="date" id="dkBas" value="${esc(DK.bas)}"></label><label class="field"><span>Bitiş</span><input type="date" id="dkSon" value="${esc(DK.son)}"></label></div>
   <div class="acts" style="margin:0 0 8px"><button type="button" class="btn s" data-a="dkCsv">CSV indir</button></div><div class="list" id="dkL"></div>`;dkCiz()};
A.dkTur=b=>{DK.tur=b.dataset.v;document.querySelectorAll('[data-a=dkTur]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===DK.tur));dkCiz()};
const dkGec=uxGecikme(dkCiz,150);
document.addEventListener('input',e=>{const t=e.target;if(t.id==='dkQ'){DK.q=t.value;dkGec()}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='dkKim'){DK.kim=t.value;dkCiz()}if(t.id==='dkBas'){DK.bas=t.value;dkCiz()}if(t.id==='dkSon'){DK.son=t.value;dkCiz()}});
A.dkCsv=()=>{const q=s=>'"'+String(s??'').replace(/"/g,'""')+'"',xs=dkSuz(),csv='\uFEFF'+['Zaman;Olay;Ayrıntı;Kim'].concat(xs.map(e=>[tm(e.at||''),e.ev,e.d,e.by||e.email].map(q).join(';'))).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='MARIFA-denetim-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);audit('Denetim kaydı dışa aktarıldı',xs.length+' kayıt')};

/* ---------- 2) Kilit ekranı: kullanıcı değiştir + başlıkta hızlı kilit ---------- */
const lockDraw44=lockDraw;lockDraw=function(...a){const r=lockDraw44.apply(this,a);try{const f=$('#lockF');if(f&&!$('#kkDeg')&&window.ME){f.insertAdjacentHTML('beforeend',`<button type="button" id="kkDeg" class="btn s" style="margin-top:14px;width:100%">Başka kullanıcıyla gir</button><p class="muted" style="font-size:13px;margin-top:6px">${esc(window.ME.email||'')} oturumu kapatılır.</p>`);
  $('#kkDeg').onclick=async()=>{try{await audit('Kilit ekranından kullanıcı değiştirildi',window.ME.email||'')}catch(e){}LOCKED=false;$('#lockS')?.remove();firebase.auth().signOut()}}}catch(e){}return r};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='L'||e.key==='l')&&lockCfg()){e.preventDefault();lockNow()}});
new MutationObserver(()=>{const k=$('#kpBtn');if(k&&lockCfg()&&!$('#kkBtn')){k.insertAdjacentHTML('beforebegin','<button type="button" id="kkBtn" class="btn s" data-a="lockNow" title="Ekranı kilitle (Ctrl+Shift+L)" aria-label="Ekranı kilitle">🔒</button>')}}).observe(document.body,{childList:true,subtree:false});
setTimeout(()=>{const k=$('#kpBtn');if(k&&lockCfg()&&!$('#kkBtn'))k.insertAdjacentHTML('beforebegin','<button type="button" id="kkBtn" class="btn s" data-a="lockNow" title="Ekranı kilitle (Ctrl+Shift+L)" aria-label="Ekranı kilitle">🔒</button>')},1500);

/* ---------- 3) Şifre gücü (yeni şifre alanları; PIN alanları hariç) ---------- */
const SG_YAYGIN=/^(123456|12345678|qwerty|password|sifre|şifre|parola|marifa|asyagmur|asyağmur|111111|000000|abc123|istanbul|galatasaray|fenerbahce|besiktas)/i;
function sgPuan(p){let s=0;if(p.length>=8)s++;if(p.length>=12)s++;if(/[a-zçğıöşü]/.test(p)&&/[A-ZÇĞİÖŞÜ]/.test(p))s++;if(/\d/.test(p))s++;if(/[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/.test(p))s++;
  if(SG_YAYGIN.test(p)||/(.)\1{3,}/.test(p)||/^\d+$/.test(p))s=0;return Math.min(4,s)}
const SG_AD=['Çok zayıf','Zayıf','Orta','İyi','Güçlü'],SG_RENK=['var(--red)','var(--red)','var(--orange)','var(--green)','var(--green)'];
document.addEventListener('input',e=>{const t=e.target;if(t.tagName!=='INPUT'||t.type!=='password'||t.getAttribute('autocomplete')!=='new-password'||t.inputMode==='numeric'||t.getAttribute('inputmode')==='numeric')return;
  let m=t.parentElement.querySelector('.sgMetre');if(!m){t.insertAdjacentHTML('afterend','<div class="sgMetre"><div class="sgGuc" aria-hidden="true"><span></span></div><div class="sgMet" role="status" aria-live="polite"></div></div>');m=t.parentElement.querySelector('.sgMetre')}
  const p=t.value,s=sgPuan(p),ek=[];if(p.length<10)ek.push('en az 10 karakter');if(!/\d/.test(p))ek.push('rakam');if(!/[a-zçğıöşü]/i.test(p))ek.push('harf');if(SG_YAYGIN.test(p))ek.push('çok bilinen bir şifre');
  m.querySelector('.sgGuc span').style.cssText=`width:${p?(s+1)*20:0}%;background:${SG_RENK[s]}`;m.querySelector('.sgMet').textContent=p?SG_AD[s]+(ek.length?' · eksik: '+ek.join(', '):''):''});

/* ---------- 4) Personel ekranları: hazır profiller ---------- */
const PP={kasa:{ad:'Kasa personeli',kapali:/^(u_yeni|u_top|u_transfer|u_sarf|o_iptal|k_gunsonu|b_etiket|b_atolye|s_kupon)$/},depo:{ad:'Depo / stok',kapali:/^(b_satis|b_kasa|b_vade|s_|k_|o_|m_tahsilat)/},tam:{ad:'Tam yetkili personel',kapali:/^$/}};
const ffCard44=ffCard;ffCard=function(){const h=ffCard44();return h.replace('<div class="acts" style="margin:6px 0 10px">',`<div class="field" style="margin:8px 0 4px"><span>Hazır profil</span><div class="uxCipler">${Object.entries(PP).map(([k,p])=>`<button type="button" class="uxCip" data-a="ppUygula" data-v="${k}">${esc(p.ad)}</button>`).join('')}</div></div><div class="acts" style="margin:6px 0 10px">`)};
A.ppUygula=async b=>{const p=PP[b.dataset.v];if(!p||!ADMIN)return;const kap=FEATS.filter(x=>p.kapali.test(x.k));
  if(!(await ask(`"${p.ad}" profili uygulansın mı? ${kap.length?kap.length+' özellik kapanır: '+kap.slice(0,5).map(x=>x.n).join(', ')+(kap.length>5?'…':''):'Tüm özellikler açılır.'}`,'Uygula')))return;
  await ffSave(f=>{const t=FFT==='staff'?f.staff:(f.users[FFT]=f.users[FFT]||{});FEATS.forEach(x=>t[x.k]=!p.kapali.test(x.k))});toast(p.ad+' profili uygulandı')};

/* ---------- 5) Yapay zekâ: öneri çipleri her zaman + günlük kota ---------- */
let YZK=null,YZKT=0;async function yzKota(){if(!window.MARIFA_LOCAL)return null;if(YZK&&Date.now()-YZKT<30e3)return YZK;try{YZK=await window.MARIFA_LOCAL.call('/api/ai/kota');YZKT=Date.now()}catch(e){YZK=null}return YZK}
const asst44=asstSheet;asstSheet=function(r,pre){asst44(r,pre);try{const a=ASST[r],b=$('#shB');if(!a||!b)return;const h=CHAT[r]||[];
  if(h.length&&!b.querySelector('.qkt')){const inp=$('#aiIn');inp&&inp.parentElement.insertAdjacentHTML('beforebegin',`<div class="uxCipler" style="margin-top:6px" aria-label="Önerilen sorular">${a.t.map(t=>`<button type="button" class="uxCip" data-a="aiTask" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`)}
  yzKota().then(k=>{const p=b.querySelector('p.muted:last-of-type');if(!k||!p||$('#yzK'))return;const kal=Math.max(0,k.sohbetSinir-k.sohbet);p.insertAdjacentHTML('afterend',`<p id="yzK" class="muted" style="font-size:12px;margin:2px 0 0">Bugün ${k.sohbet} / ${k.sohbetSinir} soru kullanıldı${kal<=20?' · <b style="color:var(--orange)">'+kal+' hakkınız kaldı</b>':''}</p>`)})}catch(e){}};
const aiSend44=A.aiSend;A.aiSend=async(...a)=>{YZKT=0;return aiSend44(...a)};

/* ---------- 6) Yedek doğrulama kartı ---------- */
let YDV=null;
A.ydDogrula=async b=>{b.disabled=true;b.textContent='Doğrulanıyor…';try{YDV=await window.MARIFA_LOCAL.call('/api/yedek/dogrula',{})}catch(e){YDV={hata:e.message}}b.disabled=false;schedule()};
function ydvHTML(){if(!YDV)return '';if(!YDV.ok)return `<div class="row"><div class="m"><div class="t">Son doğrulama</div><div class="d" style="color:var(--red)">${esc(YDV.hata||'Doğrulanamadı')}</div></div>${UX.rozet('Sorun','kotu')}</div>`;
  const fk=YDV.farklar||[];return `<div class="row"><div class="m"><div class="t">Son yedek açıldı ✓</div><div class="d">${esc(YDV.ad)} · ${(YDV.boyut/1048576).toLocaleString('tr-TR',{maximumFractionDigits:1})} MB · ${YDV.sifreli?'şifreli':'şifresiz'} · ${YDV.kayit} kayıt (şu an ${YDV.canli})</div>${fk.length?`<div class="d">Yedekten sonra değişen: ${fk.slice(0,6).map(f=>esc(f.c)+' '+f.yedek+'→'+f.canli).join(', ')}</div>`:''}</div>${UX.rozet('Sağlam','ok')}</div>`}
const ydCard44=ydCard;ydCard=function(){const h=ydCard44();if(!window.MARIFA_LOCAL||typeof ROLE==='undefined'||ROLE!=='owner'||!YD||!YD.sifre)return h;
  return h.replace(/<\/div>\s*$/,`<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:8px">${ydvHTML()}<div class="acts" style="margin-top:6px"><button type="button" class="btn s" data-a="ydDogrula">🔍 Son yedeği doğrula</button></div><p class="muted" style="font-size:13px">Yedek dosyası açılıp şifresi çözülür ve kayıt sayıları canlı veriyle karşılaştırılır. Veri değişmez.</p></div></div>`)};

/* ---------- 7) Kurulum kontrol listesi (Özet, yalnızca sahip) + iki adımlı doğrulama sihirbazı ---------- */
const KL_K='marifa.kurulumGizle';
function klMaddeler(){const s=SET()||{},on2=typeof mfaList==='function'?mfaList().length>0:null;return [
  ['Mağaza adı, telefon ve adres',!!(s.name&&s.phone&&(s.address||s.addr)),'magaza'],
  ['En az bir ürün',vals('products').length>0,'#urunler'],
  ['Personel kullanıcısı',vals('users').length>1,'guvenlik'],
  ['Cihaz kilidi (PIN)',!!lockCfg(),'a:lockSet'],
  ...(on2===null?[]:[['İki adımlı doğrulama',on2,'a:mfaOn']]),
  ...(window.MARIFA_LOCAL?[['Yedek şifresi ve otomatik yedek',!!(YD&&YD.sifre),'yedek']]:[])]}
function klKart(){if(typeof ROLE==='undefined'||ROLE!=='owner')return '';try{if(localStorage.getItem(KL_K)==='1')return ''}catch(e){}
  if(window.MARIFA_LOCAL&&!YD)ydLoad&&ydLoad();const xs=klMaddeler(),n=xs.filter(x=>x[1]).length;if(n===xs.length)return '';
  return `<div class="card" style="margin-bottom:16px"><h2>Kurulum ${UX.rozet(n+' / '+xs.length,n>=xs.length-1?'ok':'uyari')}<button type="button" class="r btn s" data-a="klGizle">Gizle</button></h2><div class="list klList">${xs.map(([l,ok,h])=>`<div class="row"><div class="m"><div class="t">${ok?'<span class="ok" aria-label="tamam">✓</span> ':''}${esc(l)}</div></div>${ok?'':`<button type="button" class="btn s p" data-a="klGit" data-v="${esc(h)}">Ayarla</button>`}</div>`).join('')}</div></div>`}
A.klGit=b=>{const v=b.dataset.v;if(v.startsWith('a:'))return A[v.slice(2)]&&A[v.slice(2)]();if(v.startsWith('#')){location.hash=v;return}UI.aym=v;location.hash='#ayarlar';schedule()};
A.klGizle=()=>{try{localStorage.setItem(KL_K,'1')}catch(e){}schedule()};
const ozet44=V.ozet;V.ozet=()=>{const h=ozet44();try{return klKart()+h}catch(e){return h}};
// İki adımlı doğrulama: adım göstergesi, anahtar kopyalama, 6 hane girilince otomatik onay
setTimeout(()=>{if(A.mfaOn){const mfa44=A.mfaOn;A.mfaOn=async(...a)=>{await mfa44(...a);try{const b=$('#shB');if(!b||!/İki adımlı/.test($('#shT')?.textContent||''))return;
  b.insertAdjacentHTML('afterbegin',`<div style="margin-bottom:10px">${UX.adimlar(['Uygulamayı kur','QR kodu okut','Kodu yaz'],1)}</div>`);
  const k=b.querySelector('code');k&&k.insertAdjacentHTML('afterend',' <button type="button" class="btn s" data-a="mfaKopya">Kopyala</button>');
  const i=b.querySelector('[name=c]');if(i){i.addEventListener('input',()=>{const v=i.value.replace(/\D/g,'');b.querySelectorAll('.uxAdim li').forEach((li,n)=>{li.className=n<(v.length?2:1)?'ok':n===(v.length?2:1)?'on':''});if(v.length===6)setTimeout(()=>$('#shOk')?.click(),150)})}
  b.insertAdjacentHTML('beforeend','<p class="muted" style="font-size:13px">Etkinleştirince oturum kapanır; yeniden girişte şifrenizle birlikte uygulamadaki kod sorulur.</p>')}catch(e){}}}},0);
A.mfaKopya=()=>{const c=$('#shB code');if(c)navigator.clipboard?.writeText(c.textContent).then(()=>toast('Anahtar kopyalandı'))};

/* ---------- 8) Firebase sürümü uyumluluk notu ---------- */
const ayar44=V.ayarlar;V.ayarlar=()=>{const h=ayar44();if(window.MARIFA_LOCAL||!ADMIN)return h;
  return h+`<div class="card" style="margin-top:16px"><h2>Bu sürümde olmayanlar</h2><p class="muted">Firebase (yalnızca tarayıcı) sürümünde şunlar MARİFA sunucusu gerektirdiği için çalışmaz: internet sitesi ve iyzico, Trendyol siparişleri, telefonla barkod okutma, uzaktan imza bağlantısı ve iptali, Netgsm SMS ve sesli arama, otomatik Drive yedeği ve yedek doğrulama, yapay zekâ kotası. Bunlar için bilgisayar uygulamasını ya da bulut sunucusunu kullanın.</p></div>`};

/* ---------- 9) Toplu fiyat değişikliği ve geri alma denetim kaydına yazılır (kritik işlem kuralı) ---------- */
const putDK=put;put=async function(c,id,o){const yeni=c==='pricelog'&&!S.pricelog[id],geri=c==='pricelog'&&S.pricelog[id]&&!S.pricelog[id].undo&&o&&o.undo;const r=await putDK(c,id,o);
  try{if(r&&yeni)audit('Toplu fiyat değişikliği',(o.n||0)+' ürün · '+(o.type==='excel'?'Excel fiyat listesi':(o.filter&&(o.filter.cat||o.filter.kw))||'tüm ürünler')+(o.val?' · '+o.val:''));
    if(r&&geri)audit('Toplu fiyat değişikliği geri alındı',(o.n||0)+' ürün')}catch(e){}return r};
