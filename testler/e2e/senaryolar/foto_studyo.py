"""Fotoğraf stüdyosu (Modül 66): sahip Gemini anahtarını Ayarlar'dan girer (maskeli), stüdyo iyileştirme + 5 açı üretir,
seçilenler onayla kaydedilir; galeri yalnızca sunucuda, site yüksek kalite ana fotoğrafı ve açıları yapay zekâ notuyla sunar."""
from ortak import *
import json
JPG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=='
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("(async()=>{const m={...__x.SET()};delete m.id;m.piyasaOto=false;m.fotoOto=false;await __x.put('settings','main',m)})()")
    # küçük ürün fotoğrafı: tarayıcıda gerçek bir JPEG üret
    await E("""(async()=>{const c=document.createElement('canvas');c.width=300;c.height=300;const x=c.getContext('2d');x.fillStyle='#c87850';x.fillRect(0,0,300,300);
      await __x.put('products','h',{name:'Pamuklu havlu',cat:'Ev Tekstili',priceK:25000,unit:'adet',web:true});await __x.put('photos','h',{img:c.toDataURL('image/jpeg',.8),at:new Date().toISOString()})})()""")
    await E("__x.put('adj','a1',{pid:'h',qty:10,t:'in',at:new Date().toISOString()})")
    r = await api(pg, '/api/online/ayar', {'site': {'acik': True, 'satici': {'unvan': 'Test', 'adres': 'İstanbul', 'tel': '02120000000', 'eposta': 'info@ornek.com'}}}); bekle(not str(r).startswith('HATA'), 'site açıldı')
    await pg.wait_for_timeout(800)
    # Anahtarlar kartı (sahip)
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(900)
    await E("__x.UI.aymQ='anahtar';__x.schedule&&__x.schedule()"); await pg.wait_for_timeout(300)
    await pg.locator('#aymQ').fill('anahtar'); await pg.wait_for_timeout(400)
    bekle(await pg.locator('#anahtarKart').is_visible(), 'Ayarlar’da “Yapay zekâ anahtarları” kartı (sahip)')
    await pg.fill('#akGem', 'test-gemini'); await pg.click('[data-a=akKaydet]'); await pg.wait_for_timeout(1200)
    d = json.loads(await E("window.MARIFA_LOCAL.call('/api/anahtar').then(JSON.stringify)"))
    bekle(d['geminiKey'] == '••••mini' and 'test-gemini' not in json.dumps(d), f'anahtar maskeli döner: {d["geminiKey"]}')
    au = await E("(async()=>JSON.stringify(await (window.AUDIT_R?window.AUDIT_R(50):[])))()")
    bekle('Yapay zekâ anahtarı değişti' in au and 'test-gemini' not in au, 'denetim kaydı var, anahtarın kendisi yazılmadı')
    # Stüdyo
    await pg.goto(U + '#fotolar'); await pg.wait_for_timeout(600)
    await pg.click('[data-a=ftSek][data-v=studyo]'); await pg.wait_for_timeout(500)
    await pg.click('#view [data-a=stAc][data-id=h]'); await pg.wait_for_timeout(1200)
    bekle(await E("document.querySelector('#shT').textContent") == 'Fotoğraf stüdyosu', 'stüdyo açıldı')
    await pg.click('#shB [data-a=stBasla][data-v=hepsi]')
    for _ in range(60):
        await pg.wait_for_timeout(1000)
        if await pg.locator('#shB .stK').count() >= 6 and await pg.locator('#shB [data-a=stKaydet]').is_enabled(): break
    bekle(await pg.locator('#shB .stK').count() == 6, f'yüksek kalite + 5 açı üretildi: {await pg.locator("#shB .stK").count()}')
    await pg.screenshot(path='/tmp/st.png')
    # bir açıyı seçimden çıkar
    await pg.click('#shB .stK[data-k=a4]'); await pg.wait_for_timeout(300)
    await pg.click('#shB [data-a=stKaydet]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(2500)
    g = json.loads(await E("window.MARIFA_LOCAL.call('/api/studyo/galeri?pid=h').then(JSON.stringify)"))
    bekle(g['ana'].startswith('data:image/jpeg') and len(g['acilar']) == 4, f'galeri kaydedildi: ana + {len(g["acilar"])} açı')
    bekle(await E("(__x.S.photos.h||{}).kaynak==='studyo'"), 'uygulamadaki küçük fotoğraf iyileştirilmiş sürümle güncellendi')
    bekle(await E("!('galeri' in __x.S) || Object.keys(__x.S.galeri||{}).length===0"), 'galeri telefona/istemciye eşitlenmedi')
    sp = await ctx.new_page(); await sp.goto(U + 'site.html'); await sp.wait_for_timeout(1500)
    u = {x['id']: x for x in json.loads(await sp.evaluate("fetch('/api/site/urunler').then(r=>r.text())"))['urunler']}
    bekle(len(u['h'].get('gal', [])) == 4, f'site ürün bilgisinde 4 açı: {u["h"].get("gal")}')
    st = await sp.evaluate("fetch('/api/site/foto/h/2').then(r=>r.status+' '+r.headers.get('content-type'))")
    bekle(st == '200 image/jpeg', f'site açı fotoğrafını sunar: {st}')
    st5 = await sp.evaluate("fetch('/api/site/foto/h/5').then(r=>r.status)")
    bekle(st5 == 404, 'seçilmeyen açı sitede yok')
    await sp.click('.card [data-x=urun]'); await sp.wait_for_timeout(500)
    t = await sp.locator('body').inner_text()
    bekle(await sp.locator('.gal button').count() == 5 and 'yapay zekâ ile oluşturulmuştur' in t, 'site ürün sayfasında galeri ve yapay zekâ notu')
    # yetkisiz: galeri uçları personele kapalı
    c2 = await b.new_context(); r = (await c2.request.get(U + 'api/studyo/galeri?pid=h')).status; await c2.close()
    bekle(r == 401, f'oturumsuz galeri isteği reddedilir: {r}')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
