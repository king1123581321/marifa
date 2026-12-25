'use strict';
// Yapay zekâ destekli satış deneyimi — sunucu eklentisi (bağımlılıksız).
// Paket 1: Akıllı arama. Meilisearch tanımlı ve erişilebilirse onu, değilse yerel motoru (arama.js) kullanır; hiçbir durumda çökmez.
// Ayarlar ve sırlar: veri/ai_satis.json (mode 600). Anahtarlar arayüze maskeli döner, depoya yazılmaz.
// Rol: sahip/yönetici/personel arar; terzi ve müşteri ekranı arayamaz. İndekste maliyet/kâr alanı YOKTUR.
const fs = require('fs'), path = require('path');
const ARA = require('./arama.js');

module.exports = function (X) {
  const { DOCS, DATA, send, body, ctx, serverAudit, log } = X;
  const F = path.join(DATA, 'ai_satis.json');
  let C = {}; try { C = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) { C = {}; }
  const kaydet = () => { const t = F + '.tmp'; fs.writeFileSync(t, JSON.stringify(C, null, 1), { mode: 0o600 }); fs.renameSync(t, F); try { fs.chmodSync(F, 0o600); } catch (e) {} };
  const maske = s => s ? '••••' + String(s).slice(-4) : '';
  const ayar = () => (DOCS.get('settings/main') || {}).d || {};

  /* ---------- İndeks belgeleri (maliyet ve kişisel ayrıntı içermez) ---------- */
  const pvar = p => [p.color, p.size, p.vno ? 'Var. ' + p.vno : ''].filter(Boolean).join(' · ');
  function belge(p, d) {
    const i = p.indexOf('/'), c = p.slice(0, i), id = p.slice(i + 1);
    if (!d) return null;
    if (c === 'products') return { id: 'u:' + id, tur: 'urun', baslik: d.name || '', alt: pvar(d), metin: [d.cat, d.web ? 'online' : ''].join(' '), kod: [d.bc, d.vno], veri: { pid: id, priceK: d.priceK || 0, unit: d.unit || 'adet', cat: d.cat || '', bc: d.bc || '' } };
    if (c === 'customers') { if (d.anon) return null; const tel = String(d.phone || '').replace(/\D/g, ''); return { id: 'm:' + id, tur: 'musteri', baslik: d.name || '', alt: '', metin: '', kod: tel ? [tel, tel.slice(-10)] : [], veri: { cid: id } }; }
    if (c === 'orders') { const cu = d.cid ? ((DOCS.get('customers/' + d.cid) || {}).d || {}).name || '' : ''; return { id: 's:' + id, tur: 'siparis', baslik: id, alt: [cu, d.date].filter(Boolean).join(' · '), metin: cu, kod: [id], veri: { oid: id, totalK: d.totalK || 0, iptal: d.status === 'cancel' } }; }
    return null;
  }
  const IZLE = ['products', 'customers', 'orders'];
  const esGrup = () => (Array.isArray(ayar().esAnlam) ? ayar().esAnlam : []).filter(g => Array.isArray(g) && g.length > 1);
  let M = new ARA.Motor(esGrup()), esImza = JSON.stringify(esGrup());
  function yerelKur() { M = new ARA.Motor(esGrup()); esImza = JSON.stringify(esGrup()); for (const [p, x] of DOCS) { if (IZLE.includes(p.slice(0, p.indexOf('/')))) { const b = belge(p, x.d); if (b) M.ekle(b); } } return M.boyut(); }
  yerelKur();

  /* ---------- Meilisearch (isteğe bağlı) ---------- */
  let meiliHata = null, meiliHataAt = 0, kuyruk = new Map(), kuyrukT = null;
  const meiliVar = () => !!C.meiliUrl && Date.now() - meiliHataAt > 60e3;
  async function meili(yol, yontem, veri) {
    const r = await fetch(String(C.meiliUrl).replace(/\/+$/, '') + yol, { method: yontem || 'GET', headers: { 'content-type': 'application/json', ...(C.meiliKey ? { authorization: 'Bearer ' + C.meiliKey } : {}) }, body: veri ? JSON.stringify(veri) : undefined, signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error('Meilisearch HTTP ' + r.status); return r.json();
  }
  const meiliDusur = e => { meiliHata = String(e && e.message || e).slice(0, 160); meiliHataAt = Date.now(); log && log('Akıllı arama (Meilisearch) kullanılamıyor, yerel arama devrede: ' + meiliHata); };
  // 'ara': Türkçe harfleri sadeleştirilmiş metin; eş anlamlılar da sade yazıldığı için Meilisearch'te birebir eşleşir
  const meiliBelge = b => ({ id: b.id.replace(':', '_'), tur: b.tur, baslik: b.baslik, alt: b.alt, metin: b.metin || '', ara: ARA.norm([b.baslik, b.alt, b.metin].join(' ')), kod: (b.kod || []).filter(Boolean), veri: b.veri });
  function esMeili() { const m = {}; for (const g of ARA.VARSAYILAN.concat(esGrup())) for (const w of g) m[w] = g.filter(x => x !== w); return m; }
  async function meiliKur() {
    if (!C.meiliUrl) return { ok: false, hata: 'tanımlı değil' };
    try {
      await meili('/indexes', 'POST', { uid: 'marifa', primaryKey: 'id' }).catch(() => {});
      await meili('/indexes/marifa/settings', 'PATCH', { searchableAttributes: ['baslik', 'ara', 'kod', 'alt', 'metin'], filterableAttributes: ['tur'], synonyms: esMeili(), typoTolerance: { enabled: true } });
      await meili('/indexes/marifa/documents', 'DELETE');
      const xs = []; for (const [p, x] of DOCS) if (IZLE.includes(p.slice(0, p.indexOf('/')))) { const b = belge(p, x.d); if (b) xs.push(meiliBelge(b)); }
      for (let i = 0; i < xs.length; i += 1000) await meili('/indexes/marifa/documents', 'POST', xs.slice(i, i + 1000));
      meiliHata = null; meiliHataAt = 0; return { ok: true, belge: xs.length };
    } catch (e) { meiliDusur(e); return { ok: false, hata: meiliHata }; }
  }
  function meiliKuyruk() {
    clearTimeout(kuyrukT); kuyrukT = setTimeout(async () => {
      if (!meiliVar() || !kuyruk.size) { kuyruk.clear(); return; }
      const ekle = [], sil = []; for (const [id, b] of kuyruk) b ? ekle.push(meiliBelge(b)) : sil.push(id.replace(':', '_')); kuyruk.clear();
      try { if (ekle.length) await meili('/indexes/marifa/documents', 'POST', ekle); if (sil.length) await meili('/indexes/marifa/documents/delete-batch', 'POST', sil); } catch (e) { meiliDusur(e); }
    }, 1500); if (kuyrukT.unref) kuyrukT.unref();
  }
  // Artımlı güncelleme: her yazımda (yerel, eşitleme, sunucu) indeks güncellenir
  X.dinle && X.dinle(ops => {
    for (const o of ops) {
      const c = o.p.slice(0, o.p.indexOf('/'));
      if (o.p === 'settings/main' && JSON.stringify(esGrup()) !== esImza) { yerelKur(); if (C.meiliUrl) meiliKur(); continue; }
      if (!IZLE.includes(c)) continue;
      const b = belge(o.p, o.d), id = { products: 'u:', customers: 'm:', orders: 's:' }[c] + o.p.slice(c.length + 1);
      if (b) M.ekle(b); else M.sil(id);
      if (C.meiliUrl) { kuyruk.set(id, b); meiliKuyruk(); }
    }
  });

  async function ara(q, turler, limit) {
    if (meiliVar()) {
      try {
        const r = await meili('/indexes/marifa/search', 'POST', { q: ARA.norm(q) || q, limit, ...(turler && turler.length ? { filter: 'tur IN [' + turler.map(t => JSON.stringify(t)).join(',') + ']' } : {}) });
        const yerel = M.ara(q, { turler, limit: 1 });
        return { motor: 'akilli', sonuc: (r.hits || []).map(h => ({ id: String(h.id).replace('_', ':'), tur: h.tur, baslik: h.baslik, alt: h.alt, veri: h.veri })), oneri: yerel.oneri };
      } catch (e) { meiliDusur(e); }
    }
    return { motor: 'yerel', ...M.ara(q, { turler, limit }) };
  }

  const HIT = new Map(); // kullanıcı başı dakikalık sınır
  const sinir = (uid, n) => { const t = Date.now(), a = (HIT.get(uid) || []).filter(x => t - x < 60e3); a.push(t); HIT.set(uid, a); return a.length > n; };
  const temizT = setInterval(() => HIT.clear(), 10 * 60e3); if (temizT.unref) temizT.unref();

  X.hook(async (req, res, u, se) => {
    const p = u.pathname, Mt = req.method, x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null;
    if (!x || !x.active) return send(res, 401, { error: 'Oturum gerekli' });
    if (p === '/api/arama/sorgu' && Mt === 'POST') {
      if (!x.isStaff) return send(res, 403, { error: 'Bu rol arama yapamaz' });
      if (sinir(se.uid, 240)) return send(res, 429, { error: 'Çok hızlı arama; bir dakika bekleyin' });
      const b = await body(req, 4096), q = String(b.q || '').slice(0, 120).trim(), izin = ['urun', 'musteri', 'siparis'];
      const turler = Array.isArray(b.turler) ? b.turler.filter(t => izin.includes(t)) : null, lim = Math.max(1, Math.min(50, +b.limit || 20));
      if (!q) return send(res, 200, { motor: meiliVar() ? 'akilli' : 'yerel', sonuc: [] });
      return send(res, 200, await ara(q, turler, lim));
    }
    if (p === '/api/arama/durum' && Mt === 'GET') {
      if (!x.isStaff) return send(res, 403, { error: 'Yetkiniz yok' });
      return send(res, 200, { motor: meiliVar() ? 'akilli' : 'yerel', belge: M.boyut(), meili: { tanimli: !!C.meiliUrl, hata: meiliHata, url: x.isAdmin ? (C.meiliUrl || '') : undefined } });
    }
    if (p === '/api/arama/yeniden-indeksle' && Mt === 'POST') {
      if (!x.isAdmin) return send(res, 403, { error: 'Yalnızca yönetici' });
      const n = yerelKur(), m = C.meiliUrl ? await meiliKur() : { ok: false, hata: 'tanımlı değil' };
      serverAudit('Arama indeksi yeniden kuruldu', n + ' belge' + (m.ok ? ' · Meilisearch' : ''), se.uid, se.email);
      return send(res, 200, { belge: n, meili: m, motor: meiliVar() ? 'akilli' : 'yerel' });
    }
    if (p === '/api/ai-satis/ayar') {
      if (!x.isOwner) return send(res, 403, { error: 'Yalnızca mağaza sahibi' });
      if (Mt === 'GET') return send(res, 200, { meiliUrl: C.meiliUrl || '', meiliKey: maske(C.meiliKey), whisperUrl: C.whisperUrl || '', whisperBin: C.whisperBin || '', whisperModel: C.whisperModel || '' });
      if (Mt === 'POST') {
        const b = await body(req, 8192), url = v => { v = String(v || '').trim(); if (!v) return ''; if (!/^https?:\/\/[^\s]+$/i.test(v)) throw new Error('Adres http:// ya da https:// ile başlamalı'); return v.replace(/\/+$/, ''); };
        try {
          if ('meiliUrl' in b) C.meiliUrl = url(b.meiliUrl); if (b.meiliKey && !/^•/.test(b.meiliKey)) C.meiliKey = String(b.meiliKey).slice(0, 200); if (b.meiliKeySil) delete C.meiliKey;
          if ('whisperUrl' in b) C.whisperUrl = url(b.whisperUrl); if ('whisperBin' in b) C.whisperBin = String(b.whisperBin || '').trim().slice(0, 300); if ('whisperModel' in b) C.whisperModel = String(b.whisperModel || '').trim().slice(0, 300);
        } catch (e) { return send(res, 400, { error: e.message }); }
        kaydet(); meiliHataAt = 0; serverAudit('Yapay zekâ satış ayarları değişti', 'arama/ses', se.uid, se.email);
        const m = C.meiliUrl ? await meiliKur() : null; return send(res, 200, { ok: true, meili: m });
      }
    }
    if (X.ses) return X.ses(req, res, u, se, x, { C, sinir });
    return send(res, 404, { error: 'Bulunamadı' });
  });
  return { ara, yerelKur, motor: () => M, ayar: () => C };
};
