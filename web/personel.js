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
  const ep = $('#epB'); if (ep) ep.onclick = () => { const i = $('#f [name=eposta]'), e = i.inputMode === 'tel'; i.inputMode = e ? 'email' : 'tel'; i.placeholder = e ? 'ayse@ornek.com' : '05XX XXX XX XX'; ep.textContent = e ? 'telefonla kaydol' : 'e-postayla kaydol'; i.value = ''; i.focus(); };
  const kad = x => { x = x.trim().toLowerCase(); if (x.includes('@')) return x; const d = x.replace(/\D/g, ''); return /^(90|0)?5\d{9}$/.test(d) ? '0' + d.slice(-10) : x; };
  $('#f').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, v = n => f.elements[n].value, b = $('#gb'); $('#err').textContent = '';
    if (v('ad').trim().length < 3) return $('#err').textContent = 'Adınızı ve soyadınızı yazın.';
    { const k = kad(v('eposta')); if (!k.includes('@') && !/^05\d{9}$/.test(k)) return $('#err').textContent = 'Cep telefonunuzu 05XX XXX XX XX biçiminde ya da e-postanızı yazın.'; }
    if (v('sifre') !== v('sifre2')) return $('#err').textContent = 'Şifreler aynı değil.';
    if (!f.elements.kvkk.checked) return $('#err').textContent = 'Aydınlatma metnini onaylayın.';
    b.disabled = true; b.textContent = 'Açılıyor…';
    try {
      const r = await al('/api/katil/gonder', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MRF': '1' }, body: JSON.stringify({ t, ad: v('ad'), eposta: v('eposta'), sifre: v('sifre'), sifre2: v('sifre2'), kvkk: true }) });
      f.classList.add('hide'); $('#okT').textContent = r.onay ? 'Yönetici onaylayınca “' + kad(v('eposta')) + '” ve şifrenizle giriş yapabilirsiniz.' : 'Şimdi “' + kad(v('eposta')) + '” ve şifrenizle giriş yapabilirsiniz.';
      $('#ok').classList.remove('hide');
    } catch (x) { $('#err').textContent = x.message; b.disabled = false; b.textContent = 'Hesabımı aç'; }
  });
})();
