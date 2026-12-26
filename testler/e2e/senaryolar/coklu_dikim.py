"""Ölçüye dikim: tek siparişte birden fazla ürün (ekle, başka ürün diktir → hepsi aynı satışta) ve Ayarlar › Dikim ücretleri (ölçü başı + özel ölçü varsayılanı; audit); axe."""
from ortak import *
import json
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate("axe.run(document.querySelector('#sheet'),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{await __x.put('products','k1',{name:'Ranforce kumaş',color:'Beyaz',bc:'8690000000101',priceK:20000,unit:'metre',cat:'Kumaş',vno:'R1'});
      await __x.put('adj','a1',{pid:'k1',qty:20000,t:'in',at:new Date().toISOString()})})()"""); await pg.wait_for_timeout(600)
    # 1) Ayarlar › Dikim ücretleri
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(1200)
    bekle(await pg.locator('#dkKart').count() == 1, 'Ayarlar’da “Dikim ücretleri” kartı')
    await E("__x.A.dkAyar()"); await pg.wait_for_timeout(500)
    await axe(pg, 'dikim ücretleri')
    await pg.fill('[data-dk="nv-cift"]', '450'); await pg.fill('[data-dkc="Nevresim"]', '500')
    yk = await E("(()=>{const x=Object.values(__x.presets).find(p=>p.cat==='Yastık kılıfı'&&p.active!==false);return x.id})()")
    await pg.fill(f'[data-dk="{yk}"]', '75,50'); await pg.click('#shOk'); await pg.wait_for_timeout(1000)
    bekle(await E("__x.presets['nv-cift'].sew") == 45000 and await E(f"__x.presets['{yk}'].sew") == 7550, 'ölçü başı dikim ücreti kuruş olarak kaydedildi (450 ₺, 75,50 ₺)')
    bekle(await E("__x.SET().sewCat.Nevresim") == 50000, 'özel ölçü varsayılanı (Nevresim 500 ₺)')
    # 2) Çoklu sipariş
    await pg.goto(U + '#katalog'); await pg.wait_for_timeout(800)
    await E("__x.UI.mtm={step:1,cat:'Nevresim',id:'nv-cift',qty:2,custom:null,fab:''};__x.mtm()"); await pg.wait_for_timeout(400)
    await pg.click('#shOk'); await pg.wait_for_timeout(500)
    await E("(()=>{const b=document.querySelector('#shB [data-a=mtmFab]');b&&b.click()})()"); await pg.wait_for_timeout(600)
    bekle(await E("document.querySelector('#shB [name=sew]').value") == '900,00', 'özet: dikim ücreti ayardan (450 × 2 = 900 ₺)')
    bekle(await pg.locator('#dkDevam').count() == 1, '“Ekle, başka ürün diktir” düğmesi')
    await axe(pg, 'sipariş özeti')
    await pg.click('#dkDevam'); await pg.wait_for_timeout(1200)
    bekle(await E("__x.UI.mtm&&__x.UI.mtm.step") == 1 and await E("__x.UI.cart.filter(l=>l.meas).length") == 1, 'ilk kalem sepette, sihirbaz 1. adıma döndü')
    bekle('1 dikim ürünü' in await E("document.querySelector('#dkCubuk')?.textContent||''"), '“Bu siparişte 1 dikim ürünü” çubuğu')
    # İkinci: yastık kılıfı
    await E(f"__x.UI.mtm={{step:1,cat:'Yastık kılıfı',id:'{yk}',qty:4,custom:null,fab:''}};__x.mtm()"); await pg.wait_for_timeout(400)
    await pg.click('#shOk'); await pg.wait_for_timeout(500); await E("document.querySelector('#shB [data-a=mtmFab]').click()"); await pg.wait_for_timeout(600)
    bekle(await E("document.querySelector('#shB [name=sew]').value") == '302,00', 'ikinci kalem: 75,50 × 4 = 302 ₺')
    await pg.click('#dkDevam'); await pg.wait_for_timeout(1200)
    # Üçüncü: özel ölçü → kategori varsayılanı
    await E("__x.UI.mtm={step:1,cat:'Nevresim',id:'',qty:1,custom:{cat:'Nevresim',type:'zarf',name:'Özel ölçü',w:210,l:230,h:''},fab:''};__x.mtm()"); await pg.wait_for_timeout(400)
    await pg.click('#shOk'); await pg.wait_for_timeout(500); await E("document.querySelector('#shB [data-a=mtmFab]').click()"); await pg.wait_for_timeout(600)
    bekle(await E("document.querySelector('#shB [name=sew]').value") == '500,00', 'özel ölçü: Nevresim varsayılanı 500 ₺')
    await pg.click('#shOk'); await pg.wait_for_timeout(1200)
    ms = json.loads(await E("JSON.stringify(__x.UI.cart.filter(l=>l.meas).map(l=>[l.meas.name,l.priceK]))"))
    bekle(len(ms) == 3 and [m[1] for m in ms] == [90000, 30200, 50000], f'üç dikim kalemi aynı sepette: {ms}')
    bekle(await E("__x.UI.cart.filter(l=>l.u==='m'&&l.pid==='k1').length") == 3, 'her kalemin kumaşı da sepette (cm)')
    bekle(await E("__x.UI.cart.every(l=>Number.isInteger(l.priceK)&&Number.isInteger(l.qty))"), 'tutar kuruş, metre cm tam sayı')
    # Çıkar
    await E("__x.UI.mtm={step:1,cat:'Nevresim',id:'nv-cift',qty:1,custom:null,fab:''};__x.mtm()"); await pg.wait_for_timeout(400)
    await E("document.querySelector('#dkCubuk').open=true"); i = await E("document.querySelectorAll('[data-a=dkCikar]').length")
    await E("void document.querySelectorAll('[data-a=dkCikar]')[1].click()"); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(600)
    bekle(await E("__x.UI.cart.filter(l=>l.meas).length") == 2 and await E("__x.UI.cart.filter(l=>l.u==='m').length") == 2, 'kalem kumaşıyla birlikte çıkarıldı')
    await E("document.querySelector('#dkCubuk').open=true"); await pg.click('[data-a=dkBitir]'); await pg.wait_for_timeout(800)
    bekle(await E("location.hash") == '#satis', '“Siparişi tamamla” satış ekranına götürür')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
