'use strict';
// Çoklu sunucu koruması: Trendyol ve online satış (site + bildirimler) aynı anda yalnızca BİR sunucuda çalışır.
// Kilit, eşitlenen 'meta/entegrasyon' belgesinde tutulur (bulut ↔ mağaza eşitlemesiyle iki tarafa da gider).
// Kilit sahibi 5 dakikada bir sinyal yazar; 20 dakika sinyal gelmezse kilit boşta sayılır.
const os = require('os');
const TAZE = 20 * 60e3, SINYAL = 5 * 60e3;
module.exports = function (X) {
  const { DOCS, CFG, serverWrite, log } = X;
  const BEN = (CFG.mode || 'yerel') + ':' + os.hostname();
  const AD = { bulut: 'Bulut sunucu', magaza: 'Mağaza bilgisayarı', yerel: 'Bu bilgisayar' };
  const belge = () => ((DOCS.get('meta/entegrasyon') || {}).d) || {};
  const kim = k => { const x = belge()[k]; return x && Date.now() - (x.at || 0) < TAZE ? x : null; };
  const adi = s => (AD[String(s).split(':')[0]] || 'Diğer sunucu') + ' (' + String(s).split(':').slice(1).join(':') + ')';
  const yaz = (k, v) => { const d = { ...belge() }; if (v) d[k] = v; else delete d[k]; serverWrite('meta/entegrasyon', d); };
  /** Bu sunucu bu entegrasyonu çalıştırabilir mi? (kilit boşsa ya da bizdeyse) */
  const bizde = k => { const x = kim(k); return !x || x.sunucu === BEN; };
  /** Kilidi al; başka sunucuda tazeyse ve zorla değilse hata */
  function al(k, zorla) {
    const x = kim(k);
    if (x && x.sunucu !== BEN && !zorla) { const e = new Error(adi(x.sunucu) + ' üzerinde bu entegrasyon zaten açık. İki sunucuda birden açılırsa siparişler ve mesajlar iki kez işlenir. Önce orada kapatın ya da kilidi buraya alın.'); e.kilit = true; throw e; }
    yaz(k, { sunucu: BEN, at: Date.now() }); if (x && x.sunucu !== BEN) log('Entegrasyon kilidi devralındı: ' + k);
  }
  const birak = k => { const x = belge()[k]; if (x && x.sunucu === BEN) yaz(k, null); };
  const durum = k => { const x = kim(k); return x ? { sunucu: adi(x.sunucu), bizde: x.sunucu === BEN, at: x.at } : null; };
  const aktifler = new Map(); // k -> () => bool (açık mı)
  function kaydet(k, acikMi) { aktifler.set(k, acikMi); }
  const sinyal = () => { for (const [k, acik] of aktifler) { try { if (acik() && bizde(k)) yaz(k, { sunucu: BEN, at: Date.now() }); } catch (e) {} } };
  setInterval(sinyal, SINYAL).unref(); setTimeout(sinyal, 15e3).unref(); // unref: süreç kapanışını engellemez
  return { BEN, bizde, al, birak, durum, kaydet, adi };
};
