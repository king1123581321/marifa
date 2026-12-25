"""Müşteri sayfaları: QR kayıt formunda anlık denetim, uzaktan imza (yeniden çizim, sabit boyut), imza bağlantısı iptali."""
from ortak import *

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 860})).new_page(); E = pg.evaluate
    await kurulum(pg)
    bt = (await api(pg, '/api/basvuru/yeni', {}))['t']
    cid = await E("Object.keys(__x.S.customers)[0]"); pid = await E("Object.keys(__x.S.products)[0]")
    await E(f"(async()=>{{const d=new Date().toISOString().slice(0,10);await __x.put('orders','MRF-T9',{{type:'inst',cid:'{cid}',lines:[{{pid:'{pid}',name:'X',priceK:100000,qty:1,u:'a'}}],totalK:100000,downK:0,inst:[{{no:1,due:d,amt:100000,paid:0}}],date:d,at:new Date().toISOString(),pays:[]}})}})()"); await pg.wait_for_timeout(600)
    m = await (await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)).new_page()
    await m.goto(U + 'basvuru.html#t=' + bt); await m.wait_for_timeout(1200)
    await m.fill('[name=ad]', 'Ali'); await m.fill('[name=tel]', '0532'); await m.click('#b1'); await m.wait_for_timeout(300)
    bekle(await m.evaluate("document.activeElement.name==='ad'&&/soyad/.test(document.querySelector('#h_ad').textContent)"), 'kayıt formu: hatalı alan altında uyarı, odak ilk hatalı alanda')
    k = await api(pg, '/api/basvuru/imza-yeni', {'oid': 'MRF-T9', 'kind': 'imza', 'metin': 'Sözleşme', 'satirlar': [{'n': 'X', 'q': '1', 't': 100000}]})
    await m.goto(U + 'imza.html#t=' + k['t']); await m.wait_for_timeout(1200)
    await m.locator('#cv').scroll_into_view_if_needed(); bx = await m.locator('#cv').bounding_box()
    for s in range(2):
        await m.mouse.move(bx['x'] + 30, bx['y'] + 40 + s * 50); await m.mouse.down()
        for i in range(1, 20): await m.mouse.move(bx['x'] + 30 + i * 15, bx['y'] + 40 + s * 50 + (i % 4) * 8)
        await m.mouse.up()
    dolu = "(()=>{const c=document.querySelector('#cv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n})()"
    await m.set_viewport_size({'width': 700, 'height': 400}); await m.wait_for_timeout(300)
    bekle(await m.evaluate(dolu) > 0, 'ekran boyutu değişince imza silinmez')
    await m.fill('#ad', 'Ali Veli'); await m.check('#onay'); await m.click('#gonder'); await m.wait_for_timeout(1200)
    ln = await E("Object.values(__x.S.proofs||{}).filter(x=>x.oid==='MRF-T9').map(x=>x.img.length)")
    bekle(len(ln) == 1 and ln[0] < 500000, 'imza kaydedildi, boyut sınırın altında: ' + str(ln))
    k2 = await api(pg, '/api/basvuru/imza-yeni', {'oid': 'MRF-T9', 'kind': 'imza', 'metin': 'm', 'satirlar': []})
    await api(pg, '/api/basvuru/imza-iptal', {'id': k2['id']})
    st = await m.evaluate("t=>fetch('/api/basvuru/ac?t='+t).then(r=>r.status)", k2['t'])
    bekle(st == 410, 'iptal edilen bağlantı müşteriye 410 döner')
calistir(senaryo)
