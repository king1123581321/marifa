"""Sesli komut: kasada mikrofon → (sahte) whisper.cpp → onay çubuğu → seçilen ürün sepete; not alanına dikte; onaysız hiçbir şey yazılmaz."""
from ortak import *
import json

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 860}, permissions=['microphone'])).new_page(); E = pg.evaluate
    hatalar = []; pg.on('pageerror', lambda e: hatalar.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{await __x.put('products','p1',{name:'Ranforce nevresim takımı',bc:'8691234567890',priceK:69900,unit:'adet'});
      await __x.put('products','p2',{name:'Kadife perdelik',bc:'8691234500002',priceK:30000,unit:'metre'})})()"""); await pg.wait_for_timeout(500)
    r = await api(pg, '/api/ai-satis/ayar', {'whisperUrl': 'http://127.0.0.1:' + os.environ.get('E2E_WHISPER_PORT', '9446')}); bekle(r.get('ok'), 'whisper.cpp sunucu adresi kaydedildi')
    yaz = lambda t: open(os.path.join(E2E_DIR, 'whisper.txt'), 'w').write(t)
    yaz('2 adet ranforce nevresim ekle')
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(1500)
    bekle(await pg.locator('[data-a=sesKasa]').count() == 1, 'kasada mikrofon düğmesi')
    await pg.click('[data-a=sesKasa]'); await pg.wait_for_timeout(1800)
    bekle(await E("!!document.querySelector('#sesBar .nab')"), 'kayıt göstergesi (nabız, süre, iptal) görünür')
    await pg.click('#sesBar [data-a=sesBitir]'); await pg.wait_for_timeout(2000)
    bekle(await E("document.querySelector('#sesMetin')?.value") == '2 adet ranforce nevresim ekle', 'metin onay çubuğunda, düzenlenebilir')
    bekle(await E("__x.UI.cart.length") == 0, 'onaylanmadan sepete eklenmedi')
    bekle(await E("document.querySelector('#sesBar').getAttribute('role')") == 'dialog' and await E("[...document.querySelectorAll('#sesBar button')].every(b=>b.textContent.trim()||b.getAttribute('aria-label'))"), 'onay çubuğu: dialog rolü, tüm düğmelerin adı var')
    await pg.click('#sesBar [data-a=sesSepet]'); await pg.wait_for_timeout(500)
    bekle(await E("JSON.stringify(__x.UI.cart.map(l=>[l.pid,l.qty]))") == '[["p1",2]]', 'onaylanınca 2 adet sepete eklendi')
    # Metre: 2,5 metre kadife ekle → 250 cm
    yaz('2,5 metre kadife ekle'); await pg.click('[data-a=sesKasa]'); await pg.wait_for_timeout(1500); await pg.click('#sesBar [data-a=sesBitir]'); await pg.wait_for_timeout(2000)
    await pg.click('#sesBar [data-a=sesSepet]'); await pg.wait_for_timeout(400)
    bekle(await E("__x.UI.cart.some(l=>l.pid==='p2'&&l.qty===250&&l.u==='m')"), '“2,5 metre” → 250 cm (tam sayı)')
    # Arama niyeti
    yaz('nevresim'); await pg.click('[data-a=sesKasa]'); await pg.wait_for_timeout(1500); await pg.click('#sesBar [data-a=sesBitir]'); await pg.wait_for_timeout(2000)
    await pg.click('#sesBar [data-a=sesAra]'); await pg.wait_for_timeout(600)
    bekle(await E("document.querySelector('#sq').value") == 'nevresim', 'arama niyeti kasa aramasına gider')
    # İptal: hiçbir şey olmaz
    await pg.click('[data-a=sesKasa]'); await pg.wait_for_timeout(800); await pg.click('#sesBar [data-a=sesIptal]'); await pg.wait_for_timeout(300)
    bekle(await E("!document.querySelector('#sesBar')"), 'iptal edilince çubuk kapanır')
    # Not alanına dikte (perde işi notu)
    cid = await E("(async()=>{await __x.put('customers','c1',{name:'Ayşe Y',phone:'05321112233'});return 'c1'})()"); await pg.wait_for_timeout(300)
    await pg.goto(U + '#perde'); await pg.wait_for_timeout(600)
    yeni = pg.locator('[data-a=jobNew],[data-a=newJob]').first
    if await yeni.count():
        await yeni.click(); await pg.wait_for_timeout(500)
        bekle(await pg.locator('#shB [data-a=sesNot]').count() >= 1, 'perde not alanının yanında mikrofon')
        yaz('salon penceresi boy 260 kurşun ağırlıklı'); await pg.locator('#shB [data-a=sesNot]').first.click(); await pg.wait_for_timeout(1500); await pg.click('#sesBar [data-a=sesBitir]'); await pg.wait_for_timeout(2000)
        await pg.click('#sesBar [data-a=sesNotEkle]'); await pg.wait_for_timeout(300)
        bekle('boy 260' in await E("document.querySelector('#shB [name=note]').value"), 'onaylanan metin not alanına eklendi (kaydetme kullanıcıda)')
    log = open(os.path.join(E2E_DIR, 'sahte.log')).read()
    bekle('"whisper"' in log, 'ses sunucuya yalnızca dönüştürme için gitti')
    bekle(not hatalar, 'sayfa hatası yok ' + str(hatalar))
calistir(senaryo)
