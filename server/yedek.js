'use strict';
// MARİFA yedek ve güncelleme güvenliği
// - Şifreli yedek (AES-256-GCM, uygulamanın "Şifreli yedek" biçimiyle aynı: uygulamadan da açılır)
// - Google Drive'a otomatik yükleme (cihaz kodu ile bağlanır; yalnızca uygulamanın kendi oluşturduğu dosyalara erişir)
// - Güncelleme öncesi yedek + güncelleme sonrası doğrulama; veri eksikse yedeği kendiliğinden geri yükler
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');

module.exports = function (X) {
  const { CFG, DOCS, DATA, BK, log, now, send, body, ctx, serverAudit } = X;
  const YF = path.join(DATA, 'yedek-ayar.json'), GF = path.join(DATA, 'guncelleme.json'), LK = path.join(DATA, 'yerel-anahtar');
  const write = (f, s) => { const t = f + '.tmp'; fs.writeFileSync(t, s, { mode: 0o600 }); fs.renameSync(t, f); };
  const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
  let Y = rd(YF, {});
  const saveY = () => { write(YF, JSON.stringify(Y)); CFG.__encOn = !!Y.key; };
  CFG.__encOn = !!Y.key;
  // Bu bilgisayardaki masaüstü uygulamasının (güncelleyici) sunucuyla konuşması için yerel anahtar
  if (!fs.existsSync(LK)) write(LK, crypto.randomBytes(32).toString('hex'));
  const LOCALKEY = fs.readFileSync(LK, 'utf8').trim();

  /* ---------- Şifreleme ---------- */
  const IT = 310000;
  function setPassword(pw) { const salt = crypto.randomBytes(16); Y.salt = salt.toString('base64'); Y.key = crypto.pbkdf2Sync(String(pw), salt, IT, 32, 'sha256').toString('base64'); Y.check = sha(Y.key).slice(0, 16); Y.at = now(); saveY(); }
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  function snapshot() {
    const data = {}; for (const [p, x] of DOCS) { const i = p.indexOf('/'), c = p.slice(0, i), id = p.slice(i + 1); (data[c] = data[c] || {})[id] = Object.assign({}, x.d, { id }); }
    return { app: 'MARIFA', v: 1, at: now(), data, srv: { docs: Object.fromEntries(DOCS), auth: X.AUTH(), surum: X.SURUM } };
  }
  function encrypt(obj) {
    if (!Y.key) throw new Error('yedek şifresi yok');
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', Buffer.from(Y.key, 'base64'), iv);
    const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final(), c.getAuthTag()]);
    return JSON.stringify({ app: 'MARIFA', enc: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', it: IT, salt: Y.salt, iv: iv.toString('base64'), ct: ct.toString('base64'), at: now() });
  }
  function decrypt(txt, pw) {
    const o = typeof txt === 'string' ? JSON.parse(txt) : txt; if (!o.enc) return o;
    const key = pw ? crypto.pbkdf2Sync(String(pw), Buffer.from(o.salt, 'base64'), o.it || IT, 32, 'sha256') : Buffer.from(Y.key || '', 'base64');
    const all = Buffer.from(o.ct, 'base64'), tag = all.subarray(all.length - 16), d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(o.iv, 'base64'));
    d.setAuthTag(tag); return JSON.parse(Buffer.concat([d.update(all.subarray(0, all.length - 16)), d.final()]).toString('utf8'));
  }
  const counts = () => { const m = {}; for (const p of DOCS.keys()) { const c = p.slice(0, p.indexOf('/')); m[c] = (m[c] || 0) + 1; } return m; };

  /* ---------- Yedek al ---------- */
  let lastFile = null;
  async function makeBackup(reason) {
    fs.mkdirSync(BK, { recursive: true });
    const stamp = now().replace(/[:.]/g, '-').slice(0, 19), name = 'MARIFA-yedek-' + stamp + (reason ? '-' + reason : '') + '.json';
    const txt = Y.key ? encrypt(snapshot()) : null;
    if (!txt) { log('Yedek şifresi belirlenmediği için şifreli yedek alınamadı.'); return null; }
    const f = path.join(BK, name); write(f, txt); lastFile = f;
    // Eski şifreli yedekleri temizle (son 60)
    const ys = fs.readdirSync(BK).filter(n => /^MARIFA-yedek-.*\.json$/.test(n)).sort(); while (ys.length > 60) fs.unlinkSync(path.join(BK, ys.shift()));
    let drive = null; if (Y.drive && Y.drive.refresh) { try { drive = await driveUpload(name, txt); } catch (e) { drive = { error: require('./hata.js').hataTR(e, 'Google Drive') }; log('Drive yedeği yüklenemedi:', e.message); } }
    Y.last = { at: now(), name, drive: drive && !drive.error ? drive.id : null, driveErr: drive && drive.error || null, reason: reason || 'gunluk' }; saveY();
    return { name, file: f, drive };
  }
  // Günlük otomatik şifreli yedek (yerelde + Drive)
  setInterval(() => { if (!Y.key) return; const d = now().slice(0, 10); if ((Y.last && Y.last.at || '').slice(0, 10) !== d) makeBackup('gunluk').catch(e => log('Yedek hatası', e.message)); }, 20 * 60e3);
  setTimeout(() => { if (Y.key && (Y.last && Y.last.at || '').slice(0, 10) !== now().slice(0, 10)) makeBackup('gunluk').catch(() => {}); }, 15e3);

  /* ---------- Google Drive (cihaz kodu ile) ---------- */
  async function token() {
    const d = Y.drive; if (d.access && d.exp > Date.now() + 60e3) return d.access;
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: d.cid, client_secret: d.cs, refresh_token: d.refresh, grant_type: 'refresh_token' }), signal: AbortSignal.timeout(20e3) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error_description || j.error || 'Google girişi yenilenemedi');
    d.access = j.access_token; d.exp = Date.now() + (j.expires_in || 3000) * 1000; saveY(); return d.access;
  }
  async function gfetch(url, opt) { const t = await token(); const r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(120e3) }, opt, { headers: Object.assign({ authorization: 'Bearer ' + t }, (opt || {}).headers) })); if (!r.ok) throw new Error('Drive ' + r.status + ' ' + (await r.text()).slice(0, 200)); return r; }
  async function folder() {
    if (Y.drive.folder) return Y.drive.folder;
    const r = await gfetch('https://www.googleapis.com/drive/v3/files', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'MARİFA Yedekler', mimeType: 'application/vnd.google-apps.folder' }) });
    Y.drive.folder = (await r.json()).id; saveY(); return Y.drive.folder;
  }
  async function driveUpload(name, txt) {
    const fid = await folder(), b = 'mrf' + crypto.randomBytes(8).toString('hex');
    const bodyTxt = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [fid] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${txt}\r\n--${b}--`;
    const r = await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name', { method: 'POST', headers: { 'content-type': 'multipart/related; boundary=' + b }, body: bodyTxt });
    const j = await r.json();
    try { // Drive'da son 30 yedeği tut
      const l = await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`'${fid}' in parents and trashed=false`)}&orderBy=createdTime desc&fields=files(id,name)&pageSize=200`)).json();
      for (const f of (l.files || []).slice(30)) await gfetch('https://www.googleapis.com/drive/v3/files/' + f.id, { method: 'DELETE' }).catch(() => {});
    } catch (e) {}
    return { id: j.id };
  }
  let DEV = null;
  async function driveStart(cid, cs) {
    const r = await fetch('https://oauth2.googleapis.com/device/code', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: cid, scope: 'https://www.googleapis.com/auth/drive.file' }), signal: AbortSignal.timeout(20e3) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error_description || j.error || 'Google yanıt vermedi');
    DEV = { cid, cs, code: j.device_code, until: Date.now() + j.expires_in * 1000, every: (j.interval || 5) * 1000, user: j.user_code, url: j.verification_url || j.verification_uri, state: 'bekliyor' };
    (async function poll() {
      while (DEV && DEV.state === 'bekliyor' && Date.now() < DEV.until) {
        await new Promise(r2 => setTimeout(r2, DEV.every));
        try {
          const t = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: DEV.cid, client_secret: DEV.cs, device_code: DEV.code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }) });
          const k = await t.json();
          if (k.refresh_token) { Y.drive = { cid: DEV.cid, cs: DEV.cs, refresh: k.refresh_token, access: k.access_token, exp: Date.now() + (k.expires_in || 3000) * 1000, at: now() }; saveY(); DEV.state = 'bagli'; serverAudit('Google Drive yedeği bağlandı', ''); makeBackup('ilk').catch(() => {}); return; }
          if (k.error === 'slow_down') DEV.every += 5000; else if (k.error && k.error !== 'authorization_pending') { DEV.state = 'hata: ' + k.error; return; }
        } catch (e) {}
      }
      if (DEV && DEV.state === 'bekliyor') DEV.state = 'süre doldu';
    })();
    return { user: DEV.user, url: DEV.url };
  }

  /* ---------- Güncelleme: öncesi yedek, sonrası doğrulama ---------- */
  async function prepareUpdate(to) {
    const b = await makeBackup('guncelleme-oncesi');
    const m = { from: X.SURUM, to: to || '', at: now(), counts: counts(), total: DOCS.size, file: b ? b.file : null, state: 'bekliyor' };
    write(GF, JSON.stringify(m)); serverAudit('Güncelleme öncesi yedek alındı', (b ? b.name : 'şifre yok, yedek alınamadı') + (b && b.drive && b.drive.id ? ' · Drive' : ''));
    return { ok: !!b, file: b && b.file, name: b && b.name, drive: !!(b && b.drive && b.drive.id) };
  }
  // Açılışta: bir güncelleme yapılmışsa verinin eksiksiz olduğunu doğrula, eksikse yedekten geri yükle
  const M0 = rd(GF, null); // açılışta okunan durum: yalnızca önceki çalışmada başlatılmış güncellemeler doğrulanır
  setTimeout(() => {
    const m = M0; if (!m || m.state !== 'bekliyor') return;
    const c = counts(), lost = Object.entries(m.counts || {}).filter(([k, n]) => (c[k] || 0) < n * 0.98 && n - (c[k] || 0) > 0);
    if (DOCS.size === 0 && m.total > 0 || lost.length) {
      try {
        const snap = decrypt(fs.readFileSync(m.file, 'utf8'));
        if (!snap.srv || !snap.srv.docs) throw new Error('yedekte sunucu verisi yok');
        // Kaybolanları geri getir; güncellemeden sonra eklenen kayıtlar korunur
        const merged = Object.assign({}, snap.srv.docs); for (const [k, v] of DOCS) merged[k] = v;
        X.setDocs(merged, {}); m.state = 'geri-yuklendi'; m.lost = lost; write(GF, JSON.stringify(m));
        serverAudit('Güncelleme sonrası veri eksik bulundu; yedek otomatik geri yüklendi', lost.map(([k, n]) => k + ':' + n).join(', '));
        log('Güncelleme sonrası yedek geri yüklendi');
      } catch (e) { m.state = 'geri-yukleme-basarisiz: ' + e.message; write(GF, JSON.stringify(m)); serverAudit('Güncelleme sonrası doğrulama başarısız', e.message); }
    } else { m.state = 'dogrulandi'; m.checked = now(); write(GF, JSON.stringify(m)); serverAudit('Güncelleme doğrulandı', (m.from || '') + ' → ' + X.SURUM + ' · ' + DOCS.size + ' kayıt'); }
  }, 4000);

  /* ---------- API ---------- */
  X.hook(async (req, res, u, se) => {
    const p = u.pathname, M = req.method;
    // Bulutta (Caddy arkasında) her istek 127.0.0.1'den gelir; Caddy X-Forwarded-For ekler. Doğrudan sunucu içinden (gece güncellemesi) gelen istekte bu başlık yoktur.
    const yerelSoket = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) && !req.headers['x-forwarded-for'] && !req.headers['x-forwarded-host'] && !req.headers['forwarded'];
    const local = (X.isLocal(req) || yerelSoket) && req.headers['x-local-key'] && X.safeEq(String(req.headers['x-local-key']), LOCALKEY);
    const x = se ? ctx(se, q => (DOCS.get(q) || {}).d) : null, owner = local || (x && x.isOwner), admin = local || (x && x.isAdmin);
    try {
      if (p === '/api/guncelleme/hazirla' && M === 'POST') { if (!admin) return send(res, 403, { error: 'Yetkiniz yok' }); const b = await body(req, 4096); return send(res, 200, await prepareUpdate(b.to)); }
      if (p === '/api/guncelleme/durum') { if (!admin) return send(res, 403, { error: 'Yetkiniz yok' }); return send(res, 200, Object.assign({ surum: X.SURUM }, rd(GF, {}))); }
      if (!admin) return send(res, se ? 403 : 401, { error: 'Yalnızca yönetici' });
      if (p === '/api/yedek/durum') return send(res, 200, { sifre: !!Y.key, last: Y.last || null, drive: Y.drive ? { bagli: true, at: Y.drive.at } : { bagli: false, kod: DEV && DEV.state === 'bekliyor' ? { user: DEV.user, url: DEV.url } : null, state: DEV && DEV.state }, surum: X.SURUM });
      if (p === '/api/yedek/simdi' && M === 'POST') { const b = await makeBackup('elle'); if (!b) return send(res, 400, { error: 'Önce yedek şifresi belirleyin.' }); serverAudit('Elle yedek alındı', b.name); return send(res, 200, { name: b.name, drive: !!(b.drive && b.drive.id), driveErr: b.drive && b.drive.error || null }); }
      if (p === '/api/yedek/son') { if (!lastFile || !fs.existsSync(lastFile)) { const ys = fs.existsSync(BK) ? fs.readdirSync(BK).filter(n => /^MARIFA-yedek-.*\.json$/.test(n)).sort() : []; lastFile = ys.length ? path.join(BK, ys[ys.length - 1]) : null; }
        if (!lastFile) return send(res, 404, { error: 'Yedek yok' }); if (u.searchParams.get('bilgi')) return send(res, 200, { name: path.basename(lastFile), at: fs.statSync(lastFile).mtime.toISOString() });
        res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="' + path.basename(lastFile) + '"', 'Cache-Control': 'no-store' }); return fs.createReadStream(lastFile).pipe(res); }
      if (!owner) return send(res, 403, { error: 'Yalnızca mağaza sahibi' });
      // Son yedeği gerçekten açıp okuyarak doğrula: şifre çözülüyor mu, kayıt sayıları canlı veriyle tutuyor mu
      if (p === '/api/yedek/dogrula' && M === 'POST') {
        const ys = fs.existsSync(BK) ? fs.readdirSync(BK).filter(n => /^MARIFA-yedek-.*\.json$/.test(n)).map(n => [n, fs.statSync(path.join(BK, n)).mtimeMs]).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])) : []; const f = ys.length ? path.join(BK, ys[ys.length - 1][0]) : null;
        if (!f) return send(res, 404, { error: 'Henüz yedek yok' });
        const st = fs.statSync(f), sonuc = { ad: path.basename(f), at: st.mtime.toISOString(), boyut: st.size, sifreli: false, ok: false };
        try { const ham = JSON.parse(fs.readFileSync(f, 'utf8')); sonuc.sifreli = !!ham.enc; const o2 = decrypt(ham); const dd = o2.data || {}; const yc = {}; for (const [c, m] of Object.entries(dd)) yc[c] = Object.keys(m || {}).length;
          const cc = counts(), farklar = []; for (const c of new Set([...Object.keys(yc), ...Object.keys(cc)])) if ((yc[c] || 0) !== (cc[c] || 0)) farklar.push({ c, yedek: yc[c] || 0, canli: cc[c] || 0 });
          Object.assign(sonuc, { ok: true, kayit: Object.values(yc).reduce((a, b) => a + b, 0), canli: Object.values(cc).reduce((a, b) => a + b, 0), farklar: farklar.slice(0, 20), yedekAt: o2.at || null });
        } catch (e) { sonuc.hata = /auth|decrypt|Unsupported state/i.test(String(e.message)) ? 'Yedek şu anki yedek şifresiyle açılamadı (şifre değişmiş olabilir).' : 'Yedek dosyası okunamadı: ' + String(e.message).slice(0, 120); }
        serverAudit('Yedek doğrulandı', sonuc.ad + ' · ' + (sonuc.ok ? 'açıldı' : 'HATA'), se && se.uid, se && se.email); return send(res, 200, sonuc);
      }
      if (p === '/api/yedek/sifre' && M === 'POST') { const b = await body(req, 4096); const pw = String(b.password || ''); if (pw.length < 10 || !/\d/.test(pw) || !/[a-zçğıöşü]/i.test(pw)) return send(res, 400, { error: 'Şifre en az 10 karakter olmalı, harf ve rakam içermeli' }); setPassword(pw); serverAudit('Otomatik yedek şifresi belirlendi', ''); makeBackup('ilk').catch(() => {}); return send(res, 200, { ok: true }); }
      if (p === '/api/drive/baslat' && M === 'POST') { const b = await body(req, 4096); if (!b.cid || !b.cs) return send(res, 400, { error: 'İstemci kimliği ve gizli anahtar gerekli' }); return send(res, 200, await driveStart(String(b.cid).trim(), String(b.cs).trim())); }
      if (p === '/api/yedek/bulut' && M === 'POST') { // Bu bilgisayarı bulut sunucusuna bağla (mağaza bilgisayarı)
        const b = await body(req, 4096), url = String(b.url || '').trim().replace(/\/+$/, ''), tk = String(b.token || '').trim();
        const c = rd(X.CFGFILE, {});
        if (!url) { c.mode = 'yerel'; delete c.cloud; delete c.replToken; } else { if (!/^https:\/\/[^\s/]+$/.test(url) || tk.length < 20) return send(res, 400, { error: 'Adres https:// ile başlamalı ve eşitleme anahtarı eksiksiz olmalı' }); c.mode = 'magaza'; c.cloud = url; c.replToken = tk; }
        write(X.CFGFILE, JSON.stringify(c, null, 1)); serverAudit(url ? 'Bulut sunucusuna bağlandı' : 'Bulut bağlantısı kaldırıldı', url); return send(res, 200, { ok: true, restart: true });
      }
      if (p === '/api/drive/kes' && M === 'POST') { delete Y.drive; saveY(); serverAudit('Google Drive yedeği kapatıldı', ''); return send(res, 200, { ok: true }); }
      return send(res, 404, { error: 'not-found' });
    } catch (e) { log('Yedek API hatası', p, e.message); return send(res, 500, { error: require('./hata.js').hataTR(e) }); }
  });
  module.exports.decrypt = decrypt;
};
