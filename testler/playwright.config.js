const path = require('path'), os = require('os');
const HOME = path.join(os.tmpdir(), 'marifa-test-' + Date.now());
module.exports = {
  testDir: __dirname, timeout: 60000, retries: 0, reporter: [['list']],
  outputDir: path.join(__dirname, 'cikti', 'sonuc'),
  use: { baseURL: 'http://localhost:8080', viewport: { width: 390, height: 844 }, screenshot: 'only-on-failure' },
  webServer: {
    command: 'node ' + JSON.stringify(path.join(__dirname, '..', 'server', 'server.js')),
    url: 'http://localhost:8080/api/surum', reuseExistingServer: false, timeout: 30000,
    env: { MARIFA_HOME: HOME, MARIFA_PUBLIC: path.join(__dirname, '..', 'web') }
  }
};
