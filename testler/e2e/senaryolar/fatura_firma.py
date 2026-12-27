"""Fatura okumada tedarikçiyi baştan seçme (Modül 61): pencerede firma listesi, yeni firma açma, son seçimin hatırlanması; personel görmez."""
from ortak import *
import json
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("__x.put('firms','f1',{name:'Örnek Tedarik',rol:'tedarikci',aktif:true})"); await pg.wait_for_timeout(500)
    await E("void __x.A.invoice()"); await pg.wait_for_selector('#fatFirma', timeout=8000)
    ops = await pg.locator('#fatFirma option').all_inner_texts()
    bekle(ops[0] == 'Faturadaki addan bul' and 'Örnek Tedarik' in ops and ops[-1].endswith('Yeni firma…'), f'firma listesi: {ops}')
    await pg.select_option('#fatFirma', '__yeni'); bekle(await pg.locator('#fatFirmaYeni').is_visible(), 'yeni firma adı alanı açıldı')
    await pg.fill('#fatFirmaYeni', 'Damgacı Deneme')
    import base64, os as _o
    png = _o.path.join(E2E_DIR, 'sayfa.png'); open(png, 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
    await pg.set_input_files('#fatDosya', png); await pg.wait_for_timeout(800)
    await pg.click('#fatOku'); await pg.wait_for_timeout(2500)
    f = json.loads(await E("JSON.stringify(Object.values(__x.S.firms).find(f=>f.name==='Damgacı Deneme')||null)"))
    bekle(f and f['rol'] == 'tedarikci', f'yeni tedarikçi kartı açıldı: {f and f.get("name")}')
    await pg.goto(U); await pg.wait_for_timeout(1500); await E("void __x.A.invoice()"); await pg.wait_for_selector('#fatFirma', timeout=8000)
    sec = await pg.locator('#fatFirma option:checked').inner_text(); bekle(sec == 'Damgacı Deneme', f'son seçilen firma hatırlandı: {sec}')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
