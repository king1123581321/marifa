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
  ['@point-of-sale/webusb-receipt-printer@2.1.0', [['dist/webusb-receipt-printer.umd.js', 'webusb-receipt-printer.umd.js']]]
];
const R = path.join(__dirname, '..'), dir = path.join(R, 'web', 'vendor'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mrf-vendor-'));
fs.mkdirSync(dir, { recursive: true });
try {
  for (const [spec, files] of LIBS) {
    if (files.every(([, to]) => fs.existsSync(path.join(dir, to))) && !process.argv.includes('--yenile')) continue;
    const out = execFileSync(npm, ['pack', spec, '--silent', '--pack-destination', tmp], { encoding: 'utf8', shell: process.platform === 'win32' }).trim().split('\n').pop();
    const x = path.join(tmp, out.replace(/\.tgz$/, '')); fs.mkdirSync(x, { recursive: true });
    execFileSync('tar', ['-xzf', path.join(tmp, out), '-C', x]);
    for (const [from, to] of files) { fs.copyFileSync(path.join(x, 'package', from), path.join(dir, to)); console.log('hazır', to); }
  }
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
