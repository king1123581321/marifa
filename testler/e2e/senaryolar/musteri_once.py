"""Önce müşteri: satış/sipariş öncesi müşteri seçimi; yeni kayıtta ad soyad + telefon zorunlu, aydınlatma onayı zorunlu, WA/kampanya isteğe bağlı;
tablette müşteri doldurur (kiosk) ve kayıt bitince sipariş kaldığı yerden devam eder; perakende yalnızca kısa satışta; aynı telefon ikinci kez açılmaz; axe."""
from ortak import *
import json
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad, sec='#sheet'):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate(f"axe.run(document.querySelector('{sec}'),{{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))
async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{await __x.put('products','b1',{name:'Çay bardağı 6lı',bc:'8690000000200',priceK:15000,unit:'adet'});await __x.put('adj','a1',{pid:'b1',qty:50,t:'in',at:new Date().toISOString()})})()"""); await pg.wait_for_timeout(500)
    T = lambda: E("document.querySelector('#shT')?.textContent")
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(1000)
    bekle('Önce müşteriyi seçin' in await E("document.querySelector('#mgBar')?.innerText||''"), 'Satış ekranında müşteri çubuğu: seç / yeni / tablet / QR')
    # 1) Kısa satış: perakende seçilebilir
    await E("__x.UI.cart.push({pid:'b1',name:'Çay bardağı 6lı',var:'',priceK:15000,qty:1,u:'a'});__x.UI.pay='cash'"); await pg.goto(U + '#ozet'); await pg.goto(U + '#satis'); await pg.wait_for_timeout(700)
    await pg.click('[data-a=sell]'); await pg.wait_for_timeout(600)
    bekle(await T() == 'Önce müşteri seçin', 'satışı tamamlarken müşteri soruldu')
    bekle(await pg.locator('#shB [data-a=setCust][data-id=""]').count() == 1 and await pg.locator('#mgYol [data-a=mgTablet]').count() == 1, 'kısa satışta “Perakende (kayıtsız)” ve tablet/QR seçenekleri var')
    await axe(pg, 'müşteri seçimi')
    await pg.click('#shB [data-a=setCust][data-id=""]'); await pg.wait_for_timeout(1500)
    bekle(await T() == 'Satış tamamlandı', 'perakende seçilince satış tamamlandı')
    await E("__x.closeSheet()")
    # 2) Ölçüye dikim: kayıtlı müşteri zorunlu
    await pg.goto(U + '#teklif'); await pg.wait_for_timeout(700)
    await E("__x.A.mtm({dataset:{}})"); await pg.wait_for_timeout(500)
    bekle(await T() == 'Önce müşteri seçin' and await pg.locator('#shB [data-a=setCust][data-id=""]').count() == 0, 'ölçüye dikim müşterisiz başlamaz; perakende seçeneği yok')
    await pg.click('#shB [data-a=custNewSale]'); await pg.wait_for_timeout(500)
    bekle(await pg.locator('#mgUst [data-a=mgTablet]').count() == 1, 'yeni müşteri formunda “Müşteriye doldurt (tablet)” düğmesi')
    bekle(await pg.locator('#shB details summary').filter(has_text='Aydınlatma metnini oku').count() == 1, 'aydınlatma metni formda okunabiliyor')
    await axe(pg, 'yeni müşteri formu')
    await pg.fill('#shB [name=name]', 'Ayşe Yılmaz'); await pg.click('#shOk'); await pg.wait_for_timeout(400)
    bekle('Cep telefonu gerekli' in await E("document.querySelector('#toast').textContent"), 'telefon zorunlu')
    await pg.fill('#shB [name=phone]', '0555 111 22 33'); await pg.click('#shOk'); await pg.wait_for_timeout(400)
    bekle('Aydınlatma onayı' in await E("document.querySelector('#toast').textContent"), 'aydınlatma onayı zorunlu')
    await pg.check('#shB [name=proc]'); await pg.check('#shB [name=mkt]'); await pg.click('#shOk'); await pg.wait_for_timeout(1500)
    c = json.loads(await E("JSON.stringify(Object.values(__x.S.customers).find(c=>c.name==='Ayşe Yılmaz')||null)"))
    bekle(c and c['kvkk']['proc'] and c['kvkk']['mkt'] and not c['kvkk'].get('wa'), f"kayıt: aydınlatma ✓, kampanya ✓, WhatsApp seçilmedi ✗")
    bekle(await E("!!__x.UI.cid") and await T() == 'Ölçüye dikim', 'kayıt bitince müşteri seçildi ve ölçüye dikim kaldığı yerden açıldı')
    await E("__x.closeSheet()")
    # 3) Aynı telefon ikinci kez açılmaz
    await E("__x.A.mgBirak()"); await E("__x.A.custNewSale()"); await pg.wait_for_timeout(400)
    await pg.fill('#shB [name=name]', 'Ayşe Y.'); await pg.fill('#shB [name=phone]', '05551112233'); await pg.check('#shB [name=proc]'); await pg.click('#shOk'); await pg.wait_for_timeout(400)
    await pg.click('#dlgOk'); await pg.wait_for_timeout(600)
    bekle(await E("Object.values(__x.S.customers).length") == 1, 'aynı telefonla ikinci müşteri açılmadı; kayıtlı olan seçildi')
    # 4) Tabletten müşteri doldurur → sipariş devam
    await E("__x.A.mgBirak()"); await E("__x.A.mtm({dataset:{}})"); await pg.wait_for_timeout(500)
    await pg.click('#mgYol [data-a=mgTablet]'); await pg.wait_for_timeout(500)
    bekle(await pg.locator('#kiosk').count() == 1 and await pg.locator('#kiosk details').count() == 1, 'tablet formu açıldı (aydınlatma metniyle)')
    await axe(pg, 'tablet formu', '#kiosk')
    await pg.fill('#kiosk [name=ad]', 'Mehmet'); await pg.fill('#kiosk [name=soyad]', 'Kaya'); await pg.fill('#kiosk [name=tel]', '0532 222 33 44')
    await pg.check('#kiosk [name=proc]'); await pg.check('#kiosk [name=wa]'); await pg.click('#kiosk .btn.p'); await pg.wait_for_timeout(1800)
    k = json.loads(await E("JSON.stringify(Object.values(__x.S.customers).find(c=>c.name==='Mehmet Kaya')||null)"))
    bekle(k and k['kvkk']['wa'] and not k['kvkk']['mkt'], 'tablet kaydı: WhatsApp ✓, kampanya ✗')
    bekle(await E("__x.S.customers[__x.UI.cid]?.name") == 'Mehmet Kaya' and await T() == 'Ölçüye dikim', 'tablet kaydı bitince sipariş kaldığı yerden devam etti')
    await E("__x.closeSheet()")
    # 5) Taksitte perakende yok
    await E("__x.A.mgBirak();__x.UI.cart.push({pid:'b1',name:'Çay bardağı 6lı',var:'',priceK:15000,qty:1,u:'a'});__x.UI.pay='inst'"); await pg.goto(U + '#ozet'); await pg.goto(U + '#satis'); await pg.wait_for_timeout(700)
    await E("__x.A.sell()"); await pg.wait_for_timeout(500)
    bekle(await T() == 'Önce müşteri seçin' and await pg.locator('#shB [data-a=setCust][data-id=""]').count() == 0, 'taksitli satışta kayıtlı müşteri zorunlu')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
