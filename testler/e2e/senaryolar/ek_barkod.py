"""Ek barkodlar: toptancı etiketindeki kod ürün kartına yazılınca Fiyat gör ve satışta ürün bulunur; aynı kod iki üründe olamaz."""
from ortak import *
import json
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("__x.put('products','p1',{name:'Levinda Kısmi Kadife Fulya',cat:'Ev Tekstili',unit:'adet',color:'Krem - Mürdüm',size:'Aile seti',bc:'8690000000012',priceK:349000,stock0:3,min:1,kdv:10})")
    await E("__x.put('products','p2',{name:'Başka ürün',cat:'Ev Tekstili',unit:'adet',color:'',size:'',bc:'8690000000029',priceK:10000,stock0:1,min:1,kdv:10})"); await pg.wait_for_timeout(800)
    await E("__x.prodSheet('p1')"); await pg.wait_for_selector('#shB [name=kodlar]', timeout=8000)
    await pg.fill('#shB [name=kodlar]', ' 156050486 , BYP-1 '); await pg.click('#shOk'); await pg.wait_for_timeout(1200)
    k = json.loads(await E("JSON.stringify(__x.S.products.p1.kodlar||null)"))
    bekle(k == ['156050486', 'BYP-1'], f'ek kodlar kaydedildi: {k}')
    bekle(await E("(__x.byBC('156050486')||[])[0]") == 'p1', 'etiket kodu ürünü buluyor')
    bekle(await E("(__x.byBC('byp-1')||[])[0]") == 'p1', 'harf büyüklüğü fark etmiyor')
    bekle(await E("(__x.byBC('8690000000029')||[])[0]") == 'p2', 'ana barkod yine önce geliyor')
    await E("__x.prodSheet('p2')"); await pg.wait_for_selector('#shB [name=kodlar]', timeout=8000)
    await pg.fill('#shB [name=kodlar]', '156050486'); await pg.click('#shOk'); await pg.wait_for_timeout(800)
    bekle(not (await E("JSON.stringify(__x.S.products.p2.kodlar||[])")).count('156050486'), 'aynı kod ikinci ürüne yazılamıyor')
    await E("__x.closeSheet()"); await E("__x.A.fgStart()"); await pg.wait_for_timeout(500)
    await E("__x.scan('156050486')"); await pg.wait_for_timeout(800)
    t = await pg.locator('#fg').inner_text()
    bekle('Levinda Kısmi Kadife Fulya' in t and '3.490' in t, f'Fiyat gör etiket kodunda ürünü ve fiyatı gösteriyor: {t[:80]!r}')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
