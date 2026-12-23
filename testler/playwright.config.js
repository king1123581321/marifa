const path = require('path'), os = require('os');
const HOME = path.join(os.tmpdir(), 'marifa-test-' + Date.now());
module.exports = {
  testDir: __dirname, timeout: 120000, retries: 0, reporter: [['list']],
  outputDir: path.join(__dirname, 'cikti', 'sonuc'),
  use: { baseURL: 'http://localhost:8080', screenshot: 'only-on-failure' },
  // Tüm tarayıcılar: Chrome/Edge (Chromium), Firefox, Safari (WebKit) — masaüstü ve telefon boyutu
  projects: [
    { name: 'chrome', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } } },
    { name: 'edge-telefon', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 1280, height: 800 } } },
    { name: 'safari', use: { browserName: 'webkit', viewport: { width: 1280, height: 800 } } },
    { name: 'safari-iphone', use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }
  ],
  workers: 1,
  webServer: {
    command: 'node ' + JSON.stringify(path.join(__dirname, '..', 'server', 'server.js')),
    url: 'http://localhost:8080/api/surum', reuseExistingServer: false, timeout: 30000,
    env: { MARIFA_HOME: HOME, MARIFA_PUBLIC: path.join(__dirname, '..', 'web') }
  }
};
