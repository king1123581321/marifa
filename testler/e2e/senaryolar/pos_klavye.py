"""Satış ekranı: sanal klavye (Türkçe Q), metre numara kutusu (cm), para üstü, barkod okuyucunun başka kutudan yakalanması."""
from ortak import *

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1024, 'height': 768}, has_touch=True)).new_page(); E = pg.evaluate
    await kurulum(pg, ornek=False)
    await E("""(async()=>{const d=new Date().toISOString(),g=d.slice(0,10);
      await __x.put('products','p1',{name:'Ranforce nevresim',bc:'8691234567890',priceK:99900,unit:'adet',cat:'Nevresim'});
      await __x.put('products','p2',{name:'Şönil perdelik',bc:'8691234500002',priceK:25000,unit:'metre',cat:'Perde',vno:'V1'});
      await __x.put('adj','a1',{pid:'p1',qty:10,why:'x',at:d,date:g});await __x.put('adj','a2',{pid:'p2',qty:5000,why:'x',at:d,date:g})})()""")
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(1000)
    await pg.click('[data-a=sklAnahtar]'); await pg.click('#sq'); await pg.wait_for_timeout(300)
    bekle(await E("!!document.querySelector('#skl')&&document.querySelector('#sq').getAttribute('inputmode')==='none'"), 'arama kutusunda sanal klavye açılır, cihaz klavyesi açılmaz')
    await pg.click('#skl [data-k=shift]'); await pg.click('#skl [data-k="c:Ş"]'); await pg.click('#skl [data-k="c:ö"]'); await pg.wait_for_timeout(400)
    bekle('Şönil perdelik' in await E("[...document.querySelectorAll('#view [data-a=add] .t')].map(x=>x.textContent).join()"), 'Türkçe harflerle arama sonuç verir')
    await pg.click('#skl [data-k=temizle]'); await pg.click('#skl [data-k=kapat]')
    await E("localStorage.setItem('marifa.klavye','0')")
    await pg.locator('#disc').click(); await pg.keyboard.type('8691234567890', delay=5); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600)
    bekle(await E("__x.UI.cart.length===1&&!document.querySelector('#disc').value"), 'indirim kutusundayken okutulan barkod sepete eklenir, kutu temiz kalır')
    await E("localStorage.setItem('marifa.klavye','1')")
    await E("__x.A.add({dataset:{id:'p2'}})"); await pg.wait_for_timeout(700)
    await pg.click('#skl [data-k=temizle]'); await pg.click('#skl [data-k="cm:240"]'); await pg.click('#skl [data-k=enter]'); await pg.wait_for_timeout(500)
    bekle(await E("__x.UI.cart.some(l=>l.pid==='p2'&&l.qty===240&&l.u==='m')"), '240 cm Uygula ile sepete eklenir (cm tam sayı)')
    await E("__x.UI.pay='cash'"); await pg.evaluate("location.hash='#ozet'"); await pg.wait_for_timeout(300); await pg.evaluate("location.hash='#satis'"); await pg.wait_for_timeout(800)
    await pg.click('[data-a=sklNakit]'); await pg.click('#skl [data-k="tl:100000"]'); await pg.click('#skl [data-k="tl:100000"]')
    ust = await E("document.querySelector('#skl .ust').innerText.replace(/\\s+/g,' ')")
    bekle('Para üstü' in ust and '401,00' in ust, 'sepet 1.599 ₺, nakit 2.000 ₺ → para üstü 401 ₺: ' + ust)
calistir(senaryo)
