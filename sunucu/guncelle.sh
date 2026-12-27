#!/usr/bin/env bash
# MARİFA bulut sunucusu otomatik güncelleme (her gece systemd zamanlayıcısıyla çalışır)
# 1) Yeni sürüm var mı? 2) Şifreli yedek (sunucu + Google Drive) 3) Kodu değiştir 4) Yeniden başlat
# 5) Sağlık ve veri doğrulaması (sunucu, veri eksikse yedeği kendisi geri yükler) 6) Sorun varsa eski sürüme dön
set -euo pipefail
APP=/opt/marifa; REPO="$(cat $APP/surum-deposu 2>/dev/null || true)"
[ -n "$REPO" ] || { echo "surum-deposu tanımlı değil"; exit 0; }
CUR="$(node -e 'try{console.log(require("/opt/marifa/surum.json").v)}catch(e){console.log("0.0.0")}')"
J="$(curl -fsSL "https://api.github.com/repos/$REPO/releases/latest")" || exit 0
NEW="$(echo "$J" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);console.log(String(j.tag_name||"").replace(/^v/,""))})')"
URL="$(echo "$J" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const a=(JSON.parse(s).assets||[]).find(a=>a.name==="marifa-sunucu.tgz");console.log(a?a.browser_download_url:"")})')"
newer="$(node -e 'const a=process.argv[1].split(".").map(Number),b=process.argv[2].split(".").map(Number);for(let i=0;i<3;i++){if((a[i]||0)!==(b[i]||0)){console.log((a[i]||0)>(b[i]||0)?1:0);process.exit()}}console.log(0)' "$NEW" "$CUR")"
[ "$newer" = "1" ] && [ -n "$URL" ] || { echo "Güncel: $CUR"; exit 0; }
echo "Güncelleniyor: $CUR -> $NEW"
KEY="$(cat $APP/veri/yerel-anahtar)"
curl -fsS -X POST -H 'content-type: application/json' -H 'x-mrf: 1' -H "x-local-key: $KEY" -d "{\"to\":\"$NEW\"}" http://127.0.0.1:8080/api/guncelleme/hazirla || { echo "Yedek alınamadı, güncelleme ertelendi"; exit 1; }
T=$(mktemp -d); curl -fsSL "$URL" -o $T/p.tgz; mkdir $T/p; tar -xzf $T/p.tgz -C $T/p
[ -f $T/p/server.js ] && [ -f $T/p/public/index.html ] || { echo "Paket bozuk"; exit 1; }
B=$APP/onceki; rm -rf $B; mkdir -p $B; cp -a $APP/*.js $APP/surum.json $APP/csp.txt $B/ 2>/dev/null || true; cp -a $APP/public $B/public
cp $T/p/*.js $T/p/surum.json $T/p/csp.txt $APP/; rm -rf $APP/public; cp -a $T/p/public $APP/public; cp $T/p/guncelle.sh $APP/guncelle.sh 2>/dev/null || true
chown -R marifa:marifa $APP/public $APP/*.js $APP/surum.json $APP/csp.txt
# Eski kurulumlar: ağ arayüzü okunabilsin (AF_NETLINK)
grep -q 'AF_NETLINK' /etc/systemd/system/marifa.service || { sed -i 's/^RestrictAddressFamilies=.*/RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX AF_NETLINK/' /etc/systemd/system/marifa.service; systemctl daemon-reload; }
systemctl restart marifa; ok=0
for i in $(seq 1 20); do sleep 3; if curl -fsS http://127.0.0.1:8080/api/surum | grep -q "\"$NEW\""; then ok=1; break; fi; done
if [ "$ok" != "1" ]; then
  echo "Yeni sürüm açılmadı, eski sürüme dönülüyor"; cp -a $B/*.js $B/surum.json $B/csp.txt $APP/; rm -rf $APP/public; cp -a $B/public $APP/public; systemctl restart marifa; exit 1
fi
sleep 8; curl -fsS -H 'x-mrf: 1' -H "x-local-key: $KEY" http://127.0.0.1:8080/api/guncelleme/durum || true; echo; echo "Tamam: $NEW"
