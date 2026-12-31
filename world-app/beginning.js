// "Where wast thou when I laid the foundations of the earth?" (Job 38:4).
//
// v53: he comes to the corner stone in the eastern meadow (scenes/beginning.js)
// and stands by it, and the garden goes back to the beginning. Darkness is
// upon the face of the deep; and then, day by day as Genesis tells it, light,
// the firmament, the dry land and all that grows on it, the sun and the moon
// and the stars, the great whales and the birds, the beasts, and the two of
// them, made of the dust of the ground — and it is the garden again, in the
// morning, and all of it praises. Less than a minute; and he was not there
// for any of it until the sixth day, so neither he nor she is seen till then.
//
// This keeps the time, the view, the words and the sounds; what a moment
// looks like is scenes/beginning.js's to know. It can be left at any time: a
// tap says so, and a second one brings him straight back to the hour he left.

import * as THREE from 'three';
import { clamp, lerp, smoothstep } from './util.js';
import { AT, STAND, STONE, BESIDE } from './scenes/beginning.js';

const NEAR = 2.5;             // standing this near the stone…
const STAND_FOR = 0.9;        // …this long, it begins
const AWAY = 5;               // …and not again until he has gone this far from it
const VEIL_OFF = 1.8;         // seconds for the veil to draw off the deep
const LEAVE = 0.4, BACK = 1.0;  // leaving before the end: the veil comes, and goes
const TWICE = 4;              // seconds within which a second tap means it

// The words, each from its second to its last. (King James; the Hebrew's own
// words first, as with everything named in the garden.)
const WORDS = [
  [0.1, 1.9, 'Eifoh hayita', 'where wast thou'],
  [2.5, 5.0, 'Bereshit', 'in the beginning'],
  [5.2, 8.1, 'Veruach Elohim', 'and the Spirit of God moved upon the face of the waters'],
  [AT.light + 0.1, 12.2, 'Yehi or', 'let there be light'],
  [AT.firmament + 0.1, 17.0, 'Yehi raqia', 'let there be a firmament'],
  [AT.land, 20.6, 'Vetera\'eh hayabashah', 'let the dry land appear'],
  [20.9, 25.9, 'Tadshe ha\'aretz', 'let the earth bring forth grass'],
  [AT.lights - 0.3, 34.6, 'Yehi me\'orot', 'let there be lights in the firmament'],
  [36.4, 38.9, 'Yishretzu hamayim', 'let the waters bring forth abundantly'],
  [39.1, 42.2, 'Ve\'of ye\'ofef', 'and fowl that may fly above the earth'],
  [AT.beasts, 46.2, 'Totze ha\'aretz', 'let the earth bring forth the living creature'],
  [46.5, 50.6, 'Na\'aseh adam', 'let us make man'],
  [AT.good, AT.end + 3.6, 'Vehineh tov me\'od', 'and, behold, it was very good'],
];

// The hour of the day at each moment: broad day while there is no sun yet to
// tell it by; then the first evening, its night, and the morning after.
const HOURS = [[AT.dark, 0.33], [22, 0.33], [AT.lights, 0.485], [AT.evening, 0.51], [30.8, 0.635],
  [32.4, 0.80], [34.0, 0.95], [AT.morning, 1.062]];

// Where the view stands (x, y, z), and which way it looks: degrees south of
// west, and degrees up. It starts low over the water, and rises as the days go.
const VIEWS = [
  [AT.dark, 43.0, 2.3, 3.6, 10, 3],
  [AT.light, 43.2, 2.6, 3.6, 10, 6],
  [AT.firmament, 43.5, 3.6, 3.6, 10, 9],
  [17.4, 43.8, 7.0, 3.6, 8, 3],
  [20.5, 44.2, 10.0, 3.6, 6, -5],
  [25.6, 45.0, 13.0, 3.6, 7, -4],
  [27.0, 45.0, 13.0, 3.6, 13, 9],
  [28.6, 45.0, 13.0, 3.6, 11, 8],
  [31.0, 45.0, 13.0, 3.6, 10, 11],
  [33.6, 45.0, 13.0, 3.6, 12, 17],
  [36.2, 45.0, 12.6, 3.6, 0, 1],
  [38.0, 45.0, 12.0, 3.6, -7, -4],
  [41.0, 45.0, 12.0, 3.6, -2, 5],
  [43.6, 44.5, 11.6, 3.4, 5, -12],
  [46.8, 43.0, 10.6, 2.4, 4, -23],
  [49.4, 39.2, 8.8, 1.6, 0, -24],
  [52.4, 37.8, 6.0, 1.4, 0, -10],
];

// Between one keeping and the next, straight on.
function along(list, T, k) {
  let i = 0;
  while (i < list.length - 2 && T > list[i + 1][0]) i++;
  const a = list[i], b = list[i + 1];
  return lerp(a[k], b[k], clamp((T - a[0]) / (b[0] - a[0]), 0, 1));
}
// …and for the view, rounded through each, so it never stops or turns short.
function curved(list, T, k) {
  let i = 0;
  while (i < list.length - 2 && T > list[i + 1][0]) i++;
  const a = list[i], b = list[i + 1], p = list[i - 1] || a, n = list[i + 2] || b;
  const h = b[0] - a[0], t = clamp((T - a[0]) / h, 0, 1);
  const ma = i ? (b[k] - p[k]) / (b[0] - p[0]) * h : 0;
  const mb = n !== b ? (n[k] - a[k]) / (n[0] - a[0]) * h : 0;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * mb;
}

// The sounds, each at its second: a name in `voice` (main.js), and a note.
const SOUNDS = [
  [0.2, 'low'], [2.0, 'waters', 0], [5.2, 'waters', 1],
  [AT.light, 'light'],
  ...[0, 2, 4, 5, 7].map((n, i) => [AT.firmament + 0.3 + i * 0.75, 'harp', n]),
  [AT.land, 'waters', 1],
  ...[0, 1, 2, 4, 5, 6, 7, 9].map((n, i) => [AT.grass + 0.5 + i * 0.66, 'harp', n]),
  [AT.lights, 'chime'],
  ...[7, 4, 9, 2, 6, 8].map((n, i) => [31.0 + i * 0.62, 'star', n]),
  [AT.whale + 0.1, 'whale'],
  ...['bird', 'bird', 'dove', 'bird', 'bird'].map((n, i) => [AT.fowl + 0.9 + i * 0.55, 'voice', n]),
  ...['lamb', 'ox', 'ewe', 'lamb', 'clap'].map((n, i) => [AT.beasts + 0.7 + i * 0.6, 'voice', n]),
  ...[0, 4, 7, 9].map((n, i) => [AT.dust + i * 0.5, 'harp', n]),
  [AT.man, 'chime'],
];

// voice: the sounds. free(): whether he may just now. calm(): any walk or work
// of his let go. hour: the sky's own state; setTime, setRain: the sky's.
// praise(): the garden's praise, and whether it began. note(text, ms): a few
// words shown, giving what lets them go.
export function createBeginning({ scenery, character, companion, rig, camera, canvas, hour, setTime, setRain, voice, free, calm, praise, note }) {
  const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const me = character.group.position, she = companion.group.position;
  const off = () => Math.hypot(STONE.x - me.x, STONE.z - me.z);

  // The veil: the dark that comes down over the garden before the deep is
  // seen, and the light he comes back through if he leaves before the end.
  const veil = document.createElement('div');
  veil.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;visibility:hidden';
  document.body.appendChild(veil);
  let veiled = 0;
  // (And the words, over sea and sky and grass by turns, have a shade behind
  // them meanwhile: index.html.)
  const worded = b => document.body.classList.toggle('first-days', b);
  function draw(k, color) {
    const o = clamp(k, 0, 1);
    if (o === veiled) return;
    veiled = o;
    if (color) veil.style.background = color;
    veil.style.opacity = o.toFixed(3);
    veil.style.visibility = o > 0 ? 'visible' : 'hidden';
  }
  const DARK = '#05060b', LIGHT = '#f6e9c8';

  let on = false;
  let T = 0;
  let clock = 0;
  let leaving = -1;            // seconds since he was asked back, or -1
  let clearing = -1;           // seconds since he came back, the veil going, or -1
  let armed = true;
  let asked = false;           // the stone was tapped: he is on his way to it
  let near = 0;
  let sounded = 0;             // how many of SOUNDS have been
  let times = 0;               // begun, this visit
  let whole = 0;               // …and seen to the end
  let praises = 0;
  let tapped = -99;            // when he last tapped, on `clock`
  let words = null;
  let word = null;             // the last word, a little after he is himself again
  let wordFor = 0;
  let before = 0;              // the hour he left
  const hers = new THREE.Vector3();
  let hersTurn = 0;
  const eye = new THREE.Vector3(), look = new THREE.Vector3();

  function begin() {
    if (on || !free()) return false;
    calm();
    on = true;
    T = 0;
    leaving = clearing = -1;
    armed = asked = false;
    near = 0;
    sounded = 0;
    times++;
    tapped = -99;
    word = null;
    wordFor = 0;
    before = hour.t;
    worded(true);
    hers.copy(she);
    hersTurn = companion.group.rotation.y;
    return true;
  }
  // The garden given back as it was, but for what `finish` or `leave` say.
  function end() {
    on = false;
    if (!word) worded(false);
    if (T >= AT.dark) setRain(null);   // (before that nothing had been changed)
    rig.setGaze(0);
    if (words) { words(); words = null; }
  }
  function finish() {
    whole++;
    [, , ...word] = WORDS[WORDS.length - 1];
    wordFor = 3.4;
    end();
  }
  function leave() {
    // Before the veil had closed on it nothing has been changed.
    if (T >= AT.dark) {
      setTime(before);
      she.copy(hers);
      companion.group.rotation.y = hersTurn;
    }
    end();
    clearing = 0;
  }
  // Asked back: at once, or (a visitor's tap) if he asks twice.
  function stop() {
    if (on && leaving < 0) leaving = 0;
  }
  function tap() {
    if (!on || leaving >= 0) return;
    if (clock - tapped < TWICE) { stop(); return; }
    tapped = clock;
    if (words) words();
    words = note('Tap again to come back.', TWICE * 1000);
  }

  const sound = ([, kind, n]) => {
    if (voice[kind]) voice[kind](n);
  };

  // ── Once a frame, after everything else that may turn the view ──
  // here: whether he is in the garden with nothing else having him.
  // stands: whether he stands, and is asked nowhere.
  function update(dt, here, stands) {
    clock += dt;
    const d = off();
    scenery.update(dt, d, hour.night, clock);
    if (clearing >= 0) {
      clearing += dt;
      draw(1 - clearing / BACK, LIGHT);
      if (clearing > BACK) clearing = -1;
    }
    if (wordFor > 0 && (wordFor -= dt) <= 0) { word = null; worded(false); }
    if (!on) {
      if (d > AWAY) armed = true;
      if (asked && stands && d >= NEAR) asked = false;   // stopped short of it: let go
      near = here && armed && stands && d < NEAR ? near + dt : 0;
      if (near > STAND_FOR) { near = 0; begin(); }
      if (!on) return;
    }

    const was = T;
    T += dt;
    if (leaving >= 0) {
      leaving += dt;
      draw(Math.max(veiled, leaving / LEAVE), LIGHT);
      if (leaving >= LEAVE) { leave(); return; }
    } else if (T < AT.dark) draw(smoothstep(0, AT.dark - 0.1, T), DARK);
    else draw(1 - smoothstep(AT.dark, AT.dark + VEIL_OFF, T), DARK);

    if (T >= AT.dark && was < AT.dark) {
      // Under the veil: both of them set where they will be made.
      setRain(0);
      me.set(STAND.x, rig.heightAt(STAND.x, STAND.z), STAND.z);
      character.group.rotation.y = rig.yaw = STAND.facing;
      rig.held = 0;
      she.set(BESIDE.x, rig.heightAt(BESIDE.x, BESIDE.z), BESIDE.z);
      companion.group.rotation.y = STAND.facing;
    }
    if (T >= AT.dark && T < AT.morning) setTime(along(HOURS, T, 1));

    while (sounded < SOUNDS.length && SOUNDS[sounded][0] <= T) {
      if (T - SOUNDS[sounded][0] < 0.6) sound(SOUNDS[sounded]);
      sounded++;
    }

    if (T >= AT.dark) {
      // (For whoever asks for less motion, the view stands still in one place
      // and only turns.)
      const V = still ? 26 : T;
      eye.set(curved(VIEWS, V, 1), curved(VIEWS, V, 2), curved(VIEWS, V, 3));
      const south = curved(VIEWS, T, 4) * Math.PI / 180, up = Math.tan(curved(VIEWS, T, 5) * Math.PI / 180);
      look.set(eye.x - Math.cos(south) * 30, eye.y + up * 30, eye.z - Math.sin(south) * 30);
      rig.setGaze(1 - clamp((T - 48.6) / 3.4, 0, 1), eye, look);
    }

    if (T >= AT.good && was < AT.good && praise()) praises++;
    if (T >= AT.end) finish();
  }

  // The garden as it is at this moment, for one frame's drawing (main.js):
  // gives back what undoes it, or null if there is nothing to undo.
  function dress() {
    return on && T >= AT.dark ? scenery.dress(T, clock, camera, canvas.height, still) : null;
  }

  // What the light pass is told of the hour (lightpass.js): before the sun
  // there is none for it to draw a halo round, as when it rains.
  const air = { night: 0, sunElev: 0, rain: 0 };
  function airOf(h) {
    if (!on || T < AT.dark || T >= AT.morning) return h;
    air.night = h.night;
    air.sunElev = h.sunElev;
    air.rain = 1 - smoothstep(AT.lights, AT.lights + 0.7, T);
    return air;
  }

  function caption() {
    if (on) {
      if (leaving >= 0) return null;
      for (const [a, b, name, label] of WORDS) if (T >= a && T < b) return { name, label };
      return null;
    }
    return word ? { name: word[0], label: word[1] } : null;
  }
  const day = () => (!on ? 0 : T < AT.light ? 0 : T < AT.firmament ? 1 : T < AT.land ? 2 : T < AT.lights - 0.3 ? 3
    : T < 36.4 ? 4 : T < AT.beasts ? 5 : T < AT.good ? 6 : 7);

  const STAY = { x: 0, z: 0, quick: false };
  return {
    update, dress, air: airOf, caption, begin, stop, tap,
    get on() { return on; },
    // He stands where he is and takes no steps while it is shown (main.js).
    drive: () => (on ? { move: STAY, world: true } : null),
    // Sent to it: it begins though he has only just come from it.
    ask() { armed = asked = true; near = STAND_FOR; },
    unask() { asked = false; },
    get asked() { return asked; },
    // Whether there is yet any living thing to be heard.
    get hushed() { return on && T >= AT.dark && T < AT.fowl; },
    // Both of them lift up their hands, newly made.
    get hands() { return on && T >= AT.man; },
    get armed() { return armed; },
    get whole() { return whole; },
    get praises() { return praises; },
    stone: { x: STONE.x, z: STONE.z },
    stand: STAND,
    // To a second of it, for looking at any moment of it (tests, the curious).
    seek(t) {
      if (!on || leaving >= 0) return on;
      if (T < AT.dark && t >= AT.dark) update(AT.dark - T + 0.001, true, true);
      T = clamp(t, 0, AT.end - 0.01);
      if (T >= AT.dark) setTime(along(HOURS, Math.min(T, AT.morning), 1));
      return on;
    },
    state: () => ({
      on, t: on ? +T.toFixed(2) : 0, day: day(), times, whole, armed, leaving: on && leaving >= 0,
      drawn: on && T >= AT.dark ? scenery.count : 0,
      stone: { x: STONE.x, z: STONE.z }, stand: { ...STAND },
    }),
  };
}
