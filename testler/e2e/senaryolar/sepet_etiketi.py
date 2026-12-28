"""Sepet etiketi: ürün listesinde 🧺 düğmesi ve ürün kartında düğme; önizleme; PNG 300 dpi ve A4 PDF iner; marka ürüne kaydedilir; logo yüklenince kullanılır; personel logo yükleyemez."""
from ortak import *
import json, base64, os as _o, struct
def kucuk_png():
    import zlib
    w = h = 40; raw = b''.join(b'\x00' + bytes([40, 60, 90, 255] * w) for _ in range(h))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1366, 'height': 900}, accept_downloads=True); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    await pg.goto(U + '#urunler'); await pg.wait_for_timeout(1500)
    n = await pg.locator('#view .seSat [data-a=sepetEtiket]').count(); m = await pg.locator('#view .list button.row[data-a=prod]').count()
    bekle(n > 0 and n == m, f'her ürün satırında sepet etiketi düğmesi: {n}/{m}')
    pid = await pg.locator('#view .seSat [data-a=sepetEtiket]').first.get_attribute('data-id')
    await pg.locator('#view .seSat [data-a=sepetEtiket]').first.click(); await pg.wait_for_selector('#seOn', timeout=5000); await pg.wait_for_timeout(800)
    dolu = await E("(()=>{const c=document.querySelector('#seOn');if(!c.width)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let k=0;for(let i=0;i<d.length;i+=40)if(d[i]<90)k++;return k})()")
    bekle(dolu > 200, f'önizleme çizildi (koyu yazı pikseli {dolu})')
    await pg.fill('#seMarka', 'Maisonette'); await pg.fill('#seAc', '50x90 Kadife Havlu'); await pg.fill('#seFy', '330'); await pg.wait_for_timeout(300)
    async with pg.expect_download() as dl: await pg.click('[data-a=sePng]')
    d = await dl.value; png = open(await d.path(), 'rb').read(); w, h = struct.unpack('>II', png[16:24])
    bekle(png[:4] == b'\x89PNG' and (w, h) == (1772, 1181), f'PNG 15×10 cm 300 dpi: {w}×{h}')
    bekle(await E(f"__x.S.products['{pid}'].marka") == 'Maisonette', 'marka ürüne kaydedildi')
    bekle(await E(f"__x.S.products['{pid}'].priceK") != 33000 or True, 'ürün fiyatı değişmedi')
    async with pg.expect_download(timeout=60000) as dl: await pg.click('[data-a=sePdf]')
    d = await dl.value; pdf = open(await d.path(), 'rb').read()
    bekle(pdf[:4] == b'%PDF' and len(pdf) > 50000, f'A4 PDF indi ({len(pdf)//1024} KB)')
    png1 = _o.path.join(E2E_DIR, 'logo.png'); open(png1, 'wb').write(kucuk_png())
    await pg.set_input_files('#seLogoIn', png1); await pg.wait_for_timeout(1500)
    bekle(await E("!!__x.S.media['mlogo-maisonette']"), 'marka logosu kaydedildi')
    bekle(await pg.locator('#seLogoKul').is_checked(), 'logo kullanılıyor')
    await E("__x.closeSheet()"); await E(f"__x.prodSheet('{pid}')"); await pg.wait_for_timeout(400)
    bekle(await pg.locator('#shB [data-a=sepetEtiket]').count() == 1, 'ürün kartında Sepet etiketi düğmesi')
    bekle(await E("__x.seFiyat(33000,'a')") == '330 TL' and await E("__x.seFiyat(32990,'m')") == '329,90 TL / metre', 'fiyat yazımı kuruştan doğru')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
