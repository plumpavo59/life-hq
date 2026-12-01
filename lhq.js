/* Life HQ · lhq.js · v1.5 (30 Nov 2026) · v1.5: settings page tidied (folds, rename devices); v1.4: one settings page (settings.html) for Life HQ and the Dashboard; theme follows across open pages
   Shared by every Life HQ page on plumpavo59.github.io (home, go, settings, Systems Hub, Sort, and the Dashboard's storage).
   One device token for everything: it lives in localStorage as hl.endpoint / hl.token / hl.device,
   the same keys the Dashboard (health-log) uses, so pairing one pairs the other.
   The token is issued by the Ru - Inbox Receiver Apps Script (Api.gs); only its hash is kept there. */
(function () {
  const P = 'hl.';
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(P + k); } catch (e) {} }
  };

  /* Pages a tile or home-screen shortcut can open. Dashboard tabs need Dashboard v98 for #tab=. */
  const PAGES = {
    home:    { name: 'Life HQ',  url: '/life-hq/' },
    today:   { name: 'Today',    url: '/health-log/today/' },
    log:     { name: 'Log',      url: '/health-log/#tab=log' },
    sort:    { name: 'Sort',     url: '/sort/' },
    health:  { name: 'Health',   url: '/health-log/#tab=trends' },
    money:   { name: 'Money',    url: '/health-log/#tab=money' },
    ahead:   { name: 'Ahead',    url: '/health-log/#tab=ahead' },
    systems: { name: 'Systems',  url: '/systems-hub/' },
    plants:  { name: 'Plant Room', url: '/plant-room/' }
  };

  /* Theme: auto (paper by day setting, night when the device is dark), paper, night, ink (e-ink). */
  const dark = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  /* v1.4: the Dashboard used hq.theme (light/dark/auto) until v99; carry its choice over once. */
  try { if (localStorage.getItem('lhq.theme') === null && localStorage.getItem('hq.theme') !== null) {
    const o = JSON.parse(localStorage.getItem('hq.theme')); localStorage.setItem('lhq.theme', JSON.stringify(o === 'dark' ? 'night' : o === 'light' ? 'paper' : 'auto')); } } catch (e) {}
  function themePref() { try { return JSON.parse(localStorage.getItem('lhq.theme')) || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme() {
    const p = themePref();
    const t = p === 'auto' ? (dark && dark.matches ? 'night' : 'paper') : p;
    document.documentElement.dataset.theme = t;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = t === 'night' ? '#0b0a09' : t === 'ink' ? '#ffffff' : '#f2ede3';
    return t;
  }
  if (dark) { try { dark.addEventListener('change', applyTheme); } catch (e) { dark.addListener(applyTheme); } }
  applyTheme();
  /* v1.4: a theme picked on another page (or tab) applies here too, including when coming back to a page. */
  window.addEventListener('storage', (e) => { if (e.key === 'lhq.theme') applyTheme(); });
  window.addEventListener('pageshow', applyTheme);

  const VERSION = 'v1.9 · 1 Dec';   // also in version.json; bump both with each release

  const LHQ = {
    LS, PAGES, applyTheme, themePref, VERSION,
    /** v1.3: Sort is a Life HQ page (/sort/), no longer the Apps Script page. */
    pageUrl(k) { return (PAGES[k] || PAGES.home).url; },
    /** The newest version on GitHub, without any cached copy. */
    async latest() { const r = await fetch('/life-hq/version.json?t=' + Date.now(), { cache: 'no-store' }); return (await r.json()).version; },
    /** Fetch fresh copies of the Life HQ files (and the Dashboard's, via its service worker), then reload. */
    async update() {
      try { await Promise.all(['/life-hq/', '/life-hq/lhq.js', '/life-hq/lhq.css', '/life-hq/go.html', '/life-hq/settings.html', location.pathname].map((u) => fetch(u, { cache: 'reload' }))); } catch (e) {}
      try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration('/health-log/'); if (reg) await reg.update(); } catch (e) {}
      location.reload();
    },
    /** v1.4: the one settings page, for Life HQ and the Dashboard. */
    settingsUrl(from) { return '/life-hq/settings.html' + (from ? '#from=' + encodeURIComponent(from) : ''); },
    /** v1.4: a suggestion goes to the inbox through the receiver, like a Dashboard capture ("Dashboard: …"). */
    async suggest(app, text) {
      const r = await this.call('dash', { fn: 'saveDashboardLog', args: [app + ': ' + text, 'sg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)] });
      if (!r || !r.success || (r.result && r.result.success === false)) throw new Error((r && (r.error || (r.result && r.result.error))) || 'Not sent.');
      return r;
    },
    /** v1.9: is this a computer (Finder links etc.) or a phone/tablet? Settings › This device; auto guesses. */
    deviceKindPref() { try { return JSON.parse(localStorage.getItem('lhq.deviceKind')) || 'auto'; } catch (e) { return 'auto'; } },
    setDeviceKind(k) { try { localStorage.setItem('lhq.deviceKind', JSON.stringify(k)); } catch (e) {} },
    isComputer() {
      const p = this.deviceKindPref(); if (p !== 'auto') return p === 'computer';
      const ua = navigator.userAgent;
      return !/iPhone|iPad|Android|Kindle|Silk|Mobile/.test(ua) && !(/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    },
    setTheme(t) { try { localStorage.setItem('lhq.theme', JSON.stringify(t)); } catch (e) {} return applyTheme(); },
    endpoint: () => LS.get('endpoint', ''),
    token: () => LS.get('token', ''),
    device: () => LS.get('device', null),
    paired() { return !!(this.endpoint() && this.token()); },
    epFromId: (id) => 'https://script.google.com/macros/s/' + id + '/exec',
    idFromEp: (ep) => ((/\/macros\/s\/([A-Za-z0-9_-]+)\/exec/.exec(ep || '') || [])[1] || ''),

    /** POST to the receiver. Text body keeps it a "simple" request (no CORS preflight). */
    async call(action, body, ep) {
      ep = ep || this.endpoint();
      if (!ep) throw new Error('This device isn’t connected yet.');
      const r = await fetch(ep, { method: 'POST', body: JSON.stringify(Object.assign({ action, token: this.token() || '' }, body || {})) });
      const j = await r.json();
      if (j && j.auth === false) { this.forget(); throw new Error('This device was disconnected.'); }
      return j;
    },
    setPaired(ep, res) { LS.set('endpoint', ep); LS.set('token', res.token); LS.set('device', { id: res.id, name: res.name }); },
    forget() { LS.del('token'); LS.del('device'); },

    /** First device, or recovery: a setup code from the receiver's pairNewDevice (HQ1.<script id>.<code>). */
    async setupCode(text, name) {
      const m = /^HQ1\.([A-Za-z0-9_-]{20,})\.([A-Za-z0-9]{6,})$/i.exec(String(text || '').trim());
      if (!m) throw new Error('That isn’t a setup code. It starts HQ1.');
      const ep = this.epFromId(m[1]);
      const r = await this.call('pair', { code: m[2], name }, ep);
      if (!r.success) throw new Error(r.error || 'Code not accepted.');
      this.setPaired(ep, r);
      return r;
    },
    /** Ask for access; a connected device approves it (Devices). */
    async request(name, ep) {
      ep = ep || this.endpoint();
      const r = await this.call('pair_request', { name }, ep);
      if (!r.success) throw new Error(r.error || 'Couldn’t ask for access.');
      LS.set('pending', { ep, req: r.req, claim: r.claim, code: r.code, name, at: Date.now() });
      return r;
    },
    pending: () => LS.get('pending', null),
    async poll() {
      const p = LS.get('pending', null);
      if (!p) return { ended: true };
      const r = await this.call('pair_poll', { req: p.req, claim: p.claim }, p.ep);
      if (r.success && r.token) { this.setPaired(p.ep, r); LS.del('pending'); return { done: true }; }
      if (r.success && r.waiting) return { waiting: true, code: p.code };
      LS.del('pending');
      return { ended: true, error: r.error || 'The request ended.' };
    },
    cancelRequest() { LS.del('pending'); },

    /** A link that opens one page and, the first time, asks for access. Add it to the home screen. */
    shortcutLink(page) { return location.origin + '/life-hq/go.html#to=' + page + '&p=' + this.idFromEp(this.endpoint()); },
    deviceName(page) {
      const ua = navigator.userAgent;
      const kind = /iPhone/.test(ua) ? 'iPhone' : (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) ? 'iPad'
        : /Kindle|Silk/.test(ua) ? 'Kindle' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'PC' : 'Device';
      const app = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
      const where = page && page !== 'home' && PAGES[page] ? ' · ' + PAGES[page].name : '';
      return kind + where + (app ? '' : ' · browser');
    },
    toast(t) {
      let el = document.getElementById('toast');
      if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
      el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1600);
    },
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  };
  try { localStorage.removeItem('lhq.sortUrl'); } catch (e) {}   // v1.3: the old Sort app address
  window.LHQ = LHQ;
})();
