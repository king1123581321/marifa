"""Online mağaza 2.0 + piyasa fiyatı: ürün siteye çıkar (metin, kısa adres, site fiyatı) → site listeler (metre ürün, güvenlik stoğu) → SEO sayfaları →
müşteri "Ayırt, mağazadan al" (KVKK zorunlu) → stok ayrılır, müşteri kaydı açılır → kodla sepete gelir → satış → teslim; süre dolumu; piyasa araştırması → tek tuşla fiyat; axe."""
from ortak import *
import json, re
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad, sec='#sheet'):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate("s=>axe.run(document.querySelector(s),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))", sec)
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))
def ai_log():
    try: return [json.loads(l) for l in open(os.path.join(E2E_DIR, 'sahte.log')) if '"anthropic"' in l]
    except FileNotFoundError: return []

async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{const P=__x.put,t=new Date().toISOString();
      await P('products','h',{name:'Pamuklu havlu 50x90',cat:'Banyo',color:'Beyaz',bc:'8690000000101',priceK:25000,unit:'adet'});
      await P('products','k',{name:'Keten perdelik kumaş',cat:'Kumaş',priceK:30000,unit:'metre'});
      await P('costs','h',{costK:9137});
      await P('adj','a1',{pid:'h',qty:10,t:'in',at:t});await P('adj','a2',{pid:'k',qty:2000,t:'in',at:t});
      const m={...__x.SET()};delete m.id;m.siteAyar={ayirtAcik:true,ayirtSaat:48,kaporaYuzde:0,guvenlikStok:1};m.piyasaOto=false;m.fotoOto=false;await P('settings','main',m)})()"""); await pg.wait_for_timeout(800)
    r = await api(pg, '/api/online/ayar', {'site': {'acik': True, 'satici': {'unvan': 'Asyağmur Test', 'adres': 'Arnavutköy / İstanbul', 'tel': '02120000000', 'eposta': 'info@ornek.com'}}}); bekle(not str(r).startswith('HATA'), f'site açıldı: {str(r)[:80]}')

    # 1) Ürün sayfası: metin + yayınla + site fiyatı
    await E("__x.A.webTek({dataset:{id:'h'}})"); await pg.wait_for_timeout(500)
    bekle(await pg.locator('#shB [name=web]').count() == 1 and await pg.locator('#shB [name=wf]').count() == 1, 'sahip: yayınla ve site fiyatı alanları var')
    await axe(pg, 'site sayfası formu')
    await pg.fill('#shB [name=baslik]', 'Pamuklu Havlu 50×90 – Beyaz'); await pg.fill('#shB [name=aciklama]', 'Yumuşak dokulu, %100 pamuk havlu.\nGünlük kullanım için.')
    await pg.fill('#shB [name=ozellik]', '%100 pamuk\n500 gr/m²'); await pg.fill('#shB [name=wf]', '240'); await pg.check('#shB [name=web]'); await pg.click('#shOk'); await pg.wait_for_timeout(800)
    h = json.loads(await E("JSON.stringify(__x.S.products.h)"))
    bekle(h.get('web') is True and h['webBilgi']['durum'] == 'yayinda' and h['webBilgi']['slug'] == 'pamuklu-havlu-50-90-beyaz' and h.get('webPriceK') == 24000, f"yayında, kısa adres ve site fiyatı kuruş: {h.get('webBilgi',{}).get('slug')} {h.get('webPriceK')}")
    await E("(async()=>{const x={...__x.S.products.k};delete x.id;x.web=true;x.webBilgi={durum:'yayinda',baslik:'Keten Perdelik',slug:'keten-perdelik'};await __x.put('products','k',x)})()"); await pg.wait_for_timeout(600)

    # 2) Site
    sp = await ctx.new_page(); await sp.goto(U + 'site.html'); await sp.wait_for_selector('.card'); await sp.wait_for_timeout(500)
    u = json.loads(await sp.evaluate("fetch('/api/site/urunler').then(r=>r.text())"))['urunler']; d = {x['id']: x for x in u}
    bekle(d['h']['p'] == 24000 and d['h']['n'].startswith('Pamuklu Havlu') and d['h']['stok'] == 9 and d['h']['oz'] == ['%100 pamuk', '500 gr/m²'], f"site: site fiyatı, başlık, özellik, güvenlik stoğu düşülmüş (9): {d['h']['stok']}")
    bekle(d['k']['u'] == 'm' and d['k']['stok'] == 1900, f"metre ürün sitede (cm, 1 m güvenlik): {d['k'].get('stok')}")
    bekle('costK' not in json.dumps(u) and '9137' not in json.dumps(u), 'sitede maliyet yok')
    t = await sp.evaluate("fetch('/urun/pamuklu-havlu-50-90-beyaz').then(r=>r.text())")
    bekle('application/ld+json' in t and '"price":"240.00"' in t and 'rel="canonical"' in t and 'InStock' in t, 'ürün sayfası: JSON-LD (fiyat, stok) ve canonical')
    sm = await sp.evaluate("fetch('/sitemap.xml').then(r=>r.text())"); rb = await sp.evaluate("fetch('/robots.txt').then(r=>r.text())")
    bekle('/urun/pamuklu-havlu-50-90-beyaz' in sm and '/urun/keten-perdelik' in sm and 'Disallow: /api/' in rb, 'site haritası ve robots.txt')

    # 3) Ayırt: 2 havlu + 2,5 m kumaş
    await sp.click('[data-x=ekle][data-id=h]'); await sp.wait_for_timeout(200); await sp.click('.pn [data-x=ekle][data-id=h]'); await sp.wait_for_timeout(200)
    await sp.click('[data-x=kapat]'); await sp.click('.card [data-x=urun][data-id=k].btn'); await sp.wait_for_timeout(300)
    bekle(await sp.locator('#mq option').count() > 30, 'metre seçimi 0,5 m adımlarla')
    await sp.select_option('#mq', '250'); await sp.click('.pn [data-x=ekle]'); await sp.wait_for_timeout(300)
    tx = await sp.locator('.pn').inner_text(); bekle('2,5 m' in tx and '750,00' in tx and '1.230,00' in tx, f'sepette 2,5 m ve 750 TL satır: {tx[:160]!r}')
    await sp.click('[data-x=ayirt]'); await sp.wait_for_timeout(300)
    await sp.fill('#af [name=ad]', 'Ayşe'); await sp.fill('#af [name=soyad]', 'Demir'); await sp.fill('#af [name=tel]', '0532 123 45 67')
    await sp.click('#af [type=submit]'); await sp.wait_for_timeout(600)
    bekle('KVKK' in await sp.locator('.err').inner_text(), 'KVKK onayı zorunlu')
    await axe(sp, 'ayırtma formu', '.pn')
    await sp.check('#af [name=kvkk]'); await sp.check('#af [name=wa]'); await sp.click('#af [type=submit]'); await sp.wait_for_timeout(1500)
    no = (re.search(r'#ayirt=(AY-\d{4}-\d{4})', sp.url) or [None, ''])[1]
    bekle(bool(no) and no in await sp.locator('.okb').inner_text(), f'ayırtma kodu gösterildi: {no}')
    bekle(await sp.evaluate("localStorage.getItem('marifa.sepet')") == '{}', 'sepet temizlendi')

    # 4) MARİFA: kayıt, müşteri, stok rezervi
    await pg.wait_for_timeout(2500)
    o = json.loads(await E(f"JSON.stringify(Object.values(__x.S.online).find(d=>d.no==='{no}')||null)"))
    bekle(o and o['tip'] == 'ayirt' and o['durum'] == 'yeni' and o['tutarK'] == 123000 and [(l['q'], l['u']) for l in o['satirlar']] == [(2, 'a'), (250, 'm')], f"ayırtma kaydı (2×240 + 2,5×300 = 1.230 TL): {o and o['tutarK']}")
    c = json.loads(await E(f"JSON.stringify(__x.S.customers['{o['cid']}']||null)"))
    bekle(c and c['phone'] == '05321234567' and c['kvkk']['proc'] and c['kvkk']['wa'] and not c['kvkk'].get('mkt'), 'müşteri açıldı; aydınlatma + WA onayı kayıtlı, pazarlama yok')
    st = json.loads(await E("JSON.stringify(__x.calc().st)")); bekle(st['h'] == 8 and st['k'] == 1750, f"stok ayrıldı: havlu {st['h']}, kumaş {st['k']} cm")
    u2 = {x['id']: x for x in json.loads(await sp.evaluate("fetch('/api/site/urunler').then(r=>r.text())"))['urunler']}; bekle(u2['h']['stok'] == 7, 'site stoğu da düştü (7)')
    bekle(await E(f"__x.S.online['{o['id']}'] && !(Object.values(__x.S.online).filter(d=>d.tip!=='ayirt'&&d.durum==='yeni').length)"), 'kargo bekleyenlerde değil')
    await E(f"__x.A.ayHazir({{dataset:{{id:'{o['id']}'}}}})"); await pg.wait_for_timeout(1200)
    bekle(await E(f"__x.S.online['{o['id']}'].durum") == 'hazir', 'hazır işaretlendi')

    # 5) Sipariş ekranından kodla satışa al → satış → teslim
    await pg.goto(U + '#teklif'); await pg.wait_for_timeout(800)
    bekle(await pg.locator('#ayKodIn').count() == 1, 'Sipariş ekranında ayırtma kodu alanı')
    await pg.fill('#ayKodIn', no.lower()); await pg.click('[data-a=ayKod]'); await pg.wait_for_timeout(800)
    cart = json.loads(await E("JSON.stringify(__x.UI.cart)"))
    bekle(len(cart) == 2 and cart[0]['priceK'] == 24000 and cart[1]['qty'] == 250 and cart[1]['u'] == 'm' and await E("__x.UI.cid") == o['cid'], f'sepet ayırtmadaki fiyatlarla, müşteri seçili: {cart} {await E("__x.UI.cid")}')
    bekle(json.loads(await E("JSON.stringify(__x.calc().st)"))['h'] == 10, 'satıştaki ayırtma rezervden düşülmez (çifte sayım yok)')
    await E("__x.A.sell()"); await pg.wait_for_timeout(2500)
    o2 = json.loads(await E(f"JSON.stringify(__x.S.online['{o['id']}'])"))
    bekle(o2['durum'] == 'teslim' and o2.get('oid'), f"satış sonrası teslim edildi: {o2['durum']}")
    sat = json.loads(await E(f"JSON.stringify(__x.S.orders['{o2.get('oid')}']||null)")); bekle(sat and sat.get('ayirt') == no and sat['totalK'] == 123000, f"satış kaydı ayırtma koduyla, 1.230 TL: {sat and (sat.get('ayirt'), sat.get('totalK'))}")
    st = json.loads(await E("JSON.stringify(__x.calc().st)")); bekle(st['h'] == 8 and st['k'] == 1750, 'stok satıştan düştü, rezerv kalktı')

    # 6) İkinci ayırtma, adım denetimi, süre taraması
    r = await sp.evaluate("""fetch('/api/site/ayirt',{method:'POST',headers:{'Content-Type':'application/json','X-MRF':'1'},body:JSON.stringify({sepet:[{id:'h',q:1}],musteri:{ad:'Ali',soyad:'Kaya',tel:'05339998877'},onay:{kvkk:true}})}).then(r=>r.json())""")
    bekle(r.get('no'), f"ikinci ayırtma: {r.get('no')}")
    await pg.wait_for_timeout(1500); oid = await E(f"Object.values(__x.S.online).find(d=>d.no==='{r.get('no')}')?.id")
    bekle(json.loads(await E("JSON.stringify(__x.calc().st)"))['h'] == 7, 'rezerv: 7')
    ok = await sp.evaluate("fetch('/api/site/ayirt',{method:'POST',headers:{'Content-Type':'application/json','X-MRF':'1'},body:JSON.stringify({sepet:[{id:'k',q:120}],musteri:{ad:'A',soyad:'B',tel:'05330000000'},onay:{kvkk:true}})}).then(r=>r.status)")
    bekle(ok == 409, f'metre 0,5 m adım dışı reddedildi: {ok}')
    await api(pg, '/api/online/ayirt-tara', {}); bekle(await E(f"__x.S.online['{oid}'].durum") == 'yeni', 'süresi dolmayan dokunulmadı')

    # 7) Piyasa fiyatı (yalnızca sahip)
    await E("__x.A.pzAc({dataset:{id:'h'}})"); await pg.wait_for_timeout(400)
    await pg.click('[data-a=pzBul]'); await pg.wait_for_timeout(3000)
    z = json.loads(await E("JSON.stringify(__x.S.piyasa.h||null)"))
    bekle(z and z['n'] == 3 and z['medyanK'] == 28900 and z['atilan'] == 1, f"piyasa: 3 satıcı, medyan 289 TL, aykırı atıldı: {z and (z['n'], z['medyanK'])}")
    lg = ai_log(); bekle(lg and lg[-1]['tools'] == ['web_search_20250305'] and '9137' not in lg[-1]['istem'] and 'Pamuklu' in lg[-1]['istem'], 'web_search istendi; istemde maliyet yok')
    await axe(pg, 'piyasa fiyatı')
    await pg.click('[data-a=pzCek][data-k="28900"]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1200)
    h = json.loads(await E("JSON.stringify(__x.S.products.h)"))
    bekle(h['priceK'] == 28900 and h['webPriceK'] == 28900, f"tek tuşla mağaza + site fiyatı 289 TL: {h['priceK']} {h.get('webPriceK')}")
    u3 = {x['id']: x for x in json.loads(await sp.evaluate("fetch('/api/site/urunler').then(r=>r.text())"))['urunler']}; bekle(u3['h']['p'] == 28900, 'site fiyatı anında güncel')
    bekle(await E("Object.values(__x.S.pricelog).some(l=>l.type==='piyasa'&&l.prev.h===25000&&l.next.h===28900)"), 'fiyat geçmişine yazıldı (geri alınabilir)')
    await pg.click('[data-a=pzGeri]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1000)
    h = json.loads(await E("JSON.stringify(__x.S.products.h)")); bekle(h['priceK'] == 25000 and h['webPriceK'] == 24000, 'geri alındı (mağaza 250, site 240)')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))

calistir(senaryo)
