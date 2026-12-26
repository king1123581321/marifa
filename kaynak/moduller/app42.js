/* ================= Modül 56 — Fiyat gör: kamerayla okutma (telefon/tablet) =================
   Fiyat gör ekranı el tipi barkod okuyucu bekliyordu; telefonda okuyucu yoksa ekran tepki vermiyordu.
   Eklenen: "📷 Kamerayla okut" (cihaz kamerası açılır, fotoğraftaki barkod/QR okunur) ve "Numarayı yazın" kutusu.
   Okunamazsa Fiyat gör ekranından çıkmadan uyarı verir. El tipi okuyucu eskisi gibi çalışır. Önek: FK*. */
const fgDraw56=fgDraw;fgDraw=function(...a){const r=fgDraw56.apply(this,a);try{const d=$('#fg');if(d&&!d.querySelector('#fkBar')){const hedef=d.querySelector('h1')?.parentElement||d;
  d.insertAdjacentHTML('beforeend',`<div id="fkBar" style="max-width:520px;margin:24px auto 0;display:grid;gap:12px"><button type="button" data-a="fkKamera" style="font:600 20px/1.2 inherit;padding:18px;border:0;border-radius:16px;background:#0A84FF;color:#fff;cursor:pointer">📷 ${FG.pid?'Başka ürün okut':'Kamerayla okut'}</button>
   <form id="fkF" style="display:flex;gap:8px"><input id="fkNo" inputmode="numeric" autocomplete="off" placeholder="Barkod numarası" aria-label="Barkod numarası" style="flex:1;font-size:18px;padding:14px 16px;border-radius:14px;border:1px solid #d2d2d7;background:#fff;color:#1d1d1f"><button type="submit" style="font:600 18px inherit;padding:0 20px;border:0;border-radius:14px;background:#e8e8ed;color:#1d1d1f;cursor:pointer">Göster</button></form></div>`)}}catch(e){}return r};
A.fkKamera=()=>{FK_BEK=true;$('#photo').click()};let FK_BEK=false;
document.addEventListener('submit',e=>{if(e.target.id!=='fkF')return;e.preventDefault();const v=($('#fkNo')?.value||'').trim();if(v)scanCode(v)});
const mbc56=manualBC;manualBC=function(kind,...a){if($('#fg')){FK_BEK=false;toast('Barkod okunamadı. Etiketi yakından, net ve düz çekin ya da numarayı yazın.',1);setTimeout(()=>$('#fkNo')?.focus(),100);return}return mbc56.call(this,kind,...a)};
