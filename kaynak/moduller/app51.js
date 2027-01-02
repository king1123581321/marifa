/* ================= Modül 68 — Fiyat listesi indir (PDF / Excel) =================
   - Ürünler › "Fiyat listesi" (bilgisayarda araç satırında, telefonda Diğer araçlar içinde).
   - Seçenekler: kategori, fiyat türleri (peşin satış; toptan; site), yalnızca stoktakiler, sıralama.
   - Maliyet, kâr, stok adedi hiçbir rolde yazılmaz. Terzi (fiyat izni yoksa) ve müşteri ekranı göremez.
   - Tutarlar kuruştan TL'ye yalnızca yazarken çevrilir; metre ürünlerde fiyat metre başıdır. */
UI.flKat=UI.flKat||'';UI.flTur=UI.flTur||['p'];UI.flStok=!!UI.flStok;UI.flSira=UI.flSira||'kat';
const FL_IZIN=()=>!['screen'].includes(ROLE)&&(ROLE!=='tailor'||!!SET().tailorPrice);
const FL_TUR=[['p','Peşin satış fiyatı','priceK'],['w','Toptan fiyatı','whPriceK'],['s','Site fiyatı','webPriceK']];
function flUrunler(){const c=calc();let ps=vals('products').filter(p=>!p.arsiv&&!p.gizli&&(p.priceK||0)>0);
  if(UI.flKat)ps=ps.filter(p=>(p.cat||'Diğer')===UI.flKat);
  if(UI.flStok)ps=ps.filter(p=>(c.st[p.id]??0)>0);
  const ad=(a,b)=>String(a.name||'').localeCompare(String(b.name||''),'tr');
  return ps.sort(UI.flSira==='ad'?ad:(a,b)=>String(a.cat||'Diğer').localeCompare(String(b.cat||'Diğer'),'tr')||ad(a,b))}
const flTurler=()=>FL_TUR.filter(([k])=>UI.flTur.includes(k)&&(k!=='w'||ADMIN||vals('products').some(p=>p.whPriceK>0)));
const flFiyat=(p,alan)=>{const v=alan==='webPriceK'?(p.webPriceK||p.priceK):p[alan];return Number.isInteger(v)&&v>0?v:null};
const flBirim=p=>U(p)==='m'?'metre':'adet';
A.fiyatListe=()=>{if(!FL_IZIN())return toast('Bu rolde fiyat listesi alınamaz.',1);
  const kat=[...new Set(vals('products').map(p=>p.cat||'Diğer'))].sort((a,b)=>a.localeCompare(b,'tr'));
  const n=flUrunler().length;
  sheet('Fiyat listesi',`<p class="muted">Satış fiyatlarını PDF (yazdırmak, WhatsApp'tan göndermek) ya da Excel olarak indirin. Maliyet ve stok adedi yazılmaz.</p>
   <label class="field"><span>Kategori</span><select id="flKat"><option value="">Tümü</option>${kat.map(k=>`<option ${UI.flKat===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
   <div class="field"><span>Fiyatlar</span>${FL_TUR.filter(([k])=>k!=='w'||ADMIN||vals('products').some(p=>p.whPriceK>0)).map(([k,t])=>`<label class="chk" style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-fl-tur="${k}" ${UI.flTur.includes(k)?'checked':''}> ${t}</label>`).join('')}</div>
   <label class="chk" style="display:flex;gap:8px;align-items:center;margin:6px 0 12px"><input type="checkbox" id="flStok" ${UI.flStok?'checked':''}> Yalnızca stokta olanlar</label>
   <div class="field"><span>Sıralama</span>${SEG('flSira',[['kat','Kategoriye göre'],['ad','Ada göre']],UI.flSira,1)}</div>
   <p class="muted" id="flSay">${n} ürün listelenecek.</p>
   <div class="acts" style="margin-top:12px"><button type="button" class="btn p" data-a="flPdf">PDF indir</button><button type="button" class="btn" data-a="flXls">Excel indir</button></div>`);
  setTimeout(()=>{const yenile=()=>{const e=$('#flSay');if(e)e.textContent=flUrunler().length+' ürün listelenecek.'};
    $('#flKat')?.addEventListener('change',e=>{UI.flKat=e.target.value;yenile()});
    $('#flStok')?.addEventListener('change',e=>{UI.flStok=e.target.checked;yenile()});
    document.querySelectorAll('[data-fl-tur]').forEach(i=>i.addEventListener('change',()=>{UI.flTur=[...document.querySelectorAll('[data-fl-tur]:checked')].map(x=>x.dataset.flTur)}))},0)};
/* SEG düğmesi flSira: UI.flSira'yı değiştirir, pencereyi yeniden çizer */
const flSeg=A.seg;if(typeof flSeg==='function')A.seg=function(b,...r){if(b&&b.dataset&&b.dataset.k==='flSira'){UI.flSira=b.dataset.v;document.querySelectorAll('[data-k="flSira"]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));return}return flSeg.call(this,b,...r)};
const flBaslik=()=>(UI.flKat?UI.flKat+' ':'')+'Fiyat Listesi';
A.flXls=async()=>{const ts=flTurler();if(!ts.length)return toast('En az bir fiyat türü seçin.',1);const ps=flUrunler();if(!ps.length)return toast('Listelenecek ürün yok.',1);
  const cols=[{h:'Ürün',w:38},{h:'Kategori',w:14},{h:'Renk / desen',w:16},{h:'Beden / ölçü',w:14},{h:'Barkod',w:16},{h:'Birim',w:8},...ts.map(([,t])=>({h:t+' (₺)',w:15,t:'m'}))];
  await xlsx('FiyatListesi'+(UI.flKat?'_'+UI.flKat.replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/g,''):''),'Fiyat listesi',cols,ps.map(p=>[p.name,p.cat||'Diğer',p.color||'',p.size||'',p.bc||'',flBirim(p),...ts.map(([,,a])=>flFiyat(p,a)??'')]))};
A.flPdf=async()=>{const ts=flTurler();if(!ts.length)return toast('En az bir fiyat türü seçin.',1);const ps=flUrunler();if(!ps.length)return toast('Listelenecek ürün yok.',1);
  try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){return toast('PDF aracı yüklenemedi.',1)}
  toast('PDF hazırlanıyor…');
  const W=1240,H=1754,M=80,LH=58,{jsPDF}=window.jspdf,pdf=new jsPDF({unit:'mm',format:'a4'}),FW=170,fx=ts.map((_,i)=>W-M-i*FW).reverse();
  let cv,x,y,sayfa=0;const ad=SET().name||'MARİFA',tarih=fD(today());
  const fit=(t,w)=>{t=String(t||'');if(x.measureText(t).width<=w)return t;while(t.length>2&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'};
  const bas=()=>{y+=6;x.font='600 22px system-ui,sans-serif';x.fillStyle='#666';x.textAlign='left';x.fillText('Ürün',M,y);x.fillText('Barkod',M+560,y);x.fillText('Birim',M+780,y);x.textAlign='right';ts.forEach(([,t],i)=>x.fillText(t.replace(' fiyatı',''),fx[i],y));x.textAlign='left';y+=12;x.fillStyle='#111';x.fillRect(M,y,W-2*M,2);y+=LH-8};
  const yeni=()=>{if(cv){pdf.addImage(cv.toDataURL('image/jpeg',.9),'JPEG',0,0,210,297);pdf.addPage()}cv=document.createElement('canvas');cv.width=W;cv.height=H;x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);sayfa++;
    x.fillStyle='#111';x.font='700 40px system-ui,sans-serif';x.fillText(ad,M,M+20);x.font='400 26px system-ui,sans-serif';x.fillStyle='#555';x.fillText(flBaslik()+' · '+tarih+' · sayfa '+sayfa,M,M+62);
    x.font='400 20px system-ui,sans-serif';x.fillText('Fiyatlar TL, KDV dahildir. Metre ürünlerde fiyat 1 metre içindir.',M,H-M+30);y=M+120;bas()};
  yeni();let kat=null;
  for(const p of ps){const k=p.cat||'Diğer';
    if(UI.flSira==='kat'&&k!==kat){if(y>H-M-160)yeni();kat=k;x.font='700 28px system-ui,sans-serif';x.fillStyle='#1d4ed8';x.textAlign='left';x.fillText(k,M,y+4);y+=LH-4}
    if(y>H-M-70){yeni();kat=UI.flSira==='kat'?k:kat}
    const alt=[p.color,p.size].filter(Boolean).join(' · ');
    x.fillStyle='#111';x.textAlign='left';x.font='500 25px system-ui,sans-serif';x.fillText(fit(p.name,540),M,y-(alt?8:0));
    if(alt){x.font='400 19px system-ui,sans-serif';x.fillStyle='#666';x.fillText(fit(alt,540),M,y+18)}
    x.font='400 21px system-ui,sans-serif';x.fillStyle='#444';x.fillText(fit(p.bc||'',200),M+560,y);x.fillText(flBirim(p),M+780,y);
    x.font='600 25px system-ui,sans-serif';x.fillStyle='#111';x.textAlign='right';ts.forEach(([,,a],i)=>{const v=flFiyat(p,a);x.fillText(v==null?'—':TL(v),fx[i],y)});x.textAlign='left';
    y+=8;x.fillStyle='#e5e5e5';x.fillRect(M,y+10,W-2*M,1);y+=LH-8}
  pdf.addImage(cv.toDataURL('image/jpeg',.9),'JPEG',0,0,210,297);
  await saveOk('MARIFA_FiyatListesi'+(UI.flKat?'_'+UI.flKat.replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/g,''):'')+'_'+today().replace(/-/g,'')+'.pdf',pdf.output('arraybuffer'))};
/* Ürünler ekranındaki araç satırına düğme */
const render68=render;render=function(...a){const r=render68.apply(this,a);try{const v=$('#view');if(v&&route()==='urunler'&&FL_IZIN()&&!v.querySelector('[data-a="fiyatListe"]')){
  const bar=v.querySelector('.bar [data-a="prod"]')?.closest('.bar')||v.querySelector('details.blArac .bar');if(bar){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.a='fiyatListe';b.textContent='Fiyat listesi (PDF / Excel)';bar.appendChild(b)}}}catch(e){console.error(e)}return r};
