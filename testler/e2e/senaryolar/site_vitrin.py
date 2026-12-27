"""İnternet sitesi vitrini: karşılama ve güven şeridi, WhatsApp, Türkçe harf duyarsız arama, sıralama, yalnızca stokta,
favoriler, ürün sayfasında adet seçimi + paylaşım bağlantısı, benzer ürünler, son baktıklarınız, ücretsiz kargo çubuğu. Telefon boyutu."""
from ortak import *
import os
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad, sec='main'):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate("s=>axe.run(document.querySelector(s),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))", sec)
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    await kurulum(pg, ornek=True)
    await E("""(async()=>{const m={...__x.SET()};delete m.id;m.piyasaOto=false;m.fotoOto=false;m.phone='0532 000 00 00';await __x.put('settings','main',m);
      for(const [id,p] of Object.entries(__x.S.products)){const x={...p};delete x.id;x.web=true;await __x.put('products',id,x)}})()"""); await pg.wait_for_timeout(800)
    r = await api(pg, '/api/online/ayar', {'site': {'acik': True, 'kargoK': 7500, 'ucretsizK': 150000, 'satici': {'unvan': 'Asyağmur', 'adres': 'Arnavutköy', 'tel': '02120000000', 'eposta': 'a@b.com'}}})
    sp = await ctx.new_page(); errs = []; sp.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await sp.goto(U + 'site.html'); await sp.wait_for_timeout(1500)
    bekle(await sp.locator('.hero h1').count() == 1 and await sp.locator('.guven li').count() >= 2, 'karşılama ve güven şeridi')
    wa = await sp.locator('.hero a.wa').get_attribute('href')
    bekle(wa and wa.startswith('https://wa.me/905320000000'), f'WhatsApp bağlantısı mağaza cep numarasıyla: {wa}')
    n = await sp.locator('.card').count()
    await sp.fill('[data-q]', 'nevresim takimi'); await sp.wait_for_timeout(300)
    bekle(await sp.locator('.card').count() == 2, 'Türkçe harf duyarsız arama (takimi → takımı)')
    await sp.fill('[data-q]', ''); await sp.wait_for_timeout(300)
    await sp.select_option('[data-sira]', 'artan'); await sp.wait_for_timeout(300)
    fiyat = await sp.evaluate("[...document.querySelectorAll('.card .pr')].map(e=>+e.textContent.replace(/[^0-9,]/g,'').replace(',','.'))")
    bekle(fiyat == sorted(fiyat) and len(fiyat) == n, f'fiyata göre sıralama: {fiyat[:4]}')
    await sp.click('.card .kalp >> nth=0'); await sp.wait_for_timeout(300)
    bekle(await sp.locator('header .fv i').inner_text() == '1', 'favoriye eklendi (üst sayaç 1)')
    await sp.click('[data-x=kat][data-k="♥"]'); await sp.wait_for_timeout(300)
    bekle(await sp.locator('.card').count() == 1, 'Favorilerim süzgeci')
    await sp.click('[data-x=kat][data-k=""]'); await sp.wait_for_timeout(300)
    await sp.click('.card .tl >> nth=0'); await sp.wait_for_timeout(500)
    bekle((await sp.evaluate('location.hash')).startswith('#urun='), 'ürün açılınca paylaşılabilir adres')
    stok = await sp.evaluate("(()=>{const b=[...document.querySelectorAll('.pn [data-x=adet]')];return b.length})()")
    if stok:
        await sp.click('.pn [data-x=adet][data-d="1"]'); await sp.click('.pn [data-x=adet][data-d="1"]'); await sp.wait_for_timeout(200)
    bekle(await sp.locator('.pn .serit button').count() >= 1, 'benzer ürünler şeridi')
    await sp.click('.pn [data-x=ekle]'); await sp.wait_for_timeout(500)
    q = list((await sp.evaluate("JSON.parse(localStorage.getItem('marifa.sepet'))")).values())
    bekle(q and q[0] == (3 if stok else 1), f'seçilen adet sepete eklendi: {q}')
    odeme = await sp.evaluate("fetch('/api/site/bilgi').then(r=>r.json()).then(j=>!!j.odeme)")
    bekle(await sp.locator('.pn .kb').count() == (1 if odeme else 0), 'ücretsiz kargo çubuğu yalnızca kargolu satışta')
    await sp.click('[data-x=kapat]'); await sp.wait_for_timeout(300)
    await sp.click('.card .tl >> nth=1'); await sp.wait_for_timeout(300); await sp.click('[data-x=kapat]'); await sp.wait_for_timeout(300)
    bekle(await sp.locator('h2.bas').count() == 1 and await sp.locator('main .serit button').count() >= 2, '“Son baktıklarınız”')
    await sp.check('[data-stokta]'); await sp.wait_for_timeout(300)
    bekle(await sp.locator('.card .sold').count() == 0, 'yalnızca stoktakiler')
    await axe(sp, 'site vitrini')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
