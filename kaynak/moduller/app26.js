/* ================= Modül 40 (UX Paket 5): POS iyileştirmeleri + sanal klavye (Türkçe Q) ve numara kutusu =================
   Önekler: POS*, SKL*. Tutarlar kuruş (tam sayı), metre ürünler cm. Rol kısıtları (personel fiyat değiştiremez, indirim onayı) aynen geçerli. */

/* ---------- 1) Barkod okuyucu: odak başka bir kutudayken de yakala ---------- */
// Okuyucular karakterleri çok hızlı (≤35 ms arayla) gönderir. Satış ekranında ya da sayım penceresinde, odak arama/sayım kutusu dışındaki
// bir alandaysa (ör. indirim, müşteri arama) bu hızlı dizi + Enter barkod sayılır: alana yazılan kısım geri alınır ve ürün eklenir.
let POSB={s:'',t:0,k:'',v0:''};
const POS_KENDI=['sq','scanIn','gScan','trIn','elk','kpQ'];
const posAnah=t=>t.id||t.dataset.u||t.name||'';
document.addEventListener('keydown',e=>{const t=e.target;if(!/INPUT|TEXTAREA/.test(t.tagName)||POS_KENDI.includes(t.id)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(!(route()==='satis'||sheetKind==='scan'))return;const n=performance.now(),k=posAnah(t);
  // Ekran her tuşta yeniden çizilebilir (aynı kutu yeni öğe olur); bu yüzden kutuyu kimliğinden tanırız.
  if(n-POSB.t>35||POSB.k!==k){POSB={s:'',t:n,k,v0:t.value}}else POSB.t=n;
  if(e.key==='Enter'){const kod=POSB.s;if(kod.length>=6&&/^[\x21-\x7e]+$/.test(kod)){e.preventDefault();e.stopImmediatePropagation();
      const el=(t.isConnected?t:null)||(t.id&&document.getElementById(t.id))||t;el.value=POSB.v0;el.dispatchEvent(new Event('input',{bubbles:true}));scanCode(kod)}
    POSB={s:'',t:0,k:'',v0:''};return}
  if(e.key.length===1)POSB.s+=e.key;},true);

/* ---------- 2) Gecikmeli arama: her tuşta yeniden çizme yok ---------- */
const POS_ARA={sq:'sq',qp:'p',qc:'c',qd:'d'};
const posCiz=uxGecikme(()=>schedule(),160);
document.addEventListener('input',e=>{const t=e.target,q=t.dataset&&t.dataset.q;if(!q||!(q in POS_ARA))return;e.stopImmediatePropagation();
  if(q==='sq')UI.sq=t.value;else UI.q[POS_ARA[q]]=t.value;posCiz()},true);

/* ---------- 3) Uzun listelerde kademeli gösterim (ilk 100 satır + "Daha fazla") ---------- */
function posKademe(){const v=$('#view');if(!v)return;v.querySelectorAll('.list').forEach(l=>{if(l.dataset.kd)return;const rs=[...l.children].filter(x=>x.classList.contains('row'));if(rs.length<=150)return;
  l.dataset.kd='1';rs.slice(100).forEach(r=>r.hidden=true);const b=document.createElement('button');b.type='button';b.className='btn s';b.style.cssText='margin:10px auto;display:flex';
  const goster=()=>{const g=rs.filter(r=>r.hidden).slice(0,100);g.forEach(r=>r.hidden=false);const kal=rs.filter(r=>r.hidden).length;if(kal)b.textContent='Daha fazla göster ('+kal+' kaldı)';else b.remove()};
  b.textContent='Daha fazla göster ('+(rs.length-100)+' kaldı)';b.onclick=goster;l.after(b)})}
new MutationObserver(()=>requestAnimationFrame(posKademe)).observe($('#view'),{childList:true});

/* ---------- 4) Sayım / mal kabul: renkli fark + onay öncesi özet ---------- */
const scan40=scanSheet;scanSheet=function(...a){const r=scan40.apply(this,a);const sc=UI.scan;if(!sc||sc.mode!=='count'||!sc.lines.length)return r;
  const c=calc();let ek=0,fz=0,tm=0;const rows=[...$('#shB .list').children].filter(x=>x.classList.contains('row'));
  sc.lines.forEach((l,k)=>{const p=S.products[l.pid],u=U(p),f=l.qty-(c.st[l.pid]??0),row=rows[k];if(f<0)ek++;else if(f>0)fz++;else tm++;
    if(row){const m=row.querySelector('.m');m&&m.insertAdjacentHTML('beforeend',' '+UX.rozet(f<0?'Eksik '+fq(-f,u):f>0?'Fazla '+fq(f,u):'Tam',f<0?'kotu':f>0?'uyari':'ok'))}});
  $('#shB .list')?.insertAdjacentHTML('beforebegin',`<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">${UX.rozet('Eksik: '+ek,'kotu')}${UX.rozet('Fazla: '+fz,'uyari')}${UX.rozet('Tam: '+tm,'ok')}</div>`);
  const asil=onSub;onSub=async f=>{const c2=calc(),df=sc.lines.map(l=>({p:S.products[l.pid],d:l.qty-(c2.st[l.pid]??0)})).filter(x=>x.d&&x.p);
    if(df.length&&!(await ask(`${df.length} üründe stok düzeltilecek: `+df.slice(0,6).map(x=>x.p.name+' '+(x.d>0?'+':'')+fq(x.d,U(x.p))).join(', ')+(df.length>6?` ve ${df.length-6} ürün daha`:'')+'. Onaylıyor musunuz?','Düzeltmeleri kaydet')))return false;return asil(f)};
  return r};

/* ---------- 5) Satış ekranı: taksit planı açık tablo, bekleyen satış sekmeleri, nakit hesapla ---------- */
const satis40=V.satis;V.satis=()=>{let h=satis40();
  h=h.replace('<details><summary>Ödeme planını göster</summary>','<details open><summary>Ödeme planı</summary>');
  const ps=vals('parked').sort((a,b)=>a.at<b.at?-1:1);
  if(ps.length){const cip=ps.slice(0,6).map(p=>{const t=(p.cart||[]).reduce((a,l)=>a+lineAmt(l),0),dk=Math.max(0,Math.round((Date.now()-Date.parse(p.at))/60000)),cu=S.customers[p.cid];
      return `<button type="button" class="uxCip" data-a="unpark" data-id="${esc(p.id)}" title="Bekleyen satışı aç" style="${dk>=30?'border-color:var(--orange)':''}">⏸ ${esc(cu?cu.name:(p.note||'Satış'))} · ${TL(t)} · ${dk<60?dk+' dk':Math.floor(dk/60)+' sa'}${dk>=30?' ⚠︎':''}</button>`}).join('');
    h=`<div class="uxCipler" style="margin-bottom:10px" aria-label="Bekleyen satışlar">${cip}${ps.length>6?`<button type="button" class="uxCip" data-a="parkList">+${ps.length-6}</button>`:''}</div>`+h}
  if(UI.cart.length&&UI.pay==='cash')h=h.replace('<h2>Ödeme</h2>','<h2 style="display:flex;align-items:center;gap:8px">Ödeme<button type="button" class="btn s" data-a="sklNakit" style="margin-left:auto">💵 Para üstü</button></h2>');
  return h};

/* ---------- 6) Kasa: günün kırılımı ---------- */
const kasa40=V.kasa;V.kasa=()=>{const h=kasa40();const d=UI.kd||today(),r=cashDay(d);let tah=0;Object.values(S.orders).forEach(o=>(o.pays||[]).forEach(p=>{if(p.date===d&&p.kind==='inst')tah+=p.amt}));
  const xs=[['Nakit satış',r.cash||0,'var(--green)'],['Kart',r.card||0,'var(--blue)'],['Havale',r.iban||0,'var(--blue)'],['Online kart',r.online||0,'var(--blue)'],['Trendyol',r.trendyol||0,'var(--orange)'],['Taksit tahsilatı',tah,'var(--green)'],['Kasaya giriş',r.in||0,'var(--green)'],['Kasadan çıkış',r.out||0,'var(--red)']].filter(x=>x[1]);
  if(!xs.length)return h;const mx=Math.max(...xs.map(x=>x[1]));
  const k=`<div class="card"><h2>Günün kırılımı</h2><div role="list">${xs.map(([l,v,c])=>`<div role="listitem" style="display:grid;grid-template-columns:130px 1fr auto;gap:10px;align-items:center;margin:6px 0"><span style="font-size:14px">${l}</span><span style="height:10px;border-radius:5px;background:var(--fill);overflow:hidden"><span style="display:block;height:100%;width:${Math.max(2,Math.round(v*100/mx))}%;background:${c}"></span></span><b class="num" style="font-size:14px">${TL(v)}</b></div>`).join('')}</div></div>`;
  return h.replace('<div class="two" style="margin-top:16px">',k+'<div class="two" style="margin-top:16px">')};

/* ---------- 7) Sanal klavye (Türkçe Q) ve numara kutusu ---------- */
const SKL_K='marifa.klavye';
const sklAcik=()=>{try{return localStorage.getItem(SKL_K)==='1'}catch(e){return false}};
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Satış/.test(n)),it=['s_klavye','Sanal klavye ve numara kutusu','a:sklAnahtar,sklNakit'];if(g){g[1].push(it);FEATS.push({k:it[0],n:it[1],g:g[0],...featSpec(it[2])})}}
const SKL_ON=()=>typeof ffOn!=='function'||ffOn('s_klavye');
const SKL_CSS=`#skl{position:fixed;left:0;right:0;bottom:0;z-index:125;background:var(--glass,rgba(242,242,247,.96));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-top:1px solid var(--line);padding:8px 8px calc(8px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(0,0,0,.12);user-select:none;-webkit-user-select:none;touch-action:manipulation}
#skl .ic{max-width:980px;margin:0 auto}#skl .ust{display:flex;align-items:center;gap:8px;margin:0 2px 6px;font-size:14px;color:var(--sub);min-height:28px}#skl .ust b{color:var(--ink);font-size:17px;font-variant-numeric:tabular-nums}#skl .ust .sp{flex:1}
#skl .sat{display:flex;gap:6px;margin-bottom:6px;justify-content:center}#skl button{min-width:48px;min-height:48px;border:0;border-radius:10px;background:var(--card);color:var(--ink);font:inherit;font-size:19px;font-weight:500;box-shadow:0 1px 0 rgba(0,0,0,.18);cursor:pointer;touch-action:manipulation;flex:1;max-width:84px}
#skl button:active{transform:scale(.96);background:var(--fill)}#skl button.k{background:var(--fill);font-size:15px}#skl button.p{background:var(--mavi-dolgu,var(--blue));color:#fff;font-weight:700;max-width:none}#skl button.g{flex:4;max-width:none}#skl button.on{background:var(--ink);color:var(--bg)}
#skl .np{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:460px;margin:0 auto}#skl .np button{max-width:none}#skl .hz{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-bottom:6px}#skl .hz button{flex:0 1 auto;min-width:56px;font-size:15px;padding:0 10px}
body.sklVar{padding-bottom:var(--sklH,320px)}
body.sklVar .sheet{top:calc((100vh - var(--sklH,320px))/2);max-height:calc(100vh - var(--sklH,320px) - 16px)}
@media(max-width:700px){body.sklVar .sheet{top:auto;bottom:var(--sklH,320px);max-height:calc(100vh - var(--sklH,320px) - 8px)}}@media(max-width:820px){#skl{bottom:0}#skl button{min-height:44px;font-size:17px}}`;
(()=>{const s=document.createElement('style');s.textContent=SKL_CSS;document.head.appendChild(s)})();
const SKL_Q=[['q','w','e','r','t','y','u','ı','o','p','ğ','ü'],['a','s','d','f','g','h','j','k','l','ş','i'],['z','x','c','v','b','n','m','ö','ç','.']];
const SKL_123=[['1','2','3','4','5','6','7','8','9','0'],['-','/',':',';','(',')','₺','&','@','"'],['.',',','?','!','\'','%','+','*','#']];
let SKL={el:null,mod:'',buyuk:false,sayi:false,im:null,ek:null};
function sklMod(el){if(!el)return '';if(el.id==='sq'||el.dataset.q==='sq')return 'ara';if(el.id==='disc'||el.dataset.u==='disc')return 'indirim';if(el.id==='down'||el.dataset.u==='down'||el.name==='amt'||el.id==='sklNakitIn')return 'tutar';
  if(el.id==='mIn'||el.dataset.sq!=null||el.closest('#shB')&&$('#shT')?.textContent==='Kaç metre?')return 'cm';if(el.id==='scanIn'||el.id==='bcIn')return 'barkod';
  const im=el.getAttribute('inputmode');if(im==='decimal')return 'tutar';if(im==='numeric'||el.type==='number')return 'adet';if(el.type==='date'||el.type==='checkbox'||el.type==='file'||el.type==='color')return '';return 'yazi'}
function sklEkle(s){const el=SKL.el;if(!el)return;const a=el.selectionStart??el.value.length,b=el.selectionEnd??el.value.length;el.value=el.value.slice(0,a)+s+el.value.slice(b);const p=a+s.length;try{el.setSelectionRange(p,p)}catch(e){}el.dispatchEvent(new Event('input',{bubbles:true}));sklUst()}
function sklSil(){const el=SKL.el;if(!el)return;let a=el.selectionStart??el.value.length,b=el.selectionEnd??el.value.length;if(a===b&&a>0)a--;el.value=el.value.slice(0,a)+el.value.slice(b);try{el.setSelectionRange(a,a)}catch(e){}el.dispatchEvent(new Event('input',{bubbles:true}));sklUst()}
function sklYaz(v){const el=SKL.el;if(!el)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));sklUst()}
let SKL_SON='';function sklEnter(){const el=SKL.el;if(!el)return;SKL_SON=SKL.mod;if(SKL.mod==='ara'||SKL.mod==='barkod'||SKL.mod==='yazi'){el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));if(SKL.mod!=='yazi')return}
  el.dispatchEvent(new Event('change',{bubbles:true}));const f=el.closest('#sf');sklKapa();if(f&&(SKL_SON==='cm'||SKL_SON==='adet'))f.requestSubmit()}
function sklToplam(){return Math.max(0,UI.cart.reduce((a,l)=>a+lineAmt(l),0)-Math.max(0,parseTL(UI.disc)||0))}
function sklUst(){const u=$('#skl .ust');if(!u||!SKL.el)return;const v=SKL.el.value;let h='';
  if(SKL.mod==='cm'){const cm=parseQ(v,'m');h=`<span>${esc(v||'0')} m</span><span>=</span><b>${Number.isFinite(cm)?cm:0} cm</b>`}
  else if(SKL.mod==='adet'){h=`<span>Adet</span><b>${esc(v||'0')}</b>`}
  else if(SKL.mod==='tutar'||SKL.mod==='nakit'){const k=parseTL(v)||0;h=`<span>Tutar</span><b>${TL(k)}</b>`;if(SKL.mod==='nakit'){const t=sklToplam(),fark=k-t;h+=`<span class="sp"></span><span>${fark>=0?'Para üstü':'Kalan'}</span><b style="color:${fark>=0?'var(--green)':'var(--red)'}">${TL(Math.abs(fark))}</b>`}}
  else if(SKL.mod==='indirim'){const k=parseTL(v)||0,sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0);h=`<span>İndirim</span><b>${TL(k)}</b><span>${sub?'(%'+(Math.round(k*1000/sub)/10).toLocaleString('tr-TR')+')':''}</span>`}
  else h=`<span>${esc(SKL.el.getAttribute('aria-label')||SKL.el.placeholder||'')}</span>`;
  u.innerHTML=h+`<span class="sp"></span><button type="button" class="k" data-k="kapat" aria-label="Klavyeyi kapat" style="flex:0 0 auto;min-width:48px">⌄</button>`}
const sb=(k,l,a,c)=>`<button type="button" class="${c||''}" data-k="${esc(k)}" aria-label="${esc(a||l)}">${esc(l)}</button>`;
function sklIc(){const m=SKL.mod;
  if(m==='yazi'||m==='ara'){const L=SKL.sayi?SKL_123:SKL_Q;const harf=x=>SKL.buyuk?x.toLocaleUpperCase('tr-TR'):x;
    return L.map((r,i)=>`<div class="sat">${i===2&&!SKL.sayi?sb('shift','⇧','Büyük harf','k'+(SKL.buyuk?' on':'')):''}${r.map(x=>sb('c:'+harf(x),harf(x),harf(x))).join('')}${i===2?sb('sil','⌫','Geri sil','k'):''}</div>`).join('')+
      `<div class="sat">${sb('123',SKL.sayi?'ABC':'123',SKL.sayi?'Harflere geç':'Sayı ve sembollere geç','k')}${sb('temizle','Temizle','Tümünü temizle','k')}${sb('c: ','Boşluk','Boşluk','g')}${sb('enter',m==='ara'?'Ara / Ekle':'Tamam',m==='ara'?'Ara ya da sepete ekle':'Tamam','p')}</div>`}
  const hz=m==='adet'?[['set:1','1'],['set:2','2'],['set:3','3'],['set:5','5'],['set:10','10'],['inc:1','+1'],['inc:-1','−1']]:m==='cm'?[['cm:10','+10 cm'],['cm:50','+50 cm'],['cm:100','+100 cm'],['cm:240','240 cm']]:m==='nakit'||m==='tutar'?[['tl:10000','₺100'],['tl:20000','₺200'],['tl:50000','₺500'],['tl:100000','₺1000'],...(m==='nakit'?[['tam','Tam tutar']]:[])]:m==='indirim'?[['yuzde:5','%5'],['yuzde:10','%10'],['yuzde:15','%15'],['yuzde:20','%20']]:[];
  const virgul=m==='tutar'||m==='nakit'||m==='indirim'||m==='cm';
  return (hz.length?`<div class="hz">${hz.map(([k,l])=>sb(k,l,l)).join('')}</div>`:'')+`<div class="np">${['7','8','9'].map(x=>sb('c:'+x,x)).join('')}${sb('sil','⌫','Geri sil','k')}${['4','5','6'].map(x=>sb('c:'+x,x)).join('')}${sb('temizle','C','Temizle','k')}${['1','2','3'].map(x=>sb('c:'+x,x)).join('')}${sb('vazgec','Vazgeç','Vazgeç','k')}${virgul?sb('c:,',',','Virgül (kuruş)'):sb('c:00','00')}${sb('c:0','0')}${m==='tutar'||m==='nakit'?sb('c:00','00'):'<span aria-hidden="true"></span>'}${sb('enter',m==='barkod'?'Ekle':'Uygula',m==='barkod'?'Barkodu ekle':m==='nakit'?'Kapat':'Değeri uygula','p')}</div>`}
function sklCiz(){let k=$('#skl');if(!k){k=document.createElement('div');k.id='skl';k.setAttribute('role','dialog');k.setAttribute('aria-modal','false');k.setAttribute('aria-label','Sanal klavye');
    k.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});k.addEventListener('click',sklTus);document.body.appendChild(k)}
  k.innerHTML=`<div class="ic"><div class="ust"></div>${sklIc()}</div>`;sklUst();document.body.classList.add('sklVar');document.body.style.setProperty('--sklH',(k.offsetHeight+8)+'px');
  setTimeout(()=>{try{SKL.el&&SKL.el.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}},50)}
function sklAc(el,mod){if(!mod)return;if(SKL.el&&SKL.el!==el)sklBirak();SKL.el=el;SKL.mod=mod;SKL.sayi=false;SKL.buyuk=false;if(el){SKL.im=el.getAttribute('inputmode');el.setAttribute('inputmode','none')}sklCiz()}
function sklBirak(){const el=SKL.el;if(el&&el.isConnected){if(SKL.im==null)el.removeAttribute('inputmode');else el.setAttribute('inputmode',SKL.im)}SKL.el=null}
function sklKapa(){sklBirak();$('#skl')?.remove();document.body.classList.remove('sklVar')}
function sklTus(e){const b=e.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k,el=SKL.el;if(k!=='kapat'&&!el)return;
  if(k==='kapat'||k==='vazgec'){if(k==='vazgec'&&el&&SKL.v0!=null)sklYaz(SKL.v0);sklKapa();return}
  if(k.startsWith('c:'))return sklEkle(k.slice(2));
  if(k==='sil')return sklSil();if(k==='temizle')return sklYaz('');if(k==='enter')return sklEnter();
  if(k==='shift'){SKL.buyuk=!SKL.buyuk;return sklCiz()}if(k==='123'){SKL.sayi=!SKL.sayi;return sklCiz()}
  const [t,v]=k.split(':');
  if(t==='set')return sklYaz(v);if(t==='inc')return sklYaz(String(Math.max(0,(parseInt(el.value)||0)+(+v))));
  if(t==='cm'){if(v==='240')return sklYaz('2,4');const cm=(parseQ(el.value,'m')||0)+(+v);return sklYaz(String(cm/100).replace('.',','))}
  if(t==='tl'){const k2=(parseTL(el.value)||0)+(+v);return sklYaz((k2/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).replace(/\./g,''))}
  if(k==='tam')return sklYaz((sklToplam()/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).replace(/\./g,''));
  if(t==='yuzde'){const sub=UI.cart.reduce((a,l)=>a+lineAmt(l),0),k2=Math.round(sub*(+v)/100);return sklYaz((k2/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).replace(/\./g,''))}}
document.addEventListener('focusin',e=>{if(!sklAcik()||!SKL_ON())return;const el=e.target;if(!/INPUT|TEXTAREA/.test(el.tagName)||el.closest('#skl,#kpDlg'))return;
  if(!(route()==='satis'||el.closest('#sheet')||el.dataset.q))return;const m=sklMod(el);if(!m)return;SKL.v0=el.value;sklAc(el,m)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#skl')){e.stopPropagation();sklKapa()}},true);
window.addEventListener('hashchange',()=>sklKapa());
A.sklAnahtar=()=>{const on=!sklAcik();try{localStorage.setItem(SKL_K,on?'1':'0')}catch(e){}if(!on)sklKapa();schedule();toast(on?'Sanal klavye açık: bir kutuya dokunun':'Sanal klavye kapalı')};
// Para üstü hesaplama: veri değiştirmez, yalnızca gösterir
A.sklNakit=()=>{let i=$('#sklNakitIn');if(!i){i=document.createElement('input');i.id='sklNakitIn';i.setAttribute('aria-label','Müşteriden alınan nakit');i.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(i)}i.value='';SKL.v0='';sklAc(i,'nakit')};
const satis40b=V.satis;V.satis=()=>{const h=satis40b();if(!SKL_ON())return h;const on=sklAcik();
  return h.replace('<div class="bar">',`<div class="bar"><button type="button" class="btn${on?' p':''}" data-a="sklAnahtar" aria-pressed="${on}" title="Dokunmatik ekranlar için sanal klavye ve numara kutusu">⌨ Klavye${on?' açık':''}</button>`)};
