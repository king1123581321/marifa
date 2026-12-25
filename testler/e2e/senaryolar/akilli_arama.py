"""Akıllı arama: kasada yazım hatası ve eş anlamlı, "Bunu mu demek istediniz?", Ctrl+K, eş anlamlı ekleme, sunucu araması (rol, maliyet yok)."""
from ortak import *

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 860})).new_page(); E = pg.evaluate
    hatalar = []; pg.on('pageerror', lambda e: hatalar.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{await __x.put('products','p1',{name:'Yatak örtüsü çift kişilik',bc:'8691234567890',priceK:89900,unit:'adet',cat:'Ev Tekstili',color:'Beyaz'});
      await __x.put('products','p2',{name:'Ranforce nevresim takımı',bc:'8691234500002',priceK:69900,unit:'adet',cat:'Ev Tekstili'});
      await __x.put('products','p3',{name:'Kadife kırlent',priceK:24900,unit:'adet',cat:'Ev Tekstili'});
      await __x.put('costs','p1',{costK:40000})})()"""); await pg.wait_for_timeout(600)
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(800)
    async def ara(q):
        await pg.fill('#sq', q); await pg.wait_for_timeout(500)
        return await E("[...document.querySelectorAll('#view [data-a=add] .t')].map(x=>x.textContent)")
    bekle(await ara('pike') == ['Yatak örtüsü çift kişilik'], 'kasada "pike" → yatak örtüsü (eş anlamlı)')
    r = await ara('nevresm'); bekle(r == ['Ranforce nevresim takımı'], 'yazım hatası "nevresm" bulundu')
    bekle(await E("document.querySelector('[data-a=araOneri]')?.textContent") == 'nevresim', '"Bunu mu demek istediniz: nevresim" önerisi')
    bekle(await E("document.querySelector('#view .araRoz')?.textContent") == 'Yerel arama', 'kaynak rozeti: Yerel arama')
    await pg.click('[data-a=araOneri]'); await pg.wait_for_timeout(400); bekle(await E("document.querySelector('#sq').value") == 'nevresim', 'öneriye tıklayınca arama düzelir')
    await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(300); await pg.fill('#kpQ', 'NEVRESİM'); await pg.wait_for_timeout(400)
    bekle('Ranforce nevresim takımı' in await E("document.querySelector('#kpL').innerText"), 'Ctrl+K: Türkçe büyük harfle ürün bulunur')
    await pg.keyboard.press('Escape')
    # Eş anlamlı ekleme (Ayarlar)
    await E("__x.A.araEs()"); await pg.wait_for_timeout(300); await pg.fill('#shB [name=es]', 'yastık kılıfı = kırlent'); await pg.click('#shOk'); await pg.wait_for_timeout(1200)
    await pg.goto(U + '#satis'); await pg.wait_for_timeout(600)
    bekle(await ara('yastık kılıfı') == ['Kadife kırlent'], 'mağazanın eklediği eş anlamlı çalışır (kasada)')
    r = await api(pg, '/api/arama/sorgu', {'q': 'yastik kilifi'})
    bekle(r['motor'] == 'yerel' and r['sonuc'][0]['veri']['pid'] == 'p3', 'sunucu araması da yeni eş anlamlıyı kullanır')
    r = await api(pg, '/api/arama/sorgu', {'q': 'pike'})
    bekle('costK' not in json.dumps(r) and '40000' not in json.dumps(r), 'sunucu sonucunda maliyet yok')
    r = await api(pg, '/api/arama/yeniden-indeksle', {}); bekle(r['belge'] >= 3, 'yeniden indeksleme: ' + str(r['belge']) + ' kayıt')
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(1500)
    bekle(await E("!!document.querySelector('#araKart')"), 'Ayarlar › Akıllı arama kartı görünür')
    # Meilisearch bağlanınca "Akıllı arama"; kapanınca çökmeden yerele döner
    r = await api(pg, '/api/ai-satis/ayar', {'meiliUrl': 'http://127.0.0.1:' + os.environ.get('E2E_MEILI_PORT', '9445'), 'meiliKey': 'test-meili'})
    bekle(r['meili']['ok'] and r['meili']['belge'] >= 3, 'Meilisearch bağlandı, belgeler gönderildi')
    a = await api(pg, '/api/ai-satis/ayar'); bekle(a['meiliKey'] == '••••eili', 'anahtar maskeli döner')
    await E("location.reload()"); await pg.wait_for_timeout(3500); await pg.goto(U + '#satis'); await pg.wait_for_timeout(800)
    await pg.fill('#sq', 'pike'); await pg.wait_for_timeout(1200)
    bekle(await E("document.querySelector('#view .araRoz')?.textContent") == 'Akıllı arama', 'kaynak rozeti: Akıllı arama (Meilisearch)')
    bekle('Yatak örtüsü' in await E("document.querySelector('#view').innerText"), 'Meilisearch sonucu kasada listelenir')
    await api(pg, '/api/ai-satis/ayar', {'meiliUrl': 'http://127.0.0.1:9'})
    r = await api(pg, '/api/arama/sorgu', {'q': 'pike'}); bekle(r['motor'] == 'yerel' and r['sonuc'], 'Meilisearch erişilemezse yerel motora geçer')
    bekle(not hatalar, 'sayfa hatası yok ' + str(hatalar))
import json
calistir(senaryo)
