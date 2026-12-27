"""Kullanışlılık paketi (Modül 63): bölüm gizleme, gruplu Daha menüsü, seçilebilir alt çubuk, sade satış/ürün ekranı,
ürün süzgeçleri, tedarikçi kartı ve Özet'te toptancı borcu. Telefon boyutunda."""
from ortak import *
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    await E("""(async()=>{await __x.put('firms','f1',{name:'Deneme Tekstil',rol:'tedarikci'});
      await __x.put('pur_invoices','pi1',{firmId:'f1',tip:'alis',faturaNo:'X-1',tarih:'2026-12-24',kdvDahil:false,subK:1250000,discK:0,kdvK:0,totalK:1250000,durum:'onayli',lines:[]})})()""")
    await pg.wait_for_timeout(600)

    # Ayarlar › Bölümler & Menü › Önerilen sadeleştirme
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(900)
    bekle(await pg.locator('.aymSol button[data-k=bolum]').count() == 1, 'Ayarlar’da “Bölümler & Menü” sekmesi var')
    bekle(await pg.locator('.aymSol button[data-k=ag]').inner_text() != '' and 'Gelişmiş' in await pg.locator('.aymSol button[data-k=ag]').inner_text(), '“Eşitleme & Ağ” artık “Gelişmiş”')
    await pg.click('.aymSol button[data-k=bolum]'); await pg.wait_for_timeout(300)
    await pg.click('[data-a=blOneri]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1500)
    g = await E("JSON.stringify(__x.SET().gizli||{})")
    bekle('"vade":true' in g and '"perde":true' in g, f'önerilen bölümler gizlendi: {g}')

    # Alt çubuk
    nav = await E("[...document.querySelectorAll('#nav a[data-p]')].filter(a=>getComputedStyle(a).display!=='none').map(a=>a.dataset.r)")
    bekle(sorted(nav) == sorted(['satis', 'urunler', 'toptan', 'musteriler']), f'alt çubuk Satış · Ürünler · Toptan · Müşteriler: {nav}')
    etiket = await E("[...document.querySelectorAll('#nav a[data-p]')].filter(a=>getComputedStyle(a).display!=='none').map(a=>a.innerText.trim())")
    bekle('Toptan' in etiket and 'Ürünler' in etiket, f'alt çubuk yazıları doğru: {etiket}')

    # Daha menüsü
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(900); await pg.screenshot(path='/tmp/k_satis.png')
    await E("void __x.A.more()"); await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/k_daha.png')
    hrefs = await E("[...document.querySelectorAll('#shB .list a')].filter(a=>getComputedStyle(a).display!=='none').map(a=>a.getAttribute('href'))")
    gruplar = await E("[...document.querySelectorAll('#shB .blGrp')].map(x=>x.textContent)")
    bekle('#vade' not in hrefs and '#perde' not in hrefs and '#ceyiz' not in hrefs, f'gizli bölümler Daha menüsünde yok: {hrefs}')
    bekle('#toptan' in hrefs and '#ayarlar' in hrefs and '#ozet' in hrefs, 'Toptan, Ayarlar ve Özet menüde')
    bekle(len(gruplar) >= 3, f'menü gruplu: {gruplar}')
    bekle(await pg.locator('#shB [data-a=demoOn]').count() == 0, 'Eğitim modu düğmesi gizli')
    await E("__x.closeSheet()")

    # Gizli bölüm geri açılır
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(800); await pg.click('.aymSol button[data-k=bolum]'); await pg.wait_for_timeout(300)
    await pg.click('[data-a=blSec][data-r=ceyiz]'); await pg.wait_for_timeout(1200)
    bekle(await E("!(__x.SET().gizli||{}).ceyiz"), 'Çeyiz tek dokunuşla geri açıldı')

    # Satış ekranı
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(900)
    bekle(await pg.locator('details.blArac').count() == 1 and not await pg.locator('details.blArac [data-a=sklAnahtar]').is_visible(), 'satışta seyrek araçlar “Diğer işlemler” altında')
    sira = await E("(()=>{const a=document.querySelector('#sq').getBoundingClientRect().top,d=document.querySelector('details.blArac').getBoundingClientRect().top,c=document.querySelector('#cartCard');return [a,d,c?c.getBoundingClientRect().top:99999]})()")
    bekle(sira[0] < sira[1] < sira[2], f'barkod kartı üstte, araçlar hemen altında, sepetten önce: {sira}')
    y = await E("(()=>{const s=document.querySelector('.search svg').getBoundingClientRect(),i=document.querySelector('#sq').getBoundingClientRect();return [s.top,s.bottom,i.top,i.bottom]})()")
    bekle(y[0] >= y[2] - 1 and y[1] <= y[3] + 1, f'arama simgesi barkod kutusunun içinde: {y}')
    await pg.click('details.blArac>summary'); await pg.wait_for_timeout(200)
    bekle(await pg.locator('details.blArac [data-a=sklAnahtar]').is_visible(), '“Diğer işlemler” açılınca araçlar görünür')

    # Ürünler
    await pg.goto(U + '#urunler'); await pg.wait_for_timeout(900)
    bekle(await pg.locator('#view [data-a=blUrunEkle]').is_visible(), '“+ Ürün / Fatura ekle” düğmesi üstte')
    await pg.click('#view [data-a=blUrunEkle]'); await pg.wait_for_timeout(300)
    sec = await E("[...document.querySelectorAll('#shB [data-a=blUEk]')].map(b=>b.dataset.v)")
    bekle('prod' in sec and 'invoice' in sec and 'xlsImp' in sec, f'ekleme seçenekleri: {sec}')
    await pg.click('#shB [data-a=blUEk][data-v=prod]'); await pg.wait_for_timeout(600)
    bekle(await E("document.querySelector('#sheet').classList.contains('on')") and 'ürün' in (await pg.locator('#shT').inner_text()).lower(), 'Yeni ürün formu açıldı')
    await E("__x.closeSheet()"); await pg.wait_for_timeout(300)
    await pg.screenshot(path='/tmp/k_urun.png')
    hepsi = await E("[...document.querySelectorAll('#view [data-a=prod][data-id]')].filter(r=>!r.hidden).length")
    await pg.click('.blSuz [data-v=az]'); await pg.wait_for_timeout(300)
    az = await E("[...document.querySelectorAll('#view [data-a=prod][data-id]')].filter(r=>!r.hidden).length")
    bekle(hepsi > 0 and az < hepsi, f'“Stokta az” süzgeci listeyi daraltır: {hepsi} → {az}')
    await pg.click('.blSuz [data-v=satilmayan]'); await pg.wait_for_timeout(300)
    bekle(await pg.locator('.blSuz [data-v=satilmayan][aria-pressed=true]').count() == 1, '“Hiç satılmamış” süzgeci çalışır')

    # Toptan: tedarikçi kartı
    await pg.goto(U + '#toptan'); await pg.wait_for_timeout(600)
    await E("__x.UI.tf='f1';__x.UI.tfTab='ekstre';__x.schedule&&__x.schedule()"); await pg.wait_for_timeout(800)
    if await pg.locator('.blSon').count() == 0:
        await E("location.hash='#ozet'"); await pg.wait_for_timeout(300); await E("__x.UI.tf='f1'"); await E("location.hash='#toptan'"); await pg.wait_for_timeout(900)
    bekle('X-1' in await pg.locator('.blSon').inner_text(), 'tedarikçi kartında son alış faturası üstte')
    bekle(await pg.locator('#view [data-a=tsYeni]').count() == 0 and await pg.locator('#view [data-a=tcTahsil]').count() == 0, 'tedarikçide satış/tahsilat düğmeleri yok')
    bekle(await E("(()=>{const a=document.querySelector('#view [data-a=tcOdeme]');return a&&a.parentElement.firstElementChild===a})()"), '“Ödeme gir” ilk düğme')

    # Özet
    await pg.goto(U + '#ozet'); await pg.wait_for_timeout(900)
    t = await pg.locator('#view').inner_text()
    bekle('Toptancılara borcum' in t and '12.500,00' in t, 'Özet’te “Toptancılara borcum” kartı')

    # Hepsini göster
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(800); await pg.click('.aymSol button[data-k=bolum]'); await pg.wait_for_timeout(300)
    await pg.click('[data-a=blHepsi]'); await pg.wait_for_timeout(1200)
    await E("void __x.A.more()"); await pg.wait_for_timeout(400)
    hrefs = await E("[...document.querySelectorAll('#shB .list a')].filter(a=>getComputedStyle(a).display!=='none').map(a=>a.getAttribute('href'))")
    bekle('#perde' in hrefs and '#transfer' in hrefs, '“Hepsini göster” ile bölümler geri geldi')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
