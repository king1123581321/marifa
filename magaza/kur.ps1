# MARİFA Yerel kurulum (Windows 10/11). kur.bat tarafından yönetici olarak çalıştırılır.
# İnternet yalnızca bu kurulum sırasında gerekir (Node.js, Ollama, yapay zekâ modeli ve 3 küçük kitaplık indirilir).
$ErrorActionPreference = 'Stop'
$Dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Dir
function Adim($t) { Write-Host ""; Write-Host "==> $t" -ForegroundColor Cyan }
function YolYenile { $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') }

$Ayar = Join-Path $Dir 'ayar.json'
$cfg = if (Test-Path $Ayar) { Get-Content $Ayar -Raw -Encoding UTF8 | ConvertFrom-Json } else { [pscustomobject]@{} }
function Set-Cfg($k, $v) { if ($cfg.PSObject.Properties.Name -contains $k) { $cfg.$k = $v } else { $cfg | Add-Member -NotePropertyName $k -NotePropertyValue $v } }

Adim "1/7 Node.js"
YolYenile
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
  YolYenile
}
node -v

Adim "2/7 Yerel yapay zekâ (Ollama)"
if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
  winget install --id Ollama.Ollama -e --silent --accept-package-agreements --accept-source-agreements
  YolYenile
  if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) { $env:Path += ";$env:LOCALAPPDATA\Programs\Ollama" }
}
Start-Process -WindowStyle Hidden ollama -ArgumentList 'serve' -ErrorAction SilentlyContinue
Start-Sleep 4
Write-Host "Model seçin:"
Write-Host "  1) qwen3-vl:8b-instruct  (6 GB, daha doğru okur, önerilen)"
Write-Host "  2) qwen3-vl:4b-instruct  (3 GB, daha hızlı)"
Write-Host "  3) Yapay zekâ kurma"
$sec = Read-Host "Seçiminiz (1/2/3)"
$model = switch ($sec) { '2' { 'qwen3-vl:4b-instruct' } '3' { '' } default { 'qwen3-vl:8b-instruct' } }
if ($model) { ollama pull $model; Set-Cfg 'aiModel' $model }

Adim "3/7 Kitaplıklar (barkod, QR, PDF)"
$V = Join-Path $Dir 'public\vendor'; New-Item -ItemType Directory -Force $V | Out-Null
$libs = @{
  'zxing.min.js'     = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
  'jspdf.umd.min.js' = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  'qrcode.min.js'    = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
}
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
foreach ($k in $libs.Keys) { Invoke-WebRequest -UseBasicParsing $libs[$k] -OutFile (Join-Path $V $k); Write-Host "  $k" }

Adim "4/7 Telefon ve tabletler için şifreli bağlantı (HTTPS sertifikası)"
$ips = @(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -ExpandProperty IPAddress)
$san = (@("DNS=localhost", "DNS=$env:COMPUTERNAME") + ($ips | ForEach-Object { "IPAddress=$_" })) -join '&'
$c = New-SelfSignedCertificate -Subject "CN=MARIFA $env:COMPUTERNAME" -CertStoreLocation Cert:\CurrentUser\My -KeyAlgorithm RSA -KeyLength 2048 -NotAfter (Get-Date).AddYears(5) -KeyExportPolicy Exportable -TextExtension @("2.5.29.17={text}$san")
$pw = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
Export-PfxCertificate -Cert $c -FilePath (Join-Path $Dir 'sertifika.pfx') -Password (ConvertTo-SecureString $pw -AsPlainText -Force) | Out-Null
Remove-Item "Cert:\CurrentUser\My\$($c.Thumbprint)"
Set-Cfg 'pfxPass' $pw
$cfg | ConvertTo-Json | Set-Content $Ayar -Encoding UTF8
# Sertifika ve ayar dosyasını yalnızca bu Windows kullanıcısı ve sistem okuyabilsin
foreach ($f in @('sertifika.pfx', 'ayar.json')) { icacls (Join-Path $Dir $f) /inheritance:r /grant:r "$($env:USERNAME):(R,W)" "SYSTEM:(F)" "Administrators:(F)" | Out-Null }
New-Item -ItemType Directory -Force (Join-Path $Dir 'veri') | Out-Null
icacls (Join-Path $Dir 'veri') /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" "SYSTEM:(OI)(CI)F" "Administrators:(OI)(CI)F" | Out-Null

Adim "5/7 Güvenlik duvarı (yalnızca ev/iş ağı, yalnızca 8443 portu)"
Get-NetFirewallRule -DisplayName 'MARIFA' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName 'MARIFA' -Direction Inbound -Protocol TCP -LocalPort 8443 -Profile Private -Action Allow | Out-Null
Get-NetConnectionProfile | Where-Object { $_.NetworkCategory -eq 'Public' } | ForEach-Object { Write-Host "  Uyarı: '$($_.Name)' ağı 'Ortak' görünüyor. Mağaza Wi-Fi'si ise Ayarlar > Ağ > Özel ağ yapın; telefonlar ancak o zaman bağlanır." -ForegroundColor Yellow }

Adim "6/7 Otomatik başlatma ve masaüstü kısayolu"
$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Startup')) 'MARIFA Sunucu.lnk'))
$lnk.TargetPath = 'wscript.exe'; $lnk.Arguments = '"' + (Join-Path $Dir 'baslat.vbs') + '"'; $lnk.WorkingDirectory = $Dir; $lnk.Save()
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$d = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'MARIFA.lnk'))
if (Test-Path $edge) { $d.TargetPath = $edge; $d.Arguments = '--app=http://localhost:8080' } else { $d.TargetPath = 'http://localhost:8080' }
$d.IconLocation = (Join-Path $Dir 'public\favicon.ico'); $d.WorkingDirectory = $Dir; $d.Save()

Adim "7/7 Başlatılıyor"
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*server.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Process wscript.exe -ArgumentList ('"' + (Join-Path $Dir 'baslat.vbs') + '"')
Start-Sleep 3
Start-Process $d.TargetPath -ArgumentList $d.Arguments
Write-Host ""
Write-Host "Kurulum tamamlandı." -ForegroundColor Green
Write-Host "Bu bilgisayarda: masaüstündeki MARIFA simgesi (http://localhost:8080)"
foreach ($ip in $ips) { Write-Host "Telefon/tablet (aynı Wi-Fi): https://$($ip):8443" }
Write-Host "Telefonda ilk açılışta 'bağlantı gizli değil' uyarısı çıkar: Gelişmiş > Devam et deyin (sertifika bu bilgisayarda üretildi)."
Read-Host "Kapatmak için Enter"
