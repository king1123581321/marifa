// Capacitor'ün ürettiği Android projesine MARİFA ayarlarını uygular:
// - Sürüm numarası (etiketten) ve sürüm kodu (derleme numarasından)
// - Mağaza bilgisayarının kendi ürettiği sertifikayı ilk bağlantıda tanıyıp yalnızca ona güvenme (sertifika sabitleme)
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), A = path.join(R, 'android');
const v = JSON.parse(fs.readFileSync(path.join(R, 'package.json'), 'utf8')).version, code = parseInt(process.env.GITHUB_RUN_NUMBER || '1', 10) + 100;
const g = path.join(A, 'app', 'build.gradle'); let s = fs.readFileSync(g, 'utf8');
s = s.replace(/versionCode \d+/, 'versionCode ' + code).replace(/versionName "[^"]*"/, 'versionName "' + v + '"'); fs.writeFileSync(g, s);
const pkg = 'com.asyagmur.marifa', dir = path.join(A, 'app', 'src', 'main', 'java', ...pkg.split('.'));
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'MainActivity.java'), `package ${pkg};

import android.content.SharedPreferences;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.webkit.SslErrorHandler;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    final SharedPreferences prefs = getSharedPreferences("CapacitorStorage", MODE_PRIVATE);
    bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
      @Override
      public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
        // Yalnızca mağaza bilgisayarının sertifikası: ilk bağlantıda (kullanıcı adresi yazıp "Bağlan" dediğinde) kaydedilir, sonra yalnızca o kabul edilir.
        try {
          if (Build.VERSION.SDK_INT >= 29 && error.getCertificate() != null) {
            X509Certificate c = error.getCertificate().getX509Certificate();
            if (c != null) {
              byte[] d = MessageDigest.getInstance("SHA-256").digest(c.getEncoded());
              StringBuilder sb = new StringBuilder(); for (byte b : d) sb.append(String.format("%02x", b));
              String fp = sb.toString(), pin = prefs.getString("pin", "");
              if (pin.length() > 0 && pin.equals(fp)) { handler.proceed(); return; }
              if (pin.length() == 0 && "1".equals(prefs.getString("tofu", "0"))) { prefs.edit().putString("pin", fp).apply(); handler.proceed(); return; }
            }
          }
        } catch (Exception e) { }
        handler.cancel();
      }
    });
  }
}
`);
console.log('android ayarlandı', v, code);
