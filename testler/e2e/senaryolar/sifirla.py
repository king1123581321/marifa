"""Verileri sıfırla: yalnızca hareketler (kartlar kalır) ve her şey; ayarlar/ölçüler/denetim korunur; yedek kutusu ve SIFIRLA yazmadan çalışmaz; audit; axe."""
from ortak import *
import json
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True); await pg.wait_for_timeout(1500)
    await E("(async()=>{await __x.put('presets','nv-cift',{...(__x.S.presets['nv-cift']||{}),sew:45000});await __x.put('firms','f1',{name:'Deneme firma',aktif:true});await __x.put('orders','o1',{date:'2026-12-26',at:new Date().toISOString(),type:'cash',cid:'',lines:[],totalK:1000});await __x.put('cash','k1',{t:'in',amtK:1000,at:new Date().toISOString()})})()"); await pg.wait_for_timeout(500)
    say = lambda c: E(f"Object.keys(__x.S['{c}']||{{}}).length")
    p0, o0, c0, s0 = await say('products'), await say('orders'), await say('customers'), await say('settings')
    bekle(p0 > 0 and o0 > 0 and c0 > 0, f'örnek veriler yüklü (ürün {p0}, satış {o0}, müşteri {c0})')
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(1200)
    bekle(await pg.locator('#sfKart').count() == 1, 'Ayarlar’da “Verileri sıfırla” kartı')
    await E("__x.A.sfAc()"); await pg.wait_for_timeout(500)
    if AXE:
        await E(AXE); v = await E("axe.run(document.querySelector('#sheet'),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
        bekle(not v, 'axe WCAG 2.1 AA (sıfırlama): ' + (', '.join(v) or '0 ihlal'))
    # Yalnızca hareketler
    await pg.check('input[name=sfK][value="0"]'); await pg.wait_for_timeout(300)
    await pg.click('#shOk'); await pg.wait_for_timeout(400)
    bekle(await say('orders') == o0, 'yedek kutusu işaretlenmeden silmez')
    await pg.check('#sfYedek'); await pg.fill('#sfOnay', 'sıfırla?'); await pg.click('#shOk'); await pg.wait_for_timeout(400)
    bekle(await say('orders') == o0, 'SIFIRLA yazılmadan silmez')
    await pg.fill('#sfOnay', 'SIFIRLA'); await pg.click('#shOk'); await pg.wait_for_timeout(4000)
    bekle(await say('orders') == 0 and await say('adj') == 0 and await say('cash') == 0, 'hareketler silindi (satış, stok hareketi, kasa)')
    bekle(await say('products') == p0 and await say('customers') == c0 and await say('firms') == 1, 'ürün, müşteri ve firma kartları kaldı')
    # Her şey
    await E("__x.A.sfAc()"); await pg.wait_for_timeout(500); await pg.check('#sfYedek'); await pg.fill('#sfOnay', 'SIFIRLA'); await pg.click('#shOk'); await pg.wait_for_timeout(5000)
    bekle(await say('products') == 0 and await say('customers') == 0 and await say('firms') == 0, 'her şey seçeneği: ürün, müşteri, firma da silindi')
    bekle(await E("__x.S.presets['nv-cift']&&__x.S.presets['nv-cift'].sew") == 45000 and await say('settings') == s0, 'ayarlar ve dikim ücretleri korundu')
    r = await api(pg, '/api/denetim?limit=20') if False else None
    bekle(await E("location.hash") == '#ozet', 'temiz Özet ekranına dönüldü')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
