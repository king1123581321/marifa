/* ================= Modül 39 (UX Paket 4): menü grupları + favoriler, Ayarlar Merkezi, Ctrl+K komut paleti =================
   Önek: MNU*, AYM*, KP*. DOM'u yeniden kurmaz: menü bağlantılarına CSS sırası/sınıfı verir, ayar kartlarını sekmelere göre gizler.
   Özellik anahtarlarıyla (FEAT) gizlenen bölümler gizli kalır. */
const KP_NORM=s=>String(s||'').toLocaleLowerCase('tr').replace(/[ıİ]/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').trim();
const KP_ROL=()=>typeof ROLE!=='undefined'?ROLE:(ADMIN?'admin':'staff');
/* ---------- 1) Sol menü grupları ve favoriler ---------- */
const MNU_G=[['Satış',['satis','kasa','teklif','fiyatgor','ekran']],['Ürün & Stok',['urunler','katalog','etiket','transfer']],['Müşteri & Taksit',['musteriler','vade','ceyiz']],['Perde & Atölye',['perde','atolye']],['Online & Pazar Yeri',['online','vitrin']],['Finans & Rapor',['finans']],['Ayarlar',['ayarlar']]];
const MNU_FK='marifa.favori';
const mnuFav=()=>{try{return JSON.parse(localStorage.getItem(MNU_FK)||'[]').filter(x=>typeof x==='string').slice(0,8)}catch(e){return []}};
(()=>{const st=document.createElement('style');st.textContent=`@media(min-width:821px){
 #nav{overflow-y:auto}#nav .brand{order:0}#nav a[data-r=ozet]{order:2}#nav .uxGrp{order:var(--o);font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--sub);padding:12px 12px 4px;display:flex;align-items:center;justify-content:space-between}
 #nav .uxGrp button{border:0;background:none;color:var(--sub);cursor:pointer;font-size:12px;padding:2px 6px;border-radius:6px}#nav .uxGrp button:hover{background:var(--fill)}
 #nav a.uxFv{order:1!important}#nav .uxGrp.fav{order:1}#nav .more{order:98}#nav .foot{order:99}
 #nav a[data-r]{min-height:40px;order:var(--mo,95)}#nav a[data-r=ozet]{order:2}}
 @media(max-width:820px){#nav .uxGrp{display:none!important}}`;document.head.appendChild(st)})();
function mnuDuzen(){const nav=$('#nav');if(!nav)return;const fav=mnuFav();
  MNU_G.forEach(([ad,rs],gi)=>{const o=10+gi*10;let h=nav.querySelector(`.uxGrp[data-g="${gi}"]`);if(!h){h=document.createElement('div');h.className='uxGrp';h.dataset.g=gi;h.setAttribute('role','presentation');h.textContent=ad;nav.appendChild(h)}h.style.setProperty('--o',o);
    let gorunur=0;rs.forEach((r,ri)=>{const a=nav.querySelector(`a[data-r="${r}"]`);if(!a)return;a.style.setProperty('--mo',String(o+1+ri));a.classList.toggle('uxFv',fav.includes(r));if(!fav.includes(r)&&getComputedStyle(a).display!=='none')gorunur++});h.style.display=gorunur?'':'none'});
  let fh=nav.querySelector('.uxGrp.fav');if(!fh){fh=document.createElement('div');fh.className='uxGrp fav';fh.innerHTML='<span>★ Favoriler</span><button type="button" data-a="mnuFavDuz" aria-label="Favorileri düzenle">Düzenle</button>';nav.appendChild(fh)}
  fh.style.setProperty('--o',1);fh.querySelector('span').textContent=fav.length?'★ Favoriler':'★ Favori ekle'}
A.mnuFavDuz=()=>{const fav=mnuFav(),nav=$('#nav'),rs=[...nav.querySelectorAll('a[data-r]')].filter(a=>getComputedStyle(a).display!=='none'||a.classList.contains('uxFv')).map(a=>[a.dataset.r,(R[a.dataset.r]||a.textContent).trim()]);
  sheet('Favori bölümler',`<p class="muted" style="margin-top:0">Seçtiğiniz bölümler menünün en üstüne sabitlenir (en fazla 8, bu cihazda).</p><div class="list">${rs.map(([r,t])=>`<label class="row chk" style="cursor:pointer"><input type="checkbox" name="f_${esc(r)}" ${fav.includes(r)?'checked':''}><span class="m"><span class="t">${esc(t)}</span></span></label>`).join('')}</div>`,'Kaydet',f=>{const n=rs.map(([r])=>r).filter(r=>f['f_'+r]).slice(0,8);try{localStorage.setItem(MNU_FK,JSON.stringify(n))}catch(e){}mnuDuzen();toast('Favoriler kaydedildi');return true})};
new MutationObserver(()=>{clearTimeout(mnuDuzen.t);mnuDuzen.t=setTimeout(mnuDuzen,60)}).observe($('#nav'),{childList:true});
setTimeout(mnuDuzen,0);setInterval(mnuDuzen,4000); // FEAT değişince başlıklar güncellensin

/* ---------- 2) Ayarlar Merkezi: 9 kategori + canlı arama ---------- */
// Sıra önemli: önce özel kategoriler denenir, en son satış ve mağaza
const AYM_K=[['magaza','Mağaza','🏬',/mağaza bilgi|görünüm|kategori|fiyat kural|kâr marj|telefonda aç|mağaza adı|şube|depo|banka|iban|perde|ölçü|eğitim modu|modüller/],
 ['satis','Satış & Fiş','🧾',/satış|fiş|taksit|sözleşme|kasa|indirim|ödeme|iade|kupon|hediye|vade|kredi|komisyon|hedef|sadakat|fiyat grup|kdv|e-fatura|satış kontrol/],
 ['etiket','Etiket & Yazıcı','🏷',/etiket|yazıcı|barkod|termal/],
 ['mesaj','Mesaj & Bildirim','💬',/mesaj|whatsapp|sms|netgsm|bildirim|hatırlat|kvkk metn|aydınlatma|özel gün|müşteri formu/],
 ['online','Online & Trendyol','🛒',/internet sitesi|online|trendyol|pazar|vitrin|instagram|döviz|tcmb|kargo|katalog/],
 ['ag','Eşitleme & Ağ','🔄',/eşitleme|çakışma|çoklu sunucu|bulut sunucu|ağ adres|müşteri ekranı|telefonda aç/],
 ['yedek','Yedek & Güncelleme','💾',/yedek|güncelle|drive|dışa aktar|içe aktar|excel rapor|sürüm/],
 ['guvenlik','Güvenlik & Kullanıcılar','🔐',/kullanıcı|güvenlik|güvenliğ|şifre|iki adım|denetim|pin kilid|cihaz kilid|personel ekran|yetkiler|terzi fiyat/],
 ['ai','Yapay Zekâ','✦',/yapay zek|asistan|ollama|model/]];
const AYM_SIRA=['guvenlik','ai','yedek','ag','online','mesaj','etiket','magaza','satis'];
const AYM_CSS=`@media(min-width:901px){#view.aymAcik{display:grid;grid-template-columns:230px minmax(0,1fr);column-gap:20px;align-items:start}#view.aymAcik>*{grid-column:2}#view.aymAcik>.aymUst{grid-column:1;grid-row:1/span 60;position:sticky;top:12px}#view.aymAcik>.aymAraK{grid-column:2;grid-row:1}}
.aymSol{display:flex;flex-direction:column;gap:2px}.aymSol button{display:flex;align-items:center;gap:10px;border:0;background:none;text-align:left;padding:9px 12px;border-radius:10px;font:inherit;font-size:var(--fs-md,15px);color:var(--ink);cursor:pointer}.aymSol button[aria-selected=true]{background:var(--card);box-shadow:var(--sh1,0 1px 3px rgba(0,0,0,.06));font-weight:600}.aymSol button .n{margin-left:auto;font-size:12px;color:var(--sub)}
.aymAraK{position:relative;margin-bottom:12px}.aymAraK input{width:100%;padding:11px 14px 11px 36px;border-radius:12px;border:1px solid var(--line);background:var(--card);font:inherit;color:var(--ink)}.aymAraK::before{content:"⌕";position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--sub);font-size:18px}
.aymBos{padding:30px;text-align:center;color:var(--sub)}#view.aymAcik .card[hidden]{display:none!important}#view.aymAcik .card+.card:not([hidden]){margin-top:16px}
@media(max-width:900px){.aymSol{flex-direction:row;overflow-x:auto;gap:6px;padding-bottom:4px;margin-bottom:8px}.aymSol button{flex:0 0 auto;white-space:nowrap;padding:8px 12px;background:var(--fill)}.aymSol{scrollbar-width:none}.aymSol::-webkit-scrollbar{display:none}.aymSol button .n{display:none}}`;
(()=>{const st=document.createElement('style');st.textContent=AYM_CSS;document.head.appendChild(st)})();
UI.aym=UI.aym||'magaza';UI.aymQ=UI.aymQ||'';
function aymSinif(card){const b=KP_NORM((card.querySelector('h2,h3,.t')||card).textContent).slice(0,160),t=KP_NORM(card.textContent).slice(0,400),K=Object.fromEntries(AYM_K.map(x=>[x[0],x[3]]));
  for(const k of AYM_SIRA)if(new RegExp(KP_NORM(K[k].source)).test(b))return k;for(const k of AYM_SIRA)if(new RegExp(KP_NORM(K[k].source)).test(t))return k;return 'magaza'}
const aymKartlar=v=>[...v.querySelectorAll('.card')].filter(c=>!c.parentElement.closest('.card')&&!c.closest('.aymUst'));
function aymKur(){if(route()!=='ayarlar')return;const v=$('#view');if(!v||v.querySelector('.aymUst'))return;const cards=aymKartlar(v);if(cards.length<3)return;
  cards.forEach(c=>{c.dataset.aym=aymSinif(c)});const say=Object.fromEntries(AYM_K.map(([k])=>[k,cards.filter(c=>c.dataset.aym===k).length]));
  const ust=document.createElement('nav');ust.className='aymUst';ust.setAttribute('aria-label','Ayar kategorileri');
  ust.innerHTML=`<div class="aymSol" role="tablist">${AYM_K.filter(([k])=>say[k]).map(([k,ad,ik])=>`<button type="button" role="tab" data-a="aymSec" data-k="${k}" aria-selected="${UI.aym===k}"><span aria-hidden="true">${ik}</span>${esc(ad)}<span class="n">${say[k]}</span></button>`).join('')}</div>`;
  const ara=document.createElement('div');ara.className='aymAraK';ara.innerHTML=`<input id="aymQ" type="search" placeholder="Ayarlarda ara (ör. yedek, yazıcı, WhatsApp)" aria-label="Ayarlarda ara" value="${esc(UI.aymQ)}">`;
  const bos=document.createElement('div');bos.className='aymBos';bos.hidden=true;bos.textContent='Aramanızla eşleşen ayar yok.';
  v.prepend(bos);v.prepend(ara);v.prepend(ust);v.classList.add('aymAcik');
  if(!say[UI.aym])UI.aym=AYM_K.find(([k])=>say[k])[0];aymGoster()}
function aymGoster(){const v=$('#view');if(!v||!v.querySelector('.aymUst'))return;const q=KP_NORM(UI.aymQ),cs=aymKartlar(v);let n=0;
  cs.forEach(c=>{const ok=q?KP_NORM(c.textContent).includes(q):c.dataset.aym===UI.aym;c.hidden=!ok;if(ok)n++});
  // Form içindeki tüm kartlar gizliyse formun kaydet düğmesini de gizle (gizli alanlar yine de kaydedilir)
  v.querySelectorAll('form').forEach(f=>{const g=[...f.querySelectorAll('.card')].some(c=>!c.hidden);f.querySelectorAll(':scope > button, :scope > .acts').forEach(x=>x.hidden=!g)});
  v.querySelectorAll('.two,.grid').forEach(g=>{if(g.querySelector('.card'))g.style.display=[...g.querySelectorAll(':scope > .card, :scope > div > .card')].some(c=>!c.hidden)?'':'none'});
  v.querySelectorAll('.aymSol button').forEach(b=>b.setAttribute('aria-selected',!q&&b.dataset.k===UI.aym));v.querySelector('.aymBos').hidden=n>0}
A.aymSec=b=>{UI.aym=b.dataset.k;UI.aymQ='';const i=$('#aymQ');if(i)i.value='';aymGoster();window.scrollTo({top:0})};
document.addEventListener('input',e=>{if(e.target.id==='aymQ'){UI.aymQ=e.target.value;aymGoster()}});
new MutationObserver(()=>{const v=$('#view');if(route()==='ayarlar')requestAnimationFrame(aymKur);else if(v&&v.classList.contains('aymAcik')&&!v.querySelector('.aymUst'))v.classList.remove('aymAcik')}).observe($('#view'),{childList:true});
window.addEventListener('hashchange',()=>{if(route()!=='ayarlar')$('#view')?.classList.remove('aymAcik')});

/* ---------- 3) Ctrl+K / Cmd+K evrensel komut paleti ---------- */
let KP={q:'',i:0,xs:[]};
const KP_AYAR=AYM_K.map(([k,ad,ik])=>({t:'Ayarlar › '+ad,d:'Ayarlar Merkezi',ik,f:()=>{UI.aym=k;UI.aymQ='';location.hash='#ayarlar';setTimeout(aymGoster,80)}}));
function kpEkranlar(){const nav=$('#nav'),out=[];if(!nav)return out;
  nav.querySelectorAll('a[data-r]').forEach(a=>{if(getComputedStyle(a).display==='none'&&!a.classList.contains('uxFv'))return;const r=a.dataset.r;out.push({t:(R[r]||a.textContent).trim(),d:'Ekran',ik:'→',f:()=>{location.hash='#'+r}})});
  if(ADMIN)['teklif','transfer','fiyatgor','ekran'].forEach(r=>{if(R[r]&&!out.some(o=>o.t===R[r]))out.push({t:R[r],d:'Ekran',ik:'→',f:()=>{location.hash='#'+r}})});return out}
function kpAra(q){const n=KP_NORM(q),rol=KP_ROL(),sinirli=rol==='tailor'||rol==='ekran',out=[];
  const ek=kpEkranlar().filter(x=>!n||KP_NORM(x.t).includes(n));out.push(...ek.slice(0,n?6:12));
  if(!n)return out;
  if(!sinirli){
    if(ADMIN)out.push(...KP_AYAR.filter(x=>KP_NORM(x.t).includes(n)).slice(0,3));
    const id=String(q).trim().toUpperCase();
    if(/^(MRF|WEB|TY)/.test(id)||/^\d{4,}$/.test(id))vals('orders').filter(o=>String(o.id).toUpperCase().includes(id)).slice(0,5).forEach(o=>out.push({t:o.id,d:'Satış · '+(S.customers[o.cid]?.name||'')+' · '+TL(o.totalK),ik:'🧾',f:()=>{location.hash='#satis';setTimeout(()=>orderSheet(o.id),120)}}));
    const ps=vals('products').filter(p=>{const h=KP_NORM(p.name+' '+pvar(p)+' '+(p.cat||''));return h.includes(n)||(p.bc&&String(p.bc).includes(q.trim()))||(p.vno&&KP_NORM(p.vno)===n)}).slice(0,8);
    ps.forEach(p=>out.push({t:p.name,d:[pvar(p),p.bc,TL(p.priceK)].filter(Boolean).join(' · '),ik:'📦',f:()=>{location.hash='#urunler';setTimeout(()=>prodSheet(p.id),120)}}));
    const cs=vals('customers').filter(c=>KP_NORM(c.name).includes(n)||(c.phone&&String(c.phone).replace(/\D/g,'').includes(q.replace(/\D/g,''))&&q.replace(/\D/g,'').length>=4)).slice(0,6);
    cs.forEach(c=>out.push({t:c.name,d:'Müşteri'+(c.phone?' · '+c.phone:''),ik:'👤',f:()=>{location.hash='#musteriler';setTimeout(()=>A.openCust({dataset:{id:c.id}}),120)}}));
    if(window.S&&S.online)vals('online').filter(d=>KP_NORM(d.no+' '+(d.ad||'')).includes(n)).slice(0,4).forEach(d=>out.push({t:d.no,d:'Online sipariş · '+(d.ad||''),ik:'🛒',f:()=>{location.hash='#online'}}));
  }
  if(S.wjobs&&(rol==='tailor'||!sinirli))vals('wjobs').filter(w=>KP_NORM((w.no||w.id)+' '+(w.title||w.name||'')+' '+((w.items||[]).map(i=>i.n||i.name).join(' '))).includes(n)).slice(0,4).forEach(w=>out.push({t:'Terzi işi '+(w.no||w.id),d:(w.items||[]).map(i=>i.n||i.name).filter(Boolean).slice(0,2).join(', '),ik:'✂︎',f:()=>{location.hash='#atolye'}}));
  return out.slice(0,24)}
function kpCiz(){const l=$('#kpL');if(!l)return;KP.xs=kpAra(KP.q);KP.i=Math.min(KP.i,Math.max(0,KP.xs.length-1));
  l.innerHTML=KP.xs.map((x,i)=>`<li role="option" id="kpO${i}" aria-selected="${i===KP.i}" data-i="${i}"><span class="ik" aria-hidden="true">${x.ik||''}</span><span class="m"><span class="t">${esc(x.t)}</span>${x.d?`<span class="d">${esc(x.d)}</span>`:''}</span>${i===KP.i?'<kbd>↵</kbd>':''}</li>`).join('')||`<li class="bos">“${esc(KP.q)}” için sonuç yok</li>`;
  $('#kpQ')?.setAttribute('aria-activedescendant',KP.xs.length?'kpO'+KP.i:'');l.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})}
const KP_CSS=`#kpDlg{position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.35);display:flex;justify-content:center;align-items:flex-start;padding:12vh 16px 16px}
#kpDlg .bx{width:min(620px,100%);background:var(--card);border-radius:18px;box-shadow:var(--sh3,0 16px 48px rgba(0,0,0,.25));overflow:hidden;border:1px solid var(--line)}
#kpQ{width:100%;border:0;border-bottom:1px solid var(--line);padding:16px 18px;font:inherit;font-size:17px;background:transparent;color:var(--ink);outline:none}
#kpL{list-style:none;margin:0;padding:6px;max-height:55vh;overflow:auto}#kpL li{display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:10px;cursor:pointer}#kpL li[aria-selected=true]{background:var(--fill)}
#kpL .ik{width:22px;text-align:center}#kpL .m{display:flex;flex-direction:column;min-width:0;flex:1}#kpL .t{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#kpL .d{font-size:13px;color:var(--sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#kpL kbd{font:12px system-ui;color:var(--sub);border:1px solid var(--line);border-radius:6px;padding:1px 6px}#kpL .bos{color:var(--sub);justify-content:center;padding:18px;cursor:default}
#kpDlg .ip{font-size:12px;color:var(--sub);padding:8px 14px;border-top:1px solid var(--line);display:flex;gap:14px;flex-wrap:wrap}
.kpTus{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--card);border-radius:10px;padding:6px 10px;color:var(--sub);cursor:pointer;font:inherit;font-size:14px}.kpTus kbd{font:12px system-ui;border:1px solid var(--line);border-radius:5px;padding:0 5px}`;
(()=>{const st=document.createElement('style');st.textContent=KP_CSS;document.head.appendChild(st)})();
let KP_ODAK=null;
function kpAc(){if($('#kpDlg'))return;if(!STARTED||MODE==='wait')return;KP_ODAK=document.activeElement;KP={q:'',i:0,xs:[]};
  const d=document.createElement('div');d.id='kpDlg';d.innerHTML=`<style>${KP_CSS}</style><div class="bx" role="dialog" aria-modal="true" aria-label="Komut paleti"><input id="kpQ" type="text" role="combobox" aria-expanded="true" aria-controls="kpL" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Ürün, barkod, müşteri, MRF-… sipariş, ekran ya da ayar ara"><ul id="kpL" role="listbox" aria-label="Sonuçlar"></ul><div class="ip"><span>↑↓ gezin</span><span>↵ aç</span><span>Esc kapat</span><span>Ctrl/⌘ K her yerde</span></div></div>`;
  d.addEventListener('mousedown',e=>{if(e.target===d)kpKapa()});d.addEventListener('click',e=>{const li=e.target.closest('#kpL li[data-i]');if(li){KP.i=+li.dataset.i;kpSec()}});
  document.body.appendChild(d);$('#kpQ').focus();kpCiz()}
function kpKapa(){$('#kpDlg')?.remove();const o=KP_ODAK;KP_ODAK=null;if(o&&o.isConnected)try{o.focus({preventScroll:true})}catch(e){}}
function kpSec(){const x=KP.xs[KP.i];kpKapa();if(x)try{x.f()}catch(e){toast('Açılamadı',1)}}
A.kpAc=()=>kpAc();
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==='k'||e.key==='K')){e.preventDefault();$('#kpDlg')?kpKapa():kpAc();return}
  if(!$('#kpDlg'))return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();kpKapa()}
  else if(e.key==='ArrowDown'){e.preventDefault();KP.i=Math.min(KP.i+1,KP.xs.length-1);kpCiz()}
  else if(e.key==='ArrowUp'){e.preventDefault();KP.i=Math.max(KP.i-1,0);kpCiz()}
  else if(e.key==='Enter'){e.preventDefault();kpSec()}
  else if(e.key==='Tab'){e.preventDefault();$('#kpQ').focus()}},true);
const kpGec=typeof uxGecikme==='function'?uxGecikme(()=>{KP.i=0;kpCiz()},120):()=>{KP.i=0;kpCiz()};
document.addEventListener('input',e=>{if(e.target.id==='kpQ'){KP.q=e.target.value;kpGec()}});
// Üst çubukta palet düğmesi (fare/dokunmatik kullanıcılar için)
(()=>{const t=$('.top');if(!t||$('#kpBtn'))return;const b=document.createElement('button');b.id='kpBtn';b.type='button';b.className='kpTus';b.dataset.a='kpAc';b.title='Ürün, müşteri, sipariş, ekran ya da ayar ara';b.innerHTML='⌕ Ara <kbd>'+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl')+' K</kbd>';const s=$('#sync');t.insertBefore(b,s)})();
