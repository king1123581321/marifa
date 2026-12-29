/* MARİFA internet sitesi: ürünler, sepet, iyzico ile kartla ödeme ya da "Ayırt, mağazadan al". Kart bilgisi bu siteye girilmez; iyzico'nun ödeme sayfasında alınır.
   Metre ürünlerde sepet miktarı santimetredir (en az 1 m, 0,5 m adım). Tutarlar kuruş. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), app = $('#app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TL = k => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format((k || 0) / 100);
  const okImg = s => typeof s === 'string' && /^\/api\/site\/foto\/[A-Za-z0-9_\-]+(\/[1-8])?\?v=\d+$/.test(s);
  let BILGI = null, URUN = [], Q = '', KAT = '', SEPET = {}, PANEL = '', SECILI = '', HATA = '', GONDER = false, FORM = {}, SIRA = '', STOKTA = false, ADET = 1, YON = '';
  // Ödeme yolları (Site paneli › Ödeme): kart (iyzico), havale/EFT, kapıda ödeme
  const ODM = () => (BILGI && BILGI.odemeler) || { kart: !!(BILGI && BILGI.odeme) };
  const odemeVar = () => !!(ODM().kart || ODM().havale || ODM().kapida);
  const yonler = () => [ODM().kart ? 'kart' : '', ODM().havale ? 'havale' : '', ODM().kapida ? 'kapida' : ''].filter(Boolean);
  const VT = () => (BILGI && BILGI.vitrin) || {};
  // Ziyaret sayacı: kişisel veri gönderilmez (yalnızca olay türü ve ürün kimliği)
  const olay = (t, id) => { try { fetch('/api/site/olay', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-MRF': '1' }, body: JSON.stringify({ t, id }) }).catch(() => {}); } catch (e) {} };
  const yerel = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  let PC = { w: '', h: '', p: 20, k: 2 };
  let FAV = new Set(yerel('marifa.fav') || []), SON = (yerel('marifa.son') || []).slice(0, 12);
  const favKaydet = () => yerel('marifa.fav', [...FAV]);
  // Türkçe harf duyarsız arama (ı/i, ş/s, ğ/g, ü/u, ö/o, ç/c)
  const norm = t => String(t || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/\s+/g, ' ').trim();
  const waNo = () => { let d = String((BILGI && BILGI.tel) || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '90' + d.slice(1); else if (d.length === 10) d = '90' + d; return /^905\d{9}$/.test(d) ? d : ''; };
  const urunUrl = u => location.origin + '/urun/' + encodeURIComponent(u.slug || u.id);
  const bas = t => esc(String(t || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toLocaleUpperCase('tr'));
  try { SEPET = JSON.parse(localStorage.getItem('marifa.sepet') || '{}') || {}; } catch (e) { SEPET = {}; }
  const sepetKaydet = () => { try { localStorage.setItem('marifa.sepet', JSON.stringify(SEPET)); } catch (e) {} };
  const urun = id => URUN.find(u => u.id === id || (u.slug && u.slug === id));
  const MT = u => u && u.u === 'm', ADIM = u => MT(u) ? 50 : 1, ILK = u => MT(u) ? 100 : 1, UST = u => MT(u) ? 5000 : 99;
  const tut = (u, q) => MT(u) ? Math.round(u.p * q / 100) : u.p * q;
  const mik = (u, q) => MT(u) ? new Intl.NumberFormat('tr-TR').format(q / 100) + ' m' : String(q);
  const fyt = u => TL(u.p) + (MT(u) ? ' / m' : '');
  const sinir = (u, q) => { const m = Math.min(q, u.stok, UST(u)); return MT(u) ? Math.floor(m / 50) * 50 : m; };
  const kalemler = () => Object.entries(SEPET).map(([id, q]) => ({ u: urun(id), q })).filter(x => x.u && x.u.stok >= ILK(x.u)).map(x => ({ ...x, q: sinir(x.u, x.q) })).filter(x => x.q >= ILK(x.u));
  function hesap() { const ks = kalemler(), ara = ks.reduce((a, k) => a + tut(k.u, k.q), 0), kargo = !ks.length ? 0 : BILGI.ucretsizK && ara >= BILGI.ucretsizK ? 0 : BILGI.kargoK || 0; return { ks, ara, kargo, tot: ara + kargo, adet: ks.reduce((a, k) => a + (MT(k.u) ? 1 : k.q), 0) }; }
  async function al(u) { const r = await fetch(u, { credentials: 'same-origin' }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Bağlantı hatası'), j); return j; }

  /* ---------- Yasal metinler (satıcı bilgileriyle doldurulur; hukukçunuza kontrol ettirin) ---------- */
  function satici() { const s = BILGI.satici || {}; return 'Satıcı: ' + (s.unvan || BILGI.magaza) + '\nAdres: ' + (s.adres || '') + '\nTelefon: ' + (s.tel || '') + '\nE-posta: ' + (s.eposta || '') + (s.vkn ? '\nVergi dairesi / no: ' + (s.vd || '') + ' ' + s.vkn : '') + (s.mersis ? '\nMERSİS no: ' + s.mersis : ''); }
  function aliciMetni() { const f = FORM; return 'Alıcı: ' + ((f.ad || '') + ' ' + (f.soyad || '')).trim() + '\nAdres: ' + [f.adres, f.ilce, f.il].filter(Boolean).join(', ') + '\nTelefon: ' + (f.tel || '') + '\nE-posta: ' + (f.eposta || ''); }
  function sepetMetni() { const h = hesap(); return h.ks.map(k => '• ' + k.u.n + (k.u.v ? ' (' + k.u.v + ')' : '') + ' × ' + mik(k.u, k.q) + ' = ' + TL(tut(k.u, k.q))).join('\n') + '\nKargo: ' + (h.kargo ? TL(h.kargo) : 'Ücretsiz') + '\nToplam (KDV dahil): ' + TL(h.tot); }
  const METIN = {
    onbilgi: () => ['ÖN BİLGİLENDİRME FORMU', satici(), aliciMetni(), 'Ürünler ve fiyatlar:\n' + sepetMetni(),
      'Ödeme: Kredi/banka kartı ile iyzico güvenli ödeme sayfası üzerinden. Kart bilgileriniz satıcıya iletilmez.',
      'Teslimat: Sipariş, ödemenin onaylanmasından sonra en geç ' + (BILGI.sure || '3 iş günü') + ' içinde kargoya verilir; yasal teslim süresi 30 gündür.',
      'Cayma hakkı: Ürünü teslim aldığınız tarihten itibaren 14 gün içinde gerekçe göstermeden cayma hakkınız vardır. Cayma bildiriminizi yukarıdaki e-posta ya da telefona iletebilirsiniz. Ölçüye göre hazırlanan, kişiye özel üretilen ve hijyen gereği ambalajı açılmış iç giyim/bebek ürünlerinde cayma hakkı yoktur (Mesafeli Sözleşmeler Yönetmeliği m.15).',
      'İade: Cayma bildiriminden itibaren 14 gün içinde ödeme, ödemenin yapıldığı karta iade edilir. Ürün, cayma bildiriminden itibaren 10 gün içinde satıcıya gönderilmelidir.',
      'Şikâyet ve itirazlar için Tüketici Hakem Heyeti ve Tüketici Mahkemelerine başvurabilirsiniz.'].join('\n\n'),
    mesafeli: () => ['MESAFELİ SATIŞ SÖZLEŞMESİ', 'Madde 1 – Taraflar\n' + satici() + '\n\n' + aliciMetni(),
      'Madde 2 – Konu\nİşbu sözleşme, alıcının satıcıya ait internet sitesinden elektronik ortamda siparişini verdiği aşağıdaki ürünlerin satışı ve teslimi ile ilgili olarak 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği hükümleri gereğince tarafların hak ve yükümlülüklerini düzenler.',
      'Madde 3 – Ürünler\n' + sepetMetni(),
      'Madde 4 – Teslimat\nÜrünler alıcının bildirdiği adrese kargo ile gönderilir. Teslim süresi yasal 30 günü geçemez. Kargo ücreti yukarıda belirtilmiştir.',
      'Madde 5 – Cayma hakkı\nAlıcı, ürünü teslim aldığı günden itibaren 14 gün içinde cayma hakkını kullanabilir. Ölçüye göre hazırlanan veya kişiye özel ürünlerde cayma hakkı yoktur.',
      'Madde 6 – Uyuşmazlık\nUyuşmazlıklarda, Ticaret Bakanlığınca ilan edilen parasal sınırlar dahilinde Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri yetkilidir.',
      'Madde 7 – Yürürlük\nAlıcı, siparişi onaylamakla bu sözleşmenin tüm koşullarını kabul etmiş sayılır. Sözleşme, sipariş tarihinde elektronik ortamda kurulmuştur.'].join('\n\n'),
    kvkk: () => ['KİŞİSEL VERİLERİN KORUNMASI AYDINLATMA METNİ', 'Veri sorumlusu: ' + ((BILGI.satici || {}).unvan || BILGI.magaza),
      'Ad, soyad, telefon, e-posta, adres ve (verdiyseniz) T.C. kimlik numaranız; siparişinizin alınması, ödemenin yapılması, faturalandırma, kargoya teslim ve sipariş hakkında bilgilendirme amaçlarıyla, sözleşmenin kurulması ve ifası ile hukuki yükümlülüklerin yerine getirilmesi hukuki sebeplerine dayanarak işlenir.',
      'Verileriniz yalnızca bu amaçlarla ödeme kuruluşu (iyzico), kargo firması ve yasal olarak yetkili kurumlarla paylaşılır. Kart bilgileriniz tarafımızca görülmez ve saklanmaz.',
      'KVKK m.11 kapsamındaki haklarınız (bilgi talep etme, düzeltme, silme, itiraz) için yukarıdaki iletişim bilgilerinden bize ulaşabilirsiniz.'].join('\n\n'),
    iade: () => ['İADE VE CAYMA', 'Teslim aldığınız tarihten itibaren 14 gün içinde ürünü kullanılmamış ve yeniden satılabilir halde iade edebilirsiniz. İade için ' + ((BILGI.satici || {}).eposta || '') + ' adresine ya da ' + ((BILGI.satici || {}).tel || '') + ' numarasına sipariş numaranızla yazın. Ücret iadesi, ürün bize ulaştıktan sonra en geç 14 gün içinde kartınıza yapılır. Ölçüye göre dikilen perde ve kişiye özel ürünler iade edilemez.'].join('\n\n')
  };
  METIN.kvkkAyirt = () => ['KİŞİSEL VERİLERİN KORUNMASI AYDINLATMA METNİ (AYIRTMA)', 'Veri sorumlusu: ' + ((BILGI.satici || {}).unvan || BILGI.magaza),
    'Ad, soyad, telefon ve (yazdıysanız) e-posta adresiniz; ürünlerin sizin adınıza ayrılması, kimliğinizin mağazada doğrulanması, ayırtmanızın hazır olduğunun ve süresinin bildirilmesi ile satışın tamamlanması amaçlarıyla, sözleşmenin kurulması ve ifası hukuki sebebine dayanarak işlenir. Kayıt mağazamızın müşteri listesine eklenir.',
    'Kapora ödüyorsanız ödeme iyzico üzerinden alınır; kart bilgileriniz tarafımızca görülmez. Bildirimler SMS ya da WhatsApp ile gönderilir. Verileriniz başka amaçla ve izniniz olmadan kampanya iletisi için kullanılmaz.',
    'KVKK m.11 kapsamındaki haklarınız (bilgi talep etme, düzeltme, silme, itiraz) için iletişim bilgilerimizden bize ulaşabilirsiniz.'].join('\n\n');
  const BASLIK = { kvkkAyirt: 'KVKK aydınlatma metni (ayırtma)', onbilgi: 'Ön bilgilendirme formu', mesafeli: 'Mesafeli satış sözleşmesi', kvkk: 'KVKK aydınlatma metni', iade: 'İade ve cayma' };

  /* ---------- Görünüm ---------- */
  function ust() { const h = hesap(); return (BILGI.test && ODM().kart ? '<div class="test">Deneme modu: kartınızdan para çekilmez.</div>' : '') + (VT().duyuru ? `<div class="duy" role="note">${esc(VT().duyuru)}</div>` : '') + `<header><div class="hd"><div class="brand" data-x="ana">${esc(BILGI.magaza.toLocaleUpperCase('tr'))}</div><button class="cartb fv" data-x="favlar" aria-label="Favorilerim" aria-pressed="${KAT === '♥'}">♥<i>${FAV.size}</i></button><button class="cartb" data-x="sepet" aria-label="Sepet">Sepet<i>${h.adet}</i></button></div></header>`; }
  function alt() { const s = BILGI.satici || {}; return `<footer><div class="ft"><b style="color:var(--ink)">${esc(s.unvan || BILGI.magaza)}</b><div>${esc(s.adres || '')}</div><div>${esc([s.tel, s.eposta].filter(Boolean).join(' · '))}</div>${s.vkn ? `<div>Vergi no: ${esc(s.vkn)}${s.mersis ? ' · MERSİS: ' + esc(s.mersis) : ''}</div>` : ''}<div>${Object.keys(BASLIK).filter(k => k !== 'kvkkAyirt').map(k => `<button data-x="metin" data-k="${k}">${BASLIK[k]}</button>`).join(' · ')}</div><div>Ödemeler iyzico güvencesiyle alınır. Kart bilgileriniz bize ulaşmaz.</div></div></footer>`; }
  function kart(u) { return `<article class="card"><div class="imk"><button class="im" data-x="urun" data-id="${esc(u.id)}" aria-label="${esc(u.alt || u.n)}" ${okImg(u.img) ? `data-bg="${esc(u.img)}"` : ''}>${okImg(u.img) ? '' : `<span class="ph2" aria-hidden="true">${bas(u.n)}</span>`}</button><button class="kalp" data-x="fav" data-id="${esc(u.id)}" aria-pressed="${FAV.has(u.id)}" aria-label="${FAV.has(u.id) ? 'Favorilerden çıkar' : 'Favorilere ekle'}">${FAV.has(u.id) ? '♥' : '♡'}</button>${(u.gal || []).length ? `<span class="rz">${(u.gal || []).length + 1} fotoğraf</span>` : ''}</div><div class="in"><h3><button class="tl" data-x="urun" data-id="${esc(u.id)}">${esc(u.n)}</button></h3>${u.v ? `<div class="mut">${esc(u.v)}</div>` : ''}<div class="pr">${fyt(u)}</div>${u.stok < ILK(u) ? '<div class="sold">Tükendi</div>' : !MT(u) && u.stok <= 3 ? `<div class="few">Son ${u.stok} adet</div>` : ''}<button class="btn a" data-x="${MT(u) ? 'urun' : 'ekle'}" data-id="${esc(u.id)}" ${u.stok >= ILK(u) ? '' : 'disabled'}>${MT(u) ? 'Metre seç' : 'Sepete ekle'}</button></div></article>`; }
  function vitrin() {
    const o = ODM(), g = [BILGI.ucretsizK ? ['🚚', TL(BILGI.ucretsizK) + ' üzeri kargo ücretsiz'] : odemeVar() ? ['🚚', 'Kargoya veriliş ' + (BILGI.sure || '1–3 iş günü')] : null, o.kart ? ['🔒', 'iyzico ile güvenli ödeme'] : null, o.havale ? ['🏦', 'Havale / EFT'] : null, o.kapida ? ['💵', 'Kapıda ödeme'] : null, ['↩', '14 gün içinde iade'], BILGI.ayirt ? ['🏬', 'Ayırt, mağazadan al'] : null].filter(Boolean), v = VT();
    return `<section class="hero"><div><h1>${esc(v.heroBaslik || BILGI.magaza)}</h1><p>${esc(v.heroAlt || BILGI.slogan || 'Ev tekstili · Züccaciye · Bebe giyim')}</p></div>${waNo() ? `<a class="btn wa" href="https://wa.me/${waNo()}?text=${encodeURIComponent('Merhaba, internet sitenizden yazıyorum.')}" target="_blank" rel="noopener">${esc(v.heroBtn || "WhatsApp'tan yazın")}</a>` : ''}</section>
      <ul class="guven">${g.map(([i, t]) => `<li><span aria-hidden="true">${i}</span>${esc(t)}</li>`).join('')}</ul>${bloklar()}`;
  }
  // Ana sayfa blokları: sırası ve görünürlüğü uygulamadaki Site paneli › Vitrin'den gelir
  const serit = (baslik, xs) => xs.length ? `<h2 class="bas">${esc(baslik)}</h2><div class="serit">${xs.map(u => `<button data-x="urun" data-id="${esc(u.id)}"><span class="im" ${okImg(u.img) ? `data-bg="${esc(u.img)}"` : ''}>${okImg(u.img) ? '' : `<span class="ph2">${bas(u.n)}</span>`}</span><span class="t">${esc(u.n)}</span><b>${fyt(u)}</b></button>`).join('')}</div>` : '';
  function bloklar() {
    const v = VT(), bl = (v.bloklar || [{ k: 'son', acik: true }]).filter(b => b.acik), stokta = URUN.filter(u => u.stok >= ILK(u));
    return bl.map(({ k }) => {
      if (k === 'one') return serit('Öne çıkanlar', (v.oneCikan || []).map(urun).filter(Boolean));
      if (k === 'yeni') return serit('Yeni gelenler', [...stokta].filter(u => u.t).sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, 10));
      if (k === 'indirim') return serit('İndirimdekiler', stokta.filter(u => u.e && u.e > u.p).slice(0, 10));
      if (k === 'kategori') { const ks = [...new Set(URUN.map(u => u.cat).filter(Boolean))]; return ks.length > 1 ? `<h2 class="bas">Kategoriler</h2><div class="katg">${ks.map(c => { const u = URUN.find(x => x.cat === c && okImg(x.img)); return `<button data-x="kat" data-k="${esc(c)}"><span class="im" ${u ? `data-bg="${esc(u.img)}"` : ''}>${u ? '' : `<span class="ph2">${bas(c)}</span>`}</span><span class="t">${esc(c)}</span></button>`; }).join('')}</div>` : ''; }
      if (k === 'son') return serit('Son baktıklarınız', SON.map(urun).filter(Boolean).slice(0, 8));
      return '';
    }).join('');
  }
  function liste() {
    const kats = [...new Set(URUN.map(u => u.cat).filter(Boolean))], q = norm(Q);
    let xs = URUN.filter(u => (!KAT || (KAT === '♥' ? FAV.has(u.id) : u.cat === KAT)) && (!STOKTA || u.stok >= ILK(u)) && (!q || q.split(' ').every(w => norm([u.n, u.v, u.cat, (u.et || []).join(' '), u.acik].join(' ')).includes(w))));
    if (SIRA === 'artan') xs = [...xs].sort((a, b) => a.p - b.p); else if (SIRA === 'azalan') xs = [...xs].sort((a, b) => b.p - a.p); else if (SIRA === 'yeni') xs = [...xs].sort((a, b) => String(b.t || '').localeCompare(String(a.t || '')));
    else xs = [...xs].sort((a, b) => (b.stok >= ILK(b)) - (a.stok >= ILK(a)));
    return `${!Q && !KAT ? vitrin() : ''}<input class="srch" type="search" placeholder="Ürün, renk ya da ölçü ara" aria-label="Ürün ara" value="${esc(Q)}" data-q="1">${kats.length > 1 || FAV.size ? `<div class="chips"><button data-x="kat" data-k="" aria-pressed="${!KAT}">Tümü</button>${FAV.size ? `<button data-x="kat" data-k="♥" aria-pressed="${KAT === '♥'}">♥ Favorilerim (${FAV.size})</button>` : ''}${kats.map(k => `<button data-x="kat" data-k="${esc(k)}" aria-pressed="${KAT === k}">${esc(k)}</button>`).join('')}</div>` : ''}
      <div class="arac"><span class="mut">${xs.length} ürün</span><label class="sw"><input type="checkbox" data-stokta="1" ${STOKTA ? 'checked' : ''}> Yalnızca stokta olanlar</label><select data-sira="1" aria-label="Sırala"><option value="" ${!SIRA ? 'selected' : ''}>Önerilen</option><option value="yeni" ${SIRA === 'yeni' ? 'selected' : ''}>En yeniler</option><option value="artan" ${SIRA === 'artan' ? 'selected' : ''}>Fiyat: düşükten yükseğe</option><option value="azalan" ${SIRA === 'azalan' ? 'selected' : ''}>Fiyat: yüksekten düşüğe</option></select></div>
      ${!Q && !KAT ? '<h2 class="bas">Tüm ürünler</h2>' : ''}<div class="grid">${xs.map(kart).join('') || `<p class="empty">${KAT === '♥' ? 'Henüz favori ürününüz yok. Beğendiğiniz ürünlerde ♡ simgesine dokunun.' : URUN.length ? 'Aradığınız ürün bulunamadı.' : 'Henüz satışta ürün yok.'}</p>`}</div>
`;
  }
  function sepetPaneli() {
    const h = hesap();
    return `<h2>Sepetim<button data-x="kapat" aria-label="Kapat">×</button></h2>${h.ks.length ? h.ks.map(k => `<div class="row">${okImg(k.u.img) ? `<img src="${k.u.img}" alt="">` : `<div class="ph"><span class="ph2" style="font-size:18px;border-radius:10px">${bas(k.u.n)}</span></div>`}<div style="flex:1"><div style="font-weight:600">${esc(k.u.n)}</div>${MT(k.u) ? '<div class="mut" style="font-size:12px">Ölçüye kesilir · iade edilemez</div>' : ''}<div class="mut">${esc(k.u.v)} · ${fyt(k.u)}${MT(k.u) ? ' · ' + TL(tut(k.u, k.q)) : ''}</div></div><div class="qty"><button data-x="az" data-id="${esc(k.u.id)}" aria-label="Azalt">−</button><b>${mik(k.u, k.q)}</b><button data-x="ekle" data-id="${esc(k.u.id)}" aria-label="Arttır" ${k.q + ADIM(k.u) > Math.min(k.u.stok, UST(k.u)) ? 'disabled' : ''}>+</button></div></div>`).join('') +
      (BILGI.ucretsizK && odemeVar() ? `<div class="kb"><div>${h.ara >= BILGI.ucretsizK ? '🎉 Kargonuz ücretsiz' : TL(BILGI.ucretsizK - h.ara) + ' daha ekleyin, kargo ücretsiz olsun'}</div><i style="width:${Math.min(100, Math.floor(h.ara * 100 / BILGI.ucretsizK))}%"></i></div>` : '') +
      `<div style="margin-top:12px"><div class="tot"><span>Ara toplam</span><span>${TL(h.ara)}</span></div><div class="tot"><span>Kargo</span><span>${h.kargo ? TL(h.kargo) : 'Ücretsiz'}</span></div><div class="tot b"><span>Toplam</span><span>${TL(h.tot)}</span></div></div>
      ${odemeVar() ? `<button class="btn a w" style="margin-top:12px" data-x="odeme">🚚 Kargo ile gönderin · ${esc(yonler().map(y => ({ kart: 'kart', havale: 'havale/EFT', kapida: 'kapıda ödeme' })[y]).join(' / '))}</button>` : ''}
      ${BILGI.ayirt ? `<button class="btn w" style="margin-top:8px" data-x="ayirt">🏬 Ayırt, mağazadan al${BILGI.ayirt.kaporaYuzde ? ' · %' + BILGI.ayirt.kaporaYuzde + ' kapora' : ' · ödemeyi mağazada yap'}</button><p class="mut" style="margin:6px 0 0">Ürünler ${BILGI.ayirt.saat} saat sizin için ayrılır; kargo ücreti yok.</p>` : ''}
      ${!odemeVar() && !BILGI.ayirt ? '<p class="err">Sipariş şu an alınamıyor.</p>' : ''}` : '<p class="empty">Sepetiniz boş.</p>'}`;
  }
  const alan = (n, l, t, x) => `<label class="f"><span>${l}</span><input name="${n}" ${t || ''} value="${esc(FORM[n] || '')}" ${x || ''}></label>`;
  function odemePaneli() {
    const h = hesap();
    return `<h2>Teslimat ve ödeme<button data-x="sepet" aria-label="Geri">‹</button></h2><form id="of" novalidate>
      <div class="two">${alan('ad', 'Ad', 'autocomplete="given-name" required')}${alan('soyad', 'Soyad', 'autocomplete="family-name" required')}</div>
      <div class="two">${alan('tel', 'Cep telefonu', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="05XX XXX XX XX" required')}${alan('eposta', 'E-posta', 'type="email" autocomplete="email" required')}</div>
      <div class="two">${alan('il', 'İl', 'autocomplete="address-level1" required')}${alan('ilce', 'İlçe', 'autocomplete="address-level2" required')}</div>
      <label class="f"><span>Açık adres</span><textarea name="adres" rows="3" autocomplete="street-address" required>${esc(FORM.adres || '')}</textarea></label>
      ${alan('tc', 'T.C. kimlik no (isteğe bağlı, fatura için)', 'inputmode="numeric" maxlength="11"')}
      <label class="f"><span>Sipariş notu (isteğe bağlı)</span><input name="not" maxlength="200" value="${esc(FORM.not || '')}"></label>
      ${(() => { const ys = yonler(); if (!ys.includes(YON)) YON = ys[0] || ''; const kp = ODM().kapida || {}, asim = kp.ustK && h.tot + (kp.ucretK || 0) > kp.ustK; return ys.length > 1 ? `<fieldset class="yon"><legend>Ödeme yöntemi</legend>${ys.map(y => `<label class="chk"><input type="radio" name="yon" value="${y}" ${YON === y ? 'checked' : ''} ${y === 'kapida' && asim ? 'disabled' : ''}><span>${{ kart: '💳 Kredi / banka kartı (iyzico)', havale: '🏦 Havale / EFT', kapida: '💵 Kapıda ödeme' + (kp.ucretK ? ' (+' + TL(kp.ucretK) + ' hizmet bedeli)' : '') }[y]}${y === 'kapida' && asim ? ' · en çok ' + TL(kp.ustK) + ' tutarındaki siparişlerde' : ''}</span></label>`).join('')}</fieldset>` : ''; })()}
      <div class="tot b"><span>Ödenecek tutar</span><span>${TL(h.tot + (YON === 'kapida' ? ((ODM().kapida || {}).ucretK || 0) : 0))}</span></div>
      ${YON === 'havale' ? `<p class="mut">Siparişi onaylayınca IBAN bilgisi gösterilir. Ödemeyi ${esc((ODM().havale || {}).gun || 3)} gün içinde açıklamaya sipariş numarasını yazarak gönderin; ödeme gelince siparişiniz hazırlanır.</p>` : ''}
      <label class="chk"><input type="checkbox" name="onbilgi" ${FORM.onbilgi ? 'checked' : ''}><span><button type="button" class="lnk" data-x="metin" data-k="onbilgi" style="border:0;background:none;color:var(--acc);padding:0;text-decoration:underline;cursor:pointer">Ön bilgilendirme formunu</button> okudum, onaylıyorum.</span></label>
      <label class="chk"><input type="checkbox" name="mesafeli" ${FORM.mesafeli ? 'checked' : ''}><span><button type="button" data-x="metin" data-k="mesafeli" style="border:0;background:none;color:var(--acc);padding:0;text-decoration:underline;cursor:pointer">Mesafeli satış sözleşmesini</button> okudum, onaylıyorum.</span></label>
      <label class="chk"><input type="checkbox" name="kvkk" ${FORM.kvkk ? 'checked' : ''}><span><button type="button" data-x="metin" data-k="kvkk" style="border:0;background:none;color:var(--acc);padding:0;text-decoration:underline;cursor:pointer">KVKK aydınlatma metnini</button> okudum.</span></label>
      ${HATA ? `<div class="err" role="alert">${esc(HATA)}</div>` : ''}
      <button class="btn a w" type="submit" ${GONDER ? 'disabled' : ''}>${GONDER ? (YON === 'kart' ? 'Ödeme sayfası açılıyor…' : 'Sipariş gönderiliyor…') : YON === 'havale' ? 'Siparişi onayla (havale/EFT)' : YON === 'kapida' ? 'Siparişi onayla (kapıda ödeme)' : 'Kartla öde (iyzico)'}</button>
      ${YON === 'kart' ? '<p class="mut" style="text-align:center">Kart bilgilerinizi iyzico’nun güvenli sayfasında gireceksiniz.</p>' : ''}</form>`;
  }
  function ayirtPaneli() {
    const h = hesap(), a = BILGI.ayirt || {}, kap = a.kaporaYuzde ? Math.floor(h.ara * a.kaporaYuzde / 100) : 0;
    return `<h2>Ayırt, mağazadan al<button data-x="sepet" aria-label="Geri">‹</button></h2><form id="af" novalidate>
      <p class="mut" style="margin-top:0">Ürünleri ${esc(a.saat)} saat sizin adınıza ayırıyoruz. Mağazaya gelip ayırtma kodunuzu gösterin${kap ? '; kalan tutarı mağazada ödersiniz' : ', ödemeyi mağazada yapın'}.${a.adres ? '<br>📍 ' + esc(a.adres) : ''}</p>
      <div class="two">${alan('ad', 'Ad', 'autocomplete="given-name" required')}${alan('soyad', 'Soyad', 'autocomplete="family-name" required')}</div>
      <div class="two">${alan('tel', 'Cep telefonu', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="05XX XXX XX XX" required')}${alan('eposta', kap ? 'E-posta (kapora için)' : 'E-posta (isteğe bağlı)', 'type="email" autocomplete="email"' + (kap ? ' required' : ''))}</div>
      <input name="web" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
      <div class="tot"><span>Ürünler</span><span>${TL(h.ara)}</span></div>${kap ? `<div class="tot b"><span>Şimdi ödenecek kapora</span><span>${TL(kap)}</span></div>` : '<div class="tot b"><span>Mağazada ödenecek</span><span>' + TL(h.ara) + '</span></div>'}
      <label class="chk"><input type="checkbox" name="kvkk" ${FORM.kvkk ? 'checked' : ''}><span><button type="button" data-x="metin" data-k="kvkkAyirt" style="border:0;background:none;color:var(--acc);padding:0;text-decoration:underline;cursor:pointer">KVKK aydınlatma metnini</button> okudum.</span></label>
      <label class="chk"><input type="checkbox" name="wa" ${FORM.wa ? 'checked' : ''}><span>Ayırtmam ve fırsatlar hakkında WhatsApp’tan mesaj alabilirim (isteğe bağlı).</span></label>
      <label class="chk"><input type="checkbox" name="mkt" ${FORM.mkt ? 'checked' : ''}><span>Kampanya ve indirimlerden SMS/e-posta ile haberdar olmak istiyorum — ticari elektronik ileti onayı (isteğe bağlı).</span></label>
      ${HATA ? `<div class="err" role="alert">${esc(HATA)}</div>` : ''}
      <button class="btn a w" type="submit" ${GONDER ? 'disabled' : ''}>${GONDER ? 'Gönderiliyor…' : kap ? 'Kaporayı öde ve ayırt' : 'Ayırt'}</button></form>`;
  }
  function kodPaneli() {
    return `<h2>Telefonunuzu doğrulayın<button data-x="ayirt" aria-label="Geri">‹</button></h2><form id="kf" novalidate><p class="mut" style="margin-top:0">${esc(FORM.tel || '')} numarasına 6 haneli bir kod gönderdik.</p>
      <label class="f"><span>Doğrulama kodu</span><input name="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>${HATA ? `<div class="err" role="alert">${esc(HATA)}</div>` : ''}
      <button class="btn a w" type="submit" ${GONDER ? 'disabled' : ''}>${GONDER ? 'Doğrulanıyor…' : 'Doğrula ve ayırt'}</button></form>`;
  }
  function urunPaneli() { const u = urun(SECILI); if (!u) return ''; return `<h2>${esc(u.n)}<button data-x="kapat" aria-label="Kapat">×</button></h2><div class="pd"><div><div class="im" id="galAna" style="${okImg(u.img) ? `background-image:url('${u.img}')` : ''}">${okImg(u.img) ? '' : `<span class="ph2" style="font-size:56px">${bas(u.n)}</span>`}</div>${(u.gal || []).filter(okImg).length && okImg(u.img) ? `<p class="mut" style="font-size:12px;margin:6px 0 0">Bazı görseller yapay zekâ ile oluşturulmuştur; ürün mağazadaki haliyle teslim edilir.</p><div class="gal">${[u.img, ...u.gal.filter(okImg)].map((g, i) => `<button data-x="galGor" data-g="${esc(g)}" aria-label="Fotoğraf ${i + 1}" style="background-image:url('${g}')"></button>`).join('')}</div>` : ''}</div><div>${u.v ? `<p class="mut">${esc(u.v)}</p>` : ''}<div class="pr" style="font-size:24px">${fyt(u)}</div>${u.stok < ILK(u) ? '<p class="sold">Tükendi</p>' : !MT(u) && u.stok <= 3 ? `<p class="few">Son ${u.stok} adet</p>` : '<p class="mut">Stokta' + (MT(u) ? ' · ' + mik(u, u.stok) : '') + '</p>'}${u.acik ? u.acik.split(/\n+/).map(t => `<p>${esc(t)}</p>`).join('') : ''}${(u.oz || []).length ? `<ul>${u.oz.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${u.bk ? `<p class="mut">Bakım: ${esc(u.bk)}</p>` : ''}
      ${MT(u) && u.stok >= 100 ? perdeHesap(u) : ''}${MT(u) ? '<p class="mut" style="font-size:13px">✂ Ölçüye kesilen kumaş iade edilemez; kesimden önce ölçünüzü kontrol edin.</p>' : ''}${MT(u) && u.stok >= 100 ? `<label class="f"><span>Kaç metre?</span><select id="mq">${Array.from({ length: (Math.min(u.stok, 5000) - 100) / 50 + 1 | 0 }, (_, i) => 100 + i * 50).map(q => `<option value="${q}">${mik(u, q)} · ${TL(tut(u, q))}</option>`).join('')}</select></label>` : ''}${!MT(u) && u.stok > 1 ? `<div class="adet"><span class="mut">Adet</span><div class="qty"><button data-x="adet" data-d="-1" aria-label="Azalt" ${ADET <= 1 ? 'disabled' : ''}>−</button><b aria-live="polite">${ADET}</b><button data-x="adet" data-d="1" aria-label="Arttır" ${ADET >= Math.min(u.stok, 99) ? 'disabled' : ''}>+</button></div></div>` : ''}<button class="btn a w" data-x="ekle" data-id="${esc(u.id)}" data-adet="1" ${u.stok >= ILK(u) ? '' : 'disabled'}>Sepete ekle</button>
      <div class="pdb"><button class="btn l" data-x="fav" data-id="${esc(u.id)}" aria-pressed="${FAV.has(u.id)}">${FAV.has(u.id) ? '♥ Favorilerde' : '♡ Favorilere ekle'}</button><button class="btn l" data-x="paylas" data-id="${esc(u.id)}">Paylaş</button>${waNo() ? `<a class="btn l" href="https://wa.me/${waNo()}?text=${encodeURIComponent('Merhaba, şu ürünü sormak istiyorum: ' + u.n + (u.v ? ' (' + u.v + ')' : '') + ' ' + urunUrl(u))}" target="_blank" rel="noopener">WhatsApp'tan sor</a>` : ''}</div>
      <p class="mut">Kargoya veriliş: ${esc(BILGI.sure || '1–3 iş günü')}${BILGI.ayirt ? ' · Mağazadan teslim alabilirsiniz' : ''}</p></div></div>${benzer(u)}`; }
  /* Perde kumaş hesaplayıcı (santimetre, tam sayı): gereken metre = korniş eni × pile + kanat başına 10 cm yan payı, 50 cm'ye yukarı */
  const kumasEni = u => { const m = String((u.v || '') + ' ' + (u.n || '')).match(/(?:en[ıi]?\s*:?\s*)?(\d{3})\s*cm/i) || String(u.v || '').match(/\b(1[0-9]{2}|2[0-9]{2}|3[0-2][0-9])\b/); const n = m ? +m[1] : 0; return n >= 100 && n <= 330 ? n : 0; };
  function pcSonuc(u) { const w = Math.floor(+PC.w || 0), h = Math.floor(+PC.h || 0); if (!(w >= 30 && w <= 2000)) return '<p class="mut" style="margin:6px 0 0">Korniş ya da pencere enini santimetre olarak yazın.</p>';
    const ham = Math.ceil(w * PC.p / 10) + PC.k * 10, cm = Math.max(100, Math.ceil(ham / 50) * 50), yeter = cm <= u.stok, en = kumasEni(u), boy = h ? h + 15 : 0;
    return `<div class="pcs"><div>Gereken kumaş: <b>${mik(u, cm)}</b> · ${TL(tut(u, cm))}</div>${en && boy ? `<div class="${boy <= en ? 'mut' : 'few'}">${boy <= en ? `Boy uygun: ${h} cm perde için ${boy} cm gerekir, kumaş eni ${en} cm.` : `Dikkat: ${h} cm boy için ${boy} cm gerekir, bu kumaşın eni ${en} cm. Mağazamıza danışın.`}</div>` : ''}${yeter ? `<button class="btn a w" style="margin-top:8px" data-x="pcEkle" data-id="${esc(u.id)}" data-cm="${cm}">${mik(u, cm)} sepete ekle</button>` : `<p class="sold">Stokta ${mik(u, u.stok)} var; daha fazlası için bize yazın.</p>`}<p class="mut" style="font-size:12px;margin:6px 0 0">Hesap yaklaşıktır; dikim ücreti dahil değildir.${waNo() ? ' Dikimli perde için WhatsApp’tan yazabilirsiniz.' : ''}</p></div>`; }
  function perdeHesap(u) { return `<details class="pc" ${PC.w ? 'open' : ''}><summary>📐 Perde için kaç metre gerekir?</summary><div class="two"><label class="f"><span>Korniş eni (cm)</span><input data-pc="w" inputmode="numeric" value="${esc(PC.w)}" placeholder="ör. 300"></label><label class="f"><span>Perde boyu (cm, isteğe bağlı)</span><input data-pc="h" inputmode="numeric" value="${esc(PC.h)}" placeholder="ör. 250"></label></div>
      <div class="two"><label class="f"><span>Pile sıklığı</span><select data-pc="p">${[[10, 'Pilesiz (1:1)'], [20, 'Normal (1:2)'], [25, 'Sık (1:2,5)'], [30, 'Çok sık (1:3)']].map(([v, t]) => `<option value="${v}" ${PC.p === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f"><span>Kanat</span><select data-pc="k"><option value="1" ${PC.k === 1 ? 'selected' : ''}>Tek kanat</option><option value="2" ${PC.k === 2 ? 'selected' : ''}>İki kanat</option></select></label></div><div id="pcSonuc">${pcSonuc(u)}</div></details>`; }
  function benzer(u) { const xs = URUN.filter(x => x.id !== u.id && x.cat === u.cat && x.stok >= ILK(x)).slice(0, 8); return xs.length ? `<h3 class="bas">Benzer ürünler</h3><div class="serit">${xs.map(x => `<button data-x="urun" data-id="${esc(x.id)}"><span class="im" ${okImg(x.img) ? `style="background-image:url('${x.img}')"` : ''}>${okImg(x.img) ? '' : `<span class="ph2">${bas(x.n)}</span>`}</span><span class="t">${esc(x.n)}</span><b>${fyt(x)}</b></button>`).join('')}</div>` : ''; }
  function sonuc() {
    const h = location.hash, s = h.match(/^#siparis=([A-Za-z0-9\-]+)/), e = h.match(/^#odeme=(.*)$/), y = h.match(/^#ayirt=(AY-\d{4}-\d{4})$/);
    if (y) { if (!sessionStorage.getItem('marifa.temiz.' + y[1])) { SEPET = {}; sepetKaydet(); try { sessionStorage.setItem('marifa.temiz.' + y[1], '1'); } catch (x) {} } const a = BILGI.ayirt || {};
      return `<div class="okb"><h2 style="margin-top:0">Ürünleriniz ayrıldı 🎉</h2><p>Ayırtma kodunuz:</p><p style="font-size:30px;font-weight:800;letter-spacing:2px;margin:4px 0">${esc(y[1])}</p><p>Mağazamıza gelip bu kodu gösterin${a.saat ? '; ürünler ' + esc(a.saat) + ' saat ayrılı kalır' : ''}. Hazır olunca SMS ile haber veririz.${a.adres ? '<br>📍 ' + esc(a.adres) : ''}</p><button class="btn" data-x="ana">Alışverişe devam et</button></div>`; }
    if (s) { if (!sessionStorage.getItem('marifa.temiz.' + s[1])) { SEPET = {}; sepetKaydet(); try { sessionStorage.setItem('marifa.temiz.' + s[1], '1'); } catch (x) {} } let ek = null; try { ek = JSON.parse(sessionStorage.getItem('marifa.sip.' + s[1]) || 'null'); } catch (x) {}
      const hv = ek && ek.yontem === 'havale' && ek.havale;
      const ac = hv ? `<p>Lütfen <b>${esc(TL(ek.tutarK))}</b> tutarını <b>${esc(hv.gun)} gün</b> içinde aşağıdaki hesaba gönderin ve <b>açıklamaya ${esc(s[1])}</b> yazın. Ödeme gelince siparişiniz hazırlanır.</p><div class="iban"><div>${esc(hv.banka || 'Banka')}</div><div><b>${esc(hv.alici)}</b></div><div class="ib">${esc(hv.iban)}</div><button class="btn" data-x="ibanKopya" data-t="${esc(hv.iban.replace(/\s+/g, ''))}">IBAN'ı kopyala</button></div>`
        : ek && ek.yontem === 'kapida' ? `<p>Ödemeyi (${esc(TL(ek.tutarK))}) ürünleri teslim alırken kapıda yapacaksınız. Siparişiniz kargoya verildiğinde SMS ile bilgi vereceğiz.</p>`
        : '<p>Ödemeniz onaylandı. Siparişiniz hazırlanıp kargoya verildiğinde size SMS ile bilgi vereceğiz.</p>';
      return `<div class="okb"><h2 style="margin-top:0">Siparişiniz alındı 🎉</h2><p>Sipariş numaranız: <b>${esc(s[1])}</b></p>${ac}<button class="btn" data-x="ana">Alışverişe devam et</button></div>`; }
    if (e) { let m = ''; try { m = decodeURIComponent(e[1]); } catch (x) {} return `<div class="okb" style="background:#fdecea;color:var(--bad)"><h2 style="margin-top:0">Ödeme tamamlanamadı</h2><p>${esc(m && m !== 'hata' ? m : 'Kartınızdan para çekilmedi. Lütfen tekrar deneyin ya da başka bir kart kullanın.')}</p><button class="btn" data-x="sepet">Sepete dön</button></div>`; }
    return '';
  }
  function ciz() {
    if (!BILGI) return;
    document.title = BILGI.magaza + ' · Online mağaza';
    const sc = sonuc(); let pn = '';
    if (PANEL === 'sepet') pn = sepetPaneli(); else if (PANEL === 'odeme') pn = odemePaneli(); else if (PANEL === 'urun') pn = urunPaneli(); else if (PANEL === 'ayirt') pn = ayirtPaneli(); else if (PANEL === 'kod') pn = kodPaneli(); else if (PANEL.startsWith('metin:')) { const k = PANEL.slice(6); pn = `<h2>${BASLIK[k]}<button data-x="${FORM._geri || 'kapat'}" aria-label="Kapat">×</button></h2><div class="doc">${esc(METIN[k]())}</div>`; }
    const odak = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.q, pos = odak ? document.activeElement.selectionStart : 0;
    app.innerHTML = ust() + `<main>${sc || liste()}</main>` + alt() + (pn ? `<div class="ov" data-x="disari"><div class="pn${PANEL === 'urun' || PANEL.startsWith('metin:') ? ' md' : ''}" role="dialog" aria-modal="true">${pn}</div></div>` : '');
    if (odak) { const i = $('[data-q]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } }    tembel();
  }
  // Ürün fotoğrafları ekrana yaklaşınca yüklenir (uzun listede veri ve pil tasarrufu)
  let GOZ = null;
  function tembel() {
    const xs = document.querySelectorAll('[data-bg]'); if (!xs.length) return;
    const yukle = el => { const u = el.dataset.bg; if (okImg(u)) el.style.backgroundImage = "url('" + u + "')"; el.removeAttribute('data-bg'); };
    if (!('IntersectionObserver' in window)) return xs.forEach(yukle);
    GOZ = GOZ || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { GOZ.unobserve(e.target); yukle(e.target); } }), { rootMargin: '300px' });
    xs.forEach(el => GOZ.observe(el));
  }
  function duyur(m) { let d = document.getElementById('duyuru'); if (!d) { d = document.createElement('div'); d.id = 'duyuru'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite'); d.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(d); } d.textContent = ''; setTimeout(() => d.textContent = m, 50); }
  function formAl2(f) { for (const el of f.elements) if (el.name) FORM[el.name] = el.type === 'checkbox' ? el.checked : el.value; }
  function formAl() { const a = $('#af'); if (a) return formAl2(a); const f = $('#of'); if (!f) return; for (const el of f.elements) if (el.name) FORM[el.name] = el.type === 'checkbox' ? el.checked : el.value; }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
    if (x === 'disari' && e.target !== b) return;
    if (PANEL === 'odeme' || PANEL === 'ayirt') formAl();
    if (x === 'ana') { location.hash = ''; PANEL = ''; } else if (x === 'sepet') { if (location.hash.startsWith('#odeme=')) location.hash = ''; PANEL = 'sepet'; HATA = ''; }
    else if (x === 'kapat' || x === 'disari') { if (PANEL === 'urun') try { history.replaceState(null, '', location.pathname); } catch (e) {} PANEL = ''; }
    else if (x === 'kat') KAT = b.dataset.k;
    else if (x === 'urun') { const u = urun(b.dataset.id); if (!u) return; SECILI = u.id; olay('u', u.id); PANEL = 'urun'; ADET = 1; SON = [u.id, ...SON.filter(i => i !== u.id)].slice(0, 12); yerel('marifa.son', SON); try { history.replaceState(null, '', '#urun=' + (u.slug || u.id)); } catch (e) {} const p = document.querySelector('.pn'); if (p) p.scrollTop = 0; }
    else if (x === 'fav') { const id = b.dataset.id; if (FAV.has(id)) FAV.delete(id); else FAV.add(id); favKaydet(); duyur(FAV.has(id) ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı'); if (KAT === '♥' && !FAV.size) KAT = ''; }
    else if (x === 'favlar') { KAT = KAT === '♥' ? '' : '♥'; PANEL = ''; location.hash = ''; }
    else if (x === 'adet') { const u = urun(SECILI); ADET = Math.max(1, Math.min(u ? Math.min(u.stok, 99) : 1, ADET + (+b.dataset.d))); }
    else if (x === 'paylas') { const u = urun(b.dataset.id); if (!u) return; const url = urunUrl(u); if (navigator.share) navigator.share({ title: u.n, url }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => duyur('Bağlantı kopyalandı')).catch(() => {}); return; }
    else if (x === 'galGor') { const g = b.dataset.g, a = document.getElementById('galAna'); if (a && okImg(g)) a.style.backgroundImage = `url('${g}')`; return; }
    else if (x === 'ekle') { const u = urun(b.dataset.id); if (!u || u.stok < ILK(u)) return; const mq = PANEL === 'urun' && MT(u) && $('#mq'); SEPET[u.id] = sinir(u, mq ? (SEPET[u.id] || 0) + (+mq.value) : b.dataset.adet && PANEL === 'urun' ? (SEPET[u.id] || 0) + ADET : SEPET[u.id] ? SEPET[u.id] + ADIM(u) : ILK(u)); sepetKaydet(); olay('s'); duyur(u.n + ' sepete eklendi'); if (PANEL !== 'sepet') PANEL = 'sepet'; }
    else if (x === 'az') { const id = b.dataset.id, u = urun(id); SEPET[id] = (SEPET[id] || 0) - ADIM(u); if (SEPET[id] < ILK(u)) delete SEPET[id]; sepetKaydet(); }
    else if (x === 'pcEkle') { const u = urun(b.dataset.id), cm = +b.dataset.cm; if (!u || !(cm >= 100)) return; SEPET[u.id] = sinir(u, (SEPET[u.id] || 0) + cm); sepetKaydet(); duyur(u.n + ' sepete eklendi'); PANEL = 'sepet'; }
    else if (x === 'odeme') { PANEL = 'odeme'; HATA = ''; }
    else if (x === 'ayirt') { PANEL = 'ayirt'; HATA = ''; }
    else if (x === 'metin') { e.preventDefault(); FORM._geri = PANEL === 'odeme' ? 'odemeye' : PANEL === 'ayirt' ? 'ayirt' : 'kapat'; PANEL = 'metin:' + b.dataset.k; }
    else if (x === 'odemeye') PANEL = 'odeme';
    else if (x === 'ibanKopya') { if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.t || '').then(() => duyur('IBAN kopyalandı')).catch(() => {}); return; }
    ciz();
  });
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.q) { Q = e.target.value; ciz(); } });
  const pcGuncelle = e => { const k = (e.target.dataset || {}).pc; if (!k) return false; const v = k === 'w' || k === 'h' ? String(e.target.value).replace(/\D/g, '').slice(0, 4) : +e.target.value; if (PC[k] === v) return true; PC[k] = v; const u = urun(SECILI), o = document.getElementById('pcSonuc'); if (u && o) o.innerHTML = pcSonuc(u); return true; };
  document.addEventListener('input', e => { pcGuncelle(e); });
  document.addEventListener('change', e => { if (pcGuncelle(e)) return; if (e.target.name === 'yon') { formAl(); YON = e.target.value; HATA = ''; return ciz(); } const d = e.target.dataset || {}; if (d.sira) { SIRA = e.target.value; ciz(); } else if (d.stokta) { STOKTA = e.target.checked; ciz(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && PANEL) { if (PANEL === 'odeme') formAl(); PANEL = PANEL.startsWith('metin:') && FORM._geri === 'odemeye' ? 'odeme' : PANEL.startsWith('metin:') && FORM._geri === 'ayirt' ? 'ayirt' : ''; ciz(); } });
  async function gonder(yol, veri) { const r = await fetch(yol, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MRF': '1' }, body: JSON.stringify(veri) }); const j = await r.json().catch(() => ({})); return { r, j }; }
  let AYBID = '';
  function ayirtBitti(j) { if (j.url) { if (!/^https:\/\//.test(j.url)) throw new Error('Ödeme adresi geçersiz'); location.href = j.url; return; } GONDER = false; PANEL = ''; location.hash = '#ayirt=' + j.no; ciz(); }
  document.addEventListener('submit', async e => {
    if (e.target.id === 'af' || e.target.id === 'kf') { e.preventDefault(); if (GONDER) return; const af = e.target.id === 'af';
      if (af) { formAl2(e.target); if (!hesap().ks.length) { HATA = 'Sepetiniz boş.'; return ciz(); } } GONDER = true; HATA = ''; ciz();
      try {
        const { r, j } = af ? await gonder('/api/site/ayirt', { sepet: hesap().ks.map(k => ({ id: k.u.id, q: k.q })), musteri: { ad: FORM.ad, soyad: FORM.soyad, tel: FORM.tel, eposta: FORM.eposta }, onay: { kvkk: !!FORM.kvkk, wa: !!FORM.wa, mkt: !!FORM.mkt }, web: FORM.web || '' })
          : await gonder('/api/site/ayirt-dogrula', { bid: AYBID, kod: (e.target.elements.kod || {}).value || '' });
        if (!r.ok) { HATA = j.error || 'Ayırtma yapılamadı.'; GONDER = false; if (r.status === 409) yukle(); return ciz(); }
        if (j.dogrula) { AYBID = j.bid; GONDER = false; PANEL = 'kod'; return ciz(); }
        ayirtBitti(j);
      } catch (x) { HATA = 'Bağlantı hatası, lütfen tekrar deneyin.'; GONDER = false; ciz(); }
      return; }
    if (e.target.id !== 'of') return; e.preventDefault(); formAl(); if (GONDER) return;
    const h = hesap(); if (!h.ks.length) { HATA = 'Sepetiniz boş.'; return ciz(); }
    GONDER = true; HATA = ''; ciz();
    const govde = { sepet: h.ks.map(k => ({ id: k.u.id, q: k.q })), musteri: { ad: FORM.ad, soyad: FORM.soyad, tel: FORM.tel, eposta: FORM.eposta, il: FORM.il, ilce: FORM.ilce, adres: FORM.adres, tc: FORM.tc, not: FORM.not }, onay: { onbilgi: !!FORM.onbilgi, mesafeli: !!FORM.mesafeli, kvkk: !!FORM.kvkk } };
    if (YON === 'havale' || YON === 'kapida') {
      try {
        const r = await fetch('/api/site/siparis', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MRF': '1' }, body: JSON.stringify({ ...govde, yontem: YON }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.no) { HATA = j.error || 'Sipariş gönderilemedi.'; GONDER = false; if (r.status === 409) yukle(); return ciz(); }
        try { sessionStorage.setItem('marifa.sip.' + j.no, JSON.stringify({ yontem: j.yontem, tutarK: j.tutarK, havale: j.havale })); } catch (x) {}
        GONDER = false; PANEL = ''; location.hash = '#siparis=' + encodeURIComponent(j.no); ciz(); return;
      } catch (x) { HATA = 'Bağlantı hatası, lütfen tekrar deneyin.'; GONDER = false; return ciz(); }
    }
    try {
      const r = await fetch('/api/site/odeme', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MRF': '1' }, body: JSON.stringify({ sepet: h.ks.map(k => ({ id: k.u.id, q: k.q })), musteri: { ad: FORM.ad, soyad: FORM.soyad, tel: FORM.tel, eposta: FORM.eposta, il: FORM.il, ilce: FORM.ilce, adres: FORM.adres, tc: FORM.tc, not: FORM.not }, onay: { onbilgi: !!FORM.onbilgi, mesafeli: !!FORM.mesafeli, kvkk: !!FORM.kvkk } }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) { HATA = j.error || 'Ödeme başlatılamadı.'; GONDER = false; if (r.status === 409) yukle(); return ciz(); }
      if (!/^https:\/\//.test(j.url)) throw new Error('Ödeme adresi geçersiz');
      location.href = j.url;
    } catch (x) { HATA = 'Bağlantı hatası, lütfen tekrar deneyin.'; GONDER = false; ciz(); }
  });
  window.addEventListener('hashchange', () => { PANEL = ''; const m = location.hash.match(/^#urun=([a-z0-9-]{1,80})$/); if (m && urun(m[1])) { SECILI = urun(m[1]).id; PANEL = 'urun'; } ciz(); });
  window.addEventListener('pageshow', ev => { if (ev.persisted) { GONDER = false; ciz(); } });

  async function yukle() {
    try { const [b, u] = await Promise.all([al('/api/site/bilgi'), al('/api/site/urunler')]); BILGI = b; URUN = u.urunler || []; if (!sessionStorage.getItem('marifa.z')) { olay('z'); try { sessionStorage.setItem('marifa.z', '1'); } catch (x) {} } const m = location.hash.match(/^#urun=([a-z0-9-]{1,80})$/); if (m && urun(m[1])) { SECILI = urun(m[1]).id; PANEL = 'urun'; } ciz(); }
    catch (e) { app.innerHTML = `<p class="empty">${e.kapali ? 'Online mağazamız şu an kapalı. Lütfen daha sonra tekrar deneyin.' : 'Mağaza şu an açılamadı. Lütfen sayfayı yenileyin.'}</p>`; }
  }
  yukle(); setInterval(() => { if (!PANEL && !document.hidden) al('/api/site/urunler').then(u => { URUN = u.urunler || []; ciz(); }).catch(() => {}); }, 120e3);
})();
