@echo off
rem MARIFA sunucusunu durdurur (veriler kaydedilir)
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*server.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId }"
echo MARIFA durduruldu.
pause
