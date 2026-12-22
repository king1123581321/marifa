@echo off
rem MARIFA sunucusunu baslatir ve uygulamayi acar
cd /d "%~dp0"
wscript "%~dp0baslat.vbs"
timeout /t 3 >nul
start "" http://localhost:8080
