"""Faturadan stoğa alma yarıda kesilince kaldığı yerden devam (bağlantı kopması): işlenen satırlar tekrar eklenmez, ürün iki kez açılmaz."""
from ortak import *
import json
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(()=>{__x.INV={sup:'Deneme Tekstil',tax:'',no:'X-9',date:'2026-12-24',net:600000,gross:600000,lines:[1,2,3,4,5,6].map(i=>({desc:'Deneme ürün '+i,code:'',bc:'',qty:i,unit:'a',costK:100000,lineK:100000*i,pid:'new',kdv:'',how:''}))};__x.review()})()""")
    await pg.wait_for_selector('#shOk'); sayac = {'n': 0, 'kes': True}
    async def yol(route):
        body = route.request.post_data or ''
        if sayac['kes'] and '"adj/' in body:
            sayac['n'] += 1
            if sayac['n'] > 3: return await route.abort()
        await route.continue_()
    await pg.route('**/api/commit', yol)
    await pg.click('#shOk')
    for _ in range(60):
        await pg.wait_for_timeout(500)
        if 'devam' in (await pg.locator('#shOk').inner_text()): break
    say = lambda: E("JSON.stringify({p:Object.values(__x.S.products).length,a:Object.values(__x.S.adj).length,i:Object.values(__x.S.invoices||{}).length})")
    r = json.loads(await say()); t = await pg.locator('#toast').inner_text()
    bekle(r['a'] == 3 and r['i'] == 0 and '3/6' in t, f'yarıda kaldı: 3 satır stokta, uyarı gösterildi: {r} {t[:80]!r}')
    sayac['kes'] = False; await pg.click('#shOk'); await pg.wait_for_timeout(4000)
    r = json.loads(await say())
    bekle(r == {'p': 6, 'a': 6, 'i': 1}, f'devamda tamamlandı, çift ürün/hareket yok: {r}')
    st = json.loads(await E("JSON.stringify(Object.values(__x.S.products).map(p=>__x.calc().st[p.id]).sort())"))
    bekle(st == [1, 2, 3, 4, 5, 6], f'stoklar doğru: {st}')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
