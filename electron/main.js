'use strict';
// MARİFA masaüstü uygulaması (Windows / macOS)
// İki çalışma biçimi:
//  - "sunucu": Bu bilgisayar mağaza bilgisayarıdır. Veriler burada tutulur; telefonlar Wi-Fi ile buna bağlanır; internet kesilse de çalışır.
//  - "istemci": Başka bir MARİFA sunucusuna (bulut ya da mağaza) bağlanan ek bilgisayar.
const { app, BrowserWindow, dialog, Menu, Tray, shell, ipcMain, nativeImage } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
const DATA = app.getPath('userData'), CFGF = path.join(DATA, 'masaustu.json');
const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
let cfg = rd(CFGF, null), win = null, tray = null, quitting = false, serverPort = 8080;
const BACKUPS = path.join(app.getPath('documents'), 'MARIFA Yedekler');
const icon = () => nativeImage.createFromPath(path.join(__dirname, '..', 'web', 'icon-192.png'));

function startServer() {
  fs.mkdirSync(path.join(DATA, 'veri'), { recursive: true });
  const ayar = path.join(DATA, 'ayar.json');
  if (!fs.existsSync(ayar)) fs.writeFileSync(ayar, JSON.stringify({ httpPort: 8080, httpsPort: 8443 }, null, 1));
  // Telefonların şifreli bağlanabilmesi için bu bilgisayara özel sertifika (ilk açılışta bir kez)
  const kf = path.join(DATA, 'sertifika.key'), cf = path.join(DATA, 'sertifika.crt');
  if (!fs.existsSync(kf)) {
    try {
      const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
      const pems = require('selfsigned').generate([{ name: 'commonName', value: 'MARIFA ' + os.hostname() }], { keySize: 2048, days: 3650, algorithm: 'sha256',
        extensions: [{ name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }, { type: 2, value: os.hostname() }, ...ips.map(ip => ({ type: 7, ip }))] }] });
      fs.writeFileSync(kf, pems.private, { mode: 0o600 }); fs.writeFileSync(cf, pems.cert);
    } catch (e) { console.error('Sertifika üretilemedi', e); }
  }
  serverPort = (rd(ayar, {}).httpPort) || 8080;
  process.env.MARIFA_HOME = DATA; process.env.MARIFA_DATA = path.join(DATA, 'veri');
  process.env.MARIFA_PUBLIC = path.join(__dirname, '..', 'web').replace('app.asar', 'app.asar.unpacked');
  require(path.join(__dirname, '..', 'server', 'server.js').replace('app.asar', 'app.asar.unpacked'));
}

function lanAddrs() { return Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => 'https://' + i.address + ':8443'); }

function createWindow() {
  win = new BrowserWindow({ width: 1280, height: 860, minWidth: 380, minHeight: 600, title: 'MARİFA', icon: icon(), backgroundColor: '#F5F5F7', show: !process.argv.includes('--gizli'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false } });
  const url = cfg.mode === 'sunucu' ? 'http://localhost:' + serverPort : cfg.url;
  const origin = new URL(url).origin;
  win.loadURL(url);
  // Dış bağlantılar (WhatsApp, kargo takip) varsayılan tarayıcıda açılır; uygulama başka siteye yönlenemez
  win.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https?:\/\//.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, u) => { if (new URL(u).origin !== origin) { e.preventDefault(); if (/^https?:\/\//.test(u)) shell.openExternal(u); } });
  win.webContents.session.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'clipboard-sanitized-write', 'notifications'].includes(perm)));
  win.on('close', e => { if (!quitting && cfg.mode === 'sunucu') { e.preventDefault(); win.hide(); if (tray && process.platform === 'win32') tray.displayBalloon && tray.displayBalloon({ title: 'MARİFA çalışmaya devam ediyor', content: 'Telefonlar bağlanabilsin diye arka planda açık. Kapatmak için simgeye sağ tıklayın.' }); } });
}

function buildTray() {
  tray = new Tray(icon().resize({ width: 18, height: 18 }));
  const menu = () => Menu.buildFromTemplate([
    { label: 'MARİFA’yı aç', click: () => { win.show(); win.focus(); } },
    ...(cfg.mode === 'sunucu' ? [{ label: 'Telefon bağlantı adresleri', click: () => dialog.showMessageBox({ type: 'info', title: 'Telefon ve tabletler', message: 'Aynı Wi-Fi’deki telefonlarda MARİFA uygulamasını açıp şu adreslerden birini yazın:', detail: lanAddrs().join('\n') + '\n\nİlk bağlantıda sertifika onayı istenir.' }) },
      { label: 'Yedek klasörünü aç', click: () => { fs.mkdirSync(BACKUPS, { recursive: true }); shell.openPath(BACKUPS); } }] : []),
    { label: 'Güncellemeleri denetle', click: () => checkUpdates(true) },
    { type: 'separator' },
    { label: 'Çıkış', click: () => { quitting = true; app.quit(); } }]);
  tray.setToolTip('MARİFA'); tray.setContextMenu(menu()); tray.on('click', () => { win.show(); win.focus(); });
}

/* ---------- Güncelleme: önce yedek (bu bilgisayar + Google Drive), sonra kurulum; açılışta doğrulama sunucuda ---------- */
let updater = null;
function localReq(p, body) {
  return new Promise((ok, no) => {
    let key = ''; try { key = fs.readFileSync(path.join(DATA, 'veri', 'yerel-anahtar'), 'utf8').trim(); } catch (e) {}
    const data = JSON.stringify(body || {});
    const r = http.request({ host: '127.0.0.1', port: serverPort, path: p, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), 'x-mrf': '1', 'x-local-key': key }, timeout: 180000 }, res => {
      let b = ''; res.on('data', c => b += c); res.on('end', () => { try { const j = JSON.parse(b); res.statusCode === 200 ? ok(j) : no(new Error(j.error || res.statusCode)); } catch (e) { no(e); } });
    }); r.on('error', no); r.on('timeout', () => r.destroy(new Error('zaman aşımı'))); r.end(data);
  });
}
async function backupBeforeUpdate(to) {
  if (cfg.mode !== 'sunucu') return { ok: true, skip: true };
  const r = await localReq('/api/guncelleme/hazirla', { to });
  if (r.file && fs.existsSync(r.file)) { fs.mkdirSync(BACKUPS, { recursive: true }); fs.copyFileSync(r.file, path.join(BACKUPS, path.basename(r.file))); }
  return r;
}
function checkUpdates(manual) {
  if (!app.isPackaged) { if (manual) dialog.showMessageBox({ message: 'Geliştirme sürümünde güncelleme denetlenmez.' }); return; }
  try { updater = updater || require('electron-updater').autoUpdater; } catch (e) { return; }
  updater.autoDownload = true; updater.autoInstallOnAppQuit = false;
  if (!updater.__marifa) {
    updater.__marifa = true;
    updater.on('update-not-available', () => { if (manual) dialog.showMessageBox({ message: 'MARİFA güncel (' + app.getVersion() + ').' }); });
    updater.on('error', e => { if (manual) dialog.showMessageBox({ type: 'warning', message: 'Güncelleme denetlenemedi', detail: String(e && e.message || e) }); });
    updater.on('update-downloaded', async info => {
      const c = await dialog.showMessageBox(win, { type: 'info', buttons: ['Yedekle ve güncelle', 'Sonra'], defaultId: 0, cancelId: 1, title: 'Yeni sürüm hazır',
        message: 'MARİFA ' + info.version + ' hazır.', detail: 'Önce tüm verilerin şifreli yedeği alınacak (bu bilgisayardaki "MARIFA Yedekler" klasörüne ve bağlıysa Google Drive’a). Güncellemeden sonra veriler kontrol edilir; eksik bir şey olursa yedek kendiliğinden geri yüklenir.' });
      if (c.response !== 0) return;
      try { const b = await backupBeforeUpdate(info.version);
        if (!b.ok && !b.skip) { const w = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Yine de güncelle', 'Vazgeç'], cancelId: 1, message: 'Şifreli yedek alınamadı', detail: 'Ayarlar › Yedek ve güncelleme bölümünden otomatik yedek şifresi belirlemeniz önerilir.' }); if (w.response !== 0) return; }
      } catch (e) { const w = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Yine de güncelle', 'Vazgeç'], cancelId: 1, message: 'Yedek alınamadı', detail: String(e.message || e) }); if (w.response !== 0) return; }
      quitting = true; setImmediate(() => updater.quitAndInstall(false, true));
    });
  }
  updater.checkForUpdates().catch(() => {});
}

/* ---------- İlk açılış: çalışma biçimi seçimi ---------- */
function firstRun() {
  return new Promise(ok => {
    const w = new BrowserWindow({ width: 520, height: 600, resizable: false, title: 'MARİFA kurulumu', icon: icon(), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true } });
    w.setMenuBarVisibility(false); w.loadFile(path.join(__dirname, 'ilk.html'));
    ipcMain.handleOnce('ilk-sec', (e, c) => { cfg = { mode: c.mode === 'istemci' ? 'istemci' : 'sunucu', url: c.url || '' }; fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(CFGF, JSON.stringify(cfg)); w.close(); ok(); return true; });
    w.on('closed', () => { if (!cfg) app.quit(); });
  });
}

app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { if (cfg && cfg.mode !== 'sunucu') app.quit(); });
app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  if (!cfg) await firstRun();
  if (!cfg) return;
  if (cfg.mode === 'sunucu') { startServer(); app.setLoginItemSettings({ openAtLogin: true, args: ['--gizli'] }); }
  createWindow(); buildTray();
  setTimeout(() => checkUpdates(false), 30000); setInterval(() => checkUpdates(false), 6 * 3600e3);
});
