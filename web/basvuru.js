// Müşteri öz-kayıt sayfası (girişsiz; bağlantıdaki tek kullanımlık anahtarla çalışır)
// Kalıcı QR (#k=): sunucudan 24 saatlik tek kullanımlık anahtar alınır, sayfa o anahtarla yeniden açılır.
(function () {
  const k = (location.hash.match(/k=([a-f0-9]{48})/) || [])[1]; if (!k) return;
  fetch('/api/basvuru/kalici-ac?k=' + k, { credentials: 'omit' }).then(r => r.json().then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => {
    if (!ok || !j.t) { document.body.insertAdjacentHTML('afterbegin', '<p style="padding:20px;font:16px system-ui;color:#b00">' + String((j && j.error) || 'Bağlantı açılamadı.').replace(/</g, '&lt;') + '</p>'); return; }
    location.replace(location.pathname + '#t=' + j.t); location.reload();
  }).catch(() => document.body.insertAdjacentHTML('afterbegin', '<p style="padding:20px;font:16px system-ui;color:#b00">Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.</p>'));
})();
(function () {
  if (/[#&]k=/.test(location.hash)) return;
  const t = (location.hash.match(/t=([a-f0-9]{48})/) || [])[1] || '', $ = s => document.querySelector(s);
  const show = (id, on) => $(id).classList.toggle('hide', !on);
  const call = async (p, b) => { const r = await fetch(p, b ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-mrf': '1' }, body: JSON.stringify(b), credentials: 'omit' } : { credentials: 'omit' }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Bağlantı hatası (' + r.status + ')'); return j; };
  const hata = m => { show('#hata', true); $('#hataT').textContent = m; show('#f', false); show('#dog', false); };
  const VARS = 'Veri sorumlusu: {MAGAZA}\n\nBu formda verdiğiniz ad soyad, kimlik, iletişim ve adres bilgileriniz; taksitli satış sözleşmesinin kurulması ve ifası, ödemelerin takibi ve yasal yükümlülüklerin (fatura, vergi mevzuatı) yerine getirilmesi amacıyla, 6698 sayılı KVKK md. 5/2-(c) ve (ç) kapsamında işlenir.\n\nVerileriniz yalnızca mağaza yetkilileri tarafından görülür; yasal zorunluluklar dışında üçüncü kişilerle paylaşılmaz. Sözleşme süresi ve yasal saklama süreleri boyunca saklanır.\n\nWhatsApp/SMS bilgilendirmesi ve kampanya mesajları yalnızca ayrıca onay vermeniz halinde gönderilir; onayınızı istediğiniz zaman geri alabilirsiniz.\n\nKVKK md. 11 kapsamındaki haklarınız (bilgi talep etme, düzeltme, silme, itiraz) için mağazaya başvurabilirsiniz.';
  let durum = null;
  async function ac() {
    if (!t) return hata('Bağlantı eksik. Mağazadaki QR kodu yeniden okutun.');
    try { durum = await call('/api/basvuru/ac?t=' + t); } catch (e) { return hata(e.message); }
    $('#mg').textContent = durum.magaza; document.title = durum.magaza + ' · Müşteri kaydı';
    $('#metin').textContent = (durum.metin || VARS).replace(/\{MAGAZA\}/g, durum.magaza);
    if (durum.st === 'bekle') show('#f', true);
    else if (durum.st === 'dolu') { $('#telM').textContent = durum.tel; show('#dog', true); if (durum.kalici && !$('#kNot')) $('#dog').insertAdjacentHTML('afterbegin', '<p id="kNot" style="background:#eef7ee;padding:10px;border-radius:10px">✓ Kaydınız mağazaya ulaştı. Telefonunuzu doğrulamak için mağaza size WhatsApp ya da SMS ile kod gönderecek; kodu aşağıya yazın. Bu sayfayı kapatsanız da mağazaya uğradığınızda kaydınız tamamlanır.</p>'); }
    else show('#son', true);
  }
  $('#f').addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target), o = {}; for (const [k, v] of f) o[k] = v; o.aydinlatma = !!f.get('aydinlatma'); o.wa = !!f.get('wa'); o.mkt = !!f.get('mkt');
    $('#e1').textContent = ''; $('#b1').disabled = true;
    try { await call('/api/basvuru/gonder', { t, form: o }); show('#f', false); await ac(); window.scrollTo(0, 0); }
    catch (x) { $('#e1').textContent = x.message; } finally { $('#b1').disabled = false; }
  });
  $('#b2').addEventListener('click', async () => {
    $('#e2').textContent = ''; $('#b2').disabled = true;
    try { await call('/api/basvuru/dogrula', { t, kod: $('#kod').value }); show('#dog', false); show('#son', true); }
    catch (x) { $('#e2').textContent = x.message; } finally { $('#b2').disabled = false; }
  });
  // Alan bazlı anlık denetim: hata alanın altında yazılır, ekran okuyucuya bildirilir; gönderimde ilk hatalı alana gidilir
  const tcOk = t => { if (!/^[1-9]\d{10}$/.test(t)) return false; const d = t.split('').map(Number), a = d[0] + d[2] + d[4] + d[6] + d[8], b = d[1] + d[3] + d[5] + d[7]; return ((a * 7 - b) % 10 + 10) % 10 === d[9] && d.slice(0, 10).reduce((x, y) => x + y, 0) % 10 === d[10]; };
  const telOk = p => { let s = String(p || '').replace(/\D/g, ''); if (s.startsWith('90') && s.length === 12) s = '0' + s.slice(2); if (s.length === 10 && s[0] === '5') s = '0' + s; return /^05\d{9}$/.test(s); };
  const KURAL = { ad: v => v.trim().split(/\s+/).filter(Boolean).length >= 2 ? '' : 'Adınızı ve soyadınızı yazın.', tc: v => !v || tcOk(v.replace(/\D/g, '')) ? '' : 'T.C. kimlik numarası geçersiz görünüyor.',
    tel: v => telOk(v) ? '' : 'Cep telefonu 05XX XXX XX XX biçiminde olmalı.', eposta: v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'E-posta adresi geçersiz.',
    il: v => v.trim() ? '' : 'İl gerekli.', ilce: v => v.trim() ? '' : 'İlçe gerekli.', adres: v => v.trim() ? '' : 'Açık adres gerekli.' };
  function denetle(el) { const k = KURAL[el.name]; if (!k) return ''; const m = k(el.value || ''); let n = document.getElementById('h_' + el.name);
    if (!n) { n = document.createElement('div'); n.id = 'h_' + el.name; n.className = 'err'; n.style.margin = '4px 0 0'; el.insertAdjacentElement('afterend', n); el.setAttribute('aria-describedby', n.id); }
    n.textContent = m; el.setAttribute('aria-invalid', m ? 'true' : 'false'); return m; }
  $('#f').addEventListener('blur', e => { if (e.target.name && KURAL[e.target.name] && e.target.value) denetle(e.target); }, true);
  $('#f').addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') denetle(e.target); });
  document.addEventListener('submit', e => { if (e.target.id !== 'f') return; let ilk = null; for (const el of e.target.elements) if (el.name && KURAL[el.name] && denetle(el) && !ilk) ilk = el;
    if (!ilk && !e.target.elements.aydinlatma.checked) { $('#e1').textContent = 'Aydınlatma metnini okuduğunuzu onaylayın.'; ilk = e.target.elements.aydinlatma; }
    if (ilk) { e.preventDefault(); e.stopImmediatePropagation(); ilk.focus(); } }, true);
  ac();
})();
