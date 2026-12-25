"""Çevrimdışı görsel araçlar: Tesseract OCR ile fatura okuma (önizleme + güven + kuruş/cm, onaysız yazma yok) ve U²-Netp ile kumaş arka planı kaldırma (geri al)."""
from ortak import *
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate("axe.run(document.querySelector('#sheet'),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))
import importlib.util, os
_k = importlib.util.spec_from_file_location('ks', os.path.join(os.path.dirname(__file__), 'kumas_studyosu.py'))

FATURA = r"""(()=>{const c=document.createElement('canvas');c.width=1500;c.height=900;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1500,900);x.fillStyle='#000';
 const L=['ÖZDİLEK DAMGACI TEKSTİL LTD. ŞTİ.','VKN: 6540012345','Fatura No: OZD2026000123','Tarih: 24.12.2026','',
  '1 8691234567890 Ranforce nevresim takımı 12 ADET 450,00 5.400,00','2 Kadife perdelik bej 25,5 MT 185,00 4.717,50','',
  'ARA TOPLAM 10.117,50','HESAPLANAN KDV 1.011,75','GENEL TOPLAM 11.129,25'];
 x.font='34px sans-serif';L.forEach((t,i)=>x.fillText(t,50,70+i*72));return c.toDataURL('image/png')})()"""

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); kons = []; pg.on('console', lambda m: kons.append(m.text[:200]) if m.type in ('error','warning') else None); pg.on('requestfailed', lambda r: kons.append('İSTEK: ' + r.url[-80:]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{await __x.put('products','p1',{name:'Ranforce nevresim takımı',bc:'8691234567890',priceK:69900,unit:'adet'});
      await __x.put('products','pm',{name:'Kadife',bc:'8691234500002',priceK:30000,unit:'metre',cat:'Perde',vno:'V2'})})()"""); await pg.wait_for_timeout(500)
    sayi = "JSON.stringify([__x.S.products.length,(__x.S.adj||[]).length,(__x.S.pur_invoices||[]).length,(__x.S.costs||[]).length])"
    once = await E(sayi)
    # --- OCR ---
    await pg.goto(U + '#urunler'); await pg.wait_for_timeout(800); await pg.keyboard.press('Escape')
    await E("__x.FAT.sayfa=[{url:" + FATURA + ",kaynak:'dosya'}]")
    await E("__x.A.invoice()"); await pg.wait_for_timeout(800)
    bekle(await pg.locator('#fatDlg #ocrOku').count() == 1, 'yapay zekâ bağlı değilken de “Çevrimdışı OCR ile oku” seçeneği var')
    bekle(await E("!document.querySelector('#ocrOku').disabled"), 'sayfa varken OCR düğmesi etkin')
    await pg.click('#ocrOku')
    for _ in range(180):
        await pg.wait_for_timeout(500)
        if await E("document.querySelector('#shT')?.textContent==='OCR sonucu · kontrol'"): break
    if not await E("document.querySelector('#shT')?.textContent==='OCR sonucu · kontrol'"): print('  toast:', await E("document.querySelector('#toast').textContent"), kons[-8:])
    bekle(await E("document.querySelector('#shT')?.textContent") == 'OCR sonucu · kontrol', 'Tesseract (tr+eng) internetsiz okudu, önizleme tablosu açıldı')
    satir = await E("document.querySelectorAll('#shB tbody tr').length"); bekle(satir >= 2, f'ürün satırları çıkarıldı ({satir})')
    metin = await E("document.querySelector('#shB').innerText")
    bekle('%' in metin and ('Tutuyor' in metin or 'Kontrol edin' in metin), 'her satırda güven puanı ve kuruş doğrulama rozeti')
    bekle('2550 cm' in metin, 'metre satırı cm tam sayıya çevrildi (25,5 m → 2550 cm)')
    bekle(await E(sayi) == once, 'önizlemede hiçbir şey kaydedilmedi (ürün/stok/maliyet/fatura değişmedi)')
    await axe(pg, 'OCR önizleme')
    await pg.click('#shOk'); await pg.wait_for_timeout(1200)
    bekle(await E("document.querySelector('#shT')?.textContent") == 'Faturayı kontrol et', 'onaydan sonra mevcut “Faturayı kontrol et” ekranına geçti (son onay orada)')
    bekle(await E("__x.INV&&__x.INV.kaynak==='ocr'&&__x.INV.lines.every(l=>Number.isInteger(l.costK)&&Number.isInteger(l.qty))"), 'aktarılan satırlarda kuruş ve miktar tam sayı')
    bekle(await E(sayi) == once, 'son onay verilmeden yine hiçbir şey yazılmadı')
    await E("__x.closeSheet()")
    # --- Arka plan kaldırma ---
    ks = importlib.util.module_from_spec(_k); src = open(_k.origin).read().split('async def senaryo')[0]; exec(src, ks.__dict__)
    await pg.goto(U + '#urunler'); await pg.wait_for_timeout(600); await pg.keyboard.press('Escape')
    await pg.locator('[data-a=prod][data-id=pm]').first.click(); await pg.wait_for_timeout(600)
    async with pg.expect_file_chooser() as fc: await E("__x.A.fabPhoto({dataset:{id:'pm'}})")
    await (await fc.value).set_files({'name': 'kumas.png', 'mimeType': 'image/png', 'buffer': ks.png()}); await pg.wait_for_timeout(4000)
    bekle(await pg.locator('#arkBtn').count() == 1, 'kumaş stüdyosunda “Yapay zekâ ile otomatik temizle” düğmesi')
    bekle(await pg.locator('#fstPic').count() == 1 and await pg.locator('[data-a=ksGeri]').count() == 1, 'elle araçlar (dokunma, Geri al) korunuyor')
    await pg.click('#arkBtn'); goruldu = False
    for _ in range(240):
        await pg.wait_for_timeout(250)
        if not goruldu and await E("!!document.querySelector('#arkI [role=progressbar]')"): goruldu = True
        if await E("__x.FST.aiCutAktif===true"): break
    if not await E("__x.FST.aiCutAktif===true"): print('  toast:', await E("document.querySelector('#toast').textContent"), kons[-8:])
    bekle(goruldu, 'ilerleme çubuğu (progressbar) gösterildi')
    bekle(await E("__x.FST.aiCutAktif===true&&__x.FST.out.cut===__x.FST.aiCut"), 'U²-Netp cihazda çalıştı, kesilmiş görsel oluştu')
    alfa = await E("""(()=>{const c=__x.FST.aiCut,x=c.getContext('2d'),W=c.width,H=c.height,a=(u,v)=>x.getImageData(Math.floor(W*u),Math.floor(H*v),1,1).data[3];return [a(.5,.5),a(.03,.03),a(.97,.97),W,H]})()""")
    bekle(alfa[0] > alfa[1] and alfa[0] > alfa[2], f'merkez (kumaş) köşelerden daha opak: {alfa}')
    bekle(max(alfa[3], alfa[4]) <= 1600, 'çıktı en fazla 1600 px (boyut iyileştirmesi)')
    bekle(await E("document.querySelector('#arkBtn')?.textContent.includes('temizlendi')"), 'düğme durumu: temizlendi')
    await axe(pg, 'kumaş stüdyosu, temizlenmiş')
    await pg.click('[data-a=ksGeri]'); await pg.wait_for_timeout(3000)
    bekle(await E("__x.FST.aiCutAktif===false&&__x.FST.aiCut===null&&document.querySelector('#arkBtn')?.textContent.includes('otomatik temizle')"), 'Geri al yapay zekâ temizliğini kaldırdı')
    bekle(await E(sayi) == once, 'stüdyo onaysız ürün/stok yazmadı')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
