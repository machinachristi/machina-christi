// The Garden of Eden — entry point. Builds the renderer and the garden,
// wires input → character → camera, reports readiness (or failure) to the
// parent shell (world.html), and exposes a tiny always-on debug accessor
// (window.__world) that the Playwright smoke suite drives.

import * as THREE from 'three';
import { createGarden } from './scenes/garden.js';
import { createCharacter } from './character.js';
import { CameraRig, fovFor } from './camera-rig.js';
import { createLightPass } from './lightpass.js';
import { createControls } from './controls.js';
import { createWayfinding } from './wayfinding.js';
import { createFooting } from './footing.js';
import { createAmbience } from './audio.js';
import { createRealm } from './realm.js';
import { createStations } from './stations.js';
import { createConsider } from './consider.js';
import { createDance } from './dance.js';
import { createHarping } from './harping.js';
import { createBeginning } from './beginning.js';
import { createBehold } from './behold.js';
import { createSupper } from './supper.js';
import { createWings } from './wings.js';
import { createWorks } from './works.js';
import { createLeading } from './leading.js';
import { riverEdgeDist, poolBrink } from './scenes/terrain.js';
import { TREE_OF_LIFE_POS, TREE_OF_KNOWLEDGE_POS } from './scenes/vegetation.js';
import { LADDER_FOOT } from './scenes/ladder.js';
import { HIS_PLACE } from './heaven/layout.js';
import { mulberry32, breathe, shortestAngle } from './util.js';
import { DANCE_LEN } from './character.js';

// AB#168: each step of opening is marked on the browser's own stopwatch and
// sent with world:ready; world.html shows the steps with ?timing=1. A module
// starts only once every script it imports has arrived and run, so this
// first line is also the moment the scripts are all here.
performance.mark('eden:scripts');

const params = new URLSearchParams(location.search);

// Test hook: the smoke suite loads world.html?debug=forceError to prove that
// a crashed world cannot take the parent page down with it.
if (params.get('debug') === 'forceError') {
  throw new Error('forced test error (debug=forceError)');
}

// AB#164: which way the touches are read (controls.js) — 'new', feet below
// and eyes above, which is what a visitor gets; or 'old', the single drag
// anywhere, kept for now as a way back. `?controls=old` (or `=new`) chooses,
// and the choice is remembered on this device so the plain address keeps it.
const SCHEME = (() => {
  const asked = params.get('controls');
  try {
    if (asked === 'new' || asked === 'old') localStorage.setItem('eden_controls', asked);
    return localStorage.getItem('eden_controls') === 'old' ? 'old' : 'new';
  } catch (_) {
    return asked === 'old' ? 'old' : 'new';   // storage blocked: this visit only
  }
})();

function post(msg) {
  try {
    if (window.parent !== window) window.parent.postMessage(msg, '*');
  } catch (_) { /* standalone visit — no parent to tell */ }
}

// The eden: marks as ms since this frame began, and when it began, so
// world.html can set them on its own clock (AB#168).
function marks() {
  const t = { origin: performance.timeOrigin };
  for (const m of performance.getEntriesByType('mark')) {
    if (m.name.startsWith('eden:')) t[m.name.slice(5)] = Math.round(m.startTime);
  }
  return t;
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  post({ type: 'world:error', message: 'WebGL unavailable: ' + err.message });
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
// How much it sees follows the screen's shape (AB#127) — see camera-rig.js.
const aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.PerspectiveCamera(fovFor(aspect), aspect, 0.1, 900);

// Deterministic planting: the same Eden for every visitor, every reload.
// (Top-level await: the build yields between steps so the parent page's
// loading animation stays alive; a failure here surfaces as an unhandled
// rejection, which index.html relays to the shell as world:error.)
const garden = await createGarden(scene, mulberry32(20260703));
performance.mark('eden:garden');

// The light pass (AB#130): the garden drawn off-screen, then finished like
// a graded film. It steps aside by itself where it cannot run or keep up,
// and the garden is then drawn plainly — see lightpass.js.
const lightPass = createLightPass({
  renderer, scene, light: garden.greatLight, params,
  onChange: on => garden.lightPass(on),
});

// `?fps=1` shows a small line in the corner: whether the light pass is on,
// why, and the frame rate — the easy way to say how a phone is coping.
const fpsNote = params.get('fps') ? document.createElement('div') : null;
if (fpsNote) {
  fpsNote.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9;padding:4px 8px;border-radius:6px;'
    + 'background:rgba(0,0,0,.55);color:#f3e6c0;font:14px/1.3 system-ui,sans-serif;pointer-events:none';
  document.body.appendChild(fpsNote);
}
let fpsNoteIn = 0;

const eve = params.get('character') === 'eve';
const character = createCharacter({ eve });
character.group.position.set(0, garden.heightAt(0, -9.5), -9.5);
// Face the heart of the garden — the sacred trees — on arrival.
character.group.rotation.y = 0;
scene.add(character.group);

const rig = new CameraRig(camera, character.group, garden.heightAt);
rig.beginIntro(garden.sacredMidpoint);

const controls = createControls(renderer.domElement, () => rig.skipIntro(), {
  scheme: SCHEME, claim: e => harping.claim(e),   // (v52: a finger on the harp's strings)
});
if (SCHEME === 'new') {
  document.body.classList.add('controls-new');
  // He comes round into view from behind a little sooner (still well short
  // of his own turning, or a sideways drag would chase its tail — v25).
  rig.yawLambda = 1.5;
}

// The garden's rock is solid ground to go round, not through (v27) — see
// footing.js. Both walkers keep to it. The still pool is no rock: he wades
// into it as he does the river, so it is left out here.
const footing = createFooting(garden.solids.filter(s => !s.water), garden.radius);

// Tap the ground and he walks there (v26, Proverbs 16:9) — see wayfinding.js.
const wayfinding = createWayfinding(scene, camera, renderer.domElement, garden.heightAt, garden.radius, footing, garden.onDryBed);

// The garden's procedural soundscape — wind, near-water, birds by day,
// crickets by night. It follows the sky's clock and the walker's position.
const ambience = createAmbience();

// Jacob's ladder, and heaven above the garden (AB#106): two realms, one
// walker. The realm he is in is the one drawn, and heaven is only built when
// he first heads for the ladder — see realm.js, which also keeps a fault in
// heaven from ever taking the garden down with it.
const realm = createRealm({
  camera, canvas: renderer.domElement, character, rig, params,
  eden: { scene, heightAt: garden.heightAt, radius: garden.radius, footing, wayfinding, namedThing: garden.namedThing },
  // AB#205: heaven's image may come when he is already there. Its pictures
  // are sent to the graphics chip and its shaders made beforehand, one thing
  // at a time. (`false`: heaven is drawn without the light pass.)
  prepare: async (thing, target, pictures = []) => {
    for (const p of pictures) {
      try { await p.image.decode(); } catch (_) { /* unpacked as it is sent, then */ }
      renderer.initTexture(p);
      await breathe();
    }
    await lightPass.prepare(thing, target, camera, false);
  },
  // AB#212: all of heaven that is seen on coming in, a piece at a time.
  prepareAll: async (target) => {
    const until = performance.now() + 4000;
    for (const thing of [...target.children]) {
      const most = until - performance.now();
      if (most <= 0) return;
      await breathe();
      await lightPass.prepareSeen(thing, target, camera, { fine: false, most });
    }
  },
});

// Tap the sky and he lies back in the grass to look up into it (v34, Psalm
// 8:3) — see consider.js. Any tap or drag brings him up again.
const consider = createConsider({ camera, canvas: renderer.domElement, character, rig, heightAt: garden.heightAt });

// Tap him and he dances for joy (v38, Psalm 150:4) — see dance.js. Any drag,
// or a tap anywhere else, and he stops.
const dance = createDance({ scene, camera, canvas: renderer.domElement, character });

// v52 (Psalm 33:2; 144:9): the psaltery of ten strings in the meadow, which
// he goes to and plays, and the garden answers — see harping.js.
const harping = createHarping({
  psaltery: garden.psaltery, camera, canvas: renderer.domElement, character, rig, danceLen: DANCE_LEN,
  voice: {
    string(i) {
      ambience.harp(i, 0.03, 1.15);
      try { if (navigator.vibrate) navigator.vibrate(5); } catch (_) { /* not every phone */ }
    },
    answer: i => ambience.answer(i, garden.hour.night),
    stir: i => ambience.harp(i, 0.11, 0.5),
  },
  // On his own feet in the garden, nothing in his arms and nothing else
  // under way. (Water in his hands is let fall for it, as for anything.)
  free: () => realm.idle && realm.now === 'eden' && stations.idle && !dance.dancing && !consider.lying
    && character.lie === 0 && !wings.riding && !garden.gathering && !garden.cradling && !garden.plantingBusy,
  calm() {
    wayfinding.cancel();
    wings.ask(false);
    forceSit = false;
    garden.spill();
  },
  bloom: garden.bloomAt,
  praise: garden.praiseNow,
  note(text, hold) {
    if (howTo) { howTo(); howTo = null; }   // (the words on how to go about give way to these)
    return showNote(text, hold);
  },
});

// In heaven, tap the sky and the view is carried up to a great height and
// shown the whole city (v43, Revelation 21:10) — see behold.js. Any tap, or
// a drag to walk, brings it down to him again. It only moves the camera, but
// it runs out here, beyond heaven's own guard (realm.js), so every call to it
// goes through `beholding`: if it ever threw, the view comes straight back
// to him and the ladder takes him home, as for any other fault in heaven.
const behold = createBehold({ camera, rig, character });
function beholding(fn, fallback = null) {
  try {
    return fn();
  } catch (err) {
    try { behold.reset(); } catch (_) { /* nothing more to do */ }
    realm.fault('beholding', err);
    return fallback;
  }
}

// In heaven a table stands set for him (v54, Psalm 23:5): he sits down at it
// and it is laid before him up to the light, and his cup runs over — see
// supper.js, which like behold.js runs out here beyond heaven's own guard.
const supper = createSupper({
  character, rig, camera, canvas: renderer.domElement,
  table: cmd => realm.table(cmd),
  walk: (x, z) => realm.kit().wayfinding.walkTo(x, z, realm.kit().namedThing()),
});
function supping(fn, fallback = null) {
  try {
    return fn();
  } catch (err) {
    try { supper.reset(); } catch (_) { /* nothing more to do */ }
    realm.fault('supper', err);
    return fallback;
  }
}
let atTable = false;
function markTable() {
  if (supper.on === atTable) return;
  atTable = supper.on;
  document.body.classList.toggle('at-table', atTable);   // (the words, over a bright table: index.html)
}
// Whether he may sit down to it just now: nothing else under way, and his
// hands free (a leaf of the tree in them, he gives first).
function mayFeast() {
  const sung = realm.song();
  return !behold.on && behold.k === 0 && !dance.dancing && !(sung && (sung.leaf || sung.leafComing || sung.deep > 0.3));
}

// Stations (AB#165): a landmark he walks into opens a game laid over the
// garden, and he comes back to the same spot when it is over — see
// stations.js. While a game is open the garden's drawing and sound pause.
const stations = createStations({
  scene, character,
  cancelWalk: () => wayfinding.cancel(),
  pause: pauseGarden,
  tell: post,
});
function pauseGarden(on) {
  if (on) {
    renderer.setAnimationLoop(null);
  } else {
    clock.getDelta();   // the time away is not garden time
    renderer.setAnimationLoop(frame);
  }
  ambience.rest(on);
}

// The naming caption (Genesis 2:19-20): a quiet line at the foot of the
// screen, filled from the garden's sense of which creature the walker has
// drawn near. CSS carries the fade; the last name lingers through it.
const naming = document.createElement('div');
naming.className = 'naming';
naming.innerHTML = '<span class="naming__name"></span><span class="naming__label"></span>';
document.body.appendChild(naming);
const namingName = naming.querySelector('.naming__name');
const namingLabel = naming.querySelector('.naming__label');
let namingShown = '';
let captionNow = null;
function updateNamingCaption() {
  // The ladder's name by its foot, and in heaven the saint drawn near to
  // (AB#106); in the garden, a word for the work just done (v27: water taken
  // up, the ground watered) has the line for its few seconds; otherwise the
  // nearest thing named.
  // Lying back to look up (v34), the heavens' own words come before the
  // names of things round him, which he can no longer see.
  // Shown the city from on high (v43), the height's own word comes first.
  const given = (realm.now === 'heaven' ? beholding(() => behold.caption()) : null)
    || realm.caption()
    || (realm.now === 'eden'
      // On the great eagle's back (v46) only her words are given: the
      // things round the place he stands are not where he is.
      // (And while the first days are shown, v53, only theirs.)
      ? (beginning.on ? beginning.caption() : wings.riding ? wings.caption()
        : beginning.caption() || harping.caption() || garden.tending() || dance.caption() || consider.caption(garden.signNamed())
          || (consider.lying || harping.quiet ? null : stations.caption() || garden.named() || wings.caption()))
      : null);
  captionNow = given || null;
  const key = given ? given.name + '·' + given.label : '';
  if (key === namingShown) return;
  namingShown = key;
  if (given) {
    namingName.textContent = given.name;
    namingLabel.textContent = given.label;
  }
  naming.classList.toggle('naming--shown', !!given);
}

// What Adam can do (AB#187): the verse given the first time he does a thing,
// the page of pictures behind the leaf in the corner, and the gold light that
// "Show me" puts over a thing — see works.js. The garden is the visitor's to
// wander in first; nothing of this pushes him on. It only listens: each line
// below reads the garden's own tallies for how many times this visit a thing
// on the list (works-list.js) has been done — so that a thing done before,
// asked for again, is seen done again, and its light goes out then. Wrapped
// one by one, so that a tally a later version renames can never stop the
// garden; that thing is only never found.
const DID = {
  dance: () => dance.state().times,
  fruit: () => garden.gather().eaten,
  psaltery: () => harping.answers,
  // (Not when it went out in answer to the harp, v52: only when he stood
  // under the tree for it.)
  praise: () => garden.praise().times - harping.praises - beginning.praises,
  beginning: () => beginning.whole,
  lamb: () => garden.flock().carry.lifts,
  eagle: () => wings.state().rides,
  parting: () => garden.parting().crossings,
  naming: comings(metABeast),
  heavens: () => consider.state().times,
  river: comings(() => seated),
  ladder: comings(() => realm.now === 'heaven'),
  dove: () => garden.cleft().calls,
  ground: () => garden.watering().watered,
  planting: () => garden.planting().planted,
  living: () => garden.livingSong().notes,
  road: () => stations.state().visits,
};

// A thing that is a while going on — sitting by the water, being in heaven,
// standing by a beast while it is named — counted each time it begins. (Read
// a few times a second: more often than any of these begins and ends.)
function comings(going) {
  let was = false, times = 0;
  return () => {
    const is = !!going();
    if (is && !was) times++;
    was = is;
    return times;
  };
}

// Whether he has walked up to an animal and stopped by it, and been given
// its name: one that only passes him as he stands is not his doing. (The
// flock's own sheep are left for the lamb he carries.)
const BEASTS = new Set(['lion', 'wolf', 'ox', 'goat', 'hart', 'hind', 'fawn', 'tortoise', 'wildass',
  'fox', 'coney', 'ostrich', 'behemoth', 'stork', 'ram', 'quail']);
let walkedAt = -Infinity;
function metABeast() {
  const n = garden.named();
  return !!n && BEASTS.has(n.kind) && character.speed < 0.3 && performance.now() - walkedAt < 4000;
}

// What a visitor did before there was a list to keep it on, as far as this
// device remembers (each module's own small memory).
function doneBefore() {
  const has = (key, yes) => {
    try { const v = localStorage.getItem(key); return v !== null && yes(v); } catch (_) { return false; }
  };
  const list = v => { const a = JSON.parse(v); return Array.isArray(a) ? a.filter(Boolean) : []; };
  const done = [];
  if (has('camino_planted', v => list(v).length > 0)) done.push('fruit', 'planting');
  if (has('camino_tended', v => list(v).length > 0)) done.push('ground');
  if (has('camino_eagle', v => v === 'rode')) done.push('eagle');
  if (has('camino_stones', v => v === '1')) done.push('parting');
  if (has('camino_beheld', v => v === '1')) done.push('ladder');
  return done;
}

// The companion — always the other one of the pair, walking on its own.
// Never wired into CameraRig, so the camera keeps following only `character`.
const companion = createCharacter({ eve: !eve });
companion.group.position.set(4.5, garden.heightAt(4.5, -8), -8);
scene.add(companion.group);
// The ground blossoms under the companion's feet too (v28, Isaiah 35:1), so
// a first-time visitor sees it before they have moved at all.
garden.alsoWalking(companion.group.position);

// v46 (Isaiah 40:31; Exodus 19:4): the great eagle wheeling over the garden,
// who comes down beside him when he waits, and carries him round it on her
// back if he goes to her. She lands clear of his companion and the beasts.
const eagleFrom = scene.children.length;
const wings = createWings({
  scene, character, rig, garden, eve,
  others: () => [
    { x: companion.group.position.x, z: companion.group.position.z },
    ...garden.fauna().grazers.map(g => ({ x: g.x, z: g.z })),
  ],
});

// v53 (Genesis 1; Job 38:4-7): the corner stone in the eastern meadow. When
// he stands by it the garden goes back to the beginning, and its first days
// are shown — see beginning.js.
garden.castBeginning({ people: [character.group, companion.group], eagle: scene.children.slice(eagleFrom) });
const beginning = createBeginning({
  scenery: garden.beginning, character, companion, rig, camera, canvas: renderer.domElement,
  hour: garden.hour, setTime: garden.setTime, setRain: garden.setRain,
  voice: {
    low: () => ambience.waters(false),
    waters: rising => ambience.waters(!!rising),
    light() {
      ambience.chime();
      ambience.praise();
      try { if (navigator.vibrate) navigator.vibrate([12, 60, 24]); } catch (_) { /* not every phone */ }
    },
    harp: n => ambience.harp(n),
    star: n => ambience.star(n),
    chime: () => ambience.chime(),
    whale: () => ambience.leviathan(),
    voice: kind => ambience.voice(kind, 0.8),
  },
  // On his own feet in the garden, his arms empty, nothing else under way,
  // and no words up that it would hide. (Water in his hands is let fall.)
  free: () => realm.idle && realm.now === 'eden' && stations.idle && !rig.intro && !dance.dancing && !consider.lying
    && character.lie === 0 && !harping.on && !garden.gathering && !garden.cradling && !garden.plantingBusy
    && !wings.riding && !works.busy,
  calm() {
    wayfinding.cancel();
    wings.ask(false);
    forceSit = false;
    garden.spill();
    if (howTo) { howTo(); howTo = null; }
  },
  praise: garden.praiseNow,
  note: showNote,
});

// Where the gold light stands for each thing he can do, and what a tap on it
// sets him doing (AB#187) — see leading.js.
const leading = createLeading({
  garden, character, camera, wings, stations, wayfinding,
  may: { dance: () => mayDance(true), fly: eagleFree, begin: () => beginning.armed },
  act: {
    ready() {
      rig.skipIntro();
      // (AB#201: the lamb only. Water he may have been asked to pour: whether
      // it falls is for `want`, in leading.js, to say.)
      garden.lambDown();
      garden.askFlock();
      if (consider.lying) consider.rise();
      dance.stop();
      wings.ask(false);
      forceSit = false;
      harping.stop();
    },
    play: () => harping.ask(),
    begin: () => beginning.ask(),
    dance() {
      rig.skipIntro();
      garden.freeHands();   // (v50, AB#201: nothing in his hands is ever in the way)
      return beginDance();
    },
    lie: liePutDown,
  },
});
const works = createWorks({
  who: eve ? 'Eve' : 'Adam', leading,
  did: id => { try { return (DID[id] && Number(DID[id]())) || 0; } catch (_) { return 0; } },
  before: () => { try { return doneBefore(); } catch (_) { return []; } },
  night: () => garden.hour.night > 0.5,
});

let heardCries = 0;
let heardTakeoffs = 0;
let heardLandings = 0;
// Whether the stick has been let go since she took him up: only a pull made
// after that asks her to turn for home (the drag that walked him into her,
// still held as he climbs on, is not that).
let stickLetGo = false;
// …and whether it was already out, while the first days are shown (v53).
let pulled = true;

// A second seeded RNG, independent of the garden's own, so the companion's
// path stays deterministic across reloads and screenshots without disturbing
// the draw order the garden's planting already depends on.
const wanderRng = mulberry32(20260703 + 1);
const companionWander = { mode: 'pause', until: 1.5 + wanderRng() * 2, target: null, memo: {} };

// v52: while he plays the harp she comes to listen, before him a little to
// one side; and when the garden answers him, she dances. ("Let them praise his
// name in the dance... with the timbrel and harp", Psalm 149:3.)
let listenWay = {};
function listening(dt) {
  const to = harping.listen;
  if (!to) { listenWay = {}; return false; }
  const q = companion.group.position;
  const w = companionWander;
  w.mode = 'pause';
  w.until = 2;
  companion.setPraying(false);
  const here = Math.hypot(to.x - q.x, to.z - q.z) < 0.7;
  let move = { x: 0, z: 0 };
  if (here) {
    const p = character.group.position;
    const yaw = Math.atan2(p.x - q.x, p.z - q.z);
    companion.group.rotation.y += shortestAngle(companion.group.rotation.y, yaw) * (1 - Math.exp(-5 * dt));
  } else {
    const way = footing.steer(q, to, listenWay);
    move = { x: way.x, z: way.z, quick: true };
  }
  companion.setDance(here && harping.danceT >= 0 ? harping.danceT : null, 1);
  companion.update(dt, move, null, garden.heightAt, garden.radius, footing.keepOut);
  return true;
}

// Graze/walk idiom borrowed from the lamb (scenes/creatures.js): pause a
// while, walk to a new spot, pause again — but driven through the same
// character.update() interface the player uses, so it gets the same turning,
// terrain-following and walk-cycle animation for free.
function updateCompanion(dt) {
  // v53: while the first days are shown she is not yet, and then she stands
  // at his side, newly made: "male and female created he them" (Genesis 1:27).
  if (beginning.on) {
    companion.setDance(null, 1);
    companion.setPraying(beginning.hands);
    companion.update(dt, { x: 0, z: 0 }, null, garden.heightAt, garden.radius, footing.keepOut);
    companionWander.mode = 'pause';
    companionWander.until = 6;
    return;
  }
  if (listening(dt)) return;
  // When he dances near her (v38, Jeremiah 31:13), she stops where she is,
  // turns to him, and a moment after dances too, the other way round. Her
  // own wandering waits until she has bowed.
  const danceT = dance.companion();
  companion.setDance(danceT !== null && danceT >= 0 ? danceT : null, -dance.dir);
  if (danceT !== null) {
    const p = character.group.position, q = companion.group.position;
    const yaw = Math.atan2(p.x - q.x, p.z - q.z);
    companion.group.rotation.y += shortestAngle(companion.group.rotation.y, yaw) * (1 - Math.exp(-6 * dt));
    companion.update(dt, { x: 0, z: 0 }, null, garden.heightAt, garden.radius, footing.keepOut);
    return;
  }
  // When the garden praises (v44 — "both young men, and maidens... let them
  // praise the name of the LORD", Psalm 148:12-13), she stops where she is
  // if she is near enough to see it, turns to the Tree of Life, and lifts up
  // her hands too until the ring has gone out; then she goes on her way.
  const q = companion.group.position;
  if (garden.praiseRising && !companion.wading
    && Math.hypot(q.x - TREE_OF_LIFE_POS.x, q.z - TREE_OF_LIFE_POS.z) < 16) {
    const yaw = Math.atan2(TREE_OF_LIFE_POS.x - q.x, TREE_OF_LIFE_POS.z - q.z);
    companion.group.rotation.y += shortestAngle(companion.group.rotation.y, yaw) * (1 - Math.exp(-5 * dt));
    companion.setPraying(true);
    companion.update(dt, { x: 0, z: 0 }, null, garden.heightAt, garden.radius, footing.keepOut);
    // Stopped mid-walk, what was left of that walk's time is not kept as a
    // pause: a short one, and then a new way.
    companionWander.until = companionWander.mode === 'walk' ? 1.5 : Math.max(companionWander.until, 1.5);
    companionWander.mode = 'pause';
    return;
  }
  companion.setPraying(false);
  // v47 (Song of Solomon 6:11, "to see whether the vine flourished, and the
  // pomegranates budded"): when a tree he planted springs up within sight of
  // her, she stops where she is and turns to watch it grow.
  const grows = garden.plantingGrowing();
  if (grows && !companion.wading && Math.hypot(q.x - grows.x, q.z - grows.z) < 18) {
    const yaw = Math.atan2(grows.x - q.x, grows.z - q.z);
    companion.group.rotation.y += shortestAngle(companion.group.rotation.y, yaw) * (1 - Math.exp(-5 * dt));
    companion.update(dt, { x: 0, z: 0 }, null, garden.heightAt, garden.radius, footing.keepOut);
    companionWander.until = companionWander.mode === 'walk' ? 1.5 : Math.max(companionWander.until, 1.5);
    companionWander.mode = 'pause';
    return;
  }
  const w = companionWander;
  w.until -= dt;
  let move = { x: 0, z: 0 };

  if (w.mode === 'pause') {
    if (w.until <= 0) {
      w.mode = 'walk';
      const angle = wanderRng() * Math.PI * 2;
      const r = garden.radius * (0.25 + wanderRng() * 0.65);
      // Never a place inside the rock (v27); she goes round it on the way.
      w.target = footing.clear(Math.cos(angle) * r, Math.sin(angle) * r);
      w.memo = {};
      w.until = 30; // generous cap; arrival ends the walk sooner
    }
  } else {
    const dx = w.target.x - companion.group.position.x;
    const dz = w.target.z - companion.group.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.5 || w.until <= 0) {
      w.mode = 'pause';
      w.until = 2 + wanderRng() * 4;
    } else {
      const way = footing.steer(companion.group.position, w.target, w.memo);
      move = { x: way.x, z: way.z };
    }
  }

  // camYaw = null: `move` is already a world-space direction, not camera-space.
  companion.update(dt, move, null, garden.heightAt, garden.radius, footing.keepOut);
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  lightPass.resize();
  rig.fit(window.innerWidth, window.innerHeight);   // a phone turned on its side sees wider, not taller
});

// After a backgrounded tab resumes, don't let the accumulated clock delta
// teleport the world; discard it.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) clock.getDelta();
});

const clock = new THREE.Clock();
let ready = false;
const meta = { version: null };
fetch('./manifest.json')
  .then(r => (r.ok ? r.json() : null))
  .then(m => { if (m) meta.version = m.version; })
  .catch(() => { /* cosmetic only — never fatal */ });

// v52: some things are never seen until something is done — the walls of the
// parted waters, the dance's petals, the great harp's strings. Making their
// shaders ready is slow on a slow phone, and world.html waits only so long,
// so they are left out of the warm-up frame below (each says so itself, as
// `userData.later`) and made ready once the opening shot is over, one at a
// time: drawn for a single frame without leaving a mark on the picture.
// Anything that comes into use before its turn is made ready then instead.
// AB#199: but a thing drawn before its shader is finished stops the whole
// garden until it is, and he stumbled at every one. So their shaders are
// first made in the background (prepareLater, from the moment the garden is
// shown), and none takes its turn to be drawn until its own is finished.
const later = [];
scene.traverse(o => { if (o.userData.later) later.push(o); });
const prepared = new Set();
async function prepareLater() {
  for (const thing of [...later]) {
    await breathe();   // never two in one frame
    try { await lightPass.prepare(thing, scene, camera); } catch (_) { /* made ready as it is drawn, as before */ }
    prepared.add(thing);
  }
}
const LATER_EVERY = 0.3;   // seconds between one and the next
let laterIn = 1;
function readyLater(dt) {
  if (!later.length || rig.intro || (laterIn -= dt) > 0) return null;
  if (!later[0].visible && !prepared.has(later[0])) return null;   // (AB#199)
  laterIn = LATER_EVERY;
  const thing = later.shift();
  if (thing.visible) return null;          // already in use
  const { material } = thing;
  const { colorWrite, depthWrite } = material;
  thing.visible = true;
  material.colorWrite = material.depthWrite = false;
  return () => {
    thing.visible = false;
    material.colorWrite = colorWrite;
    material.depthWrite = depthWrite;
  };
}

// Warm-up frame: the first render compiles every shader and uploads every
// buffer — a one-time stall. Take it here, while the parent's veil still
// fully covers the stage, so the reveal that follows never stutters.
// AB#212: the shaders are first made in the background, many at once. Made by
// the frame itself they come one after another, and a first visit stood frozen
// for one or two seconds.
performance.mark('eden:warm');
try { await lightPass.prepareSeen(scene, scene, camera); } catch (_) { /* made as they are drawn, as before */ }
lightPass.render(scene, camera, garden.hour);
await breathe();
performance.mark('eden:picture');

// The reverence chime is struck once per approach to the sacred trees,
// re-armed only after the walker has properly drawn away again.
let reverent = false;

// The thunder and the dove's answer are both counted in the garden and
// heard here: each new strike sends a roll after it (Job 38:25), each time
// the dove steps out she calls once (Song of Solomon 2:14).
let heardStrikes = 0;
let heardCalls = 0;
let heardNotes = 0;
let heardWater = 0;
let heardFruit = 0;
// v47: the harp climbing as a tree he planted springs up, and the chime as
// the seed goes into the ground and as a tree comes into fruit.
let heardGrowth = 0;
let heardPlantChimes = 0;
let heardPipe = 0;
// v36: the carried lamb's voice, and its mother's calling up to it.
let heardBleats = 0;
let heardEwe = 0;
const cradleSpot = { bosom: new THREE.Vector3(), shoulders: new THREE.Vector3() };
// v33: in heaven, the harps under his steps and the multitude's answer.
let heardHarp = 0;
let heardAnswers = 0;
// v37: leaves of the tree given into his hand, and given by him.
let heardReceived = 0;
let heardGiven = 0;
// v34: a star's note each time one in sight sings.
let heardStars = 0;
// v38: the timbrel under his dancing feet, the harp's tune, and the leap.
let heardBeats = 0;
let heardTune = 0;
let heardLeaps = 0;
// v45: heaven's alleluia when his dance before the glory is done.
let heardDanceAnswers = 0;
// v48: the river's fish in heaven, leaping over him — a note as each falls
// in beyond him, a chime when all have leapt.
let heardFishNotes = 0;
let heardFishRounds = 0;
let heardWatersNotes = 0;      // v51: the lines of the measuring walked over
let heardWatersAnswers = 0;
let heardFeastNotes = 0;       // v54: the feast — lamps, guests, his cup, heaven's answer
let heardFeastBells = 0;
let heardFeastOvers = 0;
let heardFeastAnswers = 0;
// v43: the harp as the golden reed passes each gate, and the city measured.
let heardReed = 0;
let heardMeasured = 0;
// v44: the garden's praise — a harp note as each of the Tree of Life's
// fruits kindles, the lamp's flare as the ring sets out, and the creatures'
// voices as it reaches them.
let heardKindle = 0;
let heardFlares = 0;
let heardVoices = 0;
// v49: the waters parting and coming together, the harp climbing as they
// rise, the chime when they stand, and the timbrel on the far bank.
let heardParts = 0;
let heardCloses = 0;
let heardPartNotes = 0;
let heardPartChimes = 0;
let heardPartBeats = 0;
let heardPartLeaps = 0;
// …and how the camera stands when he is not between them.
const FOLLOW = { distance: rig.distance, height: rig.height };

// Stillness (Genesis 2:19, the creatures drawn to the man): stand quiet by
// the water a moment and the walker settles down to sit, and the shyer
// creatures draw near; the first stir of input rises again. `forceSit` lets a
// visit be seated on command (window.__world.sit) for a deliberate rest.
const SIT_AFTER = 2.5;   // seconds of stillness by the water before sitting
let stillFor = 0;
let seated = false;
let forceSit = false;

// What the walker is asked to do this frame: a drag or key always wins (and
// forgets any walk a tap had begun); otherwise a tap's walk, if there is one.
// `world` marks a step already in world space (the tap's), not the camera's.
// `kit` is the realm he is in (realm.js): its ground, its rock, its way of
// walking to a tapped place, and whatever is named there now. Any input also
// cuts short an arrival's opening shot (heaven's, AB#106).
// v34: while he lies looking up, a tap brings him up again; in the garden,
// a tap on the open sky (which finds no ground to walk to) lays him down.
// v38: a tap on him sets him dancing (while he dances, another tap on him
// lets him finish); a tap anywhere else, or any drag, stops the dance.
// v45: in heaven too, where he dances before the glory.
function readIntent(dt, kit) {
  const tap = controls.takeTap();
  if (tap) {
    rig.skipIntro();
    leading.letGo();
    garden.askFlock();          // (AB#201: on his way to one of them: no longer, unless this tap asks it)
    const played = harping.on;
    harping.stop();   // (v52: a tap below the strings: he leaves off playing)
    // v54: a tap on the table set for him in heaven, clear of himself, takes
    // him to it. (On him, he dances, as ever.)
    // AB#201: one of the flock, or the lamb in his arms (which is on him).
    const onHim = realm.idle && dance.onHim(tap.x, tap.y);
    const sheep = onHim && garden.cradling && realm.now === 'eden' ? 'held' : flockTap(tap.x, tap.y, onHim);
    const toTable = !behold.on && realm.now === 'heaven' && realm.idle && tableTap(tap.x, tap.y);
    if (!toTable) supper.unask();
    if (behold.on) behold.end();
    else if (consider.lying) consider.rise();
    else if (toTable) {
      dance.stop();
      supper.ask();
      kit.wayfinding.walkTo(HIS_PLACE.x, HIS_PLACE.standZ, kit.namedThing());
    } else if (sheep === 'held') {
      // He sets it down, and they all rest. (Not while he is still stooping
      // to take it up: that is the same tap twice over.)
      kit.wayfinding.cancel();
      if (!garden.takingUp) garden.endFlock();
    } else if (onHim && !sheep && (dance.dancing || mayDance(true))) {
      // v50: water in his hands is let fall first: it is never in the way.
      if (!dance.dancing) { garden.freeHands(); beginDance(); }
    } else {
      dance.stop();
      // v46: a tap on the great eagle waiting on the grass walks him to her,
      // and once beside her he climbs up (v50: any water in his hands let
      // fall for her).
      const toEagle = eagleTap(tap.x, tap.y);
      if (toEagle) garden.freeHands();
      // v52: a tap on the golden harp takes him to its near side, to play.
      // (Not the tap he has just left off by.)
      const toHarp = toEagle || played ? null : harpTap(tap.x, tap.y);
      if (toHarp) { garden.freeHands(); harping.ask(); }
      // v53: a tap on the corner stone, and it begins once he is by it.
      const toStone = !toEagle && !toHarp && stoneTap(tap.x, tap.y);
      if (toStone) { garden.freeHands(); beginning.ask(); } else beginning.unask();
      const near = toEagle || toHarp || toStone || (sheep ? tapSheep(sheep, kit) : snapTap(tap.x, tap.y));
      wings.ask(!!toEagle);   // (a tap anywhere else: he has thought better of it)
      if (near) {
        if (!near.stay) kit.wayfinding.walkTo(near.x, near.z, kit.namedThing());
      } else if (!kit.wayfinding.tapAt(tap.x, tap.y, kit.namedThing())
        && realm.idle && consider.aimsAtSky(tap.x, tap.y)) {
        // A tap on the open sky: in the garden he lies back to look up into
        // it; in heaven he is carried up to be shown the city (v43).
        if (kit.name === 'eden') liePutDown();
        else beginBeholding();
      }
    }
  }
  const v = controls.vector();
  if (Math.hypot(v.x, v.z) > 0.001) {
    rig.skipIntro();
    kit.wayfinding.cancel();
    leading.letGo();
    harping.stop();
    wings.ask(false);
    supper.unask();
    garden.askFlock();
    dance.stop();
    behold.end();
    if (consider.lying) consider.rise();
    return { move: v, world: false };
  }
  // (Sent to the eagle, or by the gold light to some place, he goes on to it:
  // a creature named as he passes does not stop him beside it, as it would
  // on a walk elsewhere.)
  const step = kit.wayfinding.intent(character.group.position, wings.asked || harping.asked || beginning.asked || leading.sent || supper.asked || garden.flockAsked ? null : kit.namedThing(), dt);
  return step ? { move: step, world: true } : { move: v, world: false };
}

// AB#164 (new scheme, in the garden): a tap that falls within a thumb's
// width of something worth walking to — a beast of the field, his companion,
// the two trees, the ladder — is taken as meant for it, however small it
// stands in the picture. Gives the place to walk to (a step short of it, on
// his side), or null when the tap is nowhere near any of them.
const SNAP_PX = 44;
const _snap = new THREE.Vector3();
function screenOf(x, z, lift = 0) {
  const rect = renderer.domElement.getBoundingClientRect();
  _snap.set(x, garden.heightAt(x, z) + lift, z).project(camera);
  if (_snap.z > 1 || _snap.z < -1) return null;   // behind the camera
  return { x: rect.left + (_snap.x + 1) / 2 * rect.width, y: rect.top + (1 - _snap.y) / 2 * rect.height };
}
function snapTap(tx, ty) {
  if (SCHEME !== 'new' || realm.now !== 'eden' || !realm.idle || !stations.idle) return null;
  let best = null, bestD = SNAP_PX;
  const offer = (x, z, lift, stand, what) => {
    const at = screenOf(x, z, lift);
    if (!at) return;
    const d = Math.hypot(at.x - tx, at.y - ty);
    if (d < bestD) { bestD = d; best = { x, z, stand, what }; }
  };
  for (const g of garden.fauna().grazers) offer(g.x, g.z, 0.5, 1.4, g.kind);
  offer(companion.group.position.x, companion.group.position.z, 0.9, 1.4, 'companion');
  offer(TREE_OF_LIFE_POS.x, TREE_OF_LIFE_POS.z, 2.5, 3.5, 'tree of life');
  offer(TREE_OF_KNOWLEDGE_POS.x, TREE_OF_KNOWLEDGE_POS.z, 2.5, 3.5, 'tree of knowledge');
  offer(LADDER_FOOT.x, LADDER_FOOT.z, 1.5, 0, 'ladder');
  for (const st of stations.places()) offer(st.x, st.z, 1.1, 0, st.id);
  if (!best) return null;
  const me = character.group.position;
  const dx = me.x - best.x, dz = me.z - best.z, d = Math.hypot(dx, dz);
  if (d <= best.stand + 0.3) return null;   // already beside it
  return { x: best.x + (dx / d) * best.stand, z: best.z + (dz / d) * best.stand, what: best.what };
}

// AB#201: which of the flock a tap fell on, or null: on its own shape as it
// stands on the screen, or hardly wider, so that the grass beside it is
// still grass to walk to. Where he himself is under the finger too (`onHim`),
// it must be squarely on the sheep, and the sheep nearer the eye, or well to
// one side of him.
const SHEEP_FAR = 24;         // metres: further off than this a tap is for the ground there
function flockTap(tx, ty, onHim = false) {
  if (realm.now !== 'eden' || !realm.idle || !stations.idle) return null;
  const me = character.group.position;
  const eye = p => Math.hypot(p.x - camera.position.x, p.z - camera.position.z);
  const him = onHim ? screenOf(me.x, me.z, 1) : null;
  let best = null, bestD = 1;
  for (const S of garden.sheep) {
    if (S.mode === 'carried' || Math.hypot(S.pos.x - me.x, S.pos.z - me.z) > SHEEP_FAR) continue;
    const foot = screenOf(S.pos.x, S.pos.z, 0), top = screenOf(S.pos.x, S.pos.z, S.s);
    if (!foot || !top) continue;
    const tall = foot.y - top.y;                     // px to its own height (about a metre, grown)
    const y = foot.y - tall * (0.6 - 0.2 * S.lie);   // the middle of its body
    const reach = onHim ? Math.max(14, tall * 0.5) : Math.max(22, tall * 0.62 + 5);
    const d = Math.hypot(foot.x - tx, y - ty) / reach;
    if (d >= bestD) continue;
    if (him && eye(S.pos) > eye(me) - 0.5 && Math.abs(him.x - tx) < 16) continue;
    best = S;
    bestD = d;
  }
  return best;
}
// …and what it asks. The lamb: he goes to it and takes it up. A grown sheep: if
// it goes with him already, they all lie down; and if not, he calls them, from
// where he stands if they can hear him, or else going to where they can.
// Gives where he is to walk, or `stay`.
function tapSheep(S, kit) {
  const me = character.group.position;
  const dx = me.x - S.pos.x, dz = me.z - S.pos.z, d = Math.hypot(dx, dz) || 1;
  const short = off => ({ x: S.pos.x + dx / d * off, z: S.pos.z + dz / d * off });
  if (S.lamb) {
    garden.spill();
    garden.askFlock('lamb');
    if (d > 1.2) return short(0.85);
  } else if (S.mode === 'follow') {
    // (Not while his hand is still up to call them: that is the same tap
    // twice over, by someone who did not see it answered yet.)
    if (!garden.beckoning) garden.endFlock();
    return { stay: true };    // (wherever he was going, he goes on)
  } else if (!garden.callFlock()) {
    garden.askFlock('call');
    return short(2.5);
  }
  kit.wayfinding.cancel();
  return { stay: true };
}

// v46: whether a tap fell on the great eagle while she waits for him (within
// a generous thumb's width, she being the one thing he is meant to go to
// then). Gives the place beside her to walk to, or null.
function eagleTap(tx, ty) {
  if (realm.now !== 'eden' || !realm.idle) return null;
  const e = wings.target();
  if (!e) return null;
  const at = screenOf(e.x, e.z, 1.1);
  if (!at || Math.hypot(at.x - tx, at.y - ty) > SNAP_PX * 1.6) return null;
  const me = character.group.position;
  const dx = me.x - e.x, dz = me.z - e.z;
  const d = Math.hypot(dx, dz) || 1;
  const stand = Math.min(d, 1.8);
  return { x: e.x + (dx / d) * stand, z: e.z + (dz / d) * stand, what: 'eagle' };
}

// v52: whether a tap fell on the golden harp: gives where to stand to play.
function harpTap(tx, ty) {
  if (realm.now !== 'eden' || !realm.idle || !stations.idle) return null;
  const { harp, stand } = harpPlace;
  return harping.tapped(screenOf(harp.x, harp.z, 0.9), tx, ty) ? { x: stand.x, z: stand.z, what: 'psaltery' } : null;
}
const harpPlace = harping.state();

// v53: whether a tap fell on the corner stone (as near as for the harp), and
// where to go for it: a step short of it on his own side, or no further if he
// is by it already.
function stoneTap(tx, ty) {
  if (realm.now !== 'eden' || !realm.idle || !stations.idle) return null;
  const { stone } = beginning;
  const at = screenOf(stone.x, stone.z, 0.5);
  const me = character.group.position;
  const dx = me.x - stone.x, dz = me.z - stone.z, d = Math.hypot(dx, dz) || 1;
  if (!at || Math.hypot(at.x - tx, at.y - ty) > Math.max(20, Math.min(52, 620 / d))) return null;
  const off = Math.min(d, 1.9);
  return { x: stone.x + (dx / d) * off, z: stone.z + (dz / d) * off, what: 'cornerstone' };
}

// v54: whether a tap fell on the table set for him in heaven — and not on
// himself, where he stands between it and the eye.
function tableTap(tx, ty) {
  if (!mayFeast() || !supping(() => supper.tapped(tx, ty), false)) return false;
  const at = window.__world.whereIsHe();
  return Math.abs(at.x - tx) > 17 || !dance.onHim(tx, ty);
}

// v46: whether the great eagle may come down to him, or take him up, now:
// in the garden, on his own feet, his hands empty, nothing else under way.
function eagleFree() {
  return realm.idle && realm.now === 'eden' && stations.idle && !dance.dancing && !consider.lying
    && character.lie === 0 && !garden.carrying && !garden.gathering && !garden.cradling && !behold.on
    && !garden.plantingBusy && !harping.on && !beginning.on;
}

// AB#187: whether the gold light may show now (and the time count, after
// which the leaf beckons): not over the opening shot, nor while he is taken
// up with something.
function lightFree() {
  return !rig.intro && !beginning.on && !harping.on && !dance.dancing && !consider.lying && character.lie === 0 && !wings.riding
    && !garden.gathering && !garden.plantingBusy && garden.between < 0.2;
}

// …and the light itself, once a frame. A fault in it puts it out, and the
// garden goes on without.
let guideOut = false;
let howTo = null;            // letting go of the words on how to go about (showHowTo)
function guide(dt, inEden) {
  if (guideOut) return;
  try {
    const settled = realm.idle && stations.idle && !beginning.on;
    if (inEden) leading.update(dt);
    // (A verse waits until he has left off playing the harp, v52.)
    works.update(dt, inEden && settled, settled && !harping.on, lightFree());
    // The words on how to go about stand where a verse comes up: they give
    // way to it, and to the page.
    if (howTo && works.busy) { howTo(); howTo = null; }
  } catch (err) {
    guideOut = true;
    leading.putOut();
    works.putOut();
    console.error('the gold light is out:', err);
  }
}

// Down onto the grass where he stands: any walk he was on is let go, and
// he does not sit by the water as well — nor (v50) keep water in his hands.
function liePutDown() {
  if (!consider.lieDown()) return false;
  harping.stop();
  realm.kit().wayfinding.cancel();
  forceSit = false;
  garden.freeHands();
  return true;
}

// Carried up to be shown the city (v43): only in heaven, and only while the
// realm does not have him; any walk he was on is let go.
function beginBeholding() {
  // (v54: nor while he sits at the table, or the view is still leaving it.)
  if (realm.now !== 'heaven' || !realm.idle || supper.on || supper.k > 0) return false;
  if (!beholding(() => behold.begin(), false)) return false;
  realm.kit().wayfinding.cancel();
  return true;
}

// Whether he may dance just now (v38): on dry ground in the garden, not
// lying back, and with his hands free — no water, fruit or lamb in them, nor
// a fruit on its way down into them. `water` (v50, and AB#201): water in his
// hands, or a lamb in his arms, is no bar, for he would let it go. Whether he
// stands in the water is asked of the ground itself (as character.js does each
// frame), so a jump into the river a moment ago already counts.
function mayDance(water = false) {
  // v45: in heaven, on the sea of glass, while he is not being shown the
  // city from on high, and no leaf of the tree is in his hand or on its way
  // down into it.
  if (realm.now === 'heaven') {
    const sung = realm.song();
    // v51: nor in the river much above his ankles.
    return realm.idle && !behold.on && !supper.drive() && !(sung && (sung.leaf || sung.leafComing || sung.deep > 0.3));
  }
  const p = character.group.position;
  const inWater = garden.heightAt(p.x, p.z) < -0.6 && riverEdgeDist(p.x, p.z) < 0.01;
  return realm.idle && realm.now === 'eden' && !consider.lying && character.lie === 0
    && !inWater && (water || (!garden.carrying && !garden.cradling)) && !garden.gathering && !garden.plantingBusy;
}

// He dances where he stands: any walk he was on is let go, and if he was
// sitting by the water he gets up for it.
function beginDance() {
  // She joins in if she is near, and out of the water. In heaven (v45) he
  // dances alone, and the petals are the garden's: heaven has its own lights.
  const inEden = realm.now === 'eden';
  if (!mayDance() || !dance.start(inEden ? companion.group.position : null, inEden && !companion.wading, inEden)) return false;
  realm.kit().wayfinding.cancel();
  forceSit = false;
  harping.stop();
  return true;
}

// v49: what he is asked to do this frame, bent toward the end of the dry
// way if he is making for the parted river a little wide of it. A step
// asked for by the thumb or the keys is read against the camera, so it is
// turned into the world's own directions first (as character.js does).
const _toDry = { move: { x: 0, z: 0, quick: false }, world: true };
function towardDry(intent) {
  const m = intent.move;
  let wx = m.x, wz = m.z;
  if (!intent.world) {
    const yaw = rig.getYaw(), sin = Math.sin(yaw), cos = Math.cos(yaw);
    wx = -cos * m.x + sin * m.z;
    wz = sin * m.x + cos * m.z;
  }
  const p = character.group.position;
  const bent = garden.leadDry(p.x, p.z, wx, wz, wayfinding.target);
  if (!bent) return intent;
  _toDry.move.x = bent.x;
  _toDry.move.z = bent.z;
  _toDry.move.quick = m.quick;
  return _toDry;
}

function updateStillness(dt, v) {
  if (consider.lying) {
    stillFor = 0;
    seated = false;
    character.setSitting(false);
    return;
  }
  // Dancing (v38) is not sitting still — nor bending down to plant (v47).
  const moving = Math.hypot(v.x, v.z) > 0.001 || dance.dancing || garden.plantingBusy || harping.on;
  if (moving) forceSit = false;   // the first touch of input always rises
  const pos = character.group.position;
  const edge = riverEdgeDist(pos.x, pos.z);
  // On the bank, not out in the water — and not while he holds the lamb
  // (v36): he stands with it, and sits once it is down.
  const byWater = edge > 0.2 && edge < 3.2 && !garden.cradling;
  if (moving || (!byWater && !forceSit)) stillFor = 0;
  else stillFor += dt;
  seated = forceSit || (byWater && stillFor >= SIT_AFTER);
  character.setSitting(seated, 'ground');
}

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);

  controls.update(dt);
  let kit = realm.kit();
  // The eyes' finger turns the view (AB#164) — but not on the ladder or
  // under the veil, nor while he lies looking up. A drag to the right looks
  // to the right.
  const turn = controls.takeLook();
  // (Shown the city from on high, the same drag swings that view instead.)
  if (turn && realm.idle && !consider.lying && !wings.riding && !beginning.on) {
    if (behold.on) beholding(() => behold.turn(-turn));
    else if (supper.on) supper.turn(-turn);   // (v54: looking about from his place at the table)
    else rig.look(-turn);
  }
  // On the ladder, or under the veil between the realms, the realm has him
  // (AB#106): any tap or drag meanwhile is let go.
  // …and under a station's veil, the station has him (AB#165).
  // …and on the great eagle's back (v46) she has him; a tap or a drag then
  // asks her to turn for home.
  // …and (v53) while the first days are shown he stands and sees: a tap or a
  // drag then, and another, and he is back.
  // …and (v54) at the table in heaven he sits, until he is asked to go on.
  const driven = realm.drive() || stations.drive() || wings.drive() || beginning.drive() || supper.drive();
  if (!wings.riding) stickLetGo = false;
  if (!beginning.on && !supper.on) pulled = true;
  let intent;
  if (driven) {
    const tapped = controls.takeTap();
    const pull = controls.vector();
    const pulling = Math.hypot(pull.x, pull.z) > 0.001;
    if (wings.riding && !pulling) stickLetGo = true;
    if (beginning.on) {
      if (tapped || (pulling && !pulled)) beginning.tap();
      pulled = pulling;
    }
    if (wings.riding && (tapped || (pulling && stickLetGo))) wings.hurry();
    // (v54: at the table, a tap lifts up his cup or sends him on; and a pull
    // made since he sat down gets him up.)
    if (supper.on && realm.idle) {
      if (tapped) supping(() => supper.tap(tapped.x, tapped.y));
      if (pulling && !pulled) supping(() => supper.rise());
      pulled = pulling;
    }
    kit.wayfinding.cancel();
    dance.stop();
    harping.stop();
    if (consider.lying) consider.rise();
    intent = driven;
  } else {
    intent = readIntent(dt, kit);
  }
  if (kit.name === 'eden' && !driven) {
    updateStillness(dt, intent.move);
  } else if (seated || forceSit) {
    seated = forceSit = false;
    stillFor = 0;
    character.setSitting(false);
  }
  // v49: making for the parted waters a little wide of them, he is led to
  // the end of the dry way; and between the walls he keeps to it.
  if (kit.name === 'eden' && !driven) intent = towardDry(intent);
  character.setDeepWater(kit.name === 'heaven');
  // (v54: while the view is still coming back to him from the table, which may
  // be from far up it, his steps are read against the view it comes back to.)
  character.update(dt, intent.move, intent.world ? null : supper.k > 0 ? rig.yaw : rig.getYaw(), kit.heightAt, kit.radius, kit.footing.keepOut);
  if (kit.name === 'eden' && !driven) garden.keepDry(character.group.position, dt);
  kit.wayfinding.update(dt);
  // The ladder: may carry him up out of the garden, or back down into it.
  realm.update(dt);
  kit = realm.kit();
  // A station: walking into its landmark opens its game over the garden.
  stations.update(dt, realm.idle && realm.now === 'eden' && !consider.lying && !dance.dancing && !wings.riding && !beginning.on);
  const inEden = kit.name === 'eden';
  if (inEden) updateCompanion(dt);
  if (!inEden && consider.lying) consider.rise();
  consider.update(dt, garden.hour.night, garden.heavensGuide);
  // v43: in heaven the view may be carried up to show him the city; heaven
  // is told how far up it is (the air clears, the reed measures).
  beholding(() => behold.update(dt, !inEden && realm.idle));
  if (!inEden) realm.behold(behold.k, behold.settled);
  rig.raise = realm.raise(rig.yaw);   // (AB#204: lifted toward the King and Queen)
  // v54: the table in heaven, and the view of it, which is its own while he
  // sits there.
  supping(() => supper.update(dt, !inEden && realm.idle, !inEden && realm.idle && mayFeast(),
    !kit.wayfinding.target && character.speed < 0.1 && !driven,
    !driven && !intent.world && character.gait !== 'still' && Math.cos(character.group.rotation.y) > 0.8));
  markTable();
  // AB#204: before the King and Queen he stands clothed: "the same shall be
  // clothed in white raiment" (Revelation 3:5). The robe comes down on him as
  // he comes up into heaven.
  if (!inEden && !character.robed) character.setRobed(true);
  // The white robe stays heaven's: he goes back down
  // the ladder as he came ("and they were both naked, the man and his wife,
  // and were not ashamed", Genesis 2:25).
  if (inEden && character.robed) character.setRobed(false);
  if (!inEden && !realm.idle) character.readyRobe();   // (ready for him behind the veil)
  heavenHowTo(!inEden);
  // v46: the great eagle, in the garden (while he is in heaven she waits).
  // Last before the camera, so that on her back the view is hers.
  if (inEden) wings.update(dt, eagleFree(), beginning.on);
  // v52: the harp he plays, and the view of its strings. (After the others
  // that may turn the view, for while he plays it is the harp's.)
  harping.update(dt, inEden && realm.idle && !driven, garden.hour.night,
    !wayfinding.target && character.speed < 0.1, (x, z) => wayfinding.walkTo(x, z));
  // v53: the first days. (After the rest that may turn the view, for while
  // they are shown it is theirs.)
  beginning.update(dt, inEden && realm.idle && (!driven || beginning.on), !wayfinding.target && character.speed < 0.1);
  // v49: between the walls of water the view draws in behind him, so that
  // they tower.
  const drawIn = inEden ? garden.partingNear : 0;
  rig.distance = FOLLOW.distance - 3.2 * drawIn;
  rig.height = FOLLOW.height + 0.8 * drawIn;
  rig.update(dt);
  // In heaven the garden waits, its clock stilled — "there shall be no
  // night there" (Revelation 21:25) — and his companion with it.
  if (inEden) edenFrame(dt);
  else {
    character.setCarrying(false);
    character.setHolding(null);
    character.setCradling(false);
    character.setBeckoning(false);
    // v47: a seed from the garden stays the garden's until he comes back.
    character.setSeed(false);
    character.setBend(0);
    // v45: he may dance on the sea of glass; on the ladder he may not.
    if (!realm.idle) dance.stop();
    dance.update(dt, 0);
    danceSounds();
    realm.dance(dance.dancing ? dance.t : -1, dance.dir, dance.beats, dance.bows);
    ambience.update(dt, 0, character.group.position, 0, 0, 0, 'heaven');
    heavenSong();
  }
  updateNamingCaption();
  // AB#187: the gold light, and what it has led him to.
  if (character.speed > 0.5) walkedAt = performance.now();
  guide(dt, inEden);
  if (fpsNote && (fpsNoteIn -= dt) <= 0) {
    fpsNoteIn = 0.5;
    const l = lightPass.state();
    fpsNote.textContent = `light ${l.on ? 'on' : 'off'} (${l.reason}) · ${l.fps || '…'} fps`;
  }
  const putBack = inEden ? readyLater(dt) : null;   // (v52)
  // v53: the garden dressed as it was on the day being shown, for this one
  // drawing of it.
  const undress = inEden ? beginning.dress() : null;
  try {
    // Heaven keeps its own light; only the garden is finished by the pass.
    lightPass.render(kit.scene, camera, inEden ? beginning.air(garden.hour) : garden.hour, kit.name === 'eden');
  } catch (err) {
    // Only heaven's drawing is guarded; the garden's is as it always was.
    if (kit.name !== 'heaven') throw err;
    realm.fault('drawing', err);
  } finally {
    if (undress) undress();
    if (putBack) putBack();
  }

  if (!ready) {
    ready = true;
    document.body.dataset.worldReady = '1';
    performance.mark('eden:ready');
    post({ type: 'world:ready', timing: marks() });
    showHowTo();
    prepareLater();
  }
}
renderer.setAnimationLoop(frame);

// AB#164 (new scheme): a few words on how to go about, shown as the garden
// opens and let go a little after. They take no touch. (AB#187: the garden
// is the visitor's to wander in before anything else, and these are all it
// says at first.)
function showHowTo() {
  if (SCHEME !== 'new') return;
  howTo = showNote('Tap a place to walk there. Slide your thumb low on the screen to steer, or higher up to look around.', 18000);
}

// A few quiet words near the top of the screen, let go after `hold` ms (or
// sooner, by calling what this gives back). They take no touch.
function showNote(text, hold) {
  const el = document.createElement('p');
  el.className = 'howto';
  el.setAttribute('role', 'note');
  el.textContent = text;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('howto--shown'));
  let gone = false;
  const letGo = () => {
    if (gone) return;
    gone = true;
    el.classList.remove('howto--shown');
    setTimeout(() => el.remove(), 1500);
  };
  setTimeout(letGo, hold);
  return letGo;
}

// v43: the first time he stands in heaven, a few words say that the sky may
// be tapped — once each time the garden is opened, and no more once he has been shown the city on
// this device (remembered as camino_beheld; if storage is blocked, the words
// are simply given each visit). They go as soon as the view is carried up.
// (AB#187: a verse given for climbing up is let go first; the two would
// stand in the same place.)
let beheldBefore = false;
try { beheldBefore = localStorage.getItem('camino_beheld') === '1'; } catch (_) { /* each visit, then */ }
let heavenNoted = false;
let heavenNote = null;
function heavenHowTo(inHeaven) {
  // (v54: not while he sits at the table, where a tap is for his cup; if the
  // words were up as he sat down, they come again once he has got up.)
  if (heavenNote && supper.on) { heavenNote(); heavenNote = null; heavenNoted = false; }
  if (inHeaven && realm.idle && !heavenNoted && !beheldBefore && !behold.on && !works.busy && !supper.drive()) {
    heavenNoted = true;
    heavenNote = showNote('Tap the sky to be shown the whole city.', 16000);
    const mine = heavenNote;
    setTimeout(() => { if (heavenNote === mine) heavenNote = null; }, 16000);   // (read, and gone of itself)
  }
  if (heavenNote && (!inHeaven || behold.on)) {
    heavenNote();
    heavenNote = null;
  }
  if (behold.settled && !beheldBefore) {
    beheldBefore = true;
    try { localStorage.setItem('camino_beheld', '1'); } catch (_) { /* not kept */ }
  }
}

// The new song in heaven (v33, Revelation 14:2-3; 19:6): a harp's note for
// each step he takes on the sea of glass, and when his prayer has risen, the
// voice of the multitude answering. While he prays, his hands are lifted.
const LEAF_HELD = { leaf: true };
function heavenSong() {
  const song = realm.song();
  character.setPraying(!!(song && song.praying));
  // A leaf of the Tree of Life in his raised hand (v37, Revelation 22:2).
  character.setHolding(song && song.leaf ? LEAF_HELD : null);
  if (!song) return;
  if (song.received !== heardReceived) {
    heardReceived = song.received;
    ambience.harp(9);
  }
  if (song.given !== heardGiven) {
    heardGiven = song.given;
    ambience.chime();
  }
  if (song.notes !== heardHarp) {
    heardHarp = song.notes;
    ambience.harp(song.note);
  }
  // v43: a harp note as the golden reed passes each gate, and a chime when
  // the whole city is measured.
  if (song.reedNotes !== heardReed) {
    heardReed = song.reedNotes;
    ambience.harp(song.reedNote);
  }
  if (song.measured !== heardMeasured) {
    heardMeasured = song.measured;
    ambience.chime();
  }
  if (song.answers !== heardAnswers) {
    heardAnswers = song.answers;
    ambience.alleluia();
  }
  // v45: and when his dance before the glory is done, heaven's alleluia —
  // or, if one has only just been sung (it never sounds over itself), a chime.
  if (song.danceAnswers !== heardDanceAnswers) {
    heardDanceAnswers = song.danceAnswers;
    if (!ambience.alleluia()) ambience.chime();
  }
  // v48: the fish of the river leaping over him (Ezekiel 47:9).
  if (song.fishNotes !== heardFishNotes) {
    heardFishNotes = song.fishNotes;
    ambience.harp(song.fishNote);
  }
  if (song.fishRounds !== heardFishRounds) {
    heardFishRounds = song.fishRounds;
    ambience.chime();
  }
  // v51: a harp note at each line of the measuring he walks over, rising
  // with the water; and heaven's alleluia (or a chime) when he first swims.
  if (song.watersNotes !== heardWatersNotes) {
    heardWatersNotes = song.watersNotes;
    ambience.harp(song.watersNote);
  }
  if (song.watersAnswers !== heardWatersAnswers) {
    heardWatersAnswers = song.watersAnswers;
    if (!ambience.alleluia()) ambience.chime();
  }
  // v54 (Psalm 23:5; Revelation 19:6-9): the harp as the table's lamps kindle
  // and as the gold and the joy go up it, a bell now and then as its guests
  // sit down, a chime and a small stir in the phone as his cup runs over, and
  // heaven's alleluia when the gold comes to the light.
  if (song.feastNotes !== heardFeastNotes) {
    heardFeastNotes = song.feastNotes;
    ambience.harp(song.feastNote);
  }
  if (song.feastBells !== heardFeastBells) {
    heardFeastBells = song.feastBells;
    ambience.answer(song.feastBell, 1);
  }
  if (song.feastOvers !== heardFeastOvers) {
    heardFeastOvers = song.feastOvers;
    ambience.chime();
    try { if (navigator.vibrate) navigator.vibrate([12, 50, 20]); } catch (_) { /* not every phone */ }
  }
  if (song.feastAnswers !== heardFeastAnswers) {
    heardFeastAnswers = song.feastAnswers;
    if (!ambience.alleluia()) ambience.chime();
  }
}

// v38 (Psalm 149:3): the dance keeps its own time; the timbrel sounds each
// step, the harp plays its tune, and the phone gives a little leap too —
// in the garden, and (v45) in heaven.
function danceSounds() {
  if (dance.beats !== heardBeats) {
    heardBeats = dance.beats;
    ambience.timbrel(dance.accent);
  }
  if (dance.notes !== heardTune) {
    heardTune = dance.notes;
    ambience.harp(dance.note);
  }
  if (dance.leaps !== heardLeaps) {
    heardLeaps = dance.leaps;
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) { /* not every phone */ }
  }
}

// v47 (1 Corinthians 3:6): a harp note climbing with each step a tree he
// planted grows, and a chime as the seed goes into the ground and as a tree
// comes into fruit.
function plantingSounds() {
  const song = garden.plantSong();
  if (song.notes !== heardGrowth) {
    heardGrowth = song.notes;
    ambience.harp(song.note);
  }
  if (song.chimes !== heardPlantChimes) {
    heardPlantChimes = song.chimes;
    ambience.chime();
  }
}

// v47: a few quiet words after the first tree he plants — only on a device
// that has planted nothing before. If other words are up just then (the verse
// he is given for it, AB#187), these wait for them to go. (What to do with
// the seed itself, the gold light shows.)
const PLANT_WORDS = { water: 'Bring it water from the pool where you began, and it will grow.' };
let plantWordsWaiting = null;
let plantWordsCheck = 0;
function plantingHint(dt) {
  const h = garden.plantHint();
  if (h) plantWordsWaiting = PLANT_WORDS[h] || null;
  if (!plantWordsWaiting || (plantWordsCheck -= dt) > 0) return;
  plantWordsCheck = 0.5;
  if (works.busy || document.querySelector('.howto')) return;
  showNote(plantWordsWaiting, 9000);
  plantWordsWaiting = null;
}

// Where the visitor sees from, and which way, along the ground (AB#201).
const _eye = { x: 0, z: 0, fx: 0, fz: 1 };
const _way = new THREE.Vector3();
function eyeNow() {
  camera.getWorldDirection(_way);
  _eye.x = camera.position.x;
  _eye.z = camera.position.z;
  _eye.fx = _way.x;
  _eye.fz = _way.z;
  return _eye;
}

// Everything the garden does in a frame while he is in it.
function edenFrame(dt) {
  // Sitting by the water, or lying back in the grass (v34), he is still
  // enough for the shyer creatures to come near.
  const lure = seated || consider.lying
    ? { x: character.group.position.x, z: character.group.position.z }
    : null;
  // While the realm has him (the ladder) his arms are not his own.
  // v44: the Tree of Life answers him only standing on his own feet — not
  // lying back, nor on the ladder.
  const free = realm.idle && !realm.drive() && !consider.lying && character.lie === 0 && !wings.riding && !beginning.on;
  const hour = garden.update(dt, character.group.position, lure, character.group.rotation.y, consider.gaze,
    realm.drive() ? null : character.cradleAt(cradleSpot),
    // (v52: when the garden answers his harp the lambs leap, as when he
    // dances; and while he plays he takes up no water.)
    dance.dancing || harping.answering, character.speed, free, eyeNow(),
    leading.dryHands || harping.on || beginning.on, leading.asked);
  // "Lift up your hands in the sanctuary, and bless the LORD" (v44, Psalm
  // 134:2): he lifts his hands while the garden's praise goes out from the
  // tree he stands under — if they are empty.
  // (And v49, as the waters part before him, and when he is over them.)
  // (And v53, newly made.)
  character.setPraying((garden.praising || garden.partingHands || beginning.hands) && !harping.on && !garden.carrying && !garden.gathering && !garden.cradling);
  praiseSong();
  partingSounds();
  // v38: the dance keeps its own time, with its sounds (danceSounds).
  dance.update(dt, hour.night);
  danceSounds();
  // Water taken up at the river is carried in his cupped hands (v27).
  character.setCarrying(garden.carrying);
  // …and a fruit given him under the tree, until it is eaten (v30).
  character.setHolding(garden.holding());
  // …and its seed, until he plants it, and how far he bends to plant it (v47).
  character.setSeed(garden.seedHeld);
  character.setBend(garden.bend);
  plantingSounds();
  plantingHint(dt);
  // …and the flock's lamb, in his arms at his breast (v36, Isaiah 40:11).
  character.setCradling(garden.cradling, garden.stoop, garden.shoulder);
  character.setBeckoning(garden.beckoning && !garden.cradling);   // (AB#201: he calls the flock)
  // (v53: before the fifth day there is no bird yet to sing, nor cricket: at
  // this one hour of the dusk, neither does.)
  ambience.update(dt, beginning.hushed ? 0.47 : hour.night, character.group.position, hour.rain, garden.wind, Math.max(garden.rush, wings.rush), 'eden');
  // v46: the great eagle's cry as she comes down and as she goes, the cry
  // again as she lifts him, and the chime as she sets him down.
  const eagle = wings.sounds();
  if (eagle.cries !== heardCries) { heardCries = eagle.cries; ambience.cry(); }
  if (eagle.takeoffs !== heardTakeoffs) { heardTakeoffs = eagle.takeoffs; ambience.cry(0.8); }
  if (eagle.landings !== heardLandings) { heardLandings = eagle.landings; ambience.chime(); }
  if (garden.reverence > 0.6 && !reverent) {
    reverent = true;
    ambience.chime();
  } else if (garden.reverence < 0.12) {
    reverent = false;
  }
  const bolt = garden.lightning();
  if (bolt.strikes !== heardStrikes) {
    heardStrikes = bolt.strikes;
    ambience.thunder(1.2 + bolt.dist / 32, bolt.dist);
  }
  const dove = garden.cleft();
  if (dove.calls !== heardCalls) {
    heardCalls = dove.calls;
    ambience.call();
  }
  // "Rejoice even with joy and singing" (v28, Isaiah 35:2): a note for the
  // flowers opening round his feet.
  // (While he dances the harp has the tune, and the flowers keep quiet.)
  const bloom = garden.song();
  if (bloom.notes !== heardNotes) {
    heardNotes = bloom.notes;
    if (!dance.dancing && !harping.on) ambience.bloom(bloom.note);
  }
  // v30: a high note now and then as the water lights round him at night,
  // and one as the fruit comes into his hands and another when it is eaten.
  const water = garden.livingSong();
  if (water.notes !== heardWater) {
    heardWater = water.notes;
    ambience.bloom(water.note);
  }
  const given = garden.gatherSong();
  if (given.notes !== heardFruit) {
    heardFruit = given.notes;
    ambience.bloom(given.note);
  }
  // v31 (John 10:4): the shepherd's pipe, a note as each sheep comes to him
  // and one every few steps while the flock walks with him.
  const piped = garden.flockSong();
  if (piped.notes !== heardPipe) {
    heardPipe = piped.notes;
    ambience.pipe(piped.note);
  }
  // v36 (Isaiah 40:11): the lamb in his arms bleats, and its mother calls.
  if (piped.bleats !== heardBleats) {
    heardBleats = piped.bleats;
    ambience.bleat(true);
  }
  if (piped.calls !== heardEwe) {
    heardEwe = piped.calls;
    ambience.bleat(false);
  }
  // v34 (Job 38:7): a star in sight brightens and sings.
  const sung = garden.starSong();
  if (sung.notes !== heardStars) {
    heardStars = sung.notes;
    ambience.star(sung.note);
  }
}

// The garden's praise (v44, Psalm 150:6): a harp note climbing as each of
// the Tree of Life's twelve fruits kindles; as its lamp flares and the ring
// sets out, a chime, the swell of breath on the garden's chord, and a small
// stir in the phone; then each creature's voice as the ring reaches it.
function praiseSong() {
  const ps = garden.praiseSong();
  if (ps.notes !== heardKindle) {
    heardKindle = ps.notes;
    ambience.harp(ps.note);
  }
  if (ps.flares !== heardFlares) {
    heardFlares = ps.flares;
    ambience.chime();
    ambience.praise();
    try { if (navigator.vibrate) navigator.vibrate([14, 70, 10]); } catch (_) { /* not every phone */ }
  }
  if (ps.voices !== heardVoices) {
    heardVoices = ps.voices;
    ambience.voice(ps.voice, ps.level);
  }
}

// The waters parting (v49, Isaiah 43:16): the rushing of them, a small stir
// in the phone, and the harp climbing as they rise; a chime when they stand;
// the timbrel and the harp on the far bank ("and all the women went out
// after her with timbrels and with dances", Exodus 15:20); the rushing again
// as they come together behind him. Between them all else falls quiet.
function partingSounds() {
  const s = garden.partingSong();
  ambience.hush(garden.between);
  if (s.parts !== heardParts) {
    heardParts = s.parts;
    ambience.waters(true);
    try { if (navigator.vibrate) navigator.vibrate([10, 60, 14, 60, 18, 60, 24]); } catch (_) { /* not every phone */ }
  }
  if (s.closes !== heardCloses) {
    heardCloses = s.closes;
    ambience.waters(false);
  }
  if (s.notes !== heardPartNotes) {
    heardPartNotes = s.notes;
    ambience.harp(s.note);
  }
  if (s.beats !== heardPartBeats) {
    heardPartBeats = s.beats;
    ambience.timbrel(s.accent);
  }
  if (s.chimes !== heardPartChimes) {
    heardPartChimes = s.chimes;
    ambience.chime();
  }
  // "That leviathan, whom thou hast made to play therein" (Psalm 104:26).
  if (s.leaps !== heardPartLeaps) {
    heardPartLeaps = s.leaps;
    ambience.leviathan();
  }
}

// Deliberately tiny, always-on state accessor for tests and debugging.
window.__world = {
  getState() {
    return {
      ready,
      version: meta.version,
      character: eve ? 'eve' : 'adam',
      pos: { x: character.group.position.x, y: character.group.position.y, z: character.group.position.z },
      cam: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      camDist: camera.position.distanceTo(character.group.position),
      camFov: camera.fov,
      // How the walker presently goes (v25, Isaiah 40:31): `gait` is what the
      // input asks for — 'still' | 'walk' | 'quick' — and `speed` the pace
      // actually reached, m/s (eased toward that gait's own steady pace).
      // v26 (Proverbs 16:9): `target` is the place a tap has sent him to
      // ({x, z}, or null), `arrivals` how many such walks have ended, and
      // `how` how the last one did — 'here' on the spot, 'beside' a
      // creature he came up to on the way, 'stopped' given up for want of
      // headway, or 'cancelled' by a drag or a key.
      // v27 (Isaiah 43:2; Proverbs 4:12): `wading` whether he is in the
      // water, and `round` whether a tap's walk is going round rock.
      walk: { gait: character.gait, speed: character.speed, wading: character.wading, ...wayfinding.state() },
      // AB#164: which way the touches are read ('old' | 'new'), whether the
      // thumb stick is out, and how far the view has been turned by hand.
      controls: { ...controls.state(), camYaw: rig.getYaw() },
      // The garden's solid rock (v27, footing.js): how many circles of it.
      footing: { solids: footing.count },
      // v46 (troupe.js): the creatures' moving parts drawn as a few troupes —
      // how many troupes, holding how many parts.
      troupes: garden.troupes,
      // v46 (Isaiah 40:31): the great eagle. `mode` soar | coming | waiting |
      // mounting | flying | dismounting | parting | leaving; `riding` whether
      // he is up on her back (mounting, flying or coming down again);
      // `hidden` whether his own figure is put by meanwhile and `rider`
      // whether the one on her back is shown; `rides`/`comes`/`hurried`
      // counts; `progress` 0..1 along her present way; `landing` where she
      // stands or will stand on the grass.
      eagle: wings.state(),
      companion: {
        character: eve ? 'adam' : 'eve',
        pos: { x: companion.group.position.x, y: companion.group.position.y, z: companion.group.position.z },
      },
      // The day's clock (see scenes/sky.js): t in [0,1), a named phase,
      // and how deep into night the world is.
      time: { t: garden.hour.t, phase: garden.hour.phase, night: garden.hour.night },
      // The moon's own season (v15, Genesis 1:14): how far through the
      // 28-day month she stands (0 full → 0.5 new), and how much of her is
      // presently alight.
      moon: garden.hour.moonPhase,
      // The weather (v7): how deep into a shower the garden is (0 dry → 1),
      // and where each drifting cloud presently lays its shade. `clearing`
      // (v13, Job 26:8) eases 1→0 in the minutes right after a shower passes.
      // `season` (v25, Deuteronomy 11:14): how deep the long year stands in
      // the first rain's season and in the latter rain's, 0..1 each.
      weather: {
        rain: garden.hour.rain, shade: garden.hour.shade, clearing: garden.hour.clearing,
        season: garden.hour.season,
      },
      // The signs' slow wheel through the long year (Genesis 1:14), radians.
      heavens: { wheel: garden.hour.wheel },
      // The ambience (audio.js): supported/muted/actually-running.
      sound: ambience.state(),
      // The four heads' standing stones — name and where each stands.
      stones: garden.stones,
      // The stepping stones of the river crossing.
      crossing: garden.crossing,
      // The named signs of the night sky (Genesis 1:14; Job 9:9).
      constellations: garden.constellations,
      // A census of the creatures, with each flyer's present mode.
      fauna: garden.fauna(),
      // The naming (Genesis 2:19-20): the creature whose name is presently
      // given to the walker standing near it, or null apart from them all.
      naming: garden.named(),
      // Stillness (Genesis 2:19): whether the walker sits at rest by the water.
      stillness: { sitting: seated },
      // The eastward gate of light (Genesis 3:24, foreshadowed) — and how
      // strongly the keeper is presently hinted above it (v9, dawn only).
      gate: garden.gate(),
      // AB#165: the stations — which there are, where each stands, and
      // whether one's game is open over the garden just now.
      stations: stations.state(),
      // v49 (Isaiah 43:16; Psalm 66:6): the waters parting. `stage` whole |
      // parting | parted | closing; `open` how far, 0..1; `on` whether he is
      // on the dry bed between them; `times` how often they have parted,
      // `crossings` how often he has gone over; `leaps` how often the great
      // one has leapt over the road; `drawn` whether any of it is
      // being drawn at all; `memorial` the twelve stones on the far bank.
      parting: garden.parting(),
      // How many reed blades stand along the banks.
      reeds: garden.reeds,
      // Reflections on the water (v9): how many bank trees lay an impression
      // on the surface. (The gate's glint and the sky's tint are always on.)
      reflections: garden.reflections,
      // The walker's wake (v9): how many rings presently widen on the water.
      wake: garden.wake(),
      // Blossom on the wind (v9): petals adrift, and how golden the hour is.
      petals: garden.petals(),
      // Dew at first light (v9): how strongly the meadow presently glints.
      dew: garden.dew(),
      // The subtle presence near the Tree of Knowledge (Genesis 3:1): whether
      // it presently stirs the grass, and where.
      presence: garden.presence(),
      // The cool of the day (v10, Genesis 3:8 foreshadowed): how strongly
      // the evening gust presently moves through the garden, 0..1.
      wind: garden.wind,
      // The spring of Eden (v10, Genesis 2:10): where the river is first found.
      spring: garden.spring(),
      // Footprints on the banks (v10, Genesis 2:15): how many presently
      // linger in the sand.
      footprints: garden.footprints(),
      // Fruit in season (v10, Genesis 1:29): the fig and pomegranate trees
      // that bear fruit, each namable like any living thing in the garden.
      fruit: garden.fruit,
      // The tree apart at the river's bank (v12, Psalm 1:3): always fruited,
      // named the same way as any living thing in the garden.
      waterTree: garden.waterTree,
      // The stork's nest, high in her own fir tree (v13, Psalm 104:17):
      // named the same way as any living thing in the garden.
      storks: garden.storks,
      // Locust bands adrift the meadow, no king over any of them (v13,
      // Proverbs 30:27).
      locusts: garden.locusts(),
      // Low puddles glisten a while after a shower (v14, Psalm 65:10):
      // how full the ground presently stands.
      puddles: garden.puddles(),
      // Wildflowers dotting the meadow grass (v14, Genesis 1:11): a fixed
      // count, planted once.
      wildflowers: garden.wildflowers,
      // A rainbow easing in with the sky's own clearing glow after a shower
      // passes (v14, Genesis 9:13).
      rainbow: garden.rainbow(),
      // On the seventh day (v11, Genesis 2:2-3): which day of the visit this
      // is, and whether it presently keeps the deeper rest.
      sabbath: { day: garden.hour.day, active: garden.hour.sabbath },
      // "When the morning stars sang together" (v11, Job 38:7): how strongly
      // that swell presently sounds, 0 apart from it.
      morningStars: garden.hour.morningStars,
      // Gold, bdellium, and onyx where the Pishon runs (v11, Genesis 2:11-12):
      // kept for the curious — a fixed count, planted once.
      wealth: garden.wealth,
      // The sacred trees' nests (v11, Genesis 1:22): how many chicks have
      // shown themselves so far this visit — and (v15, Psalm 84:3) each
      // nest's own keeper, at home or off on a short errand.
      nests: garden.nests(),
      // Cedars of Lebanon along the northern rim (v15, Psalm 104:16): a
      // fixed count, planted once.
      cedars: garden.cedars,
      // Webs strung in the meadow grass, shown by the dew that catches on
      // them (v15, Proverbs 30:28).
      web: garden.web(),
      // Willows leaning over the brook where it runs widest (v16,
      // Leviticus 23:40): a fixed count, planted once.
      willows: garden.willows,
      // The ants' worn road between their hill and the grain (v16,
      // Proverbs 6:6-8): whether the column is presently at work.
      ants: garden.ants(),
      // Every tree's shadow, drawn out long toward evening and swinging
      // round with the sun (v16, Psalm 102:11).
      shadows: garden.shadows(),
      // The evening star, alight over the west as the sun goes down (v16,
      // Psalm 104:19), before any other star is given.
      eveningStar: garden.hour.eveningStar,
      // v18: the almond, first to blossom (Jeremiah 1:11), the frankincense
      // on the warmer western slope (Song of Solomon 4:14), and the hyssop
      // tucked among the rocky rim, least of all the trees (1 Kings 4:33) —
      // each a fixed count, planted once.
      almond: garden.almond,
      frankincense: garden.frankincense,
      hyssop: garden.hyssop,
      // v19: the lilies standing among their thorns (Song of Solomon 2:2),
      // the camphire orchard whose bloom stirs on the evening gust (Song of
      // Solomon 4:13), the one fig tree that keeps the long year rather than
      // the day (Matthew 24:32 — `leaf` 0 bare to 1 in full summer leaf),
      // and the vapours that ascend through the heat of the middle day
      // (Psalm 135:7).
      lilies: garden.lilies,
      camphire: garden.camphire,
      fig: garden.fig(),
      vapours: garden.vapours(),
      // How far round the long 28-day year the garden presently stands, 0
      // to 1 — what the fig's leaf is reading.
      year: garden.hour.year,
      // v20: the myrtle and the fir come up beside the thorn stands (Isaiah
      // 55:13) and the sheaves stand bound at the field's edge (Genesis
      // 37:7) — fixed counts, planted once. The little foxes keep the vine
      // (Song of Solomon 2:15 — `out` 0 hidden to 1 abroad among it), and
      // the hoarfrost lies on the coldest turn of the long year (Psalm
      // 147:16 — `lay` 0 to 1, and 0 on every other day of it).
      myrtle: garden.myrtle,
      sheaves: garden.sheaves,
      foxes: garden.foxes(),
      hoarfrost: garden.hoarfrost(),
      // v21: the olive one dove goes to for a leaf (Genesis 8:11 — the leaf
      // itself rides on `fauna.flyers[].leaf`), the springs running down
      // off the rim into the valleys (Psalm 104:10), the mandrakes under
      // the vine (Song of Solomon 7:13 — `scent` 0 to 1, strongest toward
      // evening), behemoth lying on his bank (Job 40:21-22), and the shafts
      // of light a low sun sends through the crowns (Job 38:24 — `lit` 0 to
      // 1, and 0 through the broad of the day).
      olive: garden.olive,
      springs: garden.springs(),
      mandrakes: garden.mandrakes(),
      behemoth: garden.behemoth(),
      rays: garden.rays(),
      // v22: the owl keeping the night watch in the cedars (Psalm 102:6 —
      // `watching` 0 through the whole of the day), the place where a rill
      // runs into the river and deep calls to deep (Psalm 42:7), the ram held
      // by his horns on the eastern rim (Genesis 22:13), the poplar, hazel
      // and chestnut over the watering place (Genesis 30:37), and the seed
      // the walker's own passage looses out of the meadow (Genesis 1:11-12 —
      // `adrift` is how much down is presently in the air).
      owl: garden.owl(),
      deeps: garden.deeps(),
      ram: garden.ram(),
      rods: garden.rods(),
      seed: garden.seed(),
      wildvine: garden.wildvine(),
      rocks: garden.rocks(),
      swallows: garden.swallows(),
      spices: garden.spices(),
      stump: garden.stump(),
      // v24: the dove in the cleft of the rock (Song of Solomon 2:14 —
      // `shown` 0 to 1 as she steps out to whoever has come near, `calls`
      // how many times she has answered), the honey in the same rock (Psalm
      // 81:16), the ostrich and her eggs (Job 39:13-16 — `passes` counts the
      // times she has run straight past them), and the lightning in the
      // heaviest of a shower (Job 38:25 — `strikes` so far, `flash` 0 to 1).
      cleft: garden.cleft(),
      honey: garden.honey(),
      ostrich: garden.ostrich(),
      lightning: garden.lightning(),
      // v25: the mustard grown into a tree, with the birds lodging in it
      // (Matthew 13:31-32); the manna found lying as the dew goes up (Exodus
      // 16:14 — `lay` 0 to 1, and 0 all through a sabbath); and the eagle's
      // crag with her young in the nest (Deuteronomy 32:11 — `stir` 0 to 1
      // while she hangs over them; her own mode rides on `fauna.eagle`).
      mustard: garden.mustard(),
      manna: garden.manna(),
      eyrie: garden.eyrie(),
      // v26: how ripe the corn stands over the long year (John 4:35 — `ripe`
      // 0 the green blade to 1 white to harvest); the hind on the stair of
      // ledges under the crag (Habakkuk 3:19 — `ledge` 0 at the foot, up to
      // 5 at the top); the shittah trees on the southern rim (Isaiah 41:19);
      // and how fresh the grass still stands after a shower (Deuteronomy
      // 32:2 — `fresh` 0 to 1, easing back to 0 as the ground dries).
      grain: garden.grain(),
      hind: garden.hind(),
      acacia: garden.acacia(),
      tender: garden.tender(),
      // v27: the first of Adam's own work (Genesis 2:5-6, 2:15) — `carrying`
      // whether water from the still pool (v50) is in his hands, `dips` and
      // `watered` how many times this visit he has taken it up and poured
      // it out, `spilled` how often he let it fall for something else, and each
      // dry patch's `wet` 0 (dry ground) to 1 (green, in flower), kept
      // across visits. The flags in the shallows (Job 8:11 — `bloom` 0 to 1
      // in their spring season), and the fry swarming there (Genesis 1:20 —
      // `scattered` how many shoals a wading walker has presently startled).
      // The hind's fawn rides on `hind.fawn`.
      watering: garden.watering(),
      // v30: the living water (Revelation 22:1) — `sun`/`moon` how brightly
      // each can glitter on the river now, `glow` the water's own night
      // light, `stir` how much a wading walker lights it, `trail` how many
      // waded places still shine; and the gathering (Genesis 2:16) — `stage`
      // idle|falling|holding|eating, `given`/`eaten` this visit.
      living: garden.living(),
      gather: garden.gather(),
      // v47: the trees he plants (Genesis 1:29; 1 Corinthians 3:6) — `seed`
      // the kind in his hand or null, `stage` idle|looking|kneeling|rising,
      // `trees` each with its `level` (1 a shoot … 5 grown, in fruit),
      // `shown` how tall it is drawn now (0..1 of grown) and `fruit` how
      // much fruit; `planted`/`watered` this visit, `remembered` how many
      // were kept from earlier visits, `bearing` how many give fruit.
      planting: garden.planting(),
      flags: garden.flags(),
      fry: garden.fry(),
      // v36: the doves washing in their shallow (Song of Solomon 5:12) —
      // `shown` by day, `washes`/`shakes` so far, `joys` each time he has
      // come in among them, `drops` in the air now.
      doves: garden.doves(),
      // v28: the ground blossoming wherever he walks (Isaiah 35:1-2 — `open`
      // flowers standing open now, `byWalker` how many came up under his own
      // feet rather than his companion's, `ringing` while his stillness is
      // spreading them out round him, `notes` how many have been sung).
      blossom: garden.blossom(),
      // v29: the great flock (Matthew 6:26) — `mode` dance|before|travelling|
      // away|settling|roost|rising, `call` 0..1 how far it has come to wheel
      // before the walker, `arrivals` each time it has, `near` its distance.
      murmuration: garden.murmuration(),
      // AB#106 (Genesis 28:12): which realm he is in — `now` 'eden' or
      // 'heaven' — and `passage`, the way between them he is on (null, or
      // 'up' | 'veiled' | 'arriving' | 'leaving' | 'down' | 'stepping');
      // `built` once heaven stands ready, `failed` if anything in it went
      // wrong (the ladder then rests for the visit). `ladder`: its foot, and
      // the angels going up and down it. `heaven`: what stands there, once
      // built — how many saints and lights, today's saint, the one drawn
      // near to. `caption`: what the line under the screen gives now.
      realm: realm.state(),
      ladder: garden.ladder(),
      heaven: realm.heavenState(),
      caption: captionNow,
      // AB#187: what he can do — `found` what he has done, in order, on this
      // device, and `all` there is; `target` the thing the gold light is for
      // (`chosen` if it was asked for on the page), `light` whether it shows
      // just now and `say` its words; `giving` the one whose verse is up;
      // `open` whether the page is, `leaf` whether its button is there,
      // `glow` whether it glows and `words` whether it says "Adam can…".
      works: works.state(),
      // v31: the flock that knows him (John 10:4; Psalm 23:2) — `following`
      // how many walk with him, `lying` how many lie down (round him, or
      // where they graze at noon and by night), `gathered` while they stand
      // round him, `home` the pasture they keep (remembered across visits),
      // `joins`/`rests` this visit, `sheep[]` where each stands and how.
      // v36 (Isaiah 40:11): `carry` — the lamb in his arms, `stage`
      // none|lifting|held|lowering|leaping, `shoulders` while it rides up
      // across them (Luke 15:5), `lifts`/`setDowns`, its mother's `calls`.
      // AB#201: `asked` what a tap has sent him to do and he has not come to
      // yet ('lamb' | 'call' | null), `calls` how often he has called them.
      flock: garden.flock(),
      // v34: considering the heavens (Psalm 8:3) — `lying` whether he lies
      // back in the grass to look up, `lie` how far down he is (0 standing →
      // 1 lying back), `gaze` how far the view is his own, `up`/`yaw` where
      // his eyes are, `word` the heavens' word while it is given, `times`
      // this visit. `host` (Genesis 15:5; Psalm 147:4): the night's own stars
      // — `adapt` how used to the dark his eyes have grown, `band` whether
      // the Milky Way is drawn, `going`/`named` the sign his eyes go to and
      // the one whose name is given, `sung` how many stars have sung.
      consider: { ...consider.state(), host: garden.host() },
      // v38: dancing for joy (Psalm 150:4) — `dancing`, `t` seconds into it,
      // `dir` which way round he turns, `times` this visit, `beats`/`notes`
      // the timbrel's strokes and the harp's notes so far, `petals` in the
      // air now, `companion` whether she dances too, `leaps` taken.
      dance: dance.state(),
      // v52: the psaltery of ten strings (Psalm 33:2) — `on` while he plays,
      // `k` how far the great strings have risen, `plucks` the strings he
      // has sounded and `answers` the times the garden has sung his tune
      // back, this visit, `answering` while it does, `praises` how often its
      // whole praise went out for that; `harp` and `stand` where the harp
      // is and where he stands to play it, `strings` where each is on the
      // screen while he does, `drawn` how many draw calls beyond the harp's.
      psaltery: harping.state(),
      // v53: the first days (Genesis 1; Job 38:4-7) — `on` while they are
      // shown, `t` seconds into them, `day` which it is (0 the darkness
      // before the first, 7 the rest after the sixth), `times` begun and
      // `whole` seen to the end this visit, `leaving` while he is brought
      // back before it, `armed` whether standing by the stone will begin
      // them; `stone` where it is and `stand` where he stands, `drawn` how
      // many draw calls beyond the garden's own.
      beginning: beginning.state(),
      // v43: shown the city from on high (Revelation 21:10) — `on` while the
      // view is carried up, `k` how far up it is (0 with him → 1), `settled`
      // once it is there and looking, `turned` how far a drag has swung it,
      // `range` how far off it stands (by the screen's shape), `word` the
      // height's word while it is given, `times` this visit. What heaven
      // does meanwhile rides on `heaven.reed`.
      behold: behold.state(),
      // v54: his place at the table in heaven (Psalm 23:5) — `stage` none |
      // down (sitting down) | sat | up (getting up), `k` how far the view is
      // the table's, `asked` whether he is on his way to it by a tap, `flown`
      // how many metres the view has gone up the table with the gold and
      // `gone` whether it has made that journey this sitting, `lifts` of his
      // cup, `cupInHand` while he holds it up. The feast itself rides on
      // `heaven.feast`.
      // (`robed`: in the white robe given him in heaven, which he keeps until he
      // goes back down the ladder.)
      supper: { ...supper.state(), robed: character.robed },
      // v44: every thing that hath breath (Psalm 150:6) — `stage` idle |
      // kindling (the Tree of Life's fruit lighting one by one) | going (the
      // ring out over the garden) | settling; `t` seconds into it, `radius`
      // how far out the ring is, `lit` fruits kindled, `trees` planted trees
      // it has reached, `voices` creatures that have answered, `praying`
      // whether his hands are lifted, `armed` whether the tree will answer
      // him the next time he stands under it, `times` this visit, `drawn`
      // whether the motes are drawn just now (one draw call, only then).
      praise: garden.praise(),
      // Live render cost, so the smoke suite can hold every future
      // refinement to the performance budget.
      // (AB#130: the garden's own cost, taken before the light pass's
      // finishing steps, which are not the garden's.)
      render: {
        calls: lightPass.cost.calls,
        triangles: lightPass.cost.triangles,
      },
      // The light pass: whether it is on, why, and the frame rate it last
      // measured (0 until its first three-second window is in).
      light: lightPass.state(),
      // AB#199: how many of the things first seen later on (the parted waters,
      // the dance's petals…) have yet to take their turn at being got ready.
      later: later.length,
    };
  },
  // Jump the day's clock — 'dawn'|'morning'|'noon'|'evening'|'dusk'|'night'
  // or a number in [0,1). For tests, screenshots, and the curious.
  setTime(v) {
    const hour = garden.setTime(v);
    return { t: hour.t, phase: hour.phase, night: hour.night };
  },
  // Quiet or wake the ambience (persisted, same as the corner toggle).
  setMuted(b) {
    ambience.setMuted(b);
    return ambience.state();
  },
  // Call the rain (1), send it away (0), or hand the sky back its own
  // shower clock (null). For tests, screenshots, and the curious.
  setRain(v) {
    const hour = garden.setRain(v);
    return { rain: hour.rain };
  },
  // Jump straight to a given day (1-indexed) — for tests, and the curious
  // who don't want to wait six days for the seventh (v11, Genesis 2:2-3).
  // `null` hands the count back to the real elapsed clock.
  setDay(v) {
    const hour = garden.setDay(v);
    return { day: hour.day, sabbath: hour.sabbath };
  },
  // Sit the walker down where they stand (true) or rise again (false) — the
  // deliberate form of the stillness the water invites. For tests and rest.
  sit(on = true) {
    if (on && consider.lying) consider.rise();
    forceSit = !!on;
    return { sitting: forceSit };
  },
  // Lie back in the grass to look up (true), as a tap on the sky does, or
  // get up again (false) — for tests and the curious (v34). Returns whether
  // he lies (he will not in the water, nor in heaven, nor on the ladder).
  consider(on = true) {
    if (!on) consider.rise();
    else if (realm.idle && realm.now === 'eden') liePutDown();
    return consider.lying;
  },
  // Call the subtle presence to stir the grass near the Tree of Knowledge
  // now, rather than waiting on its own rare clock. For a glimpse, and tests.
  stir() {
    return garden.stir();
  },
  // Set him dancing where he stands (true), as a tap on him does, or stop
  // (false) — for tests and the curious (v38). Returns whether he dances
  // (not in the water, nor lying back, nor with his hands full, nor in
  // heaven or on the ladder).
  dance(on = true) {
    if (!on) dance.stop();
    else if (!dance.dancing) beginDance();
    return dance.dancing;
  },
  // v52: go to the golden harp and play (true), as a tap on it does, or
  // leave off (false). Returns its state.
  harp(go = true) {
    if (!go) harping.stop();
    else if (realm.idle && realm.now === 'eden' && !harping.on) {
      harping.ask();
      wayfinding.walkTo(harpPlace.stand.x, harpPlace.stand.z);
    }
    return harping.state();
  },
  // v53: the first days. true: they begin, wherever he is; a number: on to
  // that second of them, while they are shown; false: back to the garden.
  // Gives back their state.
  beginning(cmd) {
    if (cmd === true) beginning.begin();
    else if (cmd === false) beginning.stop();
    else if (typeof cmd === 'number') beginning.seek(cmd);
    return beginning.state();
  },
  // The garden praises now (v44), as it does when he stands under the Tree
  // of Life — wherever he is. Returns whether it began (not if it already
  // goes out).
  praise() {
    return garden.praiseNow();
  },
  // Carry the view up to show him the city (true), as a tap on heaven's sky
  // does, or bring it down again (false) — for tests and the curious (v43).
  // Returns whether it is carried up (only in heaven, off the ladder).
  behold(on = true) {
    if (!on) behold.end();
    else beginBeholding();
    return behold.on;
  },
  // Where he presently stands on the screen, in client pixels — so a test
  // can tap him as a visitor would.
  // v46: the great eagle. 'come': down beside him now (if there is open
  // ground in his sight); 'ride': up onto her back, once she waits;
  // 'home': turn for home, in the air; 'where': where she stands on the
  // screen while she waits (client px), for tapping her. Otherwise, and
  // after each of the first three, gives back her state.
  eagle(cmd) {
    if (cmd === 'where') {
      const e = wings.target();
      return e ? screenOf(e.x, e.z, 1.1) : null;
    }
    if (cmd === 'come') wings.come();
    else if (cmd === 'ride') wings.ride();
    else if (cmd === 'home') wings.hurry();
    return wings.state();
  },
  // AB#187: what he can do. 'wander': as though he had walked about a long
  // while with nothing new found, so that the leaf beckons on the next
  // frame (a minute of garden time is several under a software renderer).
  // Gives back what works.js knows, as getState's `works`.
  works(cmd) {
    if (cmd === 'wander') works.wander();
    return works.state();
  },
  // v54: the table in heaven. true: he sits down at it, from wherever he
  // stands there; a number: on to that second of the feast; 'lift': he lifts
  // up his cup; false: he gets up; 'where': where the table is on the screen
  // (client px), for tapping it. Otherwise gives back how his place at it
  // stands (getState's `supper`).
  supper(cmd) {
    if (cmd === 'where') return realm.now === 'heaven' ? supper.where() : null;
    if (realm.now === 'heaven' && realm.idle) {
      if (cmd === true && mayFeast()) { realm.kit().wayfinding.cancel(); dance.stop(); supping(() => supper.begin()); }
      else if (typeof cmd === 'number') supping(() => supper.seek(cmd));
      else if (cmd === 'lift') supping(() => supper.lift());
      else if (cmd === false) supping(() => supper.rise());
    }
    return supper.state();
  },
  whereIsHe() {
    const p = character.group.position;
    const v = new THREE.Vector3(p.x, p.y + 1.0, p.z).project(camera);
    const rect = renderer.domElement.getBoundingClientRect();
    return { x: rect.left + (v.x + 1) / 2 * rect.width, y: rect.top + (1 - v.y) / 2 * rect.height };
  },
  // Send the walker to a place on the ground as a tap would (v26) — for
  // tests and the curious. Returns the place he is going (clamped inside
  // the garden's rim).
  walkTo(x, z) {
    if (!realm.idle) return null;   // not on the ladder, nor under the veil
    if (supper.on || supper.drive()) {   // (v54: he gets up from the table first)
      supping(() => supper.rise(x, z));
      return { x, z };
    }
    const kit = realm.kit();
    dance.stop();   // he stops dancing to go (v38)
    harping.stop();
    return kit.wayfinding.walkTo(x, z, kit.namedThing());
  },
  // AB#164: where a place in the garden stands on the screen, and what a
  // tap at a screen point would be taken as meant for (new scheme) — so the
  // tests can aim a tap a little wide of a creature and see it still land.
  screenOf(x, z, lift = 0) { return screenOf(x, z, lift); },
  // v47: the nearest good ground for a tree he plants, searched outward
  // from (x, z): { tree: {x, z}, stand: {x, z, facing}, water: {x, z} } —
  // where it would stand, where to stand to plant it there, and where to
  // take up water for it (v50: at the still pool's edge) — or null.
  plantingSpot(x, z) { return garden.plantingSpot(x, z); },
  // v50: the still pool's edge on the side of (x, z), where he stands to
  // take up water.
  poolBrink(x, z) { return poolBrink(x, z, 0.5); },
  snapFor(x, y) { return snapTap(x, y); },
  // AB#201: which of the flock a tap at a screen point would be taken as
  // meant for: 'lamb' | 'sheep' | 'held' (the lamb in his arms), or null.
  sheepAt(x, y) {
    const onHim = dance.onHim(x, y);
    if (onHim && garden.cradling) return 'held';
    const S = flockTap(x, y, onHim);
    return S ? (S.lamb ? 'lamb' : 'sheep') : null;
  },
  // Drop the character anywhere, for tests and debugging — lets the smoke
  // suite probe far terrain (the river's four heads, the rim) without
  // scripted walks. The walk-radius clamp still governs actual walking.
  // Optional `facing` (radians, yaw) also turns the character, and with it
  // where the follow camera settles — screenshots become composable.
  teleport(x, z, facing) {
    if (!realm.idle) return this.getState().pos;   // never off the ladder, nor out from under the veil
    const kit = realm.kit();
    kit.wayfinding.cancel();   // a walk begun from somewhere else no longer applies
    dance.stop();              // …nor a dance (v38)
    harping.stop();            // …nor his playing (v52)
    wings.cancel();            // …nor the great eagle's flight (v46): he is set down at once
    supping(() => supper.reset());   // …nor his place at the table (v54)
    character.group.position.set(x, kit.heightAt(x, z), z);
    if (typeof facing === 'number') {
      character.group.rotation.y = facing;
      // The camera's own slower yaw (v25) takes the new facing outright, so
      // it settles in behind as promptly as it always did.
      rig.yaw = facing;
      rig.held = 0;   // …and any turn of the view by hand is forgotten (AB#164)
    }
    return this.getState().pos;
  },
  // Reads back a grid of drawing-buffer pixels right after an explicit
  // render, so the smoke test can prove the canvas holds a real scene.
  samplePixels(grid = 5) {
    { const k = realm.kit(); lightPass.render(k.scene, camera, garden.hour, k.name === 'eden'); }
    const gl = renderer.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const px = new Uint8Array(4);
    const out = [];
    for (let i = 0; i < grid; i++) {
      for (let j = 0; j < grid; j++) {
        const x = Math.floor(((i + 0.5) / grid) * w);
        const y = Math.floor(((j + 0.5) / grid) * h);
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        out.push([px[0], px[1], px[2], px[3]]);
      }
    }
    return out;
  },
};
