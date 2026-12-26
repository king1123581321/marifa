/* ================= Modül 54 — Deneme verilerini sıfırla =================
   Ayarlar › "Verileri sıfırla": deneme bittikten sonra gerçek kullanıma temiz başlamak için.
   İki seçenek: (1) Her şey: ürünler, müşteriler, firmalar, satışlar, stok, kasa… (2) Yalnızca hareketler: ürün/müşteri/firma kartları kalır.
   Her iki seçenekte KORUNUR: mağaza ayarları, ölçü/dikim ücretleri, yazıcılar, etiket şablonları, internet sitesi ayarları, kullanıcılar ve denetim kaydı.
   Yalnızca sahip (claude.ai sayfasında düzenleme yetkisi olan). Önce yedek önerilir; "SIFIRLA" yazılmadan çalışmaz; işlem denetim kaydına yazılır. Önek: SF*. */
const SF_KORU=['settings','presets','printers','ltpl','online','audit','users','meta'];
const SF_KART=['products','costs','customers','firms','photos','media','coupons','camps','bundles','recipes','spares','supplies','smap','rolls','parca'];
const SF_SAHIP=()=>ADMIN&&(typeof ROLE==='undefined'||ROLE==='owner'||ROLE==='none');
function sfListe(hepsi){return [...new Set(COLS)].filter(c=>!SF_KORU.includes(c)&&(hepsi||!SF_KART.includes(c)))}
function sfSay(ls){return ls.map(c=>[c,Object.keys(S[c]||{}).length]).filter(([,n])=>n>0)}
const SF_AD={products:'Ürünler',costs:'Maliyetler',customers:'Müşteriler',orders:'Satışlar',adj:'Stok hareketleri',dowry:'Çeyiz listeleri',cash:'Kasa hareketleri',rolls:'Kumaş topları',parca:'Parça kumaşlar',alerts:'Uyarılar',invoices:'Faturalar',smap:'Tedarikçi eşleme',curtain:'Perde işleri',photos:'Ürün fotoğrafları',firms:'Firmalar',wh_orders:'Toptan satışlar',pur_invoices:'Alış faturaları',cari_hareket:'Cari hareketler',care_reminders:'Hatırlatmalar',bundles:'Paket şablonları',wjobs:'Terzi işleri',quotes:'Teklifler',preorders:'Ön siparişler',receipts:'Fişler',credits:'Mağaza bakiyeleri',gifttix:'Hediye çekleri',vouchers:'Hediye kartları',coupons:'Kuponlar',parked:'Bekleyen sepetler',shifts:'Vardiyalar',transfers:'Transferler',payables:'Ödemeler/çekler',acc:'Hesaplar',expenses:'Giderler',pricelog:'Fiyat geçmişi',labelq:'Etiket kuyruğu',media:'Görseller',camps:'Kampanyalar',display:'Müşteri ekranı',feedback:'Geri bildirimler',referrals:'Referanslar',proofs:'Teslim fotoğrafları',basvuru:'QR başvuruları',conflicts:'Çakışma kayıtları',spares:'Yedek parçalar',supplies:'Sarf malzeme',recipes:'Reçeteler'};
let SF={hepsi:true};
function sfCiz(){const ls=sfSay(sfListe(SF.hepsi)),top=ls.reduce((t,[,n])=>t+n,0);
  sheet('Verileri sıfırla',`<p style="margin-top:0">Deneme sırasında girilen kayıtları siler; gerçek kullanıma temiz başlarsınız. <b>Bu işlem geri alınamaz.</b></p>
   <fieldset style="border:0;padding:0;margin:0 0 10px"><legend class="muted" style="font-size:13px">Ne silinsin?</legend>
    <label class="chk"><input type="radio" name="sfK" value="1" ${SF.hepsi?'checked':''}> <b>Her şey</b> — ürünler, müşteriler, firmalar, satışlar, stok, kasa, taksitler</label>
    <label class="chk"><input type="radio" name="sfK" value="0" ${SF.hepsi?'':'checked'}> <b>Yalnızca hareketler</b> — ürün, müşteri ve firma kartları kalır; satış, stok hareketi, kasa ve taksitler silinir (stok açılış miktarına döner)</label></fieldset>
   <div class="card" style="background:var(--fill);border:0;box-shadow:none;padding:12px"><b>Silinecek: ${top} kayıt</b><div class="muted" style="font-size:13px;margin-top:4px">${ls.length?ls.map(([c,n])=>esc(SF_AD[c]||c)+' '+n).join(' · '):'Silinecek kayıt yok.'}</div></div>
   <p class="muted" style="font-size:13px">Korunanlar: mağaza ayarları, ölçü ve dikim ücretleri, yazıcı ve etiket ayarları, internet sitesi ayarları, kullanıcılar ve denetim kaydı.</p>
   <div class="acts" style="margin:8px 0"><button type="button" class="btn" data-a="backup">⬇ Önce yedek al</button></div>
   <label class="chk"><input type="checkbox" id="sfYedek"> Yedek aldım ya da gerek yok</label>
   <label class="field"><span>Onaylamak için büyük harflerle SIFIRLA yazın</span><input id="sfOnay" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>`,top?'Sil':'',async()=>{
    if(!$('#sfYedek')?.checked)return toast('Önce yedek alın ya da kutuyu işaretleyin.',1),false;
    if(($('#sfOnay')?.value||'').trim().toLocaleUpperCase('tr')!=='SIFIRLA')return toast('Onay için SIFIRLA yazın.',1),false;
    await sfSil(SF.hepsi);return true})}
async function sfSil(hepsi){const ls=sfSay(sfListe(hepsi)),top=ls.reduce((t,[,n])=>t+n,0);let n=0,hata=0;
  document.body.insertAdjacentHTML('beforeend',`<div id="sfIl" role="status" aria-live="polite" style="position:fixed;inset:auto 16px 16px 16px;z-index:9999;background:var(--bg,#fff);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.2);padding:14px"><b>Siliniyor…</b> <span id="sfIlT">0 / ${top}</span></div>`);
  for(const [c] of ls)for(const id of Object.keys(S[c]||{})){try{await del(c,id)}catch(e){hata++}n++;if(n%20===0){const t=$('#sfIlT');if(t)t.textContent=n+' / '+top}}
  $('#sfIl')?.remove();UI.cart=[];UI.cid='';UI.disc='';UI.mtm=null;
  audit(hepsi?'Tüm deneme verileri sıfırlandı':'Deneme hareketleri sıfırlandı',ls.map(([c,k])=>(SF_AD[c]||c)+' '+k).join(', ').slice(0,500));
  toast(hata?`${n-hata} kayıt silindi, ${hata} kayıt silinemedi (yetki)`:`${n} kayıt silindi · temiz başlangıç`,!!hata);location.hash='ozet';schedule()}
A.sfAc=()=>{if(!SF_SAHIP())return toast('Verileri yalnızca mağaza sahibi sıfırlayabilir.',1);if(window.DEMO_ON)return toast('Önce eğitim modunu kapatın.',1);SF={hepsi:true};sfCiz()};
document.addEventListener('change',e=>{if(e.target.name==='sfK'){SF.hepsi=e.target.value==='1';const y=$('#sfYedek')?.checked,o=$('#sfOnay')?.value;sfCiz();if($('#sfYedek'))$('#sfYedek').checked=!!y;if($('#sfOnay'))$('#sfOnay').value=o||''}});
const ayar54=V.ayarlar;V.ayarlar=()=>{const h=ayar54();if(!SF_SAHIP())return h;
  return h+`<div class="card" style="margin-top:16px" id="sfKart"><h2>Verileri sıfırla</h2><p class="muted">Deneme bittiğinde ürünleri, müşterileri, satışları ve stok hareketlerini silip temiz başlayın. Ayarlarınız korunur.</p><div class="acts"><button type="button" class="btn d" data-a="sfAc">Deneme verilerini sıfırla…</button></div></div>`};
const kpSF=kpAra;kpAra=function(q){const out=kpSF(q);try{const n=KP_NORM(q);if(SF_SAHIP()&&n&&['sifirla','sil','temizle','deneme'].some(k=>k.includes(n)||n.includes(k)))out.push({t:'Verileri sıfırla',d:'Ayarlar · deneme verilerini sil',ik:'🗑',f:()=>A.sfAc()})}catch(e){}return out};
