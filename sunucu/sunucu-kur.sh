#!/usr/bin/env bash
# MARİFA bulut sunucusu kurulumu — Ubuntu 22.04/24.04 ya da Debian 12, root olarak.
# Kullanım: bash sunucu-kur.sh [alan-adi]   (alan adı yoksa IP'den ücretsiz adres üretilir: 1-2-3-4.sslip.io)
# Tekrar çalıştırmak güvenlidir: veriler ve ayarlar korunur, yalnızca program güncellenir.
set -euo pipefail
cd "$(dirname "$0")"
DOMAIN="${1:-}"
export DEBIAN_FRONTEND=noninteractive
ORACLE=0; grep -qi 'OracleCloud' /sys/class/dmi/id/chassis_asset_tag 2>/dev/null && ORACLE=1
[ "$(id -u)" -eq 0 ] || { echo "Bu betik root ya da sudo ile çalıştırılmalı."; exit 1; }
say(){ printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }

say "1/8 Sistem güncelleniyor"
apt-get update -qq
apt-get -y -qq -o Dpkg::Options::=--force-confold upgrade
apt-get -y -qq install curl ca-certificates gnupg ufw fail2ban unattended-upgrades debian-keyring debian-archive-keyring apt-transport-https openssl

say "2/8 Node.js 22"
if ! command -v node >/dev/null || [ "$(node -v | cut -c2-3)" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get -y -qq install nodejs
fi
node -v

say "3/8 Caddy (otomatik HTTPS sertifikası)"
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get -y -qq install caddy
fi

say "4/8 Program dosyaları"
id marifa >/dev/null 2>&1 || useradd --system --home /opt/marifa --shell /usr/sbin/nologin marifa
mkdir -p /opt/marifa/veri
rm -rf /opt/marifa/public
cp -r server.js esitleme.js csp.txt public /opt/marifa/
cp -f ./*.js surum.json /opt/marifa/ 2>/dev/null || true   # tüm sunucu modülleri (kurallar, stok, tarih, eklentiler)
IP="$(curl -4 -fs https://api.ipify.org || hostname -I | awk '{print $1}')"
if [ -z "$DOMAIN" ]; then
  if [ -f /opt/marifa/alan-adi ]; then DOMAIN="$(cat /opt/marifa/alan-adi)"; else DOMAIN="$(echo "$IP" | tr . -).sslip.io"; fi
fi
echo "$DOMAIN" > /opt/marifa/alan-adi
if [ ! -f /opt/marifa/ayar.json ]; then
  SETUP="$(openssl rand -hex 3 | tr a-f A-F)-$(openssl rand -hex 3 | tr a-f A-F)"
  TOKEN="$(openssl rand -base64 48 | tr -d '/+=\n' | cut -c1-48)"
  HASH="$(printf %s "$TOKEN" | sha256sum | cut -d' ' -f1)"
  cat > /opt/marifa/ayar.json <<J
{"mode":"bulut","httpPort":8080,"bind":"127.0.0.1","behindProxy":true,"setupCode":"$SETUP","replTokenHash":"$HASH","aiDaily":300,"backupDays":30}
J
  umask 077
  cat > /root/MARIFA-BILGILER.txt <<T
MARİFA bulut sunucusu
Adres            : https://$DOMAIN
İlk kurulum kodu : $SETUP
Eşitleme anahtarı: $TOKEN
(Bu dosyayı kimseyle paylaşmayın. Eşitleme anahtarı mağaza bilgisayarına girilir.)
T
fi
chown -R marifa:marifa /opt/marifa
chmod 750 /opt/marifa; chmod 700 /opt/marifa/veri; chmod 600 /opt/marifa/ayar.json

say "5/8 Servis (çökerse ve sunucu yeniden başlarsa kendiliğinden açılır)"
cat > /etc/systemd/system/marifa.service <<'S'
[Unit]
Description=MARIFA magaza yonetimi
After=network-online.target
Wants=network-online.target
[Service]
User=marifa
Group=marifa
WorkingDirectory=/opt/marifa
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ReadWritePaths=/opt/marifa/veri
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectKernelLogs=true
ProtectControlGroups=true
ProtectClock=true
ProtectHostname=true
RestrictSUIDSGID=true
RestrictNamespaces=true
LockPersonality=true
CapabilityBoundingSet=
AmbientCapabilities=
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX AF_NETLINK
SystemCallArchitectures=native
UMask=0077
[Install]
WantedBy=multi-user.target
S
systemctl daemon-reload
systemctl enable --now marifa >/dev/null
systemctl restart marifa

say "6/8 HTTPS ($DOMAIN)"
cat > /etc/caddy/Caddyfile <<C
$DOMAIN {
	encode zstd gzip
	request_body {
		max_size 64MB
	}
	reverse_proxy 127.0.0.1:8080 {
		flush_interval -1
	}
	header -Server
	log {
		output file /var/log/caddy/marifa.log {
			roll_size 10mb
			roll_keep 5
		}
	}
}
C
systemctl reload caddy || systemctl restart caddy

say "7/8 Güvenlik duvarı, saldırı engelleme, otomatik güvenlik güncellemeleri"
if [ "$ORACLE" = 1 ]; then
  # Oracle Cloud kendi iptables kurallarını kullanır (ufw ile çakışır): yalnızca 80 ve 443'ü, REJECT kuralından önce aç
  apt-get -y -qq install iptables-persistent netfilter-persistent >/dev/null 2>&1 || true
  for P in 80 443; do iptables -C INPUT -p tcp -m state --state NEW --dport $P -j ACCEPT 2>/dev/null || iptables -I INPUT 5 -p tcp -m state --state NEW --dport $P -j ACCEPT; done
  netfilter-persistent save >/dev/null
  echo "Oracle Cloud algılandı: sunucu içi güvenlik duvarında 80/443 açıldı. Oracle konsolundaki 'Security List' ayarını da yapmayı unutmayın (KURULUM.md)."
else
  ufw default deny incoming >/dev/null
  ufw default allow outgoing >/dev/null
  ufw allow OpenSSH >/dev/null
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
  ufw --force enable >/dev/null
fi
cat > /etc/fail2ban/jail.d/marifa.conf <<'F'
[sshd]
enabled = true
maxretry = 5
bantime = 1h
findtime = 10m
F
systemctl enable --now fail2ban >/dev/null; systemctl restart fail2ban
echo 'APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";' > /etc/apt/apt.conf.d/20auto-upgrades
timedatectl set-ntp true || true

say "Yapay zekâ (Ollama, sunucunun kendi içinde)"
AI="${MARIFA_AI:-auto}"
RAM_MB=$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo)
if [ "$AI" = "auto" ]; then
  if   [ "$RAM_MB" -ge 14000 ]; then AI="qwen3-vl:8b-instruct"
  elif [ "$RAM_MB" -ge 7000 ];  then AI="qwen3-vl:4b-instruct"
  elif [ "$RAM_MB" -ge 3500 ];  then AI="qwen3-vl:2b-instruct"
  else AI="yok"; echo "Sunucuda $RAM_MB MB RAM var; yapay zekâ için en az 4 GB gerekir. Okuma mağaza bilgisayarında yapılacak."; fi
fi
if [ "$AI" != "yok" ]; then
  # Model belleğe sığmazsa sunucu çökmesin diye takas alanı
  if ! swapon --show | grep -q .; then fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab; fi
  if ! command -v ollama >/dev/null; then curl -fsSL https://ollama.com/install.sh | sh; fi
  # Oracle'da model bellekte kalır: hem ilk okuma hızlı olur hem de sunucu "boşta" sayılıp kapatılmaz
  KEEP=15m; [ "$ORACLE" = 1 ] && KEEP=-1
  mkdir -p /etc/systemd/system/ollama.service.d
  # Yalnızca sunucunun içinden erişilir; dışarıya kapalı
  printf '[Service]\nEnvironment="OLLAMA_HOST=127.0.0.1:11434"\nEnvironment="OLLAMA_KEEP_ALIVE=%s"\nEnvironment="OLLAMA_NUM_PARALLEL=1"\nEnvironment="OLLAMA_MAX_LOADED_MODELS=1"\n' "$KEEP" > /etc/systemd/system/ollama.service.d/marifa.conf
  systemctl daemon-reload; systemctl enable --now ollama >/dev/null; systemctl restart ollama; sleep 3
  echo "Model indiriliyor: $AI (birkaç dakika sürebilir)"
  ollama pull "$AI" || { AI="${AI%-instruct}"; echo "Yedek etiket deneniyor: $AI"; ollama pull "$AI"; }
else AI=""; fi
node -e 'const f="/opt/marifa/ayar.json",c=JSON.parse(require("fs").readFileSync(f));c.aiModel=process.argv[1];c.aiKeep=process.argv[2];require("fs").writeFileSync(f,JSON.stringify(c))' "$AI" "${KEEP:-10m}"
[ -n "$AI" ] && curl -fs -o /dev/null http://127.0.0.1:11434/api/generate -d "{\"model\":\"$AI\",\"keep_alive\":\"${KEEP:-10m}\"}" || true
chown marifa:marifa /opt/marifa/ayar.json; chmod 600 /opt/marifa/ayar.json
systemctl restart marifa
[ -n "$AI" ] && echo "Sunucu yapay zekâsı: $AI ($RAM_MB MB RAM)"

say "Otomatik güncelleme (her gece 04:00, önce yedek)"
[ -n "${MARIFA_REPO:-}" ] && echo "$MARIFA_REPO" > /opt/marifa/surum-deposu
cp -f ./guncelle.sh /opt/marifa/guncelle.sh 2>/dev/null || true; chmod 750 /opt/marifa/guncelle.sh 2>/dev/null || true
cat > /etc/systemd/system/marifa-guncelle.service <<'U'
[Unit]
Description=MARIFA otomatik guncelleme
[Service]
Type=oneshot
ExecStart=/bin/bash /opt/marifa/guncelle.sh
U
cat > /etc/systemd/system/marifa-guncelle.timer <<'U'
[Unit]
Description=MARIFA her gece guncelleme denetimi
[Timer]
OnCalendar=*-*-* 04:00:00
RandomizedDelaySec=30m
Persistent=true
[Install]
WantedBy=timers.target
U
systemctl daemon-reload; systemctl enable --now marifa-guncelle.timer >/dev/null

say "8/8 SSH: yalnızca anahtarla giriş"
if [ -f ./marifa_ssh.pub ]; then
  U="${SUDO_USER:-root}"; UH="$(getent passwd "$U" | cut -d: -f6)"
  mkdir -p "$UH/.ssh" && chmod 700 "$UH/.ssh"
  grep -qxF "$(cat ./marifa_ssh.pub)" "$UH/.ssh/authorized_keys" 2>/dev/null || cat ./marifa_ssh.pub >> "$UH/.ssh/authorized_keys"
  chmod 600 "$UH/.ssh/authorized_keys"; chown -R "$U":"$U" "$UH/.ssh"
  printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\nMaxAuthTries 3\n' > /etc/ssh/sshd_config.d/99-marifa.conf
  (systemctl reload ssh || systemctl reload sshd) 2>/dev/null || true
  echo "Şifreyle SSH girişi kapatıldı; yalnızca bu kurulumu yapan bilgisayardaki anahtar girebilir."
else
  echo "SSH anahtarı gelmedi; şifreyle giriş açık kaldı."
fi

sleep 3
echo
if curl -fs -o /dev/null "http://127.0.0.1:8080/api/durum"; then echo "MARİFA çalışıyor."; else echo "UYARI: MARİFA yanıt vermiyor: journalctl -u marifa -n 50"; fi
echo
cat /root/MARIFA-BILGILER.txt
