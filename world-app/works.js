// "O LORD, how manifold are thy works!" (Psalm 104:24; AB#187). The page of
// works: a small gold leaf at the foot of the screen opens it. Each thing
// Adam has done stands there as its verse, its first letter turned to gold
// the way a scribe would have painted it, with how it is done and one small
// thing to do outside the garden. A few things not yet done stand there too,
// their letters still plain: the verse is the clue, and "show me" tells the
// rest. Nothing is counted, and nothing here can be lost or failed.
//
// The leaf is not there at first. It comes with the first thing done — and
// since the birds come to a visitor who only stands still, the first is
// usually simply given.
//
// This module changes nothing in the garden. A few times a second it asks
// `did(id)` of each thing not yet done (main.js answers from the tallies the
// garden's own modules already keep), and keeps what it learns on this
// device alone (localStorage `camino_works`).

import { WORKS, KEPT, REST } from './works-list.js';

const KEY = 'camino_works';
const ASK_EVERY = 0.3;        // s between asking what has been done
const OFFERED = 3;            // how many not yet done are shown at once
const WORD_FOR = 6000;        // ms the words beside the leaf stay
const byId = new Map(WORKS.map(w => [w.id, w]));

// Painted leaf for the button, and the vine in a gold letter's corners.
const LEAF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C4.2 11.5 9 5 19.5 4.5 20 14.5 14 20 6.6 18M5 20.5C7 15 10.5 11.5 14.5 9"/></svg>';
const VINE = '<svg class="work__vine" viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="3" width="42" height="42" rx="3"/><path d="M6 41c0-6 1-9 4-11M6 41c5 0 9-1 11-4M6 36c2 0 3-1 4-3M11 41c0-2 1-3 3-4M42 7c0 6-1 9-4 11M42 7c-5 0-9 1-11 4M42 12c-2 0-3 1-4 3M37 7c0 2-1 3-3 4"/></svg>';

// What this device remembers: `found` the ids in the order they were done,
// `read` how many of them had been seen on the page. Null on a device that
// has never kept a page.
function recall() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!v || !Array.isArray(v.found)) return null;
    const found = [...new Set(v.found)].filter(id => byId.has(id));
    const read = Number.isFinite(v.read) ? Math.max(0, Math.min(found.length, Math.floor(v.read))) : 0;
    return { found, read };
  } catch (_) {
    return null;
  }
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

// did(id): whether he has done it. before(): ids done on earlier visits, asked
// once, on a device that has never kept a page. night(): whether it is night.
// place(id): somewhere to walk to for it, or null. send(place): walk there.
export function createWorks({ did, before, night, place, send }) {
  const kept = recall();
  const found = kept ? kept.found : before().filter(id => byId.has(id));
  let read = kept ? kept.read : found.length;
  let open = false;
  let here = false;         // he is in the garden, so the leaf may be shown
  let wait = 0;
  let wordTimer = 0;

  function keep() {
    try { localStorage.setItem(KEY, JSON.stringify({ found, read })); } catch (_) { /* for this visit alone */ }
  }

  // ── The leaf ────────────────────────────────────────────────────────────
  const leaf = el('button', 'works-leaf');
  leaf.type = 'button';
  leaf.innerHTML = LEAF;
  leaf.setAttribute('aria-label', 'What you have found in the garden');
  leaf.setAttribute('aria-haspopup', 'dialog');
  leaf.hidden = true;
  const word = el('p', 'works-word');
  word.setAttribute('role', 'status');
  document.body.append(leaf, word);

  // ── The page ────────────────────────────────────────────────────────────
  const shade = el('div', 'works-shade');
  const page = el('section', 'works');
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-label', 'How manifold are thy works');
  const close = el('button', 'works__close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  const body = el('div', 'works__body');
  page.tabIndex = body.tabIndex = -1;
  page.append(close, body);
  shade.hidden = page.hidden = true;
  document.body.append(shade, page);

  // One thing: its first letter, its verse, and the rest.
  function row(w, gold) {
    const r = el('article', gold ? 'work work--gold' : 'work');
    r.dataset.work = w.id;
    const letter = el('span', 'work__letter');
    letter.setAttribute('aria-hidden', 'true');
    if (gold) letter.innerHTML = VINE;
    letter.append(el('b', '', w.verse[0]));
    const say = el('div', 'work__say');
    const verse = el('p', 'work__verse');
    // The letter stands apart from its word: read aloud, the verse is whole.
    const seen = el('span', '', w.verse.slice(1));
    seen.setAttribute('aria-hidden', 'true');
    verse.append(seen, el('span', 'works-aloud', w.verse));
    say.append(verse, el('p', 'work__source', w.source));
    if (gold) say.append(el('p', 'work__how', w.how), el('p', 'work__go', w.go));
    else {
      const show = el('button', 'work__show', 'show me');
      show.type = 'button';
      show.setAttribute('aria-label', 'Show me how: ' + w.verse);
      show.addEventListener('click', () => {
        const how = el('p', 'work__how', w.how);
        show.replaceWith(how);
        const at = place(w.id);
        if (at) {
          const take = el('button', 'work__show work__take', 'take me there');
          take.type = 'button';
          take.addEventListener('click', () => {
            shut();
            // Asked again: he, or what he is going to, may have moved.
            const now = place(w.id);
            if (now) send(now);
          });
          how.after(take);
          take.focus({ preventScroll: true });
        } else {
          how.tabIndex = -1;
          how.focus({ preventScroll: true });
        }
      });
      say.append(show);
    }
    r.append(letter, say);
    return r;
  }

  // The next few not yet done: those this hour allows, in the list's order
  // (and if the hour leaves too few, the others after them).
  function offered() {
    const dark = night();
    const left = WORKS.filter(w => !found.includes(w.id));
    const now = left.filter(w => !w.by || (w.by === 'night') === dark);
    return [...now, ...left.filter(w => !now.includes(w))].slice(0, OFFERED);
  }

  function write() {
    body.replaceChildren();
    body.append(el('h2', 'works__title', 'How manifold are thy works'), el('p', 'works__source', 'Psalm 104:24'));
    const fresh = found.slice(read).reverse();
    const earlier = found.slice(0, read).reverse();
    for (const id of fresh) body.append(row(byId.get(id), true));
    const left = offered();
    if (left.length) {
      body.append(el('p', 'works__rule', 'still to find'));
      for (const w of left) body.append(row(w, false));
    } else {
      const rest = el('div', 'works__rest');
      rest.append(el('p', 'works__rest-verse', REST.verse), el('p', 'work__source', REST.source), el('p', 'works__rest-go', REST.go));
      body.append(rest);
    }
    body.append(el('p', 'works__rule', 'found'));
    for (const id of earlier) body.append(row(byId.get(id), true));
    body.append(row(KEPT, true));
    body.scrollTop = 0;
  }

  function show() {
    if (open || leaf.hidden) return;
    open = true;
    write();
    read = found.length;
    keep();
    leaf.classList.remove('works-leaf--new');
    hush();
    shade.hidden = page.hidden = false;
    document.body.classList.add('works-open');
    body.focus({ preventScroll: true });
  }

  function shut() {
    if (!open) return;
    open = false;
    shade.hidden = page.hidden = true;
    document.body.classList.remove('works-open');
    if (!leaf.hidden) leaf.focus({ preventScroll: true });
  }

  function hush() {
    clearTimeout(wordTimer);
    word.classList.remove('works-word--shown');
  }

  leaf.addEventListener('click', show);
  close.addEventListener('click', shut);
  shade.addEventListener('click', shut);
  // While the page is open its keys are its own: the arrows scroll it and
  // do not walk him (controls.js listens at the window).
  page.addEventListener('keydown', e => {
    if (e.key === 'Escape') shut();
    e.stopPropagation();
  });

  // (Found while the page lies open, it waits for the next opening: what is
  // being read does not move.)
  function find(id) {
    found.push(id);
    keep();
    leaf.classList.add('works-leaf--new');
    word.textContent = 'You found one.';
    word.classList.add('works-word--shown');
    clearTimeout(wordTimer);
    wordTimer = setTimeout(hush, WORD_FOR);
  }

  // Once a frame. `inGarden`: he is in Eden and not on the way out of it.
  function update(dt, inGarden) {
    if ((wait -= dt) <= 0) {
      wait = ASK_EVERY;
      for (const w of WORKS) if (!found.includes(w.id) && did(w.id)) find(w.id);
    }
    here = inGarden;
    if (!here) shut();
    const hide = !here || !found.length;
    if (leaf.hidden !== hide) {
      leaf.hidden = hide;
      // (The words beside it wait on the leaf: in heaven neither is shown.)
      word.hidden = hide;
    }
  }

  if (read < found.length) leaf.classList.add('works-leaf--new');
  if (!kept && found.length) keep();

  return {
    update,
    state: () => ({
      found: [...found], fresh: found.length - read, open,
      leaf: !leaf.hidden, offered: offered().map(w => w.id), all: WORKS.map(w => w.id),
    }),
  };
}
