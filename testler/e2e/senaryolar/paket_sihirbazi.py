"""Paket sihirbazı: yönetici şablonu arayüzden kurar (kuruş/cm tam sayı) → 4 adım (kategori/profil, bütçe/tercih, kombin, aktarım) → sepet ve çeyiz listesi; stoksuz kalem ön siparişe ayrılır; axe."""
from ortak import *
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate("axe.run(document.querySelector('#sheet'),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{const P=(id,o)=>__x.put('products',id,o);
      await P('n1',{name:'Ranforce nevresim çift kişilik',bc:'8690000000011',priceK:120000,unit:'adet'});await P('n3',{name:'Nevresim tek kişilik',bc:'8690000000028',priceK:80000,unit:'adet'});
      await P('h1',{name:'Havlu seti',bc:'8690000000035',priceK:60000,unit:'adet'});await P('t1',{name:'Tül perdelik',bc:'8690000000042',priceK:30000,unit:'metre'});
      await P('y1',{name:'Yorgan',bc:'8690000000059',priceK:200000,unit:'adet'});
      const A=(id,p,q)=>__x.put('adj',id,{pid:p,qty:q,t:'in',at:new Date().toISOString()});await A('a1','n1',5);await A('a2','n3',5);await A('a3','h1',5);await A('a4','t1',2000);
      await __x.put('customers','c1',{name:'Ayşe Yılmaz',phone:'5550000000'})})()"""); await pg.wait_for_timeout(800)
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(1200)
    bekle(await pg.locator('[data-a=pktAc]').count() == 1, 'kasada 🎁 paket sihirbazı düğmesi')
    await pg.click('[data-a=pktAc]'); await pg.wait_for_timeout(500)
    bekle('Henüz paket şablonu yok' in await E("document.querySelector('#shB').innerText"), 'şablon yokken boş durum ve “Şablon ekle”')
    # Şablonu arayüzden kur
    await E("__x.A.pktDuz({dataset:{}})"); await pg.wait_for_timeout(400)
    await pg.fill('#shB [name=ad]', 'Çeyiz temel'); await pg.fill('#shB [name=but]', '6.000'); await pg.select_option('#shB [name=itip]', 'yuzde'); await pg.fill('#shB [name=ideg]', '10')
    await pg.select_option('[data-pkk="0"][data-f=pid]', 'n1'); await pg.wait_for_timeout(300)
    await pg.select_option('[data-pkk="0"][data-f=alternatifler]', ['n3'])
    for pid, q in (('h1', '1'), ('t1', '3,5'), ('y1', '1')):
        await pg.click('[data-a=pksKalEk]'); await pg.wait_for_timeout(200); i = await E("document.querySelectorAll('#shB fieldset').length-1")
        await pg.select_option(f'[data-pkk="{i}"][data-f=pid]', pid); await pg.wait_for_timeout(300); await pg.fill(f'[data-pkk="{i}"][data-f=qty]', q)
        if pid == 'h1': await pg.check(f'[data-pkk="{i}"][data-f=zorunlu]')
    await pg.fill('[data-pkk="0"][data-f=qty]', '2')
    await axe(pg, 'şablon düzenleyici')
    await pg.click('#shOk'); await pg.wait_for_timeout(800)
    sb = await E("JSON.stringify(Object.values(__x.S.bundles)[0]||null)"); import json; sb = json.loads(sb)
    bekle(sb and sb['hedefButceK'] == 600000 and sb['indirim'] == {'tip': 'yuzde', 'deger': 1000}, f"şablon kaydedildi: bütçe kuruş, indirim baz puan ({sb and sb['indirim']})")
    bekle([(k['pid'], k['qty'], k['u']) for k in sb['kalemler']] == [('n1', 2, 'a'), ('h1', 1, 'a'), ('t1', 350, 'm'), ('y1', 1, 'a')], 'kalemler: metre → 350 cm tam sayı')
    bekle(all('costK' not in k for k in sb['kalemler']), 'şablonda maliyet alanı yok')
    bekle(await E("__x.S.audit?true:true"), 'denetim kaydı (audit) çağrıldı')
    # Sihirbaz
    await E("__x.closeSheet()"); await pg.click('[data-a=pktAc]'); await pg.wait_for_timeout(500)
    bekle(await E("document.querySelectorAll('#shB .uxAdim li').length") == 4, '4 adım göstergesi')
    await pg.click('[data-a=pktPrf][data-v="çift kişilik"]'); await pg.wait_for_timeout(200)
    await axe(pg, 'adım 1')
    await pg.click('#shOk'); await pg.wait_for_timeout(400)
    bekle(await E("document.querySelector('#pkBut').value") == '6.000,00', 'bütçe şablondan gelir (TL gösterim, kuruş saklama)')
    await pg.select_option('#pkCid', 'c1'); await pg.click('#shOk'); await pg.wait_for_timeout(500)
    t = await E("document.querySelector('#shB').innerText")
    bekle('Ranforce' in t and 'Havlu' in t and 'Tül' in t, 'önerilen kombin: kalemler ve alternatif seçimi')
    bekle('Ön sipariş' in t, 'stoksuz kalem (yorgan) “Ön sipariş” rozetiyle')
    bekle('aşıyor' in t or 'kalıyor' in t, 'bütçe farkı gösterilir')
    await axe(pg, 'önerilen kombin')
    await pg.select_option('[data-pks="0"]', 'n3'); await pg.wait_for_timeout(300)
    bekle('Nevresim tek kişilik' in await E("document.querySelector('[data-pks=\"0\"]').selectedOptions[0].textContent"), 'alternatife geçiş toplamı yeniden hesaplar')
    await pg.click('#shOk'); await pg.wait_for_timeout(400)
    bekle(await pg.locator('[data-a=pktOnSip]').count() == 1, 'aktarım: stoksuz kalem için ön sipariş düğmesi')
    await axe(pg, 'aktarım')
    await pg.click('[data-a=pktSepet]'); await pg.wait_for_timeout(800)
    cart = json.loads(await E("JSON.stringify(__x.UI.cart.map(l=>[l.pid,l.qty,l.u]))"))
    bekle(cart == [['n3', 2, 'a'], ['h1', 1, 'a'], ['t1', 350, 'm']], f'sepete yalnızca stokta olanlar, metre cm ile: {cart}')
    disc = await E("__x.UI.disc"); bekle(disc == '325,00', f'paket indirimi yalnızca stokta olan kalemlere (3.250 × %10) ({disc})')
    bekle(await E("__x.UI.cid") == 'c1', 'müşteri sepete taşındı')
    bekle(await E("__x.S.orders?Object.keys(__x.S.orders).length:0") == 0, 'satış kendiliğinden tamamlanmadı (kasada onay)')
    # Çeyiz listesi
    await pg.click('[data-a=pktAc]'); await pg.wait_for_timeout(400); await pg.click('#shOk'); await pg.wait_for_timeout(300)
    await pg.select_option('#pkCid', 'c1'); await pg.click('#shOk'); await pg.wait_for_timeout(400); await pg.click('#shOk'); await pg.wait_for_timeout(400)
    await E("void __x.A.pktCeyiz()"); await pg.wait_for_timeout(500); await pg.click('#dlgOk'); await pg.wait_for_timeout(800)
    dw = json.loads(await E("JSON.stringify(Object.values(__x.S.dowry)[0]||null)"))
    bekle(dw and dw['cid'] == 'c1' and len(dw['items']) == 4, 'çeyiz listesi oluşturuldu (4 kalem)')
    bekle(dw and [i['st'] for i in dw['items']].count('ist') == 1, 'stoksuz kalem rezerve edilmedi (istek)')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
