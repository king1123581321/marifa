# MARİFA bulut sunucusunu bu bilgisayardan kurar (SSH ile). Sunucu: Ubuntu 22.04/24.04 ya da Debian 12.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$Dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Dir
Write-Host "MARİFA bulut kurulumu" -ForegroundColor Cyan
Write-Host "Sunucu nerede?"
Write-Host "  1) Oracle Cloud"
Write-Host "  2) Başka firma (IP adresi ve root şifresiyle)"
$oracle = (Read-Host "Seçiminiz (1/2)") -eq '1'
$key = Join-Path $env:USERPROFILE '.ssh\marifa_ed25519'
if (-not (Get-Command ssh -ErrorAction SilentlyContinue)) { Add-WindowsCapability -Online -Name OpenSSH.Client~~~~0.0.1.0 | Out-Null }
if (-not (Test-Path $key)) { New-Item -ItemType Directory -Force (Split-Path $key) | Out-Null; ssh-keygen -t ed25519 -N '""' -f $key -C "marifa-$env:COMPUTERNAME" | Out-Null }
if ($oracle) {
  Get-Content "$key.pub" | Set-Clipboard
  Write-Host "`nSSH anahtarınız panoya kopyalandı." -ForegroundColor Green
  Write-Host "Oracle'da sunucu (instance) oluştururken 'Add SSH keys' > 'Paste public keys' kutusuna yapıştırın (Ctrl+V)."
  Write-Host "Ayrıntılı adımlar KURULUM.md > Oracle Cloud bölümünde. Sunucu 'Running' olunca devam edin."
  Get-Content "$key.pub"
}
$ip = (Read-Host "`nSunucunun genel (public) IP adresi").Trim()
$dom = (Read-Host "Alan adınız varsa yazın (yoksa Enter; ücretsiz adres kullanılır)").Trim()
Write-Host "`nSunucuya da yapay zekâ kurulsun mu? (Mağaza bilgisayarı kapalıyken fatura/etiket okumak için)"
Write-Host "  1) Evet, sunucunun RAM'ine uygun modeli seç (önerilen)"
Write-Host "  2) Hayır, okuma yalnızca mağaza bilgisayarında olsun"
$aiSec = if ((Read-Host "Seçiminiz (1/2)") -eq '2') { 'yok' } else { 'auto' }

# 2) Paket
$tmp = Join-Path $env:TEMP 'marifa-sunucu'; Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue; New-Item -ItemType Directory $tmp | Out-Null
Copy-Item -Recurse server.js, esitleme.js, yedek.js, surum.json, guncelle.sh, csp.txt, public, sunucu-kur.sh $tmp
Remove-Item -Recurse -Force (Join-Path $tmp 'public\vendor') -ErrorAction SilentlyContinue
Copy-Item "$key.pub" (Join-Path $tmp 'marifa_ssh.pub')
$tgz = Join-Path $env:TEMP 'marifa-sunucu.tgz'; Remove-Item $tgz -ErrorAction SilentlyContinue
tar -czf $tgz -C $tmp .
if (Test-Path (Join-Path $Dir 'public\vendor')) { Copy-Item -Recurse (Join-Path $Dir 'public\vendor') (Join-Path $tmp 'vendor') }

# 3) Gönder ve kur (ilk seferde root şifresi iki kez sorulur)
$o = @('-o', 'StrictHostKeyChecking=accept-new', '-i', $key)
$u = if ($oracle) { 'ubuntu' } else { 'root' }
$sd = if ($oracle) { 'sudo ' } else { '' }
$hm = if ($oracle) { '/home/ubuntu' } else { '/root' }
Write-Host "`nDosyalar gönderiliyor$(if(-not $oracle){' (şifre sorulursa root şifresini yazın; yazarken görünmez)'})..." -ForegroundColor Cyan
scp @o $tgz "${u}@${ip}:$hm/marifa-sunucu.tgz"
if (Test-Path (Join-Path $tmp 'vendor')) { scp @o -r (Join-Path $tmp 'vendor') "${u}@${ip}:$hm/marifa-vendor" }
Write-Host "`nSunucu kuruluyor (3-6 dakika)..." -ForegroundColor Cyan
ssh @o "${u}@$ip" "rm -rf $hm/marifa-kur && mkdir -p $hm/marifa-kur && tar -xzf $hm/marifa-sunucu.tgz -C $hm/marifa-kur && ( [ -d $hm/marifa-vendor ] && cp -r $hm/marifa-vendor $hm/marifa-kur/public/vendor || true ) && sed -i 's/\r$//' $hm/marifa-kur/sunucu-kur.sh && ${sd}env MARIFA_AI=$aiSec bash $hm/marifa-kur/sunucu-kur.sh $dom"
ssh @o "${u}@$ip" "${sd}cat /root/MARIFA-BILGILER.txt" | Set-Content (Join-Path $Dir 'bulut-bilgileri.txt') -Encoding UTF8
icacls (Join-Path $Dir 'bulut-bilgileri.txt') /inheritance:r /grant:r "$($env:USERNAME):(R,W)" | Out-Null
$info = Get-Content (Join-Path $Dir 'bulut-bilgileri.txt') -Encoding UTF8
$url = (($info | Select-String 'Adres' | Select-Object -First 1).ToString() -split ':\s*', 2)[1].Trim()
$tok = (($info | Select-String 'anahtar' | Select-Object -First 1).ToString() -split ':\s*', 2)[1].Trim()

# 4) Bu bilgisayarı mağaza bilgisayarı olarak bağla
$c = Read-Host "`nBu bilgisayar mağazadaki MARİFA bilgisayarı mı? İnternet kesilince mağaza bunun üzerinden çalışır. (E/H)"
if ($c -match '^[EeYy]') {
  $Ayar = Join-Path $Dir 'ayar.json'
  $cfg = if (Test-Path $Ayar) { Get-Content $Ayar -Raw -Encoding UTF8 | ConvertFrom-Json } else { [pscustomobject]@{} }
  foreach ($kv in @(@('mode','magaza'), @('cloud',$url), @('replToken',$tok), @('storeName',$env:COMPUTERNAME))) { if ($cfg.PSObject.Properties.Name -contains $kv[0]) { $cfg.($kv[0]) = $kv[1] } else { $cfg | Add-Member -NotePropertyName $kv[0] -NotePropertyValue $kv[1] } }
  $cfg | ConvertTo-Json | Set-Content $Ayar -Encoding UTF8
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*server.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Start-Process wscript.exe -ArgumentList ('"' + (Join-Path $Dir 'baslat.vbs') + '"')
  Write-Host "Mağaza bilgisayarı buluta bağlandı." -ForegroundColor Green
}
Write-Host "`nKurulum bitti." -ForegroundColor Green
Get-Content (Join-Path $Dir 'bulut-bilgileri.txt') -Encoding UTF8
Write-Host "`nŞimdi tarayıcıda $url adresini açın ve 'İlk kurulum kodu' ile mağaza sahibi hesabınızı oluşturun."
Start-Process $url
Read-Host "Kapatmak için Enter"
