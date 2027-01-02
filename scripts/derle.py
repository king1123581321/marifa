#!/usr/bin/env python3
"""MARİFA arayüzünü kaynaktan derler.
kaynak/moduller/*.js  -> web/index.html (sunucu ve uygulamalar için)
                      -> dist/firebase/ (Firebase sürümü)
Kullanım: python3 scripts/derle.py
"""
import re, hashlib, base64, shutil, subprocess, os, json, sys
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
M = os.path.join(K, 'kaynak', 'moduller') + '/'; Y = os.path.join(K, 'kaynak', 'yerel') + '/'; FP = os.path.join(K, 'kaynak', 'firebase', 'public') + '/'
W = os.path.join(K, 'web') + '/'; FD = os.path.join(K, 'dist', 'firebase') + '/'
R = lambda f: open(f, encoding='utf-8').read()
def wr(f, s): open(f, 'w', encoding='utf-8', newline='\n').write(s)
# Modül sırası: yeni modül eklerken listenin SONUNA ekleyin
SIRA = ['app4.js','app5.js','app6.js','app7.js','app7f.js','app8.js','app9.js','app10.js','app11.js','app12.js','app13.js','app14.js','app15.js','app16.js','app17.js','app18.js','app19.js','app20.js','app21.js','app22.js','app23.js','app24.js','app25.js','app26.js','app27.js','app28.js','app29.js','app30.js','app31.js','cari.js','app32.js','../../server/arama.js','app33.js','app34.js','ocr-ayris.js','app35.js','paket.js','app36.js','../../server/bakim-cekirdek.js','app37.js','app38.js','app39.js','app40.js','app41.js','app42.js','app43.js','../../server/vitrin-cekirdek.js','app44.js','app45.js','app46.js','app47.js','app48.js','app49.js','app50.js','app51.js','app52.js','app53.js','app54.js','app55.js','app56.js','app57.js','app58.js','app59.js','app60.js','app61.js','app62.js']
a3 = R(M+'app3.js'); T = 'window.claude?.hot?.snapshot'; i = a3.index(T)
mods = [R(M+'lib.js'), R(M+'app.js'), R(M+'app2.js'), a3[:i]] + [R(M+f) for f in SIRA]
sha = lambda s: "'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
def check(html, ad):
    s = re.findall(r'<script>(.*?)</script>', html, re.S)[-1]; t = os.path.join(K, 'dist', ad + '.js'); wr(t, s)
    r = subprocess.run(['node', '--check', t], capture_output=True, text=True)
    if r.returncode: print(ad, 'SÖZDİZİMİ HATASI\n', r.stderr[:1500]); sys.exit(1)
    os.remove(t)
os.makedirs(os.path.join(K, 'dist'), exist_ok=True)

# ---- Sunucu / masaüstü / mobil arayüzü ----
fb = R(M+'fb.js')
for a, b in [("Veriye henüz ulaşılamıyor; internet bağlantınızı kontrol edin.", "MARİFA bilgisayarına ulaşılamıyor; bilgisayarın açık olduğunu ve aynı Wi‑Fi ağında olduğunuzu kontrol edin."),
             ('<button class="btn s" data-a="pwReset">E-posta gönder</button>', '<button class="btn s" data-a="pwReset">Değiştir</button>'),
             ("/* ================= FIREBASE SÜRÜMÜ ================= */", "/* ================= ÇOK KULLANICILI KATMAN ================= */")]:
    assert a in fb, a[:40]; fb = fb.replace(a, b)
code = '\n{\n' + '\n'.join(mods) + '\n\n' + fb + '\n' + R(Y+'yerel.js') + '\n' + a3[i:] + '\n}\n'
html = R(M+'fbhead.html') + '<script src="yerel-sdk.js"></script><script src="yerel-config.js"></script>\n<script>' + code + '</script>\n</body></html>\n'
os.makedirs(W, exist_ok=True); wr(W+'index.html', html); check(html, 'web')
for f in ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'pub.js']: shutil.copy(FP+f, W+f)
for f in ['yerel-sdk.js', 'yerel-config.js', 'sw.js', 'favicon.ico', 'basvuru.html', 'basvuru.js', 'imza.html', 'imza.js', 'site.html', 'site.js', 'okut.html', 'okut.js', 'personel.html', 'personel.js']: shutil.copy(Y+f, W+f)
for f in ['vitrin.html', 'fiyat.html']:
    s = re.sub(r'(<script src="https://www\.gstatic\.com/[^"]+"></script>)+', '<script src="yerel-sdk.js"></script>', R(FP+f), count=1).replace('firebase-config.js', 'yerel-config.js')
    assert 'gstatic' not in s; wr(W+f, s)
hs = sorted({sha(m.group(1)) for f in ['index.html', 'vitrin.html', 'fiyat.html'] for m in re.finditer(r'<script>(.*?)</script>', R(W+f), re.S)})
csp = ("default-src 'self'; script-src 'self' 'wasm-unsafe-eval' " + ' '.join(hs) + " https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self' data:; media-src 'self' blob: data:; connect-src 'self' data: blob:; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
wr(os.path.join(K, 'server', 'csp.txt'), csp)

# ---- Firebase sürümü ----
fbi = R(M+'fbhead.html') + R(M+'fbsdk.html') + '<script>\n{\n' + '\n'.join(mods) + '\n\n/* ================= FIREBASE SÜRÜMÜ ================= */\n' + R(M+'fb.js') + '\n' + a3[i:] + '\n}\n</script>\n</body></html>\n'
shutil.rmtree(FD, ignore_errors=True); shutil.copytree(FP, FD+'public'); wr(FD+'public/index.html', fbi); check(fbi, 'firebase')
shutil.copy(os.path.join(K, 'kaynak', 'firebase', 'firestore.rules'), FD); shutil.copytree(os.path.join(K, 'kaynak', 'firebase', 'functions'), FD+'functions')
hs = sorted({sha(m.group(1)) for f in ['index.html', 'vitrin.html', 'fiyat.html'] for m in re.finditer(r'<script>(.*?)</script>', R(FD+'public/'+f), re.S)})
fcsp = ("default-src 'self'; script-src 'self' " + ' '.join(hs) + " https://www.gstatic.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://www.google.com https://www.recaptcha.net; "
        "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; media-src 'self' blob: data:; "
        "connect-src 'self' data: blob: https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.cloudfunctions.net https://*.run.app https://www.google.com https://content-firebaseappcheck.googleapis.com; "
        "frame-src https://www.google.com https://www.recaptcha.net https://*.firebaseapp.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests")
H = lambda k, v: {"key": k, "value": v}
cfg = {"firestore": {"rules": "firestore.rules"}, "hosting": {"public": "public", "ignore": ["firebase.json", "**/.*"], "headers": [
    {"source": "**", "headers": [H("Content-Security-Policy", fcsp), H("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload"), H("X-Frame-Options", "DENY"),
     H("X-Content-Type-Options", "nosniff"), H("Referrer-Policy", "no-referrer"), H("Cross-Origin-Opener-Policy", "same-origin-allow-popups"),
     H("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()")]},
    {"source": "sw.js", "headers": [H("Cache-Control", "no-cache")]}, {"source": "**/*.@(html|js)", "headers": [H("Cache-Control", "no-cache")]}]},
    "functions": {"source": "functions", "runtime": "nodejs20"}}
wr(FD+'firebase.json', json.dumps(cfg, ensure_ascii=False, indent=2))
# ---- Claude sayfası (claude.ai'de tarayıcıdan açılan sürüm: window.claude veritabanı; sunucu ve Firebase katmanı yok) ----
# Çok kullanıcılı katmanın (fb.js/yerel.js) değişkenlerine dayanan modüller için güvenli varsayılanlar: oturum yok, uygulama başlamış sayılır.
SHIM = "\n/* ================= CLAUDE SAYFASI ================= */\nlet MYBR='',MYNAME='',ROLE='none',FS=null,ME=null,STARTED=true,SUBS=[];\n"
cai = R(M+'head.html') + '<script>\n{\n' + '\n'.join(mods) + SHIM + a3[i:] + '\n}\n</script>\n</body></html>\n'
os.makedirs(os.path.join(K, 'dist', 'claude'), exist_ok=True); wr(os.path.join(K, 'dist', 'claude', 'index.html'), cai); check(cai, 'claude')
print('Derlendi: web/index.html', len(html), '· dist/firebase', len(fbi), '· dist/claude', len(cai))
