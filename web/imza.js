// Uzaktan sözleşme imzası (girişsiz; bağlantıdaki tek kullanımlık anahtarla)
(function () {
  const t = (location.hash.match(/t=([a-f0-9]{48})/) || [])[1] || '', $ = s => document.querySelector(s), show = (s, on) => $(s).classList.toggle('hide', !on);
  const TL = k => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
  const fD = s => s ? s.split('-').reverse().join('.') : '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const call = async (p, b) => { const r = await fetch(p, b ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-mrf': '1' }, body: JSON.stringify(b), credentials: 'omit' } : { credentials: 'omit' }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Bağlantı hatası (' + r.status + ')'); return j; };
  const hata = m => { show('#hata', true); $('#hataT').textContent = m; show('#icerik', false); };
  let cv, ctx, ciz = false, bos = true;
  function pad() {
    cv = $('#cv'); const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; ctx = cv.getContext('2d'); ctx.scale(d, d); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000';
    const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.addEventListener('pointerdown', e => { ciz = true; bos = false; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); ctx.beginPath(); ctx.moveTo(x, y); });
    cv.addEventListener('pointermove', e => { if (!ciz) return; const [x, y] = pt(e); ctx.lineTo(x, y); ctx.stroke(); });
    ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { ciz = false; }));
    $('#sil').onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); bos = true; };
  }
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
    $('#e').textContent = ''; if (bos) { $('#e').textContent = 'Lütfen imza alanına imzanızı atın.'; return; }
    $('#gonder').disabled = true;
    try { await call('/api/basvuru/imzala', { t, img: cv.toDataURL('image/png'), ad: $('#ad').value, onay: $('#onay').checked }); show('#icerik', false); show('#son', true); window.scrollTo(0, 0); }
    catch (x) { $('#e').textContent = x.message; } finally { $('#gonder').disabled = false; }
  };
  ac();
})();
