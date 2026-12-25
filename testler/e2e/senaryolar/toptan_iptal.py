"""Toptan & cari ters kayıtlar: kısmi sevk rezervi, toptan satış iptali (stok geri), müşteri çeki → tedarikçiye ciro, alış faturası iptali, hareket iptali (kasa geri)."""
from ortak import *
import json

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    hatalar = []; pg.on('pageerror', lambda e: hatalar.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{const n=new Date().toISOString(),g=n.slice(0,10);
      await __x.put('products','p',{name:'Kadife perdelik',bc:'8691234500002',priceK:30000,whPriceK:22000,unit:'metre',cat:'Perde',kdv:10});
      await __x.put('adj','a0',{pid:'p',qty:10000,why:'açılış',at:n,date:g});
      await __x.put('firms','ted',{name:'Akın Perde',rol:'tedarikci',grup:'yok',aktif:true,at:n});
      await __x.put('firms','mus',{name:'Yıldız Ev Tekstili',rol:'musteri',grup:'bayi',aktif:true,at:n})})()"""); await pg.wait_for_timeout(500)
    st = lambda: E("__x.CARI&&(()=>{let s=0;for(const a of Object.values(__x.S.adj))if(a.pid==='p')s+=a.qty;return s})()")
    bk = lambda f: E(f"(()=>{{const v=c=>Object.entries(__x.S[c]).map(([id,x])=>({{...x,id}}));return JSON.stringify(__x.CARI.bakiye('{f}',{{pur_invoices:v('pur_invoices'),wh_orders:v('wh_orders'),cari_hareket:v('cari_hareket')}}))}})()")
    await pg.goto(U + '#toptan'); await pg.wait_for_timeout(600)
    # Bayi grubunda toptan fiyat: 220,00 × %85 = 187,00 ₺/m
    await E("__x.A.tsYeni({dataset:{id:'mus'}})"); await pg.wait_for_timeout(400)
    await pg.fill('#edAra', '8691234500002'); await pg.press('#edAra', 'Enter'); await pg.wait_for_timeout(200)
    bekle(await E("document.querySelector('[data-ed=unit][data-i=\"0\"]').value") == '187,00', 'bayi grubu fiyatı otomatik: 187,00 ₺/m')
    await pg.fill('[data-ed=qty][data-i="0"]', '40'); await pg.click('#shOk'); await pg.wait_for_timeout(1500)
    wid = await E("Object.keys(__x.S.wh_orders)[0]")
    await E(f"__x.A.tsSevk({{dataset:{{id:'{wid}'}}}})"); await pg.wait_for_timeout(300)
    await pg.fill('#shB input[name^=s_]', '15'); await pg.click('#shOk'); await pg.wait_for_timeout(1500)
    bekle(await E(f"__x.S.wh_orders['{wid}'].durum") == 'kismi_sevk' and await st() == 10000 - 1500, 'kısmi sevk: 15 m düştü, 25 m rezervde')
    await E(f"void __x.A.tsIptal({{dataset:{{id:'{wid}'}}}})"); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1500)
    bekle(await st() == 10000 and await E(f"__x.S.wh_orders['{wid}'].durum") == 'iptal', 'iptal: sevk edilen 15 m stoka geri döndü, rezerv kalktı')
    # Müşteriden çek → tedarikçiye ciro
    await E("""(async()=>{const n=new Date().toISOString();await __x.put('wh_orders','w2',{firmId:'mus',tip:'satis',durum:'faturalandi',totalK:5000000,tarih:n.slice(0,10),lines:[],no:'TS-X',at:n});
      await __x.put('pur_invoices','f1',{firmId:'ted',tip:'alis',durum:'onayli',totalK:8000000,faturaNo:'AK-1',tarih:n.slice(0,10),lines:[{pid:'p',qty:2000,u:'m',unitCostK:15000}],at:n});
      await __x.put('adj','af1',{pid:'p',qty:2000,why:'Alış faturası AK-1',ref:'pi:f1',at:n,date:n.slice(0,10)})})()"""); await pg.wait_for_timeout(500)
    await E("__x.UI.tf='mus'"); await pg.goto(U + '#ozet'); await pg.goto(U + '#toptan'); await pg.wait_for_timeout(500)
    await pg.click('[data-a=tcTahsil]'); await pg.wait_for_timeout(300); await pg.fill('#hrTutar', '30.000'); await pg.click('[data-a=hrYon][data-v=cek]'); await pg.fill('#shB [name=cekNo]', 'MÇ-9'); await pg.click('#shOk'); await pg.wait_for_timeout(1200)
    m = json.loads(await bk('mus')); bekle(m['satisAlacagimizK'] == 5000000 and m['alinanCekK'] == 3000000, 'alınan çek portföyde, alacak henüz düşmedi')
    hid = await E("Object.entries(__x.S.cari_hareket).find(([k,h])=>h.tur==='tahsilat')[0]")
    await E(f"__x.A.cekCiro({{dataset:{{id:'{hid}'}}}})"); await pg.wait_for_timeout(300); await pg.select_option('#shB [name=t]', 'ted'); await pg.click('#shOk'); await pg.wait_for_timeout(1500)
    m = json.loads(await bk('mus')); t = json.loads(await bk('ted'))
    bekle(m['satisAlacagimizK'] == 2000000 and t['alisBorcumuzK'] == 5000000, 'ciro: müşteri alacağı 20.000, tedarikçi borcu 50.000 ₺')
    # Ciro hareketi iptal edilirse çek portföye döner
    cid = await E("Object.entries(__x.S.cari_hareket).find(([k,h])=>h.yontem==='ciro')[0]")
    await E(f"void __x.A.hrIptal({{dataset:{{id:'{cid}'}}}})"); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1200)
    bekle(await E(f"__x.S.cari_hareket['{hid}'].cek.durum") == 'portfoy' and json.loads(await bk('ted'))['alisBorcumuzK'] == 8000000, 'ciro iptali: çek portföye döndü, borç eski haline geldi')
    # Alış faturası iptali → stok geri düşer
    s0 = await st(); await E("void __x.A.purIptal({dataset:{id:'f1'}})"); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1200)
    bekle(await st() == s0 - 2000 and json.loads(await bk('ted'))['alisBorcumuzK'] == 0, 'alış faturası iptali: 20 m stok düştü, borç sıfırlandı')
    # Nakit tahsilat iptali kasayı geri alır
    await E("__x.UI.tf='mus'"); await pg.goto(U + '#ozet'); await pg.goto(U + '#toptan'); await pg.wait_for_timeout(400)
    await pg.click('[data-a=tcTahsil]'); await pg.wait_for_timeout(300); await pg.fill('#hrTutar', '1.000'); await pg.click('#shOk'); await pg.wait_for_timeout(1200)
    nid = await E("Object.entries(__x.S.cari_hareket).find(([k,h])=>h.yontem==='nakit')[0]")
    await E(f"void __x.A.hrIptal({{dataset:{{id:'{nid}'}}}})"); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1200)
    net = await E("Object.values(__x.S.cash).flatMap(c=>c.ent||[]).reduce((s,e)=>s+e.dir*e.amt,0)")
    bekle(net == 0, 'nakit tahsilat ve iptali kasada sıfırlandı')
    bekle(not hatalar, 'sayfa hatası yok ' + str(hatalar))
calistir(senaryo)
