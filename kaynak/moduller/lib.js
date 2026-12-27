const p2=n=>String(n).padStart(2,'0');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);const x=new Date(y,m-1,d+n);return x.getFullYear()+'-'+p2(x.getMonth()+1)+'-'+p2(x.getDate())};
const fD=s=>s?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'';
const nf=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const TL=k=>nf.format((k||0)/100)+' ₺';
/** data:/blob: adresini ağa çıkmadan Blob'a çevirir (claude.ai sayfası ve iPhone'da fetch(data:) içerik güvenliğine takılıp "Load failed" verir) */
async function urlBlob(u){u=String(u||'');const m=u.match(/^data:([^;,]*)(;base64)?,(.*)$/s);if(m){const t=m[2]?atob(m[3]):decodeURIComponent(m[3]),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i)&255;return new Blob([a],{type:m[1]||'application/octet-stream'})}return (await fetch(u)).blob()}
function parseTL(s){
  s=String(s??'').replace(/[₺\s]/g,'');if(!s)return 0;
  if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
  else if((s.match(/\./g)||[]).length>1||/^\d{1,3}\.\d{3}$/.test(s))s=s.replace(/\./g,'');
  const v=Number(s);return Number.isFinite(v)?Math.round(v*100):NaN;
}
function addMonths(ds,n,anchor){
  const [y,m]=ds.split('-').map(Number);let mm=m-1+n;const yy=y+Math.floor(mm/12);mm=((mm%12)+12)%12;
  const dim=new Date(yy,mm+1,0).getDate();return yy+'-'+p2(mm+1)+'-'+p2(Math.min(anchor,dim));
}
// Taksit motoru: yalnızca tamsayı kuruş. Kalan kuruş ilk taksite eklenir.
function plan(totalK,downK,n,rateBps,first){
  const financed=totalK-downK,sur=Math.round(financed*rateBps/10000),grand=financed+sur;
  const base=Math.floor(grand/n),rem=grand-base*n,anchor=+first.slice(8,10);
  const inst=[];for(let i=0;i<n;i++)inst.push({no:i+1,due:addMonths(first,i,anchor),amt:base+(i===0?rem:0),paid:0});
  if(inst.reduce((a,i)=>a+i.amt,0)!==grand)throw new Error('Taksit toplamı tutmuyor');
  return {financed,sur,grand,inst};
}
// Ödemeyi vadesi en eski taksitten başlayarak dağıtır
function allocate(inst,amt){
  const xs=inst.map((i,k)=>({i,k})).filter(o=>!o.i.off&&o.i.paid<o.i.amt).sort((a,b)=>a.i.due<b.i.due?-1:a.i.due>b.i.due?1:a.k-b.k);
  let left=amt;for(const {i} of xs){if(!left)break;const x=Math.min(left,i.amt-i.paid);i.paid+=x;left-=x}
  return left;
}
// İade mahsubu: alacak önce en son vadeden geriye doğru ödenmemiş kısımdan düşülür, artan nakit iade
function offset(inst,credit){
  for(let k=inst.length-1;k>=0&&credit>0;k--){const i=inst[k];const x=Math.min(credit,i.amt-i.paid);if(x>0){i.amt-=x;credit-=x;if(i.amt===0&&i.paid===0)i.off=true}}
  return credit;
}
// EAN-13
function eanCheck(d12){let s=0;for(let i=0;i<12;i++)s+=(+d12[i])*(i%2?3:1);return (10-s%10)%10}
const eanOk=c=>/^\d{13}$/.test(c)&&eanCheck(c)===+c[12];
const EL=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const ER=EL.map(s=>[...s].map(b=>b==='1'?'0':'1').join('')),EG=ER.map(s=>[...s].reverse().join(''));
const EP=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function eanBits(c){let b='101';const p=EP[+c[0]];for(let i=1;i<7;i++)b+=(p[i-1]==='L'?EL:EG)[+c[i]];b+='01010';for(let i=7;i<13;i++)b+=ER[+c[i]];return b+'101'}
// XLSX (ZIP, sıkıştırmasız)
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRCT[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zipParts(files){
  const enc=new TextEncoder(),parts=[],cent=[];let off=0;
  for(const f of files){
    const nm=enc.encode(f.name),d=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(d);
    const h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);
    h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(h.buffer),nm,d);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);
    c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cent.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+d.length;
  }
  const csz=cent.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,csz,true);e.setUint32(16,off,true);
  return [...parts,...cent,new Uint8Array(e.buffer)];
}
const colL=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
const xSerial=s=>(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))-Date.UTC(1899,11,30))/864e5;
// cols: [{h, w, t:'s'|'m'|'d'|'n'}], rows: dizi dizisi. Para kuruş olarak gelir.
function xlsxParts(sheet,cols,rows){
  const n=rows.length,last=colL(cols.length-1);
  const cell=(v,t,r,c)=>{const ref=colL(c)+r;
    if(v===''||v==null)return '';
    if(t==='m')return `<c r="${ref}" s="2"><v>${(v/100).toFixed(2)}</v></c>`;
    if(t==='d')return /^\d{4}-\d\d-\d\d/.test(v)?`<c r="${ref}" s="3"><v>${xSerial(v)}</v></c>`:'';
    if(t==='n')return `<c r="${ref}"><v>${+v}</v></c>`;
    const s=String(v);
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(s)}</t></is></c>`};
  let x=`<row r="1">${cols.map((c,i)=>`<c r="${colL(i)}1" t="inlineStr" s="1"><is><t>${esc(c.h)}</t></is></c>`).join('')}</row>`;
  rows.forEach((row,k)=>{x+=`<row r="${k+2}">${row.map((v,i)=>cell(v,cols[i].t,k+2,i)).join('')}</row>`});
  if(n&&cols.some(c=>c.t==='m')){const r=n+2;x+=`<row r="${r}"><c r="A${r}" t="inlineStr" s="5"><is><t>Toplam</t></is></c>${cols.map((c,i)=>c.t==='m'&&i>0?`<c r="${colL(i)}${r}" s="4"><f>SUM(${colL(i)}2:${colL(i)}${n+1})</f></c>`:'').join('')}</row>`}
  const ws=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c.w||14}" customWidth="1"/>`).join('')}</cols><sheetData>${x}</sheetData><autoFilter ref="A1:${last}${n+1}"/></worksheet>`;
  const st=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00 &quot;₺&quot;"/><numFmt numFmtId="165" formatCode="dd.mm.yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`;
  const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zipParts([
    {name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
    {name:'_rels/.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="${esc(sheet.slice(0,31))}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${esc(sheet.slice(0,31))}'!$A$1:$${last}$${n+1}</definedName></definedNames></workbook>`},
    {name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml',data:st},
    {name:'xl/worksheets/sheet1.xml',data:ws}
  ]);
}
// Birimler: adet = 1, metre = santimetre tamsayı
const amt=(priceK,q,u)=>u==='m'?Math.round(priceK*q/100):priceK*q;
const fq=(q,u)=>u==='m'?nf.format((q||0)/100).replace(/,00$/,'')+' m':(q||0)+' adet';
function parseQ(s,u){s=String(s??'').trim().replace('−','-');if(!s)return 0;if(u==='m'){const v=Number(s.replace(/\./g,'').replace(',','.'));return Number.isFinite(v)?Math.round(v*100):NaN}const v=parseInt(s,10);return Number.isFinite(v)?v:NaN}
// Fiyat sonu kuralı: '90' | '99' | '00' | '5'
function roundEnd(k,rule){k=Math.ceil(k);if(rule==='00')return Math.ceil(k/100)*100;if(rule==='5')return Math.ceil(k/500)*500;const e=rule==='99'?99:90;let v=Math.floor(k/100)*100+e;if(v<k)v+=100;return v}
const suggestPrice=(costK,pct,rule)=>pct>=100?0:roundEnd(costK*100/(100-pct),rule);
const marginPct=(p,c)=>p>0?Math.round((p-c)*1000/p)/10:0;
// Perde metrajı (cm). opt: {ust, etek, yan, dikis}
function curtainCalc(w,o){
  const W=+w.w||0,H=+w.h||0,r=+w.ratio||1,fw=+w.fw||0,rep=+w.rep||0,warn=[];
  let cut=H+o.ust+o.etek,panels=1,fab=0,mode;
  if(w.type==='Stor'){mode='stor';panels=fw?Math.max(1,Math.ceil(W/fw)):1;fab=panels*cut}
  else if(w.type==='Tül'||fw>=250){mode='genis';fab=Math.round(W*r+2*o.yan);if(fw&&cut>fw)warn.push('Kesim boyu ('+cut+' cm) kumaş eninden ('+fw+' cm) büyük')}
  else{mode='panel';const net=fw-o.dikis;panels=net>0?Math.ceil((W*r+2*o.yan)/net):0;if(rep>0)cut=Math.ceil(cut/rep)*rep;fab=panels*cut}
  const hooks=w.type==='Stor'?0:Math.ceil(W*r/10)+1;
  return {mode,fab,panels,cut,hooks,rail:W?W+10:0,warn};
}
// 240 cm en ev tekstili metraj motoru. o: {fw, pay, kapak, lastik, cekme}
function txCalc(p,o,qty,all){
  qty=Math.max(1,qty||1);const fw=o.fw,warn=[];let len=0,note='';
  const W=+p.w||0,L=+p.l||0,H=+p.h||0;
  const fit=(a,b,q)=>{const r=[];if(a<=fw){const n=Math.floor(fw/a);r.push({len:Math.ceil(q/n)*b,n,a,b})}if(b<=fw){const n=Math.floor(fw/b);r.push({len:Math.ceil(q/n)*a,n,a:b,b:a})}return r.sort((x,y)=>x.len-y.len)[0]};
  if(p.type==='zarf'){const w=W+2*H;len=qty*(2*w+o.pay);note=`2 × ${w} + ${o.pay}`;if(L+o.pay>fw)warn.push(L>=fw?'Boy kumaş enine eşit ya da büyük; dikiş payı kalmıyor':'Boy + dikiş payı kumaş enini aşıyor')}
  else if(p.type==='duz'){const c=[];if(W<=fw)c.push(L+o.pay);if(L<=fw)c.push(W+o.pay);if(c.length){len=qty*Math.min(...c);note='en kısa kesim yönü'}else{len=qty*(L+o.pay);warn.push('Kumaş enine sığmıyor: ek ya da daha geniş kumaş gerekir')}}
  else if(p.type==='lastik'){const a=W+2*H+2*o.lastik,b=L+2*H+2*o.lastik,f=fit(a,b,qty);if(f){len=f.len;note=`parça ${a} × ${b}${f.n>1?', yan yana '+f.n:''}`}else{len=qty*b;warn.push(`Parça ${a} × ${b} cm kumaş enine sığmıyor: ek ya da 280 en gerekir`)}}
  else if(p.type==='yastik'){const v=+p.v||0,a=2*(W+2*v)+(p.kapak===false?0:o.kapak)+o.pay,b=L+2*v+o.pay,f=fit(a,b,qty);if(f){len=f.len;note=`parça ${a} × ${b}, yan yana ${f.n}`}else{len=qty*b;warn.push('Yastık parçası kumaş enine sığmıyor')}}
  else if(p.type==='takim'){const parts=(p.comps||[]).map(c=>{const cp=all&&all[c.id];return cp?{name:cp.name,...txCalc(cp,o,c.q||1,all)}:null}).filter(Boolean);len=qty*parts.reduce((a,x)=>a+x.raw,0);parts.forEach(x=>x.warn.forEach(w=>warn.push(x.name+': '+w)));note=parts.map(x=>x.name+' '+x.raw).join(' + ')}
  const raw=len,cm=o.cekme?Math.ceil(len*(1+o.cekme/100)):len;
  return {raw,cm,note,warn};
}
const TXP=[
 ['nv-bebek','Nevresim','Bebek nevresim','zarf',100,150,0,205],['nv-cocuk','Nevresim','Çocuk nevresim','zarf',120,150,0,245],['nv-dar','Nevresim','Tek kişilik dar','zarf',140,200,0,285],['nv-tek','Nevresim','Tek kişilik standart','zarf',160,220,0,325],['nv-15','Nevresim','1,5 kişilik','zarf',180,220,0,365],['nv-cift','Nevresim','Çift kişilik','zarf',200,220,0,405],['nv-king','Nevresim','King size','zarf',240,220,0,485],['nv-battal','Nevresim','Battal boy','zarf',260,240,0,525],
 ['dc-bebek','Düz çarşaf','Bebek düz çarşaf','duz',120,180,0,185],['dc-tek1','Düz çarşaf','Tek kişilik 160×240','duz',160,240,0,165],['dc-tek2','Düz çarşaf','Tek kişilik 180×260','duz',180,260,0,265],['dc-cift','Düz çarşaf','Çift kişilik düz çarşaf','duz',240,260,0,265],['dc-king','Düz çarşaf','King / battal düz çarşaf','duz',260,280,0,285],
 ['lc-besik1','Lastikli çarşaf','Beşik 60×120','lastik',60,120,15,165],['lc-besik2','Lastikli çarşaf','Bebek 70×140','lastik',70,140,15,185],['lc-tek','Lastikli çarşaf','Tek kişilik 90×190','lastik',90,190,25,260],['lc-tekuz','Lastikli çarşaf','Tek kişilik uzun 100×200','lastik',100,200,25,270],['lc-15','Lastikli çarşaf','1,5 kişilik 120×200','lastik',120,200,25,270],['lc-ciftdar','Lastikli çarşaf','Çift kişilik dar 140×190','lastik',140,190,25,260],['lc-cift','Lastikli çarşaf','Çift kişilik 160×200','lastik',160,200,25,270],['lc-king1','Lastikli çarşaf','King 180×200','lastik',180,200,25,270],['lc-king2','Lastikli çarşaf','Battal 200×200','lastik',200,200,25,270],
 ['yk-bebek','Yastık kılıfı','Bebek yastık kılıfı','yastik',35,45,0,45],['yk-std','Yastık kılıfı','Standart yastık kılıfı','yastik',50,70,0,55],['yk-volan','Yastık kılıfı','Volanlı / Oxford','yastik',50,70,0,65,{v:5}],
 ['tk-bebek','Takım','Bebek takımı','takim',0,0,0,435,{comps:[{id:'nv-bebek'},{id:'dc-bebek'},{id:'yk-bebek'}]}],['tk-tekduz','Takım','Tek kişilik takım (düz çarşaf)','takim',0,0,0,645,{comps:[{id:'nv-tek'},{id:'dc-tek2'},{id:'yk-std'}]}],['tk-teklas','Takım','Tek kişilik takım (lastikli)','takim',0,0,0,650,{comps:[{id:'nv-tek'},{id:'lc-tekuz'},{id:'yk-std'}]}],['tk-ciftduz','Takım','Çift kişilik takım (düz çarşaf)','takim',0,0,0,725,{comps:[{id:'nv-cift'},{id:'dc-cift'},{id:'yk-std',q:2}]}],['tk-ciftlas','Takım','Çift kişilik takım (lastikli)','takim',0,0,0,730,{comps:[{id:'nv-cift'},{id:'lc-cift'},{id:'yk-std',q:2}]}],['tk-king','Takım','King size takım','takim',0,0,0,825,{comps:[{id:'nv-king'},{id:'dc-king'},{id:'yk-std',q:2}]}],
 ['dy-tek1','Döşek yüzü','Tek kişilik 100×200','zarf',100,200,0,205],['dy-tek2','Döşek yüzü','Tek kişilik 120×200','zarf',120,200,0,245],['dy-c1','Döşek yüzü','Çift kişilik 135×200','zarf',135,200,0,275],['dy-c2','Döşek yüzü','Çift kişilik 150×200','zarf',150,200,0,305],['dy-c3','Döşek yüzü','Çift kişilik 160×200','zarf',160,200,0,325],
 ['dm-tek1','Döşek mitili','Tek kişilik 100×200','zarf',100,200,0,205],['dm-tek2','Döşek mitili','Tek kişilik 120×210','zarf',120,210,0,245],['dm-c1','Döşek mitili','Çift kişilik 140×200','zarf',140,200,0,285],['dm-c2','Döşek mitili','Çift kişilik 150×200','zarf',150,200,0,305],['dm-c3','Döşek mitili','Çift kişilik 160×210','zarf',160,210,0,325],
 ['ym-t1','Yorgan mitili','Tek kişilik 155×215','zarf',155,215,0,315],['ym-t2','Yorgan mitili','Tek kişilik 160×220','zarf',160,220,0,325],['ym-t3','Yorgan mitili','Tek kişilik 170×230','zarf',170,230,0,345],['ym-c1','Yorgan mitili','Çift kişilik 195×215','zarf',195,215,0,395],['ym-c2','Yorgan mitili','Çift kişilik 200×220','zarf',200,220,0,405],['ym-c3','Yorgan mitili','Çift kişilik 210×235','zarf',210,235,0,425],
 ['ytm-std','Yastık mitili','Standart 50×70','yastik',50,70,0,55,{kapak:false}],['ytm-buyuk','Yastık mitili','Büyük 55×75','yastik',55,75,0,60,{kapak:false}],['ytm-bebek','Yastık mitili','Bebek 35×45','yastik',35,45,0,40,{kapak:false}]
].map(([id,cat,name,type,w,l,h,tbl,x])=>({id,cat,name,type,w,l,h,tbl,...(x||{})}));
// Dikim reçetesi gerçek maliyet: kumaş + yardımcı malzeme + işçilik (kuruş)
function recipeCost(fabCm,fabCostK,rec,accs){
  const fab=Math.round(fabCm*(fabCostK||0)/100);let acc=0;
  for(const it of (rec&&rec.items)||[]){const a=accs[it.acc];if(a)acc+=a.unit==='metre'?Math.round(a.costK*it.q/100):a.costK*it.q}
  const lab=(rec&&rec.labor)||0;return {fab,acc,lab,total:fab+acc+lab};
}
// IBAN (TR) doğrulama, mod 97
function ibanOk(s){s=String(s||'').replace(/\s+/g,'').toUpperCase();if(!/^TR\d{24}$/.test(s))return false;const r=s.slice(4)+s.slice(0,4);let m=0;for(const ch of r){const v=/[A-Z]/.test(ch)?String(ch.charCodeAt(0)-55):ch;for(const d of v)m=(m*10+ +d)%97}return m===1}
const ibanFmt=s=>String(s||'').replace(/\s+/g,'').toUpperCase().replace(/(.{4})/g,'$1 ').trim();
// Bebek yaş bandı (ay)
const BANDS=[[0,3,'0-3 ay'],[3,6,'3-6 ay'],[6,9,'6-9 ay'],[9,12,'9-12 ay'],[12,18,'12-18 ay'],[18,24,'18-24 ay'],[24,36,'2-3 yaş'],[36,999,'3 yaş üstü']];
function ageMonths(birth,on){const [y,m,d]=birth.split('-').map(Number),[Y,M,D]=on.split('-').map(Number);let mo=(Y-y)*12+(M-m);if((D||1)<(d||1))mo--;return mo}
const bandOf=(birth,on)=>{const a=ageMonths(birth,on);const b=BANDS.find(([lo,hi])=>a>=lo&&a<hi);return a<0?null:b?b[2]:null};
