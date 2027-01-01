// What the novena pages share: the list of novenas, and the counting of days.
//
//   window.mcNovenas.list()      → every novena in pray/novenas/list.json
//   window.mcNovenas.words(id)   → one novena's readings and prayer
//   window.mcNovenas.prayers(…)  → plain prayers from pray/prayers.json, by id
//   window.mcNovenas.next(n)     → the nine days before its next feast:
//                                  { from, feast, day } (day 1–9 if they have begun)
//   window.mcNovenas.started(id) → the day you began this one, if you are in it
//       remember(id, from), forget(id): kept in your own browser
//       (localStorage) and never sent anywhere.
//
// A day here is a plain date on the visitor's own clock, held at noon, so a
// change of clocks in the night can never turn nine days into eight.
//
// Pages load it as novenas.js?v=N: bump N in both pages when it changes.
(() => {
  'use strict';

  const day = (y, m, d) => new Date(y, m, d, 12);
  const today = () => { const t = new Date(); return day(t.getFullYear(), t.getMonth(), t.getDate()); };
  const plus = (d, n) => day(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // "2027-03-10" → that day; anything that isn't a real date → null.
  const parse = s => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
    const d = m && day(+m[1], m[2] - 1, +m[3]);
    return d && iso(d) === s ? d : null;
  };
  const apart = (a, b) => Math.round((b - a) / 864e5);
  // "Wed 10 Mar", with the year only when it isn't this one.
  const short = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
    + (d.getFullYear() === today().getFullYear() ? '' : ` ${d.getFullYear()}`);
  // "10 – 18 March"
  const range = from => {
    const to = plus(from, 8);
    const month = d => d.toLocaleDateString('en-GB', { month: 'long' });
    const year = to.getFullYear() === today().getFullYear() ? '' : ` ${to.getFullYear()}`;
    return `${from.getDate()}${month(from) === month(to) ? '' : ` ${month(from)}`} – ${to.getDate()} ${month(to)}${year}`;
  };

  function next(novena) {
    const now = today();
    const feast = novena.feasts.map(parse).filter(f => f > now).sort((a, b) => a - b)[0];
    if (!feast) return null;
    const from = plus(feast, -9);
    return { from, feast, day: from <= now ? apart(from, now) + 1 : 0 };
  }

  // Once its nine days are over, a novena you didn't finish waits a few days
  // more for its last prayers, then is let go.
  const GRACE = 5;
  const key = id => `novena.${id}`;
  // Storage can be switched off (private browsing): then nothing is
  // remembered, and the address in the browser still counts the days.
  const remember = (id, from) => { try { localStorage.setItem(key(id), iso(from)); } catch (_) { /* fine */ } };
  const forget = id => { try { localStorage.removeItem(key(id)); } catch (_) { /* fine */ } };
  const started = id => {
    let from = null;
    try { from = parse(localStorage.getItem(key(id))); } catch (_) { /* fine */ }
    const day = from ? apart(from, today()) + 1 : 0;
    return day >= 1 && day <= 9 + GRACE ? from : null;
  };

  const get = file => fetch(`/pray/${file}.json`).then(r => (r.ok ? r.json() : Promise.reject(new Error(`${file} ${r.status}`))));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.mcNovenas = {
    list: () => get('novenas/list').then(d => d.novenas),
    words: id => get(`novenas/${id}`),
    prayers: (...ids) => get('prayers').then(d => ids.map(id => d.prayers.find(p => p.id === id))),
    symbol: n => `<svg class="symbol" viewBox="0 0 48 64" aria-hidden="true">${n.symbol.map(d => `<path d="${esc(d)}" />`).join('')}</svg>`,
    WORD: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
    today, plus, iso, parse, apart, short, range, next, esc, remember, forget, started,
  };
})();
