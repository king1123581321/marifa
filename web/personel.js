/* QR ile personel kaydı (girişsiz sayfa): davet anahtarı adres çubuğunda #t= ile gelir, sunucuya yalnızca istek gövdesinde gider. */
(function () {
  const $ = s => document.querySelector(s), t = (location.hash.match(/t=([a-f0-9]{48})/) || [])[1] || '';
  const hata = m => { $('#hataT').textContent = m; $('#hata').classList.remove('hide'); $('#f').classList.add('hide'); };
  async function al(u, o) { const r = await fetch(u, { credentials: 'omit', cache: 'no-store', ...o }); let j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok) throw new Error(j.error || 'Bağlantı hatası, tekrar deneyin.'); return j; }
  if (!t) return hata('Davet bağlantısı eksik. Yöneticinin gösterdiği QR kodu yeniden okutun.');
  history.replaceState(null, '', location.pathname); // anahtar geçmişte/ekran görüntüsünde kalmasın
  al('/api/katil/ac?t=' + t).then(d => {
    $('#mg').textContent = d.magaza; $('#rolB').textContent = d.rol ? 'Hesabınız “' + d.rol + '” olarak açılacak.' : 'Hesabınız açıldıktan sonra yönetici onaylayınca giriş yapabilirsiniz.';
    $('#f').classList.remove('hide'); $('#f [name=ad]').focus();
  }).catch(e => hata(e.message));
  $('#f').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, v = n => f.elements[n].value, b = $('#gb'); $('#err').textContent = '';
    if (v('ad').trim().length < 3) return $('#err').textContent = 'Adınızı ve soyadınızı yazın.';
    if (v('sifre') !== v('sifre2')) return $('#err').textContent = 'Şifreler aynı değil.';
    if (!f.elements.kvkk.checked) return $('#err').textContent = 'Aydınlatma metnini onaylayın.';
    b.disabled = true; b.textContent = 'Açılıyor…';
    try {
      const r = await al('/api/katil/gonder', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MRF': '1' }, body: JSON.stringify({ t, ad: v('ad'), eposta: v('eposta'), sifre: v('sifre'), sifre2: v('sifre2'), kvkk: true }) });
      f.classList.add('hide'); $('#okT').textContent = r.onay ? 'Yönetici onaylayınca “' + v('eposta').trim().toLowerCase() + '” ve şifrenizle giriş yapabilirsiniz.' : 'Şimdi “' + v('eposta').trim().toLowerCase() + '” ve şifrenizle giriş yapabilirsiniz.';
      $('#ok').classList.remove('hide');
    } catch (x) { $('#err').textContent = x.message; b.disabled = false; b.textContent = 'Hesabımı aç'; }
  });
})();
