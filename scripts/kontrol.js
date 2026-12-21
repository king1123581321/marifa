// Derlemeden önce tüm JavaScript dosyalarının sözdizimini denetler
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'); let n = 0;
for (const d of ['electron', 'server', 'scripts']) for (const f of fs.readdirSync(path.join(R, d))) if (f.endsWith('.js')) { execFileSync(process.execPath, ['--check', path.join(R, d, f)]); n++; }
console.log('Sözdizimi tamam:', n, 'dosya');
