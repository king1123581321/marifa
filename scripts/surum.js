// Etiketten (v2.1.0) sürüm numarasını tüm parçalara yazar: masaüstü, sunucu, mobil
const fs = require('fs'), path = require('path');
const v = String(process.argv[2] || process.env.GITHUB_REF_NAME || '').replace(/^v/, '');
if (!/^\d+\.\d+\.\d+$/.test(v)) { console.error('Sürüm biçimi v1.2.3 olmalı:', v); process.exit(1); }
const R = path.join(__dirname, '..'), pj = path.join(R, 'package.json'), p = JSON.parse(fs.readFileSync(pj, 'utf8'));
p.version = v; const repo = process.env.RELEASE_REPO || process.env.GITHUB_REPOSITORY || '';
if (repo.includes('/')) { const [o, n] = repo.split('/'); p.build.publish[0].owner = o; p.build.publish[0].repo = n; }
fs.writeFileSync(pj, JSON.stringify(p, null, 2));
fs.writeFileSync(path.join(R, 'server', 'surum.json'), JSON.stringify({ v }));
console.log('sürüm', v, 'yayın deposu', repo);
