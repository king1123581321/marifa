// Tüm JavaScript dosyalarının sözdizimini denetler ve birim testlerini çalıştırır.
// Kullanım: node scripts/kontrol.js   (yalnızca sözdizimi: node scripts/kontrol.js --hizli)
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'); let n = 0;
for (const d of ['electron', 'server', 'scripts', 'kaynak/yerel', 'testler/birim']) {
  const k = path.join(R, d); if (!fs.existsSync(k)) continue;
  for (const f of fs.readdirSync(k)) if (f.endsWith('.js')) { execFileSync(process.execPath, ['--check', path.join(k, f)]); n++; }
}
console.log('Sözdizimi tamam:', n, 'dosya');
if (!process.argv.includes('--hizli') && fs.existsSync(path.join(R, 'testler/birim'))) {
  const testler = fs.readdirSync(path.join(R, 'testler/birim')).filter(f => f.endsWith('.test.js')).map(f => path.join(R, 'testler/birim', f));
  try { const o = execFileSync(process.execPath, ['--test', '--test-reporter=dot', ...testler], { encoding: 'utf8', stdio: 'pipe' }); }
  catch (e) { process.stdout.write(String(e.stdout || '') + String(e.stderr || '')); console.error('Birim testleri BAŞARISIZ'); process.exit(1); }
  console.log('Birim testleri tamam:', testler.length, 'dosya');
}
