'use strict';
// İnternet sitesi (kartla ödeme: iyzico ödeme formu), Trendyol siparişlerini çekme, online sipariş bildirimleri
// (WhatsApp Cloud API / Netgsm SMS / Netgsm sesli arama) ve her sabah kargo listesi. Dış paket kullanmaz.
// Kart bilgisi bu sunucuya hiç gelmez: müşteri iyzico'nun ödeme sayfasında öder, sunucu sonucu iyzico'dan doğrular.
const fs = require('fs'), path = require('path'), https = require('https'), http = require('http'), crypto = require('crypto');

module.exports = function (X) {
  const galeri = id => { const g = DOCS.get('galeri/' + id); return g && g.d && (g.d.ana || (g.d.acilar || []).length) ? g : null; };
  const { DATA, DOCS, CFG, send, body, ctx, serverWrite, serverAudit, log } = X;
  const KL = X.kilit, { hataTR } = require('./hata.js');
  const F = path.join(DATA, 'online.json');
  const rd = () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { return {}; } };
  const kaydet = () => { const t = F + '.tmp'; fs.writeFileSync(t, JSON.stringify(C)); try { fs.chmodSync(t, 0o600); } catch (e) {} fs.renameSync(t, F); };
  let C = rd(); C.site = C.site || {}; C.bildir = C.bildir || {}; C.ty = C.ty || {}; C.ty.paket = C.ty.paket || {}; C.bekle = C.bekle || {};
  // İlk çalıştırmada eski Trendyol siparişleri içeri alınmaz (stok iki kez düşmesin); yalnızca bundan sonrakiler
  if (!C.ty.ilk) { C.ty.ilk = Date.now(); try { fs.mkdirSync(DATA, { recursive: true }); kaydet(); } catch (e) {} }
  const nowISO = () => new Date().toISOString();
  const { trDate, trGun: trGun0, tyYeniMi } = require('./tarih.js'); // Türkiye UTC+3, Trendyol tarih düzeltmesi
  const TR = () => trDate();
  const trGun = () => trGun0();
  const TL = k => (Math.round(k || 0) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
  const temiz = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const tel10 = p => { let s = String(p || '').replace(/\D/g, ''); if (s.startsWith('90') && s.length === 12) s = s.slice(2); if (s.startsWith('0') && s.length === 11) s = s.slice(1); return /^5\d{9}$/.test(s) ? s : null; };
  const tcOk = t => { if (!/^[1-9]\d{10}$/.test(t)) return false; const d = t.split('').map(Number), a = d[0] + d[2] + d[4] + d[6] + d[8], b = d[1] + d[3] + d[5] + d[7]; return ((a * 7 - b) % 10 + 10) % 10 === d[9] && d.slice(0, 10).reduce((x, y) => x + y, 0) % 10 === d[10]; };
  const col = c => { const o = []; for (const [p, x] of DOCS) if (p.startsWith(c + '/')) o.push([p.slice(c.length + 1), x.d]); return o; };
  const ayar = () => (DOCS.get('settings/main') || {}).d || {};
  const magaza = () => ayar().name || 'MARİFA';

  function istek(url, opt, data) {
    return new Promise((ok, no) => {
      const u = new URL(url), mod = u.protocol === 'http:' ? http : https;
      const r = mod.request({ hostname: u.hostname, port: u.port || (u.protocol === 'http:' ? 80 : 443), path: u.pathname + u.search, method: opt.method || 'GET', headers: opt.headers || {}, timeout: 25000, rejectUnauthorized: !process.env.MARIFA_TEST_INSECURE }, res => {
        let b = ''; res.setEncoding('utf8'); res.on('data', c => { b += c; if (b.length > 4e6) r.destroy(new Error('yanıt çok büyük')); }); res.on('end', () => ok({ status: res.statusCode, body: b }));
      });
      r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no); if (data) r.write(data); r.end();
    });
  }

  /* ================= Stok (istemcideki calc() ile aynı) ================= */
  const stoklar0 = () => require('./stok.js').stokDepodan(DOCS).st; // ortak stok hesabı (server/stok.js)
  // Havale/EFT ödemesi beklenen site siparişleri satış kaydına dönmeden stoğu ayırır (aynı ürün iki kez satılmasın)
  const stoklar = () => { const st = stoklar0(); for (const [, x] of col('online')) if (x && x.durum === 'odeme' && x.odeme && x.odeme.yer === 'havale') for (const l of x.satirlar || []) if (l.pid && st[l.pid] != null) st[l.pid] -= l.q; return st; };
  const VT = require('./vitrin-cekirdek.js'); // online mağaza saf çekirdeği (slug, site fiyatı, metre/cm, ayırtma)
  const satilir = VT.satilir;
  const SA = () => ({ ayirtAcik: true, ayirtSaat: 48, kaporaYuzde: 0, guvenlikStok: 0, ...((ayar().siteAyar) || {}) });
  const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
  const varyant = p => [p.vno ? 'Var. ' + p.vno : '', p.color, p.size].filter(Boolean).join(' · ');

  /* ================= Bildirim kanalları ================= */
  const WAVER = process.env.MARIFA_WA_VER || 'v23.0';
  const waHazir = () => !!(C.bildir.wa && C.bildir.wa.token && C.bildir.wa.phoneId);
  const smsCfg = () => (X.smsCfg && X.smsCfg()) || {};
  const smsHazir = () => { const s = smsCfg(); return !!(s.user && s.pass && s.header); };
  const waParam = s => String(s || '').replace(/[\r\n\t]+/g, ' · ').replace(/ {4,}/g, '   ').trim().slice(0, 1000);
  async function waGonder(no, sablon, metin) {
    const n = tel10(no); if (!n) throw new Error('telefon geçersiz'); const W = C.bildir.wa;
    const data = JSON.stringify({ messaging_product: 'whatsapp', to: '90' + n, type: 'template', template: { name: sablon, language: { code: W.dil || 'tr' }, components: [{ type: 'body', parameters: [{ type: 'text', text: waParam(metin) }] }] } });
    const r = await istek((process.env.MARIFA_WA_URL || 'https://graph.facebook.com') + '/' + WAVER + '/' + encodeURIComponent(W.phoneId) + '/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), Authorization: 'Bearer ' + W.token } }, data);
    let j = {}; try { j = JSON.parse(r.body); } catch (e) {}
    if (r.status !== 200 || !j.messages) throw new Error('WhatsApp: ' + ((j.error && (j.error.error_user_msg || j.error.message)) || 'hata ' + r.status));
    return j.messages[0].id;
  }
  const x = s => String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
  const p2 = n => String(n).padStart(2, '0');
  const tarihS = d => p2(d.getUTCDate()) + p2(d.getUTCMonth() + 1) + d.getUTCFullYear(), saatS = d => p2(d.getUTCHours()) + p2(d.getUTCMinutes());
  const dk = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; };
  function aramaBaslangic() { // arama saatleri dışında gelen sipariş için arama, sonraki başlangıç saatine kurulur
    const b = dk(C.bildir.aramaBas) ?? 540, e = dk(C.bildir.aramaBit) ?? 1260, t = TR(), m = t.getUTCHours() * 60 + t.getUTCMinutes();
    if (m >= b && m < e) return t;
    const s = new Date(t); s.setUTCHours(Math.floor(b / 60), b % 60, 0, 0); if (m >= e) s.setUTCDate(s.getUTCDate() + 1); return s;
  }
  async function ara(no, metin) { // Netgsm sesli mesaj: metin sese çevrilip numara aranır
    const s = smsCfg(); if (!s.user || !s.pass) throw new Error('Netgsm bağlı değil'); const n = tel10(no); if (!n) throw new Error('telefon geçersiz');
    const a = aramaBaslangic(), z = new Date(a.getTime() + 2 * 3600e3);
    const xml = '<?xml version="1.0" encoding="UTF-8"?><mainbody><header><usercode>' + x(s.user) + '</usercode><password>' + x(s.pass) + '</password><startdate>' + tarihS(a) + '</startdate><starttime>' + saatS(a) + '</starttime><stopdate>' + tarihS(z) + '</stopdate><stoptime>' + saatS(z) + '</stoptime><ringtime>30</ringtime><key>0</key></header><body><voicemail><scenario><series s="1"><text>' + x(temiz(metin, 400)) + '</text></series><number><no>' + n + '</no></number></scenario></voicemail></body></mainbody>';
    const r = await istek((process.env.MARIFA_SMS_URL || 'https://api.netgsm.com.tr') + '/voicesms/send', { method: 'POST', headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Content-Length': Buffer.byteLength(xml) } }, xml);
    const code = String(r.body || '').trim().split(/\s+/)[0];
    if (!['00', '01', '02'].includes(code)) throw new Error('Netgsm arama: ' + ({ '30': 'kullanıcı/şifre ya da API izni hatalı', '40': 'sesli mesaj hizmeti tanımlı değil', '45': 'sesli mesaj hizmeti tanımlı değil', '70': 'parametre hatalı' }[code] || 'hata ' + (code || r.status)));
    return code;
  }
  const kisiler = () => (C.bildir.kisiler || []).filter(k => tel10(k.tel));
  function hataYaz(e) { C.bildir.sonHata = { at: nowISO(), m: hataTR(e).slice(0, 200) }; kaydet(); log('Online bildirim: ' + String(e && e.message || e).slice(0, 300)); }
  async function mesajGonder(k, sablonAd, metin) {
    const kanal = C.bildir.kanal || 'wa';
    if (kanal !== 'sms' && waHazir()) { try { await waGonder(k.tel, C.bildir.wa[sablonAd] || (sablonAd === 'sablonListe' ? 'marifa_kargo_listesi' : 'marifa_yeni_siparis'), metin); if (kanal !== 'ikisi') return 'wa'; } catch (e) { hataYaz(e); if (!smsHazir()) throw e; } }
    if (smsHazir() && X.sms()) { await X.sms()(k.tel, metin); return 'sms'; }
    throw new Error('WhatsApp ya da Netgsm bağlı değil');
  }
  const KANAL = { site: 'internet sitesi', trendyol: 'Trendyol' };
  const mik = l => l.u === 'm' ? (l.q / 100).toLocaleString('tr-TR') + ' m' : '×' + l.q;
  const ozet = d => (d.satirlar || []).map(l => l.n + (l.var ? ' (' + l.var + ')' : '') + ' ' + mik(l)).join(', ');
  async function bildir(d, tur) {
    const ks = kisiler(); if (!ks.length) return;
    const metin = tur === 'iptal' ? KANAL[d.kanal] + ' siparişi İPTAL edildi: ' + d.no + ' · ' + ozet(d) + '. Paketlemeyin.'
      : d.tip === 'ayirt' ? 'Yeni ayırtma (mağazadan alacak): ' + d.no + ' · ' + ozet(d) + ' · ' + TL(d.tutarK) + (d.kaporaK ? ' · kapora ' + TL(d.kaporaK) + ' ödendi' : '') + ' · ' + (d.ad || '') + ' · son gün ' + String(d.sonTarih || '').slice(0, 16).replace('T', ' ') + '. Ürünleri ayırıp MARİFA › Sipariş’ten “Hazır” işaretleyin.'
      : 'Yeni ' + KANAL[d.kanal] + ' siparişi: ' + d.no + ' · ' + ozet(d) + ' · ' + TL(d.tutarK) + ' · ' + (d.ad || '') + (d.il ? ' (' + d.il + ')' : '') + '. Paketleyince MARİFA › Online siparişler’den işaretleyin.';
    for (const k of ks) {
      try { await mesajGonder(k, 'sablonSiparis', metin); } catch (e) { hataYaz(e); }
      if (tur !== 'iptal' && C.bildir.arama !== false && smsHazir()) {
        try { await ara(k.tel, 'Merhaba ' + (k.ad || '') + '. ' + magaza() + ' için yeni bir ' + KANAL[d.kanal] + ' siparişi geldi. Sipariş tutarı ' + Math.round((d.tutarK || 0) / 100) + ' lira. Lütfen MARİFA uygulamasından siparişi kontrol edip paketleyin.'); } catch (e) { hataYaz(e); }
      }
    }
    serverAudit(tur === 'iptal' ? 'Online sipariş iptal bildirimi' : 'Online sipariş bildirimi gönderildi', d.no + ' · ' + ks.length + ' kişi');
  }
  const bildirSonra = (d, tur) => setImmediate(() => bildir(d, tur).catch(hataYaz));

  /* ================= Her sabah kargo listesi ================= */
  const bekleyen = () => col('online').filter(([, d]) => d.tip !== 'ayirt' && (d.durum === 'yeni' || d.durum === 'paket')).sort((a, b) => String(a[1].at).localeCompare(String(b[1].at)));
  function listeMetni() {
    const xs = bekleyen(); if (!xs.length) return '';
    const g = trGun().split('-').reverse().join('.');
    return g + ' kargoya verilecek ' + xs.length + ' sipariş:\n' + xs.map(([, d], i) => (i + 1) + ') ' + d.no + ' · ' + (d.ad || '') + ' · ' + ozet(d) + ' — ' + (d.durum === 'paket' ? 'Paketlendi' : 'Paketlenmedi')).join('\n');
  }
  async function listeGonder(elle) {
    const m = listeMetni(); if (!m) return { n: 0 };
    let n = 0; for (const k of kisiler()) { try { await mesajGonder(k, 'sablonListe', m); n++; } catch (e) { hataYaz(e); } }
    if (!elle) { C.bildir.sonListe = trGun(); kaydet(); }
    serverAudit('Günlük kargo listesi gönderildi', bekleyen().length + ' sipariş · ' + n + ' kişi'); return { n, siparis: bekleyen().length };
  }
  setInterval(() => {
    if (C.bildir.liste === false || C.bildir.sonListe === trGun()) return;
    if (KL && !KL.bizde('online')) return; // liste kilidin sahibi sunucudan gider
    const t = TR(), m = t.getUTCHours() * 60 + t.getUTCMinutes(), h = dk(C.bildir.listeSaat) ?? 540;
    if (m >= h && m < h + 120) listeGonder(false).catch(hataYaz); else if (m >= h + 120) { C.bildir.sonListe = trGun(); kaydet(); }
  }, 30e3);

  /* ================= Sipariş kaydı (MARİFA satışı + online kayıt) ================= */
  function siparisNo(on) { const y = trGun().slice(0, 4), pre = on + '-' + y + '-'; let n = 0; for (const [id] of col('orders')) if (id.startsWith(pre)) n = Math.max(n, +id.slice(pre.length) || 0); return pre + String(n + 1).padStart(4, '0'); }
  function satisYaz(oid, d, yontem) {
    const at = nowISO(), gun = trGun(), lines = d.satirlar.map(l => { const p = (DOCS.get('products/' + l.pid) || {}).d; return { pid: p ? l.pid : '', name: l.n, var: l.var || '', priceK: l.fiyatK, qty: l.q, u: l.u === 'm' ? 'm' : 'a', roll: '', rem: '', svc: false, kdv: p ? (p.kdv ?? 20) : 20, ret: 0, del: l.q }; });
    const sub = d.satirlar.reduce((a, l) => a + (l.tutarK != null ? l.tutarK : l.fiyatK * l.q), 0) + (d.kargoK || 0), tot = d.tutarK;
    if (d.kargoK) lines.push({ pid: '', name: 'Kargo', var: '', priceK: d.kargoK, qty: 1, u: 'a', roll: '', rem: '', svc: true, kdv: 20, ret: 0, del: 1 });
    serverWrite('orders/' + oid, { at, date: gun, cid: '', type: 'card', status: 'ok', subK: sub, discK: Math.max(0, sub - tot), totalK: tot, lines, pays: [{ at, date: gun, amt: tot, method: yontem, kind: 'sale' }], returns: [], dels: [{ date: gun, all: 1 }], dowry: '', curtain: '', by: KANAL[d.kanal], due: '', prod: false, stage: 'alindi', ch: d.kanal, onl: d.id });
  }

  /* ================= Trendyol siparişleri ================= */
  const TY = () => X.ty && X.ty();
  async function tyGet(status) {
    const t = TY(), son = Date.now(), bas = son - 7 * 86400e3, out = [];
    for (let page = 0; page < 10; page++) {
      const r = await t.istek('GET', '/integration/order/sellers/' + encodeURIComponent(t.sid()) + '/orders?status=' + status + '&startDate=' + bas + '&endDate=' + son + '&page=' + page + '&size=50&orderByField=PackageLastModifiedDate&orderByDirection=DESC');
      const c = (r && r.content) || []; out.push(...c); if (c.length < 50 || page + 1 >= (r.totalPages || 1)) break;
    }
    return out;
  }
  function tyYeni(pk) {
    const id = 'ty-' + pk.id, bcMap = {}; for (const [pid, p] of col('products')) { const bc = String(p.tyBc || p.bc || '').trim(); if (bc) bcMap[bc] = pid; }
    const a = pk.shipmentAddress || {}, satirlar = (pk.lines || []).map(l => ({ pid: bcMap[String(l.barcode || '').trim()] || '', n: temiz(l.productName, 120), var: temiz([l.productColor, l.productSize].filter(Boolean).join(' · '), 60), q: Math.max(1, +l.quantity || 1), fiyatK: Math.round((+l.price || +l.amount || 0) * 100), bc: String(l.barcode || '') }));
    const d = { id, kanal: 'trendyol', no: 'TY-' + pk.orderNumber, at: nowISO(), ad: temiz(a.fullName || [pk.customerFirstName, pk.customerLastName].filter(Boolean).join(' '), 80), il: temiz(a.city, 40), ilce: temiz(a.district, 40), adres: temiz(a.fullAddress || a.address1, 300), tel: '', satirlar, kargoK: 0, tutarK: Math.round((+pk.totalPrice || 0) * 100), durum: 'yeni', firma: temiz(pk.cargoProviderName, 60), takip: String(pk.cargoTrackingNumber || ''), tyPkg: String(pk.id), tyLines: (pk.lines || []).map(l => ({ lineId: l.id, quantity: +l.quantity || 1 })), log: [{ d: 'yeni', at: nowISO(), by: 'Trendyol' }] };
    let oid = 'TY-' + String(pk.orderNumber).replace(/[^A-Za-z0-9_-]/g, ''); if (DOCS.has('orders/' + oid)) oid += '-' + pk.id;
    d.oid = oid; satisYaz(oid, d, 'trendyol'); serverWrite('online/' + id, d); C.ty.paket[pk.id] = id; kaydet();
    if (satirlar.some(l => !l.pid)) log('Trendyol siparişi ' + d.no + ': barkodu MARİFA’da olmayan ürün var');
    bildirSonra(d, 'yeni');
  }
  function durumYaz(id, durum, by, ek) { const x0 = DOCS.get('online/' + id); if (!x0) return null; const d = JSON.parse(JSON.stringify(x0.d)); d.durum = durum; Object.assign(d, ek || {}); d.log = [...(d.log || []), { d: durum, at: nowISO(), by }].slice(-20); serverWrite('online/' + id, d); return d; }
  let tyMesgul = false;
  async function tyCek() {
    const t = TY(); if (tyMesgul || !t || !t.bagli() || C.ty.siparis === false) return { yeni: 0 };
    if (KL && !KL.bizde('trendyol')) return { yeni: 0, baska: KL.durum('trendyol').sunucu }; // başka sunucu çekiyor
    tyMesgul = true; let yeni = 0;
    try {
      for (const st of ['Created', 'Picking', 'Invoiced']) for (const pk of await tyGet(st)) if (!C.ty.paket[pk.id] && tyYeniMi(pk.orderDate, C.ty.ilk, C.ty.tarihKaydirDk)) { tyYeni(pk); yeni++; }
      for (const pk of await tyGet('Cancelled,UnSupplied')) { const id = C.ty.paket[pk.id], d = id && (DOCS.get('online/' + id) || {}).d; if (d && d.durum !== 'iptal') { const n = durumYaz(id, 'iptal', 'Trendyol'); const o = (DOCS.get('orders/' + d.oid) || {}).d; if (o && o.status !== 'cancel') serverWrite('orders/' + d.oid, { ...o, status: 'cancel', cancelAt: nowISO(), cancelWhy: 'Trendyol iptal' }); if (d.durum !== 'kargo') bildirSonra(n, 'iptal'); } }
      for (const pk of await tyGet('Shipped,Delivered')) { const id = C.ty.paket[pk.id], d = id && (DOCS.get('online/' + id) || {}).d; if (d && (d.durum === 'yeni' || d.durum === 'paket')) durumYaz(id, 'kargo', 'Trendyol (kargo teslim aldı)', { takip: String(pk.cargoTrackingNumber || d.takip || ''), firma: temiz(pk.cargoProviderName || d.firma, 60), kargoAt: nowISO() }); }
      C.ty.son = { at: nowISO(), yeni }; delete C.ty.hata; kaydet(); return { yeni };
    } catch (e) { C.ty.hata = hataTR(e, 'Trendyol').slice(0, 200); C.ty.son = { at: nowISO(), yeni }; kaydet(); log('Trendyol sipariş: ' + e.message); throw e; }
    finally { tyMesgul = false; }
  }
  setTimeout(() => tyCek().catch(() => {}), 20e3); setInterval(() => tyCek().catch(() => {}), 3 * 60e3);
  async function tyPaketlendi(d) { const t = TY(); if (!t || !t.bagli() || !d.tyPkg) return; try { await t.istek('PUT', '/integration/order/sellers/' + encodeURIComponent(t.sid()) + '/shipment-packages/' + encodeURIComponent(d.tyPkg), { lines: d.tyLines || [], params: {}, status: 'Picking' }); } catch (e) { log('Trendyol paketlendi bildirimi: ' + e.message); } }

  /* ================= iyzico ================= */
  const iyzHazir = () => !!(C.site.iyz && C.site.iyz.key && C.site.iyz.secret);
  /* ---- Havale/EFT ve kapıda ödeme (Site paneli › Ödeme) ---- */
  const havaleAcik = () => !!(C.site.havale && C.site.havale.acik && C.site.havale.iban);
  const kapidaAcik = () => !!(C.site.kapida && C.site.kapida.acik);
  const ibanOk = s => { const t = String(s || '').replace(/\s+/g, '').toUpperCase(); if (!/^TR\d{24}$/.test(t)) return ''; const r = (t.slice(4) + t.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55)); let m = 0; for (const ch of r) m = (m * 10 + +ch) % 97; return m === 1 ? t : ''; };
  const ibanYaz = t => t.replace(/(.{4})/g, '$1 ').trim();
  function webNo() { const y = trGun().slice(0, 4), pre = 'WEB-' + y + '-'; let n = 0; for (const [id] of col('orders')) if (id.startsWith(pre)) n = Math.max(n, +id.slice(pre.length) || 0); for (const [, x] of col('online')) if (x && String(x.no || '').startsWith(pre)) n = Math.max(n, +String(x.no).slice(pre.length) || 0); return pre + String(n + 1).padStart(4, '0'); }
  /* ---- Vitrin ayarları (uygulamada Site paneli › Vitrin; settings.main.siteVitrin) ---- */
  const BLOKLAR = ['one', 'yeni', 'indirim', 'kategori', 'son'];
  function vitrinCikti() { const v = (ayar().siteVitrin) || {}, t = (x, n) => temiz(x, n);
    const bl = (Array.isArray(v.bloklar) ? v.bloklar : []).filter(b => b && BLOKLAR.includes(b.k)).map(b => ({ k: b.k, acik: b.acik !== false }));
    for (const k of BLOKLAR) if (!bl.some(b => b.k === k)) bl.push({ k, acik: k !== 'indirim' });
    const one = (Array.isArray(v.oneCikan) ? v.oneCikan : []).map(String).filter(id => { const p = (DOCS.get('products/' + id) || {}).d; return p && satilir(p); }).slice(0, 12);
    return { duyuru: t(v.duyuru, 140), heroBaslik: t(v.heroBaslik, 80), heroAlt: t(v.heroAlt, 160), heroBtn: t(v.heroBtn, 30), bloklar: bl, oneCikan: one }; }
  /* ---- Ziyaret sayaçları (kişisel veri yok: IP, çerez, telefon tutulmaz; yalnızca günlük sayılar ve ürün görüntülenme adedi) ---- */
  C.ist = C.ist || { g: {}, u: {} }; let istKirli = false;
  function istSay(t, pid) { C.ist = C.ist || { g: {}, u: {} }; const g = trGun(), d = C.ist.g[g] = C.ist.g[g] || { z: 0, u: 0, s: 0, o: 0 }; if (t in d) d[t]++; if (t === 'u' && pid && /^[A-Za-z0-9_-]{1,80}$/.test(pid)) { C.ist.u[pid] = (C.ist.u[pid] || 0) + 1; } istKirli = true; }
  setInterval(() => { if (!istKirli) return; istKirli = false; const ks = Object.keys(C.ist.g).sort(); for (const k of ks.slice(0, Math.max(0, ks.length - 90))) delete C.ist.g[k]; const us = Object.entries(C.ist.u); if (us.length > 2000) C.ist.u = Object.fromEntries(us.sort((a, b) => b[1] - a[1]).slice(0, 1000)); try { kaydet(); } catch (e) {} }, 60e3).unref();
  const iyzUrl = () => process.env.MARIFA_IYZ_URL || (C.site.iyz && C.site.iyz.canli ? 'https://api.iyzipay.com' : 'https://sandbox-api.iyzipay.com');
  const fiyat = k => { const s = parseFloat((k / 100).toFixed(2)).toString(); return s.includes('.') ? s : s + '.0'; };
  async function iyz(yol, obj) {
    const b = JSON.stringify(obj), rnd = Date.now() + crypto.randomBytes(6).toString('hex'), K = C.site.iyz;
    const sig = crypto.createHmac('sha256', K.secret).update(rnd + yol + b).digest('hex');
    const auth = 'IYZWSv2 ' + Buffer.from('apiKey:' + K.key + '&randomKey:' + rnd + '&signature:' + sig).toString('base64');
    const r = await istek(iyzUrl() + yol, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(b), Authorization: auth, 'x-iyzi-rnd': rnd, 'x-iyzi-client-version': 'marifa-1' } }, b);
    let j = {}; try { j = JSON.parse(r.body); } catch (e) { throw new Error('iyzico yanıtı okunamadı (' + r.status + ')'); } return j;
  }
  function tabanUrl(req) { const a = String(C.site.adres || CFG.publicUrl || '').replace(/\/+$/, ''); if (a) return a; const pr = req.socket.encrypted ? 'https' : (CFG.behindProxy && String(req.headers['x-forwarded-proto'] || '').split(',')[0]) || 'http'; return pr + '://' + String(req.headers.host || 'localhost').replace(/[^A-Za-z0-9.:\-\[\]]/g, ''); }

  function sepetHesap(sepet) {
    if (!Array.isArray(sepet) || !sepet.length || sepet.length > 30) throw new Error('Sepet boş');
    const st = stoklar(), satirlar = [];
    for (const it of sepet) {
      const pid = String(it.id || ''), q = Math.floor(+it.q), p = (DOCS.get('products/' + pid) || {}).d;
      if (!satilir(p)) throw new Error('Sepetteki bir ürün artık satışta değil');
      const u = VT.birim(p), kalan = VT.gorunenStok(st[pid], p, SA().guvenlikStok);
      if (!VT.miktarGecerli(q, u)) throw new Error(u === 'm' ? 'Metre en az 1, 0,5 m adımlarla seçilir' : 'Adet hatalı');
      if (q > kalan) throw new Error(p.name + ' için yeterli stok yok (kalan ' + (u === 'm' ? (kalan / 100).toLocaleString('tr-TR') + ' m' : kalan) + ')');
      if (satirlar.some(l => l.pid === pid)) throw new Error('Sepet hatalı');
      const fiyatK = VT.siteFiyatK(p), wb = p.webBilgi || {};
      satirlar.push({ pid, n: temiz(wb.baslik || p.name, 120), var: temiz(varyant(p), 60), q, u, fiyatK, tutarK: VT.satirTutarK(fiyatK, q, u), cat: p.cat || 'Genel' });
    }
    const ara = satirlar.reduce((a, l) => a + l.tutarK, 0), s = C.site, kargoK = s.ucretsizK && ara >= s.ucretsizK ? 0 : (s.kargoK || 0);
    return { satirlar, araK: ara, kargoK, tutarK: ara + kargoK };
  }
  function musteriAl(b) {
    const m = b.musteri || {}, o = b.onay || {}, mus = { ad: temiz(m.ad, 40), soyad: temiz(m.soyad, 40), tel: tel10(m.tel), eposta: temiz(m.eposta, 80).toLowerCase(), il: temiz(m.il, 40), ilce: temiz(m.ilce, 40), adres: temiz(m.adres, 300), tc: String(m.tc || '').replace(/\D/g, ''), not: temiz(m.not, 200) };
    const h = [];
    if (mus.ad.length < 2 || mus.soyad.length < 2) h.push('Ad ve soyad yazın'); if (!mus.tel) h.push('Cep telefonu 05XX XXX XX XX biçiminde olmalı');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mus.eposta)) h.push('E-posta adresini kontrol edin'); if (!mus.il || !mus.ilce || mus.adres.length < 10) h.push('İl, ilçe ve açık adres yazın');
    if (mus.tc && !tcOk(mus.tc)) h.push('T.C. kimlik numarası hatalı'); if (!o.onbilgi || !o.mesafeli || !o.kvkk) h.push('Ön bilgilendirme formu, mesafeli satış sözleşmesi ve KVKK metnini onaylayın');
    return { mus, h };
  }
  function siteOnaylandi(bid, r) {
    const b = C.bekle[bid]; if (!b) return null; if (b.oid) return b;
    const id = 'web-' + bid, oid = siparisNo('WEB');
    const d = { id, kanal: 'site', no: oid, at: nowISO(), ad: b.m.ad + ' ' + b.m.soyad, tel: '0' + b.m.tel, eposta: b.m.eposta, il: b.m.il, ilce: b.m.ilce, adres: b.m.adres, not: b.m.not || '', satirlar: b.h.satirlar.map(({ cat, ...l }) => l), kargoK: b.h.kargoK, tutarK: b.h.tutarK, durum: 'yeni', odeme: { yer: 'iyzico', id: String(r.paymentId || ''), taksit: r.installment || 1, inceleme: r.fraudStatus === 0 }, oid, log: [{ d: 'yeni', at: nowISO(), by: 'İnternet sitesi' }] };
    satisYaz(oid, d, 'online'); serverWrite('online/' + id, d); istSay('o');
    b.oid = oid; b.bitti = Date.now(); delete b.m.tc; kaydet();
    serverAudit('İnternet sitesi siparişi (kartla ödendi)', oid + ' · ' + TL(d.tutarK));
    bildirSonra(d, 'yeni');
    if (smsHazir() && X.sms()) X.sms()(d.tel, 'Sayın ' + d.ad + ', ' + magaza() + ' siparişiniz alındı. Sipariş no: ' + oid + ', tutar: ' + TL(d.tutarK) + '. Kargoya verildiğinde size bilgi vereceğiz.').catch(() => {});
    return b;
  }
  setInterval(() => { const n = Date.now(); for (const [id, x] of col('online')) if (x && x.durum === 'odeme' && x.odeme && x.odeme.sonGun && n > Date.parse(x.odeme.sonGun) + 86400e3) { durumYaz(id, 'iptal', 'Sistem', { iptalNeden: 'Havale/EFT süresinde gelmedi' }); serverAudit('Online sipariş kendiliğinden iptal (havale gelmedi)', x.no); } }, 3600e3).unref();
  setInterval(() => { const n = Date.now(); let d = false; for (const [k, b] of Object.entries(C.bekle)) if (n - (b.bitti || b.t) > (b.oid ? 7 : 1) * 86400e3) { delete C.bekle[k]; d = true; } if (d) kaydet(); }, 3600e3);

  /* ================= Ayırt, mağazadan al ================= */
  C.ayirt = C.ayirt || {};
  // Telefon eşleşirse mevcut müşteriye bağlanır (izinler eklenir, log tutulur); yoksa yeni müşteri açılır. KVKK kaydı src:'site'.
  function musteriBagla(m, onay) {
    const at = nowISO(), log = { at, src: 'site', proc: true, wa: !!onay.wa, mkt: !!onay.mkt };
    const ex = col('customers').find(([, c]) => c && !c.anon && tel10(c.phone) === m.tel);
    if (ex) { const [id, c0] = ex, c = JSON.parse(JSON.stringify(c0)), k = c.kvkk || {}; if (!k.proc) k.proc = at; if (onay.wa && !k.wa) k.wa = at; if (onay.mkt && !k.mkt) k.mkt = at; k.log = [...(k.log || []), log].slice(-50); c.kvkk = k; serverWrite('customers/' + id, c); return id; }
    const id = 'c' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
    serverWrite('customers/' + id, { name: (m.ad + ' ' + m.soyad).trim(), phone: '0' + m.tel, addr: '', at, src: 'site', kvkk: { proc: at, wa: onay.wa ? at : '', mkt: onay.mkt ? at : '', log: [log] } });
    return id;
  }
  function ayirtOnayla(bid, a, r) {
    const id = 'ay-' + bid; if ((DOCS.get('online/' + id) || {}).d) return (DOCS.get('online/' + id) || {}).d;
    const at = nowISO(), no = VT.ayirtNo(col('online').map(([, d]) => d.ayirtKod || ''), trGun().slice(0, 4)), cid = musteriBagla(a.m, a.onay || {});
    const d = { id, kanal: 'site', tip: 'ayirt', no, ayirtKod: no, at, ad: a.m.ad + ' ' + a.m.soyad, tel: '0' + a.m.tel, satirlar: a.h.satirlar.map(({ cat, ...l }) => l), kargoK: 0, tutarK: a.h.araK, kaporaK: r ? a.kaporaK : 0,
      sonTarih: VT.sonTarih(Date.now(), SA().ayirtSaat), durum: 'yeni', cid, dogrulandi: !!a.dogru, ...(r ? { odeme: { yer: 'iyzico', id: String(r.paymentId || ''), kapora: true } } : {}), log: [{ d: 'yeni', at, by: 'İnternet sitesi' }] };
    serverWrite('online/' + id, d);
    if (d.kaporaK) serverWrite('preorders/' + id, { cid, pid: d.satirlar[0].pid, desc: 'Online ayırtma ' + no + ' kaporası', depK: d.kaporaK, depM: 'card', st: 'wait', at, by: 'İnternet sitesi', online: id });
    serverAudit('İnternet sitesi ayırtması', no + ' · ' + TL(d.tutarK) + (d.kaporaK ? ' · kapora ' + TL(d.kaporaK) : '') + (d.dogrulandi ? '' : ' · telefon doğrulanmadı'));
    bildirSonra(d, 'yeni');
    if (smsHazir() && X.sms()) X.sms()(d.tel, 'Sayın ' + d.ad + ', ' + magaza() + ' ayırtmanız alındı. Ayırtma kodu: ' + no + '. Son teslim alma: ' + String(d.sonTarih).slice(0, 10).split('-').reverse().join('.') + '. Mağazada bu kodu gösterin.').catch(() => {});
    a.no = no; a.bitti = Date.now(); kaydet(); return d;
  }
  // Süresi dolan ayırtmalar: rezerv kalkar (kilidin sahibi sunucuda)
  function ayirtSuresi(kim) {
    if (KL && !KL.bizde('online') && !kim) return 0; let n = 0; const t = Date.now();
    for (const [id, d] of col('online')) if (d.tip === 'ayirt' && VT.AKTIF.includes(d.durum) && Date.parse(d.sonTarih) < t) { durumYaz(id, 'suresi_doldu', kim || 'Sistem'); n++; serverAudit('Ayırtma süresi doldu', d.no + (d.kaporaK ? ' · kapora ' + TL(d.kaporaK) + ' iade/mahsup bekliyor' : '')); }
    return n;
  }
  setInterval(() => { try { ayirtSuresi(null); } catch (e) { log('Ayırtma süre denetimi: ' + e.message); } }, 60e3);
  setInterval(() => { const n = Date.now(); let d = false; for (const [k, a] of Object.entries(C.ayirt)) if (n - (a.bitti || a.t) > (a.no ? 2 : 1) * 86400e3) { delete C.ayirt[k]; d = true; } if (d) kaydet(); }, 3600e3);
  const AYT = new Map(); // telefon başına saatte en fazla 5 ayırtma denemesi
  const telCok = tel => { const t = Date.now(), a = (AYT.get(tel) || []).filter(z => t - z < 3600e3); a.push(t); AYT.set(tel, a); return a.length > 5; };
  async function ayirtDevam(bid, a, req) {
    if (a.kaporaK > 0) {
      const adr = { address: saticiBilgi().adres || magaza(), contactName: a.m.ad + ' ' + a.m.soyad, city: 'Istanbul', country: 'Turkey' }, cb = tabanUrl(req) + '/api/site/iyzico';
      const istekO = { locale: 'tr', conversationId: bid, price: fiyat(a.kaporaK), basketId: bid, paymentGroup: 'PRODUCT', buyer: { id: 'M' + a.m.tel, name: a.m.ad, surname: a.m.soyad, identityNumber: '11111111111', email: a.m.eposta, gsmNumber: '+90' + a.m.tel, registrationAddress: adr.address, city: 'Istanbul', country: 'Turkey', ip: '127.0.0.1' }, shippingAddress: adr, billingAddress: adr, basketItems: [{ id: 'KAPORA', price: fiyat(a.kaporaK), name: 'Ayırtma kaporası', category1: 'Kapora', itemType: 'VIRTUAL' }], callbackUrl: cb, currency: 'TRY', paidPrice: fiyat(a.kaporaK), enabledInstallments: [1] };
      const r = await iyz('/payment/iyzipos/checkoutform/initialize/auth/ecom', istekO);
      if (r.status !== 'success' || !r.token || !r.paymentPageUrl) throw new Error('Ödeme sayfası açılamadı: ' + (r.errorMessage || 'iyzico hatası'));
      C.bekle[bid] = { t: Date.now(), tok: r.token, ayirt: true, m: a.m, h: a.h }; kaydet(); return { url: r.paymentPageUrl };
    }
    const d = ayirtOnayla(bid, a, null); return { no: d.no, sonTarih: d.sonTarih, tutarK: d.tutarK };
  }

  /* ================= Herkese açık site API ================= */
  const HIT = new Map();
  const cok = (ip, n) => { const t = Date.now(), a = (HIT.get(ip) || []).filter(z => t - z < 60e3); a.push(t); HIT.set(ip, a); return a.length > n; };
  setInterval(() => HIT.clear(), 10 * 60e3);
  function formOku(req) { return new Promise((ok, no) => { let s = ''; req.setEncoding('utf8'); req.on('data', c => { s += c; if (s.length > 8192) { no(new Error('big')); req.destroy(); } }); req.on('end', () => ok(Object.fromEntries(new URLSearchParams(s)))); req.on('error', no); }); }
  function yonlendir(res, yer) { res.writeHead(303, { Location: yer, 'Cache-Control': 'no-store' }); res.end(); }
  function saticiBilgi() { const s = C.site.satici || {}, a = ayar(); return { unvan: s.unvan || a.name || '', adres: s.adres || '', vkn: s.vkn || '', vd: s.vd || '', mersis: s.mersis || '', eposta: s.eposta || '', tel: s.tel || a.phone || '' }; }

  async function siteApi(req, res, u) {
    const p = u.pathname, M = req.method, ip = (CFG.behindProxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || '';
    if (cok(ip, 120)) return send(res, 429, { error: 'Çok fazla istek, biraz sonra deneyin' });
    if (!C.site.acik && p !== '/api/site/iyzico') return send(res, 503, { error: 'Site şu an kapalı', kapali: true });
    if (p === '/api/site/bilgi' && M === 'GET') { const a = ayar(); return send(res, 200, { magaza: magaza(), tel: a.phone || '', ig: (a.ig && a.ig.handle) || '', satici: saticiBilgi(), kargoK: C.site.kargoK || 0, ucretsizK: C.site.ucretsizK || 0, odeme: iyzHazir(), ayirt: SA().ayirtAcik !== false ? { saat: SA().ayirtSaat, kaporaYuzde: iyzHazir() ? Math.max(0, Math.min(50, SA().kaporaYuzde | 0)) : 0, adres: saticiBilgi().adres || a.address || '' } : null, sure: C.site.sure || '1–3 iş günü', test: !(C.site.iyz && C.site.iyz.canli), odemeler: { kart: iyzHazir(), havale: havaleAcik() ? { banka: C.site.havale.banka || '', alici: C.site.havale.alici || '', iban: ibanYaz(C.site.havale.iban), gun: C.site.havale.gun || 3 } : null, kapida: kapidaAcik() ? { ucretK: C.site.kapida.ucretK || 0, ustK: C.site.kapida.ustK || 0 } : null }, vitrin: vitrinCikti() }); }
    if (p === '/api/site/urunler' && M === 'GET') {
      const st = stoklar(), out = [];
      const g = SA().guvenlikStok;
      for (const [id, pr] of col('products')) if (satilir(pr)) { const f = DOCS.get('photos/' + id), wb = pr.webBilgi || {}, u = VT.birim(pr), ks = VT.gorunenStok(st[id], pr, g);
        out.push({ id, n: temiz(wb.baslik || pr.name, 120), v: varyant(pr), cat: pr.cat || '', p: VT.siteFiyatK(pr), u, stok: Math.min(u === 'm' ? 5000 : 99, ks), acik: temiz(wb.aciklama || pr.webAcik, 600), oz: (wb.ozellik || []).slice(0, 8).map(x => temiz(x, 90)), bk: temiz(wb.bakim, 200), slug: wb.slug || '', et: (wb.etiket || []).slice(0, 8).map(x => temiz(x, 30)), alt: temiz(wb.alt || pr.name, 120), t: String(pr.at || pr.created || '').slice(0, 10), img: f && f.d && f.d.img ? '/api/site/foto/' + id + '?v=' + (galeri(id) ? galeri(id).v : f.v) : '', gal: galeri(id) ? (galeri(id).d.acilar || []).slice(0, 8).map((_, i) => '/api/site/foto/' + id + '/' + (i + 1) + '?v=' + galeri(id).v) : [] }); }
      out.sort((a, b) => a.n.localeCompare(b.n, 'tr')); return send(res, 200, { urunler: out });
    }
    const fm = p.match(/^\/api\/site\/foto\/([A-Za-z0-9_\-]{1,80})(?:\/([1-8]))?$/);
    if (fm && M === 'GET') {
      // Fotoğraf stüdyosu galerisi varsa: ana fotoğraf yüksek çözünürlüklü sürüm, /1../8 açı fotoğrafları (galeri/<pid>, yalnızca sunucuda)
      const g = galeri(fm[1]), gd = g ? g.d : {}, kaynak = fm[2] ? (gd.acilar || [])[+fm[2] - 1] : gd.ana || ((DOCS.get('photos/' + fm[1]) || {}).d || {}).img;
      const pr = (DOCS.get('products/' + fm[1]) || {}).d, m = String(kaynak || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (!satilir(pr) || !m) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': m[1], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }); return res.end(Buffer.from(m[2], 'base64'));
    }
    if (p === '/api/site/odeme' && M === 'POST') {
      if (cok('o' + ip, 8)) return send(res, 429, { error: 'Çok fazla deneme, birkaç dakika sonra tekrar deneyin' });
      if (!iyzHazir()) return send(res, 503, { error: 'Kartla ödeme henüz açılmadı' });
      let b; try { b = await body(req, 16384); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
      const { mus, h } = musteriAl(b);
      if (h.length) return send(res, 400, { error: h.join('. ') });
      let hs; try { hs = sepetHesap(b.sepet); } catch (e) { return send(res, 409, { error: e.message }); }
      const bid = 'S' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase(), cb = tabanUrl(req) + '/api/site/iyzico';
      const adr = { address: mus.adres + ' ' + mus.ilce + '/' + mus.il, contactName: mus.ad + ' ' + mus.soyad, city: mus.il, country: 'Turkey' };
      const items = hs.satirlar.map(l => ({ id: l.pid, price: fiyat(l.tutarK), name: (l.n + (l.var ? ' ' + l.var : '') + (l.u === 'm' ? ' ' + (l.q / 100).toLocaleString('tr-TR') + ' m' : l.q > 1 ? ' x' + l.q : '')).slice(0, 120), category1: l.cat || 'Genel', itemType: 'PHYSICAL' }));
      if (hs.kargoK) items.push({ id: 'KARGO', price: fiyat(hs.kargoK), name: 'Kargo', category1: 'Kargo', itemType: 'VIRTUAL' });
      const istekO = { locale: 'tr', conversationId: bid, price: fiyat(hs.tutarK), basketId: bid, paymentGroup: 'PRODUCT', buyer: { id: 'M' + mus.tel, name: mus.ad, surname: mus.soyad, identityNumber: mus.tc || '11111111111', email: mus.eposta, gsmNumber: '+90' + mus.tel, registrationAddress: adr.address, city: mus.il, country: 'Turkey', ip: String(ip).replace(/^::ffff:/, '') }, shippingAddress: adr, billingAddress: adr, basketItems: items, callbackUrl: cb, currency: 'TRY', paidPrice: fiyat(hs.tutarK), enabledInstallments: [1, 2, 3, 6, 9] };
      try {
        const r = await iyz('/payment/iyzipos/checkoutform/initialize/auth/ecom', istekO);
        if (r.status !== 'success' || !r.token || !r.paymentPageUrl) return send(res, 502, { error: 'Ödeme sayfası açılamadı: ' + (r.errorMessage || 'iyzico hatası') });
        C.bekle[bid] = { t: Date.now(), tok: r.token, m: mus, h: hs }; kaydet();
        return send(res, 200, { url: r.paymentPageUrl, bid });
      } catch (e) { log('iyzico: ' + e.message); return send(res, 502, { error: 'Ödeme sistemine ulaşılamadı, lütfen tekrar deneyin' }); }
    }
    if (p === '/api/site/olay' && M === 'POST') { // ziyaret sayacı: z=sayfa, u=ürün, s=sepete ekleme
      if (cok('e' + ip, 120)) return send(res, 204, null);
      let b; try { b = await body(req, 512); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
      if (['z', 'u', 's'].includes(b.t)) istSay(b.t, b.t === 'u' ? String(b.id || '') : ''); return send(res, 200, { ok: true });
    }
    if (p === '/api/site/siparis' && M === 'POST') { // Havale/EFT ya da kapıda ödeme ile sipariş
      if (cok('o' + ip, 8)) return send(res, 429, { error: 'Çok fazla deneme, birkaç dakika sonra tekrar deneyin' });
      let b; try { b = await body(req, 16384); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
      const yon = b.yontem === 'havale' ? 'havale' : b.yontem === 'kapida' ? 'kapida' : '';
      if (!yon || (yon === 'havale' && !havaleAcik()) || (yon === 'kapida' && !kapidaAcik())) return send(res, 400, { error: 'Bu ödeme yöntemi şu an kullanılamıyor' });
      const { mus, h } = musteriAl(b); if (h.length) return send(res, 400, { error: h.join('. ') });
      let hs; try { hs = sepetHesap(b.sepet); } catch (e) { return send(res, 409, { error: e.message }); }
      const ucretK = yon === 'kapida' ? (C.site.kapida.ucretK || 0) : 0, tutarK = hs.tutarK + ucretK;
      if (yon === 'kapida' && C.site.kapida.ustK && tutarK > C.site.kapida.ustK) return send(res, 400, { error: 'Kapıda ödeme en çok ' + TL(C.site.kapida.ustK) + ' tutarındaki siparişlerde kullanılabilir' });
      const oid = webNo(), id = 'web-' + oid.replace(/[^A-Za-z0-9]/g, '');
      const satirlar = hs.satirlar.map(({ cat, ...l }) => l); if (ucretK) satirlar.push({ pid: '', n: 'Kapıda ödeme hizmet bedeli', var: '', q: 1, u: 'a', fiyatK: ucretK, tutarK: ucretK });
      const d = { id, kanal: 'site', no: oid, at: nowISO(), ad: mus.ad + ' ' + mus.soyad, tel: '0' + mus.tel, eposta: mus.eposta, il: mus.il, ilce: mus.ilce, adres: mus.adres, not: mus.not || '', satirlar, kargoK: hs.kargoK, tutarK, durum: yon === 'havale' ? 'odeme' : 'yeni', odeme: { yer: yon, ucretK, sonGun: yon === 'havale' ? new Date(Date.now() + (C.site.havale.gun || 3) * 86400e3).toISOString() : '' }, oid, log: [{ d: yon === 'havale' ? 'odeme' : 'yeni', at: nowISO(), by: 'İnternet sitesi' }] };
      if (yon === 'kapida') satisYaz(oid, d, 'kapida');
      serverWrite('online/' + id, d); istSay('o');
      serverAudit('İnternet sitesi siparişi (' + (yon === 'havale' ? 'havale/EFT bekleniyor' : 'kapıda ödeme') + ')', oid + ' · ' + TL(tutarK));
      bildirSonra(d, 'yeni');
      const hv = C.site.havale || {};
      if (smsHazir() && X.sms()) X.sms()(d.tel, 'Sayın ' + d.ad + ', ' + magaza() + ' siparişiniz alındı. No: ' + oid + ', tutar: ' + TL(tutarK) + '. ' + (yon === 'havale' ? 'Lütfen ' + (hv.gun || 3) + ' gün içinde ' + ibanYaz(hv.iban) + ' (' + (hv.alici || '') + ') hesabına açıklamaya ' + oid + ' yazarak gönderin.' : 'Ödemeyi teslimatta yapacaksınız.')).catch(() => {});
      return send(res, 200, { no: oid, yontem: yon, tutarK, havale: yon === 'havale' ? { banka: hv.banka || '', alici: hv.alici || '', iban: ibanYaz(hv.iban), gun: hv.gun || 3 } : null });
    }
    if (p === '/api/site/ayirt' && M === 'POST') {
      if (SA().ayirtAcik === false) return send(res, 503, { error: 'Ayırtma şu an kapalı' });
      if (cok('y' + ip, 6)) return send(res, 429, { error: 'Çok fazla deneme, birkaç dakika sonra tekrar deneyin' });
      let b; try { b = await body(req, 16384); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
      if (b.web) return send(res, 400, { error: 'Geçersiz istek' }); // bal küpü alanı (botlar doldurur)
      const m0 = b.musteri || {}, o = b.onay || {}, m = { ad: temiz(m0.ad, 40), soyad: temiz(m0.soyad, 40), tel: tel10(m0.tel), eposta: temiz(m0.eposta, 80).toLowerCase() }, h = [];
      if (m.ad.length < 2 || m.soyad.length < 2) h.push('Ad ve soyad yazın'); if (!m.tel) h.push('Cep telefonu 05XX XXX XX XX biçiminde olmalı');
      if (!o.kvkk) h.push('KVKK aydınlatma metnini onaylayın');
      let hs; try { hs = sepetHesap(b.sepet); } catch (e) { return send(res, 409, { error: e.message }); }
      const kap = iyzHazir() ? VT.kaporaK(hs.araK, SA().kaporaYuzde) : 0;
      if (kap && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.eposta)) h.push('Kapora ödemesi için e-posta adresi gerekli');
      if (h.length) return send(res, 400, { error: h.join('. ') });
      if (telCok(m.tel)) return send(res, 429, { error: 'Bu telefonla çok fazla ayırtma denendi, bir saat sonra tekrar deneyin' });
      const bid = 'Y' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase(), a = { t: Date.now(), m, h: hs, onay: { wa: !!o.wa, mkt: !!o.mkt }, kaporaK: kap, deneme: 0 };
      if (smsHazir() && X.sms()) { const kod = String(crypto.randomInt(100000, 1000000)); a.kodH = sha(kod); C.ayirt[bid] = a; kaydet();
        try { await X.sms()('0' + m.tel, magaza() + ' ayırtma doğrulama kodunuz: ' + kod + '. Kodu kimseyle paylaşmayın.'); } catch (e) { delete C.ayirt[bid]; kaydet(); return send(res, 502, { error: 'Doğrulama kodu gönderilemedi, lütfen tekrar deneyin' }); }
        return send(res, 200, { bid, dogrula: true }); }
      C.ayirt[bid] = a; kaydet(); // SMS bağlı değilse doğrulamasız (mağaza telefonla arar)
      try { return send(res, 200, { bid, ...(await ayirtDevam(bid, a, req)) }); } catch (e) { log('Ayırtma: ' + e.message); return send(res, 502, { error: e.message.startsWith('Ödeme') ? e.message : 'Ayırtma şu an alınamadı, lütfen tekrar deneyin' }); }
    }
    if (p === '/api/site/ayirt-dogrula' && M === 'POST') {
      if (cok('d' + ip, 10)) return send(res, 429, { error: 'Çok fazla deneme' });
      let b; try { b = await body(req, 2048); } catch (e) { return send(res, 400, { error: 'Geçersiz istek' }); }
      const bid = String(b.bid || ''), a = C.ayirt[bid]; if (!a || !a.kodH) return send(res, 404, { error: 'Ayırtma bulunamadı, baştan deneyin' });
      if (a.no) return send(res, 200, { no: a.no });
      if (Date.now() - a.t > 15 * 60e3) return send(res, 410, { error: 'Kodun süresi doldu, baştan deneyin' });
      if ((a.deneme || 0) >= 5) return send(res, 429, { error: 'Çok fazla hatalı deneme, baştan deneyin' });
      if (!crypto.timingSafeEqual(Buffer.from(sha(String(b.kod || '').trim())), Buffer.from(a.kodH))) { a.deneme = (a.deneme || 0) + 1; kaydet(); return send(res, 400, { error: 'Kod hatalı' }); }
      a.dogru = true; kaydet();
      try { return send(res, 200, { bid, ...(await ayirtDevam(bid, a, req)) }); } catch (e) { log('Ayırtma: ' + e.message); return send(res, 502, { error: 'Ayırtma şu an alınamadı, lütfen tekrar deneyin' }); }
    }
    if (p === '/api/site/iyzico' && M === 'POST') { // müşterinin tarayıcısı iyzico'dan buraya döner; sonuç iyzico'ya sorularak doğrulanır
      let f; try { f = await formOku(req); } catch (e) { return yonlendir(res, '/site.html#odeme=hata'); }
      const tok = String(f.token || ''), e = Object.entries(C.bekle).find(([, b]) => b.tok === tok); if (!tok || !e) return yonlendir(res, '/site.html#odeme=hata');
      const [bid, b] = e; if (b.oid) return yonlendir(res, '/site.html#' + (b.ayirt ? 'ayirt=' : 'siparis=') + encodeURIComponent(b.oid));
      try {
        const r = await iyz('/payment/iyzipos/checkoutform/auth/ecom/detail', { locale: 'tr', conversationId: bid, token: tok });
        if (r.signature) { const s = crypto.createHmac('sha256', C.site.iyz.secret).update([r.paymentStatus, r.paymentId, r.currency, r.basketId, r.conversationId, r.paidPrice, r.price, r.token].join(':')).digest('hex'); if (s !== r.signature) log('iyzico imza farklı (' + bid + '), sonuç doğrudan iyzico’dan alındığı için ödeme durumuna göre işlem yapıldı'); }
        if (b.ayirt) { const a = C.ayirt[bid]; if (a && r.status === 'success' && r.paymentStatus === 'SUCCESS' && r.basketId === bid && Math.round(parseFloat(r.price) * 100) === a.kaporaK && r.fraudStatus !== -1) { const d = ayirtOnayla(bid, a, r); b.oid = d.no; b.bitti = Date.now(); kaydet(); return yonlendir(res, '/site.html#ayirt=' + encodeURIComponent(d.no)); } }
        else if (r.status === 'success' && r.paymentStatus === 'SUCCESS' && r.basketId === bid && Math.round(parseFloat(r.price) * 100) === b.h.tutarK && r.fraudStatus !== -1) { siteOnaylandi(bid, r); return yonlendir(res, '/site.html#siparis=' + encodeURIComponent(b.oid)); }
        b.hata = (r.errorMessage || r.paymentStatus || 'ödeme alınamadı').slice(0, 160); kaydet(); return yonlendir(res, '/site.html#odeme=' + encodeURIComponent(b.hata));
      } catch (er) { log('iyzico sonuç: ' + er.message); return yonlendir(res, '/site.html#odeme=hata'); }
    }
    return send(res, 404, { error: 'not-found' });
  }

  /* ================= Personel ve sahip API ================= */
  const genel = () => ({ siteAcik: !!C.site.acik, adres: C.site.adres || CFG.publicUrl || '', iyzico: iyzHazir(), canli: !!(C.site.iyz && C.site.iyz.canli), wa: waHazir(), sms: smsHazir(), ty: !!(TY() && TY().bagli()), tySiparis: C.ty.siparis !== false, tySon: C.ty.son || null, tyHata: C.ty.hata || '', sonHata: C.bildir.sonHata || null, kilit: KL ? { online: KL.durum('online'), trendyol: KL.durum('trendyol') } : null });
  async function personelApi(req, res, u, se) {
    const p = u.pathname, M = req.method, y = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null;
    if (!y || !y.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
    if (p === '/api/online/durum') return send(res, 200, { ...genel(), sorumlu: y.isAdmin || kisiler().some(k => k.uid === se.uid) || !kisiler().some(k => k.uid) });
    if (p === '/api/online/isaretle' && M === 'POST') {
      const b = await body(req, 4096), id = String(b.id || ''), d = (DOCS.get('online/' + id) || {}).d, yeni = String(b.durum || '');
      if (!d) return send(res, 404, { error: 'Sipariş bulunamadı' });
      if (d.durum === 'iptal') return send(res, 409, { error: 'Bu sipariş iptal edilmiş' });
      if (d.tip === 'ayirt') {
        if (!['hazir', 'teslim', 'iptal', 'yeni'].includes(yeni)) return send(res, 400, { error: 'Geçersiz durum' });
        if (d.durum === 'teslim') return send(res, 409, { error: 'Bu ayırtma teslim edilmiş' });
        if ((yeni === 'iptal' || yeni === 'yeni') && !y.isAdmin) return send(res, 403, { error: 'Ayırtmayı iptal etmeyi ya da geri almayı yalnızca yönetici yapabilir' });
        if (yeni === 'teslim' && !(b.oid && (DOCS.get('orders/' + String(b.oid)) || {}).d)) return send(res, 400, { error: 'Teslim için satış kaydı gerekli' });
        const by0 = (DOCS.get('users/' + se.uid) || {}).d, kim0 = (by0 && by0.name) || se.email || '';
        durumYaz(id, yeni, kim0, yeni === 'teslim' ? { teslimAt: nowISO(), teslimBy: kim0, oid: temiz(b.oid, 40) } : yeni === 'hazir' ? { hazirAt: nowISO(), hazirBy: kim0 } : {});
        serverAudit('Ayırtma: ' + { hazir: 'hazırlandı', teslim: 'teslim edildi', iptal: 'iptal edildi', yeni: 'geri alındı' }[yeni], d.no, se.uid, se.email);
        if (yeni === 'hazir' && smsHazir() && X.sms() && d.tel) X.sms()(d.tel, 'Sayın ' + d.ad + ', ' + d.no + ' kodlu ayırtmanız hazır. ' + magaza() + ' mağazasından teslim alabilirsiniz.').catch(() => {});
        if (yeni === 'iptal') bildirSonra(d, 'iptal');
        return send(res, 200, { ok: true });
      }
      if (d.durum === 'odeme') { // havale/EFT bekleyen sipariş: yalnızca yönetici "ödeme geldi" ya da "iptal" der
        if (!y.isAdmin) return send(res, 403, { error: 'Havale onayını yalnızca yönetici yapabilir' });
        const by1 = (DOCS.get('users/' + se.uid) || {}).d, kim1 = (by1 && by1.name) || se.email || '';
        if (yeni === 'odemeGeldi') { satisYaz(d.no, d, 'havale'); durumYaz(id, 'yeni', kim1, { odeme: { ...(d.odeme || {}), gelenAt: nowISO(), gelenBy: kim1 } }); serverAudit('Online sipariş: havale/EFT ödemesi geldi', d.no + ' · ' + TL(d.tutarK), se.uid, se.email);
          if (smsHazir() && X.sms() && d.tel) X.sms()(d.tel, 'Sayın ' + d.ad + ', ' + d.no + ' numaralı siparişinizin ödemesi alındı, hazırlanıyor. ' + magaza()).catch(() => {}); return send(res, 200, { ok: true }); }
        if (yeni === 'iptal') { durumYaz(id, 'iptal', kim1, { iptalNeden: 'Havale/EFT ödemesi gelmedi' }); serverAudit('Online sipariş iptal (havale gelmedi)', d.no, se.uid, se.email); bildirSonra(d, 'iptal'); return send(res, 200, { ok: true }); }
        return send(res, 409, { error: 'Önce havale/EFT ödemesini onaylayın' });
      }
      if (!['paket', 'kargo', 'yeni'].includes(yeni)) return send(res, 400, { error: 'Geçersiz durum' });
      if (yeni === 'yeni' && !y.isAdmin) return send(res, 403, { error: 'Geri almayı yalnızca yönetici yapabilir' });
      const by = (DOCS.get('users/' + se.uid) || {}).d, kim = (by && by.name) || se.email || '';
      const ek = yeni === 'paket' ? { paketAt: nowISO(), paketBy: kim } : yeni === 'kargo' ? { kargoAt: nowISO(), kargoBy: kim, firma: temiz(b.firma || d.firma, 60), takip: temiz(b.takip || d.takip, 60) } : {};
      const n = durumYaz(id, yeni, kim, ek); serverAudit('Online sipariş: ' + { paket: 'paketlendi', kargo: 'kargoya teslim edildi', yeni: 'geri alındı' }[yeni], d.no, se.uid, se.email);
      if (yeni === 'paket' && d.kanal === 'trendyol') tyPaketlendi(d);
      if (yeni === 'kargo' && d.kanal === 'site' && smsHazir() && X.sms() && d.tel) X.sms()(d.tel, 'Sayın ' + d.ad + ', ' + d.no + ' numaralı siparişiniz kargoya verildi.' + (n.firma ? ' Kargo: ' + n.firma + '.' : '') + (n.takip ? ' Takip no: ' + n.takip + '.' : '') + ' ' + magaza()).catch(() => {});
      return send(res, 200, { ok: true });
    }
    if (!y.isAdmin) return send(res, 403, { error: 'Yalnızca yönetici' });
    if (p === '/api/online/istatistik' && M === 'GET') {
      const gun = []; for (let i = 29; i >= 0; i--) { const t = new Date(Date.now() + 3 * 3600e3 - i * 86400e3).toISOString().slice(0, 10); gun.push({ g: t, ...(C.ist.g[t] || { z: 0, u: 0, s: 0, o: 0 }) }); }
      const en = Object.entries(C.ist.u).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => ({ id, n, ad: ((DOCS.get('products/' + id) || {}).d || {}).name || '(silinmiş ürün)' }));
      let sitede = 0, fotosuz = 0, stoksuz = 0; const st = stoklar(); for (const [id, pr] of col('products')) if (satilir(pr)) { sitede++; if (!DOCS.get('photos/' + id)) fotosuz++; if ((st[id] || 0) <= 0) stoksuz++; }
      const bek = col('online').filter(([, x]) => x && x.durum === 'odeme').length;
      return send(res, 200, { gun, en, sitede, fotosuz, stoksuz, havaleBekleyen: bek, ...genel() });
    }
    if (p === '/api/online/ayirt-tara' && M === 'POST') return send(res, 200, { n: ayirtSuresi('Yönetici') });
    if (p === '/api/online/simdi' && M === 'POST') { try { return send(res, 200, await tyCek()); } catch (e) { return send(res, 502, { error: hataTR(e, 'Trendyol') }); } }
    if (p === '/api/online/ayar' && M === 'GET') { const s = C.site, b = C.bildir, w = b.wa || {}; return send(res, 200, { ...genel(), site: { acik: !!s.acik, adres: s.adres || '', kargoK: s.kargoK || 0, ucretsizK: s.ucretsizK || 0, sure: s.sure || '', satici: s.satici || {}, havale: s.havale || { acik: false, iban: '', alici: '', banka: '', gun: 3 }, kapida: s.kapida || { acik: false, ucretK: 0, ustK: 0 }, iyzKey: s.iyz && s.iyz.key ? s.iyz.key.slice(0, 6) + '…' : '' }, bildir: { kisiler: b.kisiler || [], kanal: b.kanal || 'wa', arama: b.arama !== false, aramaBas: b.aramaBas || '09:00', aramaBit: b.aramaBit || '21:00', liste: b.liste !== false, listeSaat: b.listeSaat || '09:00', wa: { phoneId: w.phoneId || '', dil: w.dil || 'tr', sablonSiparis: w.sablonSiparis || 'marifa_yeni_siparis', sablonListe: w.sablonListe || 'marifa_kargo_listesi', token: w.token ? 'kayıtlı' : '' } } }); }
    if (!y.isOwner) return send(res, 403, { error: 'Yalnızca mağaza sahibi' });
    if (p === '/api/online/ayar' && M === 'POST') {
      const b = await body(req, 32768), sa = (s, n) => temiz(s, n), saat = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || '')) ? String(s) : null, kur = v => { const n = Math.round(parseFloat(String(v || 0).replace(/\./g, '').replace(',', '.')) * 100); return n >= 0 && n < 1e9 ? n : 0; };
      if (b.site) {
        const s = b.site, adres = String(s.adres || '').trim().replace(/\/+$/, '');
        if (adres && !/^https:\/\/[A-Za-z0-9.\-]+(:\d+)?$/.test(adres)) return send(res, 400, { error: 'Site adresi https:// ile başlamalı (ör. https://magaza.alanadiniz.com)' });
        C.site.acik = !!s.acik; C.site.adres = adres; C.site.kargoK = kur(s.kargo); C.site.ucretsizK = kur(s.ucretsiz); C.site.sure = sa(s.sure, 40);
        const st = s.satici || {}; C.site.satici = { unvan: sa(st.unvan, 120), adres: sa(st.adres, 250), vkn: sa(st.vkn, 20), vd: sa(st.vd, 60), mersis: sa(st.mersis, 20), eposta: sa(st.eposta, 80), tel: sa(st.tel, 20) };
        if (s.iyzKey && s.iyzSecret) C.site.iyz = { key: String(s.iyzKey).trim(), secret: String(s.iyzSecret).trim(), canli: !!s.canli }; else if (C.site.iyz) C.site.iyz.canli = !!s.canli;
        if (s.iyzKaldir) delete C.site.iyz;
        if (C.site.acik && !(C.site.satici.unvan && C.site.satici.adres && C.site.satici.eposta && C.site.satici.tel)) return send(res, 400, { error: 'Siteyi açmak için satıcı unvanı, adres, e-posta ve telefon gerekli (yasal zorunluluk)' });
      }
      if (b.odeme) {
        const o = b.odeme, hv = o.havale || {}, kp = o.kapida || {};
        if (hv.acik) { const ib = ibanOk(hv.iban); if (!ib) return send(res, 400, { error: 'IBAN geçersiz (TR ile başlayan 26 karakter olmalı)' }); if (temiz(hv.alici, 80).length < 3) return send(res, 400, { error: 'Havale için hesap sahibinin adını yazın' }); }
        C.site.havale = { acik: !!hv.acik, iban: ibanOk(hv.iban) || '', alici: sa(hv.alici, 80), banka: sa(hv.banka, 60), gun: Math.max(1, Math.min(7, parseInt(hv.gun, 10) || 3)) };
        C.site.kapida = { acik: !!kp.acik, ucretK: kur(kp.ucret), ustK: kur(kp.ust) };
      }
      if (b.bildir) {
        const n = b.bildir, ks = (Array.isArray(n.kisiler) ? n.kisiler : []).slice(0, 8).map(k => ({ ad: sa(k.ad, 40), tel: tel10(k.tel) ? '0' + tel10(k.tel) : '', uid: /^[A-Za-z0-9]{1,40}$/.test(String(k.uid || '')) ? String(k.uid) : '' }));
        if (ks.some(k => !k.tel)) return send(res, 400, { error: 'Bildirim kişilerinin telefonlarını 05XX… biçiminde yazın' });
        C.bildir.kisiler = ks; C.bildir.kanal = ['wa', 'sms', 'ikisi'].includes(n.kanal) ? n.kanal : 'wa'; C.bildir.arama = n.arama !== false; C.bildir.liste = n.liste !== false;
        C.bildir.aramaBas = saat(n.aramaBas) || '09:00'; C.bildir.aramaBit = saat(n.aramaBit) || '21:00'; C.bildir.listeSaat = saat(n.listeSaat) || '09:00';
        const w = n.wa || {}, eski = C.bildir.wa || {};
        if (w.kaldir) delete C.bildir.wa;
        else if (w.phoneId || w.token || eski.token) {
          if (w.phoneId && !/^\d{5,25}$/.test(String(w.phoneId))) return send(res, 400, { error: 'WhatsApp telefon numarası kimliği (Phone number ID) yalnızca rakam olmalı' });
          const ad = s => /^[a-z0-9_]{1,512}$/.test(String(s || '')) ? String(s) : null;
          C.bildir.wa = { token: w.token ? String(w.token).trim() : eski.token, phoneId: String(w.phoneId || eski.phoneId || ''), dil: /^[a-z]{2}(_[A-Z]{2})?$/.test(String(w.dil || '')) ? w.dil : 'tr', sablonSiparis: ad(w.sablonSiparis) || 'marifa_yeni_siparis', sablonListe: ad(w.sablonListe) || 'marifa_kargo_listesi' };
        }
      }
      if (b.ty) { if (b.ty.siparis !== false && C.ty.siparis === false) C.ty.ilk = Date.now(); C.ty.siparis = b.ty.siparis !== false; }
      const acik = !!C.site.acik || kisiler().length > 0;
      if (KL && acik) { try { KL.al('online', !!b.zorla); } catch (e) { C = rd(); C.site = C.site || {}; C.bildir = C.bildir || {}; C.ty = C.ty || {}; C.ty.paket = C.ty.paket || {}; C.bekle = C.bekle || {}; return send(res, 409, { error: e.message, kilit: true }); } }
      if (KL && !acik) KL.birak('online');
      kaydet(); serverAudit('Online satış ayarları değişti', (b.site ? 'site ' + (C.site.acik ? 'açık' : 'kapalı') : '') + (b.odeme ? ' · havale ' + (C.site.havale.acik ? 'açık' : 'kapalı') + ', kapıda ' + (C.site.kapida.acik ? 'açık' : 'kapalı') : '') + (b.bildir ? ' · bildirim ' + kisiler().length + ' kişi' : '')); return send(res, 200, { ok: true, ...genel() });
    }
    if (p === '/api/online/kilit' && M === 'POST') { // sahibin onayıyla kilidi bu sunucuya al
      const b = await body(req, 512), k = ['online', 'trendyol'].includes(b.k) ? b.k : null; if (!k || !KL) return send(res, 400, { error: 'Geçersiz' });
      KL.al(k, true); serverAudit('Entegrasyon kilidi bu sunucuya alındı', k, se.uid, se.email); return send(res, 200, { ok: true, kilit: KL.durum(k) });
    }
    if (p === '/api/online/dene' && M === 'POST') {
      const b = await body(req, 2048), k = kisiler()[0]; if (!k) return send(res, 400, { error: 'Önce bildirim kişisi ekleyin' });
      try {
        if (b.tur === 'mesaj') return send(res, 200, { kanal: await mesajGonder(k, 'sablonSiparis', 'MARİFA deneme: online sipariş bildirimi çalışıyor.') });
        if (b.tur === 'arama') return send(res, 200, { kod: await ara(k.tel, 'Merhaba. Bu, ' + magaza() + ' sipariş bildirimi denemesidir.') });
        if (b.tur === 'liste') { const r = await listeGonder(true); return send(res, 200, r.siparis ? r : { n: 0, bilgi: 'Bekleyen sipariş yok; liste gönderilmedi.' }); }
      } catch (e) { return send(res, 400, { error: hataTR(e) }); }
      return send(res, 400, { error: 'Geçersiz' });
    }
    return send(res, 404, { error: 'not-found' });
  }

  if (KL) KL.kaydet('online', () => !!C.site.acik || kisiler().length > 0);
  if (X.paylas) X.paylas({ waGonder: (no, sablon, metin) => waGonder(no, sablon, metin), waHazir: () => waHazir(), smsHazir: () => smsHazir() }); // bakım hatırlatmaları (bakim.js) aynı WhatsApp hesabını kullanır
  /* ================= Arama motorları: robots, sitemap, ürün sayfaları ================= */
  function seo(req, res, u) {
    if (!C.site.acik) return false; const p = u.pathname, taban = tabanUrl(req), urunler = col('products').filter(([, x]) => satilir(x));
    if (p === '/robots.txt') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + taban + '/sitemap.xml\n'); return true; }
    if (p === '/sitemap.xml') { const xe = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + xe(taban + '/') + '</loc></url>' + urunler.map(([id, x]) => '<url><loc>' + xe(taban + '/urun/' + ((x.webBilgi || {}).slug || id)) + '</loc></url>').join('') + '</urlset>'); return true; }
    if (p === '/feed.xml') { // Google Merchant Center / Meta katalog ürün akışı (RSS 2.0 + g: alanları); maliyet ve stok sayısı yazılmaz
      const xe = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), st = stoklar(), fy = k => (Math.floor(k / 100)) + '.' + String(k % 100).padStart(2, '0') + ' TRY';
      const gtin = b => /^\d{8}$|^\d{12,14}$/.test(String(b || '')) && !/^2/.test(String(b)) ? String(b) : '';
      const ogeler = urunler.map(([id, x]) => { const wb = x.webBilgi || {}, f = DOCS.get('photos/' + id), k = VT.siteFiyatK(x), mt = VT.birim(x) === 'm', ks = VT.gorunenStok(st[id], x, SA().guvenlikStok);
        return '<item><g:id>' + xe(id) + '</g:id><title>' + xe((wb.baslik || x.name || '').slice(0, 150)) + '</title><description>' + xe((wb.aciklama || x.name || '').slice(0, 5000)) + '</description><link>' + xe(taban + '/urun/' + (wb.slug || id)) + '</link>'
          + (f && f.d && f.d.img ? '<g:image_link>' + xe(taban + '/api/site/foto/' + id) + '</g:image_link>' : '') + ((galeri(id) ? (galeri(id).d.acilar || []) : []).slice(0, 8).map((_, i) => '<g:additional_image_link>' + xe(taban + '/api/site/foto/' + id + '/' + (i + 1)) + '</g:additional_image_link>').join(''))
          + '<g:price>' + fy(k) + '</g:price>' + (mt ? '<g:unit_pricing_measure>1 m</g:unit_pricing_measure><g:unit_pricing_base_measure>1 m</g:unit_pricing_base_measure>' : '') + '<g:availability>' + (ks >= (mt ? 100 : 1) ? 'in_stock' : 'out_of_stock') + '</g:availability><g:condition>new</g:condition><g:brand>' + xe(x.brand || magaza()) + '</g:brand>'
          + (gtin(x.bc) ? '<g:gtin>' + gtin(x.bc) + '</g:gtin>' : '<g:identifier_exists>no</g:identifier_exists>') + (x.cat ? '<g:product_type>' + xe(x.cat) + '</g:product_type>' : '') + (x.color ? '<g:color>' + xe(x.color) + '</g:color>' : '') + (x.size ? '<g:size>' + xe(x.size) + '</g:size>' : '') + '</item>'; }).join('');
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' });
      res.end('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>' + xe(magaza()) + '</title><link>' + xe(taban + '/') + '</link><description>' + xe(magaza() + ' ürünleri') + '</description>' + ogeler + '</channel></rss>'); return true; }
    const m = p.match(/^\/urun\/([a-z0-9-]{1,80})$/); if (!m) return false;
    const e = urunler.find(([id, x]) => (x.webBilgi || {}).slug === m[1] || id === m[1]); if (!e) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); res.end('<!DOCTYPE html><meta charset="utf-8"><title>Ürün bulunamadı</title><p>Ürün bulunamadı. <a href="/">Mağazaya dön</a></p>'); return true; }
    const [id, x] = e, wb = x.webBilgi || {}, h = t => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), url = taban + '/urun/' + (wb.slug || id), f = DOCS.get('photos/' + id), img = f && f.d && f.d.img ? taban + '/api/site/foto/' + id : '';
    const stok = VT.gorunenStok(stoklar()[id], x, SA().guvenlikStok), ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: wb.baslik || x.name, description: wb.aciklama || '', image: img || undefined, sku: x.bc || id, offers: { '@type': 'Offer', priceCurrency: 'TRY', price: (VT.siteFiyatK(x) / 100).toFixed(2), availability: 'https://schema.org/' + (stok > 0 ? 'InStock' : 'OutOfStock'), url } }).replace(/</g, '\\u003c');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
    res.end('<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + h((wb.seo && wb.seo.t) || wb.baslik || x.name) + ' · ' + h(magaza()) + '</title><meta name="description" content="' + h((wb.seo && wb.seo.d) || wb.aciklama || '') + '"><link rel="canonical" href="' + h(url) + '"><meta property="og:type" content="product"><meta property="og:title" content="' + h(wb.baslik || x.name) + '"><meta property="og:url" content="' + h(url) + '">' + (img ? '<meta property="og:image" content="' + h(img) + '">' : '') + '<meta http-equiv="refresh" content="0;url=/site.html#urun=' + h(wb.slug || id) + '"><script type="application/ld+json">' + ld + '</script></head><body><h1>' + h(wb.baslik || x.name) + '</h1><p>' + h(wb.aciklama || '') + '</p><p><a href="/site.html#urun=' + h(wb.slug || id) + '">Ürünü mağazada görüntüle</a></p></body></html>');
    return true;
  }

  X.hook({ seo, site: siteApi, personel: personelApi, kok: host => { const a = String(C.site.adres || ''); if (!C.site.acik || !a) return false; try { return new URL(a).host === String(host || ''); } catch (e) { return false; } } });
};
