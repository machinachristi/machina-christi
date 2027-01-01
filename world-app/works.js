// What Adam can do (AB#187), for a visitor who knows nothing of him or of the
// garden. The garden is first of all theirs to wander in: nothing pops up to
// march him from one thing to the next (the owner, having tried a version
// that did). What there is to do waits to be asked for, in as few words as
// will do:
//
//   the verse — the first time he does a thing, by chance or by asking, its
//     picture comes up gold with its verse for a few seconds, and then flies
//     to the leaf in the corner.
//   the leaf — it comes with the first thing found, as that picture flies to
//     it; or of itself, after a minute or so of walking about with nothing
//     found. Then, after each new thing, and once in a long while with
//     nothing new, it glows a little while, saying "Adam can…" beside it
//     until it has been opened once. It opens one page of pictures, all there
//     is to do: an outline until it is done, gold after. Tap one, and it says
//     what it is, and "Show me".
//   the light — one gold picture over the place, with two or three plain
//     words, there because "Show me" asked for it. The visitor walks him
//     there (or a tap on the light sends him), he does it, and the light is
//     gone, with nothing after it. Unasked, it shows only for a moment that
//     will not wait, come of what he did himself: the eagle down beside him,
//     a seed in his hand, water in his hands. (The water every time, and
//     before an older thing asked for, whose light comes back after: AB#202.)
//
// Nothing is scored, and nothing here can be lost or failed.
//
// This module changes nothing in the garden. A few times a second it asks
// `did(id)` how many times this visit each thing has been done (main.js
// answers from the tallies the garden's own modules already keep), and it
// keeps what it learns on this device alone (localStorage `camino_works`).
// The thing the light is over it asks every frame: the moment that tally
// goes up, he has done it — the first time or the fifth — and the light goes
// out then, before it can show the first step of it again. Where the light
// stands, and what a tap on it does, is leading.js's to know.

import { WORKS, REST } from './works-list.js';

const KEY = 'camino_works';
const ASK_EVERY = 0.3;        // s between asking what has been done
// By the clock on the wall, in ms, for the visitor's own sake:
const VERSE_FOR = 4600;       // the verse is up
const FLY_FOR = 850;          // its picture flies to the corner
const GLOW_FOR = 12000;       // the leaf glows…
const SAY_FOR = 6000;         // …and says what it is
const STILL_AFTER = 1500;     // beside a thing that wants only his standing still, before it says so
// By the garden's own time (which stands still while the page is hidden), in ms:
const HINDERED = 20000;       // a thing asked for that cannot be done just now: waited for
const ASKED_FOR = 180000;     // the light stays over a thing asked for, if he never does it
// …and in s, walked about in the garden with nothing new found:
const OFFER_AFTER = 60;       // nothing found at all: the leaf comes of itself
const OFFER_AGAIN = 240;      // nothing new: it glows again

const byId = new Map(WORKS.map(w => [w.id, w]));
const LEAF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C4.2 11.5 9 5 19.5 4.5 20 14.5 14 20 6.6 18M5 20.5C7 15 10.5 11.5 14.5 9"/></svg>';
const picture = w => `<svg viewBox="0 0 48 48" aria-hidden="true">${w.pic}</svg>`;
const inside = w => w.name[0].toLowerCase() + w.name.slice(1);   // as "Adam can…" runs on into it

function make(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (tag === 'button') el.type = 'button';
  if (text) el.textContent = text;
  return el;
}

// What this device remembers having been done, in order — or null, if it has
// never been asked to.
function remembered() {
  try {
    const { found } = JSON.parse(localStorage.getItem(KEY)) || {};
    return Array.isArray(found) ? found.filter((id, i) => byId.has(id) && found.indexOf(id) === i) : null;
  } catch (_) {
    return null;
  }
}

// who: 'Adam' or 'Eve'. did(id): how many times it has been done this visit.
// before(): what was done on earlier visits, as far as the garden's own
// memory goes. night(): whether it is. leading: leading.js.
export function createWorks({ who, did, before, night, leading }) {
  const found = remembered() || before().filter(id => byId.has(id));
  const has = id => found.includes(id);
  function keep() {
    try { localStorage.setItem(KEY, JSON.stringify({ found })); } catch (_) { /* a private window: kept for the visit */ }
  }
  if (found.length) keep();

  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ── The leaf in the corner, and the two words it says of itself ──
  const leaf = make('button', 'works-leaf');
  leaf.innerHTML = LEAF;
  leaf.append(make('span', 'works-leaf__say', `${who} can…`));
  leaf.hidden = true;
  leaf.setAttribute('aria-label', `What ${who} can do`);
  leaf.setAttribute('aria-expanded', 'false');

  // ── The light ──
  const light = make('button', 'works-light');
  light.hidden = true;
  const lightSay = make('span', 'works-light__say');
  const lightPic = make('span', 'works-light__pic');
  light.append(lightSay, lightPic, make('i', 'works-light__arrow'));

  // ── The verse ──
  const given = make('div', 'works-given');
  given.setAttribute('role', 'status');
  const givenPic = make('span', 'works-given__pic');
  const givenVerse = make('span', 'works-given__verse');
  const givenSource = make('span', 'works-given__source');
  const givenCard = make('span', 'works-given__card');
  givenCard.append(givenVerse, givenSource);

  // ── The page ──
  const shade = make('div', 'works-shade');
  const page = make('section', 'works');
  shade.hidden = page.hidden = true;
  page.tabIndex = -1;
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.setAttribute('aria-labelledby', 'works-title');
  const close = make('button', 'works__close', '×');
  close.setAttribute('aria-label', 'Close');
  const title = make('h2', 'works__title');
  title.id = 'works-title';
  title.setAttribute('aria-live', 'polite');
  const grid = make('div', 'works__grid');
  const foot = make('div', 'works__foot');
  const hint = make('p', 'works__hint');
  const show = make('button', 'works__show', 'Show me');
  foot.append(hint, show);
  page.append(close, title, grid, foot);

  document.body.append(light, given, leaf, shade, page);

  // ── What is going on ──
  let open = false;
  let opened = false;        // the page has been opened, this visit
  let here = false;          // in the garden, on his own feet
  let askIn = 0;
  const queue = [];          // done, its verse not yet given
  let giving = null;         // the one whose verse is up
  let flying = false;
  let until = 0;             // when that is over
  let target = null;         // the one the light is for
  let chosen = false;        // …because it was asked for on the page
  let base = 0;              // …and how many times it had been done when the light went up
  let aside = null;          // { id, base }: asked for, and set aside while he waters the ground
  let seenFor = 0;           // how long the light has been up for it
  let hindered = 0;          // how long something has stood in the way of it
  let stillSince = 0;
  let at = null;             // where the light is on the screen
  let half = 0;              // half the width of its words
  let picked = null;         // the picture tapped on the page
  let quiet = 0;             // s walked about since a thing was found, or the leaf glowed or was opened
  let offered = false;       // the leaf has come of itself, nothing being found
  let glowUntil = 0;
  let sayUntil = 0;

  // ── The page ──
  function write() {
    picked = null;
    title.textContent = `${who} can…`;
    hint.textContent = found.length >= WORKS.length ? REST : 'Tap a picture';
    hint.hidden = false;
    show.hidden = true;
    grid.replaceChildren(...WORKS.map((w) => {
      const tile = make('button', has(w.id) ? 'work work--gold' : 'work');
      tile.dataset.work = w.id;
      tile.setAttribute('aria-label', `${who} can ${inside(w)}${has(w.id) ? ' (done)' : ''}`);
      tile.setAttribute('aria-pressed', 'false');
      tile.innerHTML = picture(w);
      tile.addEventListener('click', () => pick(w, tile));
      return tile;
    }));
  }
  function pick(w, tile) {
    picked = w.id;
    for (const t of grid.children) t.setAttribute('aria-pressed', String(t === tile));
    const name = make('b', '', inside(w));
    title.replaceChildren(`${who} can `, name);
    const no = w.by === 'night' && !night() ? 'Wait for night' : leading.lead(w.id).not;
    hint.textContent = no || '';
    hint.hidden = !no;
    show.hidden = !!no;
  }
  function openPage() {
    if (open) return;
    open = opened = true;
    write();
    shade.hidden = page.hidden = false;
    page.scrollTop = 0;
    quiet = glowUntil = sayUntil = 0;
    leaf.classList.remove('works-leaf--new', 'works-leaf--say');
    leaf.setAttribute('aria-expanded', 'true');
    document.body.classList.add('works-open');
    page.focus({ preventScroll: true });
  }
  function closePage() {
    if (!open) return;
    open = false;
    const within = page.contains(document.activeElement);
    shade.hidden = page.hidden = true;
    leaf.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('works-open');
    if (within) leaf.focus({ preventScroll: true });
  }
  leaf.addEventListener('click', () => (open ? closePage() : openPage()));
  shade.addEventListener('click', closePage);
  close.addEventListener('click', closePage);
  // Keys meant for the page do not walk him about behind it.
  page.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePage();
    e.stopPropagation();
  });
  show.addEventListener('click', () => {
    const id = picked;
    closePage();
    if (document.activeElement === leaf) leaf.blur();
    if (id) follow(id);
  });

  // ── The leaf, beckoning ──
  // It glows a little while and, until the page has been opened once, says
  // what it is.
  function beckon(now) {
    quiet = 0;
    glowUntil = now + GLOW_FOR;
    leaf.classList.add('works-leaf--new');
    if (opened) return;
    sayUntil = now + SAY_FOR;
    leaf.classList.add('works-leaf--say');
  }

  // ── The light ──
  function aim(id, asked = false) {
    target = id;
    chosen = asked;
    base = id ? did(id) : 0;
    seenFor = 0;
    hindered = 0;
    stillSince = 0;
  }
  // Asked for on the page: the light goes over it, and the going there is
  // the visitor's (or a tap on the light sends him). He leaves off whatever
  // he was at — a dance, lying back — so that it shows.
  function follow(id) {
    if (leading.lead(id).not) return;
    aside = null;
    aim(id, true);
    leading.ready();
  }
  light.addEventListener('click', () => {
    light.blur();           // so that a key pressed next walks him, and is not a second tap
    const l = target && leading.lead(target);
    if (!l || l.not) return;
    l.act();
  });

  function hideLight() {
    light.hidden = true;
    at = null;
  }

  function placeLight(dt, now) {
    const w = target && byId.get(target);
    let l = w && leading.lead(target);
    if (l && !l.not && w.by === 'night' && !night()) l = { not: 'Wait for night' };
    if (!l || l.not) {
      hideLight();
      if (!chosen || (hindered += dt * 1000) > HINDERED) aim(null);
      return;
    }
    hindered = 0;
    if (light.dataset.work !== w.id) {
      light.dataset.work = w.id;
      lightPic.innerHTML = picture(w);
      at = null;
    }
    seenFor += dt * 1000;
    if (!l.still) stillSince = 0;
    else if (!stillSince) stillSince = now;
    const say = stillSince && now - stillSince > STILL_AFTER ? 'Stand still' : l.say || w.name;
    if (lightSay.textContent !== say) {
      lightSay.textContent = say;
      half = 0;
    }
    light.hidden = false;
    if (!half) half = lightSay.offsetWidth / 2;

    // Over the thing; or, if it is out of sight, at the side of the screen
    // where it lies, with an arrow.
    const W = innerWidth, H = innerHeight;
    const edge = Math.max(54, half + 16);
    const p = l.sky ? { x: W / 2, y: H * 0.24, ahead: true } : leading.look(l.at);
    let side = 0;
    if (p.ahead && p.x > -30 && p.x < W + 30) p.x = Math.min(Math.max(p.x, edge), W - edge);
    else {
      side = p.right ? 1 : -1;
      p.x = side > 0 ? W - edge : edge;
      p.y = Math.min(Math.max(p.ahead ? p.y : H * 0.45, H * 0.3), H * 0.6);
    }
    const top = Math.min(128, H * 0.36);
    p.y = Math.min(Math.max(p.y, top), Math.max(top, H - 150));
    const k = at && !calm ? 1 - Math.exp(-9 * dt) : 1;
    at = at ? { x: at.x + (p.x - at.x) * k, y: at.y + (p.y - at.y) * k } : { x: p.x, y: p.y };
    light.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%)`;
    light.classList.toggle('works-light--left', side < 0);
    light.classList.toggle('works-light--right', side > 0);
  }

  // ── The verse ──
  function give(id, now) {
    const w = byId.get(id);
    giving = id;
    flying = false;
    until = now + VERSE_FOR;
    givenPic.innerHTML = picture(w);
    givenPic.style.transform = '';
    givenVerse.textContent = w.verse;
    givenSource.textContent = w.source;
    given.className = 'works-given works-given--up';
    given.replaceChildren(givenPic, givenCard);
    document.body.classList.add('works-giving');
  }
  function flyOff(now) {
    flying = true;
    until = now + FLY_FOR;
    given.classList.add(here && !calm ? 'works-given--going' : 'works-given--fading');
    if (!here || calm) return;
    leaf.hidden = false;
    const a = givenPic.getBoundingClientRect(), b = leaf.getBoundingClientRect();
    const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
    givenPic.style.transform = `translate(${x}px, ${y}px) scale(.35)`;
  }
  function givenUp(now) {
    giving = null;
    given.className = 'works-given';
    given.replaceChildren();
    document.body.classList.remove('works-giving');
    beckon(now);
  }

  // Once a frame. inGarden: whether he is in the garden, on his own feet.
  // settled: in the garden or heaven, and not on the way between them, nor
  // in a game. free: his hands and his time his own, so the light may show.
  function update(dt, inGarden, settled, free) {
    const now = performance.now();
    here = inGarden;

    // AB#202: something was asked for, and then he waded into the pool: the
    // newer wish has the light. The older one's comes back once the water is
    // poured out or fallen, or he has gone on from the pool.
    if (chosen && leading.tookWater) {
      aside = { id: target, base };
      aim('ground');
    } else if (aside && !leading.hasWater) {
      aim(aside.id, true);
      base = aside.base;       // (done meanwhile, it goes out below)
      aside = null;
    }

    // The thing the light is over, done — the first time, or again: the
    // light goes out at once. (Asked every frame, so that it never stays a
    // moment after, nor goes back to the first step of a thing of two steps,
    // as the water's "Pour it here" would to the brink once it is poured.)
    if (target && did(target) > base) aim(null);
    // …and one shown unasked goes the moment its own moment has passed.
    if (target && !chosen && !leading.lead(target).now) aim(null);

    if ((askIn -= dt) <= 0) {
      askIn = ASK_EVERY;
      for (const w of WORKS) {
        // (Every one asked, found or not, so that a thing counted by its
        // beginnings — sitting down, say — is never missed.)
        const n = did(w.id);
        if (has(w.id) || !n) continue;
        found.push(w.id);
        keep();
        queue.push(w.id);
        quiet = 0;
        if (target === w.id || !chosen) aim(null);
      }
      // Unasked, only a moment that will not wait, come of what he did
      // himself — the eagle down beside him, the seed in his hand — and the
      // light goes when it does.
      if (!chosen && !giving && !queue.length) {
        const chance = here ? WORKS.find(w => (w.again || !has(w.id)) && leading.lead(w.id).now) : null;
        const id = chance ? chance.id : null;
        if (target !== id) aim(id);
      }
    }
    // While a thing asked for waits for him, his hands are kept for it.
    leading.want(chosen ? target : aside ? 'ground' : null);

    if (giving) {
      if (now >= until) { if (flying) givenUp(now); else flyOff(now); }
    } else if (queue.length && settled) give(queue.shift(), now);

    if (!here) closePage();
    // The leaf comes with the first thing found, when its picture flies
    // there; or of itself, after a while of walking about with nothing found.
    // And once in a long while with nothing new, it beckons again.
    const inLeaf = found.length - queue.length - (giving && !flying ? 1 : 0);
    if (here && free && !open && !giving && !queue.length && !chosen) quiet += dt;
    if (!found.length && !offered && quiet > OFFER_AFTER) { offered = true; beckon(now); }
    else if ((inLeaf > 0 || offered) && quiet > OFFER_AGAIN) beckon(now);
    leaf.hidden = !here || (inLeaf < 1 && !offered);
    if (glowUntil && now > glowUntil) { glowUntil = 0; leaf.classList.remove('works-leaf--new'); }
    if (sayUntil && now > sayUntil) { sayUntil = 0; leaf.classList.remove('works-leaf--say'); }

    if (!here || !free || open || giving || queue.length) { hideLight(); return; }
    placeLight(dt, now);
    // A thing asked for that he never does is let go in the end, without a
    // word, after a long while.
    if (chosen && target && !leading.busy && seenFor > ASKED_FOR) aim(null);
  }

  return {
    update,
    // Away with all of it (main.js, if any of it ever fails).
    putOut() {
      for (const el of [light, given, leaf, shade, page]) el.remove();
      document.body.classList.remove('works-open', 'works-giving');
      open = false;
      giving = null;
    },
    // For the tests: as though he had walked about a long while with nothing
    // new found, so that the leaf beckons on the next frame.
    wander() { quiet = Math.max(quiet, (found.length || offered ? OFFER_AGAIN : OFFER_AFTER) + 1); },
    // Words elsewhere on the screen wait while these are up.
    get busy() { return open || !!giving; },
    state: () => ({
      found: [...found], all: WORKS.map(w => w.id), open, leaf: !leaf.hidden,
      glow: leaf.classList.contains('works-leaf--new'), words: leaf.classList.contains('works-leaf--say'),
      giving, target, chosen, light: !light.hidden, say: light.hidden ? null : lightSay.textContent,
    }),
  };
}
