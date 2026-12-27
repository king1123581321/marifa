import secrets
SIFRE = 'T' + secrets.token_hex(8) + 'a1'  # her koşuda rastgele deneme şifresi
"""QR ile personel kaydı: yönetici davet QR'ı açar, çalışan telefondan hesabını açar ("Onay bekliyor"), davet tek kullanımlık; rolü baştan verme seçeneği."""
from ortak import *
import json
async def davet(pg, dogrudan=False):
    await pg.evaluate("void __x.A.uQr()"); await pg.wait_for_timeout(400)
    if dogrudan: await pg.check('#shB [name=dogrudan]'); await pg.select_option('#shB [name=rol]', 'staff')
    await pg.click('#shOk');     await pg.wait_for_selector('#uQrK canvas, #uQrK img, #uQrK svg', timeout=10000)
    return await pg.locator('#shB details input').input_value()
async def kayit(ctx, url, ad, ep):
    tp = await ctx.new_page(); await tp.goto(url.replace(url.split('/personel.html')[0], U.rstrip('/'))); await tp.wait_for_selector('#f:not(.hide)', timeout=8000)
    await tp.fill('[name=ad]', ad); await tp.fill('[name=eposta]', ep); await tp.fill('[name=sifre]', SIFRE); await tp.fill('[name=sifre2]', SIFRE)
    await tp.click('#gb'); await tp.wait_for_timeout(600); hata = await tp.locator('#err').inner_text()
    await tp.check('[name=kvkk]'); await tp.click('#gb'); await tp.wait_for_selector('#ok:not(.hide)', timeout=8000)
    return tp, hata
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    url = await davet(pg); bekle('/personel.html#t=' in url, f'QR bağlantısı oluştu: {url[:60]}…')
    ctx2 = await b.new_context(viewport={'width': 390, 'height': 844}, ignore_https_errors=True)
    tp, hata = await kayit(ctx2, url, 'Ayşe Demir', 'ayse@magaza.local')
    bekle('Aydınlatma' in hata, 'aydınlatma onayı zorunlu')
    bekle('onaylayınca' in await tp.locator('#okT').inner_text() and '#t=' not in tp.url, 'hesap açıldı, onay bekliyor; anahtar adresten silindi')
    await pg.wait_for_timeout(4500)
    u = json.loads(await E("JSON.stringify(Object.values(__x.S.users).find(u=>u.email==='ayse@magaza.local')||null)"))
    bekle(u and u['role'] == 'none' and u['name'] == 'Ayşe Demir' and u.get('kaynak') == 'qr-davet', f'kullanıcılar listesinde “Onay bekliyor”: {u and u["role"]}')
    bekle(not await E("document.querySelector('#sheet').classList.contains('on')"), 'kayıt olunca QR penceresi kendiliğinden kapandı')
    tp2 = await ctx2.new_page(); await tp2.goto(url.replace(url.split('/personel.html')[0], U.rstrip('/'))); await tp2.wait_for_timeout(1500)
    bekle('geçersiz' in await tp2.locator('#hataT').inner_text(), 'davet tek kullanımlık')
    await E("__x.closeSheet()"); await pg.wait_for_timeout(500)
    url2 = await davet(pg, True); tp3, _ = await kayit(ctx2, url2, 'Mehmet Kaya', 'mehmet@magaza.local'); await pg.wait_for_timeout(2500)
    u = json.loads(await E("JSON.stringify(Object.values(__x.S.users).find(u=>u.email==='mehmet@magaza.local')||null)"))
    bekle(u and u['role'] == 'staff', f'“Onayımı beklemesin” seçilince rol baştan Personel: {u and u["role"]}')
    st = await tp3.evaluate("fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json','X-MRF':'1'},body:JSON.stringify({email:'mehmet@magaza.local',password:'"+SIFRE+"'})}).then(r=>r.status)")
    bekle(st == 200, f'yeni personel kendi şifresiyle giriş yapabiliyor: {st}')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
