"""Fatura penceresinden Excel/CSV seçimi: Excel fiyat listesi akışına aktarılır, seçili firma Tedarikçi alanına yazılır."""
from ortak import *
import os as _o
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1366, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("__x.put('firms','f1',{name:'Aurada Tekstil',rol:'tedarikci',aktif:true})"); await pg.wait_for_timeout(500)
    await E("void __x.A.invoice()"); await pg.wait_for_selector('#fatFirma', timeout=8000)
    acc = await pg.get_attribute('#fatDosya', 'accept'); bekle('.xlsx' in acc and '.csv' in acc, f'dosya seçici Excel/CSV gösteriyor: {acc}')
    await pg.select_option('#fatFirma', 'f1')
    csv = _o.path.join(E2E_DIR, 'fatura.csv')
    open(csv, 'w', encoding='utf-8').write('Barkod;Ürün adı;Adet;Alış fiyatı;Satış fiyatı\n8690000000012;AURADA AYAK HAVLUSU;12;85,50;149,90\n8690000000029;AURADA KLOZET TAKIMI;6;210,00;349,90\n')
    await pg.set_input_files('#fatDosya', csv); await pg.wait_for_timeout(2500)
    bekle(await pg.locator('#fatDlg').count() == 0, 'fatura penceresi kapandı')
    bekle(await pg.locator('#xlOut').count() == 1, 'Excel fiyat listesi penceresi açıldı')
    t = await pg.locator('#xlOut').inner_text(); bekle('AURADA' in t or '2' in t, 'dosya okundu')
    bekle(await pg.locator('#xlFirma').input_value() == 'Aurada Tekstil', 'seçili firma Tedarikçi alanına yazıldı')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
