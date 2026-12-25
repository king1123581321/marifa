"""Erişilebilirlik: 15 ekran × (açık tema masaüstü, koyu tema telefon) axe-core WCAG 2.1 AA denetimi ve yatay taşma kontrolü.
axe-core yolu: AXE_JS ortam değişkeni (yoksa senaryo atlanır)."""
from ortak import *
ROTA = ['ozet', 'satis', 'musteriler', 'vade', 'urunler', 'perde', 'katalog', 'ceyiz', 'kasa', 'vitrin', 'etiket', 'atolye', 'finans', 'online', 'ayarlar']

async def senaryo(b):
    yol = os.environ.get('AXE_JS')
    if not yol or not os.path.exists(yol): print('  - AXE_JS yok, atlandı'); return
    AXE = open(yol).read(); ilk = True
    for tema, vp in [('acik', {'width': 1280, 'height': 860}), ('koyu', {'width': 390, 'height': 844})]:
        c = await b.new_context(viewport=vp, bypass_csp=True, color_scheme='dark' if tema == 'koyu' else 'light'); pg = await c.new_page()
        await kurulum(pg, ornek=ilk); ilk = False
        for r in ROTA:
            await pg.goto(U + '#' + r); await pg.wait_for_timeout(700)
            ov = await pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
            await pg.evaluate(AXE); v = await pg.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+'×'+v.nodes.length))")
            bekle(not v and ov <= 2, f'{tema}:{r} ' + (', '.join(v) if v else 'ihlal yok') + (f' · taşma {ov}px' if ov > 2 else ''))
        await c.close()
calistir(senaryo)
