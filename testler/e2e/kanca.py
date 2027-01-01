"""Test kopyasına window.__x kancasını ekler ve sunucu kopyasının CSP hash'ini günceller.
Kullanım: kanca.py <web_kopyası> <server/csp.txt> <hedef csp.txt>"""
import re, hashlib, base64, sys
web, csp_kaynak, csp_hedef = sys.argv[1:4]
p = web + '/index.html'; s = open(p, encoding='utf-8').read()
a = "window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});\n"
assert a in s, 'başlatma satırı bulunamadı (app3.js değişmiş olabilir)'
s = s.replace(a, a + "window.__x={S,UI,A,put,get flr(){return {ciz:flrCiz,urun:flrUrunler,set:o=>{FLR={...FLR_VARS,...o}},ind:flrIndirim,kagit:flrKagit,pdf:flrPdfBlob}},get SETx(){return SET()},get kaOner(){return (p)=>kaOner(p,kaMevcut())},loDenetle:typeof loDenetle==='function'?loDenetle:null,CARI:typeof CARI!=='undefined'?CARI:null,SET:()=>SET(),get ROLE(){return ROLE},get SM(){return SM},get del(){return del},get FAT(){return typeof FAT!=='undefined'?FAT:null},get INV(){return typeof INV!=='undefined'?INV:null},set INV(v){INV=v},review:()=>reviewInvoice(),get FST(){return typeof FST!=='undefined'?FST:null},closeSheet:()=>closeSheet(),mtm:()=>mtmSheet(),get presets(){return presets()},calc:()=>calc(),scan:c=>scanCode(c),byBC:c=>byBC(c),prodSheet:i=>prodSheet(i),seFiyat:(k,u)=>seFiyat(k,u),seCiz:(d,l)=>seCiz(d,l),seVarsayilan:p=>seVarsayilan(p),get sell(){return sell},get a4(){return typeof a4Sayfalar==='function'?{sayfa:a4Sayfalar,toptan:a4Toptan,perakende:a4Perakende}:null}};\n")
open(p, 'w', encoding='utf-8').write(s)
h = lambda x: "'sha256-" + base64.b64encode(hashlib.sha256(x.encode()).digest()).decode() + "'"
yeni = h(re.findall(r'<script>(.*?)</script>', s, re.S)[-1])
koru = {h(x) for f in ['vitrin.html', 'fiyat.html'] for x in re.findall(r'<script>(.*?)</script>', open(web + '/' + f, encoding='utf-8').read(), re.S)}
c = open(csp_kaynak).read()
for o in re.findall(r"'sha256-[^']+'", c):
    if o not in koru: c = c.replace(o, yeni)
open(csp_hedef, 'w').write(c)
