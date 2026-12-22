@echo off
chcp 65001 >nul
title MARİFA geliştirme ekibi (Claude Code + Ruflo)
echo.
echo  MARİFA geliştirme ekibi kuruluyor...
echo.
where git >nul 2>nul || (echo [!] Git yok. https://git-scm.com adresinden kurun, sonra tekrar çalıştırın. & pause & exit /b 1)
where node >nul 2>nul || (echo [!] Node.js yok. https://nodejs.org adresinden LTS sürümünü kurun, sonra tekrar çalıştırın. & pause & exit /b 1)
where claude >nul 2>nul || (echo Claude Code kuruluyor... & call npm install -g @anthropic-ai/claude-code)
set "HEDEF=%USERPROFILE%\Documents\marifa"
if not exist "%HEDEF%\.git" (git clone https://github.com/king1123581321/marifa "%HEDEF%") else (git -C "%HEDEF%" pull)
cd /d "%HEDEF%"
echo Ruflo eklentisi kuruluyor...
call claude plugin install ruflo-core@ruflo --marketplace ruvnet/ruflo
echo.
echo  Hazır. Claude Code açılıyor; ilk açılışta Claude hesabınızla giriş yapın
echo  ve ".mcp.json içindeki ruflo sunucusu" sorusuna onay verin.
echo  Örnek: "marifa-mimar ile satış ekranına toplu barkod okuma ekle"
echo.
claude
