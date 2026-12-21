// MARİFA Yerel: Firebase uyumlu istemci katmanı. Veriler bu ağdaki MARİFA bilgisayarında tutulur; internet gerekmez.
(function () {
  'use strict';
  // Telefon/tablet uygulaması: arayüz cihazda, veriler seçilen MARİFA sunucusunda (token ile)
  const NATIVE = !!window.MARIFA_NATIVE, BASE = NATIVE ? (localStorage.getItem('marifa.api') || '').replace(/\/+$/, '') : '';
  const TK = () => NATIVE ? localStorage.getItem('marifa.tok') : null;
  window.MARIFA_API_BASE = BASE;
  const H = { 'Content-Type': 'application/json', 'X-MRF': '1' };
  const err = (code, message) => Object.assign(new Error(message || code), { code });
  async function call(url, body, method) {
    let r; try { const h = Object.assign({}, H, NATIVE ? { 'X-MRF-Native': '1' } : {}, TK() ? { Authorization: 'Bearer ' + TK() } : {}); r = await fetch(BASE + url, { method: method || (body ? 'POST' : 'GET'), headers: h, credentials: NATIVE ? 'omit' : 'same-origin', body: body ? JSON.stringify(body) : undefined }); }
    catch (e) { throw err('unavailable', 'MARİFA bilgisayarına ulaşılamıyor'); }
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { const c = (j && j.error) || 'unknown'; throw err(/^auth\//.test(c) ? c : ({ 401: 'unauthenticated', 403: 'permission-denied', 409: 'aborted', 429: 'resource-exhausted', 503: 'unavailable' })[r.status] || c, j && j.error); }
    return j;
  }
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));

  /* ---------- Önbellek ve canlı akış ---------- */
  const CACHE = new Map();          // path -> {d, v}
  const COLW = new Map();           // collection -> Set(listener)
  const DOCW = new Map();           // path -> Set(listener)
  const LOADED = new Set();         // collection fully fetched
  let ES = null, live = false, opened = false;
  const colOf = p => p.split('/')[0];
  const dsnap = (p, fromCache) => { const x = CACHE.get(p); return { id: p.split('/').pop(), ref: docRef(p), exists: !!x, data: () => x ? clone(x.d) : undefined, metadata: { fromCache: !!fromCache, hasPendingWrites: false } }; };
  function notifyCol(c) { const s = COLW.get(c); if (!s) return; for (const l of s) l.fire(); }
  function notifyDoc(p) { const s = DOCW.get(p); if (s) for (const l of s) l.fire(); }
  function apply(p, d, v, force) {
    const cur = CACHE.get(p); if (!force && cur && v && cur.v > v) return false;
    if (d === null) { if (!cur) return false; CACHE.delete(p); } else CACHE.set(p, { d, v: v || 0 });
    return true;
  }
  function stream() {
    if (ES || !AUTH.user) return;
    ES = new EventSource(BASE + '/api/stream' + (TK() ? '?t=' + encodeURIComponent(TK()) : ''));
    ES.onopen = () => { live = true; if (opened) resync(); opened = true; for (const c of COLW.keys()) notifyCol(c); };
    ES.onmessage = e => { let ops; try { ops = JSON.parse(e.data); } catch (x) { return; } const cs = new Set(); for (const o of ops) if (apply(o.p, o.d, o.v)) { cs.add(colOf(o.p)); notifyDoc(o.p); } cs.forEach(notifyCol); };
    ES.onerror = () => { live = false; for (const c of COLW.keys()) notifyCol(c); };
  }
  async function resync() { for (const c of [...LOADED]) await fetchCol(c).catch(() => {}); for (const p of DOCW.keys()) await fetchDoc(p).catch(() => {}); }
  async function fetchCol(c) {
    const j = await call('/api/col?c=' + encodeURIComponent(c));
    const seen = new Set(); for (const x of j.docs) { const p = c + '/' + x.id; seen.add(p); apply(p, x.d, x.v, true); }
    for (const p of [...CACHE.keys()]) if (colOf(p) === c && !seen.has(p)) CACHE.delete(p);
    LOADED.add(c); notifyCol(c);
  }
  async function fetchDoc(p) { const j = await call('/api/get?p=' + encodeURIComponent(p)); if (j.exists) apply(p, j.d, j.v, true); else CACHE.delete(p); notifyDoc(p); return j; }

  /* ---------- Yazma ---------- */
  const SVT = { __sv: 'ts' };
  async function commit(ops) {
    const j = await call('/api/commit', { ops });
    const cs = new Set();
    for (const o of ops) { const v = j.vs[o.p]; let d = o.d; if (d !== null) { d = clone(d); stampTs(d); if (o.merge) d = Object.assign(clone((CACHE.get(o.p) || {}).d || {}), d); } apply(o.p, d, v, true); cs.add(colOf(o.p)); notifyDoc(o.p); }
    cs.forEach(notifyCol); return j;
  }
  function stampTs(o) { const t = new Date().toISOString(); (function w(x) { if (x && typeof x === 'object') for (const k of Object.keys(x)) { if (x[k] && x[k].__sv === 'ts') x[k] = t; else w(x[k]); } })(o); }
  async function write(ops) { try { return await commit(ops); } catch (e) { const cs = new Set(ops.map(o => colOf(o.p))); for (const c of cs) if (LOADED.has(c)) fetchCol(c).catch(() => {}); throw e; } }

  /* ---------- Firestore benzeri arayüz ---------- */
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  function listenerArgs(a, b, c) { return typeof a === 'function' ? [a, b] : [b, c]; }
  function docRef(p) {
    return {
      id: p.split('/').pop(), path: p,
      get: async () => { await fetchDoc(p); return dsnap(p); },
      set: (d, o) => write([{ p, d: clone(d), merge: !!(o && o.merge) }]),
      update: d => write([{ p, d: clone(d), merge: true }]),
      delete: () => write([{ p, d: null }]),
      onSnapshot(a, b, c) {
        const [next, error] = listenerArgs(a, b, c); let s = DOCW.get(p); if (!s) DOCW.set(p, s = new Set());
        const l = { fire: () => next(dsnap(p, !live)) }; s.add(l); stream();
        fetchDoc(p).catch(e => error && error(e)); return () => s.delete(l);
      },
      collection: x => colRef(p + '/' + x)
    };
  }
  function colRef(c, q) {
    q = q || {};
    const list = () => {
      let a = [...CACHE.keys()].filter(p => colOf(p) === c && p.split('/').length === 2).map(p => dsnap(p, !live));
      if (q.w) a = a.filter(s => { const d = s.data() || {}; return d[q.w.f] === q.w.v; });
      if (q.o) a.sort((x, y) => { const A = (x.data() || {})[q.o.f], B = (y.data() || {})[q.o.f]; const r = A < B ? -1 : A > B ? 1 : 0; return q.o.d === 'desc' ? -r : r; });
      if (q.l) a = a.slice(0, q.l);
      return { docs: a, size: a.length, empty: !a.length, metadata: { fromCache: !live }, forEach: f => a.forEach(f) };
    };
    return {
      id: c, path: c,
      doc: id => docRef(c + '/' + (id || rid())),
      add: async d => { const r = docRef(c + '/' + rid()); await r.set(d); return r; },
      where: (f, op, v) => colRef(c, Object.assign({}, q, { w: { f, v } })),
      orderBy: (f, d) => colRef(c, Object.assign({}, q, { o: { f, d } })),
      limit: n => colRef(c, Object.assign({}, q, { l: n })),
      get: async () => { await fetchCol(c); return list(); },
      onSnapshot(a, b, cc) {
        const [next, error] = listenerArgs(a, b, cc); let s = COLW.get(c); if (!s) COLW.set(c, s = new Set());
        const l = { fire: () => { if (LOADED.has(c)) next(list()); } }; s.add(l); stream();
        if (LOADED.has(c)) l.fire(); else fetchCol(c).catch(e => error && error(e));
        return () => s.delete(l);
      }
    };
  }
  const FS = {
    settings() {}, enablePersistence: async () => {}, terminate: async () => { if (ES) { ES.close(); ES = null; } }, clearPersistence: async () => { CACHE.clear(); LOADED.clear(); },
    doc: docRef, collection: c => colRef(c),
    batch() { const ops = []; return { set: (r, d, o) => ops.push({ p: r.path, d: clone(d), merge: !!(o && o.merge) }), update: (r, d) => ops.push({ p: r.path, d: clone(d), merge: true }), delete: r => ops.push({ p: r.path, d: null }), commit: () => write(ops) }; },
    async runTransaction(fn) {
      for (let i = 0; i < 6; i++) {
        const reads = new Map(), ops = [];
        const t = { get: async r => { const j = await fetchDoc(r.path); reads.set(r.path, j.v || 0); return dsnap(r.path); }, set: (r, d, o) => { ops.push({ p: r.path, d: clone(d), merge: !!(o && o.merge) }); return t; }, update: (r, d) => { ops.push({ p: r.path, d: clone(d), merge: true }); return t; }, delete: r => { ops.push({ p: r.path, d: null }); return t; } };
        const out = await fn(t); if (!ops.length) return out;
        for (const o of ops) if (reads.has(o.p)) o.ifv = reads.get(o.p);
        try { await write(ops); return out; } catch (e) { if (e.code !== 'aborted') throw e; await new Promise(r => setTimeout(r, 100 + Math.random() * 300)); }
      }
      throw err('aborted');
    }
  };

  /* ---------- Oturum ---------- */
  const AUTH = { user: null, cbs: [], ready: false };
  function mkUser(m) {
    if (!m) return null;
    return {
      uid: m.uid, email: m.email, emailVerified: true,
      getIdToken: async () => 'yerel', reload: async () => {}, sendEmailVerification: async () => {},
      multiFactor: {
        enrolledFactors: m.mfa ? [{ factorId: 'totp', uid: 'totp', displayName: 'Doğrulama uygulaması' }] : [],
        getSession: async () => ({}),
        enroll: async a => { await call('/api/totp/enroll', { code: a.code }); m.mfa = true; }
      }
    };
  }
  const setUser = m => { AUTH.user = mkUser(m); AUTH.ready = true; AUTH.cbs.forEach(cb => cb(AUTH.user)); };
  const authApi = {
    get currentUser() { return AUTH.user; },
    onAuthStateChanged(cb) { AUTH.cbs.push(cb); if (AUTH.ready) setTimeout(() => cb(AUTH.user), 0); return () => { AUTH.cbs = AUTH.cbs.filter(x => x !== cb); }; },
    async signInWithEmailAndPassword(email, password) {
      const j = await call('/api/login', { email, password }); if (j.token && NATIVE) localStorage.setItem('marifa.tok', j.token);
      if (j.mfa) throw Object.assign(err('auth/multi-factor-auth-required'), { resolver: { hints: [{ factorId: 'totp', uid: 'totp' }], resolveSignIn: async a => { const k = await call('/api/login2', { pend: j.pend, code: a.code }); if (k.token && NATIVE) localStorage.setItem('marifa.tok', k.token); setUser(await call('/api/me')); } } });
      setUser(await call('/api/me'));
    },
    async signOut() { try { await call('/api/logout', {}); } catch (e) {} if (NATIVE) localStorage.removeItem('marifa.tok'); if (ES) { ES.close(); ES = null; } CACHE.clear(); LOADED.clear(); setUser(null); },
    async sendPasswordResetEmail() { throw err('local/no-email'); }
  };
  const TOTP = {
    assertionForSignIn: (uid, code) => ({ code }),
    assertionForEnrollment: (secret, code) => ({ code }),
    generateSecret: async () => { const j = await call('/api/totp/start', {}); return { secretKey: j.secret, generateQrCodeUrl: (acct, issuer) => 'otpauth://totp/' + encodeURIComponent(issuer + ':' + acct) + '?secret=' + j.secret + '&issuer=' + encodeURIComponent(issuer) + '&algorithm=SHA1&digits=6&period=30' }; }
  };
  const authFn = () => authApi; authFn.TotpMultiFactorGenerator = TOTP;
  const fsFn = () => FS; fsFn.FieldValue = { serverTimestamp: () => SVT };
  window.firebase = { initializeApp() {}, auth: authFn, firestore: fsFn, apps: [] };
  window.MARIFA_LOCAL = { call, isLive: () => live };
  const f0 = window.fetch.bind(window); window.fetch = (u, o) => { if (typeof u === 'string' && u.startsWith('/api/')) { o = Object.assign({}, o); o.headers = Object.assign({}, o.headers, { 'X-MRF': '1' }, TK() ? { Authorization: 'Bearer ' + TK() } : {}); o.credentials = NATIVE ? 'omit' : 'same-origin'; u = BASE + u; } return f0(u, o); };
  // Açılışta oturum durumu
  (async () => { try { setUser(await call('/api/me')); } catch (e) { setUser(null); } })();
  addEventListener('online', () => { if (AUTH.user && !ES) stream(); });
})();
