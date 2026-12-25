// Uzaktan sözleşme imzası (girişsiz; bağlantıdaki tek kullanımlık anahtarla)
(function () {
  const t = (location.hash.match(/t=([a-f0-9]{48})/) || [])[1] || '', $ = s => document.querySelector(s), show = (s, on) => $(s).classList.toggle('hide', !on);
  const TL = k => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
  const fD = s => s ? s.split('-').reverse().join('.') : '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const call = async (p, b) => { const r = await fetch(p, b ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-mrf': '1' }, body: JSON.stringify(b), credentials: 'omit' } : { credentials: 'omit' }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Bağlantı hatası (' + r.status + ')'); return j; };
  const hata = m => { show('#hata', true); $('#hataT').textContent = m; show('#icerik', false); };
  // İmza çizgileri nokta listesi olarak saklanır: ekran döndürülünce ya da boyut değişince yeniden çizilir,
  // gönderilen görüntü cihazın piksel yoğunluğundan bağımsız sabit 900×300 boyuttadır (sunucu sınırı 500 KB).
  let cv, ctx, ciz = false, bos = true, CZ = [], W = 0, H = 0;
  function boya(c, x, w, h) { x.clearRect(0, 0, w, h); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#000'; const k = w / (W || w);
    for (const s of CZ) { if (s.length === 1) { x.beginPath(); x.arc(s[0][0] * k, s[0][1] * k, 1.4 * k, 0, 7); x.fill(); continue; }
      for (let i = 1; i < s.length; i++) { const [a, b, p] = s[i - 1], [c2, d, q] = s[i]; x.lineWidth = Math.max(1.2, 1.6 + 2.2 * ((p + q) / 2)) * k; x.beginPath(); x.moveTo(a * k, b * k); x.lineTo(c2 * k, d * k); x.stroke(); } } }
  function olcu() { const r = cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); if (!r.width) return; const eskiW = W; W = r.width; H = r.height;
    if (eskiW && eskiW !== W) CZ = CZ.map(s => s.map(([x, y, p]) => [x * W / eskiW, y * W / eskiW, p]));
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); boya(cv, ctx, W, H); }
  function pad() {
    cv = $('#cv'); olcu(); window.addEventListener('resize', olcu);
    const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, e.pressure && e.pointerType !== 'mouse' ? e.pressure : .5]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); ciz = true; bos = false; cv.setPointerCapture(e.pointerId); CZ.push([pt(e)]); boya(cv, ctx, W, H); });
    cv.addEventListener('pointermove', e => { if (!ciz) return; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const s = CZ[CZ.length - 1]; for (const x of ev) s.push(pt(x)); boya(cv, ctx, W, H); });
    ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { ciz = false; }));
    $('#sil').onclick = () => { CZ = []; bos = true; boya(cv, ctx, W, H); };
    $('#geri').onclick = () => { CZ.pop(); bos = !CZ.length; boya(cv, ctx, W, H); };
  }
  function disa() { const c = document.createElement('canvas'); c.width = 900; c.height = Math.round(900 * H / W) || 300; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); boya(c, x, c.width, c.height);
    // boya() beyaz zemini silmesin diye: önce çiz, sonra arkasına beyaz koy
    const c2 = document.createElement('canvas'); c2.width = c.width; c2.height = c.height; const y = c2.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, c2.width, c2.height); y.drawImage(c, 0, 0); return c2.toDataURL('image/png'); }
  async function ac() {
    if (!t) return hata('Bağlantı eksik. Mağazadan yeni bağlantı isteyin.');
    let d; try { d = await call('/api/basvuru/ac?t=' + t); } catch (e) { return hata(e.message); }
    if (d.tur !== 'imza') return hata('Bu bağlantı bir sözleşme imzası için değil.');
    $('#mg').textContent = d.magaza; if (d.kind === 'imza-kefil') $('#bas').textContent = 'Taksit sözleşmesi · kefil imzası';
    if (d.st !== 'bekle') { show('#son', true); return; }
    const b = d.belge; $('#ust').textContent = 'Belge no: ' + b.no + ' · ' + fD(b.tarih) + ' · ' + (d.kind === 'imza-kefil' ? 'Kefil: ' + b.kefil + ' · Borçlu: ' : '') + b.musteri;
    $('#tab').innerHTML = b.satirlar.map(l => `<tr><td>${esc(l.ad)}<br><span class="muted">${esc(l.mik)}</span></td><td class="r">${TL(l.tutar)}</td></tr>`).join('') + `<tr class="t"><td>Toplam</td><td class="r">${TL(b.toplam)}</td></tr>` + (b.pesinat ? `<tr><td>Peşinat</td><td class="r">${TL(b.pesinat)}</td></tr>` : '');
    $('#tak').innerHTML = b.taksit.map((i, k) => `<tr><td>${k + 1}. taksit · ${fD(i.vade)}</td><td class="r">${TL(i.tutar)}</td></tr>`).join('');
    $('#metin').textContent = b.metin || ''; show('#icerik', true); pad();
  }
  $('#gonder').onclick = async () => {
    $('#e').textContent = ''; if (bos || CZ.reduce((a, s) => a + s.length, 0) < 8) { $('#e').textContent = 'Lütfen imza alanına imzanızı atın.'; return; }
    $('#gonder').disabled = true;
    try { await call('/api/basvuru/imzala', { t, img: disa(), ad: $('#ad').value, onay: $('#onay').checked }); show('#icerik', false); show('#son', true); window.scrollTo(0, 0); }
    catch (x) { $('#e').textContent = x.message; } finally { $('#gonder').disabled = false; }
  };
  ac();
})();
