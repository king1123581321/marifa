"""Fatura okunamayınca gerçek neden (ör. yapay zekâ anahtarı geçersiz) pencerede kalıcı yazılır; sayfa sayfa bildirimde de görünür."""
from ortak import *
import base64, os as _o
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("void __x.A.invoice()"); await pg.wait_for_selector('#fatFirma', timeout=8000)
    png = _o.path.join(E2E_DIR, 'sayfa.png'); open(png, 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
    await pg.set_input_files('#fatDosya', [png, png]); await pg.wait_for_timeout(1000)
    await pg.click('#fatOku'); await pg.wait_for_selector('#fatHataK', timeout=20000)
    t = await pg.locator('#fatHataK').inner_text()
    bekle('Hiçbir sayfa okunamadı. Neden: ' in t and len(t.split('Neden: ')[1].strip()) > 5, f'neden pencerede yazıyor: {t[:120]}')
    bekle(' · ' not in t, 'aynı neden bir kez yazılıyor')
    bekle('Tekrar dene' in await pg.locator('#fatOku').inner_text(), 'tekrar dene düğmesi geldi')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
