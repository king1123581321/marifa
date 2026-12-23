// Duman testi: kurulum, örnek veri, ana ekranlar, sayfa hatası olmaması, erişilebilirlik raporu
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
let AxeBuilder = null; try { AxeBuilder = require('@axe-core/playwright').default; } catch (e) {}
const OUT = path.join(__dirname, 'cikti'); fs.mkdirSync(OUT, { recursive: true });

test('kurulum ve ana ekranlar', async ({ page }, info) => {
  const P = info.project.name, D = path.join(OUT, P); fs.mkdirSync(D, { recursive: true });
  const hatalar = []; page.on('pageerror', e => hatalar.push(String(e && e.stack || e).slice(0, 300)));
  await page.goto('/'); await page.waitForSelector('#suF, #lgF', { timeout: 15000 });
  if (await page.locator('#suF').count()) {
    await page.fill('#suF [name=e]', 'sahip@test.local'); await page.fill('#suF [name=p]', 'Deneme2026x'); await page.fill('#suF [name=p2]', 'Deneme2026x');
    await page.click('#suF .btn.p'); await page.waitForTimeout(2500);
    await page.click('[data-a=sample]'); await page.waitForTimeout(2500);
  } else { // ilk tarayıcı kurulumu yaptı; diğerleri aynı hesapla giriş yapar
    await page.fill('#lgF [name=e]', 'sahip@test.local'); await page.fill('#lgF [name=p]', 'Deneme2026x');
    await page.click('#lgF .btn.p'); await page.waitForTimeout(3000);
  }
  const rapor = {};
  for (const r of ['ozet', 'satis', 'musteriler', 'vade', 'urunler', 'finans', 'ayarlar']) {
    await page.goto('/#' + r); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(D, r + '.png') });
    if (AxeBuilder) { const a = await new AxeBuilder({ page }).analyze(); rapor[r] = a.violations.map(v => ({ id: v.id, etki: v.impact, adet: v.nodes.length, aciklama: v.help })); }
  }
  fs.writeFileSync(path.join(D, 'erisilebilirlik.json'), JSON.stringify(rapor, null, 2));
  fs.writeFileSync(path.join(D, 'sayfa-hatalari.json'), JSON.stringify(hatalar, null, 2));
  expect(hatalar, 'Sayfa hatası olmamalı').toEqual([]);
});

test('müşteri formları açılıyor (kayıt, imza)', async ({ page }) => {
  const hatalar = []; page.on('pageerror', e => hatalar.push(String(e).slice(0, 300)));
  for (const f of ['basvuru.html#t=0000', 'imza.html#t=0000', 'site.html', 'okut.html']) { await page.goto('/' + f); await page.waitForTimeout(1500); }
  expect(hatalar, 'Sayfa hatası olmamalı').toEqual([]);
});
