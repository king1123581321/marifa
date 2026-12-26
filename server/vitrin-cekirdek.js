'use strict';
/* ================= Online mağaza (vitrin 2.0) saf çekirdeği — sunucu (online.js, stok.js) ve arayüz (app44.js) aynı kuralları kullanır =================
   Birimler: tutar kuruş (tam sayı); metre ürünlerde miktar santimetre (sitede en az 1 m, 0,5 m adım: 100..5000 cm, 50'nin katı).
   Ayırtma (tip 'ayirt'): durum yeni|hazir iken stok rezerve edilir; süre dolunca 'suresi_doldu'.
   Yapay zekâ istemi YALNIZCA ürün bilgisini içerir: maliyet, kâr, tedarikçi, müşteri verisi asla girmez.
   Testler: testler/birim/vitrin.test.js */
(function (kok) {
  const AKTIF = ['yeni', 'hazirlaniyor', 'hazir'];
  const TR = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u', â: 'a', î: 'i', û: 'u' };
  /** Türkçe metinden URL kısaltması: "Ranforce Nevresim Takımı – Çift" → "ranforce-nevresim-takimi-cift" */
  function slugla(s) { return String(s || '').replace(/[çğıİöşüÇĞÖŞÜâîû]/g, c => TR[c]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, ''); }
  /** Aynı kısaltma varsa sonuna -2, -3… */
  function slugBenzersiz(s, kullanilan) { const k = new Set(kullanilan || []); let b = slugla(s) || 'urun', x = b, n = 2; while (k.has(x)) x = b.slice(0, 66) + '-' + n++; return x; }
  const birim = p => (p && (p.unit === 'metre' || p.u === 'm')) ? 'm' : 'a';
  const siteFiyatK = p => (p && Number.isInteger(p.webPriceK) && p.webPriceK > 0) ? p.webPriceK : ((p && p.priceK) | 0);
  const satirTutarK = (fiyatK, q, u) => u === 'm' ? Math.round(fiyatK * q / 100) : fiyatK * q;
  /** Sitede satılabilir mi: yayında, hizmet değil, fiyatı var */
  const satilir = p => !!p && p.web === true && !p.svc && !p.deleted && siteFiyatK(p) > 0;
  /** Sitede gösterilecek stok: adet ürünlerde adet, metrede cm; güvenlik payı (adet ya da metre) düşülür */
  function gorunenStok(st, p, guvenlik) { const g = Math.max(0, guvenlik | 0) * (birim(p) === 'm' ? 100 : 1); return Math.max(0, Math.floor(st || 0) - g); }
  /** Sepet miktarı geçerli mi */
  function miktarGecerli(q, u) { if (!Number.isInteger(q)) return false; return u === 'm' ? (q >= 100 && q <= 5000 && q % 50 === 0) : (q >= 1 && q <= 99); }
  /** Etkin ayırtmaların rezervi: online belgeleri → {pid: miktar} */
  function ayirtRezerv(onlineDocs) { const r = {}; for (const [, o] of onlineDocs || []) if (o && o.tip === 'ayirt' && AKTIF.includes(o.durum)) for (const l of o.satirlar || []) if (l.pid && l.q > 0) r[l.pid] = (r[l.pid] || 0) + l.q; return r; }
  const sonTarih = (nowMs, saat) => new Date(nowMs + Math.max(1, Math.min(240, saat | 0 || 48)) * 3600e3).toISOString();
  /** Kapora: yüzde 0..50, aşağı yuvarlanmış kuruş */
  const kaporaK = (tutarK, yuzde) => { const y = Math.max(0, Math.min(50, yuzde | 0)); return y ? Math.floor(tutarK * y / 100) : 0; };
  /** AY-2026-0001 biçiminde yeni numara */
  function ayirtNo(varOlanlar, yil) { const pre = 'AY-' + yil + '-'; let n = 0; for (const x of varOlanlar || []) if (String(x).startsWith(pre)) n = Math.max(n, +String(x).slice(pre.length) || 0); return pre + String(n + 1).padStart(4, '0'); }
  const SINIR = { baslik: 70, aciklama: 600, ozellik: 8, ozellikUz: 90, bakim: 200, seoT: 60, seoD: 155, etiket: 8, alt: 120 };
  /** Yapay zekâya gidecek ürün bilgisi (beyaz liste) */
  function aiUrun(p) { return { ad: p.name || '', kategori: p.cat || '', renk: p.color || '', olcu: p.size || '', varyant: p.vno || '', birim: birim(p) === 'm' ? 'metre' : 'adet', kumas: p.fabric || p.kumas || '', bakim: p.care || p.bakim || '', marka: p.brand || '', not: String(p.webAcik || '').slice(0, 300) }; }
  /** İstem: ürün + mağaza stili + onaylanmış örnekler (few-shot); model eğitilmez */
  function aiIstem(p, stil, ornekler) {
    stil = stil || {}; const ox = (ornekler || []).slice(-20).map(o => '- ' + JSON.stringify({ urun: o.ad || '', metin: o.sonra })).join('\n');
    return 'Bir ev tekstili, züccaciye ve bebe giyim mağazasının internet sitesi için Türkçe ürün sayfası metni yaz.\n' +
      'Ton: ' + (stil.ton || 'sıcak, sade, güven veren; abartısız') + '. Marka dili: ' + (stil.marka || 'mağaza adını tekrar etme') + '.\n' +
      (stil.yasak && stil.yasak.length ? 'Şu sözcükleri kullanma: ' + stil.yasak.join(', ') + '.\n' : '') +
      'Uydurma özellik yazma; yalnızca verilen bilgiye ve fotoğrafta görülene dayan. Fiyat, indirim, stok, kargo süresi yazma.\n' +
      (ox ? 'Mağaza sahibinin onayladığı örnek metinler (bu dili ve uzunluğu örnek al):\n' + ox + '\n' : '') +
      'Ürün: ' + JSON.stringify(aiUrun(p)) + '\n' +
      'Yalnızca şu JSON nesnesini döndür: {"baslik": "en fazla 70 karakter", "aciklama": "en fazla 600 karakter, 2-3 kısa paragraf", "ozellik": ["en fazla 8 kısa madde"], "bakim": "bakım talimatı, en fazla 200 karakter", "seo": {"t": "en fazla 60 karakter", "d": "en fazla 155 karakter"}, "etiket": ["en fazla 8 küçük harfli etiket"], "alt": "fotoğraf alt metni, en fazla 120 karakter"}';
  }
  const kes = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
  /** Yapay zekâ ya da elle girilen metni sınırlara oturtur → webBilgi taslağı */
  function bilgiDuzelt(o, p) {
    o = o || {}; const s = o.seo || {};
    const r = { baslik: kes(o.baslik || (p && p.name), SINIR.baslik), aciklama: kes(o.aciklama, SINIR.aciklama).replace(/\n{3,}/g, '\n\n'),
      ozellik: (Array.isArray(o.ozellik) ? o.ozellik : String(o.ozellik || '').split('\n')).map(x => kes(x, SINIR.ozellikUz)).filter(Boolean).slice(0, SINIR.ozellik),
      bakim: kes(o.bakim, SINIR.bakim), seo: { t: kes(s.t || o.baslik || (p && p.name), SINIR.seoT), d: kes(s.d || o.aciklama, SINIR.seoD) },
      etiket: (Array.isArray(o.etiket) ? o.etiket : String(o.etiket || '').split(',')).map(x => kes(x, 30).toLocaleLowerCase('tr')).filter(Boolean).slice(0, SINIR.etiket),
      alt: kes(o.alt || (p && p.name), SINIR.alt) };
    r.slug = slugla(o.slug || r.baslik); return r;
  }
  /** "1.249,90 TL", "1249.9", "₺1.249" → kuruş tam sayı (okunamazsa 0) */
  function fiyatKurus(x) {
    if (typeof x === 'number') return Number.isFinite(x) && x > 0 ? Math.round(x * 100) : 0;
    let t = String(x || '').replace(/[^\d.,]/g, ''); if (!t) return 0;
    if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else if (/\.\d{1,2}$/.test(t) && (t.match(/\./g) || []).length === 1) t = t.replace(/,/g, ''); else t = t.replace(/[.,]/g, '');
    const v = Math.round(parseFloat(t) * 100); return Number.isFinite(v) && v > 0 ? v : 0;
  }
  /** Piyasa araştırması özeti: aykırı fiyatlar (medyanın 3 katı / üçte biri dışı) atılır; önerilen = medyanın ,90 yuvarlaması */
  function piyasaOzet(teklifler) {
    const ok = (teklifler || []).map(t => ({ ...t, fiyatK: t.fiyatK || fiyatKurus(t.fiyat) })).filter(t => t.fiyatK > 0 && /^https:\/\//.test(String(t.url || '')));
    const ort = a => { const s = a.map(t => t.fiyatK).sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2)) : 0; };
    const m0 = ort(ok), temiz = m0 ? ok.filter(t => t.fiyatK <= m0 * 3 && t.fiyatK * 3 >= m0) : [], m = ort(temiz), fs = temiz.map(t => t.fiyatK);
    return { n: temiz.length, atilan: ok.length - temiz.length, minK: fs.length ? Math.min(...fs) : 0, maxK: fs.length ? Math.max(...fs) : 0, medyanK: m, onerilenK: m ? Math.floor(m / 100) * 100 + 90 : 0, teklifler: temiz.sort((a, b) => a.fiyatK - b.fiyatK) };
  }
  /** Piyasa istemi: yalnızca ürünü tanıtan bilgiler (maliyet, tedarikçi, müşteri yok) */
  function piyasaIstem(p) { return 'Türkiye\'deki internet mağazalarında şu ürünün ya da birebir muadilinin GÜNCEL satış fiyatlarını ara: ' + JSON.stringify({ ad: p.name || '', marka: p.brand || '', kategori: p.cat || '', renk: p.color || '', olcu: p.size || '', barkod: p.bc || '', birim: birim(p) === 'm' ? 'metre fiyatı' : 'adet fiyatı' }) +
    '. En fazla 8 farklı satıcı bul (Trendyol, Hepsiburada, Amazon.com.tr, n11, markanın sitesi, Akakçe/Cimri gibi). Kargo ücretini katma; indirimli satış fiyatını yaz. Emin olmadığın ya da farklı ürünü yazma. Yalnızca şu JSON nesnesini döndür: {"teklifler":[{"site":"satıcı adı","url":"https://...","fiyat":"1.249,90","baslik":"sayfadaki ürün adı"}],"not":"kısa açıklama"}'; }
  const API = { fiyatKurus, piyasaOzet, piyasaIstem, AKTIF, slugla, slugBenzersiz, birim, siteFiyatK, satirTutarK, satilir, gorunenStok, miktarGecerli, ayirtRezerv, sonTarih, kaporaK, ayirtNo, aiUrun, aiIstem, bilgiDuzelt, SINIR };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else kok.VITRIN = API;
})(typeof window !== 'undefined' ? window : globalThis);
