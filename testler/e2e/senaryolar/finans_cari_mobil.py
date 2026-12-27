"""Telefonda Finans: sekme yazıları üst üste binmez (yatay kaydırma); Toptancı cari, Toptan ve cari'deki alış faturalarını borç olarak gösterir."""
from ortak import *
import json
async def senaryo(b):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); E = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await kurulum(pg, ornek=False)
    await E("""(async()=>{await __x.put('firms','f1',{name:'Deneme Tekstil',rol:'tedarikci',aktif:true});
      await __x.put('pur_invoices','p1',{firmId:'f1',tip:'alis',faturaNo:'X-1',tarih:'2026-12-24',kdvDahil:false,subK:45885250,discK:0,kdvK:0,totalK:45885250,durum:'onayli',lines:[]});
      await __x.put('invoices','i1',{sup:'Deneme Tekstil',no:'X-1',date:'2026-12-24',net:45885250,gross:45885250,n:1})})()"""); await pg.wait_for_timeout(600)
    await pg.goto(U + '#finans'); await pg.wait_for_timeout(1000)
    await E("__x.UI.seg.fin='cari'"); await pg.goto(U + '#satis'); await pg.goto(U + '#finans'); await pg.wait_for_timeout(1000)
    sik = await E("[...document.querySelectorAll('.seg button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)")
    bekle(not sik, f'sekme yazıları sığıyor (üst üste binmiyor): {sik}')
    t = await pg.locator('main, #app, body').first.inner_text()
    bekle('458.852,50' in t and 'Borç yok' not in t, 'Toptancı cari: Deneme Tekstil borcu 458.852,50 ₺ görünüyor')
    await E("void __x.A.more()"); await pg.wait_for_timeout(400)
    sira = await E("[...document.querySelectorAll('#shB .list a')].map(a=>a.getAttribute('href'))")
    bekle('#toptan' in sira and sira.index('#toptan') == sira.index('#finans') + 1, f"Daha menüsünde Toptan ve cari, Finans'ın altında: {sira}")
    await pg.click('#shB a[href="#toptan"]'); await pg.wait_for_timeout(800); bekle('toptan' in pg.url, 'menüden Toptan ve cari açıldı')
    await pg.wait_for_timeout(800)
    cip = await E("[...document.querySelectorAll('.uxCip,.seg button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)")
    bekle(not cip, f'Toptan ve cari: filtre düğmeleri üst üste binmiyor: {cip}')
    k = await E("[...document.querySelectorAll('.uxKpi')].map(x=>[x.querySelector('.b').textContent,x.querySelector('.d').textContent])")
    bekle(k and all('₺' in d and '₺' not in b for b, d in k), f'kartlarda başlık küçük, tutar büyük: {k[:2]}')
    bekle(not errs, 'sayfa hatası yok: ' + '; '.join(errs[:3]))
calistir(senaryo)
