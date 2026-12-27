"""Yapay zekâ sağlayıcısı Gemini: sahip anahtar kartından Gemini'yi seçer; durum, asistan sohbeti, fatura (görsel) okuma,
piyasa fiyatı ve fotoğraf bulma Gemini ile çalışır (Google Arama aracı); Anthropic kutusuna Google anahtarı yazılamaz."""
from ortak import *
import json
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("(async()=>{const m={...__x.SET()};delete m.id;m.piyasaOto=false;m.fotoOto=false;await __x.put('settings','main',m);await __x.put('products','h',{name:'Pamuklu havlu',cat:'Ev Tekstili',priceK:25000,unit:'adet'})})()")
    await pg.wait_for_timeout(600)
    L = lambda u, b=None: E("([u,b])=>window.MARIFA_LOCAL.call(u,b).then(JSON.stringify).catch(e=>'HATA '+e.message)", [u, b])
    d = json.loads(await L('/api/ai/durum'))
    bekle(not d.get('ready'), 'anahtar yokken yapay zekâ hazır değil')
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(900); await pg.locator('#aymQ').fill('anahtar'); await pg.wait_for_timeout(400)
    await pg.fill('#akAnt', 'AQ.deneme-google-anahtari'); await pg.click('[data-a=akKaydet]'); await pg.wait_for_timeout(500)
    a = json.loads(await L('/api/anahtar'))
    bekle(not a['anthropicKey'], 'Anthropic kutusuna Google anahtarı yazılamadı')
    await pg.fill('#akAnt', ''); await pg.fill('#akGem', 'test-gemini'); await pg.select_option('#akSag', 'gemini'); await pg.click('[data-a=akKaydet]'); await pg.wait_for_timeout(1200)
    a = json.loads(await L('/api/anahtar'))
    bekle(a['etkin'] == 'gemini' and a['saglayici'] == 'gemini', f'sağlayıcı Gemini: {a.get("etkin")}')
    d = json.loads(await L('/api/ai/durum'))
    bekle(d.get('ready') and 'Gemini' in d.get('model', ''), f'yapay zekâ durumu: {d.get("model")}')
    s = await L('/api/ai/sohbet', {'system': 'Sen mağaza asistanısın.', 'messages': [{'role': 'user', 'content': 'Merhaba'}]})
    bekle('Gemini asistanı' in s, f'asistan sohbeti Gemini ile: {s[:80]}')
    img = await E("(()=>{const c=document.createElement('canvas');c.width=40;c.height=40;return c.toDataURL('image/jpeg').split(',')[1]})()")
    f = await L('/api/ai', {'prompt': 'Faturayı oku', 'images': [{'type': 'image/jpeg', 'data': img}]})
    bekle('"gemini":true' in f, f'fatura/görsel okuma Gemini ile: {f[:80]}')
    p = json.loads(await L('/api/piyasa/ara', {'pid': 'h'}))
    bekle(p.get('n') == 3 and p.get('medyanK') == 31000, f'piyasa fiyatı Gemini + Google Arama: {p.get("n")} satıcı, medyan {p.get("medyanK")}')
    ft = json.loads(await L('/api/foto/ara', {'pid': 'h'}))
    bekle(len(ft.get('adaylar', [])) == 1, f'fotoğraf bulma Gemini ile: {len(ft.get("adaylar", []))} aday')
    log = [json.loads(l) for l in open(os.path.join(E2E_DIR, 'sahte.log')) if '"geminiText"' in l]
    bekle(any(x['ara'] for x in log) and any(x['img'] for x in log) and all(x['model'] == 'gemini-3.5-flash' for x in log), 'istekler: arama aracı, görsel, varsayılan model')
    bekle(not any('"anthropic"' in l for l in open(os.path.join(E2E_DIR, 'sahte.log'))), 'Anthropic’e hiç istek gitmedi')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
