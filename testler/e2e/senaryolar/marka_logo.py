"""Marka logoları ekranı: yeni markaya logo yükleme, ürünlere marka atama (denetim kaydı), logo 6'lı termal ve renkli etikete basılır, etiket sepetinde 'Marka logosu' seçeneği."""
from ortak import *
import base64, os as _o
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1366, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    await pg.goto(U + '#markalogo'); await pg.wait_for_timeout(1200)
    bekle(await pg.locator('#mlYeni').count() == 1, 'Marka logoları ekranı açıldı')
    from PIL import Image, ImageDraw
    im = Image.new('RGBA', (600, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.rounded_rectangle((4, 4, 596, 156), 30, outline=(140, 30, 40, 255), width=10); d.rectangle((60, 50, 540, 110), fill=(140, 30, 40, 255))
    lp = _o.path.join(E2E_DIR, 'ozdilek.png'); im.save(lp)
    await pg.fill('#mlYeni', 'Özdilek')
    async with pg.expect_file_chooser() as fc: await pg.click('[data-a=mlYeniLogo]')
    await (await fc.value).set_files(lp); await pg.wait_for_timeout(1500)
    bekle(await E("!!(__x.S.media['mlogo-ozdilek']&&__x.S.media['mlogo-ozdilek'].img)"), 'logo kaydedildi (media/mlogo-ozdilek)')
    bekle(await pg.locator('#mlList img').count() >= 1, 'listede logo görünüyor')
    ad = await E("(()=>{const p=Object.values(__x.S.products)[0];return String(p.name).split(' ')[0]})()")
    pid = await E(f"Object.values(__x.S.products).find(p=>String(p.name).startsWith({ad!r})).id")
    await pg.click('[data-a=mlAta][data-ad="Özdilek"]'); await pg.wait_for_timeout(300)
    await pg.fill('#mlAtaQ', ad); await pg.wait_for_timeout(200)
    bekle('değişecek' in await pg.locator('#mlAtaN').inner_text(), 'atanacak ürün sayısı gösteriliyor')
    await pg.click('[data-a=mlAtaOk]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1000)
    bekle(await E(f"__x.S.products['{pid}'].marka") == 'Özdilek', 'ürüne marka atandı')
    # logolu / logosuz 6'lı termal farklı çizilir
    fark = await E(f"""(async()=>{{const p=__x.S.products['{pid}'];const b={{...__x.seVarsayilan(p),id:'{pid}',boy:'t6',barkod:false,slots:Array(6).fill('{pid}')}};
      const a=await __x.seCiz({{...b,logo:true}}),c=await __x.seCiz({{...b,logo:false}});const x=a.getContext('2d').getImageData(0,0,a.width,a.height).data,y=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<x.length;i+=4)if(x[i]!==y[i])n++;return n}})()""")
    bekle(fark > 2000, f"6'lı termalde logo basıldı ({fark} piksel)")
    cv = await E(f"(async()=>{{const d={{...__x.seVarsayilan(__x.S.products['{pid}']),id:'{pid}',boy:'r6',logo:true,barkod:true,slots:Array(6).fill('{pid}')}};return (await __x.seCiz(d)).toDataURL('image/png')}})()")
    open('/tmp/ml_r6.png', 'wb').write(base64.b64decode(cv.split(',')[1]))
    cv = await E(f"(async()=>{{const d={{...__x.seVarsayilan(__x.S.products['{pid}']),id:'{pid}',boy:'t6',logo:true,barkod:true,slots:Array(6).fill('{pid}')}};return (await __x.seCiz(d)).toDataURL('image/png')}})()")
    open('/tmp/ml_t6.png', 'wb').write(base64.b64decode(cv.split(',')[1]))
    # etiket sepetinde seçenek
    await E(f"localStorage.setItem('marifa.etiketSepeti',JSON.stringify(['{pid}']))"); await E("__x.A.esAc()"); await pg.wait_for_timeout(400)
    bekle(await pg.locator('#esLg').count() == 1 and await pg.locator('#esLg').is_checked(), "etiket sepetinde 'Marka logosu' açık")
    await pg.locator('#esLg').uncheck(); await pg.wait_for_timeout(100)
    bekle(await E("localStorage.getItem('marifa.etiketLogo')") == '0', 'seçim cihazda hatırlanıyor')
    bekle(await E("__x.seVarsayilan(Object.values(__x.S.products)[0]).logo") is False, 'kapalıyken etiketler logosuz')
    # kaldırma
    await E("__x.closeSheet()"); await pg.goto(U + '#markalogo'); await pg.wait_for_timeout(800)
    await pg.click('[data-a=mlSil][data-ad="Özdilek"]'); await pg.click('#dlgOk'); await pg.wait_for_timeout(800)
    bekle(await E("!__x.S.media['mlogo-ozdilek']"), 'logo kaldırıldı')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs))
    await ctx.close()
calistir(senaryo)
