"""Ürün fotoğrafları (Modül 65): eksik fotoğraf uyarısı, internette bul → adaylar onay bekler (siteye gitmez) → seçilen aday
ürün fotoğrafı olur; http ve görsel olmayan adaylar atılır; Hiçbiri; galeriden ekleme. Telefon boyutu."""
from ortak import *
import base64
JPG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=='
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    await E("(async()=>{const m={...__x.SET()};delete m.id;m.piyasaOto=false;m.fotoOto=false;await __x.put('settings','main',m)})()"); await pg.wait_for_timeout(500)
    n = await E("Object.values(__x.S.products).filter(p=>p.name&&!p.svc&&!(__x.S.photos[p.id]&&__x.S.photos[p.id].img)).length")
    await pg.goto(U + '#ozet'); await pg.wait_for_timeout(900)
    bekle(f'{n} ürünün fotoğrafı eksik' in await pg.locator('#view').inner_text(), f'Özet’te eksik fotoğraf uyarısı ({n} ürün)')
    await pg.click('#view a[href="#fotolar"]'); await pg.wait_for_timeout(900)
    pid = await E("document.querySelector('#view [data-a=ftBul]').dataset.id")
    await pg.click(f'#view [data-a=ftBul][data-id="{pid}"]')
    for _ in range(30):
        await pg.wait_for_timeout(1000)
        if await E(f"!!(__x.S.photos['aday-{pid}'])"): break
    await pg.wait_for_timeout(800)
    ad = await E(f"(__x.S.photos['aday-{pid}']||{{}}).adaylar||[]")
    bekle(len(ad) == 2, f'2 geçerli aday geldi (http ve görsel olmayan atıldı): {len(ad)}')
    bekle(all(a['img'].startswith('data:image/jpeg;base64,') for a in ad), 'adaylar JPEG’e çevrildi')
    bekle(not await E(f"!!(__x.S.photos['{pid}']&&__x.S.photos['{pid}'].img)"), 'onaylanmadan ürün fotoğrafı olmadı (siteye gitmez)')
    await pg.click('[data-a=ftSek][data-v=onay]'); await pg.wait_for_timeout(600)
    bekle(await pg.locator(f'.ftAday [data-a=ftSec][data-id="{pid}"]').count() == 2, 'Onay bekleyen listesinde 2 küçük resim')
    await pg.screenshot(path='/tmp/ft.png')
    await pg.click(f'.ftAday [data-a=ftSec][data-id="{pid}"][data-i="1"]'); await pg.wait_for_timeout(1200)
    bekle(await E(f"(__x.S.photos['{pid}']||{{}}).kaynak==='internet'"), 'seçilen aday ürün fotoğrafı oldu')
    bekle(await E(f"((__x.S.photos['aday-{pid}']||{{}}).adaylar||[]).length===0"), 'aday listesi temizlendi')
    au = await E("(async()=>JSON.stringify(await (window.AUDIT_R?window.AUDIT_R(50):[])))()")
    bekle('İnternetten ürün fotoğrafı eklendi' in au, 'denetim kaydına yazıldı')
    # Galeriden ekleme
    await pg.click('[data-a=ftSek][data-v=eksik]'); await pg.wait_for_timeout(600)
    pid2 = await E("document.querySelector('#view [data-a=ftGaleri]').dataset.id")
    async with pg.expect_file_chooser() as fc:
        await pg.click(f'#view [data-a=ftGaleri][data-id="{pid2}"]')
    ch = await fc.value
    import tempfile, os
    yol = os.path.join(tempfile.mkdtemp(), 'f.jpg'); open(yol, 'wb').write(base64.b64decode(JPG))
    await ch.set_files(yol); await pg.wait_for_timeout(1500)
    bekle(await E(f"(__x.S.photos['{pid2}']||{{}}).kaynak==='cekim'"), 'galeriden fotoğraf eklendi')
    n2 = await E("Object.values(__x.S.products).filter(p=>p.name&&!p.svc&&!(__x.S.photos[p.id]&&__x.S.photos[p.id].img)).length")
    bekle(n2 == n - 2, f'eksik sayısı düştü: {n} → {n2}')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
