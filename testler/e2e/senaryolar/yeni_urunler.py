"""Yeni eklenen ürünler: güne göre gruplama, dönem süzgeci, eksik uyarıları, toplu etiket sepeti, renkli liste, toplu kategori (audit); personel maliyet görmez."""
from ortak import *
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    await E("""(async()=>{const P=__x.put,g=864e5,iso=n=>new Date(Date.now()-n*g).toISOString();
      await P('products','yu1',{name:'Yeni nevresim takımı',priceK:129900,marka:'Özdilek',cat:'Nevresim Takımı'});
      await P('products','yu2',{name:'Yeni havlu seti',priceK:0});
      await P('products','yu3',{name:'Dünkü yastık',priceK:19900,at:iso(1)});
      await P('products','yu4',{name:'Eski battaniye',priceK:49900,at:iso(40)});
      await P('costs','yu1',{costK:70000})})()""")
    await pg.wait_for_timeout(800)
    bekle(bool(await E("__x.S.products.yu1.at")), 'yeni ürüne eklenme zamanı yazıldı')
    await pg.goto(U + '#urunler'); await pg.wait_for_timeout(800)
    bekle(await pg.locator('a[href="#yeniurunler"]').count() >= 1, 'Ürünler ekranında kısayol')
    await pg.goto(U + '#yeniurunler'); await pg.wait_for_timeout(1200)
    t = await pg.locator('#view').inner_text()
    bekle('Bugün' in t and 'Dün' in t and 'Yeni havlu seti' in t and 'Dünkü yastık' in t and 'Eski battaniye' not in t, 'son 7 gün güne göre gruplu, 40 günlük ürün yok')
    bekle('Fiyat yok' in t and 'eksik:' in t, 'eksik fiyat/foto uyarısı')
    bekle('maliyet değeri' in t and 'Mal.' in t, 'yönetici maliyeti görüyor')
    await pg.click('[data-a=yuDon][data-v="0"]'); await pg.wait_for_timeout(500)
    t = await pg.locator('#view').inner_text(); bekle('Dünkü yastık' not in t and 'Yeni havlu seti' in t, 'Bugün süzgeci')
    await pg.click('[data-a=yuDon][data-v="hep"]'); await pg.wait_for_timeout(500)
    await pg.check('#yuEks'); await pg.wait_for_timeout(500)
    t = await pg.locator('#view').inner_text(); bekle('Yeni havlu seti' in t, 'yalnızca eksikliler')
    await pg.uncheck('#yuEks'); await pg.wait_for_timeout(300); await pg.click('[data-a=yuDon][data-v="0"]'); await pg.wait_for_timeout(500)
    await E("localStorage.removeItem('marifa.etiketSepeti')")
    await pg.click('[data-a=yuEtiket]'); await pg.wait_for_timeout(500)
    n = await E("JSON.parse(localStorage.getItem('marifa.etiketSepeti')||'[]').length"); bekle(n >= 2, f'seçilenler etiket sepetinde ({n})')
    await E("__x.closeSheet&&__x.closeSheet()")
    await pg.goto(U + '#yeniurunler'); await pg.wait_for_timeout(800)
    await pg.uncheck('#yuHepsi'); await pg.wait_for_timeout(400); await pg.check('[data-yu="yu2"]'); await pg.wait_for_timeout(200)
    await pg.click('[data-a=yuKatAta]'); await pg.fill('[name=v]', 'Havlu'); await pg.click('#shOk'); await pg.wait_for_timeout(800)
    bekle(await E("__x.S.products.yu2.cat") == 'Havlu' and await E("__x.S.products.yu1.cat") == 'Nevresim Takımı', 'yalnızca seçilene kategori atandı')
    vis = await E("document.querySelector('#sheet').classList.contains('on')"); bekle(not vis, 'toplu kategori penceresi kapandı')
    await pg.click('[data-a=yuListe]'); await pg.wait_for_timeout(1500)
    bekle('seçilen' in await pg.locator('#view').inner_text() and '#renkliliste' in pg.url, 'seçilenler renkli listeye gitti')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
