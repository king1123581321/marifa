
/* ================= MODÜL 13: etiket kuyruğu, tasarımcı, yazıcılar ================= */
COLS.push('labelq','ltpl','printers');COLS.forEach(c=>{if(!S[c])S[c]={}});
const LF=[['NAME','Ürün / kumaş adı'],['VARIANT','Varyant / model kodu'],['PRICE','Fiyat'],['BARCODE','Barkod çizgileri'],['BCTEXT','Barkod numarası'],['SHOP','Mağaza adı'],['CAT','Kategori'],['ROLL','Top no'],['LEN','Uzunluk'],['WIDTH','En'],['COMP','İçerik'],['DATE','Giriş tarihi'],['NOTE','Özel alt not'],['QR','QR kod'],['TEXT','Serbest yazı']];
const LFN=Object.fromEntries(LF);
const KINDS={urun:'Ürün / raf',top:'Top kumaş',parca:'Parça kumaş'};
const fl=(k,x,y,w,h,fs,o)=>({k,on:true,x,y,w,h,fs,b:false,al:'l',ml:1,pre:'',suf:'',txt:'',...(o||{})});
const DEF_TPL={
  urun50:{name:'Ürün fiyat etiketi 50×30',kind:'urun',w:50,h:30,fields:[fl('NAME',2.5,1.5,45,7,3.2,{b:true,ml:2}),fl('VARIANT',2.5,8.4,45,3,2.4),fl('PRICE',2.5,11.2,45,5.4,5,{b:true,al:'r'}),fl('BARCODE',5,17,40,8.3,0),fl('BCTEXT',2.5,25.6,45,3,2.3,{al:'c'})]},
  bebek40:{name:'Bebek giyim küçük etiket 40×20',kind:'urun',w:40,h:20,fields:[fl('NAME',1.5,1,37,3.2,2.3,{b:true}),fl('VARIANT',1.5,4.4,20,2.8,2),fl('PRICE',17,4,21.5,3.8,3.2,{b:true,al:'r'}),fl('BARCODE',3,8.4,34,8,0),fl('BCTEXT',1.5,16.7,37,2.6,1.9,{al:'c'})]},
  top80:{name:'Kumaş top etiketi 80×50',kind:'top',w:80,h:50,fields:[fl('SHOP',2.5,1.8,40,3.5,2.6,{b:true}),fl('DATE',42,1.8,35.5,3.5,2.3,{al:'r'}),fl('NAME',2.5,6,56,7.6,3.6,{b:true,ml:2}),fl('VARIANT',2.5,13.8,56,3.2,2.5),fl('WIDTH',2.5,17.6,27,3.6,2.8,{pre:'En: '}),fl('LEN',30,17.6,28.5,3.6,2.8,{b:true,pre:'Top: ',al:'r'}),fl('ROLL',2.5,21.6,56,3.6,2.8,{b:true}),fl('PRICE',2.5,25.6,56,5,4.4,{b:true,suf:''}),fl('QR',61,6,17,17,0),fl('NOTE',61,24,17,6,2,{ml:2,al:'c'}),fl('BARCODE',6,32,52,11.5,0),fl('BCTEXT',2.5,44.3,56,3,2.4,{al:'c'})]},
  a24:{name:'A4 24’lü etiket sayfası 70×37',kind:'urun',w:70,h:37,fields:[fl('SHOP',3,2,64,3,2.4,{al:'r'}),fl('NAME',3,5,64,8,3.6,{b:true,ml:2}),fl('VARIANT',3,13.5,40,3.5,2.8),fl('PRICE',30,12.5,37,6,5.6,{b:true,al:'r'}),fl('BARCODE',10,20,50,11,0),fl('BCTEXT',3,31.5,64,3,2.6,{al:'c'})]},
  parca50:{name:'Parça kumaş etiketi 50×30',kind:'parca',w:50,h:30,fields:[fl('TEXT',2.5,1.5,22,3.5,2.6,{b:true,txt:'PARÇA KUMAŞ'}),fl('LEN',26,1.5,21.5,3.5,2.8,{b:true,al:'r'}),fl('NAME',2.5,5.5,45,6.5,2.8,{ml:2}),fl('PRICE',2.5,12,45,5.2,4.8,{b:true,al:'r'}),fl('BARCODE',5,17.6,40,7.8,0),fl('BCTEXT',2.5,25.8,45,3,2.2,{al:'c'})]}
};
const DEF_PRN={
  pdfTerm:{name:'Termal yazıcı (PDF)',type:'termal',lang:'pdf',dpi:203,ox:0,oy:0},
  a4:{name:'A4 etiket kâğıdı (PDF)',type:'a4',lang:'pdf',dpi:300,mx:0,my:0.5,gx:0,gy:0,ox:0,oy:0},
  zebra:{name:'Zebra 203 dpi (ZPL)',type:'dogrudan',lang:'zpl',dpi:203,gap:3,dark:15,ox:0,oy:0},
  tsc:{name:'TSC / Xprinter 203 dpi (TSPL)',type:'dogrudan',lang:'tspl',dpi:203,gap:3,dark:8,ox:0,oy:0}
};
const tpls=()=>{const m={};Object.entries(DEF_TPL).forEach(([id,t])=>m[id]={...clone(t),id,def:true});Object.entries(S.ltpl).forEach(([id,t])=>{if(t&&t.fields)m[id]={...clone(t),id,def:!!DEF_TPL[id]}});return m};
const prns=()=>{const m={};Object.entries(DEF_PRN).forEach(([id,t])=>m[id]={...t,id});Object.entries(S.printers).forEach(([id,t])=>{if(t&&t.type)m[id]={...t,id}});return m};
const LBL_S=()=>({def:{urun:'urun50',top:'top80',parca:'parca50'},prn:{urun:'pdfTerm',top:'pdfTerm',parca:'pdfTerm'},onPrice:true,...(SET().lbl||{})});

/* ---- Veri ---- */
let ART='https://claude.ai/artifact/7SxEKFwU4dBJgDmeacuqB7';
const cmW=s=>{const m=String(s||'').match(/(\d{2,3})/);return m?m[1]+' cm':''};
function lblJob(j){const d=lblData(j.kind,j.ref);if(!d)return null;const o=j.ov||{};if(o.name)d.name=o.name;if(o.note!=null&&o.note!=='')d.note=o.note;if(o.priceK!=null)d.priceK=o.priceK;return d}
function lblData(kind,ref){
  const shop=SET().name||'MARİFA';
  if(kind==='urun'){const p=S.products[ref];if(!p)return null;return {name:p.name,var:pvar(p),priceK:p.priceK,perM:U(p)==='m',bc:p.bc,shop,cat:p.cat,width:U(p)==='m'?cmW(p.size):'',comp:p.comp||'',note:p.comp||''}}
  if(kind==='top'){const r=S.rolls[ref],p=r&&S.products[r.pid];if(!p)return null;return {name:p.name,var:pvar(p),priceK:p.priceK,perM:true,bc:r.bc||p.bc,shop,cat:p.cat,roll:[r.seq?'Top '+r.seq:'',r.no].filter(Boolean).join(' · '),len:nf.format(r.len/100)+' m',width:cmW(p.size),comp:p.comp||'',note:p.comp||''}}
  if(kind==='parca'){const x=S.parca[ref];if(!x)return null;return {name:x.name,var:'',priceK:x.priceK,perM:false,bc:x.bc,shop,len:fq(x.cm,'m'),width:'',comp:''}}
}
function lblVal(f,d){const v={NAME:d.name,VARIANT:d.var,PRICE:d.priceK!=null?TL(d.priceK)+(d.perM?' / m':''):'',BCTEXT:d.bc,SHOP:d.shop,CAT:d.cat,ROLL:d.roll,LEN:d.len,WIDTH:d.width,COMP:d.comp,DATE:fD(today()),NOTE:d.note,TEXT:f.txt}[f.k];return v?(f.pre||'')+v+(f.suf||''):''}

/* ---- Çizim modeli: tek kaynak, her çıktı buradan ---- */
function drawTpl(t,d,dpm,o){
  o=o||{};const W=Math.round(t.w*dpm),H=Math.round(t.h*dpm),cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,W,H);
  if(o.grid){x.strokeStyle='rgba(0,122,255,.10)';x.lineWidth=1;for(let i=0;i<=t.w;i++){x.beginPath();x.moveTo(i*dpm+.5,0);x.lineTo(i*dpm+.5,H);x.stroke()}for(let i=0;i<=t.h;i++){x.beginPath();x.moveTo(0,i*dpm+.5);x.lineTo(W,i*dpm+.5);x.stroke()}}
  const FONT='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif',warn=[];
  t.fields.forEach((f,i)=>{if(!f.on)return;const X=Math.round(f.x*dpm),Y=Math.round(f.y*dpm),FW=Math.round(f.w*dpm),FH=Math.round(f.h*dpm);x.fillStyle='#000';
    if(f.k==='BARCODE'){if(!eanOk(d.bc||'')){x.font=`500 ${Math.round(2.4*dpm)}px ${FONT}`;x.textBaseline='top';x.fillText(d.bc?'EAN-13 değil':'barkod yok',X,Y);warn.push('Barkod EAN-13 değil')}
      else{const bits=eanBits(d.bc),mw=Math.max(1,Math.floor(FW/(bits.length+18)));if(mw<2&&dpm<12)warn.push('Barkod alanı dar: çizgiler 1 nokta');const bw=mw*bits.length,bx=X+Math.round((FW-bw)/2);for(let i2=0;i2<bits.length;i2++)if(bits[i2]==='1')x.fillRect(bx+i2*mw,Y,mw,FH)}}
    else if(f.k==='QR'){const sz=Math.min(FW,FH);if(window.QRCode&&d.bc){const el=document.createElement('div');try{new window.QRCode(el,{text:window.LBLQR?window.LBLQR(d.bc):ART+'#bc-'+d.bc,width:256,height:256,correctLevel:window.QRCode.CorrectLevel.M});const q=el.querySelector('canvas');if(q){x.imageSmoothingEnabled=false;x.drawImage(q,X,Y,sz,sz)}}catch(e){}}else{x.strokeStyle='#999';x.strokeRect(X,Y,sz,sz);x.font=`500 ${Math.round(2*dpm)}px ${FONT}`;x.textBaseline='top';x.fillText('QR',X+2,Y+2)}}
    else{let s=lblVal(f,d);if(s){let fs=f.fs*dpm;x.textBaseline='top';x.textAlign=f.al==='r'?'right':f.al==='c'?'center':'left';const ax=f.al==='r'?X+FW:f.al==='c'?X+FW/2:X;
      const setF=()=>x.font=`${f.b?700:500} ${Math.max(1,Math.round(fs))}px ${FONT}`;setF();
      if(f.k==='PRICE'){while(x.measureText(s).width>FW&&fs>4){fs*=.94;setF()}x.fillText(s,ax,Y)}
      else{const words=s.split(/\s+/),lines=[];let cur='';for(const w of words){const tr=cur?cur+' '+w:w;if(x.measureText(tr).width<=FW||!cur)cur=tr;else{lines.push(cur);cur=w}}if(cur)lines.push(cur);
        const ml=Math.max(1,f.ml||1),out=lines.slice(0,ml);if(lines.length>ml){let l=out[ml-1];while(l.length>1&&x.measureText(l+'…').width>FW)l=l.slice(0,-1);out[ml-1]=l.trim()+'…'}
        out.forEach((l,k)=>{let ll=l;while(ll.length>1&&x.measureText(ll).width>FW)ll=ll.slice(0,-1);x.fillText(ll,ax,Y+k*fs*1.12)})}}}
    if(o.sel===i){x.strokeStyle='#007AFF';x.lineWidth=Math.max(1,dpm/5);x.setLineDash([dpm/1.5,dpm/2]);x.strokeRect(X,Y,FW,FH);x.setLineDash([])}
    else if(o.boxes){x.strokeStyle='rgba(0,122,255,.35)';x.lineWidth=1;x.strokeRect(X+.5,Y+.5,FW-1,FH-1)}});
  if(t.border){x.strokeStyle='#000';x.lineWidth=Math.max(1,dpm/4);x.strokeRect(0,0,W,H)}
  cv.warn=warn;return cv;
}
function calTpl(w,h){return {w,h,border:true,fields:[fl('TEXT',2,2,w-4,4,3,{b:true,txt:'Kalibrasyon '+w+'×'+h+' mm'}),fl('TEXT',2,h/2-2,w-4,4,2.6,{al:'c',txt:'Kenar çizgileri tam görünmeli'})]}}
function mono(cv,dpm,ox,oy){const W=cv.width,H=cv.height,bpr=Math.ceil(W/8),out=new Uint8Array(bpr*H),px=cv.getContext('2d').getImageData(0,0,W,H).data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(px[i]*.3+px[i+1]*.59+px[i+2]*.11<150)out[y*bpr+(x>>3)]|=0x80>>(x&7)}return {bpr,H,out}}
const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
function zpl(groups,pr){const dpm=pr.dpi/25.4;let s='';for(const g of groups){const cv=drawTpl(g.t,g.d,dpm),m=mono(cv);const tot=m.out.length;
  s+=`^XA^CI28^PW${cv.width}^LL${cv.height}^LH${Math.round((pr.ox||0)*dpm)},${Math.round((pr.oy||0)*dpm)}~SD${pr.dark??15}^FO0,0^GFA,${tot},${tot},${m.bpr},${hex(m.out)}^FS^PQ${g.n}^XZ\n`}return s}
function tspl(groups,pr){const dpm=pr.dpi/25.4,enc=new TextEncoder(),parts=[];for(const g of groups){const cv=drawTpl(g.t,g.d,dpm),m=mono(cv),inv=m.out.map(b=>~b&255);
  parts.push(enc.encode(`SIZE ${g.t.w} mm,${g.t.h} mm\r\nGAP ${pr.gap??3} mm,0 mm\r\nDIRECTION 1\r\nREFERENCE ${Math.round((pr.ox||0)*dpm)},${Math.round((pr.oy||0)*dpm)}\r\nDENSITY ${pr.dark??8}\r\nCLS\r\nBITMAP 0,0,${m.bpr},${m.H},0,`),inv,enc.encode(`\r\nPRINT ${g.n},1\r\n`))}
  const n=parts.reduce((a,p)=>a+p.length,0),o=new Uint8Array(n);let k=0;parts.forEach(p=>{o.set(p,k);k+=p.length});return o}
async function saveOk(name,data){if(!DL){toast('Bu görünümde dosya indirme kullanılamıyor.',1);return false}try{await DL.save({filename:name,data});return true}catch(e){toast(e&&e.code==='declined'?'İndirme iptal edildi.':'Dosya kaydedilemedi.',1);return false}}
async function printGroups(groups,pid,start){
  const pr=prns()[pid];if(!pr)return toast('Yazıcı seçin.',1);if(!groups.length)return toast('Basılacak etiket yok.',1);
  const total=groups.reduce((a,g)=>a+g.n,0),stamp=today().replace(/-/g,'');
  if(pr.lang==='zpl')return saveOk('MARIFA_Etiket_'+stamp+'_ZPL.txt',zpl(groups,pr));
  if(pr.lang==='tspl')return saveOk('MARIFA_Etiket_'+stamp+'_TSPL.txt',tspl(groups,pr));
  toast(total+' etiket hazırlanıyor…');
  try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}catch(e){toast('PDF aracı yüklenemedi.',1);return false}
  const {jsPDF}=window.jspdf,dpm=Math.max(8,pr.dpi/25.4);let pdf=null;
  if(pr.type==='a4'){pdf=new jsPDF({unit:'mm',format:'a4'});let slot=Math.max(0,(start||1)-1),cur=null;
    for(const g of groups){const t=g.t,cols=Math.max(1,Math.floor((210-2*(pr.mx||0)+(pr.gx||0))/(t.w+(pr.gx||0)))),rows=Math.max(1,Math.floor((297-2*(pr.my||0)+(pr.gy||0))/(t.h+(pr.gy||0)))),per=cols*rows,img=drawTpl(t,g.d,dpm).toDataURL('image/png');
      if(cur&&cur!==t.w+'x'+t.h){pdf.addPage();slot=0}cur=t.w+'x'+t.h;
      for(let i=0;i<g.n;i++){if(slot>=per){pdf.addPage();slot=0}const c=slot%cols,r=Math.floor(slot/cols);pdf.addImage(img,'PNG',(pr.mx||0)+(pr.ox||0)+c*(t.w+(pr.gx||0)),(pr.my||0)+(pr.oy||0)+r*(t.h+(pr.gy||0)),t.w,t.h);slot++}}}
  else{for(const g of groups){const t=g.t,img=drawTpl(t,g.d,dpm).toDataURL('image/png');for(let i=0;i<g.n;i++){if(!pdf)pdf=new jsPDF({unit:'mm',format:[t.w,t.h],orientation:t.w>=t.h?'landscape':'portrait'});else pdf.addPage([t.w,t.h],t.w>=t.h?'landscape':'portrait');pdf.addImage(img,'PNG',pr.ox||0,pr.oy||0,t.w,t.h)}}}
  return saveOk('MARIFA_Etiket_'+stamp+'.pdf',pdf.output('arraybuffer'));
}

/* ---- Otomatik kuyruk ---- */
async function enqueue(kind,ref,qty,why){if(!(qty>0))return;const ex=vals('labelq').find(j=>j.st==='bekle'&&j.kind===kind&&j.ref===ref);
  if(ex)return put0('labelq',ex.id,{...clone(S.labelq[ex.id]),qty:ex.qty+qty,at:nowISO()});return put0('labelq',rid(),{kind,ref,qty,why:why||'',st:'bekle',at:nowISO(),by:SELLER||''})}
const put0=put;
put=async function(c,id,o){
  const old=S[c]&&S[c][id],ok=await put0(c,id,o);
  if(ok&&MODS().lblq!==false){try{
    if(c==='adj'&&!old&&o.qty>0&&/kabul/i.test(o.why||'')&&!/top|etiketten/i.test(o.why||'')){const p=S.products[o.pid];if(p)await enqueue('urun',o.pid,U(p)==='m'?1:o.qty,'Mal kabul')}
    else if(c==='rolls'&&!old)await enqueue('top',id,1,'Yeni top');
    else if(c==='parca'&&!old)await enqueue('parca',id,1,'Parçaya ayrıldı');
    else if(c==='products'){if(!old&&o.stock0>0)await enqueue('urun',id,U(o)==='m'?1:o.stock0,'Yeni ürün');else if(old&&old.priceK!==o.priceK&&LBL_S().onPrice){const s=calc().st[id]??0;await enqueue('urun',id,U(o)==='m'?1:Math.max(1,s),'Fiyat değişti')}}
  }catch(e){}}
  return ok;
};

/* ---- Etiketler ekranı ---- */
R.etiket='Etiketler';
V.etiket=()=>{
  const sg=UI.seg.lbl2||'q';
  const segs=SEG('lbl2',[['q','Kuyruk'],['t','Şablonlar'],['p','Yazıcılar']],sg);
  if(sg==='t'&&UI.tpl)return designerHTML();
  if(sg==='t'){const T=tpls();return `<div class="bar">${segs}<span class="sp"></span>${ADMIN?'<button class="btn" data-a="tplNew">Yeni şablon</button>':''}</div><div class="grid">${Object.values(T).map(t=>`<button class="card" data-a="tplOpen" data-id="${esc(t.id)}" style="text-align:left;cursor:pointer;color:inherit"><div style="background:var(--fill);border-radius:12px;padding:12px;display:flex;justify-content:center"><canvas data-prev="${esc(t.id)}" style="max-width:100%;height:110px;background:#fff;border-radius:4px;box-shadow:0 1px 4px rgba(0,0,0,.12)"></canvas></div><div class="t" style="font-weight:600;margin-top:10px">${esc(t.name)}</div><div class="muted">${KINDS[t.kind]||''} · ${t.w}×${t.h} mm${LBL_S().def[t.kind]===t.id?' · varsayılan':''}</div></button>`).join('')}</div>`}
  if(sg==='p'){const P=prns();return `<div class="bar">${segs}<span class="sp"></span>${ADMIN?'<button class="btn" data-a="prnEdit">Yazıcı ekle</button>':''}</div><div class="card"><div class="list">${Object.values(P).map(p=>`<button class="row" data-a="prnEdit" data-id="${esc(p.id)}"><div class="m"><div class="t">${esc(p.name)}</div><div class="d">${p.type==='termal'?'Termal, sayfa başına bir etiket':p.type==='a4'?'A4 sayfaya dizilir':'Doğrudan baskı dosyası'} · ${String(p.lang).toUpperCase()} · ${p.dpi} dpi${p.ox||p.oy?' · ofset '+(p.ox||0)+'/'+(p.oy||0)+' mm':''}</div></div>${Object.entries(LBL_S().prn).filter(([,v])=>v===p.id).map(([k])=>B(KINDS[k],'b-blue')).join('')}</button>`).join('')}</div></div>
   <div class="card"><h2>Doğrudan baskı nasıl yapılır?</h2><p class="muted">Tarayıcı bu sayfadan USB yazıcıya doğrudan komut gönderemez. ZPL (Zebra) ya da TSPL (TSC, Xprinter, Godex) yazıcı seçtiğinizde, yazıcının anlayacağı hazır komut dosyası iner. Bu dosyayı yazıcının kendi aracıyla (Zebra Setup Utilities, TSC Console, Xprinter yardımcı programı) “dosya gönder” diyerek basarsınız; Windows'ta paylaşılan yazıcıya <code>copy /b dosya.txt \\\\bilgisayar\\yazıcı</code> da çalışır. Türkçe harfler resim olarak gider, yazıcı fontuna bağlı değildir. İlk kullanımda kalibrasyon sayfası basıp ofseti ayarlayın.</p><button class="btn" data-a="calib">Kalibrasyon sayfası</button></div>`}
  const js=vals('labelq').filter(j=>j.st==='bekle').sort((a,b)=>a.at<b.at?-1:1),done=vals('labelq').filter(j=>j.st==='basildi').sort((a,b)=>b.pat<a.pat?-1:1).slice(0,8),L=LBL_S(),P=prns();
  const total=js.reduce((a,j)=>a+j.qty,0);
  return `<div class="bar">${segs}<span class="sp"></span><button class="btn" data-a="labels">Elle etiket ekle</button></div>
  <div class="card"><h2>Basılmayı bekleyen ${B(total+' etiket',total?'b-warn':'')}</h2>
   ${Object.keys(KINDS).map(k=>{const xs=js.filter(j=>j.kind===k);if(!xs.length)return '';return `<h3 style="font-size:15px;margin:14px 0 2px">${KINDS[k]} · <span class="muted">${esc(tpls()[L.def[k]]?.name||'')} → ${esc(P[L.prn[k]]?.name||'')}</span></h3><div class="list">${xs.map(j=>{const d=lblJob(j);return `<div class="row" style="flex-wrap:wrap"><div class="m"><div class="t">${esc(d?d.name:'Silinmiş kayıt')}</div><div class="d">${esc([d?.var,d?.len,d?.roll?'top '+d.roll:'',j.why,fD(j.at.slice(0,10))].filter(Boolean).join(' · '))}</div></div>${j.ov&&(j.ov.name||j.ov.note||j.ov.priceK!=null)?B('Bu baskıya özel','b-blue'):''}<button class="btn s" data-a="jobEdit" data-id="${esc(j.id)}">Düzenle</button><input data-jq="${esc(j.id)}" inputmode="numeric" style="width:64px" value="${j.qty}" aria-label="Adet"><button class="btn s d" data-a="jobSkip" data-id="${esc(j.id)}" aria-label="Kuyruktan çıkar">×</button></div>`}).join('')}</div>`}).join('')||'<p class="empty">Bekleyen etiket yok. Mal kabul, yeni top, parça ve fiyat değişikliğinde etiketler buraya kendiliğinden düşer.</p>'}
   ${total?`<div class="acts" style="margin-top:14px;align-items:center">${SEG('qm',[['gelen','Gelen adet kadar'],['bir',"Hepsinden 1'er"]],UI.seg.qm||'gelen')}<button class="btn p" data-a="printQ">Hepsini bas (${UI.seg.qm==='bir'?js.length:total})</button>${Object.values(P).some(p=>p.type==='a4')?`<label class="muted" style="display:flex;align-items:center;gap:8px">A4 başlangıç hücresi <input id="qStart" inputmode="numeric" style="width:64px" value="1"></label>`:''}</div>`:''}</div>
  ${ADMIN?`<div class="card"><h2>Varsayılanlar</h2><form id="lblF"><div class="cols">${Object.keys(KINDS).map(k=>`<label class="field"><span>${KINDS[k]} şablonu</span><select name="d_${k}">${Object.values(tpls()).filter(t=>t.kind===k).map(t=>`<option value="${esc(t.id)}" ${L.def[k]===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><label class="field"><span>${KINDS[k]} yazıcısı</span><select name="p_${k}">${Object.values(P).map(p=>`<option value="${esc(p.id)}" ${L.prn[k]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>`).join('')}</div><label class="chk"><input type="checkbox" name="onPrice" ${L.onPrice?'checked':''}> Satış fiyatı değişince raf etiketini kuyruğa ekle</label><button class="btn">Kaydet</button></form></div>`:''}
  ${done.length?`<div class="card"><h2>Son basılanlar</h2><div class="list">${done.map(j=>{const d=lblData(j.kind,j.ref);return `<div class="row"><div class="m"><div class="t">${esc(d?d.name:'—')}</div><div class="d">${KINDS[j.kind]} · ${j.qty} adet · ${fD((j.pat||j.at).slice(0,10))}</div></div><button class="btn s" data-a="jobBack" data-id="${esc(j.id)}">Tekrar kuyruğa al</button></div>`}).join('')}</div></div>`:''}`;
};
const QRJS='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
async function qrReady(){try{await loadScript(QRJS)}catch(e){}}
let qrAsked=false;
function paintPreviews(){if(!window.QRCode&&!qrAsked){qrAsked=true;qrReady().then(()=>{if(window.QRCode)paintPreviews()})}document.querySelectorAll('canvas[data-prev]').forEach(c=>{const t=tpls()[c.dataset.prev];if(!t)return;const d=sampleData(t.kind),cv=drawTpl(t,d,8);c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0)});if($('#dzCv'))paintDesigner()}
function sampleData(kind){
  if(kind==='top'){const r=vals('rolls')[0];if(r&&lblData('top',r.id))return lblData('top',r.id);return {name:'Keten görünümlü fon perdelik',var:'Bej',priceK:18990,perM:true,bc:'2000000000008',shop:SET().name||'MARİFA',roll:'T001',len:'50 m',width:'En 280',comp:'%100 polyester'}}
  if(kind==='parca'){const x=vals('parca')[0];if(x)return lblData('parca',x.id);return {name:'Pamuk saten · Ekru',priceK:12900,bc:'2000000000008',len:'1,2 m',shop:SET().name||'MARİFA'}}
  const p=vals('products')[0];if(p)return lblData('urun',p.id);return {name:'Pamuklu saten nevresim takımı çift kişilik',var:'Gri · Çift kişilik',priceK:149900,bc:'2000000000008',shop:SET().name||'MARİFA',cat:'Ev Tekstili'};
}
new MutationObserver(()=>{if(route()==='etiket')paintPreviews()}).observe($('#view'),{childList:true});

/* ---- Tasarımcı ---- */
function designerHTML(){
  const t=UI.tpl,sel=UI.tsel??-1,f=t.fields[sel],ro=!ADMIN;
  const num=(k,l,v,st)=>`<label class="field"><span>${l}</span><input data-tf="${k}" inputmode="decimal" value="${esc(String(v).replace('.',','))}" ${ro?'disabled':''}></label>`;
  return `<button class="back" data-a="tplClose">‹ Şablonlar</button>
  <div class="two"><div>
   <div class="card"><div class="bar" style="margin-bottom:10px"><input id="tName" data-tn value="${esc(t.name)}" style="flex:1;min-width:160px;font-weight:600" ${ro?'disabled':''} aria-label="Şablon adı"><span class="muted">${KINDS[t.kind]}</span></div>
    <div style="background:var(--fill);border-radius:14px;padding:16px;overflow:auto;display:flex;justify-content:center"><canvas id="dzCv" style="background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15);border-radius:3px;touch-action:none;cursor:${ro?'default':'move'};max-width:100%"></canvas></div>
    <div class="acts" style="margin-top:10px;align-items:center"><span class="muted" id="dzInfo">${f?esc(LFN[f.k])+' · x '+f.x+' · y '+f.y+' mm':'Bir alanı seçmek için üzerine dokunun; sürükleyerek taşıyın.'}</span><span class="sp" style="flex:1"></span>${f&&!ro?['←','↑','↓','→'].map((a,i)=>`<button class="btn s" data-a="nudge" data-v="${['-x','-y','y','x'][i]}" aria-label="Kaydır">${a}</button>`).join(''):''}</div>
    <div class="muted" id="dzWarn" style="color:var(--orange)"></div>
    ${!ro?`<div class="acts" style="margin-top:12px">${['40x20','50x30','60x40','80x50','100x50','70x37'].map(v=>`<button class="btn s" data-a="tsize" data-v="${v}" ${t.w+'x'+t.h===v?'style="background:color-mix(in srgb,var(--blue) 14%,transparent);color:var(--blue)"':''}>${v.replace('x','×')}${v==='70x37'?' A4':''}</button>`).join('')}</div><div class="cols" style="margin-top:12px">${num('w','Etiket eni (mm)',t.w)}${num('h','Etiket boyu (mm)',t.h)}</div><label class="chk"><input type="checkbox" data-tb ${t.border?'checked':''}> Kenar çizgisi</label>`:''}
   </div>
  </div><div>
   ${f?`<div class="card"><h2>${esc(LFN[f.k])}<button class="r btn s" data-a="tsel" data-v="-1">Bitti</button></h2>
     <div class="cols">${num('x','Sol (mm)',f.x)}${num('y','Üst (mm)',f.y)}${num('fw','Genişlik (mm)',f.w)}${num('fh','Yükseklik (mm)',f.h)}</div>
     ${f.k!=='BARCODE'?`<div class="cols">${num('fs','Yazı boyu (pt, 6–24)',Math.round(f.fs/0.3528))}${f.k==='PRICE'?'':num('ml','En çok satır',f.ml||1)}</div>
     <div class="field"><span>Hizalama</span>${SEG('al',[['l','Sol'],['c','Orta'],['r','Sağ']],f.al,1)}</div>
     <label class="chk"><input type="checkbox" data-fb ${f.b?'checked':''} ${ro?'disabled':''}> Kalın</label>
     ${f.k==='TEXT'?`<label class="field"><span>Yazı</span><input data-ft="txt" value="${esc(f.txt||'')}" ${ro?'disabled':''}></label>`:`<div class="cols"><label class="field"><span>Önek</span><input data-ft="pre" value="${esc(f.pre||'')}" ${ro?'disabled':''}></label><label class="field"><span>Sonek</span><input data-ft="suf" value="${esc(f.suf||'')}" ${ro?'disabled':''}></label></div>`}`:'<p class="muted">Barkod çizgileri alana ortalanır; çizgi kalınlığı yazıcının nokta sayısına göre ayarlanır.</p>'}
     ${!ro?`<button class="btn d s" data-a="fDel">Alanı kaldır</button>`:''}</div>`:''}
   <div class="card"><h2>Alanlar</h2><div class="list">${t.fields.map((x,i)=>`<div class="row" style="min-height:48px"><input type="checkbox" data-fon="${i}" ${x.on?'checked':''} ${ro?'disabled':''} aria-label="Göster"><button class="m" data-a="tsel" data-v="${i}" style="background:none;border:0;text-align:left;cursor:pointer;padding:0;font-weight:${i===sel?600:400};color:${i===sel?'var(--blue)':'inherit'}">${esc(LFN[x.k])}${x.k==='TEXT'&&x.txt?' · '+esc(x.txt):''}</button>${!ro?`<button class="btn s" data-a="fUp" data-i="${i}" aria-label="Yukarı">↑</button><button class="btn s" data-a="fDown" data-i="${i}" aria-label="Aşağı">↓</button>`:''}</div>`).join('')}</div>
    ${!ro?`<label class="field" style="margin-top:10px"><span>Alan ekle</span><select id="fAdd"><option value="">Seçin</option>${LF.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label>`:''}</div>
   ${!ro?`<div class="acts"><button class="btn p" data-a="tplSave">Kaydet</button><button class="btn" data-a="tplCopy">Kopyasını oluştur</button><button class="btn" data-a="tplDef">Varsayılan yap</button><button class="btn" data-a="tplTest">Deneme bas</button>${S.ltpl[t.id]?`<button class="btn d" data-a="tplReset">${DEF_TPL[t.id]?'İlk haline döndür':'Sil'}</button>`:''}</div>`:''}
  </div></div>`;
}
let dzScale=1;
function paintDesigner(){const t=UI.tpl,c=$('#dzCv');if(!c||!t)return;const box=c.parentElement.clientWidth-32,dpm=Math.max(4,Math.min(14,box/t.w));dzScale=dpm;const cv=drawTpl(t,sampleData(t.kind),dpm,{grid:true,boxes:true,sel:UI.tsel??-1});c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);const w=$('#dzWarn');if(w)w.textContent=[...new Set(cv.warn)].join(' · ');const f=t.fields[UI.tsel??-1],inf=$('#dzInfo');if(inf&&f)inf.textContent=LFN[f.k]+' · x '+f.x+' · y '+f.y+' mm'}
const snap=v=>Math.round(v*2)/2;
let drag=null;
document.addEventListener('pointerdown',e=>{const c=e.target.closest&&e.target.closest('#dzCv');if(!c||!ADMIN)return;const r=c.getBoundingClientRect(),k=c.width/r.width,mx=(e.clientX-r.left)*k/dzScale,my=(e.clientY-r.top)*k/dzScale,t=UI.tpl;
  let hit=-1;for(let i=t.fields.length-1;i>=0;i--){const f=t.fields[i];if(f.on&&mx>=f.x&&mx<=f.x+f.w&&my>=f.y&&my<=f.y+f.h){hit=i;break}}
  if(hit!==UI.tsel){UI.tsel=hit;render()}if(hit<0)return;const c2=$('#dzCv');c2.setPointerCapture(e.pointerId);drag={id:e.pointerId,sx:mx,sy:my,fx:t.fields[hit].x,fy:t.fields[hit].y,k}});
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const c=$('#dzCv');if(!c)return;const r=c.getBoundingClientRect(),mx=(e.clientX-r.left)*drag.k/dzScale,my=(e.clientY-r.top)*drag.k/dzScale,t=UI.tpl,f=t.fields[UI.tsel];if(!f)return;
  f.x=Math.max(0,Math.min(t.w-1,snap(drag.fx+mx-drag.sx)));f.y=Math.max(0,Math.min(t.h-1,snap(drag.fy+my-drag.sy)));paintDesigner()});
document.addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.id){drag=null;render()}});
document.addEventListener('input',e=>{const t=e.target;if(!UI.tpl||route()!=='etiket')return;const T=UI.tpl,f=T.fields[UI.tsel??-1];const n=v=>{const x=parseFloat(String(v).replace(',','.'));return Number.isFinite(x)?x:null};
  if(t.dataset.tf){const v=n(t.value);if(v==null)return;const k=t.dataset.tf;if(k==='w'||k==='h'){if(v>=10&&v<=200)T[k]=v}else if(f){if(k==='fw')f.w=v;else if(k==='fh')f.h=v;else if(k==='ml')f.ml=Math.max(1,Math.round(v));else if(k==='fs')f.fs=Math.max(6,Math.min(24,v))*0.3528;else f[k]=v}paintDesigner();return}
  if(t.dataset.ft!=null&&f){f[t.dataset.ft]=t.value;paintDesigner();return}
  if(t.dataset.tn!=null){T.name=t.value;return}
  if(t.id==='fAdd'&&t.value){T.fields.push(fl(t.value,2,2,Math.min(30,T.w-4),5,3,t.value==='TEXT'?{txt:'Yazı'}:{}));UI.tsel=T.fields.length-1;render()}});
document.addEventListener('change',e=>{const t=e.target;
  if(UI.tpl&&route()==='etiket'){const T=UI.tpl,f=T.fields[UI.tsel??-1];if(t.dataset.fon!=null){T.fields[+t.dataset.fon].on=t.checked;paintDesigner();return}if(t.dataset.fb!=null&&f){f.b=t.checked;paintDesigner();return}if(t.dataset.tb!=null){T.border=t.checked;paintDesigner();return}if(t.id==='fAdd')return}
  if(t.dataset.jq){const j=S.labelq[t.dataset.jq],q=parseInt(t.value);if(j&&q>0&&q!==j.qty)put('labelq',j.id,{...clone(j),qty:Math.min(999,q)})}});
document.addEventListener('submit',e=>{if(e.target.id!=='lblF')return;e.preventDefault();const f=Object.fromEntries(new FormData(e.target));const L=LBL_S();
  const o={...clone(SET()),lbl:{def:Object.fromEntries(Object.keys(KINDS).map(k=>[k,f['d_'+k]||L.def[k]])),prn:Object.fromEntries(Object.keys(KINDS).map(k=>[k,f['p_'+k]||L.prn[k]])),onPrice:!!f.onPrice}};
  put('settings','main',o).then(ok=>ok&&toast('Varsayılanlar kaydedildi'))});

/* ---- Elle etiket ---- */
function labelSheet2(){
  const ps=vals('products').sort((a,b)=>a.name.localeCompare(b.name,'tr')),rs=vals('rolls').filter(r=>r.st!=='bitti'),xs=vals('parca').filter(x=>x.st==='stok');
  const row=(k,id,name,sub)=>`<div class="row"><div class="m"><div class="t">${esc(name)}</div><div class="d">${esc(sub)}</div></div><input name="${k}_${esc(id)}" inputmode="numeric" style="width:72px" placeholder="0" aria-label="${esc(name)} etiket adedi"></div>`;
  sheet('Etikete ekle',`<p class="muted">Adet girdiğiniz kayıtlar etiket kuyruğuna eklenir; oradan tek seferde basılır.</p>${SRCH('pcq','','Ara')}<div class="list" id="pcl">${ps.map(p=>row('urun',p.id,p.name,[pvar(p),p.bc].filter(Boolean).join(' · '))).join('')}${rs.map(r=>row('top',r.id,'Top '+r.no+' · '+(S.products[r.pid]?.name||''),'kalan '+fq(rollRem(r),'m'))).join('')}${xs.map(x=>row('parca',x.id,'Parça · '+x.name,fq(x.cm,'m'))).join('')}</div>`,'Kuyruğa ekle',async f=>{
    let n=0;for(const [k,v] of Object.entries(f)){const q=parseInt(v)||0;if(q>0){const i=k.indexOf('_');await enqueue(k.slice(0,i),k.slice(i+1),q,'Elle');n+=q}}
    if(!n)return toast('En az bir adet girin.',1);toast(n+' etiket kuyruğa eklendi');if(route()!=='etiket')location.hash='etiket';return true});
  pickList=q=>{const L=$('#pcl');L.querySelectorAll('.row').forEach(r=>{r.hidden=!match(q,r.textContent)});return L.innerHTML};
}
function prnSheet(id){
  const p=id?prns()[id]:{name:'',type:'termal',lang:'pdf',dpi:203,ox:0,oy:0,gap:3,dark:15},ro=!ADMIN;
  const n=(k,l,v)=>`<label class="field"><span>${l}</span><input name="${k}" inputmode="decimal" value="${esc(String(v??'').replace('.',','))}" ${ro?'disabled':''}></label>`;
  sheet(id?p.name:'Yazıcı ekle',`<label class="field"><span>Ad</span><input name="name" value="${esc(p.name)}" required ${ro?'disabled':''}></label>
   <div class="cols"><label class="field"><span>Tür</span><select name="type" ${ro?'disabled':''}>${[['termal','Termal (her etiket ayrı sayfa)'],['a4','A4 etiket kâğıdı'],['dogrudan','Doğrudan baskı dosyası']].map(([v,l])=>`<option value="${v}" ${p.type===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="field"><span>Dil</span><select name="lang" ${ro?'disabled':''}>${[['pdf','PDF'],['zpl','ZPL (Zebra)'],['tspl','TSPL (TSC, Xprinter, Godex)']].map(([v,l])=>`<option value="${v}" ${p.lang===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="field"><span>Çözünürlük</span><select name="dpi" ${ro?'disabled':''}>${[203,300].map(v=>`<option ${+p.dpi===v?'selected':''}>${v}</option>`).join('')}</select></label></div>
   <div class="cols">${n('ox','Yatay ofset (mm)',p.ox||0)}${n('oy','Dikey ofset (mm)',p.oy||0)}${n('gap','Etiket arası boşluk (mm)',p.gap??3)}${n('dark','Koyuluk',p.dark??(p.lang==='tspl'?8:15))}</div>
   <div class="cols">${n('mx','A4 sol kenar (mm)',p.mx||0)}${n('my','A4 üst kenar (mm)',p.my||0)}${n('gx','A4 yatay aralık (mm)',p.gx||0)}${n('gy','A4 dikey aralık (mm)',p.gy||0)}</div>
   <p class="muted">Termal yazıcıda PDF'i “gerçek boyut / %100” ile basın. Kaymayı ofsetle düzeltin; kalibrasyon sayfası Yazıcılar sekmesinde.</p>
   ${id&&S.printers[id]&&!ro?`<button type="button" class="btn d" data-a="prnDel" data-id="${esc(id)}">${DEF_PRN[id]?'İlk haline döndür':'Sil'}</button>`:''}`,ro?null:'Kaydet',async f=>{
    const x=v=>{const y=parseFloat(String(v||'0').replace(',','.'));return Number.isFinite(y)?y:0};if(!f.name.trim())return toast('Ad gerekli.',1);
    await put('printers',id||rid(),{name:f.name.trim(),type:f.type,lang:f.type==='dogrudan'?(f.lang==='pdf'?'zpl':f.lang):'pdf',dpi:+f.dpi||203,ox:x(f.ox),oy:x(f.oy),gap:x(f.gap),dark:x(f.dark),mx:x(f.mx),my:x(f.my),gx:x(f.gx),gy:x(f.gy)});toast('Yazıcı kaydedildi');return true});
}

/* ---- Özet kartı ve ürünler düğmesi ---- */
const ozet2=V.ozet;
V.ozet=()=>{const n=vals('labelq').filter(j=>j.st==='bekle').reduce((a,j)=>a+j.qty,0);const h=ozet2();return n?`<a class="card" href="#etiket" style="display:flex;align-items:center;gap:12px;color:inherit;margin-bottom:16px"><div class="m" style="flex:1"><div class="t" style="font-weight:600">Basılmayı bekleyen ${n} etiket</div><div class="muted">Yeni gelen ürünler, toplar ve fiyatı değişenler</div></div><span class="btn s p">Etiketlere git</span></a>`+h:h};
const urun1=V.urunler;V.urunler=()=>urun1().replace('<button class="btn" data-a="labels">Etiket bas</button>',`<a class="btn" href="#etiket">Etiketler${(()=>{const n=vals('labelq').filter(j=>j.st==='bekle').reduce((a,j)=>a+j.qty,0);return n?' ('+n+')':''})()}</a>`);

Object.assign(A,{
  labels:labelSheet2,
  printQ:async()=>{const L=LBL_S(),T=tpls(),js=vals('labelq').filter(j=>j.st==='bekle');const byP={};
    const one=UI.seg.qm==='bir';for(const j of js){const d=lblJob(j);if(!d)continue;const pid=L.prn[j.kind];(byP[pid]=byP[pid]||[]).push({j,g:{t:T[L.def[j.kind]]||T[Object.keys(DEF_TPL).find(k=>DEF_TPL[k].kind===j.kind)],d,n:one?1:j.qty}})}
    const st=parseInt($('#qStart')?.value)||1;await qrReady();
    for(const [pid,arr] of Object.entries(byP)){const ok=await printGroups(arr.map(x=>x.g),pid,st);if(ok&&(await ask('Etiket dosyası hazır. Bastıktan sonra kontrol edin: baskı başarılı oldu mu?','Evet, basıldı'))){for(const x of arr)await put('labelq',x.j.id,{...clone(S.labelq[x.j.id]),st:'basildi',pat:nowISO()});toast(arr.reduce((a,x)=>a+x.g.n,0)+' etiket basıldı olarak işaretlendi')}}},
  jobEdit:b=>{const j=S.labelq[b.dataset.id],d0=lblData(j.kind,j.ref)||{},o=j.ov||{};
    sheet('Bu baskıya özel',`<p class="muted">Yalnızca bu etiket için geçerlidir; ürün kartı değişmez.</p><label class="field"><span>Başlık</span><input name="name" value="${esc(o.name||'')}" placeholder="${esc(d0.name||'')}"></label><label class="field"><span>Alt not</span><input name="note" value="${esc(o.note||'')}" placeholder="${esc(d0.note||'örn. %100 Pamuk, Yerli üretim')}"></label><div class="cols"><label class="field"><span>Fiyat (₺)</span><input name="price" inputmode="decimal" value="${o.priceK!=null?esc(nf.format(o.priceK/100)):''}" placeholder="${esc(d0.priceK!=null?nf.format(d0.priceK/100):'')}"></label><label class="field"><span>Kopya</span><input name="qty" inputmode="numeric" value="${j.qty}"></label></div>`,'Kaydet',async f=>{
      const pk=f.price.trim()?parseTL(f.price):null;if(pk!=null&&!(pk>=0))return toast('Fiyatı kontrol edin.',1);
      await put('labelq',j.id,{...clone(j),qty:Math.max(1,Math.min(999,parseInt(f.qty)||j.qty)),ov:{name:f.name.trim(),note:f.note.trim(),priceK:pk}});return true})},
  jobSkip:b=>{const j=S.labelq[b.dataset.id];put('labelq',j.id,{...clone(j),st:'atla'})},
  jobBack:b=>{const j=S.labelq[b.dataset.id];put('labelq',j.id,{...clone(j),st:'bekle',at:nowISO()})},
  tplOpen:b=>{UI.tpl=tpls()[b.dataset.id];UI.tsel=-1;render();window.scrollTo(0,0)},
  tplClose:()=>{UI.tpl=null;render()},
  tplNew:()=>sheet('Yeni şablon',`<label class="field"><span>Ad</span><input name="n" required></label><div class="cols"><label class="field"><span>Tür</span><select name="k">${Object.entries(KINDS).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label><label class="field"><span>En (mm)</span><input name="w" inputmode="decimal" value="50"></label><label class="field"><span>Boy (mm)</span><input name="h" inputmode="decimal" value="30"></label></div>`,'Oluştur',f=>{const w=parseFloat(String(f.w).replace(',','.'))||50,h=parseFloat(String(f.h).replace(',','.'))||30,base=clone(DEF_TPL[f.k==='top'?'top80':f.k==='parca'?'parca50':'urun50']);const sx=w/base.w,sy=h/base.h;
    base.fields.forEach(x=>{x.x=snap(x.x*sx);x.y=snap(x.y*sy);x.w=snap(x.w*sx);x.h=snap(x.h*sy);x.fs=Math.round(x.fs*Math.min(sx,sy)*10)/10});UI.tpl={...base,id:'t-'+rid(),name:f.n.trim()||'Yeni şablon',kind:f.k,w,h};UI.tsel=-1;UI.seg.lbl2='t';closeSheet();render();return false}),
  tsel:b=>{UI.tsel=+b.dataset.v;render()},
  nudge:b=>{const f=UI.tpl.fields[UI.tsel];const v=b.dataset.v,d=v[0]==='-'?-.5:.5,k=v.slice(-1);f[k]=Math.max(0,snap(f[k]+d));paintDesigner()},
  fDel:()=>{UI.tpl.fields.splice(UI.tsel,1);UI.tsel=-1;render()},
  tplSave:async()=>{const t=clone(UI.tpl),id=t.id;delete t.id;delete t.def;if(await put('ltpl',id,t))toast('Şablon kaydedildi')},
  tplCopy:()=>{const t=clone(UI.tpl);t.id='t-'+rid();t.name=t.name+' (kopya)';UI.tpl=t;toast('Kopya oluşturuldu; kaydetmeyi unutmayın');render()},
  tplDef:async()=>{const t=UI.tpl;if(!S.ltpl[t.id]&&!DEF_TPL[t.id]){const c=clone(t);delete c.id;delete c.def;await put('ltpl',t.id,c)}const L=LBL_S();await put('settings','main',{...clone(SET()),lbl:{...L,def:{...L.def,[t.kind]:t.id}}});toast(KINDS[t.kind]+' için varsayılan yapıldı')},
  tplReset:async()=>{if(!(await ask(DEF_TPL[UI.tpl.id]?'Şablon ilk haline dönsün mü?':'Şablon silinsin mi?','Evet',1)))return;await del('ltpl',UI.tpl.id);UI.tpl=DEF_TPL[UI.tpl.id]?tpls()[UI.tpl.id]:null;render()},
  tplTest:async()=>{await qrReady();const t=UI.tpl,pid=LBL_S().prn[t.kind];await printGroups([{t,d:sampleData(t.kind),n:1}],pid,1)},
  prnEdit:b=>prnSheet(b.dataset.id||null),
  prnDel:async b=>{await del('printers',b.dataset.id);closeSheet()},
  calib:()=>{const P=prns();sheet('Kalibrasyon sayfası',`<p class="muted">Etiket ölçüsünde kenar çizgili bir sayfa basar. Çizgiler kesik çıkarsa yazıcının ofsetini o yönde ayarlayın.</p><div class="cols"><label class="field"><span>Yazıcı</span><select name="p">${Object.values(P).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label><label class="field"><span>En (mm)</span><input name="w" inputmode="decimal" value="40"></label><label class="field"><span>Boy (mm)</span><input name="h" inputmode="decimal" value="30"></label></div>`,'Oluştur',async f=>{const w=parseFloat(String(f.w).replace(',','.'))||40,h=parseFloat(String(f.h).replace(',','.'))||30;await printGroups([{t:calTpl(w,h),d:{},n:1}],f.p,1);return false})},
  tsize:b=>{const [w,h]=b.dataset.v.split('x').map(Number),t=UI.tpl,sx=w/t.w,sy=h/t.h;t.fields.forEach(x=>{x.x=snap(x.x*sx);x.y=snap(x.y*sy);x.w=snap(x.w*sx);x.h=snap(x.h*sy);x.fs=Math.round(x.fs*Math.min(sx,sy)*100)/100});t.w=w;t.h=h;render()},
  fUp:b=>{const i=+b.dataset.i,F=UI.tpl.fields;if(i>0){[F[i-1],F[i]]=[F[i],F[i-1]];if(UI.tsel===i)UI.tsel=i-1;render()}},
  fDown:b=>{const i=+b.dataset.i,F=UI.tpl.fields;if(i<F.length-1){[F[i+1],F[i]]=[F[i],F[i+1]];if(UI.tsel===i)UI.tsel=i+1;render()}}
});
const more1=A.more;A.more=()=>{more1();const l=$('#shB .list');if(l)l.insertAdjacentHTML('beforeend','<a class="row" href="#etiket" style="color:inherit"><div class="m"><div class="t">Etiketler ve yazıcılar</div></div><span style="color:var(--sub)">›</span></a>')};
window.addEventListener('hashchange',()=>{if(route()!=='etiket'){UI.tpl=null}});

function deepLink(){const h=location.hash.slice(1);if(!h.startsWith('bc-')||!loaded())return;const c=h.slice(3);location.hash='urunler';setTimeout(()=>scanCode(c),50)}
window.addEventListener('hashchange',deepLink);new MutationObserver(deepLink).observe($('#view'),{childList:true});
const scanCode0=scanCode;scanCode=function(c){const m=String(c).match(/#bc-(\d+)/);return scanCode0(m?m[1]:c)};
