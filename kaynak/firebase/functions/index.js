// MARİFA – isteğe bağlı fatura / etiket okuma fonksiyonu.
// Yalnızca "owner" ve "admin" rolündeki kullanıcılar çağırabilir. Anthropic API anahtarı sunucuda gizli tutulur.
// Kurulum: KURULUM.md › 7. adım (Blaze planı gerekir).
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
admin.initializeApp();
const KEY = defineSecret('ANTHROPIC_API_KEY');
// Yalnızca kendi Firebase Hosting adresleriniz çağırabilir (proje kimliği otomatik eklenir).
const PID = process.env.GCLOUD_PROJECT || '';
const ALLOWED = [`https://${PID}.web.app`, `https://${PID}.firebaseapp.com`].concat((process.env.EXTRA_ORIGINS || '').split(',').filter(Boolean));
const DAILY = +(process.env.AI_DAILY_LIMIT || 60);

exports.aiRead = onRequest(
  { secrets: [KEY], cors: ALLOWED, enforceAppCheck: false, region: 'europe-west1', memory: '512MiB', timeoutSeconds: 120, maxInstances: 2 },
  async (req, res) => {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Yalnızca POST' });
    try {
      const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const user = await admin.auth().verifyIdToken(token, true); // iptal edilmiş oturumlar da reddedilir
      if (!user.email_verified) return res.status(403).json({ error: 'E-posta doğrulanmamış' });
      const u = await admin.firestore().doc('users/' + user.uid).get();
      const chat = req.body && req.body.chat;
      if (!u.exists || !(chat ? ['owner', 'admin', 'staff'] : ['owner', 'admin']).includes(u.data().role)) return res.status(403).json({ error: 'Yetkiniz yok' });
      if (u.data().mfa && !(user.firebase && user.firebase.sign_in_second_factor)) return res.status(403).json({ error: 'İki adımlı doğrulama gerekli' });
      // Kişi başı günlük sınır: kötüye kullanım ve fatura şişmesine karşı
      const day = new Date().toISOString().slice(0, 10), lim = admin.firestore().doc(`aiuse/${user.uid}_${day}`);
      const n = await admin.firestore().runTransaction(async t => { const d = await t.get(lim); const c = (d.exists ? d.data().n : 0) + 1; t.set(lim, { n: c, uid: user.uid, day }); return c; });
      if (n > DAILY) return res.status(429).json({ error: 'Günlük okuma sınırı doldu' });

      if (chat) { // Bölüm asistanları: metin sohbeti
        const sys = String(chat.system || '').slice(0, 20000), msgs = Array.isArray(chat.messages) ? chat.messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 30000) })) : [];
        if (!msgs.length) return res.status(400).json({ error: 'Geçersiz istek' });
        const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': KEY.value(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 2000, system: sys, messages: msgs }) });
        const j = await r.json(); if (!r.ok) return res.status(502).json({ error: (j.error && j.error.message) || 'Yapay zeka yanıt vermedi' });
        return res.json({ text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') });
      }
      const { prompt, images } = req.body || {};
      if (typeof prompt !== 'string' || prompt.length > 8000 || !Array.isArray(images) || images.length < 1 || images.length > 2)
        return res.status(400).json({ error: 'Geçersiz istek' });
      for (const i of images) if (!/^image\/(jpeg|png|webp)$/.test(i.type) || typeof i.data !== 'string' || i.data.length > 6e6)
        return res.status(400).json({ error: 'Geçersiz görsel' });

      const content = [
        ...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })),
        { type: 'text', text: prompt + '\n\nYalnızca istenen JSON nesnesini döndür, başka metin yazma.' }
      ];
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': KEY.value(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 4000, messages: [{ role: 'user', content }] })
      });
      const j = await r.json();
      if (!r.ok) return res.status(502).json({ error: (j.error && j.error.message) || 'Yapay zeka yanıt vermedi' });
      const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
      const a = text.indexOf('{'), b = text.lastIndexOf('}');
      if (a < 0 || b <= a) return res.status(502).json({ error: 'Okunabilir yanıt gelmedi' });
      return res.json(JSON.parse(text.slice(a, b + 1)));
    } catch (e) {
      const code = e && e.code && String(e.code).startsWith('auth/') ? 401 : 500;
      return res.status(code).json({ error: code === 401 ? 'Oturum geçersiz' : 'Sunucu hatası' });
    }
  });
