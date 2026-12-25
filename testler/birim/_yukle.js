'use strict';
// Test yardımcısı: istemci kaynak dosyalarını (tarayıcı betikleri) Node vm içinde yükler.
const fs = require('fs'), path = require('path'), vm = require('vm');
const KOK = path.join(__dirname, '..', '..');
const oku = f => fs.readFileSync(path.join(KOK, f), 'utf8');
/** lib.js'i yükler; tüm üst düzey tanımları döndürür */
function lib() {
  const src = oku('kaynak/moduller/lib.js');
  const adlar = [...src.matchAll(/^(?:const|let|function)\s+([A-Za-z0-9_$]+)/gm)].map(m => m[1]);
  const ctx = vm.createContext({ console, Intl, Math, Date, Number, String, JSON, Array, Object, Uint8Array, TextEncoder });
  vm.runInContext(src + '\n;globalThis.__d={' + adlar.join(',') + '};', ctx);
  return ctx.__d;
}
/** app.js'teki istemci calc() işlevini (ve obal/lateAmt) S verisiyle çalıştırır */
function istemciCalc(S, bugun = '2026-12-25') {
  const src = oku('kaynak/moduller/app.js'), i = src.indexOf('function calc(){'), j = src.indexOf('const lateAmt=', i);
  if (i < 0 || j < 0) throw new Error('calc() app.js içinde bulunamadı');
  const govde = src.slice(i, src.indexOf('\n', j) + 1);
  const ctx = vm.createContext({ S, today: () => bugun });
  vm.runInContext('let memo=null;\n' + govde + '\n;globalThis.__r=calc();', ctx);
  return JSON.parse(JSON.stringify(ctx.__r)); // vm nesnesini bu ortama taşı
}
module.exports = { lib, istemciCalc, oku, KOK };
