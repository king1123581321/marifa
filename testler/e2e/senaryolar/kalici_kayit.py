"""Kalıcı müşteri kayıt QR'ı: yönetici oluşturur, QR bağlantısı her açılışta tek kullanımlık form açar, başvuru Müşteriler'de bekler,
kaydedilince müşteri kartı oluşur; fiyat listesi alt bilgisinde kayıt ve Instagram QR'ları; yenileyince eski bağlantı çalışmaz."""
from ortak import *
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg)
    await pg.goto(U + '#musteriler'); await pg.wait_for_timeout(1200)
    await pg.click('[data-a=kqOlustur]'); await pg.wait_for_timeout(1500)
    url = await E("__x.SET().kayitQr||''"); bekle('/basvuru.html#k=' in url, f'kalıcı bağlantı ayarlara yazıldı: {url[:50]}…')
    bekle(await pg.locator('#kqQr canvas').count() == 1, 'Müşteriler ekranında QR görünüyor')
    yol = url.split('/basvuru.html')[1]
    m = await (await b.new_context(viewport={'width': 390, 'height': 844})).new_page()
    await m.goto(U + 'basvuru.html' + yol); await m.wait_for_selector('#f:not(.hide)', timeout=10000)
    bekle('#t=' in m.url, 'kalıcı QR tek kullanımlık forma yönlendirdi')
    await m.fill('[name=ad]', 'Ayşe Yılmaz'); await m.fill('[name=tel]', '05321234567'); await m.fill('[name=il]', 'İstanbul'); await m.fill('[name=ilce]', 'Arnavutköy'); await m.fill('[name=adres]', 'Merkez Mah. 1. Sok. No 2')
    await m.check('[name=aydinlatma]'); await m.click('#b1'); await m.wait_for_timeout(1500)
    bekle(await m.locator('#kNot').count() == 1, 'müşteriye "kaydınız mağazaya ulaştı" notu çıktı')
    m2 = await (await b.new_context()).new_page(); await m2.goto(U + 'basvuru.html' + yol); await m2.wait_for_selector('#f:not(.hide)', timeout=10000)
    bekle(True, 'aynı QR ikinci kişiye yeni form açtı')
    await pg.wait_for_timeout(2500); await pg.goto(U + '#musteriler'); await pg.wait_for_timeout(1500)
    bekle('Ayşe Yılmaz' in await pg.locator('#kqKart').inner_text(), 'başvuru bekleyen kayıtlarda')
    await pg.click('[data-a=kqKaydet]'); await pg.click('#dlgOk'); await pg.wait_for_timeout(1200)
    c = await E("Object.values(__x.S.customers).find(c=>c.name==='Ayşe Yılmaz')||null")
    bekle(c and c['phone'] == '05321234567' and not c.get('telOk') and c['kvkk']['proc'], 'müşteri kaydedildi (telefon doğrulanmadı işaretiyle)')
    # fiyat listesi alt bilgisi
    n = await E("(async()=>{__x.flr.set({kayitQr:true,igQr:true,igAd:'marifa_homeee',q:''});const s=await __x.flr.ciz(Object.values(__x.S.products).slice(0,3));return (s.meta.qr||[]).map(q=>q.et)})()")
    bekle(n == ['Müşteri kaydı', 'Instagram'], f'listede iki sabit QR: {n}')
    import base64
    im = await E("(async()=>{__x.flr.set({kayitQr:true,igQr:true,igAd:'marifa_homeee',q:'',boy:'a4'});const s=await __x.flr.ciz(Object.values(__x.S.products).slice(0,3));return __x.flr.kagit(s)[0].cv.toDataURL('image/jpeg',.8)})()")
    open('/tmp/kq_alt.jpg', 'wb').write(base64.b64decode(im.split(',')[1]))
    # yenileyince eski bağlantı geçersiz
    await pg.click('[data-a=kqYenile]'); await pg.click('#dlgOk'); await pg.wait_for_timeout(1500)
    m3 = await (await b.new_context()).new_page(); await m3.goto(U + 'basvuru.html' + yol); await m3.wait_for_timeout(2000)
    bekle('geçerli değil' in await m3.locator('body').inner_text(), 'yenilenince eski QR çalışmıyor')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
