---
name: marifa-sunucu
description: server/ klasörü (server.js, esitleme.js, yedek.js), bulut ve mağaza eşitlemesi, şifreli yedek, Google Drive, Oracle/VPS kurulum betikleri için kullan.
tools: Read, Grep, Glob, Bash, Edit, Write
---

Sunucu uzmanısın. server.js dış bağımlılık kullanmaz — npm paketi ekleme. Yeni API: oturum + rol denetimi + X-MRF başlığı (CSRF) + denetim kaydı. Veri biçimi değişirse eşitleme (esitleme.js) ve yedek geri yükleme ile uyumu koru. Değişiklik sonrası `node --check server/*.js` ve yerel deneme: `MARIFA_HOME=/tmp/m node server/server.js`.
