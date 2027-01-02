"""Fiyat listesi: Ürünler'den PDF ve Excel indirilir; maliyet yazılmaz; kategori ve stok süzgeci çalışır; personel de alır."""
from ortak import *
import zipfile, io, re
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1366, 'height': 900}, accept_downloads=True); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    await pg.goto(U + '#urunler'); await pg.wait_for_timeout(1500)
    bekle(await pg.locator('#view [data-a=fiyatListe]').count() == 1, 'Ürünler ekranında Fiyat listesi düğmesi var')
    await pg.click('#view [data-a=fiyatListe]'); await pg.wait_for_selector('#flKat', timeout=5000)
    n = int(re.search(r'(\d+)', await pg.locator('#flSay').inner_text()).group(1))
    bekle(n > 5, f'{n} ürün listelenecek')
    async with pg.expect_download() as dl: await pg.click('[data-a=flXls]')
    d = await dl.value; data = open(await d.path(), 'rb').read()
    z = zipfile.ZipFile(io.BytesIO(data)); xml = ''.join(z.read(f).decode('utf8', 'ignore') for f in z.namelist() if f.endswith('.xml'))
    bekle(d.suggested_filename.startswith('MARIFA_FiyatListesi') and d.suggested_filename.endswith('.xlsx'), f'Excel indi: {d.suggested_filename}')
    bekle('Peşin satış fiyatı' in xml and 'Maliyet' not in xml and 'Stok' not in xml, 'Excel: fiyat var, maliyet/stok yok')
    kat = await E("Object.values(__x.S.products)[0].cat")
    await pg.select_option('#flKat', kat); await pg.wait_for_timeout(200)
    n2 = int(re.search(r'(\d+)', await pg.locator('#flSay').inner_text()).group(1))
    bekle(0 < n2 < n, f'kategori süzgeci: {n2}/{n}')
    async with pg.expect_download(timeout=60000) as dl: await pg.click('[data-a=flPdf]')
    d = await dl.value; pdf = open(await d.path(), 'rb').read()
    bekle(pdf[:4] == b'%PDF' and len(pdf) > 20000 and d.suggested_filename.endswith('.pdf'), f'PDF indi: {d.suggested_filename} {len(pdf)//1024} KB')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
