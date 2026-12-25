// Uygulamanın kullandığı kitaplıkları npm'den indirip web/vendor klasörüne koyar.
// Böylece MARİFA internetsiz çalışır ve dış CDN'e bağımlı olmaz. Sürümler sabittir (Renovate günceller).
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const LIBS = [
  // [paket@sürüm, [[paket içindeki dosya, vendor içindeki ad], ...]]
  ['@zxing/library@0.21.3', [['umd/index.min.js', 'zxing.min.js']]],
  ['zxing-wasm@3.1.9', [['dist/iife/reader/index.js', 'zxing-wasm-reader.js'], ['dist/reader/zxing_reader.wasm', 'zxing_reader.wasm']]],
  ['jspdf@2.5.1', [['dist/jspdf.umd.min.js', 'jspdf.umd.min.js']]],
  ['qrcodejs@1.0.0', [['qrcode.min.js', 'qrcode.min.js']]],
  ['dompurify@3.5.2', [['dist/purify.min.js', 'purify.min.js']]],
  ['chart.js@4.6.3', [['dist/chart.umd.min.js', 'chart.umd.min.js']]],
  ['libphonenumber-js@1.13.19', [['bundle/libphonenumber-min.js', 'libphonenumber-min.js']]],
  ['xlsx@0.18.5', [['dist/xlsx.full.min.js', 'xlsx.full.min.js']]],
  ['@point-of-sale/receipt-printer-encoder@4.0.1', [['dist/receipt-printer-encoder.umd.js', 'receipt-printer-encoder.umd.js']]],
  ['@point-of-sale/webusb-receipt-printer@2.1.0', [['dist/webusb-receipt-printer.umd.js', 'webusb-receipt-printer.umd.js']]],
  // Çevrimdışı görsel araçlar (yalnızca gerektiğinde yüklenir; mobil pakete girmez — bkz. mobil-hazirla.js)
  ['tesseract.js@7.0.0', [['dist/tesseract.min.js', 'tesseract/tesseract.min.js'], ['dist/worker.min.js', 'tesseract/worker.min.js']]],
  ['tesseract.js-core@7.0.0', [['tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract/tesseract-core-relaxedsimd-lstm.wasm.js'], ['tesseract-core-simd-lstm.wasm.js', 'tesseract/tesseract-core-simd-lstm.wasm.js'], ['tesseract-core-lstm.wasm.js', 'tesseract/tesseract-core-lstm.wasm.js']]],
  ['@tesseract.js-data/tur@1.0.0', [['4.0.0_best_int/tur.traineddata.gz', 'tesseract/lang/tur.traineddata.gz']]],
  ['@tesseract.js-data/eng@1.0.0', [['4.0.0_best_int/eng.traineddata.gz', 'tesseract/lang/eng.traineddata.gz']]],
  ['onnxruntime-web@1.31.1', [['dist/ort.wasm.min.js', 'ort/ort.wasm.min.js'], ['dist/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.mjs'], ['dist/ort-wasm-simd-threaded.wasm', 'ort/ort-wasm-simd-threaded.wasm']]]
];
// npm'de olmayan model dosyaları: adres + SHA-256 (indirilen dosya doğrulanır; uymazsa kullanılmaz)
// U²-Netp (arka plan kaldırma) — model Apache-2.0 (xuebinqin/U-2-Net), dağıtım rembg (MIT) sürüm dosyası
const DOSYALAR = [
  ['https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx', 'modeller/u2netp.onnx', '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8']
];
const R = path.join(__dirname, '..'), dir = path.join(R, 'web', 'vendor'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mrf-vendor-'));
fs.mkdirSync(dir, { recursive: true });
try {
  for (const [spec, files] of LIBS) {
    if (files.every(([, to]) => fs.existsSync(path.join(dir, to))) && !process.argv.includes('--yenile')) continue;
    const out = execFileSync(npm, ['pack', spec, '--silent', '--pack-destination', tmp], { encoding: 'utf8', shell: process.platform === 'win32' }).trim().split('\n').pop();
    const x = path.join(tmp, out.replace(/\.tgz$/, '')); fs.mkdirSync(x, { recursive: true });
    execFileSync('tar', ['-xzf', path.join(tmp, out), '-C', x]);
    for (const [from, to] of files) { fs.mkdirSync(path.dirname(path.join(dir, to)), { recursive: true }); fs.copyFileSync(path.join(x, 'package', from), path.join(dir, to)); console.log('hazır', to); }
  }
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
(async () => {
  for (const [url, to, sha] of DOSYALAR) {
    const f = path.join(dir, to); if (fs.existsSync(f) && !process.argv.includes('--yenile')) continue;
    try {
      const r = await fetch(url, { redirect: 'follow' }); if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer()), h = require('crypto').createHash('sha256').update(b).digest('hex');
      if (h !== sha) throw new Error('SHA-256 uyuşmadı (' + h.slice(0, 12) + '…)');
      fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); console.log('hazır', to);
    } catch (e) { console.log('UYARI', to, 'indirilemedi:', e.message, '— bu özellik çevrimdışı çalışmaz, uygulama yine açılır'); }
  }
})();
