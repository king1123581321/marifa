"""Bakım/beden/mevsim hatırlatmaları: sunucu kuyruğu KVKK'ya göre üretir → yönetici onaylar → zamanı gelenler WhatsApp şablonuyla (sahte Meta) gider; onaysız/erken olan gitmez; iptal yeniden üretilmez; ayarlar; axe."""
from ortak import *
import json
AXE = open(os.environ['AXE_JS']).read() if os.environ.get('AXE_JS') else ''
async def axe(pg, ad):
    if not AXE: return
    await pg.evaluate(AXE); v = await pg.evaluate("axe.run(document.querySelector('#sheet'),{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
    bekle(not v, f'axe WCAG 2.1 AA ({ad}): ' + (', '.join(v) or '0 ihlal'))
def wa_log():
    try: return [json.loads(l) for l in open(os.path.join(E2E_DIR, 'sahte.log')) if '/messages' in l]
    except FileNotFoundError: return []

async def senaryo(b):
    pg = await (await b.new_context(viewport={'width': 1280, 'height': 900})).new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    r = await api(pg, '/api/online/ayar', {'bildir': {'kisiler': [], 'kanal': 'wa', 'wa': {'token': 'test-wa-token', 'phoneId': '1234567890'}}}); bekle(r.get('ok') is not False, 'WhatsApp (sahte Meta) bağlandı')
    await E("""(async()=>{const g=n=>new Date(Date.now()+3*3600e3-n*864e5).toISOString().slice(0,10),P=__x.put;
      await P('products','n',{name:'Ranforce nevresim',cat:'Nevresim',priceK:100000,unit:'adet'});await P('products','z',{name:'Zıbın 0-3 ay',cat:'Bebe giyim',priceK:20000,unit:'adet'});
      await P('customers','a',{name:'Ayşe Yılmaz',phone:'05551112233',kvkk:{wa:'2026-01-01',mkt:'2026-01-01'}});await P('customers','w',{name:'Veli Kaya',phone:'05552223344',kvkk:{wa:'2026-01-01'}});
      await P('customers','y',{name:'Onaysız Kişi',phone:'05553334455'});
      const O=(id,d,c,p)=>P('orders',id,{date:g(d),at:new Date().toISOString(),type:'cash',cid:c,lines:[{pid:p,name:'x',priceK:100000,qty:1,u:'a'}],totalK:100000});
      await O('o1',5,'a','n');await O('o2',100,'a','z');await O('o3',100,'w','z');await O('o4',2,'y','n');await O('o5',1,'w','n')})()"""); await pg.wait_for_timeout(800)
    await pg.goto(U + '#ayarlar'); await pg.wait_for_timeout(1500)
    bekle(await pg.locator('#htKart').count() == 1, 'Ayarlar’da “Bakım ve yenileme hatırlatmaları” kartı')
    await E("__x.A.htAc()"); await pg.wait_for_timeout(1200); await pg.click('[data-a=htTaraB]'); await pg.wait_for_timeout(1500)
    ids = sorted(json.loads(await E("JSON.stringify(Object.keys(__x.S.care_reminders))")))
    bekle(ids == ['b_o1', 'b_o5', 'z_o2'], f'KVKK’ya uygun kuyruk: bakım (WA onayı) + beden (WA+pazarlama); onaysızlar yok: {ids}')
    docs = await E("JSON.stringify(__x.S.care_reminders)")
    bekle('5551112233' not in docs and '5552223344' not in docs, 'kuyruk belgelerinde telefon numarası yok')
    bekle(await E("Object.values(__x.S.care_reminders).every(r=>r.durum==='bekliyor'&&!/\\n/.test(r.metin))"), 'hepsi onay bekliyor; metinler tek satır')
    await axe(pg, 'hatırlatma kuyruğu')
    bekle(len(wa_log()) == 0, 'onaysız hiçbir mesaj gitmedi')
    await pg.fill('[data-htm=b_o1]', 'Merhaba Ayşe, nevresiminizi ilk yıkamada 30 derecede yıkayın.'); await pg.click('[data-a=htOnayla][data-id=b_o1]'); await pg.wait_for_timeout(600)
    bekle(await E("__x.S.care_reminders.b_o1.durum") == 'onaylandi' and 'ilk yıkamada 30' in await E("__x.S.care_reminders.b_o1.metin"), 'tek kayıt onaylandı, düzenlenen metin kaydedildi')
    await pg.click('[data-a=htHepsi]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(1000)
    bekle(await E("Object.values(__x.S.care_reminders).every(r=>r.durum==='onaylandi')"), 'uygun olanların tümü onaylandı')
    await E("__x.A.htSek({dataset:{k:'onaylandi'}})"); await pg.wait_for_timeout(300)
    btn = await E("document.querySelector('[data-a=htGonder]')?.textContent||''"); bekle('(2)' in btn, f'yalnızca zamanı gelen 2 kayıt gönderilebilir: {btn}')
    await pg.click('[data-a=htGonder]'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(2500)
    st = json.loads(await E("JSON.stringify(Object.fromEntries(Object.entries(__x.S.care_reminders).map(([k,v])=>[k,[v.durum,v.kanal||'']])))"))
    bekle(st == {'b_o1': ['gonderildi', 'wa'], 'z_o2': ['gonderildi', 'wa'], 'b_o5': ['onaylandi', '']}, f'zamanı gelenler WhatsApp ile gitti, erken olan bekliyor: {st}')
    L = wa_log(); bekle(len(L) == 2, f'Meta’ya 2 istek ({len(L)})')
    bd = [json.loads(x['body']) for x in L]
    bekle(all(x['template']['name'] == 'marifa_bakim_hatirlatma' for x in bd), 'WhatsApp şablonu: marifa_bakim_hatirlatma')
    bekle(sorted(x['to'] for x in bd) == ['905551112233', '905551112233'], 'yalnızca onaylı müşteriye (Ayşe) gitti')
    bekle(all('\n' not in x['template']['components'][0]['parameters'][0]['text'] for x in bd), 'şablon parametresinde satır sonu yok')
    # İptal edilen yeniden üretilmez
    await pg.click('[data-a=htIptal][data-id=b_o5]'); await pg.wait_for_timeout(500); await pg.click('[data-a=htTaraB]'); await pg.wait_for_timeout(1200)
    bekle(await E("__x.S.care_reminders.b_o5.durum") == 'iptal' and await E("Object.keys(__x.S.care_reminders).length") == 3, 'iptal edilen kayıt yeniden taramada geri gelmez')
    # KVKK onayı geri çekilirse gönderim anında da durur
    await E("(async()=>{const c=JSON.parse(JSON.stringify(__x.S.customers.a));delete c.id;c.kvkk={wa:'2026-01-01'};await __x.put('customers','a',c);await __x.put('care_reminders','t1',{cid:'a',tur:'beden',pids:['z'],planlanan:'2026-01-01',durum:'onaylandi',metin:'deneme',pazarlama:true,at:new Date().toISOString(),kaynak:'otomatik'})})()"); await pg.wait_for_timeout(700)
    r = await api(pg, '/api/bakim/gonder', {'ids': ['t1']}); bekle(r.get('gonderilen') == 0 and r['atlanan'][0]['neden'].startswith('pazarlama'), f'pazarlama onayı geri çekilen müşteriye gönderilmedi ({r.get("atlanan")})')
    # Ayarlar
    await E("__x.A.htAyar()"); await pg.wait_for_timeout(400); await axe(pg, 'hatırlatma ayarları')
    await pg.check('#shB [name=oto]'); await pg.fill('#shB [name=b_gun]', '4'); await pg.click('#shOk'); await pg.wait_for_timeout(300); await pg.click('#dlgOk'); await pg.wait_for_timeout(900)
    a = json.loads(await E("JSON.stringify(__x.SET().bakim)")); bekle(a['otoGonder'] is True and a['bakim']['gun'] == 4, 'ayarlar kaydedildi (otomatik gönderim onay sorusuyla açıldı)')
    d = await api(pg, '/api/bakim/durum'); bekle(d.get('wa') is True and d.get('otoGonder') is True, 'sunucu durumu: WhatsApp hazır, otomatik açık')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
