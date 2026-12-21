// Barkod, QR ve PDF kitaplıklarını internetsiz çalışmak için uygulamanın içine indirir (derlemede bir kez).
const fs = require('fs'), path = require('path'), https = require('https');
const LIBS = {
  'zxing.min.js': 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js',
  'jspdf.umd.min.js': 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'qrcode.min.js': 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
};
const dir = path.join(__dirname, '..', 'web', 'vendor'); fs.mkdirSync(dir, { recursive: true });
const get = (u, f) => new Promise((ok, no) => https.get(u, r => { if (r.statusCode >= 300 && r.headers.location) return get(r.headers.location, f).then(ok, no); if (r.statusCode !== 200) return no(new Error(u + ' ' + r.statusCode)); const w = fs.createWriteStream(f); r.pipe(w); w.on('finish', ok); }).on('error', no));
(async () => { for (const [n, u] of Object.entries(LIBS)) { await get(u, path.join(dir, n)); console.log('indirildi', n); } })().catch(e => { console.error(e); process.exit(1); });
