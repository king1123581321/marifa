/* MARİFA herkese açık sayfalar: online katalog ve fiyat gör (giriş gerektirmez, maliyet içermez) */
(function(){
const T={tr:{search:'Ürün ara',all:'Tümü',var:'Stokta',az:'Son birkaç adet',yok:'Tükendi',order:"WhatsApp'tan sipariş ver",ask:"WhatsApp'tan sor",inst:'Örnek taksitler',months:'ay',other:'Diğer renk ve bedenler',notfound:'Ürün bulunamadı',loading:'Yükleniyor…',dir:'Yol tarifi',hours:'Çalışma saatleri',price:'Fiyat',perm:' / m',msg:'Merhaba, şu ürünü sipariş etmek istiyorum: ',empty:'Henüz ürün yok',care:'Bakım'},
 en:{search:'Search products',all:'All',var:'In stock',az:'Only a few left',yok:'Sold out',order:'Order on WhatsApp',ask:'Ask on WhatsApp',inst:'Sample instalments',months:'months',other:'Other colours and sizes',notfound:'Product not found',loading:'Loading…',dir:'Directions',hours:'Opening hours',price:'Price',perm:' / m',msg:'Hello, I would like to order: ',empty:'No products yet',care:'Care'},
 ar:{search:'ابحث عن منتج',all:'الكل',var:'متوفر',az:'كمية محدودة',yok:'نفد',order:'اطلب عبر واتساب',ask:'اسأل عبر واتساب',inst:'أمثلة على الأقساط',months:'أشهر',other:'ألوان ومقاسات أخرى',notfound:'المنتج غير موجود',loading:'جارٍ التحميل…',dir:'الاتجاهات',hours:'ساعات العمل',price:'السعر',perm:' / م',msg:'مرحباً، أريد طلب: ',empty:'لا توجد منتجات بعد',care:'العناية'}};
const CATS={tr:{},en:{'Ev Tekstili':'Home textiles','Züccaciye':'Tableware','Bebe Giyim':'Baby clothing','Diğer':'Other'},ar:{'Ev Tekstili':'منسوجات منزلية','Züccaciye':'أدوات المائدة','Bebe Giyim':'ملابس الأطفال','Diğer':'أخرى'}};
let L=localStorage.getItem('marifa.lang')||'tr';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TL=k=>new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY'}).format((k||0)/100);
const wa=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('0'))d='9'+d;if(d.length===10)d='90'+d;return d.length>=11?d:''};
const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(s);
const t=k=>T[L][k];
function setLang(l){L=l;localStorage.setItem('marifa.lang',l);document.documentElement.lang=l==='ar'?'ar':l;document.documentElement.dir=l==='ar'?'rtl':'ltr';draw()}
window.MPUB={setLang};
let SHOP={},P=[],Q='',C='';
firebase.initializeApp(window.MARIFA_FIREBASE);const db=firebase.firestore();
const badge=s=>`<span class="b b-${s}"><i></i>${t(s)}</span>`;
const langBar=()=>`<div class="seg" dir="ltr">${['tr','en','ar'].map(k=>`<button type="button" data-pl="${k}" aria-pressed="${L===k}">${k.toUpperCase()}</button>`).join('')}</div>`;
const head=()=>`<header><b class="brand">${esc((SHOP.name||'MARİFA').toLocaleUpperCase('tr'))}</b>${langBar()}</header>`;
const foot=()=>`<footer>${SHOP.hours?`<div><b>${t('hours')}:</b> ${esc(SHOP.hours)}</div>`:''}<div class="acts">${SHOP.map?`<a class="btn" target="_blank" rel="noopener" href="${esc(SHOP.map)}">${t('dir')}</a>`:''}${SHOP.ig?`<a class="btn" target="_blank" rel="noopener" href="https://instagram.com/${esc(SHOP.ig.replace(/^@/,''))}">Instagram</a>`:''}</div></footer>`;
function draw(){const page=document.body.dataset.page,root=document.getElementById('app');if(page==='vitrin'){
  const cats=[...new Set(P.map(p=>p.cat).filter(Boolean))],q=Q.toLocaleLowerCase('tr'),xs=P.filter(p=>(!C||p.cat===C)&&(!q||(p.n+' '+p.col+' '+p.sz).toLocaleLowerCase('tr').includes(q)));
  root.innerHTML=head()+`<input class="search" type="search" placeholder="${t('search')}" value="${esc(Q)}" data-pq="1" aria-label="${t('search')}"><div class="chips"><button type="button" data-pc="" aria-pressed="${!C}">${t('all')}</button>${cats.map(c=>`<button type="button" data-pc="${esc(c)}" aria-pressed="${C===c}">${esc(CATS[L][c]||c)}</button>`).join('')}</div>
   <div class="grid">${xs.map(p=>`<article class="card"><a href="fiyat.html?bc=${encodeURIComponent(p.bc)}" aria-label="${esc(p.n)}">${okImg(p.img)?`<img src="${p.img}" alt="${esc(p.n)}" loading="lazy">`:'<div class="ph"></div>'}</a><div class="in"><h3>${esc(p.n)}</h3><div class="mut">${esc([p.vno?'Var. '+p.vno:'',p.col,p.sz].filter(Boolean).join(' · '))}</div><div class="pr">${TL(p.p)}${p.u==='m'?t('perm'):''}</div>${badge(p.s)}${wa(SHOP.phone)&&p.s!=='yok'?`<a class="btn g" target="_blank" rel="noopener" href="https://wa.me/${wa(SHOP.phone)}?text=${encodeURIComponent(t('msg')+p.n+(p.vno?' Var. '+p.vno:'')+(p.col?' '+p.col:'')+(p.bc?' ('+p.bc+')':''))}">${t('order')}</a>`:''}</div></article>`).join('')||`<p class="mut">${t('empty')}</p>`}</div>`+foot();return}
  const bc=new URLSearchParams(location.search).get('bc')||'',p=P.find(x=>x.bc===bc);if(!p){root.innerHTML=head()+`<p class="mut" style="padding:40px 0;text-align:center">${P.length?t('notfound'):t('loading')}</p>`+foot();return}
  const sib=P.filter(x=>x!==p&&x.n===p.n),inst=[3,6].map(n=>{const r=SHOP.rate||0,tot=Math.round(p.p*(10000+r*n)/10000);return [n,Math.ceil(tot/n)]});
  root.innerHTML=head()+`<div class="pd">${okImg(p.img)?`<img src="${p.img}" alt="${esc(p.n)}">`:'<div class="ph"></div>'}<div><h1>${esc(p.n)}</h1><div class="mut">${esc([p.vno?'Var. '+p.vno:'',p.col,p.sz].filter(Boolean).join(' · '))}</div><div class="mut" style="margin-top:14px">${t('price')}</div><div class="big">${TL(p.p)}<small>${p.u==='m'?t('perm'):''}</small></div>${badge(p.s)}
   <h3>${t('inst')}</h3><div class="row">${inst.map(([n,a])=>`<div class="box"><b>${TL(a)}</b><span>${n} ${t("months")}</span></div>`).join('')}</div>
   ${sib.length?`<h3>${t('other')}</h3><div class="row">${sib.map(x=>`<a class="pill" href="fiyat.html?bc=${encodeURIComponent(x.bc)}"><i class="dot d-${x.s}"></i>${esc([x.vno?'Var. '+x.vno:'',x.col||x.sz].filter(Boolean).join(' · ')||x.n)}</a>`).join('')}</div>`:''}
   ${wa(SHOP.phone)?`<a class="btn g" style="margin-top:18px" target="_blank" rel="noopener" href="https://wa.me/${wa(SHOP.phone)}?text=${encodeURIComponent(t('msg')+p.n+(p.vno?' Var. '+p.vno:'')+(p.col?' '+p.col:'')+' ('+p.bc+')')}">${t('ask')}</a>`:''}</div></div>`+foot()}
window.MPUB.q=v=>{Q=v;const a=document.activeElement&&document.activeElement.selectionStart;draw();const i=document.querySelector('.search');if(i){i.focus();try{i.setSelectionRange(a,a)}catch(e){}}};window.MPUB.c=v=>{C=v;draw()};
setLang(L);
db.collection('pub').onSnapshot(s=>{P=[];s.docs.forEach(d=>{if(d.id==='_shop')SHOP=d.data();else P.push({id:d.id,...d.data()})});P.sort((a,b)=>a.n.localeCompare(b.n,'tr'));document.title=(SHOP.name||'MARİFA')+(document.body.dataset.page==='vitrin'?' · Online katalog':' · Fiyat');draw()},()=>{document.getElementById('app').innerHTML='<p style="padding:40px;text-align:center">Katalog şu an açılamadı.</p>'});
})();

document.addEventListener('click',e=>{const c=e.target.closest('[data-pc]');if(c){MPUB.c(c.dataset.pc);return}const l=e.target.closest('[data-pl]');if(l)MPUB.setLang(l.dataset.pl)});
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('[data-pq]'))MPUB.q(e.target.value)});
