import secrets
SIFRE = 'T' + secrets.token_hex(8) + 'a1'  # her koşuda rastgele deneme şifresi
"""Telefonla kayıt: çalışan QR'dan cep numarasıyla hesap açar; 05.., 5.., +90.. yazımlarıyla girer; aynı numara ikinci kez açılamaz; listede numara okunur biçimde görünür."""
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
    ctx2 = await b.new_context(viewport={'width': 390, 'height': 844}, ignore_https_errors=True)
    url = await davet(pg, True); tp, _ = await kayit(ctx2, url, 'Zeynep Ak', '0532 111 22 33')
    bekle('05321112233' in await tp.locator('#okT').inner_text(), 'kayıt sonrası giriş adı numara olarak gösterildi')
    await pg.wait_for_timeout(2500)
    u = json.loads(await E("JSON.stringify(Object.values(__x.S.users).find(u=>u.name==='Zeynep Ak')||null)"))
    bekle(u and u['email'] == '905321112233@tel' and u['role'] == 'staff', f'hesap numarayla açıldı: {u and u["email"]}')
    bekle(await E("kGoster('905321112233@tel')") == '0532 111 22 33', 'numara okunur biçimde gösteriliyor')
    for yaz in ['05321112233', '532 111 22 33', '+90 (532) 111-22-33']:
        st = await tp.evaluate("y=>fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json','X-MRF':'1'},body:JSON.stringify({email:y,password:'" + SIFRE + "'})}).then(r=>r.status)", yaz)
        bekle(st == 200, f'“{yaz}” ile giriş: {st}')
    st = await tp.evaluate("fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json','X-MRF':'1'},body:JSON.stringify({email:'05321112234',password:'" + SIFRE + "'})}).then(r=>r.status)")
    bekle(st == 401, f'başka numarayla giriş olmaz: {st}')
    await E("__x.closeSheet()"); await pg.wait_for_timeout(400)
    url2 = await davet(pg, True); tp2 = await ctx2.new_page(); await tp2.goto(url2.replace(url2.split('/personel.html')[0], U.rstrip('/'))); await tp2.wait_for_selector('#f:not(.hide)', timeout=8000)
    await tp2.fill('[name=ad]', 'Başka Kişi'); await tp2.fill('[name=eposta]', '5321112233'); await tp2.fill('[name=sifre]', SIFRE); await tp2.fill('[name=sifre2]', SIFRE); await tp2.check('[name=kvkk]'); await tp2.click('#gb'); await tp2.wait_for_timeout(1200)
    bekle('zaten kayıtlı' in await tp2.locator('#err').inner_text(), 'aynı numara ikinci kez kaydolamaz')
    await tp2.fill('[name=eposta]', '0212 111 22 33'); await tp2.click('#gb'); await tp2.wait_for_timeout(500)
    bekle('05XX' in await tp2.locator('#err').inner_text(), 'sabit hat ya da eksik numara reddedildi')
    r = await E("fetch('/api/kullanici/ekle',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-MRF':'1'},body:JSON.stringify({email:'0544 222 33 44',password:'" + SIFRE + "',name:'Ali Veli'})}).then(r=>r.status)")
    bekle(r == 200, f'yönetici de numarayla hesap açabiliyor: {r}')
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(2500); await pg.locator('button:has-text("Güvenlik")').first.click(); await pg.wait_for_timeout(1500)
    h = await E("document.body.innerText")
    bekle('0544 222 33 44' in h or '0532 111 22 33' in h, 'ayarlardaki kullanıcı listesinde numara okunur görünüyor')
    bekle('@tel' not in h, 'iç yazım (@tel) ekranda görünmüyor')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
