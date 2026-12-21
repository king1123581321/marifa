document.getElementById('f').addEventListener('submit', async e => {
  e.preventDefault(); const f = new FormData(e.target), mode = f.get('m'), url = String(f.get('u') || '').trim();
  if (mode === 'istemci' && !/^https:\/\/\S+$/.test(url)) { alert('Sunucu adresini https:// ile başlayarak yazın.'); return; }
  await window.marifaMasaustu.ilkSec({ mode, url });
});
