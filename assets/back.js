// The way back (AB#176).
//
// Every page's back link carries data-back. Its address, as written in the
// page, is the room the page belongs to: where "back" leads when you didn't
// come from a page of this site (a shared link, a search engine, a bookmark).
//
// When you did come from one of the site's pages, the link leads back there
// instead, and its words name it ("‹ ordo", "‹ build"). It goes there by the
// browser's own back step, so you return to the page as you left it — the
// same day in Ordo, the same place down the page — and the browser's own
// back button and this one agree about what "back" means.
//
// How we know where you came from: the browser tells each page which page
// sent the visitor (document.referrer). The site's header Referrer-Policy:
// same-origin means it tells only our own pages, never other sites.
//
// From a shared link, back leads up: a prayer → the prayers → the front door.
// The prayers would then say the prayer had sent you there, and lead back down
// to it, round and round (AB#213). So a link that leads up leaves a note for
// the page it opens, which then leads on up as well. The note is kept with
// that step of the browser's history, so it still holds when you return there.
//
// Camino draws its buttons on a canvas, so it uses window.siteBack directly.
(() => {
  'use strict';

  // The pages "back" may name, by address without ".html". A page not listed
  // here (an old address that forwards on, a page that doesn't exist) is
  // never one to go back to: the link keeps leading to its room.
  const NAMES = {
    '/index': 'home',
    '/pray': 'prayers',
    '/novenas': 'novenas',
    '/novena': 'novena',
    '/ordo': 'ordo',
    '/build': 'build',
    '/workshop': 'workshop',
    '/logos': 'logos',
    '/game': 'camino',
    '/world': 'the garden',
    '/search': 'search',
    '/about': 'about',
    '/about-ordo': 'about ordo',
    '/about-pray': 'about pray',
    '/about-eden': 'about eden',
    '/about-workshop': 'about workshop',
    '/about-camino': 'about camino',
    '/about-logos': 'about logos',
  };

  const key = path => (path === '/' ? '/index' : path.replace(/\.html$/, ''));

  function nameOf(path) {
    const k = key(path);
    if (NAMES[k]) return NAMES[k];
    // Each prayer's own page: /pray/our-father.html → "our father".
    const prayer = /^\/pray\/([a-z0-9-]+)$/.exec(k);
    return prayer ? prayer[1].replace(/-/g, ' ') : null;
  }

  // The page that sent you here, if it is one of ours and not this one.
  let from = null;
  try {
    const r = document.referrer ? new URL(document.referrer) : null;
    if (r && r.origin === location.origin && key(r.pathname) !== key(location.pathname) && nameOf(r.pathname)) from = r;
  } catch (_) { from = null; }

  // Did back lead *up* to this page? (See the top of this file.) Storage can be
  // refused: then the page simply names the one before it, as it used to.
  const NOTE = 'mc.up';
  const here = key(location.pathname);
  const leaveNote = to => {
    try { sessionStorage.setItem(NOTE, JSON.stringify([here, key(new URL(to, location.href).pathname)])); } catch (_) { /* fine */ }
  };
  let up = false;
  try {
    const note = JSON.parse(sessionStorage.getItem(NOTE));
    sessionStorage.removeItem(NOTE);
    up = !!(from && note && note[0] === key(from.pathname) && note[1] === here);
    if (up) history.replaceState({ ...history.state, up }, '');
  } catch (_) { /* fine */ }
  try { up = up || !!(history.state && history.state.up); } catch (_) { /* fine */ }
  if (up) from = null;

  const name = from ? nameOf(from.pathname) : null;
  const fromHref = from ? from.pathname + from.search : null;

  // Take the browser's own step back, if it leads to the page you came from.
  // Returns false when it can't (say the page was opened in a new tab, so
  // there is no step to take); then the caller follows the address instead.
  function stepBack() {
    if (!from) return false;
    const leave = () => { leaveNote(fromHref); location.href = fromHref; };

    // Where the browser can show its list of steps (the Navigation API),
    // check that the step before this one really is that page.
    const nav = window.navigation;
    if (nav && nav.currentEntry && typeof nav.entries === 'function') {
      const prev = nav.entries()[nav.currentEntry.index - 1];
      let prevPath = null;
      try { prevPath = prev && prev.url ? new URL(prev.url).pathname : null; } catch (_) { prevPath = null; }
      if (!prevPath || key(prevPath) !== key(from.pathname)) return false;
      try {
        const step = nav.back();
        step.committed.catch(leave);
        step.finished.catch(() => {});
        return true;
      } catch (_) { return false; }
    }

    // Elsewhere, step back and watch: if the page is still here after the
    // step (it only moved within itself) or after a while (there was no
    // step to take), follow the address instead.
    if (history.length < 2) return false;
    let timer = 0;
    const done = () => {
      clearTimeout(timer);
      removeEventListener('pagehide', done);
      removeEventListener('popstate', stayed);
    };
    const stayed = () => { done(); leave(); };
    timer = setTimeout(stayed, 1500);
    addEventListener('pagehide', done);   // the step was taken: the page is going
    addEventListener('popstate', stayed);
    history.back();
    return true;
  }

  // For pages that draw their own buttons (Camino): go back, or to `room`.
  window.siteBack = Object.freeze({
    name,                                   // e.g. "build"; null if you came from outside
    go(room) { if (!stepBack()) { leaveNote(fromHref || room); location.href = fromHref || room; } },
  });

  const link = document.querySelector('a[data-back]');
  if (!link) return;
  if (from) {                               // from outside, the link already leads to its room
    link.href = fromHref;
    link.textContent = '‹ ' + name;
    if (link.hasAttribute('aria-label')) {
      link.setAttribute('aria-label', name === 'home' ? 'Back to the home page' : 'Back to ' + name);
    }
  }
  link.addEventListener('click', e => {
    // A click that opens a new tab or window keeps its own meaning.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (stepBack()) e.preventDefault();
    else leaveNote(link.href);
  });
})();
