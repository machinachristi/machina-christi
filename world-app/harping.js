// Playing the psaltery of ten strings (v52, Psalm 33:2; Psalm 144:9).
//
// He comes to the golden harp in the meadow (scenes/psaltery.js) and stands
// by it, or it is tapped and he goes to it; and ten strings of light spring
// up before him, as tall as the sky. Draw a finger across them, or touch
// them one by one: each sounds its own note, shivers, and flowers open at
// its foot. No two of them can sound ill together. Leave off a moment and
// the garden answers: his own tune comes back to him, sung by the birds (by
// night, by the stars), the light running down the strings out of the sky.
// "The valleys... shout for joy, they also sing" (Psalm 65:13). His companion
// comes to listen, and dances to the answer, and the lambs near him leap.
// When it has answered him three times, the whole garden's praise goes out
// from the Tree of Life: "praise him with the psaltery and harp... let every
// thing that hath breath praise the LORD" (Psalm 150:3, 6).
//
// There is no right tune and nothing to finish. Walking off ends it (a tap or
// a drag low on the screen, below the strings, as always), and if the strings
// are left alone a long while they sink back into the grass of themselves.

import * as THREE from 'three';
import { clamp, shortestAngle } from './util.js';
import { heightAt } from './scenes/terrain.js';
import { STRINGS, HARP_STAND, HARP_AT, LISTEN_AT } from './scenes/psaltery.js';

const BACK = 9.4, UP = 2.9;       // where the view stands behind him as he plays…
const TILT = 0.16;                // …and how far up it looks (radians)
const RISE = 1.5, SINK = 0.8;     // seconds for the strings to come up, and to go
const NEAR = 1.7;                 // standing this near the harp, he goes to play it…
const STAND_FOR = 0.7;            // …after this long…
const AWAY = 3;                   // …and once he has left off, only after he has gone this far
const REACH = 40;                 // px: a touch this near a string is meant for it
const BELOW = 16;                 // px under the strings' feet that still belong to them…
const FEET = 72;                  // …but never the last of the screen, which is his feet's
const PHRASE = 3;                 // notes that make a tune for the garden to answer
const REST = 1.2;                 // seconds he leaves off before it does
const LONGEST = 12;               // notes of his it gives back, the last of them
const ALONE = 45;                 // seconds untouched before the strings go down
const THRICE = 3;                 // answers, and then the garden's praise
const STIR = 7, STIR_AGAIN = 15;  // metres: passing this near, the wind is heard in the strings
const WIND = [2, 4, 7];           // …these three notes
const KEY = 'camino_harp';
const ANSWER = { name: "Yitro'a'u af yashiru", label: 'they shout for joy, they also sing' };
const DIGITS = '1234567890';

// voice.string(i), voice.answer(i, night), voice.stir(i): the sounds.
// free(): whether he may play just now. calm(): any walk or work let go.
// bloom(x, z, n): flowers opened there. praise(): the garden's praise, and
// whether it began. note(text, ms): a few words shown, giving what lets
// them go.
export function createHarping({ psaltery, camera, canvas, character, rig, voice, free, calm, bloom, praise, note, danceLen }) {
  let on = false;
  let onFor = 0;             // seconds he has been playing
  let k = 0;                 // how far the strings have risen
  let asked = false;         // the harp was tapped, or the light sent him: he is on his way to it
  let armed = true;          // standing by it will set him playing
  let near = 0;              // seconds he has stood by it
  let clock = 0;
  let idle = 0;
  let last = 4;              // the string last sounded, where his hand is
  let plucks = 0;
  let answers = 0;           // times the garden has answered, this visit
  let sat = 0;               // …and since he began to play
  let praises = 0;           // times its praise went out for that
  let praiseIn = -1;
  let tune = [];             // what he has played since the last answer: { i, t }
  let coming = [];           // the answer still to be given: { i, t }, by `since`
  let since = 0;
  let danceT = -1;           // his companion's dance
  let word = 0;
  let words = null;
  let stirred = false, stirAt = -1;
  let known = false;
  try { known = localStorage.getItem(KEY) === '1'; } catch (_) { /* told each visit, then */ }
  const bloomed = new Float32Array(STRINGS).fill(-9);
  const fingers = new Map();  // pointer id → where it was, { x, y }, and the string it was set down on

  const me = character.group.position;
  const off = (p) => Math.hypot(p.x - me.x, p.z - me.z);

  // ── Where the strings are on the screen ──
  const _v = new THREE.Vector3();
  const onScreen = (p, r) => {
    _v.copy(p).project(camera);
    return { x: r.left + (_v.x + 1) / 2 * r.width, y: r.top + (1 - _v.y) / 2 * r.height };
  };
  let shownAt = null;        // taken once a frame at most, when a finger is down
  function strings() {
    if (!shownAt) {
      camera.updateMatrixWorld();
      const r = canvas.getBoundingClientRect();
      shownAt = psaltery.feet.map((f, i) => ({ foot: onScreen(f, r), top: onScreen(psaltery.tops[i], r) }));
    }
    return shownAt;
  }
  const up = (s, y) => (s.foot.y - y) / Math.max(1, s.foot.y - s.top.y);
  const across = (s, y) => s.foot.x + (s.top.x - s.foot.x) * clamp(up(s, y), 0, 1);

  // ── A string sounded ──
  function sound(i, high, hard, answering) {
    last = i;
    psaltery.pluck(i, high, hard, answering);
    if (answering) voice.answer(i);
    else voice.string(i);
    if (clock - bloomed[i] > (answering ? 0.1 : 0.3)) {
      bloomed[i] = clock;
      const f = psaltery.feet[i];
      bloom(f.x, f.z, answering ? 4 : 2);
    }
  }
  function play(i, high = 0.4) {
    if (!on || k < 0.5) return;
    if (coming.length) { coming = []; tune = []; }   // he plays on over the answer: a new tune
    plucks++;
    idle = 0;
    tune.push({ i, t: clock });
    if (tune.length > LONGEST) tune.shift();
    sound(i, high, 1, false);
    if (words) { words(); words = null; }
    if (!known) {
      known = true;
      try { localStorage.setItem(KEY, '1'); } catch (_) { /* told again next time */ }
    }
  }

  // ── The finger ──
  // A touch that begins on the strings, or in the sky over them, is theirs
  // until it is lifted (controls.js asks); one that begins below them is his
  // feet's, as ever.
  function claim(e) {
    if (!on) return false;
    const at = strings();
    const line = at.reduce((a, b) => (Math.abs(b.foot.x - e.clientX) < Math.abs(a.foot.x - e.clientX) ? b : a));
    const r = canvas.getBoundingClientRect();
    if (e.clientY > Math.min(line.foot.y + BELOW, r.bottom - FEET)) return false;
    const finger = { x: e.clientX, y: e.clientY, just: -1 };
    fingers.set(e.pointerId, finger);
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* not critical */ }
    let best = -1, d = REACH;
    at.forEach((s, i) => {
      const gone = Math.abs(across(s, e.clientY) - e.clientX);
      if (gone < d) { d = gone; best = i; }
    });
    if (best >= 0) {
      play(best, up(at[best], e.clientY));
      finger.just = best;        // set down beside it and drawn over it, it sounds once
    }
    return true;
  }
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was || !on) return;
    const at = strings();
    const x = e.clientX, y = e.clientY;
    // Every string between where the finger was and where it is, in turn.
    const crossed = [];
    at.forEach((s, i) => {
      const a = was.x - across(s, was.y), b = x - across(s, y);
      if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) crossed.push(i);
    });
    if (x < was.x) crossed.reverse();
    for (const i of crossed) {
      if (i !== was.just) play(i, up(at[i], y));
      was.just = -1;
    }
    was.x = x; was.y = y;
  });
  const lift = e => fingers.delete(e.pointerId);
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  // On a keyboard, the ten digits are the ten strings.
  window.addEventListener('keydown', (e) => {
    if (!on || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const i = e.key.length === 1 ? DIGITS.indexOf(e.key) : -1;
    if (i >= 0) play(i);
  });

  function begin() {
    if (on || !free()) return false;
    calm();
    on = true;
    onFor = 0;
    asked = false;
    armed = false;
    idle = 0;
    sat = 0;
    tune = [];
    coming = [];
    rig.held = 0;
    if (!known) words = note('Draw a finger across the strings.', 12000);
    return true;
  }
  function stop() {
    asked = false;
    if (!on) return;
    on = false;
    near = 0;
    tune = [];
    coming = [];
    praiseIn = -1;
    danceT = -1;
    word = 0;
    fingers.clear();
    if (words) { words(); words = null; }
  }

  // ── Once a frame, before the camera ──
  // here: whether he is in the garden with nothing else having him. walk(x,
  // z): sends him there. still: whether he stands, and is asked nowhere.
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  const FX = Math.sin(HARP_STAND.facing), FZ = Math.cos(HARP_STAND.facing);
  function update(dt, here, night, still, walk) {
    clock += dt;
    shownAt = null;
    if (on && !here) stop();
    const d = off(HARP_AT);
    if (d > AWAY) armed = true;

    // Coming to it: a moment standing by it, and he goes to its near side,
    // and plays.
    if (!on && here && (armed || asked) && still && d < NEAR && free()) {
      near += dt;
      if (near > (asked ? 0.1 : STAND_FOR)) {
        near = 0;
        if (off(HARP_STAND) < 0.6) begin();
        else { asked = true; walk(HARP_STAND.x, HARP_STAND.z); }
      }
    } else near = 0;
    // (Sent to it and stopped short, out of its reach: let go.)
    if (asked && still && d >= NEAR) asked = false;

    // The wind in its strings as he goes by.
    if (d > STIR_AGAIN) stirred = false;
    if (here && !on && !stirred && d < STIR) { stirred = true; stirAt = clock; }
    if (stirAt >= 0) {
      const n = Math.floor((clock - stirAt) / 0.24);
      const before = Math.floor((clock - dt - stirAt) / 0.24);
      if (n !== before && n >= 0 && n < WIND.length && !on) voice.stir(WIND[n]);
      if (n >= WIND.length) stirAt = -1;
    }

    if (on) {
      const p = character.group;
      p.rotation.y += shortestAngle(p.rotation.y, HARP_STAND.facing) * (1 - Math.exp(-6 * dt));
      onFor += dt;
      idle += dt;
      if (idle > ALONE) stop();
    }

    // The garden's answer.
    if (on && !coming.length && tune.length && clock - tune[tune.length - 1].t > REST) {
      if (tune.length >= PHRASE) {
        let t = 0;
        coming = tune.map((n, j) => {
          if (j) t += clamp(n.t - tune[j - 1].t, 0.12, 0.6);
          return { i: n.i, t };
        });
        since = 0;
        answers++;
        sat++;
        idle = 0;
        if (sat === 1) word = 5;
        if (danceT < 0) danceT = 0;
        if (sat % THRICE === 0) praiseIn = t + 0.9;
      }
      tune = [];
    }
    if (coming.length) {
      since += dt;
      while (coming.length && coming[0].t <= since) {
        const n = coming.shift();
        sound(n.i, 0.75, 0.85, true);
      }
    }
    if (praiseIn >= 0 && (praiseIn -= dt) < 0) {
      praiseIn = -1;
      if (praise()) praises++;
      else praiseIn = 1;           // one is still going out: after it
    }
    if (danceT >= 0 && (danceT += dt) > danceLen) danceT = -1;
    if (word > 0) word -= dt;

    // The strings, and the view of them.
    k = clamp(k + (on ? dt / RISE : -dt / SINK), 0, 1);
    const half = camera.fov * Math.PI / 360;
    if (k > 0) {
      psaltery.fit(half, camera.aspect, BACK, UP, TILT);
      const y = heightAt(HARP_STAND.x, HARP_STAND.z) + UP;
      eye.set(HARP_STAND.x - FX * BACK, y, HARP_STAND.z - FZ * BACK);
      look.set(HARP_STAND.x + FX * 9, y + Math.tan(TILT) * (BACK + 9), HARP_STAND.z + FZ * 9);
      rig.setGaze(k, eye, look);
    }
    psaltery.update(dt, k, night, canvas.height, half);
    character.setHarping(on, last / (STRINGS - 1));
  }

  // Whether a tap at this place on the screen is meant for the harp: within
  // a fingertip of it, and less the farther off and smaller it stands.
  function tapped(at, x, y) {
    return !!at && Math.hypot(at.x - x, at.y - y) < clamp(620 / Math.max(off(HARP_AT), 1), 20, 52);
  }

  return {
    update, claim, begin, stop, tapped, play,
    // Sent to it: he plays as soon as he is there.
    ask() { asked = true; armed = true; },
    unask() { asked = false; },
    caption: () => (word > 0 ? ANSWER : null),
    // The names of things round him are not given once he is well into it.
    get quiet() { return on && onFor > 6; },
    get on() { return on; },
    get asked() { return asked; },
    get answering() { return on && (coming.length > 0 || danceT >= 0); },
    get praises() { return praises; },
    get answers() { return answers; },
    // Where his companion comes to listen, while he plays, and her dance.
    get listen() { return on ? LISTEN_AT : null; },
    get danceT() { return danceT; },
    state: () => ({
      on, k: +k.toFixed(3), asked, plucks, answers, answering: coming.length > 0, praises,
      harp: { x: HARP_AT.x, z: HARP_AT.z }, stand: { ...HARP_STAND }, drawn: psaltery.drawn,
      // Where each string is on the screen (client px), halfway up it.
      strings: on ? strings().map(s => ({ x: (s.foot.x + s.top.x) / 2, y: (s.foot.y + s.top.y) / 2, foot: s.foot.y, top: s.top.y })) : null,
    }),
  };
}
