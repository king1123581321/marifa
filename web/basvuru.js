// Müşteri öz-kayıt sayfası (girişsiz; bağlantıdaki tek kullanımlık anahtarla çalışır)
(function () {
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
    else if (durum.st === 'dolu') { $('#telM').textContent = durum.tel; show('#dog', true); }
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
  ac();
})();
