/* ================= Modül 42 (UX Paket 7): sekmeli ürün formu · top kalan çubuğu · perde çizimi · ölçü tablosu araması ·
   etiket okunabilirlik denetimi · atölye panosu · terzi telefon görünümü =================
   Önekler: PF*, TB*, PC*, PS*, LO*, AP*, TZ*. Tutarlar kuruş, ölçüler cm/mm. Terzi telefon görmez; fiyatı yalnızca "Terzi fiyatları görebilsin" açıkken görür. */
const PF_CSS=`.pfSek{display:flex;gap:4px;overflow-x:auto;margin:-4px 0 14px;border-bottom:1px solid var(--line);position:sticky;top:-18px;background:var(--card);z-index:2;padding-top:4px}
.pfSek button{border:0;background:none;padding:10px 12px;font:inherit;font-size:15px;color:var(--sub);border-bottom:2px solid transparent;white-space:nowrap;cursor:pointer;min-height:44px}.pfSek button[aria-selected=true]{color:var(--blue);border-bottom-color:var(--blue);font-weight:600}
.pfSek button .hata{display:inline-block;min-width:18px;height:18px;border-radius:9px;background:var(--red);color:#fff;font-size:11px;line-height:18px;margin-left:4px;text-align:center}
.pfPan[hidden]{display:none!important}.pfPan{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:0 12px}.pfPan>*:not(label.field){grid-column:1/-1}.pfPan>label.field.gen{grid-column:1/-1}
.tbBar{height:8px;border-radius:4px;background:var(--fill);overflow:hidden;margin-top:6px;max-width:260px}.tbBar>span{display:block;height:100%;border-radius:4px}
.pcSvg{display:block;width:100%;max-width:420px;margin:10px auto 0;background:var(--card);border-radius:12px}
.apPano{display:grid;grid-template-columns:repeat(3,minmax(220px,1fr));gap:12px;align-items:start;overflow-x:auto}.apKol{background:var(--fill);border-radius:16px;padding:10px}.apKol h3{font-size:15px;margin:2px 4px 10px;display:flex;gap:8px}.apKol h3 .n{margin-left:auto;color:var(--sub)}
.apK{background:var(--card);border-radius:12px;padding:10px 12px;margin-bottom:8px;box-shadow:var(--sh1,0 1px 2px rgba(0,0,0,.08))}.apK .t{font-weight:600}.apK .d{font-size:13px;color:var(--sub)}.apK.gec{box-shadow:inset 3px 0 0 var(--red)}
@media(max-width:820px){.apPano{grid-template-columns:repeat(3,86vw)}}`;
(()=>{const s=document.createElement('style');s.textContent=PF_CSS;document.head.appendChild(s)})();

/* ---------- 1) Ürün formu: Temel · Fiyat & Birim · Stok & Varyant · Katalog & Online ---------- */
const PF_T=[['temel','Temel'],['fiyat','Fiyat & Birim'],['stok','Stok & Varyant'],['katalog','Katalog & Online']];
const PF_AD={name:'temel',cat:'temel',bc:'temel',unit:'fiyat',price:'fiyat',cost:'fiyat',kdv:'fiyat',sup:'fiyat',vno:'stok',color:'stok',size:'stok',stock0:'stok',min:'stok',q:'stok'};
function pfYer(el){const n=[...el.querySelectorAll('[name]')].map(x=>x.name),tx=el.textContent||'';
  if(el.matches('label.field')&&n.length===1&&PF_AD[n[0]])return PF_AD[n[0]];
  if(el.id==='hint'||/marj|Grup fiyatı|fiyat geçmişi|KDV/i.test(tx)&&!/Stok:/i.test(tx))return 'fiyat';
  if(/Stok:|Toplar|Stok düzelt|stok hareket|Top ekle|varyant/i.test(tx))return 'stok';
  if(/site|katalog|Trendyol|pazar ?yeri|vitrin|Story|gönderi görseli|online/i.test(tx)||n.some(x=>/^web|^ty|^kat/i.test(x)))return 'katalog';
  if(/Fotoğraf/i.test(tx))return 'temel';return ''}
function pfKur(){const b=$('#shB');if(!b||b.querySelector('.pfSek')||!b.querySelector('[name=name]')||!b.querySelector('[name=price],[name=unit]'))return;
  // Alanları kapsayıcılardan çıkar (gönderim formun içindeki [name] alanlarını toplar; yerleri değişse de kayıt aynı)
  const pan={};PF_T.forEach(([k])=>{pan[k]=document.createElement('div');pan[k].className='pfPan';pan[k].dataset.pf=k;pan[k].setAttribute('role','tabpanel');pan[k].id='pf_'+k});
  let son='temel';const ogeler=[...b.children];
  for(const c of ogeler){if(c.matches('.cols')&&c.querySelector('label.field')){for(const l of [...c.children]){const y=pfYer(l)||son;pan[y].appendChild(l);son=y}c.remove();continue}
    const y=pfYer(c)||son;if(c.matches('label.field')&&c.querySelector('[name=name],[name=bc]'))c.classList.add('gen');pan[y].appendChild(c);son=y}
  const sek=document.createElement('div');sek.className='pfSek';sek.setAttribute('role','tablist');sek.setAttribute('aria-label','Ürün bilgileri');
  sek.innerHTML=PF_T.map(([k,l])=>`<button type="button" role="tab" id="pft_${k}" aria-controls="pf_${k}" data-pf="${k}">${l}</button>`).join('');
  b.prepend(sek);PF_T.forEach(([k])=>{pan[k].setAttribute('aria-labelledby','pft_'+k);b.appendChild(pan[k])});
  PF_T.forEach(([k])=>{if(!pan[k].children.length)sek.querySelector(`[data-pf=${k}]`).hidden=true});pfSec('temel')}
function pfSec(k){const b=$('#shB');if(!b)return;b.querySelectorAll('.pfPan').forEach(p=>p.hidden=p.dataset.pf!==k);b.querySelectorAll('.pfSek [role=tab]').forEach(t=>{const on=t.dataset.pf===k;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1})}
document.addEventListener('click',e=>{const t=e.target.closest('.pfSek [role=tab]');if(t){e.preventDefault();pfSec(t.dataset.pf)}});
document.addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('.pfSek [role=tab]');if(!t||!/Arrow(Left|Right)/.test(e.key))return;const ts=[...t.parentElement.querySelectorAll('[role=tab]:not([hidden])')],i=ts.indexOf(t),n=ts[(i+(e.key==='ArrowRight'?1:-1)+ts.length)%ts.length];pfSec(n.dataset.pf);n.focus()});
// Gizli sekmedeki zorunlu alan boşsa o sekmeyi aç ve sekmede kırmızı sayı göster
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='sf')return;const x=[...f.querySelectorAll('.pfPan [required]')].find(i=>!String(i.value||'').trim());if(!x)return;const p=x.closest('.pfPan');if(p.hidden)pfSec(p.dataset.pf);setTimeout(()=>x.focus(),0)},true);
document.addEventListener('invalid',e=>{const p=e.target.closest&&e.target.closest('.pfPan');if(!p)return;if(p.hidden)pfSec(p.dataset.pf);const t=$('#pft_'+p.dataset.pf);if(t&&!t.querySelector('.hata'))t.insertAdjacentHTML('beforeend','<span class="hata" aria-label="eksik alan">!</span>')},true);
const ps42=prodSheet;prodSheet=function(...a){const r=ps42.apply(this,a);try{pfKur();tbCiz()}catch(e){}return r};
// Başka modüllerin sonradan eklediği kartlar da doğru sekmeye gitsin
new MutationObserver(()=>{const b=$('#shB'),s=b&&b.querySelector('.pfSek');if(!s)return;[...b.children].forEach(c=>{if(c.classList.contains('pfSek')||c.classList.contains('pfPan'))return;const y=pfYer(c)||'katalog',p=b.querySelector(`.pfPan[data-pf=${y}]`);p.appendChild(c);s.querySelector(`[data-pf=${y}]`).hidden=false;if(p.hidden){}})}).observe($('#shB'),{childList:true});

/* ---------- 2) Top kumaş: kalan metre çubuğu ---------- */
function tbCiz(){document.querySelectorAll('#shB [data-a=splitRoll]').forEach(btn=>{const r=S.rolls[btn.dataset.id],row=btn.closest('.row');if(!r||!row||row.querySelector('.tbBar'))return;
  const len=r.len||0,rem=Math.max(0,rollRem(r)),y=len?Math.round(rem*100/len):0,renk=y<15?'var(--red)':y<40?'var(--orange)':'var(--green)';
  row.querySelector('.m')?.insertAdjacentHTML('beforeend',`<div class="tbBar" role="img" aria-label="Kalan ${esc(fq(rem,'m'))} / ${esc(fq(len,'m'))} (%${y})"><span style="width:${y}%;background:${renk}"></span></div>`)})}

/* ---------- 3) Perde metraj: SVG çizim + sepete / teklife gönder ---------- */
function pcCiz(w,c){const W=Math.max(1,w.w),H=Math.max(1,w.h),k=Math.min(360/W,220/H),gw=Math.round(W*k),gh=Math.round(H*k),x0=(420-gw)/2,y0=34;
  const stor=w.type==='Stor',iki=/Ortadan|Çift/.test(w.side||''),sag=/sağ/.test(w.side||''),renk=w.type==='Tül'?'#cfe3f7':w.type==='Güneşlik'?'#9aa5b1':'#d9b38c';
  let perde='';
  if(stor){const n=c.panels||1,pw=gw/n;for(let i=0;i<n;i++)perde+=`<rect x="${x0+i*pw+1}" y="${y0}" width="${pw-2}" height="${gh*.7}" fill="${renk}" opacity=".85"/><rect x="${x0+i*pw+1}" y="${y0-6}" width="${pw-2}" height="8" rx="4" fill="#888"/>`}
  else{const pan=iki?[[x0,gw/2*0.55],[x0+gw-gw/2*0.55,gw/2*0.55]]:[[sag?x0+gw-gw*0.55:x0,gw*0.55]],dal=Math.max(4,Math.min(28,Math.round((+w.ratio||2)*6)));
    pan.forEach(([px,pw])=>{perde+=`<rect x="${px}" y="${y0}" width="${pw}" height="${gh+8}" fill="${renk}" opacity=".8"/>`;for(let i=1;i<dal;i++){const xx=px+pw*i/dal;perde+=`<line x1="${xx}" y1="${y0}" x2="${xx}" y2="${y0+gh+8}" stroke="rgba(0,0,0,.18)" stroke-width="1"/>`}})}
  const t=(x,y,s,a)=>`<text x="${x}" y="${y}" font-size="12" fill="currentColor" text-anchor="${a||'middle'}">${esc(s)}</text>`;
  return `<svg class="pcSvg" viewBox="0 0 420 ${gh+90}" role="img" aria-label="${esc(w.type+' perde çizimi: '+W+' × '+H+' cm, '+(stor?c.panels+' parça':(iki?'iki kanat':'tek kanat')))}" style="color:var(--ink)">
   <rect x="${x0}" y="${y0}" width="${gw}" height="${gh}" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="6 4"/>${stor?'':`<line x1="${x0-10}" y1="${y0-4}" x2="${x0+gw+10}" y2="${y0-4}" stroke="#666" stroke-width="4" stroke-linecap="round"/>`}${perde}
   <line x1="${x0}" y1="18" x2="${x0+gw}" y2="18" stroke="currentColor"/><line x1="${x0}" y1="13" x2="${x0}" y2="23" stroke="currentColor"/><line x1="${x0+gw}" y1="13" x2="${x0+gw}" y2="23" stroke="currentColor"/>${t(210,13,W+' cm')}
   <line x1="${x0+gw+16}" y1="${y0}" x2="${x0+gw+16}" y2="${y0+gh}" stroke="currentColor"/>${t(x0+gw+20,y0+gh/2+4,H+' cm','start')}
   ${t(210,y0+gh+34,(c.mode==='panel'?c.panels+' panel × '+fq(c.cut,'m'):c.mode==='stor'?c.panels+' parça × '+fq(c.cut,'m'):'Boydan · kesim '+fq(c.cut,'m'))+' · toplam '+fq(c.fab,'m'))}${c.hooks?t(210,y0+gh+52,c.hooks+' kanca · ray ≈ '+fq(c.rail,'m')):''}</svg>`}
const updWin42=updWin;updWin=function(){updWin42();try{const f=$('#sf'),o=$('#wcOut');if(!f||!o)return;const v={};f.querySelectorAll('[name]').forEach(x=>v[x.name]=x.value);const w=readWin(v);if(!w.w||!w.h||!w.fw)return;
  const c=winCalc(w);o.insertAdjacentHTML('beforeend',pcCiz(w,c));
  if($('#shT')?.textContent==='Metraj hesapla'){const p=S.products[w.pid];o.insertAdjacentHTML('beforeend',`<div class="acts" style="margin-top:10px">${p?`<button type="button" class="btn p" data-a="pcSepet">🛒 ${esc(fq(c.fab,'m'))} kumaşı sepete ekle</button><button type="button" class="btn" data-a="pcTeklif">📝 Teklif yap</button>`:'<span class="muted">Sepete eklemek için kumaşı seçin.</span>'}</div>`)}}catch(e){}};
function pcSepete(){const f=$('#sf');if(!f)return null;const v={};f.querySelectorAll('[name]').forEach(x=>v[x.name]=x.value);const w=readWin(v),p=S.products[w.pid];if(!p)return null;const c=winCalc(w);
  const stp=SET().step||5,cm=Math.max(stp,Math.round(c.fab/stp)*stp);UI.cart.push({pid:p.id,name:p.name,var:pvar(p),priceK:p.priceK,qty:cm,u:'m',roll:''});
  return {cm,p,sewK:c.sewK}}
A.pcSepet=()=>{const r=pcSepete();if(!r)return;closeSheet();toast(fq(r.cm,'m')+' '+r.p.name+' sepete eklendi'+(r.sewK?' · dikim ücreti için perde işi oluşturun':''));location.hash='#satis';schedule()};
A.pcTeklif=()=>{const r=pcSepete();if(!r)return;closeSheet();location.hash='#satis';setTimeout(()=>A.quote(),300)};

/* ---------- 4) Ölçü ve metraj tablosu: arama + kategori çipleri ---------- */
const psh42=presetSheet;presetSheet=function(...a){const r=psh42.apply(this,a);try{const b=$('#shB');if(b&&!$('#psAra')){const p=b.querySelector('p.muted');
  p&&p.insertAdjacentHTML('afterend',`<div class="search" style="margin:8px 0"><input id="psAra" placeholder="Ara: ürün adı ya da ölçü (ör. 160)" aria-label="Ölçü tablosunda ara" autocomplete="off"></div><div class="uxCipler" style="margin-bottom:6px">${TXCATS.map(c=>`<button type="button" class="uxCip" data-a="psGit" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>`)}}catch(e){}return r};
document.addEventListener('input',e=>{if(e.target.id!=='psAra')return;const q=trNorm(e.target.value);document.querySelectorAll('#shB h3').forEach(h=>{const l=h.nextElementSibling;if(!l||!l.classList.contains('list'))return;let n=0;
  l.querySelectorAll('.row').forEach(r=>{const g=!q||trNorm(r.textContent+' '+h.textContent).includes(q);r.hidden=!g;if(g)n++});h.hidden=l.hidden=!n})});
const trNorm=s=>String(s||'').toLocaleLowerCase('tr-TR').replace(/[ıi̇]/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
A.psGit=b=>{const h=[...document.querySelectorAll('#shB h3')].find(x=>x.textContent.trim()===b.dataset.v);h&&h.scrollIntoView({block:'start',behavior:'smooth'})};

/* ---------- 5) Etiket tasarımcısı: okunabilirlik denetimi (mm) ---------- */
function loDenetle(t){const u=[];const on=t.fields.filter(f=>f.on);
  on.forEach(f=>{const ad=(typeof LFN!=='undefined'&&LFN[f.k])||f.k;
    if(f.x<0||f.y<0||f.x+f.w>t.w+.01||f.y+f.h>t.h+.01)u.push(ad+' etiket dışına taşıyor');
    if(f.k==='BARCODE'){if(f.w<30)u.push('Barkod '+String(f.w).replace('.',',')+' mm: okuyucular için en az 30 mm önerilir');if(f.h<8)u.push('Barkod yüksekliği '+String(f.h).replace('.',',')+' mm: en az 8 mm olsun')}
    else{const pt=Math.round(f.fs/0.3528);if(pt<6)u.push(ad+' yazısı '+pt+' pt: 6 pt altı basılınca okunmaz');else if(f.k==='PRICE'&&pt<10)u.push('Fiyat '+pt+' pt: rafta okunması için en az 10 pt önerilir')}
    if(f.x<1.5||f.y<1.5||t.w-(f.x+f.w)<1.5||t.h-(f.y+f.h)<1.5)u.push(ad+' kenara 1,5 mm’den yakın (kesimde kırpılabilir)')});
  for(let i=0;i<on.length;i++)for(let j=i+1;j<on.length;j++){const a=on[i],b=on[j];if(a.x<b.x+b.w-.3&&b.x<a.x+a.w-.3&&a.y<b.y+b.h-.3&&b.y<a.y+a.h-.3)u.push(((typeof LFN!=='undefined'&&LFN[a.k])||a.k)+' ile '+((typeof LFN!=='undefined'&&LFN[b.k])||b.k)+' üst üste')}
  return [...new Set(u)]}
const pd42=paintDesigner;paintDesigner=function(...a){const r=pd42.apply(this,a);try{const t=UI.tpl,w=$('#dzWarn');if(t&&w){const u=loDenetle(t);if(u.length){w.setAttribute('role','status');w.innerHTML=(w.textContent?esc(w.textContent)+'<br>':'')+u.map(x=>'⚠︎ '+esc(x)).join('<br>')}
  const i=$('#dzInfo');if(i&&!i.dataset.boy){i.dataset.boy=1;i.insertAdjacentHTML('beforebegin',`<span class="muted" style="margin-right:8px">${String(t.w).replace('.',',')} × ${String(t.h).replace('.',',')} mm</span>`)}}}catch(e){}return r};

/* ---------- 6) Atölye: Kart / Pano görünümü (yönetici ve personel) ---------- */
UI.apGor=UI.apGor||'kart';
const AP_K=[['alindi','Kesilecek'],['kesildi','Dikilecek'],['dikildi','Hazırlanacak']];
const atolye42=V.atolye;V.atolye=()=>{const h=atolye42();if(typeof ROLE!=='undefined'&&ROLE==='tailor')return tzGorunum(h);
  const sec=`<div class="seg" role="group" aria-label="Görünüm" style="margin-bottom:12px"><button type="button" data-a="apGor" data-v="kart" aria-pressed="${UI.apGor==='kart'}">Kartlar</button><button type="button" data-a="apGor" data-v="pano" aria-pressed="${UI.apGor==='pano'}">Pano</button></div>`;
  if(UI.apGor!=='pano')return sec+h;
  const js=wjobs(),bar=(h.match(/^<div class="bar">[\s\S]*?<\/div>/)||[''])[0];
  const kol=([s,l])=>{const xs=js.filter(j=>ostage(j.o)===s);return `<section class="apKol" aria-label="${esc(l)}"><h3>${esc(l)}<span class="n">${xs.length}</span></h3>${xs.map(j=>{const dd=j.o.due?dayDiff(j.o.due):null,gec=dd!=null&&dd<0;
    return `<div class="apK${gec?' gec':''}"><div class="t">${esc(j.title)}</div><div class="d num">${esc(j.dims)}</div><div class="d">${esc(j.fab||'Kumaş seçilmedi')} · ${fq(j.cm,'m')}${j.first?' · '+esc(j.first):''}</div>
     <div class="d">${j.o.due?(gec?'<b style="color:var(--red)">'+(-dd)+' gün gecikti</b>':dd===0?'<b>Bugün teslim</b>':'Teslim '+fD(j.o.due)):'Teslim tarihi yok'}</div>
     ${s!=='dikildi'?`<button type="button" class="btn s ${s==='alindi'?'p':''}" style="margin-top:8px" data-a="wsStage" data-id="${esc(j.o.id)}" data-s="${s==='alindi'?'kesildi':'dikildi'}">${s==='alindi'?'✂︎ Kesildi':'🧵 Dikildi'}</button>`:''}</div>`}).join('')||'<p class="muted" style="text-align:center;font-size:14px">Boş</p>'}</section>`};
  return sec+bar+`<div class="apPano" tabindex="0" role="region" aria-label="Atölye panosu">${AP_K.map(kol).join('')}</div>`};

/* ---------- 7) Terzi: telefon öncelikli görünüm (filtre çipleri, gecikenler önce) ---------- */
UI.tzF=UI.tzF||'hepsi';
function tzGorunum(h){const js=vals('wjobs').filter(w=>!['hazir','teslim'].includes(w.stage)),say=k=>js.filter(w=>k==='gec'?w.due&&dayDiff(w.due)<0:(w.stage||'alindi')===k).length;
  const cip=`<div class="uxCipler" role="group" aria-label="İşleri süz" style="margin:0 0 12px;position:sticky;top:0;z-index:3;background:var(--bg);padding:6px 0">${[['hepsi','Hepsi',js.length],['alindi','Kesilecek',say('alindi')],['kesildi','Dikilecek',say('kesildi')],['gec','Geciken',say('gec')]].map(([k,l,n])=>`<button type="button" class="uxCip" data-a="tzF" data-v="${k}" aria-pressed="${UI.tzF===k}" style="min-height:40px">${l} · ${n}</button>`).join('')}</div>`;
  h=h.replace(/(<\/div>)\s*(<div style="display:grid;gap:16px)/,'$1'+cip+'$2');
  return h}
A.apGor=b=>{UI.apGor=b.dataset.v;schedule()};
A.tzF=b=>{UI.tzF=b.dataset.v;schedule()};
// Kart süzme: kartlar wjob kimliğiyle çizildiği için düğmelerdeki data-id'den bulunur
new MutationObserver(()=>{if(typeof ROLE==='undefined'||ROLE!=='tailor'||route()!=='atolye')return;const g=$('#view div[style*="display:grid;gap:16px"]');if(!g)return;
  [...g.children].forEach(c=>{const id=(c.querySelector('[data-a=tStage]')||{}).dataset?.id||c.dataset.w;if(id)c.dataset.w=id;const w=S.wjobs[c.dataset.w];if(!w)return;const s=w.stage||'alindi',gec=w.due&&dayDiff(w.due)<0;
    c.hidden=UI.tzF==='gec'?!gec:UI.tzF!=='hepsi'&&s!==UI.tzF;if(gec)c.style.boxShadow='inset 4px 0 0 var(--red)'})}).observe($('#view'),{childList:true});
