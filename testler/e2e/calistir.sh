#!/bin/bash
# MARİFA uçtan uca testleri (Playwright + Chrome). Kullanım:
#   testler/e2e/calistir.sh              → tüm senaryolar
#   testler/e2e/calistir.sh pos_klavye   → yalnızca bir senaryo
# Gerekenler: python3 + playwright (pip), Chrome/Chromium (CHROME değişkeni), openssl, node 22.
# Erişilebilirlik senaryosu için axe-core: AXE_JS=/yol/axe.min.js (npm i axe-core → node_modules/axe-core/axe.min.js)
set -e
KOK="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$KOK"
export E2E_DIR="${E2E_DIR:-$(mktemp -d /tmp/marifa-e2e.XXXX)}" E2E_MOCK_PORT="${E2E_MOCK_PORT:-9444}"
WEB="$E2E_DIR/web" SRV="$E2E_DIR/sunucu" EV="$E2E_DIR/ev"
temizle(){ [ -n "$MOCK" ] && kill $MOCK 2>/dev/null; [ -n "$NODE" ] && kill $NODE 2>/dev/null; true; }
trap temizle EXIT

python3 scripts/derle.py >/dev/null
# Test kancası: tarayıcıdan durum okumak için window.__x (yalnızca test kopyasında; depodaki derleme değişmez)
rm -rf "$WEB" "$SRV" "$EV"; cp -r web "$WEB"; mkdir -p "$SRV" "$EV"; cp server/*.js "$SRV/"; [ -f server/surum.json ] && cp server/surum.json "$SRV/"
python3 testler/e2e/kanca.py "$WEB" server/csp.txt "$SRV/csp.txt"
# Geçici, kendinden imzalı sertifika (sahte servisler ve sunucunun https portu için)
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj "/CN=localhost" -keyout "$E2E_DIR/sertifika.key" -out "$E2E_DIR/sertifika.crt" >/dev/null 2>&1
cp "$E2E_DIR/sertifika.key" "$EV/sertifika.key"; cp "$E2E_DIR/sertifika.crt" "$EV/sertifika.crt"

node testler/e2e/sahte-servisler.js > "$E2E_DIR/sahte.out" 2>&1 & MOCK=$!
M="https://localhost:$E2E_MOCK_PORT"
(cd "$SRV" && MARIFA_HOME="$EV" MARIFA_PUBLIC="$WEB" MARIFA_SMS_URL=$M MARIFA_IYZ_URL=$M MARIFA_TY_URL=$M MARIFA_WA_URL=$M MARIFA_TEST_INSECURE=1 exec node server.js > "$E2E_DIR/sunucu.log" 2>&1) & NODE=$!
sleep 2

HATA=0
for f in testler/e2e/senaryolar/${1:-*}.py; do
  n=$(basename "$f" .py); echo "== $n"
  # Her senaryo boş bir veriyle başlar (ilk kurulum + örnek veri)
  kill $NODE 2>/dev/null; sleep 1; rm -rf "$EV/veri" "$EV/db.json" "$E2E_DIR/ty_on" "$E2E_DIR/ty_ship"
  # Senaryoya özel sunucu ayarı (ör. sahte yapay zekâ anahtarı): senaryolar/<ad>.ayar.json varsa
  CF="$EV/ayar.json"; if [ -f "testler/e2e/senaryolar/$n.ayar.json" ]; then CF="$E2E_DIR/ayar-$n.json"
    node -e 'const fs=require("fs"),r=f=>{try{return JSON.parse(fs.readFileSync(f,"utf8"))}catch(e){return {}}};fs.writeFileSync(process.argv[3],JSON.stringify({...r(process.argv[1]),...r(process.argv[2])}))' "$EV/ayar.json" "testler/e2e/senaryolar/$n.ayar.json" "$CF"; fi
  (cd "$SRV" && MARIFA_CONFIG="$CF" MARIFA_HOME="$EV" MARIFA_PUBLIC="$WEB" MARIFA_SMS_URL=$M MARIFA_IYZ_URL=$M MARIFA_TY_URL=$M MARIFA_WA_URL=$M MARIFA_ANTHROPIC_URL=$M/v1/messages MARIFA_GEMINI_URL=$M/v1beta/interactions MARIFA_GEMINI_BASE=$M/v1beta MARIFA_TEST_INSECURE=1 exec node server.js >> "$E2E_DIR/sunucu.log" 2>&1) & NODE=$!
  sleep 2
  if ! PYTHONPATH=testler/e2e python3 "$f"; then echo "!! $n BAŞARISIZ"; HATA=1; fi
done
echo "Günlükler: $E2E_DIR"; exit $HATA
