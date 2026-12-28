'use strict';
// Google Gemini metin/görüntü modeli — bağımlılıksız istemci (generateContent). Anahtar: veri/anahtarlar.json (studyo.js yükler → CFG.geminiKey).
// Sağlayıcı seçimi: Ayarlar › Yapay zekâ anahtarları › "Yapay zekâ sağlayıcısı" (CFG.aiSaglayici = 'anthropic' | 'gemini').
// Yapay zekâya gönderilenler Anthropic yoluyla aynıdır (telefon/PII gönderilmez; çağıranlar zaten takma ad kullanır).
const https = require('https');
const TABAN = () => process.env.MARIFA_GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta';
function istek(url, headers, data, sure) {
  return new Promise((ok, no) => { const u = new URL(url), r = https.request({ hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: 'POST', headers: { ...headers, 'content-length': Buffer.byteLength(data) }, timeout: sure || 150e3, rejectUnauthorized: !process.env.MARIFA_TEST_INSECURE },
    res => { const p = []; res.on('data', c => p.push(c)); res.on('end', () => ok({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, body: Buffer.concat(p).toString('utf8') })); });
    r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.on('error', no); r.end(data); });
}
/** Hangi sağlayıcı kullanılacak: seçili olan anahtarı varsa o; yoksa anahtarı olan diğeri; hiçbiri yoksa '' */
function saglayici(CFG) {
  if (CFG.aiSaglayici === 'gemini' && CFG.geminiKey) return 'gemini';
  if (CFG.aiSaglayici === 'anthropic' && CFG.anthropicKey) return 'anthropic';
  return CFG.anthropicKey ? 'anthropic' : CFG.geminiKey ? 'gemini' : '';
}
const model = CFG => CFG.geminiTextModel || 'gemini-3.5-flash';
/** Yanıttan düz metni çıkar */
function metin(j) { return ((((j || {}).candidates || [])[0] || {}).content || {}).parts ? j.candidates[0].content.parts.filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('') : ''; }
/** Metinden ilk JSON nesnesini çıkar */
function jsonAl(t) { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('Okunabilir yanıt gelmedi'); return JSON.parse(t.slice(a, b + 1)); }
/**
 * o: { sys?, msgs?: [{role:'user'|'assistant', content}], prompt?, images?: [{type,data}], json?: bool, search?: bool, maxTokens? }
 * döner: metin (json ise ayrıştırılmış nesne)
 */
async function sor(CFG, o) {
  if (!CFG.geminiKey) throw new Error('Gemini anahtarı yok');
  const contents = o.msgs ? o.msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content || '') }] }))
    : [{ role: 'user', parts: [...(o.images || []).map(i => ({ inline_data: { mime_type: i.type, data: i.data } })), { text: String(o.prompt || '') + (o.json ? '\n\nYalnızca istenen JSON nesnesini döndür, başka metin yazma.' : '') }] }];
  const govde = { contents, generationConfig: { temperature: o.json ? 0 : 0.3, maxOutputTokens: o.maxTokens || (o.json ? 32000 : 4000) } }; // düşünme jetonları da bu sınırdan yer; uzun faturalar kesilmesin
  if (o.sys) govde.systemInstruction = { parts: [{ text: String(o.sys) }] };
  if (o.search) govde.tools = [{ google_search: {} }]; else if (o.json) govde.generationConfig.responseMimeType = 'application/json';
  const r = await istek(TABAN() + '/models/' + encodeURIComponent(model(CFG)) + ':generateContent', { 'x-goog-api-key': CFG.geminiKey, 'content-type': 'application/json' }, JSON.stringify(govde), 240e3);
  let j = {}; try { j = JSON.parse(r.body || '{}'); } catch (e) {}
  if (!r.ok) throw new Error((j.error && (j.error.message || j.error.status)) || ('Gemini yanıt vermedi (' + r.status + ')'));
  const t = metin(j), bit = ((j.candidates || [])[0] || {}).finishReason;
  if (bit === 'MAX_TOKENS' && o.json) throw new Error('Yanıt çok uzun geldi; sayfaları tek tek okutun');
  if (!t) throw new Error(bit === 'SAFETY' || bit === 'RECITATION' ? 'Gemini bu görseli okumadı (' + bit + ')' : 'Gemini boş yanıt döndü');
  return o.json ? jsonAl(t) : t;
}
module.exports = { saglayici, sor, metin, jsonAl, model };
