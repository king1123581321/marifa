// Telefon/tablet uygulaması için web arayüzünü mobile/www klasörüne hazırlar.
// Arayüz cihazda çalışır; veriler kurulumda seçilen MARİFA sunucusundan (bulut ya da mağaza bilgisayarı) gelir.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..'), W = path.join(R, 'web'), M = path.join(R, 'mobile', 'www');
const v = JSON.parse(fs.readFileSync(path.join(R, 'package.json'), 'utf8')).version, repo = process.env.RELEASE_REPO || process.env.GITHUB_REPOSITORY || '';
fs.rmSync(M, { recursive: true, force: true }); fs.cpSync(W, M, { recursive: true });
// Büyük çevrimdışı görsel araçlar (OCR, arka plan kaldırma ~35 MB) telefon paketine alınmaz; telefonda sunucunun yapay zekâsı kullanılır
for (const d of ['tesseract', 'ort', 'modeller']) fs.rmSync(path.join(M, 'vendor', d), { recursive: true, force: true });
for (const f of ['sw.js', 'vitrin.html', 'fiyat.html', 'pub.js']) fs.rmSync(path.join(M, f), { force: true });
fs.writeFileSync(path.join(M, 'yerel-config.js'), `// MARİFA mobil uygulama ayarı
window.MARIFA_NATIVE = true; window.MARIFA_APP_VERSION = ${JSON.stringify(v)}; window.MARIFA_RELEASE_REPO = ${JSON.stringify(repo)};
window.MARIFA_FIREBASE = { apiKey: 'yerel', projectId: 'yerel', local: true };
window.MARIFA_AI_URL = '/api/ai';
if (!localStorage.getItem('marifa.api')) location.replace('baglan.html');
window.MARIFA_NATIVE_SAVE = async (name, txt) => { const F = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem; if (!F) throw new Error('Dosya kaydı desteklenmiyor');
  await F.writeFile({ path: 'MARIFA/' + name, data: txt, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true }); };
// Android: yeni sürüm kontrolü (önce yedek, sonra kurulum dosyası)
setTimeout(async () => { try { if (!window.MARIFA_RELEASE_REPO || !/android/i.test(navigator.userAgent)) return;
  const r = await fetch('https://api.github.com/repos/' + window.MARIFA_RELEASE_REPO + '/releases/latest'); if (!r.ok) return; const j = await r.json();
  const nv = String(j.tag_name || '').replace(/^v/, ''), cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
  if (!nv || cmp(nv, window.MARIFA_APP_VERSION) <= 0 || localStorage.getItem('marifa.skipv') === nv) return;
  const apk = (j.assets || []).find(a => /\\.apk$/.test(a.name)); if (!apk) return;
  if (!confirm('MARİFA ' + nv + ' yayımlandı. Önce yedek alınıp yeni sürüm indirilsin mi?')) { localStorage.setItem('marifa.skipv', nv); return; }
  try { if (window.MARIFA_LOCAL) { await window.MARIFA_LOCAL.call('/api/yedek/simdi', {}); const i = await window.MARIFA_LOCAL.call('/api/yedek/son?bilgi=1'); const tk = localStorage.getItem('marifa.tok');
    const b = await fetch(localStorage.getItem('marifa.api') + '/api/yedek/son', { headers: { 'X-MRF': '1', authorization: 'Bearer ' + tk } }); if (b.ok) await window.MARIFA_NATIVE_SAVE(i.name, await b.text()); } } catch (e) {}
  window.open(apk.browser_download_url, '_system'); } catch (e) {} }, 15000);
`);
fs.writeFileSync(path.join(M, 'baglan.html'), `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>MARİFA</title>
<style>body{font:16px/1.45 -apple-system,system-ui,sans-serif;margin:0;padding:calc(40px + env(safe-area-inset-top)) 22px 22px;background:#F5F5F7;color:#1D1D1F}h1{font-size:30px;margin:0 0 6px}p{color:#6e6e73}input{width:100%;box-sizing:border-box;padding:14px;border-radius:14px;border:1px solid #d2d2d7;font:inherit;margin:8px 0 14px;background:#fff}button{width:100%;padding:15px;border:0;border-radius:14px;background:#0A84FF;color:#fff;font:600 17px system-ui}.e{color:#d70015;min-height:22px}small{color:#6e6e73}</style></head>
<body><h1>MARİFA</h1><p>Bağlanılacak sunucuyu seçin. Her yerden erişim için bulut adresinizi, mağaza Wi-Fi’sinde internetsiz çalışmak için mağaza bilgisayarının adresini yazın.</p>
<form id="f"><input id="u" type="url" inputmode="url" placeholder="https://… (ör. https://192.168.1.20:8443)" required><div class="e" id="e"></div><button>Bağlan</button></form>
<p><small>Mağaza bilgisayarına ilk bağlanışta, bilgisayardaki MARİFA simgesi › Telefon bağlantı adresleri ekranındaki adresi kullanın.</small></p>
<script src="baglan.js"></script></body></html>`);
fs.writeFileSync(path.join(M, 'baglan.js'), `document.getElementById('f').addEventListener('submit', async e => { e.preventDefault();
  const u = document.getElementById('u').value.trim().replace(/\\/+$/, ''), er = document.getElementById('e'); er.textContent = '';
  if (!/^https:\\/\\//.test(u)) { er.textContent = 'Adres https:// ile başlamalı.'; return; }
  const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
  if (P) { await P.set({ key: 'pin', value: '' }); await P.set({ key: 'tofu', value: '1' }); } // mağaza bilgisayarının kendi sertifikasını ilk bağlantıda tanı
  try { const r = await fetch(u + '/api/surum', { credentials: 'omit' }); const j = await r.json(); if (!j.v) throw 0;
    if (P) await P.set({ key: 'tofu', value: '0' }); localStorage.setItem('marifa.api', u); location.replace('index.html'); }
  catch (x) { if (P) await P.set({ key: 'tofu', value: '0' }); er.textContent = 'Sunucuya ulaşılamadı. Adresi ve Wi-Fi bağlantısını kontrol edin.'; } });`);
// İçerik güvenliği: arayüz yalnızca cihazdaki dosyaları çalıştırır, veriyi seçilen sunucudan alır
let html = fs.readFileSync(path.join(M, 'index.html'), 'utf8');
html = html.replace('<script src="yerel-sdk.js"></script><script src="yerel-config.js"></script>', '<script src="yerel-config.js"></script><script src="yerel-sdk.js"></script>');
if (!html.includes('<script src="yerel-config.js"></script><script src="yerel-sdk.js"></script>')) { console.error('index.html betik sırası bulunamadı'); process.exit(1); }
const hs = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => "'sha256-" + crypto.createHash('sha256').update(m[1]).digest('base64') + "'");
html = html.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval' ${hs.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' https: data: blob:; media-src 'self' blob: data:; object-src 'none'; base-uri 'none'">`);
fs.writeFileSync(path.join(M, 'index.html'), html);
console.log('mobil arayüz hazır', v);
