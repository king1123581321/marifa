@echo off
rem MARIFA bulut sunucusu kurulumu
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0bulut-kur.ps1"
