/* ================= Çevrimdışı OCR çıktısından fatura satırları (saf; DOM yok) =================
   Tesseract'ın verdiği satırlar ({text, conf}) → yapay zekâ okumasıyla AYNI biçimde nesne (normInv'e verilir).
   Para: Türkçe biçim (1.250,50) → kuruş tam sayı; metre: ondalık metre → cm tam sayıya normInv çevirir. Her satırda güven ve tutarlılık işareti.
   Testler: testler/birim/ocr.test.js */
const OCR_AYRIS=(()=>{
  const PARA=/(?<![\d.,])(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2})(?![\d,])/g;
  const kurus=s=>{const t=String(s).replace(/\./g,'').replace(',','.');const v=Math.round(parseFloat(t)*100);return Number.isFinite(v)?v:0};
  const BIRIM=/(\d+(?:[.,]\d+)?)\s*(ADET|AD\.?|ADT|PK|PAKET|TK|TAKIM|METRE|MT\.?|MTR|M\.?|TOP)(?=\s|$|[^A-ZÇĞİÖŞÜ])/i;
  const ATLA=/(TOPLAM|ARA TOPLAM|K\.?D\.?V|VERG[İI]|FATURA|İRSAL[İI]YE|IRSALIYE|TAR[İI]H|SAYFA|MERS[İI]S|TEL\.?|ADRES|IBAN|BANKA|YALNIZ|TESL[İI]M|S[İI]PAR[İI]Ş|ETTN|SER[İI]|NO\s*:)/i;
  function sayi(s){return parseFloat(String(s).replace(',','.'))||0}
  /** satirlar: [{text, conf (0-100)}] → {supplier:{name,taxNo}, documentNo, date, lines:[{description, barcode, qty, unit, unitPrice, lineTotal, guven, tutarli, not}], totals:{net,vat,gross}} */
  function ayristir(satirlar){
    const ls=(satirlar||[]).map(l=>({t:String(l.text||'').replace(/\s+/g,' ').trim(),c:Math.round(+l.conf||0)})).filter(l=>l.t);
    const tumu=ls.map(l=>l.t).join('\n'),r={supplier:{name:'',taxNo:''},documentType:/İRSAL[İI]YE|IRSALIYE/i.test(tumu)?'IRSALIYE':'FATURA',documentNo:'',date:'',lines:[],totals:{net:0,vat:0,gross:0}};
    const vkn=tumu.match(/(?:V\.?K\.?N\.?|VERG[İI]\s*(?:NO|NUMARASI)|T\.?C\.?\s*K[İI]ML[İI]K)\s*[:.]?\s*(\d{10,11})/i);if(vkn)r.supplier.taxNo=vkn[1];
    const no=tumu.match(/(?:FATURA|BELGE|İRSAL[İI]YE|IRSALIYE)\s*(?:NO|NUMARASI)\s*[:.]?\s*([A-Z0-9-]{3,20})/i)||tumu.match(/\b([A-Z]{3}20\d{2}\d{6,9})\b/);if(no)r.documentNo=no[1];
    const tar=tumu.match(/\b(\d{2})[./-](\d{2})[./-](20\d{2})\b/);if(tar)r.date=tar[3]+'-'+tar[2]+'-'+tar[1];
    const ilk=ls.find(l=>!/\d{5,}/.test(l.t)&&l.t.length>=6&&!ATLA.test(l.t)&&/[A-ZÇĞİÖŞÜ]{3}/i.test(l.t));if(ilk)r.supplier.name=ilk.t.replace(/\s*(LTD|A\.Ş|ŞT[İI]).*$/i,m=>m).slice(0,80);
    const topBul=rx=>{const l=ls.slice().reverse().find(x=>rx.test(x.t));if(!l)return 0;const p=[...l.t.matchAll(PARA)].map(m=>kurus(m[1]));return p.length?p[p.length-1]:0};
    r.totals.gross=topBul(/(GENEL|ÖDENECEK|ODENECEK)\s*TOPLAM|VERG[İI]LER\s*DAH[İI]L/i);r.totals.net=topBul(/ARA\s*TOPLAM|MAL\s*H[İI]ZMET\s*TOPLAM|MATRAH/i);r.totals.vat=topBul(/HESAPLANAN\s*K\.?D\.?V|K\.?D\.?V\.?\s*(TOPLAM|TUTARI)?/i);
    for(const l of ls){if(ATLA.test(l.t)&&!BIRIM.test(l.t))continue;
      const b=l.t.match(BIRIM),paras=[...l.t.matchAll(PARA)].map(m=>({v:kurus(m[1]),i:m.index,s:m[0]}));if(!b||!paras.length)continue;
      const bc=(l.t.match(/\b(\d{13}|\d{12}|\d{8})\b/)||[])[1]||'',u=/^(METRE|MT|MTR|M|TOP)/i.test(b[2])?(/TOP/i.test(b[2])?'TOP':'METRE'):'ADET',q=sayi(b[1]);
      const fiyatlar=paras.filter(p=>p.i>b.index),birim=(fiyatlar[0]||paras[0]).v,tutar=(fiyatlar.length>1?fiyatlar[fiyatlar.length-1]:paras[paras.length-1]).v;
      const km=l.t.match(/%\s?(\d{1,2})(?![\d,])/)||l.t.match(/(?<![\d,])(\d{1,2})\s?%/),kdv=km?+km[1]:0;
      let aciklama=l.t.slice(0,b.index).replace(bc,'').replace(/^\s*\d{1,3}[).\s]+/,'').replace(/\b[A-Z]{1,4}[-.]?\d{2,8}\b/,'').replace(/\s+/g,' ').trim();
      const kod=(l.t.slice(0,b.index).match(/\b([A-Z]{1,4}[-.]?\d{2,8})\b/)||[])[1]||'';
      const hesap=u==='ADET'?birim*Math.round(q):Math.round(birim*q),tutarli=!!tutar&&Math.abs(hesap-tutar)<=Math.max(2,Math.round(tutar/200));
      r.lines.push({description:aciklama||l.t.slice(0,60),supplierCode:kod,barcode:bc,qty:q,unit:u,unitPrice:birim/100,vatRate:kdv,lineTotal:(tutar||hesap)/100,guven:l.c,tutarli,not:tutarli?'':'Miktar × birim fiyat satır tutarını vermiyor'})}
    return r}
  return {ayristir,kurus};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OCR_AYRIS;
