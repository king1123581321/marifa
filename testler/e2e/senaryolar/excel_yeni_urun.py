"""Excel'den yeni ürün + mal kabul (Modül 60): 128 satırlık uydurma alış listesi → ürün kartı, maliyet, stok hareketi. (Gerçek fatura verisi depoya konmaz.)"""
from ortak import *
import json, openpyxl
def ean(b12): s = sum(int(d) * (3 if i % 2 else 1) for i, d in enumerate(b12)); return b12 + str((10 - s % 10) % 10)
def dosya():
    wb = openpyxl.Workbook(); ws = wb.active; ws.append(['Barkod', 'Ürün adı', 'Kategori', 'Adet', 'Alış fiyatı', 'Satış fiyatı'])
    for i in range(128):
        alis = 10000 + i * 1737; q = 1 + i % 9
        ws.append([ean('200000' + str(100000 + i)[:6]) if i else '2000001234565', f'Deneme ürün {i+1}', 'Ev Tekstili', q, alis / 100, -(-alis * 3 // 2000) * 10])
    for r in ws.iter_rows(min_row=2): r[0].number_format = '@'; r[4].number_format = '0.00'; r[5].number_format = '0.00'
    f = os.path.join(E2E_DIR, 'deneme-liste.xlsx'); wb.save(f)
    return f, sum(1 + i % 9 for i in range(128)), sum((10000 + i * 1737) * (1 + i % 9) for i in range(128))
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("__x.A.xlsImp()"); await pg.wait_for_timeout(400)
    F, ADET, ALIS = dosya(); await pg.set_input_files('#xlF', F); await pg.wait_for_selector('[data-a=xlNew]', timeout=20000)
    t = await pg.locator('#xlOut .card').first.inner_text(); tl = f"{ALIS // 100:,}".replace(',', '.') + ',' + f"{ALIS % 100:02d}"
    bekle('128 yeni ürün' in t and f'{ADET} adet' in t and tl in t, f'önizleme: 128 ürün, {ADET} adet, alış {tl}: {t[:120]!r}')
    await pg.click('[data-a=xlNew]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(12000)
    r = json.loads(await E("""JSON.stringify((()=>{const ps=Object.values(__x.S.products),st=__x.calc().st,b=ps.find(p=>p.name==='Deneme ürün 1'),h=ps.find(p=>p.name==='Deneme ürün 9');
      return {n:ps.length,adet:ps.reduce((a,p)=>a+(st[p.id]||0),0),b:b&&{fiyat:b.priceK,stok:st[b.id],maliyet:(__x.S.costs[b.id]||{}).costK},h:h&&{fiyat:h.priceK,stok:st[h.id]},
      kabul:Object.values(__x.S.adj).filter(a=>a.why==='Mal kabul').length,dmg:!!ps.find(p=>p.bc==='2000001234565')}})())"""))
    bekle(r['n'] == 128 and r['adet'] == ADET, f"128 ürün, toplam stok {ADET}: {r['n']} {r['adet']}")
    bekle(r['b'] == {'fiyat': 15000, 'stok': 1, 'maliyet': 10000}, f"ürün 1: alış 100, %50 kâr → 150, stok 1 (kuruş): {r['b']}")
    bekle(r['h'] == {'fiyat': 36000, 'stok': 9}, f"ürün 9: alış 238,96 → 360 TL (10'a yukarı), 9 adet: {r['h']}")
    bekle(r['kabul'] == 128 and r['dmg'], 'her ürün için mal kabul hareketi; listedeki barkod korunur')
    # Aynı listeyi alış faturası olarak gir: tedarikçiye borç, stok ikinci kez eklenmez
    await E("__x.put('firms','f1',{name:'Deneme Tekstil',rol:'tedarikci'})"); await pg.wait_for_timeout(500)
    await E("__x.A.xlsImp()"); await pg.wait_for_timeout(400); await pg.set_input_files('#xlF', F); await pg.wait_for_selector('[data-a=xlFatura]', timeout=20000)
    await pg.fill('#xlFirma', 'deneme tekstil'); await pg.fill('#xlFNo', 'X-1'); await pg.click('[data-a=xlFatura]'); await pg.wait_for_timeout(1500)
    bekle('Deneme Tekstil' in await pg.locator('#shB').inner_text(), 'alış faturası tedarikçiyle açıldı')
    await pg.click('#shOk'); await pg.wait_for_timeout(500); oz = await pg.locator('#dlgT').inner_text(); await pg.click('#dlgOk'); await pg.wait_for_timeout(8000)
    bekle('zaten girildi' in oz, 'onayda stoğun yeniden eklenmeyeceği yazıyor')
    f = json.loads(await E("JSON.stringify((()=>{const fs=Object.values(__x.S.pur_invoices||{}),st=__x.calc().st;return {n:fs.length,t:fs[0]&&fs[0].totalK,firma:fs[0]&&fs[0].firmId,no:fs[0]&&fs[0].faturaNo,adet:Object.values(__x.S.products).reduce((a,p)=>a+(st[p.id]||0),0),urun:Object.keys(__x.S.products).length}})())"))
    bekle(f == {'n': 1, 't': ALIS, 'firma': 'f1', 'no': 'X-1', 'adet': ADET, 'urun': 128}, f"fatura: borç {ALIS} kuruş, stok değişmedi ({ADET}), yeni ürün açılmadı: {f}")
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
