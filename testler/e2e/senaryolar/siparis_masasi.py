"""Online sipariş masası: Trendyol siparişi gelir, uyarı kartı, toplu paketleme ve kargoya verme."""
from ortak import *

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 860})).new_page(); E = pg.evaluate
    await kurulum(pg)
    await api(pg, '/api/trendyol/ayar', {'sid': '123', 'key': 'k', 'secret': 's', 'on': False})
    uid = await E("window.ME&&ME.uid")
    await api(pg, '/api/online/ayar', {'ty': {'siparis': True, 'sadeceYeni': False}, 'bildir': {'kisiler': [{'ad': 'Sahip', 'tel': '05321234567', 'uid': uid}], 'kanal': 'sms'}})
    open(os.path.join(E2E_DIR, 'ty_on'), 'w').write('1')
    r = await api(pg, '/api/online/simdi', {})
    bekle(isinstance(r, dict) and r.get('yeni') == 1, 'Trendyol "şimdi kontrol et" 1 yeni sipariş getirir: ' + str(r))
    await pg.wait_for_timeout(2000); await pg.goto(U + '#ozet'); await pg.wait_for_timeout(5000)
    bekle(await E("!!document.querySelector('#onBan [data-a=omOkudum]')"), 'engellemeyen uyarı kartı (Siparişi aç / Okudum) çıkar')
    await pg.click('[data-a=omOkudum]'); await pg.goto(U + '#online'); await pg.wait_for_timeout(1500)
    await pg.click('[data-a=omHepsi][data-k=yeni]'); await pg.click('[data-a=omTopPaket]'); await pg.click('#dlgOk'); await pg.wait_for_timeout(2000)
    bekle(await E("Object.values(__x.S.online).every(d=>d.durum==='paket')"), 'toplu paketleme')
    await pg.click('.omKol:nth-child(2) [data-a=omSec]'); await pg.click('[data-a=omTopKargo]'); await pg.wait_for_timeout(300)
    await pg.fill('#shB [name=firma]', 'Yurtiçi'); await pg.locator('#shB input[name^=tk_]').first.fill('YK123'); await pg.click('#shOk'); await pg.wait_for_timeout(2500)
    bekle(await E("Object.values(__x.S.online).every(d=>d.durum==='kargo'&&d.firma==='Yurtiçi'&&d.takip==='YK123')"), 'toplu kargoya verme firma ve takip numarasıyla')
calistir(senaryo)
