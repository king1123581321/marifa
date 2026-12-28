/* ================= Modül 67 — Satış ekranı düzeni (bilgisayar ve tablet) =================
   - Sepet, "Ürün ekle"nin hemen altına gelir (sepette ürün varken Kısayollar'ın üstünde); telefonda da aynı sıra.
   - Bilgisayarda araç düğmeleri tek satırda: sık kullanılanlar görünür, kalanlar "⋯ Diğer" açılır menüsünde.
   - Ödeme kartı ekran kayınca yerinde kalır (yapışkan), toplam ve "Satışı tamamla" hep görünür.
   - Kısayol eklenmemişse Kısayollar kartı tek satıra iner.
   Yalnızca görünüm; veri, roller ve hesaplar değişmez. */
(()=>{const st=document.createElement('style');st.textContent=`
@media (min-width:821px){
 .s50Ust{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;margin:0 0 14px;position:relative}
 .s50Ust>.btn{white-space:nowrap}
 .s50Ust .sp{flex:1}
 details.s50Daha{position:relative}
 details.s50Daha>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;background:var(--fill);font-weight:600;white-space:nowrap}
 details.s50Daha>summary::-webkit-details-marker{display:none}
 details.s50Daha>.s50Menu{position:absolute;z-index:30;top:calc(100% + 6px);left:0;min-width:240px;max-height:70vh;overflow:auto;padding:6px;border-radius:14px;background:var(--card,#fff);box-shadow:0 12px 32px rgba(0,0,0,.18);display:flex;flex-direction:column;gap:2px}
 details.s50Daha>.s50Menu>.btn{justify-content:flex-start;text-align:left;width:100%;background:none;box-shadow:none;border:0}
 details.s50Daha>.s50Menu>.btn:hover{background:var(--fill)}
 .two.s50Iki>div:last-child{position:sticky;top:12px;align-self:start;max-height:calc(100vh - 24px);overflow:auto}
}
#qkCard.s50Bos>p,#qkCard.s50Bos>.muted{display:none}
#qkCard.s50Bos{padding-top:12px;padding-bottom:12px}
`;document.head.appendChild(st)})();

const S50_ONCE=['sklAnahtar'];
const s50Masa=()=>window.matchMedia('(min-width:821px)').matches;
function s50Duzen(){const v=$('#view');if(!v||route()!=='satis'||v.dataset.s50)return;v.dataset.s50='1';
  const iki=[...v.children].find(c=>c.classList.contains('two')&&c.querySelector('#sq'));if(!iki)return;
  /* 1) Sepet "Ürün ekle"nin altına */
  const sol=iki.firstElementChild,sk=v.querySelector('#sq')?.closest('.card'),sepet=v.querySelector('#cartCard'),qk=v.querySelector('#qkCard');
  if(sepet&&sk&&sol&&sepet.parentElement===sol&&UI.cart.length&&sk.nextElementSibling!==sepet)sk.after(sepet);
  if(qk&&!qk.querySelector('.qkt,[data-a="qk"],[data-a="qkAdd"],[data-a="bk"]'))qk.classList.add('s50Bos');
  if(!s50Masa())return;
  iki.classList.add('s50Iki');
  /* 2) Araç düğmeleri tek satır + ⋯ Diğer */
  const barlar=[...v.children].filter(c=>c.classList.contains('bar')&&!c.closest('.card')&&c.querySelector('button[data-a],a[data-a]')&&c.compareDocumentPosition(iki)&Node.DOCUMENT_POSITION_FOLLOWING);
  if(!barlar.length)return;
  const dugmeler=barlar.flatMap(b=>[...b.querySelectorAll(':scope>button,:scope>a')]);if(dugmeler.length<6)return;
  const ekler=barlar.flatMap(b=>[...b.children].filter(x=>!x.matches('button,a,.sp')));
  const gorunur=dugmeler.filter(b=>S50_ONCE.includes(b.dataset.a)||b.classList.contains('p')||/Telefonla okut|Komut/.test(b.textContent));
  const kalan=dugmeler.filter(b=>!gorunur.includes(b));
  const ust=document.createElement('div');ust.className='s50Ust';gorunur.forEach(b=>ust.appendChild(b));
  if(kalan.length){const d=document.createElement('details');d.className='s50Daha';d.innerHTML=`<summary aria-label="Diğer satış işlemleri">⋯ Diğer <span class="muted" style="font-weight:400">(${kalan.length})</span></summary>`;
    const m=document.createElement('div');m.className='s50Menu';kalan.forEach(b=>m.appendChild(b));d.appendChild(m);
    m.addEventListener('click',e=>{if(e.target.closest('button,a'))d.open=false});ust.appendChild(d)}
  const sp=document.createElement('span');sp.className='sp';ust.appendChild(sp);ekler.forEach(x=>ust.appendChild(x));
  barlar[0].before(ust);barlar.forEach(b=>{if(!b.querySelector('button,a,input,select'))b.remove()})}
document.addEventListener('click',e=>{const d=document.querySelector('details.s50Daha[open]');if(d&&!d.contains(e.target))d.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const d=document.querySelector('details.s50Daha[open]');if(d){d.open=false;d.querySelector('summary')?.focus()}}});
const render67=render;render=function(...a){const r=render67.apply(this,a);try{const v=$('#view');if(v)delete v.dataset.s50;s50Duzen()}catch(e){console.error(e)}return r};
