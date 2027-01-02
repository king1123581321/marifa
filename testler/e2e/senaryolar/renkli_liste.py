"""Renkli A4 fiyat listesi (logolu) ve kategorileri otomatik ayırma."""
from ortak import *
import base64, os as _o
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 1366, 'height': 900}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=True)
    # deneme ürünleri: iki markalı alez, bir markasız alez
    await E("""(async()=>{const P=__x.put;await P('products','alz1',{name:'Sıvı geçirmez alez 160x200',priceK:64990,marka:'Özdilek',bc:'8690000000012',stock:0});
      await P('products','alz2',{name:'Fitted alez 90x190',priceK:34900,marka:'Özdilek'});await P('products','alz3',{name:'Bambu alez çift kişilik',priceK:89900});
      await P('products','ka1',{name:'Porselen yemek takımı 24 parça',priceK:250000,cat:''})})()""")
    await pg.wait_for_timeout(800)
    bekle(await E("__x.S.products.alz1.cat") == 'Alez' and await E("__x.S.products.ka1.cat") == 'Züccaciye', 'yeni ürünün kategorisi kendiliğinden yazıldı')
    bekle(await E("__x.kaOner({name:'Ranforce nevresim takımı çift'}).c") == 'Nevresim Takımı', 'nevresim önerisi')
    # mağaza/marka logoları
    from PIL import Image, ImageDraw
    im = Image.new('RGBA', (500, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.rectangle((20, 40, 480, 120), fill=(140, 30, 40, 255))
    lp = _o.path.join(E2E_DIR, 'lg.png'); im.save(lp)
    await pg.goto(U + '#renkliliste'); await pg.wait_for_timeout(1200)
    bekle(await pg.locator('#flrBaslik').is_hidden() and await pg.locator('[data-a=flrYaz]').is_visible(), 'az kullanılan ayarlar kapalı, Yazdır görünür')
    await E("document.querySelectorAll('details.flrD').forEach(d=>d.open=true)"); await pg.wait_for_timeout(200)
    async with pg.expect_file_chooser() as fc: await pg.click('[data-a=flrMLogo]')
    await (await fc.value).set_files(lp); await pg.wait_for_timeout(1500)
    bekle(await E("!!__x.S.media['magaza-logo']"), 'mağaza logosu yüklendi')
    bekle(await E("document.querySelectorAll('details.flrD[open]').length") == 4, 'açık bölümler yenilemede açık kaldı')
    await pg.fill('#flrQ', 'alez'); await pg.wait_for_timeout(1500)
    bekle('3 ürün' in await pg.locator('#flrSay').inner_text(), 'alez araması 3 ürün buldu')
    bekle(await pg.locator('#flrOn img').count() == 1, 'önizleme çizildi')
    await pg.fill('#flrInd', '10'); await pg.wait_for_timeout(300)
    bekle(await E("__x.flr.ind(64990)") == 58400, 'indirim kuruşta, tam liraya yuvarlandı (649,90 → 584)')
    # sayfa görüntüsü ve PDF
    cv = await E("(async()=>{__x.flr.set({q:'alez',ind:10,qr:'https://ornek.com',grup:true,foto:true,bc:true});const s=await __x.flr.ciz(__x.flr.urun());return [s.length,s[0].toDataURL('image/png')]})()")
    kirmizi = await E("(async()=>{const s=await __x.flr.ciz(__x.flr.urun());const d=s[0].getContext('2d').getImageData(96,82,380,150).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>120&&d[i+1]<60&&d[i+2]<70)n++;return n})()")
    bekle(kirmizi == 0, f'sayfa başında markasız ürün logosu değil mağaza adı var ({kirmizi})')
    open('/tmp/flr_s1.png', 'wb').write(base64.b64decode(cv[1].split(',')[1])); bekle(cv[0] == 1, 'tek sayfa')
    for boy, beklenen in [('a4', [210, 297]), ('a4y', [297, 210]), ('a5', [148, 210]), ('a4x2', [297, 210]), ('a4x2k', [297, 210]), ('a3', [297, 420]), ('a4d2', [210, 297]), ('a4d2k', [210, 297]), ('a4s2', [210, 297])]:
        r = await E(f"(async()=>{{__x.flr.set({{q:'alez',boy:'{boy}',foto:true,ind:10,bc:true,qr:'https://ornek.com'}});const s=await __x.flr.ciz(__x.flr.urun());const k=__x.flr.kagit(s);const ab=await __x.flr.pdf(s);return [k.length,k[0].w,k[0].h,k[0].cv.width,k[0].cv.height,ab.byteLength,k[0].cv.toDataURL('image/jpeg',.7)]}})()")
        bekle([r[1], r[2]] == beklenen and r[5] > 5000, f'{boy}: kâğıt {r[1]}×{r[2]} mm, {r[0]} sayfa, tuval {r[3]}×{r[4]}, PDF {r[5]//1024} KB')
        if boy in ('a4x2k', 'a4y', 'a5', 'a4d2k'): open(f'/tmp/flr_{boy}.jpg', 'wb').write(base64.b64decode(r[6].split(',')[1]))
    await E("__x.flr.set({q:'alez',boy:'a4'})")
    cok = await E("(async()=>{const P=__x.put;for(let i=0;i<30;i++)await P('products','ax'+i,{name:'Deneme alez '+i,priceK:10000+i*100});__x.flr.set({q:'alez',foto:false});return (await __x.flr.ciz(__x.flr.urun())).length})()")
    bekle(cok >= 2, f'çok ürün birden çok sayfa ({cok})')
    r = await E("(async()=>{__x.flr.set({q:'alez',boy:'a4s2',foto:true,grup:true});const s=await __x.flr.ciz(__x.flr.urun());const k=__x.flr.kagit(s);return [s.length,k.length,k[0].cv.toDataURL('image/jpeg',.7)]})()")
    bekle(r[1] == (r[0] + 1) // 2 and r[0] >= 2, f'2 sütun: {r[0]} sütun {r[1]} A4 sayfaya devam ederek dizildi')
    open('/tmp/flr_a4s2.jpg', 'wb').write(base64.b64decode(r[2].split(',')[1]))
    await E("__x.flr.set({q:'alez',boy:'a4'})")
    # fotoğrafsız satırda boş kutu yok, barkod hiçbir düzende kısaltılmaz
    await E("""(async()=>{const P=__x.put,N=[['MSN MİCROSOFT YORGAN TK','Maisonette'],['MSN YORGAN 155X215 BAMBU CLASSI','Maisonette'],['MSN YORGAN 195X215 PMK CLASIC 950 GR','Maisonette'],['MSN BAMBU YORGAN TK 155X215','Maisonette'],['MSN PAMUK YORGAN ÇK 195X215','Maisonette'],['ÖZDİLEK YORGAN RANFORCE TK','Özdilek'],['ÖZDİLEK YÜN YORGAN ÇK','Özdilek']];
      for(let i=0;i<N.length;i++)await P('products','yg'+i,{name:N[i][0],marka:N[i][1],priceK:91000+i*50000,bc:'869996500012'+i,color:i==3?'Beyaz':'',size:i==3?'155x215':''})})()""")
    CIZ = """(async o=>{__x.flr.set({q:'yorgan',grup:true,foto:true,bc:true,tur:['p'],ind:0,...o});const T=CanvasRenderingContext2D.prototype,ft=T.fillText,fr=T.fillRect,y=[];let kutu=0;T.fillText=function(t,...a){y.push(String(t));return ft.call(this,t,...a)};T.fillRect=function(...a){if(String(this.fillStyle).toLowerCase()==='#efe8da')kutu++;return fr.apply(this,a)};
      try{const ps=__x.flr.urun(),s=await __x.flr.ciz(ps),k=__x.flr.kagit(s);return {eksik:ps.filter(p=>p.bc&&!y.some(t=>t.endsWith(p.bc))).map(p=>p.bc),kisa:y.filter(t=>t.includes('…')),kutu,yazi:y,bas:y.includes('PEŞİN SATIŞ FİYATI'),img:k[0].cv.toDataURL('image/png')}}finally{T.fillText=ft;T.fillRect=fr}})"""
    for boy in ['a4', 'a4y', 'a5', 'a4d2', 'a4s2', 'a3']:
        r = await E(f"{CIZ}({{boy:'{boy}'}})"); bekle(not r['eksik'] and r['kutu'] == 0 and r['bas'], f"{boy}: barkodlar tam, boş kutu yok; kısalan: {r['kisa']}")
        open(f'{E2E_DIR}/yorgan_{boy}.png', 'wb').write(base64.b64decode(r['img'].split(',')[1]))
    await E("(async()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.fillStyle='#3a7';x.fillRect(0,0,200,200);for(const i of [1,3])await __x.put('photos','yg'+i,{img:c.toDataURL('image/jpeg')})})()"); await pg.wait_for_timeout(500)
    r = await E(f"{CIZ}({{boy:'a4s2'}})"); bekle(not r['eksik'] and r['kutu'] == 0 and not any('MSN' in k for k in r['kisa']), f"fotoğraflı ve fotoğrafsız karışık: barkodlar tam; kısalan: {r['kisa']}")
    open(f'{E2E_DIR}/yorgan_foto.png', 'wb').write(base64.b64decode(r['img'].split(',')[1]))
    for t in ("['p','w']", "['p','w','s']"):
        r = await E(f"{CIZ}({{boy:'a4s2',tur:{t}}})"); bekle(not r['eksik'], f'{t} sütunlarında barkodlar tam: {r["eksik"]}')
    # Instagram simgesi (deneme görseli) hesap adının yanında
    r = await E(f"{CIZ}({{boy:'a4',igAd:'marifa_deneme'}})"); y0 = r['yazi']; bekle(any('Instagram @marifa_deneme' in t for t in y0), 'simge yokken yazıyla')
    ip = _o.path.join(E2E_DIR, 'ig.png'); Image.new('RGBA', (200, 200), (20, 90, 200, 255)).save(ip)
    await pg.goto(U + '#yeniurunler'); await pg.wait_for_timeout(500); await pg.goto(U + '#renkliliste'); await pg.wait_for_timeout(1000)
    async with pg.expect_file_chooser() as fc: await pg.click('[data-a=flrILogo]')
    await (await fc.value).set_files(ip); await pg.wait_for_timeout(1500)
    await E("__x.put('settings','main',{...__x.S.settings.main,phone:'0532 111 22 33',kayitQr:'https://ornek.com/basvuru.html#k=abc'})"); await pg.wait_for_timeout(400)
    for boy in ['a4', 'a5', 'a4s2', 'a4d2']:
        r = await E(f"{CIZ}({{boy:'{boy}',igAd:'marifa_deneme'}})"); bekle('@marifa_deneme' in r['yazi'] and not any('Instagram @' in t for t in r['yazi']), f'{boy}: simge + tam hesap adı')
        open(f'{E2E_DIR}/ig_{boy}.png', 'wb').write(base64.b64decode(r['img'].split(',')[1]))
    await E("__x.flr.set({q:'alez',boy:'a4',tur:['p']})")
    await pg.goto(U + '#renkliliste'); await pg.wait_for_timeout(1000)
    # kategori ekranı
    await E("__x.put('products','kx1',{name:'Pamuklu havlu 50x90',priceK:12000,cat:'Diğer'})"); await pg.wait_for_timeout(300)
    await pg.goto(U + '#kategoriayir'); await pg.wait_for_timeout(1200)
    bekle(await pg.locator('[data-ka-sec="kx1"]').count() == 1, 'Diğer kategorideki havlu önerildi')
    await pg.click('[data-a=kaUygula]'); await pg.click('#dlgOk'); await pg.wait_for_timeout(800)
    bekle(await E("__x.S.products.kx1.cat") == 'Havlu', 'kategori uygulandı')
    await pg.click('details summary'); await pg.fill('#kaK', 'bambu'); await pg.fill('#kaC', 'Bambu Ürünler'); await pg.click('[data-a=kaKuralEkle]'); await pg.wait_for_timeout(600)
    bekle(await E("__x.kaOner({name:'Bambu alez çift kişilik'}).c") == 'Bambu Ürünler', 'kendi kuralı sözlükten önce uygulanır')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs))
    await ctx.close()
calistir(senaryo)
