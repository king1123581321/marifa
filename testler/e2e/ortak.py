"""Senaryoların ortak yardımcıları. Her senaryo kendi başına çalışır ve hata durumunda çıkış kodu 1 döndürür."""
import os, json, asyncio
from playwright.async_api import async_playwright

U = os.environ.get('E2E_URL', 'http://localhost:8080/')
CHROME = os.environ.get('CHROME') or next((p for p in ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'] if os.path.exists(p)), None)
E2E_DIR = os.environ.get('E2E_DIR', '/tmp/marifa-e2e')
EPOSTA, SIFRE = 'sahip@t.local', 'Deneme2026x'
C = "([u,b])=>window.MARIFA_LOCAL.call(u,b).then(r=>JSON.stringify(r),e=>'HATA '+e.message)"
HATALAR = []

def bekle(kosul, mesaj):
    """Basit doğrulama: başarısızsa kaydeder, senaryo sonunda çıkış kodu 1 olur."""
    print(('  ✓ ' if kosul else '  ✗ ') + mesaj)
    if not kosul: HATALAR.append(mesaj)

async def tarayici(p, **ek):
    return await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'], **ek)

async def kurulum(pg, ornek=True):
    """İlk kurulum: sahip hesabı açar, istenirse örnek veri yükler. Açılışta çıkan sorulu pencereyi kapatır."""
    await pg.goto(U); await pg.wait_for_selector('#suF, #lgF')
    if await pg.locator('#suF').count():
        await pg.fill('#suF [name=e]', EPOSTA); await pg.fill('#suF [name=p]', SIFRE); await pg.fill('#suF [name=p2]', SIFRE)
        await pg.click('#suF .btn.p'); await pg.wait_for_timeout(2500)
        if ornek: await pg.click('[data-a=sample]'); await pg.wait_for_timeout(2500)
    else:
        await pg.fill('#lgF [name=e]', EPOSTA); await pg.fill('#lgF [name=p]', SIFRE); await pg.click('#lgF .btn.p'); await pg.wait_for_timeout(3000)

async def api(pg, yol, govde=None):
    r = await pg.evaluate(C, [yol, govde])
    return r if r.startswith('HATA') else json.loads(r)

def calistir(senaryo):
    async def ana():
        async with async_playwright() as p:
            b = await tarayici(p)
            try: await senaryo(b)
            finally: await b.close()
    asyncio.run(ana())
    if HATALAR: print('Başarısız:', len(HATALAR)); raise SystemExit(1)
