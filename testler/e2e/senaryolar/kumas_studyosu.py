"""Kumaş stüdyosu: 4 adımlı akış, önce/sonra kaydırıcısı, geri al."""
import zlib, struct
from ortak import *

def png(w=400, h=300):
    """Bağımlılıksız deneme görseli: gri zemin üzerinde çizgili bordo kumaş."""
    satir = []
    for y in range(h):
        r = bytearray([0])
        for x in range(w):
            ic = 75 <= x < 325 and 50 <= y < 250
            r += bytes((170, 80, 90) if ic and (x // 10) % 2 else (150, 60, 70) if ic else (200, 200, 190))
        satir.append(bytes(r))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(b''.join(satir))) + ch(b'IEND', b'')
async def senaryo(b):
    pg=await (await b.new_context(viewport={'width':1280,'height':900})).new_page();E=pg.evaluate;errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    await kurulum(pg,ornek=False)
    await E("__x.put('products','pm',{name:'Kadife',bc:'8691234500002',priceK:30000,unit:'metre',cat:'Perde',vno:'V2'})");await pg.wait_for_timeout(400)
    await pg.goto(U+'#urunler');await pg.wait_for_timeout(600);await pg.keyboard.press('Escape')
    await pg.locator('[data-a=prod][data-id=pm]').first.click();await pg.wait_for_timeout(600)
    async with pg.expect_file_chooser() as fc: await E("__x.A.fabPhoto({dataset:{id:'pm'}})")
    await (await fc.value).set_files({'name': 'kumas.png', 'mimeType': 'image/png', 'buffer': png()});await pg.wait_for_timeout(4000)
    bekle(await E("!!document.querySelector('#ksKar input#ksSur')"),'önce/sonra kaydırıcısı var')
    bekle(await E("document.querySelectorAll('#shB .uxAdim li').length===4"),'4 adımlı akış')
    await pg.locator('#ksSur').fill('20');bekle(await E("document.querySelector('#ksKar .ust').style.clipPath.includes('80%')"),'kaydırıcı görünümü değiştirir')
    await pg.locator('#fstPic').scroll_into_view_if_needed();bx=await pg.locator('#fstPic').bounding_box();await pg.mouse.click(bx['x']+bx['width']*.3,bx['y']+bx['height']*.4);await pg.wait_for_timeout(3000)
    bekle(await E("!document.querySelector('[data-a=ksGeri]').disabled"),'dokunduktan sonra Geri al etkin')
    s1=await E("document.querySelector('#fstPic div').style.left")
    await pg.click('[data-a=ksGeri]');await pg.wait_for_timeout(3000);s2=await E("document.querySelector('#fstPic div').style.left")
    bekle(s1!=s2,f'geri al kumaş yerini önceki haline döndürür ({s1} → {s2})')
    bekle(not errs, 'sayfa hatası yok ' + str(errs))
calistir(senaryo)
