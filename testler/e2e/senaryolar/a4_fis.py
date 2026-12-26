"""A4 fiş: perakende satış sonrası ve toptan faturada A4 fiş (yazıcı penceresi belgesi + PDF sayfaları); maliyet yazılmaz; ayar; axe."""
from ortak import *
import json
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad, sec='#sheet'):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate(f"axe.run(document.querySelector('{sec}'),{{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))
IFR = "(()=>{const f=[...document.querySelectorAll('iframe[srcdoc]')].pop();return f?f.srcdoc:''})()"

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await pg.add_init_script("window.print=()=>{};")
    await kurulum(pg, ornek=False)
    await E("""(async()=>{await __x.put('products','nv',{name:'Ranforce nevresim takımı',var:'Gri ekose',bc:'8690000000011',priceK:89900,unit:'adet'});
      await __x.put('products','km',{name:'Kadife perdelik',bc:'8690000000028',priceK:30000,unit:'metre',cat:'Perde',vno:'V1'});
      await __x.put('adj','a1',{pid:'nv',qty:10,t:'in',at:new Date().toISOString()});await __x.put('adj','a2',{pid:'km',qty:5000,t:'in',at:new Date().toISOString()});
      await __x.put('costs','nv',{costK:40000})})()"""); await pg.wait_for_timeout(600)
    # Perakende
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(800)
    await E("__x.UI.cart.push({pid:'nv',name:'Ranforce nevresim takımı',var:'Gri ekose',priceK:89900,qty:1,u:'a'},{pid:'km',name:'Kadife perdelik',var:'',priceK:30000,qty:350,u:'m'});__x.UI.pay='cash'")
    await pg.goto(U + '#ozet'); await pg.wait_for_timeout(400); await pg.goto(U + '#satis'); await pg.wait_for_timeout(800); await pg.click('[data-a=sell]'); await pg.wait_for_timeout(600)
    if await E("document.querySelector('#shT')?.textContent") == 'Önce müşteri seçin': await pg.click('#shB [data-a=setCust][data-id=""]'); await pg.wait_for_timeout(1500)
    bekle(await E("document.querySelector('#shT')?.textContent") == 'Satış tamamlandı', 'satış tamamlandı ekranı')
    bekle(await pg.locator('#shB [data-a=a4Fis]').count() == 1, 'satış sonrası “📄 A4 fiş” düğmesi')
    await axe(pg, 'satış tamamlandı')
    await pg.click('#shB [data-a=a4Fis]'); await pg.wait_for_timeout(800)
    h = await E(IFR);
    bekle('@page{size:A4' in h and 'Satış fişi' in h and 'Kadife perdelik' in h and '3,50 m' in h and '300,00 ₺ /m' in h, 'A4 belge: başlık, ürünler, metre (350 cm → 3,50 m) ve metre fiyatı')
    bekle('1.949,00' in h, f'toplam doğru (899 + 3,5 × 300 = 1.949 ₺)')
    bekle('400,00' not in h and 'aliyet' not in h, 'maliyet yazılmadı')
    # Toptan: faturalandırınca otomatik A4
    await E("""(async()=>{await __x.put('firms','f1',{name:'Özdilek Damgacı Tekstil',vkn:'6540012345',addr:'Bursa',rol:'alici',aktif:true});
      const w={no:'TS-2026-0001',firmId:'f1',tarih:'2026-12-26',durum:'sevk_edildi',kdvDahil:false,genelIskK:0,lines:[{pid:'nv',name:'Ranforce nevresim takımı',var:'Gri ekose',bc:'8690000000011',qty:20,u:'a',unitK:60000,kdv:10,sevk:20,lineK:1320000}],
        subK:1200000,discK:0,kdvK:120000,totalK:1320000,sevkler:[{no:'IR-2026-0001',tarih:'2026-12-26',koli:2,lines:[{i:0,qty:20}]}]};await __x.put('wh_orders','w1',w)})()"""); await pg.wait_for_timeout(500)
    n0 = await E("document.querySelectorAll('iframe[srcdoc]').length")
    await E("(async()=>{const w=JSON.parse(JSON.stringify(__x.S.wh_orders.w1));delete w.id;Object.assign(w,{durum:'faturalandi',faturaNo:'TF-2026-0001',faturaTarih:'2026-12-26',vadeTarihi:'2027-01-25'});await __x.put('wh_orders','w1',w)})()")
    await pg.wait_for_timeout(1500)
    bekle(await E("document.querySelectorAll('iframe[srcdoc]').length") > n0, 'faturalandırınca A4 fiş kendiliğinden açıldı (ayar varsayılan açık)')
    h = await E(IFR)
    bekle('Toptan satış fişi' in h and 'TF-2026-0001' in h and 'VKN: 6540012345' in h and 'IR-2026-0001' in h, 'toptan A4: fatura no, firma VKN, irsaliye')
    bekle('13.200,00' in h and '%10' in h and 'Teslim alan' in h, 'KDV, genel toplam ve imza alanları')
    # Toptan sipariş ekranında düğme
    await E("__x.A.tsGor({dataset:{id:'w1'}})"); await pg.wait_for_timeout(500)
    bekle(await pg.locator('#shB [data-a=a4Fis][data-t=wh]').count() == 1, 'toptan sipariş ekranında “📄 A4 satış fişi” düğmesi')
    # PDF sayfaları (claude.ai sayfası/telefon yolu): A4 oranında, çok kalemde birden fazla sayfa
    sz = await E("(()=>{const c=__x.a4.sayfa(__x.a4.toptan('w1'));return [c.length,c[0].width,c[0].height]})()")
    bekle(sz == [1, 1240, 1754], f'PDF sayfası A4 oranında çizildi (1240×1754, 150 dpi): {sz}')
    big = await E("(()=>{const m=__x.a4.toptan('w1');m.satirlar=Array.from({length:80},(_,i)=>['Ürün '+i,'1 ad','10,00 ₺','%10','10,00 ₺']);return __x.a4.sayfa(m).length})()")
    bekle(big >= 2, f'80 kalemde birden fazla sayfa ({big})')
    # Ayar
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(1200)
    bekle(await pg.locator('#a4Kart').count() == 1, 'Ayarlar’da A4 fiş kartı')
    await E("(()=>{const i=document.querySelector('[data-a4a=toptanOto]');i.checked=false;i.dispatchEvent(new Event('change',{bubbles:true}))})()"); await pg.wait_for_timeout(800)
    bekle(await E("__x.SET().a4fis.toptanOto") is False, 'otomatik açılma kapatılabildi')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
