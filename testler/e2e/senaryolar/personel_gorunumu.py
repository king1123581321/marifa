"""Yönetici "Personel gözüyle bak": maliyet ve yönetici bölümleri gizlenir, bant görünür; "Yöneticiye dön" her şeyi geri getirir."""
from ortak import *
import json
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("(async()=>{await __x.put('products','p1',{name:'Deneme havlu',cat:'Ev Tekstili',unit:'adet',priceK:24000,bc:'2000001234565'});await __x.put('costs','p1',{costK:16000})})()"); await pg.wait_for_timeout(600)
    await E("void __x.A.more()"); await pg.wait_for_timeout(300)
    bekle(await pg.locator('#shB [data-a=perGor]').count() == 1, 'Daha menüsünde “Personel gözüyle bak” var')
    await pg.click('#shB [data-a=perGor]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(800)
    bekle(await pg.locator('#pgBant').is_visible(), 'üstte “Personel görünümü · Yöneticiye dön” bandı')
    bekle(await E("Object.keys(__x.S.costs).length") == 0, 'maliyet kayıtları ekrandan çekildi')
    await E("void __x.A.more()"); await pg.wait_for_timeout(300)
    sira = await E("[...document.querySelectorAll('#shB .list a')].map(a=>a.getAttribute('href'))")
    bekle('#finans' not in sira and await pg.locator('#shB [data-a=perGor]').count() == 0, f'personel menüsünde Finans yok: {sira}')
    await E("__x.closeSheet()"); await pg.goto(U + '#urunler'); await pg.wait_for_timeout(600)
    t = await pg.locator('body').inner_text(); bekle('160,00' not in t, 'ürün listesinde alış fiyatı görünmüyor')
    await pg.click('#pgBant [data-a=perGorCik]'); await pg.wait_for_timeout(2500)
    bekle(await pg.locator('#pgBant').count() == 0 and await E("Object.keys(__x.S.costs).length") == 1, 'Yöneticiye dönünce maliyetler geri geldi')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
