/* MARİFA telefon okuyucu: kamerayla barkod okur, kasadaki sepete gönderir. Giriş gerektirmez; yetki QR'daki tek kullanımlık anahtarla sınırlıdır. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const MOD = /[#&]m=foto/.test(location.hash) ? 'foto' : (function () { try { return sessionStorage.getItem('marifa.okut.m') || ''; } catch (e) { return ''; } })();
  try { sessionStorage.setItem('marifa.okut.m', MOD); } catch (e) {}
  const T = (location.hash.match(/t=([a-f0-9]{48})/) || [])[1] || (function () { try { return sessionStorage.getItem('marifa.okut') || ''; } catch (e) { return ''; } })();
  try { if (T) sessionStorage.setItem('marifa.okut', T); history.replaceState(null, '', location.pathname); } catch (e) {}
  const TL = k => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format((k || 0) / 100);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let SAY = 0, DONGU = false, BITTI = false, SON = { kod: '', at: 0 }, MESGUL = false, AKIS = null, DET = null, ZW = null, CAN = document.createElement('canvas'), AC = null;
  const GEC = [];

  async function api(yol, veri) {
    const r = await fetch(yol, veri ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-MRF': '1' }, body: JSON.stringify({ t: T, ...veri }) } : {});
    const j = await r.json().catch(() => ({}));
    if (j.bitti) bitir(); if (!r.ok) throw new Error(j.error || 'Bağlantı hatası'); return j;
  }
  function bitir() { BITTI = true; $('#ana').style.display = 'none'; $('#foto').style.display = 'none'; $('.sek').style.display = 'none'; $('#bitti').style.display = 'block'; durum('off', 'Bağlantı yok'); try { AKIS && AKIS.getTracks().forEach(t => t.stop()); } catch (e) {} }
  function durum(c, t) { $('#st').innerHTML = `<span class="dot ${c}"></span>${esc(t)}`; }
  function sepet(s) { $('#sepv').innerHTML = s ? `${s.adet} ürün · <b>${TL(s.tutarK)}</b>` : '—'; }
  function bip(ok) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.frequency.value = ok ? 1250 : 520; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .17); } catch (e) {} try { navigator.vibrate && navigator.vibrate(ok ? 60 : [40, 60, 40]); } catch (e) {} }
  function cerceve(c) { const f = $('#fr'); f.className = 'fr ' + c; setTimeout(() => f.className = 'fr', 600); }

  async function gonder(kod) {
    if (BITTI || !kod) return; MESGUL = true;
    try {
      const r = await api('/api/okut/gonder', { kod });
      if (r.urun) { bip(true); cerceve('ok'); $('#son').innerHTML = `<div class="t">✓ ${esc(r.urun.ad)}</div><div class="d">${esc(r.urun.v || '')}${r.urun.v ? ' · ' : ''}${TL(r.urun.fiyatK)}${r.urun.metre ? ' /m · metreyi kasada girin' : ''}</div>`; }
      else { bip(false); cerceve('no'); $('#son').innerHTML = `<div class="t">Kasaya gönderildi: ${esc(kod)}</div><div class="d">Bu barkod kayıtlı bir ürüne ait değil; kasada kontrol edin.</div>`; }
      SAY++; try { navigator.vibrate && navigator.vibrate(r.urun ? 40 : [60, 40, 60]); } catch (e) {} GEC.unshift({ ad: r.urun ? r.urun.ad : kod, f: r.urun ? TL(r.urun.fiyatK) : '?' }); GEC.length = Math.min(GEC.length, 8); $('#gecB').hidden = false; $('#gecB').textContent = 'Bu oturumda okutulan: ' + SAY + (SAY > GEC.length ? ' (son ' + GEC.length + ' gösteriliyor)' : '');
      $('#gec').innerHTML = GEC.map(g => `<div><span>${esc(g.ad)}</span><span>${esc(g.f)}</span></div>`).join('');
      if (r.sepet) setTimeout(yokla, 900);
    } catch (e) { if (!BITTI) { bip(false); $('#son').innerHTML = `<div class="t">Gönderilemedi</div><div class="d">${esc(e.message)}</div>`; } }
    finally { MESGUL = false; }
  }
  function okundu(kod) { kod = String(kod || '').trim(); if (!kod) return; const n = Date.now(); if (kod === SON.kod && n - SON.at < 2500) { SON.at = n; return; } SON = { kod, at: n }; gonder(kod); }

  async function kamera() {
    $('#kh').textContent = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('#kh').textContent = 'Bu tarayıcı kamerayı açamıyor. Sayfa https ile açılmalı; barkodu aşağıya elle de yazabilirsiniz.'; return; }
    try { try { AKIS && AKIS.getTracks().forEach(t => t.stop()); } catch (e) {} let kid = ''; try { kid = localStorage.getItem('marifa.okutKamera') || ''; } catch (e) {} AKIS = await navigator.mediaDevices.getUserMedia({ video: { ...(kid ? { deviceId: { exact: kid } } : { facingMode: { ideal: 'environment' } }), width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).catch(e => { if (kid) { try { localStorage.removeItem('marifa.okutKamera'); } catch (x) {} return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); } throw e; }); }
    catch (e) { $('#kh').textContent = 'Kamera izni verilmedi. Tarayıcı ayarlarından bu siteye kamera izni verin.'; return; }
    const v = $('#v'); v.srcObject = AKIS; try { await v.play(); } catch (e) {}
    $('#bas').style.display = 'none';
    try { const tr = AKIS.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {}; const b = $('#isik'); b.hidden = !cap.torch; if (cap.torch) { let on = false; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { on = !on; b.setAttribute('aria-pressed', String(on)); tr.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}); }; } if (cap.focusMode && cap.focusMode.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); } catch (e) {}
    try { const kam = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'), c = $('#cevir'); c.hidden = kam.length < 2;
      c.onclick = () => { const su = AKIS.getVideoTracks()[0].getSettings().deviceId, i = kam.findIndex(d => d.deviceId === su), n = kam[(i + 1) % kam.length]; try { localStorage.setItem('marifa.okutKamera', n.deviceId); } catch (e) {} kamera(); }; } catch (e) {}
    try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
    if (!DET && !ZW) await coz(); if (!DONGU) { DONGU = true; dongu(); }
  }
  async function coz() {
    if ('BarcodeDetector' in window) { try { const f = (await BarcodeDetector.getSupportedFormats()).filter(x => ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'code_93', 'itf', 'qr_code', 'data_matrix', 'codabar'].includes(x)); if (f.length) DET = new BarcodeDetector({ formats: f }); } catch (e) {} }
    if (!DET) { try { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/zxing-wasm-reader.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); ZW = window.ZXingWASM; ZW.prepareZXingModule({ overrides: { locateFile: (p, pre) => p.endsWith('.wasm') ? new URL('vendor/' + p, location.href).href : pre + p }, fireImmediately: true }); } catch (e) { $('#son').innerHTML = '<div class="t">Barkod okuyucu yüklenemedi</div><div class="d">Barkodu aşağıya elle yazabilirsiniz.</div>'; } }
  }
  async function kare() {
    const v = $('#v'); if (!v.videoWidth || MESGUL || document.hidden) return;
    const w = v.videoWidth, h = v.videoHeight, cw = Math.round(w * .9), ch = Math.round(h * .5), sx = Math.round((w - cw) / 2), sy = Math.round((h - ch) / 2), sc = Math.min(1, 1000 / cw);
    CAN.width = Math.round(cw * sc); CAN.height = Math.round(ch * sc); const x = CAN.getContext('2d', { willReadFrequently: true }); x.drawImage(v, sx, sy, cw, ch, 0, 0, CAN.width, CAN.height);
    if (DET) { const r = await DET.detect(CAN).catch(() => []); if (r && r[0]) okundu(r[0].rawValue); return; }
    if (ZW) { const r = await ZW.readBarcodes(x.getImageData(0, 0, CAN.width, CAN.height), { tryHarder: true, maxNumberOfSymbols: 1, formats: ['EAN-13', 'EAN-8', 'UPC-A', 'UPC-E', 'Code128', 'Code39', 'Code93', 'ITF', 'QRCode', 'DataMatrix', 'Codabar'] }).catch(() => []); const ok = (r || []).find(z => z.isValid && z.text); if (ok) okundu(ok.text); }
  }
  async function dongu() { while (!BITTI) { const t = Date.now(); try { await kare(); } catch (e) {} await new Promise(r => setTimeout(r, Math.max(60, 160 - (Date.now() - t)))); } }

  async function yokla() { if (BITTI) return; try { const r = await api('/api/okut/durum?t=' + T); $('#mg').textContent = (r.magaza || 'MARİFA').toLocaleUpperCase('tr'); durum(r.kasaAcik ? 'on' : '', r.kasaAcik ? 'Kasaya bağlı' : 'Kasa ekranı kapalı'); sepet(r.sepet); } catch (e) { if (!BITTI) durum('off', 'Bağlantı koptu'); } }

  /* ---- Fatura / irsaliye fotoğrafı ---- */
  let FN = 0, KAMERA = false;
  async function kucult(file) {
    let bm; try { bm = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { bm = await createImageBitmap(file); }
    const s = Math.min(1, 2000 / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); let q = .85, d = c.toDataURL('image/jpeg', q); while (d.length > 2.5e6 && q > .4) { q -= .15; d = c.toDataURL('image/jpeg', q); } return d;
  }
  async function fotoGonder(files) {
    for (const f of files) {
      if (!/^image\//.test(f.type || 'image/')) continue; FN++; const k = FN, el = document.createElement('div'); el.innerHTML = `<span>${k} · gönderiliyor</span>`; $('#fl').appendChild(el);
      try { const d = await kucult(f); el.style.backgroundImage = `url('${d}')`; await api('/api/okut/foto', { img: d }); el.querySelector('span').textContent = k + ' ✓'; bip(true); $('#fd').textContent = FN + ' sayfa bilgisayara gönderildi. Bitince bilgisayarda “Yapay zekâ ile oku”ya basın.'; }
      catch (e) { el.querySelector('span').textContent = k + ' ✗'; bip(false); $('#fd').textContent = 'Gönderilemedi: ' + e.message; }
    }
  }
  function sekme(m) { const f = m === 'foto'; $('#foto').style.display = f ? 'block' : 'none'; $('#ana').style.display = f ? 'none' : 'block'; $('#sf').classList.toggle('on', f); $('#sb').classList.toggle('on', !f); try { sessionStorage.setItem('marifa.okut.m', f ? 'foto' : ''); } catch (e) {} if (!f && !KAMERA) { KAMERA = true; kamera(); } }
  $('#sb').onclick = () => sekme(''); $('#sf').onclick = () => sekme('foto');
  ['#fc', '#fg'].forEach(s => $(s).addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; fotoGonder(fs); }));

  if (!T) { bitir(); return; }
  $('#ac').onclick = kamera;
  $('#el').addEventListener('submit', e => { e.preventDefault(); const i = $('#elk'), v = i.value.trim(); i.value = ''; if (v) gonder(v); });
  yokla(); setInterval(yokla, 3000);
  if (MOD === 'foto') sekme('foto'); else { KAMERA = true; kamera(); }
})();
