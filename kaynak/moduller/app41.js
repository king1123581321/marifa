/* ================= Modül 55 — Telefon alt menüsü: Satış · Sipariş · Fiyat gör · Müşteriler · Daha =================
   Özet ve Vade takip alt çubuktan kalkar ("Daha" menüsünde ve bilgisayardaki yan menüde durur). Uygulama Satış ekranıyla açılır.
   "Sipariş" = Teklifler ve ön siparişler ekranı; üstüne "Ölçüye dikim siparişi" ve (açıksa) "Online siparişler" kısayolları eklenir. Önek: AM*. */
const AM_SIRA=[['satis','Satış'],['teklif','Sipariş'],['fiyatgor','Fiyat gör'],['musteriler','Müşteriler']];
const AM_IKON={teklif:'<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',fiyatgor:'<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>'};
try{if(!location.hash||location.hash==='#')history.replaceState(null,'','#satis')}catch(e){} // açılış ekranı: Satış
(()=>{const st=document.createElement('style');st.textContent=`.amK{display:none}@media(max-width:820px){.amU{display:none}.amK{display:inline}${AM_SIRA.map(([r],i)=>`#nav a[data-r="${r}"][data-p]{order:${i+1}!important}`).join('')}#nav .more{order:9!important}}`;document.head.appendChild(st)})();
function amKur(){const nav=$('#nav');if(!nav)return;
  ['ozet','vade'].forEach(r=>nav.querySelector(`a[data-r="${r}"]`)?.removeAttribute('data-p'));
  const more=nav.querySelector('.more');
  for(const [r,k] of AM_SIRA){let a=nav.querySelector(`a[data-r="${r}"]`);
    if(!a){a=document.createElement('a');a.href='#'+r;a.dataset.r=r;a.innerHTML=(AM_IKON[r]||'')+`<span class="amU">${esc(R[r]||k)}</span>`;more?nav.insertBefore(a,more):nav.appendChild(a)}
    if(!a.hasAttribute('data-p'))a.setAttribute('data-p','');
    if(!a.querySelector('.amK')){const tn=[...a.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());tn.forEach(n=>{const s=document.createElement('span');s.className='amU';s.textContent=n.textContent;n.replaceWith(s)});a.insertAdjacentHTML('beforeend',`<span class="amK">${esc(k)}</span>`)}
    a.toggleAttribute('aria-current',route()===r)}}
amKur();new MutationObserver(()=>amKur()).observe($('#view'),{childList:true});setTimeout(amKur,0);setTimeout(amKur,1500);
/* "Sipariş" ekranına kısayollar */
const teklif55=V.teklif;V.teklif=()=>{const h=teklif55();const on=typeof ONL==='function'&&ONL();
  return `<div class="bar" style="margin-bottom:12px">${typeof MODS!=='function'||MODS().mtm?'<button type="button" class="btn p" data-a="mtm">✂ Ölçüye dikim siparişi</button>':''}${on?'<a class="btn" href="#online">Online siparişler</a>':''}${PK_ACIK&&PK_ACIK()?'<button type="button" class="btn" data-a="pktAc">🎁 Paket sihirbazı</button>':''}</div>`+h};
/* Açılış Satış ekranı olduğu için boş mağazada hoş geldiniz kartı burada da görünür */
const satis55=V.satis;V.satis=()=>{const h=satis55();if(!ADMIN||vals('products').length||vals('orders').length||!loaded())return h;
  return `<div class="card" style="margin-bottom:12px"><h2>MARİFA'ya hoş geldiniz</h2><p class="muted">Başlamak için ürünlerinizi ekleyin ya da sistemi örnek verilerle deneyin.</p><div class="acts" style="margin-top:12px"><a class="btn p" href="#urunler">Ürün ekle</a><button class="btn" data-a="sample">Örnek verilerle dene</button></div></div>`+h};
