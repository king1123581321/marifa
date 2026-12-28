'use strict';
// MARİFA Yerel Sunucu — internetsiz çalışır. Bağımlılık yok (yalnızca Node.js).
// Veriler: ./veri  · Yedekler: ./veri/yedekler  · Ayarlar: ./ayar.json
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const GEM = require('./gemini.js');

const ROOT = process.env.MARIFA_HOME || __dirname, PUB = process.env.MARIFA_PUBLIC || path.join(__dirname, 'public'), DATA = process.env.MARIFA_DATA || path.join(ROOT, 'veri'), BK = path.join(DATA, 'yedekler');
const SURUM = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'surum.json'), 'utf8')).v; } catch (e) { return '0.0.0'; } })();
fs.mkdirSync(BK, { recursive: true });
const CFG = Object.assign({
  httpPort: 8080, httpsPort: 8443, pfx: 'sertifika.pfx', pfxPass: '',
  ollama: 'http://127.0.0.1:11434', aiModel: 'qwen3-vl:8b-instruct', aiDaily: 200, backupDays: 30, sessionDays: 7,
  mode: 'yerel',            // yerel: yalnız bu bilgisayar · bulut: kiralık sunucu · magaza: buluta bağlı mağaza bilgisayarı
  bind: '', behindProxy: false, setupCode: '', replTokenHash: '', cloud: '', replToken: '',
  anthropicKey: '', anthropicModel: 'claude-sonnet-5-5'
}, (() => { try { return JSON.parse(fs.readFileSync(process.env.MARIFA_CONFIG || path.join(ROOT, 'ayar.json'), 'utf8')); } catch (e) { return {}; } })());

const now = () => new Date().toISOString();
const log = (...a) => console.log(new Date().toLocaleString('tr-TR'), ...a);
const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
function writeAtomic(f, s) { const t = f + '.tmp'; const fd = fs.openSync(t, 'w'); fs.writeSync(fd, s); fs.fsyncSync(fd); fs.closeSync(fd); fs.renameSync(t, f); }

/* ================= Belge deposu (anlık görüntü + günlük) ================= */
const SNAP = path.join(DATA, 'db.json'), JRN = path.join(DATA, 'gunluk.ndjson');
let DOCS = new Map(); // path -> {d, v}
let TOMB = new Map(); // silinen belge -> sürüm (eşitleme için)
let VER = 0, sinceCompact = 0;
(function load() {
  try { const o = JSON.parse(fs.readFileSync(SNAP, 'utf8')); VER = o.ver || 0; for (const [p, x] of Object.entries(o.docs || {})) DOCS.set(p, x); for (const [p, v] of Object.entries(o.tomb || {})) TOMB.set(p, v); } catch (e) { if (fs.existsSync(SNAP)) { log('db.json okunamadı!', e.message); process.exit(1); } }
  if (fs.existsSync(JRN)) for (const line of fs.readFileSync(JRN, 'utf8').split('\n')) {
    if (!line.trim()) continue; let j; try { j = JSON.parse(line); } catch (e) { continue; } // yarım kalmış son satır
    for (const o of j.ops) { if (o.d === null) { DOCS.delete(o.p); TOMB.set(o.p, o.v); } else { DOCS.set(o.p, { d: o.d, v: o.v }); TOMB.delete(o.p); } VER = Math.max(VER, o.v); }
  }
  compact();
})();
function compact() {
  const o = { ver: VER, at: now(), docs: Object.fromEntries(DOCS), tomb: Object.fromEntries(TOMB) };
  writeAtomic(SNAP, JSON.stringify(o)); fs.writeFileSync(JRN, ''); sinceCompact = 0;
}
const YAZ_DINLE = []; // eklentilerin yazım dinleyicileri (ör. arama indeksi); hata yazımı engellemez
function persist(ops) {
  for (const f of YAZ_DINLE) { try { f(ops); } catch (e) {} }
  const fd = fs.openSync(JRN, 'a'); fs.writeSync(fd, JSON.stringify({ at: now(), ops }) + '\n'); fs.fsyncSync(fd); fs.closeSync(fd);
  if (++sinceCompact >= 500) compact();
}
function dailyBackup() {
  if (CFG.__encOn) return; // şifreli otomatik yedek açıksa düz yedek tutulmaz
  const day = now().slice(0, 10), f = path.join(BK, 'marifa-' + day + '.json');
  if (!fs.existsSync(f)) { compact(); fs.copyFileSync(SNAP, f); log('Günlük yedek alındı:', f); }
  const keep = Date.now() - CFG.backupDays * 864e5;
  for (const n of fs.readdirSync(BK)) { const m = n.match(/^marifa-(\d{4}-\d\d-\d\d)\.json$/); if (m && Date.parse(m[1]) < keep) fs.unlinkSync(path.join(BK, n)); }
}
setInterval(dailyBackup, 30 * 60e3); setTimeout(dailyBackup, 5e3);
process.on('SIGINT', () => { compact(); process.exit(0); });
process.on('SIGTERM', () => { compact(); process.exit(0); });

/* ================= Hesaplar ve oturumlar ================= */
const AUTHF = path.join(DATA, 'hesaplar.json'), SESF = path.join(DATA, 'oturumlar.json');
let AUTH = (() => { try { return JSON.parse(fs.readFileSync(AUTHF, 'utf8')); } catch (e) { return { users: {} }; } })();
let SES = (() => { try { return JSON.parse(fs.readFileSync(SESF, 'utf8')); } catch (e) { return {}; } })();
let authChanged = () => {};
const saveAuth = () => { writeAtomic(AUTHF, JSON.stringify(AUTH, null, 1)); authChanged(); };
let sesT = null; const saveSes = () => { clearTimeout(sesT); sesT = setTimeout(() => writeAtomic(SESF, JSON.stringify(SES)), 500); };
const IT = 310000;
const hashPw = (pw, salt, it) => crypto.pbkdf2Sync(String(pw), Buffer.from(salt, 'base64'), it, 32, 'sha256').toString('base64');
function setPw(u, pw) { u.salt = crypto.randomBytes(16).toString('base64'); u.it = IT; u.hash = hashPw(pw, u.salt, IT); }
function pwOk(u, pw) { const h = hashPw(pw, u.salt, u.it || IT); return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash)); }
function pwWeak(pw) { pw = String(pw || ''); return pw.length < 10 || !/[a-zçğıöşü]/i.test(pw) || !/\d/.test(pw); }
// Kullanıcı adı: e-posta ya da cep telefonu. Telefon 90XXXXXXXXXX@tel olarak saklanır (05.., 5.., +90.. aynı kişiye çıkar).
const kimlik = e => { const x = String(e || '').trim().toLowerCase(); if (x.includes('@')) return x; let d = x.replace(/\D/g, ''); if (/^0?5\d{9}$/.test(d)) d = '90' + d.slice(-10); return /^905\d{9}$/.test(d) ? d + '@tel' : x; };
const byEmail = e => { const k = kimlik(e); return Object.entries(AUTH.users).find(([, u]) => u.email === k); };
const tok = () => crypto.randomBytes(32).toString('base64url');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
function newSession(uid, second) { const t = tok(); SES[sha(t)] = { uid, second: !!second, at: Date.now(), last: Date.now() }; saveSes(); return t; }
function sessionOf(req) {
  const bz = String(req.headers.authorization || '').match(/^Bearer ([A-Za-z0-9_-]{20,})$/), qt = req.__qt;
  const m = bz ? [0, bz[1]] : qt ? [0, qt] : String(req.headers.cookie || '').match(/(?:^|;\s*)mrf=([A-Za-z0-9_-]+)/); if (!m) return null;
  const k = sha(m[1]), s = SES[k]; if (!s) return null;
  const u = AUTH.users[s.uid];
  if (!u || u.disabled || Date.now() - s.last > CFG.sessionDays * 864e5 || (u.pwAt && s.at < u.pwAt)) { delete SES[k]; saveSes(); return null; }
  if (Date.now() - s.last > 60e3) { s.last = Date.now(); saveSes(); }
  return { key: k, uid: s.uid, email: u.email, second: s.second, mfa: !!(u.totp && u.totp.on) };
}
function killSessions(uid, except) { for (const [k, s] of Object.entries(SES)) if (s.uid === uid && k !== except) delete SES[k]; saveSes(); }

// Hatalı giriş sınırı: IP + e-posta başına 5 hata → artan bekleme
const FAILS = new Map();
function failWait(key) { const f = FAILS.get(key); return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0; }
function failAdd(key) { const f = FAILS.get(key) || { n: 0, until: 0 }; f.n++; if (f.n >= 5) f.until = Date.now() + Math.min(3600e3, 60e3 * 2 ** (f.n - 5)); FAILS.set(key, f); }

// TOTP (RFC 6238) — Google/Microsoft Authenticator ile uyumlu
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32enc = b => { let bits = '', o = ''; for (const x of b) bits += x.toString(2).padStart(8, '0'); for (let i = 0; i < bits.length; i += 5) o += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]; return o; };
const b32dec = s => { let bits = ''; for (const c of s.replace(/=+$/, '')) bits += B32.indexOf(c).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); };
function totpAt(secret, step) { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(step)); const h = crypto.createHmac('sha1', b32dec(secret)).update(b).digest(); const o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); }
function totpOk(t, code) { code = String(code || '').replace(/\D/g, ''); const st = Math.floor(Date.now() / 30000); for (const d of [-1, 0, 1]) { if (totpAt(t.secret, st + d) === code && (t.lastStep || 0) < st + d) { t.lastStep = st + d; return true; } } return false; }

/* ================= Güvenlik kuralları (firestore.rules ile aynı mantık) ================= */
// Yetki kuralları server/kurallar.js içinde (testler/birim/roller.test.js ile denetlenir)
const { ADMIN_C, SET_C, DAILY_C, eq, changedKeys, onlyKeys, ctx, canRead, canWrite } = require('./kurallar.js')({ DOCS, AUTH: () => AUTH });

/* ================= Canlı güncelleme (SSE) ================= */
const CLIENTS = new Set();
function broadcast(ops) {
  for (const cl of CLIENTS) {
    const se = sessionOf(cl.req); if (!se) { cl.res.end(); CLIENTS.delete(cl); continue; }
    const out = ops.map(o => o.d !== null && canRead(se, o.p, o.d) ? { p: o.p, d: o.d, v: o.v } : { p: o.p, d: null, v: o.v });
    cl.res.write('data: ' + JSON.stringify(out) + '\n\n');
  }
}
setInterval(() => { for (const cl of CLIENTS) cl.res.write(': canlı\n\n'); }, 25e3);

/* ================= Yazma (toplu, kurallı, atomik) ================= */
const okPath = p => typeof p === 'string' && /^[A-Za-z0-9_]+\/[A-Za-z0-9_@.\-]{1,200}$/.test(p);
function commit(se, ops) {
  if (!Array.isArray(ops) || !ops.length || ops.length > 500) return { code: 400, err: 'invalid-argument' };
  const reqTime = now(), staged = new Map();
  for (const o of ops) {
    if (!okPath(o.p)) return { code: 400, err: 'invalid-argument' };
    const cur = staged.has(o.p) ? staged.get(o.p) : (DOCS.get(o.p) || null);
    if (o.ifv !== undefined && ((cur && cur.v) || 0) !== o.ifv) return { code: 409, err: 'aborted' };
    let d = o.d === null ? null : clone(o.d);
    if (d !== null) { if (typeof d !== 'object' || Array.isArray(d)) return { code: 400, err: 'invalid-argument' }; walkTs(d, reqTime); if (o.merge && cur) d = Object.assign(clone(cur.d), d); }
    staged.set(o.p, d === null ? null : { d, v: 0 });
  }
  if (JSON.stringify([...staged.values()]).length > 25e6) return { code: 413, err: 'resource-exhausted' };
  const getB = q => (DOCS.get(q) || {}).d, getA = q => staged.has(q) ? (staged.get(q) || {}).d : getB(q);
  for (const [p, n] of staged) {
    const b = getB(p) || null; if (b === null && n === null) continue;
    if (!canWrite(se, p, b, n ? n.d : null, getB, getA, reqTime)) return { code: 403, err: 'permission-denied', p };
  }
  const out = [];
  for (const [p, n] of staged) { VER++; if (n === null) { DOCS.delete(p); TOMB.set(p, VER); out.push({ p, d: null, v: VER }); } else { DOCS.set(p, { d: n.d, v: VER }); TOMB.delete(p); out.push({ p, d: n.d, v: VER }); } }
  persist(out); broadcast(out); afterLocal(out);
  return { code: 200, vs: Object.fromEntries(out.map(o => [o.p, o.v])) };
}
function walkTs(o, t) { if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (o[k] && typeof o[k] === 'object' && o[k].__sv === 'ts') o[k] = t; else walkTs(o[k], t); } }
function serverWrite(p, d, remote) { VER++; const o = { p, d, v: VER }; if (d === null) { DOCS.delete(p); TOMB.set(p, VER); } else { DOCS.set(p, { d, v: VER }); TOMB.delete(p); } persist([o]); broadcast([o]); if (!remote) afterLocal([o]); return o; }
function serverAudit(ev, d, uid, email) { serverWrite('audit/' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'), { ev, d: String(d || '').slice(0, 300), ref: '', by: 'sunucu', uid: uid || '', email: email || '', at: now(), ts: now() }); }

/* ================= Yapay zekâ (Ollama, yerel) ================= */
const AIUSE = new Map();
async function ai(se, body, fromRelay) {
  const x = ctx(se, q => (DOCS.get(q) || {}).d); if (!fromRelay && !x.isAdmin) return [403, { error: 'Yetkiniz yok' }];
  const { prompt, images } = body || {};
  if (typeof prompt !== 'string' || prompt.length > 8000 || !Array.isArray(images) || images.length < 1 || images.length > 2) return [400, { error: 'Geçersiz istek' }];
  for (const i of images) if (!/^image\/(jpeg|png|webp)$/.test(i.type) || typeof i.data !== 'string' || i.data.length > 8e6) return [400, { error: 'Geçersiz görsel' }];
  const k = se.uid + now().slice(0, 10), n = (AIUSE.get(k) || 0) + 1; AIUSE.set(k, n); if (n > CFG.aiDaily) return [429, { error: 'Günlük sınır doldu' }];
  const sg = fromRelay ? '' : GEM.saglayici(CFG);
  if (sg === 'gemini') { try { return [200, await GEM.sor(CFG, { prompt, images, json: true })]; } catch (e) { return [502, { error: 'Gemini: ' + String(e.message || e).slice(0, 160) }]; } }
  if (sg === 'anthropic') return anthropic(prompt, images);
  if (CFG.mode === 'bulut' && !fromRelay) {
    // Önce mağaza bilgisayarı (ekran kartıyla daha hızlı), olmazsa sunucunun kendi modeli
    const st = syncState(), own = await ollamaReady();
    if (st.storeOnline) { const r = await relayAI(prompt, images, own ? 150e3 : 300e3); if (r[0] === 200 || !own) return r; log('Mağaza okuyamadı, sunucu modeline geçiliyor'); }
    if (!own) return [503, { error: CFG.aiModel ? 'Mağaza bilgisayarı kapalı ve sunucudaki yapay zekâ hazır değil.' : 'Mağaza bilgisayarı kapalı ya da internete bağlı değil. Yapay zekâ okuması o bilgisayarda çalışır.' }];
  }
  try {
    const r = await fetch(CFG.ollama + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(300e3),
      body: JSON.stringify({ model: CFG.aiModel, stream: false, format: 'json', keep_alive: CFG.aiKeep === '-1' ? -1 : (CFG.aiKeep || '10m'), options: { temperature: 0, num_ctx: 8192 },
        messages: [{ role: 'user', content: prompt + '\n\nYalnızca istenen JSON nesnesini döndür, başka metin yazma.', images: images.map(i => i.data) }] }) });
    const j = await r.json();
    if (!r.ok) return [502, { error: j.error || 'Yerel yapay zekâ yanıt vermedi' }];
    const t = (j.message && j.message.content) || ''; const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return [502, { error: 'Okunabilir yanıt gelmedi' }];
    return [200, JSON.parse(t.slice(a, b + 1))];
  } catch (e) { return [503, { error: 'Yerel yapay zekâ (Ollama) çalışmıyor' }]; }
}
async function aiChat(se, b, fromRelay) {
  const x = ctx(se, q => (DOCS.get(q) || {}).d); if (!fromRelay && !(x.isStaff || x.isTailor)) return [403, { error: 'Yetkiniz yok' }];
  const sys = String((b && b.system) || '').slice(0, 20000), msgs = Array.isArray(b && b.messages) ? b.messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 30000) })) : [];
  if (!msgs.length) return [400, { error: 'Geçersiz istek' }];
  if (!fromRelay) { const k = 'c' + se.uid + now().slice(0, 10), n = (AIUSE.get(k) || 0) + 1; AIUSE.set(k, n); if (n > (CFG.aiChatDaily || 300)) return [429, { error: 'Günlük sohbet sınırı doldu' }]; }
  const sgc = fromRelay ? '' : GEM.saglayici(CFG);
  if (sgc === 'gemini') { try { return [200, { text: await GEM.sor(CFG, { sys, msgs, maxTokens: 2000 }) }]; } catch (e) { return [502, { error: 'Gemini: ' + String(e.message || e).slice(0, 160) }]; } }
  if (sgc === 'anthropic') {
    try { const r = await fetch(process.env.MARIFA_ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.timeout(120e3), headers: { 'x-api-key': CFG.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: CFG.anthropicModel, max_tokens: 2000, system: sys, messages: msgs }) });
      const j = await r.json(); if (!r.ok) return [502, { error: (j.error && j.error.message) || 'Yapay zekâ yanıt vermedi' }]; return [200, { text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') }]; } catch (e) { return [503, { error: 'Yapay zekâ servisine ulaşılamadı' }]; } }
  const model = CFG.aiTextModel || CFG.aiModel;
  if (CFG.mode === 'bulut' && !fromRelay && !(await ollamaReady())) { const st = syncState(); if (st.storeOnline) return relayAI(null, null, 150e3, { system: sys, messages: msgs }); return [503, { error: 'Yapay zekâ şu an kullanılamıyor (mağaza bilgisayarı kapalı, sunucuda model yok).' }]; }
  try { const r = await fetch(CFG.ollama + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(240e3), body: JSON.stringify({ model, stream: false, keep_alive: CFG.aiKeep === '-1' ? -1 : (CFG.aiKeep || '10m'), options: { temperature: 0.3, num_ctx: 8192 }, messages: [{ role: 'system', content: sys }, ...msgs] }) });
    const j = await r.json(); if (!r.ok) return [502, { error: j.error || 'Yerel yapay zekâ yanıt vermedi' }]; return [200, { text: String((j.message && j.message.content) || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim() }]; }
  catch (e) { return [503, { error: 'Yerel yapay zekâ (Ollama) çalışmıyor' }]; }
}
async function anthropic(prompt, images) {
  try {
    const r = await fetch(process.env.MARIFA_ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.timeout(300e3), headers: { 'x-api-key': CFG.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: CFG.anthropicModel, max_tokens: 16000, messages: [{ role: 'user', content: [...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })), { type: 'text', text: prompt + '\n\nYalnızca istenen JSON nesnesini döndür, başka metin yazma.' }] }] }) });
    const j = await r.json(); if (!r.ok) return [502, { error: (j.error && j.error.message) || 'Yapay zekâ yanıt vermedi' }];
    if (j.stop_reason === 'max_tokens') return [502, { error: 'Yanıt çok uzun geldi; sayfaları tek tek okutun' }];
    const t = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''); const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return [502, { error: 'Okunabilir yanıt gelmedi' }]; return [200, JSON.parse(t.slice(a, b + 1))];
  } catch (e) { return [503, { error: 'Yapay zekâ servisine ulaşılamadı' }]; }
}
async function aiLocal(b) { return ai({ uid: '__relay', email: '' }, b, true); }
async function ollamaReady() {
  if (!CFG.aiModel) return false;
  try { const r = await fetch(CFG.ollama + '/api/tags', { signal: AbortSignal.timeout(2500) }); const j = await r.json(); return (j.models || []).some(m => m.name === CFG.aiModel || m.name === CFG.aiModel + ':latest'); } catch (e) { return false; }
}
async function aiStatus() {
  { const sg = GEM.saglayici(CFG); if (sg === 'gemini') return { ok: true, ready: true, model: GEM.model(CFG) + ' (Google Gemini)' }; if (sg === 'anthropic') return { ok: true, ready: true, model: CFG.anthropicModel + ' (Anthropic API)' }; }
  if (CFG.mode === 'bulut') { const st = syncState(), own = await ollamaReady(); return { ok: !!st.storeOnline || own, ready: !!st.storeOnline || own, store: !!st.storeOnline, own, model: own ? CFG.aiModel : '', relay: true }; }
  try { const r = await fetch(CFG.ollama + '/api/tags', { signal: AbortSignal.timeout(3000) }); const j = await r.json(); const has = (j.models || []).some(m => m.name === CFG.aiModel || m.name === CFG.aiModel + ':latest'); return { ok: true, model: CFG.aiModel, ready: has }; }
  catch (e) { return { ok: false, model: CFG.aiModel, ready: false }; }
}

/* ================= HTTP ================= */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.css': 'text/css', '.wasm': 'application/wasm', '.mjs': 'text/javascript; charset=utf-8', '.gz': 'application/octet-stream', '.onnx': 'application/octet-stream' };
let CSP = '';
try { CSP = fs.readFileSync(path.join(__dirname, 'csp.txt'), 'utf8').trim(); } catch (e) { try { CSP = fs.readFileSync(path.join(ROOT, 'csp.txt'), 'utf8').trim(); } catch (e2) {} }
function headers(res, extra) {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()'); res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (CSP) res.setHeader('Content-Security-Policy', CSP);
  for (const [k, v] of Object.entries(extra || {})) res.setHeader(k, v);
}
const send = (res, code, obj, extra) => { headers(res, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra)); res.writeHead(code); res.end(JSON.stringify(obj)); };
function body(req, max) { return new Promise((ok, no) => { let n = 0; const ch = []; req.on('data', c => { n += c.length; if (n > max) { no(new Error('big')); req.destroy(); } else ch.push(c); }); req.on('end', () => { try { ok(ch.length ? JSON.parse(Buffer.concat(ch).toString('utf8')) : {}); } catch (e) { no(e); } }); req.on('error', no); }); }
const isLocal = req => !CFG.behindProxy && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
const ipOf = req => (CFG.behindProxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || '';
function cookie(req, t, maxAge) { const sec = req.socket.encrypted || CFG.behindProxy ? '; Secure' : ''; return 'mrf=' + t + '; Path=/; HttpOnly; SameSite=Strict' + sec + (maxAge != null ? '; Max-Age=' + maxAge : ''); }
const meOut = se => ({ uid: se.uid, email: se.email, emailVerified: true, mfa: se.mfa, second: se.second });

async function api(req, res, u) {
  const p = u.pathname, M = req.method;
  // iyzico dönüşü müşterinin tarayıcısından gelen form gönderimidir (X-MRF taşımaz); sonuç iyzico'dan ayrıca doğrulanır
  if (p === '/api/site/iyzico' && M === 'POST' && onlineApi) { try { return await onlineApi.site(req, res, u); } catch (e) { return send(res, 500, { error: 'internal' }); } }
  if (M !== 'GET' && req.headers['x-mrf'] !== '1') return send(res, 403, { error: 'csrf' }); // başka sitelerden gelen isteklere karşı
  const se = sessionOf(req);
  try {
    if (p.startsWith('/api/sms/') && smsApi) return smsApi(req, res, u, se);
    if (p.startsWith('/api/site/') && onlineApi) return onlineApi.site(req, res, u);
    if (p.startsWith('/api/okut/') && okutApi) return okutApi(req, res, u, se);
    if ((p.startsWith('/api/arama/') || p.startsWith('/api/ai-satis/') || p.startsWith('/api/ses/')) && aiSatisApi) return aiSatisApi(req, res, u, se);
    if (p.startsWith('/api/bakim/') && bakimApi) return bakimApi(req, res, u, se);
    if (p.startsWith('/api/piyasa/') && piyasaApi) return piyasaApi(req, res, u, se);
    if (p.startsWith('/api/foto/') && fotoApi) return fotoApi(req, res, u, se);
    if ((p.startsWith('/api/studyo/') || p === '/api/anahtar') && studyoApi) return studyoApi(req, res, u, se);
    if (p.startsWith('/api/online/') && onlineApi) return onlineApi.personel(req, res, u, se);
    if (p.startsWith('/api/basvuru/') && basvuruApi) return basvuruApi(req, res, u, se);
    if (p.startsWith('/api/katil/') && katilApi) return katilApi(req, res, u, se);
    if ((p === '/api/kur' || p.startsWith('/api/trendyol/')) && araclarApi) return araclarApi(req, res, u, se);
    if ((p.startsWith('/api/yedek/') || p.startsWith('/api/drive/') || p.startsWith('/api/guncelleme/')) && yedekApi) return yedekApi(req, res, u, se);
    if (p === '/api/surum' && M === 'GET') return send(res, 200, { v: SURUM, mode: CFG.mode });
    if (p === '/api/durum' && M === 'GET') return send(res, 200, { v: SURUM, setup: CFG.mode !== 'magaza' && !Object.keys(AUTH.users).length, local: isLocal(req), needCode: !!CFG.setupCode, mode: CFG.mode });
    if (p.startsWith('/api/repl/')) return repl(req, res, u);
    if (p === '/api/setup' && M === 'POST') {
      if (Object.keys(AUTH.users).length) return send(res, 409, { error: 'Kurulum zaten yapılmış' });
      const b = await body(req, 4096);
      if (CFG.mode === 'magaza') return send(res, 409, { error: 'Bu bilgisayar bulut sunucusuyla eşitleniyor; hesaplar oradan gelir.' });
      if (CFG.setupCode ? !safeEq(String(b.code || ''), CFG.setupCode) : !isLocal(req)) return send(res, 403, { error: CFG.setupCode ? 'Kurulum kodu yanlış' : 'İlk kurulum yalnızca MARİFA bilgisayarının kendisinden yapılabilir.' });
      const email = kimlik(b.email);
      if (!/^[^@\s]+@[^@\s]+$/.test(email)) return send(res, 400, { error: 'Geçerli bir e-posta ya da cep telefonu (05XX XXX XX XX) yazın' });
      if (pwWeak(b.password)) return send(res, 400, { error: 'Şifre en az 10 karakter olmalı, harf ve rakam içermeli' });
      const uid = 'U' + crypto.randomBytes(8).toString('hex'), au = { email, owner: true, at: now() }; setPw(au, b.password); AUTH.users[uid] = au; saveAuth();
      serverWrite('users/' + uid, { role: 'owner', email, name: email.endsWith('@tel') ? 'Sahip' : email.split('@')[0], at: now() }); serverWrite('meta/owner', { uid, at: now() });
      serverAudit('İlk kurulum: mağaza sahibi oluşturuldu', email, uid, email);
      return send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, newSession(uid, false)) });
    }
    if (p === '/api/login' && M === 'POST') {
      const b = await body(req, 4096), key = ipOf(req) + '|' + kimlik(b.email), w = failWait(key);
      if (w) return send(res, 429, { error: 'auth/too-many-requests', wait: w });
      const f = byEmail(b.email); await new Promise(r => setTimeout(r, 300 + Math.random() * 300));
      if (!f || f[1].disabled || !pwOk(f[1], b.password || '')) { failAdd(key); if (f) serverAudit('Hatalı giriş denemesi', ipOf(req), f[0], f[1].email); return send(res, 401, { error: 'auth/invalid-credential' }); }
      FAILS.delete(key); const [uid, au] = f;
      if (au.totp && au.totp.on) { const pend = tok(); PEND.set(sha(pend), { uid, until: Date.now() + 300e3, n: 0 }); return send(res, 200, { mfa: true, pend }); }
      { const t = newSession(uid, false); return send(res, 200, req.headers['x-mrf-native'] ? { ok: true, token: t } : { ok: true }, { 'Set-Cookie': cookie(req, t) }); }
    }
    if (p === '/api/login2' && M === 'POST') {
      const b = await body(req, 4096), k = sha(String(b.pend || '')), pe = PEND.get(k);
      if (!pe || pe.until < Date.now() || pe.n >= 5) { PEND.delete(k); return send(res, 401, { error: 'auth/invalid-verification-code', expired: true }); }
      const au = AUTH.users[pe.uid]; if (!totpOk(au.totp, b.code)) { pe.n++; return send(res, 401, { error: 'auth/invalid-verification-code' }); }
      PEND.delete(k); saveAuth(); { const t = newSession(pe.uid, true); return send(res, 200, req.headers['x-mrf-native'] ? { ok: true, token: t } : { ok: true }, { 'Set-Cookie': cookie(req, t) }); }
    }
    if (p === '/api/logout' && M === 'POST') { if (se) { delete SES[se.key]; saveSes(); } return send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, '', 0) }); }
    if (M === 'GET' && p === '/api/col' && u.searchParams.get('c') === 'pub') { const out = []; for (const [k, x] of DOCS) if (k.startsWith('pub/')) out.push({ id: k.slice(4), d: x.d, v: x.v }); return send(res, 200, { docs: out, ver: VER }); }
    if (!se) return send(res, 401, { error: 'unauthenticated' });
    if (p === '/api/me') return send(res, 200, meOut(se));
    if (p === '/api/get' && M === 'GET') {
      const q = u.searchParams.get('p'); if (!okPath(q)) return send(res, 400, { error: 'invalid-argument' });
      const x = DOCS.get(q); if (!canRead(se, q, x ? x.d : { br: ctx(se, z => (DOCS.get(z) || {}).d).myBr() })) return send(res, 403, { error: 'permission-denied' });
      return send(res, 200, x ? { exists: true, d: x.d, v: x.v } : { exists: false, v: 0 });
    }
    if (p === '/api/col' && M === 'GET') {
      const c = u.searchParams.get('c'); if (!/^[A-Za-z0-9_]+$/.test(c || '')) return send(res, 400, { error: 'invalid-argument' });
      const out = []; for (const [k, x] of DOCS) if (k.startsWith(c + '/') && canRead(se, k, x.d)) out.push({ id: k.slice(c.length + 1), d: x.d, v: x.v });
      if (!out.length && !canRead(se, c + '/x', { br: ctx(se, q => (DOCS.get(q) || {}).d).myBr() })) return send(res, 403, { error: 'permission-denied' });
      return send(res, 200, { docs: out, ver: VER });
    }
    if (p === '/api/stream' && M === 'GET') {
      headers(res, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.writeHead(200); res.write(': merhaba\n\n');
      const cl = { req, res }; CLIENTS.add(cl); req.on('close', () => CLIENTS.delete(cl)); return;
    }
    if (p === '/api/commit' && M === 'POST') { const b = await body(req, 30e6); const r = commit(se, b.ops); return send(res, r.code, r.code === 200 ? { vs: r.vs } : { error: r.err }); }
    if (p === '/api/ai/sohbet' && M === 'POST') { const [c, j] = await aiChat(se, await body(req, 2e6)); return send(res, c, j); }
    if (p === '/api/ai' && M === 'POST') { const [c, j] = await ai(se, await body(req, 20e6)); return send(res, c, j); }
    if (p === '/api/ai/durum') return send(res, 200, await aiStatus());
    if (p === '/api/ai/kota' && M === 'GET') { const g = now().slice(0, 10); return send(res, 200, { sohbet: AIUSE.get('c' + se.uid + g) || 0, sohbetSinir: CFG.aiChatDaily || 300, gorev: AIUSE.get(se.uid + g) || 0, gorevSinir: CFG.aiDaily || 0 }); }
    if (CFG.mode === 'magaza' && (p === '/api/pw' || p.startsWith('/api/totp/') || p.startsWith('/api/kullanici/') && p !== '/api/kullanici/liste')) return send(res, 409, { error: 'Bu işlemi bulut adresinden yapın (' + CFG.cloud + ').' });
    if (p === '/api/esitleme') return send(res, 200, syncState());
    if (p === '/api/pw' && M === 'POST') {
      const b = await body(req, 4096), au = AUTH.users[se.uid];
      if (!pwOk(au, b.old || '')) return send(res, 400, { error: 'Mevcut şifre yanlış' });
      if (pwWeak(b.new)) return send(res, 400, { error: 'Yeni şifre en az 10 karakter olmalı, harf ve rakam içermeli' });
      setPw(au, b.new); au.pwAt = Date.now() - 1; saveAuth(); killSessions(se.uid, se.key); SES[se.key].at = Date.now(); saveSes(); serverAudit('Şifre değiştirildi', '', se.uid, se.email); return send(res, 200, { ok: true });
    }
    if (p === '/api/totp/start' && M === 'POST') { const au = AUTH.users[se.uid]; au.totpNew = b32enc(crypto.randomBytes(20)); saveAuth(); return send(res, 200, { secret: au.totpNew }); }
    if (p === '/api/totp/enroll' && M === 'POST') {
      const b = await body(req, 4096), au = AUTH.users[se.uid]; if (!au.totpNew) return send(res, 400, { error: 'auth/invalid-verification-code' });
      const t = { secret: au.totpNew, on: true }; if (!totpOk(t, b.code)) return send(res, 400, { error: 'auth/invalid-verification-code' });
      au.totp = t; delete au.totpNew; saveAuth(); killSessions(se.uid, se.key); SES[se.key].second = true; saveSes(); return send(res, 200, { ok: true });
    }
    // Kullanıcı yönetimi (sahip / yönetici)
    const x = ctx(se, q => (DOCS.get(q) || {}).d);
    if (p.startsWith('/api/kullanici/')) {
      if (!x.isAdmin || M !== 'POST') return send(res, 403, { error: 'Yetkiniz yok' });
      const b = await body(req, 4096);
      if (p === '/api/kullanici/liste') return send(res, 200, { users: Object.fromEntries(Object.entries(AUTH.users).map(([k, v]) => [k, { email: v.email, disabled: !!v.disabled, mfa: !!(v.totp && v.totp.on), owner: !!v.owner }])) });
      if (p === '/api/kullanici/ekle') {
        let r; try { r = hesapAc(b.email, b.password, b.name, se.uid); } catch (e) { return send(res, 400, { error: e.message }); }
        serverAudit('Kullanıcı hesabı açıldı', r.email, se.uid, se.email); return send(res, 200, { ok: true, uid: r.uid });
      }
      const au = AUTH.users[b.uid]; if (!au || b.uid === se.uid) return send(res, 400, { error: 'Geçersiz kullanıcı' }); if (au.owner && !x.isOwner) return send(res, 403, { error: 'Yetkiniz yok' });
      if (p === '/api/kullanici/sifre') { if (pwWeak(b.password)) return send(res, 400, { error: 'Şifre en az 10 karakter olmalı, harf ve rakam içermeli' }); setPw(au, b.password); au.pwAt = Date.now(); saveAuth(); killSessions(b.uid); serverAudit('Kullanıcı şifresi sıfırlandı', au.email, se.uid, se.email); return send(res, 200, { ok: true }); }
      if (p === '/api/kullanici/durdur') { au.disabled = !!b.off; saveAuth(); if (au.disabled) killSessions(b.uid); serverAudit(au.disabled ? 'Kullanıcı devre dışı bırakıldı' : 'Kullanıcı yeniden açıldı', au.email, se.uid, se.email); return send(res, 200, { ok: true }); }
      if (p === '/api/kullanici/mfasifirla') { if (!x.isOwner) return send(res, 403, { error: 'Yalnızca mağaza sahibi' }); delete au.totp; saveAuth(); killSessions(b.uid); const ud = (DOCS.get('users/' + b.uid) || {}).d; if (ud) serverWrite('users/' + b.uid, Object.assign(clone(ud), { mfa: false })); serverAudit('İki adımlı doğrulama sıfırlandı', au.email, se.uid, se.email); return send(res, 200, { ok: true }); }
    }
    return send(res, 404, { error: 'not-found' });
  } catch (e) { log('API hatası', p, e && e.message); return send(res, 500, { error: 'internal' }); }
}
const PEND = new Map();
let aiSatisApi = null, bakimApi = null, onlinePay = null, piyasaApi = null, fotoApi = null, studyoApi = null;
/** Yeni kullanıcı hesabı (rolsüz: 'none'; yönetici rol verince girer). Hesap aç ve QR ile personel kaydı ortak kullanır. */
function hesapAc(email0, password, name, by, ek) {
  const email = kimlik(email0); if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new Error('Geçerli bir e-posta ya da cep telefonu (05XX XXX XX XX) yazın');
  if (byEmail(email)) throw new Error(email.endsWith('@tel') ? 'Bu telefon numarası zaten kayıtlı' : 'Bu e-posta zaten kayıtlı'); if (pwWeak(password)) throw new Error('Şifre en az 10 karakter olmalı, harf ve rakam içermeli');
  const uid = 'U' + crypto.randomBytes(8).toString('hex'), au = { email, at: now(), by }; setPw(au, password); AUTH.users[uid] = au; saveAuth();
  serverWrite('users/' + uid, { role: 'none', email, name: String(name || (email.endsWith('@tel') ? 'Personel' : email.split('@')[0])).slice(0, 60), at: now(), ...(ek || {}) });
  return { uid, email };
}
let katilApi = null;
let yedekApi = null, araclarApi = null, basvuruApi = null, smsApi = null, smsGonder = null, smsCfg = null, tyApi = null, onlineApi = null, okutApi = null;
const safeEq = (a, b) => { const x = Buffer.from(sha(a)), y = Buffer.from(sha(b)); return crypto.timingSafeEqual(x, y); };
let afterLocal = () => {}, syncState = () => ({ mode: CFG.mode }), repl = (req, res) => send(res, 404, { error: 'not-found' }), relayAI = async () => [503, { error: 'Yapay zekâ yok' }];
require('./esitleme.js')({ CFG, DATA, DOCS, TOMB, AUTH: () => AUTH, setAuth: a => { AUTH = a; writeAtomic(AUTHF, JSON.stringify(AUTH, null, 1)); }, getVer: () => VER, serverWrite, send, headers, body, sha, safeEq, log, now, clone, ai: (b) => aiLocal(b), aiChat: (b) => aiChat(null, b, true), hooks: h => { afterLocal = h.afterLocal || afterLocal; syncState = h.syncState || syncState; repl = h.repl || repl; relayAI = h.relayAI || relayAI; authChanged = h.authChanged || authChanged; } });

function stat(req, res, u) {
  let f = decodeURIComponent(u.pathname); if (f.endsWith('/')) f += 'index.html';
  const fp = path.normalize(path.join(PUB, f)); if (!fp.startsWith(PUB + path.sep)) { res.writeHead(400); return res.end(); }
  fs.stat(fp, (e, st) => {
    if (e || !st.isFile()) { headers(res); res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Bulunamadı'); }
    headers(res, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': /\/vendor\//.test(fp) ? 'max-age=31536000' : 'no-cache' });
    res.writeHead(200); fs.createReadStream(fp).pipe(res);
  });
}
function handler(req, res) {
  const u = new URL(req.url, 'http://x');
  if (req.socket.encrypted) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  if (u.pathname.startsWith('/api/')) {
    const o = String(req.headers.origin || '');
    if (/^(capacitor:\/\/localhost|https?:\/\/localhost(:\d+)?|file:\/\/)$/.test(o) || o === 'null') {
      res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-MRF, X-MRF-Native'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS'); res.setHeader('Access-Control-Max-Age', '600');
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    }
    if (u.pathname === '/api/stream' && u.searchParams.get('t')) req.__qt = u.searchParams.get('t').replace(/[^A-Za-z0-9_-]/g, '');
    return api(req, res, u);
  }
  if (onlineApi && onlineApi.seo && /^\/(robots\.txt|sitemap\.xml|feed\.xml|urun\/[a-z0-9-]{1,80})$/.test(u.pathname) && req.method === 'GET') { try { if (onlineApi.seo(req, res, u)) return; } catch (e) { log('SEO sayfası: ' + e.message); } } // arama motorları: robots, site haritası, ürün sayfaları
  if (u.pathname === '/' && onlineApi && onlineApi.kok(req.headers.host)) u.pathname = '/site.html'; // site alan adı: kök adreste mağaza sitesi açılır
  if (!req.socket.encrypted && !CFG.behindProxy && !isLocal(req) && SECURE) { const h = String(req.headers.host || '').replace(/:\d+$/, ''); res.writeHead(301, { Location: 'https://' + h + ':' + CFG.httpsPort + req.url }); return res.end(); }
  return stat(req, res, u);
}
let SECURE = null;
const pfx = path.join(ROOT, CFG.pfx);
const pemK = path.join(ROOT, 'sertifika.key'), pemC = path.join(ROOT, 'sertifika.crt');
if (!fs.existsSync(pfx) && fs.existsSync(pemK) && fs.existsSync(pemC)) {
  try { SECURE = https.createServer({ key: fs.readFileSync(pemK), cert: fs.readFileSync(pemC), minVersion: 'TLSv1.2' }, handler); SECURE.listen(CFG.httpsPort, CFG.bind || '0.0.0.0'); } catch (e) { log('Sertifika açılamadı:', e.message); SECURE = null; }
}
if (fs.existsSync(pfx)) {
  try { SECURE = https.createServer({ pfx: fs.readFileSync(pfx), passphrase: CFG.pfxPass, minVersion: 'TLSv1.2' }, handler); SECURE.listen(CFG.httpsPort, CFG.bind || '0.0.0.0'); }
  catch (e) { log('Sertifika açılamadı:', e.message); SECURE = null; }
}
// Sertifika yoksa: yalnızca bu bilgisayardan erişilir (ağdan erişim kapalı)
http.createServer(handler).listen(CFG.httpPort, CFG.bind || (SECURE ? '0.0.0.0' : '127.0.0.1'));
const ips = Object.values((() => { try { return os.networkInterfaces(); } catch (e) { return {}; } })()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
log('MARİFA hazır.');
log('Bu bilgisayarda:  http://localhost:' + CFG.httpPort);
if (SECURE) ips.forEach(ip => log('Telefon/tablet:   https://' + ip + ':' + CFG.httpsPort));
else log('Ağdan erişim kapalı (sertifika yok). Telefonlar için kur.bat ile sertifika oluşturun.');
require('./sms.js')({ DATA, DOCS, send, body, ctx, serverAudit, expose: (f, c) => { smsGonder = f; smsCfg = c; }, hook: h => { smsApi = h; } });
require('./ai_satis.js')({ DOCS, DATA, CFG, send, body, ctx, serverAudit, log, dinle: f => YAZ_DINLE.push(f), hook: h => { aiSatisApi = h; } });
require('./okut.js')({ DOCS, CFG, send, body, ctx, serverAudit, secure: () => !!SECURE, hook: h => { okutApi = h; } });
require('./basvuru.js')({ DOCS, CFG, send, body, ctx, serverWrite, serverAudit, secure: () => !!SECURE, hook: h => { basvuruApi = h; } });
require('./katil.js')({ DOCS, CFG, send, body, ctx, serverWrite, serverAudit, hesapAc, mode: () => CFG.mode, secure: () => !!SECURE, hook: h => { katilApi = h; } }); // QR ile personel kaydı
const kilit = require('./kilit.js')({ DOCS, CFG, serverWrite, log }); // çoklu sunucu koruması
require('./araclar.js')({ DOCS, DATA, send, body, ctx, serverAudit, log, kilit, expose: t => { tyApi = t; }, hook: h => { araclarApi = h; } });
require('./online.js')({ DATA, DOCS, CFG, send, body, ctx, serverWrite, serverAudit, log, kilit, sms: () => smsGonder, smsCfg: () => smsCfg && smsCfg(), ty: () => tyApi, paylas: o => { onlinePay = o; }, hook: h => { onlineApi = h; } });
require('./bakim.js')({ DOCS, CFG, send, body, ctx, serverWrite, serverAudit, log, kilit, sms: () => smsGonder, online: () => onlinePay, hook: h => { bakimApi = h; } });
require('./piyasa.js')({ DOCS, CFG, send, body, ctx, serverAudit, log, hook: h => { piyasaApi = h; } }); // piyasa fiyatı araştırması (yalnızca yönetici)
require('./foto.js')({ DOCS, CFG, send, body, ctx, serverAudit, log, hook: h => { fotoApi = h; } }); // ürün fotoğrafı bulma (yalnızca yönetici; seçilen aday onayla kaydedilir)
require('./studyo.js')({ DOCS, DATA, CFG, send, body, ctx, serverAudit, serverWrite, log, hook: h => { studyoApi = h; } }); // anahtarlar (yalnızca sahip) + fotoğraf stüdyosu ve galeri (yalnızca yönetici)
require('./yedek.js')({ CFGFILE: process.env.MARIFA_CONFIG || path.join(ROOT, 'ayar.json'), CFG, DOCS, TOMB, DATA, BK, SURUM, AUTH: () => AUTH, setAuth: a => { AUTH = a; writeAtomic(AUTHF, JSON.stringify(AUTH, null, 1)); }, serverWrite, serverAudit, compact, send, body, ctx, sha, safeEq, log, now, isLocal, getVer: () => VER, setDocs: (docs, tomb) => { DOCS.clear(); for (const [k, v] of Object.entries(docs)) DOCS.set(k, v); TOMB.clear(); for (const [k, v] of Object.entries(tomb || {})) TOMB.set(k, v); VER = Math.max(VER, ...[...DOCS.values()].map(x => x.v || 0), 0) + 1; compact(); }, hook: h => { yedekApi = h; } });
module.exports = { canRead, canWrite, commit, DOCS };
