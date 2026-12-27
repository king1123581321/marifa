"""Piyasa araştırması (Modül 64): bütün ürünler sırayla araştırılır, süzgeçler, maliyetin altına inen fiyat seçilemez,
seçilen ürünler tek seferde güncellenir (10 TL'ye yukarı), pricelog + denetim kaydı. Telefon boyutu."""
from ortak import *
import json
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    await E("(async()=>{const m={...__x.SET()};delete m.id;m.piyasaOto=false;await __x.put('settings','main',m)})()"); await pg.wait_for_timeout(500)
    await E("void __x.A.more()"); await pg.wait_for_timeout(400)
    bekle(await pg.locator('#shB a[href="#piyasa"]').count() == 1, 'Daha menüsünde “Piyasa araştırması” var')
    await E("__x.closeSheet()")
    await pg.goto(U + '#piyasa'); await pg.wait_for_timeout(900)
    n = await E("Object.values(__x.S.products).filter(p=>p.name&&!p.svc&&p.priceK>0).length")
    bekle(await pg.locator('[data-a=ptBasla]').is_enabled(), f'“Tümünü araştır” hazır ({n} ürün)')
    await pg.click('[data-a=ptBasla]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk')
    for _ in range(150):
        await pg.wait_for_timeout(1000)
        if await E("Object.keys(__x.S.piyasa).length") >= n and await pg.locator('[data-a=ptBasla]').is_visible(): break
    bekle(await E("Object.keys(__x.S.piyasa).length") >= n, f'bütün ürünler araştırıldı: {await E("Object.keys(__x.S.piyasa).length")}/{n}')
    await pg.wait_for_timeout(600)
    t = await pg.locator('#view').inner_text()
    bekle(f'{n} / {n} ürün araştırıldı' in t and 'Hepsi güncel' in t, 'özet: hepsi araştırıldı')
    au = await E("(async()=>JSON.stringify(await (window.AUDIT_R?window.AUDIT_R(50):[])))()")
    bekle('Toplu piyasa araştırması' in au, 'toplu araştırma denetim kaydında')
    # Pahalı süzgeci: maliyeti 290 TL'nin üstündekiler seçilemez
    await pg.click('[data-a=ptSuz][data-v=pahali]'); await pg.wait_for_timeout(500)
    satir = await E("[...document.querySelectorAll('#view .ptSat')].map(s=>[s.querySelector('.t').textContent,s.querySelector('.ptChk').disabled,s.innerText.includes('maliyetin altında')])")
    bekle(len(satir) > 0 and all((d == m) for _, d, m in satir), f'maliyetin altına inen ürün seçilemez: {satir[:4]}')
    await pg.screenshot(path='/tmp/pt.png', full_page=False)
    # Hepsi → listedekileri seç → güncelle
    await pg.click('[data-a=ptSuz][data-v=hepsi]'); await pg.wait_for_timeout(500)
    await pg.click('[data-a=ptHepsiSec]'); await pg.wait_for_timeout(300)
    sec = await E("[...__x.UI.ptSec]")
    bekle(len(sec) > 0 and await pg.locator('.ptAlt').is_visible(), f'seçim çubuğu görünür: {len(sec)} ürün')
    once = json.loads(await E("JSON.stringify(Object.fromEntries(Object.entries(__x.S.products).map(([k,p])=>[k,p.priceK])))"))
    await pg.click('[data-a=ptUygula]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(3000)
    sonra = json.loads(await E("JSON.stringify(Object.fromEntries(Object.entries(__x.S.products).map(([k,p])=>[k,p.priceK])))"))
    bekle(all(sonra[i] == 29000 for i in sec), f'seçilenler 290,00 TL oldu (10 TL’ye yukarı): {[sonra[i] for i in sec]}')
    bekle(all(sonra[k] == once[k] for k in once if k not in sec), 'seçilmeyenler değişmedi')
    bekle(all(isinstance(v, int) for v in sonra.values()), 'tutarlar kuruş tam sayı')
    bekle(await E(f"Object.values(__x.S.pricelog).some(l=>l.type==='piyasa'&&l.n==={len(sec)})"), 'tek toplu fiyat geçmişi kaydı (geri alınabilir)')
    bekle((await E("(async()=>JSON.stringify(await (window.AUDIT_R?window.AUDIT_R(50):[])))()")).__contains__('Toplu piyasa fiyatı uygulandı'), 'toplu güncelleme denetim kaydında')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
