'use strict';
/* MARİFA yerel akıllı arama motoru (bağımlılıksız). Aynı dosya hem sunucuda (server/ai_satis.js) hem tarayıcıda
   (derle.py ile pakete girer, ARA_MOTOR olarak) çalışır. Meilisearch kurulu değilse ya da erişilemezse bu motor kullanılır.
   Özellikler: Türkçe karakter duyarsız eşleşme (ı/i/İ, ş/s, ğ/g, ü/u, ö/o, ç/c), önek, yazım hatası (Levenshtein),
   eş anlamlı sözlük (pike ↔ yatak örtüsü …), barkod/numara birebir, "Bunu mu demek istediniz?" önerisi, artımlı ekle/sil.
   Belgede maliyet/kâr alanı TUTULMAZ (indeks rol fark etmeksizin güvenli). */
var ARA_MOTOR = (function () {
  var HARF = { 'ı': 'i', 'İ': 'i', 'i̇': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };
  function norm(s) {
    return String(s == null ? '' : s).toLocaleLowerCase('tr-TR').replace(/[ıİşğüöçâîû]|i̇/g, function (c) { return HARF[c] || c; })
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  var kelime = function (s) { return norm(s).split(' ').filter(Boolean); };
  function lev(a, b, sinir) {
    if (a === b) return 0; var la = a.length, lb = b.length; if (Math.abs(la - lb) > sinir) return sinir + 1;
    var on = new Array(lb + 1); for (var j = 0; j <= lb; j++) on[j] = j;
    for (var i = 1; i <= la; i++) { var sat = [i], enk = i; for (var k = 1; k <= lb; k++) { var v = Math.min(on[k] + 1, sat[k - 1] + 1, on[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); sat[k] = v; if (v < enk) enk = v; } if (enk > sinir) return sinir + 1; on = sat; }
    return on[lb];
  }
  var tolerans = function (w) { return w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0; };
  // Varsayılan eş anlamlılar (mağaza sahibi Ayarlar'dan ekler). Her grup aynı anlama gelen ifadeler.
  var VARSAYILAN = [
    ['pike', 'yatak ortusu', 'pike takimi'], ['bebe body', 'zibin', 'body', 'badi'], ['nevresim', 'carsaf takimi', 'nevresim takimi'],
    ['tencere', 'celik tencere', 'tencere seti'], ['havlu', 'bornoz', 'banyo havlusu'], ['battaniye', 'polar'], ['yorgan', 'uyku seti'],
    ['tul', 'tul perde'], ['fon', 'fon perde', 'perdelik'], ['catal', 'kasik', 'catal bicak', 'catal kasik'], ['tabak', 'yemek takimi'],
    ['bardak', 'su bardagi'], ['kirlent', 'yastik kilifi'], ['alez', 'sivi gecirmez'], ['tulum', 'bebek tulum'], ['patik', 'bebek corabi']
  ];
  function Motor(es) {
    this.belge = new Map(); this.kelimeler = new Map(); // kelime -> Set(id)
    this.esAnlam(es);
  }
  Motor.prototype.esAnlam = function (gruplar) {
    var m = new Map(); (VARSAYILAN.concat(gruplar || [])).forEach(function (g) { var ns = (g || []).map(norm).filter(Boolean); ns.forEach(function (n) { var s = m.get(n) || new Set(); ns.forEach(function (x) { if (x !== n) s.add(x); }); m.set(n, s); }); });
    this.es = m;
  };
  /** b: {id, tur:'urun'|'musteri'|'siparis', baslik, alt?, metin?, kod?:string[] (barkod/numara), veri?:object} */
  Motor.prototype.ekle = function (b) {
    if (!b || !b.id) return; this.sil(b.id);
    var ks = new Set(kelime([b.baslik, b.alt, b.metin].join(' '))); var kod = (b.kod || []).map(function (k) { return String(k || '').replace(/\s/g, '').toUpperCase(); }).filter(Boolean);
    var k2 = { id: b.id, tur: b.tur, baslik: b.baslik || '', alt: b.alt || '', veri: b.veri || {}, k: ks, kod: kod, ham: norm([b.baslik, b.alt, b.metin].join(' ')) };
    this.belge.set(b.id, k2); var self = this; ks.forEach(function (w) { var s = self.kelimeler.get(w) || new Set(); s.add(b.id); self.kelimeler.set(w, s); });
  };
  Motor.prototype.sil = function (id) { var b = this.belge.get(id); if (!b) return; var self = this; b.k.forEach(function (w) { var s = self.kelimeler.get(w); if (s) { s.delete(id); if (!s.size) self.kelimeler.delete(w); } }); this.belge.delete(id); };
  Motor.prototype.boyut = function () { return this.belge.size; };
  // Sorgudaki her terim için alternatif ifadeler (eş anlamlı çok kelimeli ifadeler dahil)
  Motor.prototype._alternatif = function (q) {
    var ws = kelime(q), es = this.es, out = [];
    for (var i = 0; i < ws.length; i++) {
      var bulundu = false;
      for (var n = Math.min(3, ws.length - i); n >= 2; n--) { var ifade = ws.slice(i, i + n).join(' '); if (es.has(ifade)) { out.push({ terim: ifade, alt: [ifade].concat(Array.from(es.get(ifade))) }); i += n - 1; bulundu = true; break; } }
      if (!bulundu) out.push({ terim: ws[i], alt: [ws[i]].concat(es.has(ws[i]) ? Array.from(es.get(ws[i])) : []) });
    }
    return out;
  };
  function ifadePuan(b, ifade) {
    var ws = ifade.split(' ');
    if (ws.length > 1) return (' ' + b.ham + ' ').indexOf(' ' + ifade + ' ') >= 0 ? 3 : (b.ham.indexOf(ifade) >= 0 ? 2 : 0);
    var w = ws[0], en = 0; if (b.k.has(w)) return 3;
    b.k.forEach(function (x) { if (en >= 2) return; if (w.length >= 2 && x.indexOf(w) === 0) en = Math.max(en, 2); else { var t = tolerans(w); if (t && lev(w, x, t) <= t) en = Math.max(en, 1); } });
    return en;
  }
  /** Arama. secenek: {turler?:string[], limit?:number}. Döndürür: {sonuc:[{id,tur,baslik,alt,veri,puan}], oneri?:string} */
  Motor.prototype.ara = function (q, secenek) {
    secenek = secenek || {}; var lim = secenek.limit || 20, turler = secenek.turler, ham = String(q || '').trim(); if (!ham) return { sonuc: [] };
    var kod = ham.replace(/\s/g, '').toUpperCase(), sonuc = [], self = this, al = this._alternatif(ham);
    this.belge.forEach(function (b) {
      if (turler && turler.indexOf(b.tur) < 0) return;
      if (kod.length >= 4 && b.kod.some(function (k) { return k === kod; })) { sonuc.push({ b: b, p: 100 }); return; }
      var top = 0, eksik = 0;
      for (var i = 0; i < al.length; i++) { var en = 0; for (var j = 0; j < al[i].alt.length; j++) { var p = ifadePuan(b, al[i].alt[j]); if (j > 0 && p) p = Math.max(1, p - 0.5); if (p > en) en = p; if (en >= 3) break; } if (!en) eksik++; top += en; }
      if (kod.length >= 4 && /\d/.test(kod) && b.kod.some(function (k) { return k.indexOf(kod) >= 0; })) { sonuc.push({ b: b, p: top + 4 }); return; }
      if (eksik === 0 || (al.length >= 3 && eksik === 1 && top >= 4)) sonuc.push({ b: b, p: top - eksik * 2 + (norm(b.baslik).indexOf(norm(ham)) === 0 ? 1 : 0) });
    });
    sonuc.sort(function (x, y) { return y.p - x.p || x.b.baslik.length - y.b.baslik.length || (x.b.baslik < y.b.baslik ? -1 : 1); });
    var out = { sonuc: sonuc.slice(0, lim).map(function (s) { return { id: s.b.id, tur: s.b.tur, baslik: s.b.baslik, alt: s.b.alt, veri: s.b.veri, puan: Math.round(s.p * 10) / 10 }; }) };
    var on = this.oneri(ham); if (on && on !== norm(ham)) out.oneri = on;
    return out;
  };
  /** Yazım hatalı terimleri sözlükteki en yakın kelimeyle değiştirir (en az bir değişiklik varsa öneri döner) */
  Motor.prototype.oneri = function (q) {
    var ws = kelime(q), self = this, degisti = false;
    var yeni = ws.map(function (w) { if (self.kelimeler.has(w) || self.es.has(w) || /\d/.test(w) || w.length < 4) return w; var en = null, ed = 3;
      self.kelimeler.forEach(function (s, x) { var t = tolerans(w); if (!t) return; var d = lev(w, x, t); if (d <= t && (d < ed || (d === ed && s.size > (self.kelimeler.get(en) || { size: 0 }).size))) { ed = d; en = x; } });
      if (en && en !== w) { degisti = true; return en; } return w; });
    return degisti ? yeni.join(' ') : null;
  };
  return { norm: norm, lev: lev, Motor: Motor, VARSAYILAN: VARSAYILAN };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ARA_MOTOR;
