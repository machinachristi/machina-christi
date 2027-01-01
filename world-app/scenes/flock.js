// "And when he putteth forth his own sheep, he goeth before them, and the
// sheep follow him: for they know his voice" (John 10:4). "He maketh me to
// lie down in green pastures: he leadeth me beside the still waters"
// (Psalm 23:2).
//
// A flock of its own keeps a pasture on the open meadow south of the river,
// a little way from where every visit begins — a ewe and a ram and their lamb, grazing
// with their heads down, wandering a few steps to fresh grass, grazing again.
//
// AB#201: a tap begins it, and stopping ends it. (Until then his coming near
// gathered them, and his standing still both took up the lamb and laid the
// sheep down, so that a visitor who stopped to be rid of them was handed the
// lamb instead.) The whole of it:
//
//   He walks by: they lift their heads and watch him, the lamb bleats, and
//     they stay where they are.
//   A tap on the ewe or the ram: he calls, and they come to him and walk at
//     his side, one on either hand and the lamb by its mother, so that they
//     never stand between him and the eye. A tap on either again, and they
//     lie down where they are.
//   A tap on the lamb: he goes to it, stoops, and lifts it into his arms, and
//     the others come with him. A tap on it there, and he sets it down.
//   He stands still a moment: it is over. He sets the lamb down, and they
//     lie down round him and stay, until they are tapped again.
//
// Only a tap ever begins it, and one stop always ends it: nothing here may be
// made to start by his coming near or standing still. (Called, or the lamb
// just lifted, they give him a good while to set out before it counts.)
//
// They will not wade: if he goes into the river they wait at the brink and
// drink until he comes back, or stops, or has gone so far on that they let him
// go. Wherever he leaves them is their pasture after that, and the garden
// remembers it (`camino_fold`), so next visit the flock is grazing where it
// was left. Through the heat of the middle day and through the night the
// grazing flock lies down where it is, "where thou makest thy flock to rest at
// noon" (Song of Solomon 1:7).
//
// v36, "he shall gather the lambs with his arm, and carry them in his
// bosom, and shall gently lead those that are with young" (Isaiah 40:11): he
// carries it at his breast, through the river, too, where the others will not
// follow. Once he walks on with it he swings it up across his shoulders, "he
// layeth it on his shoulders, rejoicing" (Luke 15:5), and down into his arms
// again when he stops; its head turns to look about, its mother close at his
// side looking up at it and calling, and the lamb answering her. It never keeps
// him from anything (AB#201): asked to do something else, he lets it leap
// down, and his hands are free at once. Set down across the water from its
// mother it waits there; and when neither is in sight, it is with her again.
//
// No score, no count, nothing to lose: a sheep that strays is only a sheep
// grazing. Three sheep in four draw calls — bodies, heads, legs and the
// shadows they stand on are each one instanced mesh, written once a frame.

import * as THREE from 'three';
import { heightAt, riverEdgeDist, GARDEN_RADIUS, poolEdgeDist } from './terrain.js';
import { crossing } from './parting.js';
import { TREE_OF_LIFE_POS, TREE_OF_KNOWLEDGE_POS } from './vegetation.js';
import { LIFE_TREE } from './lifetree.js';
import { createFooting } from '../footing.js';
import { clamp, damp, shortestAngle, mulberry32, smoothstep, mergeColored } from '../util.js';

const ADULTS = 2;   // the mother and the father
const LAMBS = 1;
const PASTURE_LIM = GARDEN_RADIUS - 10.5;   // no pasture further out than this
const COUNT = ADULTS + LAMBS;
// The first pasture: the open meadow between the two sacred trees and the
// river, dead ahead of where every visit begins — the very place the opening
// shot gazes at, so the flock is in sight from the first moment, even on a
// narrow phone — and far enough off (≈15 m) that it waits to be walked to.
const HOME = { x: 0, z: 5.5 };
const PASTURE = 4.5;              // how far a grazing sheep wanders from it
const LEAVE = 26;                 // he has gone this far on: it lets him go
const STILL_SPEED = 0.3;          // m/s; slower than this he is standing
const AWAY = 4.7;                 // a sheep laid down stays down until he is this far off
const CRUMB = 0.4;                // spacing of the way he went, metres
const CRUMBS = 96;                // how much of it is kept (≈38 m)
const BRINK = 0.35;               // riverEdgeDist nearer than this is the water
const KEY = 'camino_fold';
const CAPTION_FOR = 4;
const NEAR_CAPTION = { name: 'Tson', label: 'the flock' };
const FOLLOW_CAPTION = { name: 'Tson', label: 'they know his voice' };
const REST_CAPTION = { name: 'Yarbitseni', label: 'he maketh me to lie down' };

// AB#201, he walks by: they watch him.
const HEED = 6;                   // he comes this near: it lifts its head to him
const HEED_FOR = 6;               // …and looks at him so many seconds, and grazes on
const GREET_EVERY = 14;           // seconds between the lamb's greetings
// …and how it ends.
const REST_AFTER = 2;             // seconds he has stood: it is over
const WAIT_FIRST = 8;             // …but this long, if he has not walked on since he called, or took up the lamb
const SET_OUT = 1;                // metres: this far, and he has
// …and how they hear him and go with him.
const CALL_REACH = 14;            // metres his voice carries
const WITH_IT = 9;                // …and any grazing this near one that hears him comes with it
const CALL_FOR = 1.3;             // seconds his hand is up to them
const ASK_FOR = 20;               // seconds a thing asked of them is waited for
// Where each walks with him: metres to his side (− his left), and back. The
// ewe and her lamb on the one hand, the ram on the other, and the way before
// him and the sight of him left clear. (Which hand is which follows from
// where they are — `hand`.)
const PLACES = [[-1.4, 0.25], [1.5, 0.4], [-2.15, 0.75]];
const AT_HEEL = [-1.15, 0.15];    // the mother, while he carries her lamb
const EAGER = 2.4;                // how hard they make for their places (1/s)
const RUN = 5.4;                  // m/s at most: a little quicker than he goes at his quickest

// v36 (Isaiah 40:11): the lamb carried in his bosom, and set down again.
const LIFT_REACH = 1.3;           // the lamb is this near him
const LIFT_TIME = 0.8;            // seconds from the grass up into his arms, or back down
const LEAP_TIME = 0.55;           // …and leaping down of itself (and a little more, the further it leaps)
const FRISK_FOR = 1.3;            // seconds the lamb skips about once it is down
const BY_MOTHER = 7;              // metres: set down this near her, it goes and lies by her
// v38 (Psalm 114:4, "the little hills like lambs"): while he dances, the
// lambs near him leap about too, and go on a moment after he has bowed.
const JOY_NEAR = 12;              // metres
const JOY_FRISK = 1.1;            // seconds of skipping kept topped up while he dances…
const JOY_AGAIN = 0.45;           // …from whenever it runs down to this
const CALL_EVERY = 4.5;           // the ewe calls up to her lamb about this often
// Where he sets the lamb down, in order of choice: a step before him on his
// right, then on his left, then straight before him, at either side, and
// behind — the first good one (setDownSpot). (Metres ahead, metres to his
// right.)
const SET_DOWN_AT = [[0.8, 0.45], [0.8, -0.45], [1.0, 0], [0.2, 0.8], [0.2, -0.8], [-0.6, 0.5], [-0.6, -0.5]];
const TRY_EVERY = 0.25;           // seconds between looks for a place to set it down
const LEAP_TO = [0.9, 1.4, 2.2, 3.2, 4.4, 5.8];   // metres: how far out it may leap to dry grass
const CARRY_CAPTION = { name: 'Uvecheiko yissa', label: 'he carrieth them in his bosom' };
const SET_DOWN_CAPTION = { name: 'Alot yenahel', label: 'he gently leadeth those with young' };

// The shepherd's tune: semitones above E4, in the E major pentatonic the
// garden's chime and blossom notes already keep. One note as each sheep
// joins, and one every few steps while the flock walks with him.
const MELODY = [7, 9, 12, 9, 7, 4, 7, 9, 7, 4, 2, 0];
const PIPE_EVERY = 2.4;
const NOTE_GAP = 0.34;   // the notes owed as several fall in at once, one by one

// Through the heat of the middle day (inside sky.js's noon, 0.24–0.46) and
// through the night, the grazing flock lies down where it is. Pure, so a
// test can ask it a question.
export function restOf(t, night) {
  const noon = smoothstep(0.27, 0.3, t) * (1 - smoothstep(0.41, 0.44, t));
  return Math.max(noon, smoothstep(0.45, 0.7, night));
}

const WOOL = new THREE.Color(0xF7F1E3);
const FACE = new THREE.Color(0x5A4636);
const HOOF = 0x4A3A2E;

function ewe() {
  const wool = (geo) => ({ geo: geo.toNonIndexed(), color: WOOL });
  const body = [
    wool(new THREE.CapsuleGeometry(0.3, 0.5, 3, 8).rotateX(Math.PI / 2).translate(0, 0.64, 0)),
    // Fleece in lumps, so the back reads as wool and not as a smooth pod.
    // Rounded (detail 1), not chunky: big flat facets on a grey fleece read
    // as a heap of stones, worst of all once the sheep has lain down.
    // Six lumps along the back are enough: the capsule already rounds the
    // flanks, and every lump is paid for once per sheep.
    ...[[0.15, 0.8, 0.16], [-0.15, 0.8, 0.12], [0, 0.86, -0.08], [0.16, 0.76, -0.25],
      [-0.15, 0.77, -0.23], [0, 0.82, 0.3]]
      .map(([x, y, z]) => wool(new THREE.IcosahedronGeometry(0.18, 1).translate(x, y, z))),
    wool(new THREE.IcosahedronGeometry(0.09, 0).translate(0, 0.66, -0.5)),   // the tail
  ];
  // The head, built about its own pivot at the top of the neck.
  const head = [
    { geo: new THREE.CapsuleGeometry(0.095, 0.16, 2, 6).toNonIndexed()
      .rotateX(Math.PI / 2 + 0.55).translate(0, -0.06, 0.13), color: FACE },
    wool(new THREE.IcosahedronGeometry(0.12, 1).translate(0, 0.07, 0.02)),
    ...[-1, 1].map(sx => ({
      geo: new THREE.ConeGeometry(0.045, 0.15, 4).toNonIndexed()
        .rotateZ(sx * 1.35).translate(sx * 0.14, 0.02, 0.04),
      color: FACE,
    })),
  ];
  return { body: mergeColored(body), head: mergeColored(head) };
}

const HEAD_AT = new THREE.Vector3(0, 0.8, 0.44);
const LEG_AT = [[-0.13, 0.22], [0.13, 0.22], [-0.13, -0.22], [0.13, -0.22]];
const LEG_Y = 0.21;   // legs pivot about their middle (0.42 long)
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function loadHome() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const h = JSON.parse(raw);
    if (!h || !Number.isFinite(h.x) || !Number.isFinite(h.z)) return null;
    if (Math.hypot(h.x, h.z) > PASTURE_LIM + 0.5) return null;
    if (riverEdgeDist(h.x, h.z) < 2.5) return null;
    if (poolEdgeDist(h.x, h.z) < 2.5) return null;   // (v50: the pool now lies there)
    return { x: h.x, z: h.z };
  } catch (e) {
    return null;
  }
}

function saveHome(h) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ x: +h.x.toFixed(2), z: +h.z.toFixed(2) }));
  } catch (e) { /* a private window keeps no memory; the flock is no worse for it */ }
}

// solids: garden.js's rock circles — sheep go round the rock as he does.
// trees: vegetation's own tree spots. He walks through a trunk without
// noticing; a sheep grazing through one would be the first thing noticed, so
// for the flock every trunk is solid too, the two sacred trees' the widest.
export function createFlock(scene, solids = [], trees = []) {
  // Own seeded stream: a flock of its own shifts nothing already planted.
  const rng = mulberry32(20260853);
  const footing = createFooting([
    ...solids,
    { x: TREE_OF_LIFE_POS.x, z: TREE_OF_LIFE_POS.z, r: LIFE_TREE.rootRadius - 0.3 },   // round its flared roots (AB#129)
    { x: TREE_OF_KNOWLEDGE_POS.x, z: TREE_OF_KNOWLEDGE_POS.z, r: 0.7 },
    ...trees.map(t => ({ x: t.x, z: t.z, r: 0.45 })),
  ], GARDEN_RADIUS - 2);
  const home = loadHome() || { x: HOME.x, z: HOME.z };
  const remembered = !(home.x === HOME.x && home.z === HOME.z);

  const parts = ewe();
  const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const bodyMesh = new THREE.InstancedMesh(parts.body, lambert(), COUNT);
  const headMesh = new THREE.InstancedMesh(parts.head, lambert(), COUNT);
  const legMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.042, 0.034, 0.42, 5),
    new THREE.MeshLambertMaterial({ color: HOOF, flatShading: true }),
    COUNT * 4,
  );
  const shadowMesh = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x1c2814, transparent: true, opacity: 0.22, depthWrite: false }),
    COUNT,
  );
  for (const m of [bodyMesh, headMesh, legMesh, shadowMesh]) {
    m.frustumCulled = false;   // the flock ranges wherever he leads it
    scene.add(m);
  }

  // Each sheep: where it stands and how. `rank` is its place in the line
  // of those that go with him (-1 while it grazes).
  const sheep = [];
  const tint = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const lamb = i >= ADULTS;
    let x = home.x, z = home.z;
    for (let k = 0; k < 20; k++) {
      const a = rng() * Math.PI * 2, r = PASTURE * Math.sqrt(rng());
      x = home.x + Math.cos(a) * r;
      z = home.z + Math.sin(a) * r;
      if (riverEdgeDist(x, z) > 1.5) break;
    }
    ({ x, z } = footing.keepOut({ x, z }));
    const s = lamb ? 0.6 + rng() * 0.08 : 0.92 + rng() * 0.14;
    // The lamb whitest; the parents' fleece a little cream or a little grey.
    const shade = lamb ? 1 : 0.93 + rng() * 0.07;
    tint.setRGB(shade, shade * (0.98 + rng() * 0.02), shade * (0.94 + rng() * 0.05));
    bodyMesh.setColorAt(i, tint);
    headMesh.setColorAt(i, tint);
    sheep.push({
      pos: new THREE.Vector3(x, heightAt(x, z), z),
      yaw: rng() * Math.PI * 2, s, lamb,
      mode: 'graze', until: 1 + rng() * 5, target: { x, z },
      rank: -1, side: rng() * 2 - 1, rested: false,
      phase: rng() * 6, pace: 0, dip: 0.8, lie: 0, hop: 0, drinking: false,
      // v36: how far up into his arms (0..1), the height it is held at, the
      // head's turn to the side, and how long it has left to frisk.
      up: 0, heldY: 0, turn: 0, frisk: 0,
      // AB#201: how long it will yet look at him, as he comes by; and which
      // way round each trunk it is going.
      heed: HEED_FOR, memo: {},
    });
  }

  // The way he went, newest last: a ring of points CRUMB apart.
  const crumbs = new Float32Array(CRUMBS * 2);
  let crumbHead = 0, crumbCount = 0;
  function crumbAt(k) {   // k = 0 is the newest
    const j = ((crumbHead - 1 - k) % CRUMBS + CRUMBS) % CRUMBS;
    return j;
  }
  function layCrumb(x, z) {
    crumbs[crumbHead * 2] = x;
    crumbs[crumbHead * 2 + 1] = z;
    crumbHead = (crumbHead + 1) % CRUMBS;
    crumbCount = Math.min(crumbCount + 1, CRUMBS);
  }
  // The point `dist` back along the way he went, written into `out`.
  function pointBack(w, dist, out) {
    let px = w.x, pz = w.z, left = dist;
    for (let k = 0; k < crumbCount; k++) {
      const j = crumbAt(k);
      const cx = crumbs[j * 2], cz = crumbs[j * 2 + 1];
      const seg = Math.hypot(cx - px, cz - pz);
      if (seg >= left && seg > 1e-6) {
        out.x = px + (cx - px) * (left / seg);
        out.z = pz + (cz - pz) * (left / seg);
        return out;
      }
      left -= seg;
      px = cx; pz = cz;
    }
    out.x = px; out.z = pz;
    return out;
  }

  let followers = 0;
  let lying = 0;
  let round = 0;          // how many lie round him, laid down by his stopping
  let joins = 0;
  let rests = 0;
  let still = 0;
  let speed = 0;
  let caption = null;
  let captionLeft = 0;
  let notes = 0;
  let note = MELODY[0];
  let tune = 0;
  let pipeT = 0;
  let owed = 0;           // notes still to sing for sheep that fell in
  let noteT = 0;
  const last = new THREE.Vector3();
  let hasLast = false;

  // AB#201: what has been asked of them by a tap, and whether it is over.
  let asked = null;       // 'lamb' — he is on his way to lift it; 'call' — to where they will hear him
  let askedLeft = 0;
  let setOut = 0;         // metres he has walked since he called, or took up the lamb
  let calls = 0;          // how many times he has called them
  let calling = 0;        // seconds left of his hand up to them
  let resting = null;     // they are lying down round him: { left } until it is told
  let hand = 1;           // 1: the ewe walks on his left and the ram on his right; −1: the other way about
  let handT = 0;
  let heading = 0;        // the way he goes, eased, for the places at his side
  let greetT = 0;         // until the lamb will greet him again
  let apartT = 0;         // until the next look whether the lamb is parted from its mother

  const sung = { notes: 0, note: MELODY[0], bleats: 0, calls: 0 };
  const back = { x: 0, z: 0 };
  const place = { x: 0, z: 0 };
  const mouth = { x: 0, z: 0 };     // the end of the dry way (v49)

  // v36 (Isaiah 40:11): the lamb in his arms. `stage` is none | lifting |
  // held | lowering | leaping; the mother is the first of the two grown sheep.
  const lamb = sheep[ADULTS];
  const mother = sheep[0];
  let stage = 'none';
  let stageT = 0;
  let lifts = 0;
  let leaps = 0;
  let setDowns = 0;
  let bleats = 0;         // the lamb's voice
  let ewes = 0;           // its mother's
  let callT = CALL_EVERY * 0.6;
  let answerT = -1;       // the lamb answers her a moment after she calls
  let stoop = 0;          // 0..1: how far he is bent down to it
  let walkFor = 0;        // seconds he has walked on with it held
  let shoulder = 0;       // 0 at his breast → 1 up on his shoulders
  let onShoulders = false;
  let down = false;       // he was asked to set it down, and has yet to find the place
  let tryT = 0;           // until the next look for a place to set it down
  let leapFor = LEAP_TIME;
  const spot = { x: 0, z: 0 };
  const liftFrom = new THREE.Vector3();
  const putTo = new THREE.Vector3();
  const holdAt = new THREE.Vector3();
  const inArms = () => stage === 'lifting' || stage === 'held';

  function say(words) {
    caption = words;
    captionLeft = CAPTION_FOR;
  }

  function sing(n) {
    notes++;
    note = n;
  }

  function join(S) {
    S.rank = followers++;
    S.mode = 'follow';
    S.drinking = false;
    S.rested = false;
    S.memo = {};
    joins++;
    if (S.rank === 0) tune = 0;
    // A note for every sheep that falls in — owed, and sung one at a time.
    owed = Math.min(owed + 1, COUNT);
  }

  // True when the straight way from (ax, az) to (bx, bz) never enters the river.
  function dryWay(ax, az, bx, bz) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      if (riverEdgeDist(ax + (bx - ax) * u, az + (bz - az) * u) < 0.05) return false;
    }
    return true;
  }

  // The flock's pasture, as near (x, z) as a good one lies: dry grass well
  // back from the water, inside the rim, and reached from (x, z) without
  // crossing the river. So a flock let go at the brink grazes on the bank
  // just above it, rather than trekking back to wherever it grazed before.
  function settleHome(x, z) {
    const r = Math.hypot(x, z);
    if (r > PASTURE_LIM) { x *= PASTURE_LIM / r; z *= PASTURE_LIM / r; }
    for (let ring = 0; ring <= 10; ring++) {
      const n = ring === 0 ? 1 : 16;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const hx = x + Math.cos(a) * ring, hz = z + Math.sin(a) * ring;
        if (Math.hypot(hx, hz) > PASTURE_LIM || riverEdgeDist(hx, hz) < 2.5) continue;
        if (poolEdgeDist(hx, hz) < 2.5) continue;   // nor in the still pool (v50)
        if (!dryWay(x, z, hx, hz)) continue;
        home.x = hx;
        home.z = hz;
        saveHome(home);
        return;
      }
    }
  }

  function release(S) {
    S.mode = 'graze';
    S.until = 1 + rng() * 3;
    S.rank = -1;
    S.drinking = false;
  }

  function wanderTarget(S) {
    for (let k = 0; k < 12; k++) {
      const a = rng() * Math.PI * 2, r = PASTURE * Math.sqrt(rng());
      const x = home.x + Math.cos(a) * r, z = home.z + Math.sin(a) * r;
      // Never a patch inside a trunk or the rock, where it could only press.
      const out = footing.keepOut({ x, z });
      if (riverEdgeDist(x, z) > 1.5 && out.x === x && out.z === z) {
        S.target.x = x;
        S.target.z = z;
        return;
      }
    }
    S.target.x = home.x;
    S.target.z = home.z;
  }

  // Step one sheep toward (tx, tz) at no more than `v` m/s. It turns as it
  // goes, and never sets foot in the river: a step that would is not taken.
  function walkToward(S, tx, tz, v, dt) {
    const p = S.pos;
    const dx = tx - p.x, dz = tz - p.z;
    const dist = Math.hypot(dx, dz);
    S.drinking = false;
    if (dist < 0.12 || v <= 0) { S.pace = damp(S.pace, 0, 8, dt); return dist; }
    S.yaw += shortestAngle(S.yaw, Math.atan2(dx, dz)) * clamp(dt * 6, 0, 1);
    const step = Math.min(dist, v * dt);
    const nx = p.x + (dx / dist) * step, nz = p.z + (dz / dist) * step;
    const here = riverEdgeDist(p.x, p.z), there = riverEdgeDist(nx, nz);
    if (there < BRINK && there < here) {
      // The water's edge: wait here, and drink while waiting.
      S.drinking = true;
      S.pace = damp(S.pace, 0, 8, dt);
      return dist;
    }
    p.x = nx;
    p.z = nz;
    S.pace = step / Math.max(dt, 1e-4);
    return dist;
  }

  const yawQ = new THREE.Quaternion();
  const tipQ = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const flatQ = new THREE.Quaternion();
  const turnQ = new THREE.Quaternion();

  function sync() {
    for (let i = 0; i < COUNT; i++) {
      const S = sheep[i];
      const p = S.pos;
      const s = S.s;
      const ground = heightAt(p.x, p.z);
      // Held, it rides at the height it is held at (S.up, eased from the
      // grass into his arms), its legs folded under it.
      const y = S.up > 0
        ? (ground + S.hop - S.lie * 0.24 * s) * (1 - S.up) + S.heldY * S.up
        : ground + S.hop - S.lie * 0.24 * s;
      yawQ.setFromAxisAngle(Y_AXIS, S.yaw);

      v.set(p.x, y, p.z);
      sc.set(s, s, s);
      bodyMesh.setMatrixAt(i, m.compose(v, yawQ, sc));

      turnQ.setFromAxisAngle(Y_AXIS, S.turn);
      tipQ.setFromAxisAngle(X_AXIS, S.dip);
      q.multiplyQuaternions(yawQ, turnQ).multiply(tipQ);
      v.copy(HEAD_AT).multiplyScalar(s).applyQuaternion(yawQ);
      v.x += p.x; v.y += y; v.z += p.z;
      headMesh.setMatrixAt(i, m.compose(v, q, sc));

      // Legs swing with the stride and fold under as it lies down.
      const swing = Math.min(1, S.pace / 0.6) * 0.5;
      sc.set(s, s * (1 - 0.55 * S.lie), s);
      for (let k = 0; k < 4; k++) {
        const ang = Math.sin(S.phase + (k % 2) * Math.PI + (k > 1 ? Math.PI : 0)) * swing * (1 - S.lie)
          - 1.2 * S.lie;
        tipQ.setFromAxisAngle(X_AXIS, ang);
        q.multiplyQuaternions(yawQ, tipQ);
        v.set(LEG_AT[k][0] * s, LEG_Y * s * (1 - 0.55 * S.lie), LEG_AT[k][1] * s).applyQuaternion(yawQ);
        v.x += p.x; v.y += y; v.z += p.z;
        legMesh.setMatrixAt(i * 4 + k, m.compose(v, q, sc));
      }

      v.set(p.x, ground + 0.03, p.z);
      // Up in his arms its shadow is his.
      const r = 0.5 * s * (1 + 0.25 * S.lie) * (1 - S.up);
      sc.set(Math.max(r, 1e-4), 1, Math.max(r, 1e-4));
      shadowMesh.setMatrixAt(i, m.compose(v, flatQ, sc));
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    legMesh.instanceMatrix.needsUpdate = true;
    shadowMesh.instanceMatrix.needsUpdate = true;
  }
  sync();

  function rerank() {
    followers = 0;
    for (const S of sheep) if (S.mode === 'follow') S.rank = followers++;
  }

  const fromHim = (p) => Math.hypot(p.x - last.x, p.z - last.z);
  const hears = (S) => fromHim(S.pos) < CALL_REACH && dryWay(S.pos.x, S.pos.z, last.x, last.z);

  // ── What a tap asks (AB#201) ──

  // He calls, and all who hear him come. False if neither of the grown sheep
  // can: too far off, or the river lies between.
  function call() {
    if (!hears(sheep[0]) && !hears(sheep[1])) return false;
    gatherIn();
    calls++;
    calling = CALL_FOR;
    asked = null;
    say(FOLLOW_CAPTION);
    return true;
  }
  function gatherIn() {
    // They are one flock: where one hears him, those grazing with it come too,
    // though they are themselves a little out of hearing.
    const heard = sheep.filter(S => S.mode === 'carried' || hears(S));
    for (const S of sheep) {
      if (S.mode === 'follow' || S.mode === 'carried') continue;
      if (heard.includes(S) || (dryWay(S.pos.x, S.pos.z, last.x, last.z)
        && heard.some(H => Math.hypot(H.pos.x - S.pos.x, H.pos.z - S.pos.z) < WITH_IT))) join(S);
    }
    resting = null;
    still = 0;
    setOut = 0;
  }

  // It is over: each lies down where it stands at his side, and the lamb, if
  // he has it, is set down.
  function end() {
    if (asked === 'call') asked = null;
    if (inArms()) down = true;
    if (!followers && !down) return false;
    let any = false;
    for (const S of sheep) {
      if (S.mode !== 'follow') continue;
      settle(S, S.pos.x, S.pos.z);
      any = true;
    }
    followers = 0;
    if (any || down) resting = { left: 9 };
    return true;
  }

  // Lie down at (x, z), or as near it as it can come in a few seconds.
  function settle(S, x, z) {
    S.mode = 'settle';
    S.rank = -1;
    S.rested = false;
    S.target.x = x;
    S.target.z = z;
    S.until = 3.5;
  }

  // Asked for the lamb: it waits for him where it is. Asked for the flock
  // from too far off: he goes to them, and calls once they can hear.
  function ask(what) {
    asked = what;
    askedLeft = ASK_FOR;
  }

  // ── The lamb in his arms (v36) ──

  // Whether the lamb may be set down at (x, z), written into `out`: dry
  // grass, nudged out of a trunk, or in from the rim, if need be.
  function setDownSpot(x, z, out) {
    out.x = x;
    out.z = z;
    footing.keepOut(out);
    if (Math.hypot(out.x - x, out.z - z) > 1.6) return null;
    if (riverEdgeDist(out.x, out.z) < BRINK + 0.25) return null;
    if (crossing.on(out.x, out.z)) return null;
    return out;
  }

  // …and the nearest such place round its mother herself; failing that,
  // the pasture.
  function besideMother(out) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      if (setDownSpot(mother.pos.x + Math.cos(a) * 0.9, mother.pos.z + Math.sin(a) * 0.9, out)) return out;
    }
    out.x = home.x;
    out.z = home.z;
    return out;
  }

  // Back beside its mother at once, with no setting down: he has been taken
  // somewhere in a moment, or there is no dry grass anywhere about him.
  function letGo() {
    besideMother(spot);
    lamb.pos.x = spot.x;
    lamb.pos.z = spot.z;
    lamb.pos.y = heightAt(spot.x, spot.z);
    landed(false);
  }

  // On its own feet again: with the flock, if they still go with him; if
  // not, it skips about, and goes and lies down by its mother.
  function landed(told = true) {
    lamb.up = 0;
    lamb.lie = Math.min(lamb.lie, 0.2);
    stage = 'none';
    stageT = 0;
    down = false;
    if (mother.mode === 'follow') {
      lamb.mode = 'follow';
      rerank();
    } else {
      settle(lamb, lamb.pos.x, lamb.pos.z);
      if (Math.hypot(mother.pos.x - lamb.pos.x, mother.pos.z - lamb.pos.z) < BY_MOTHER
        && dryWay(lamb.pos.x, lamb.pos.z, mother.pos.x, mother.pos.z)) {
        // On the side of her it comes from.
        const dx = lamb.pos.x - mother.pos.x, dz = lamb.pos.z - mother.pos.z, d = Math.hypot(dx, dz) || 1;
        setDownSpot(mother.pos.x + (dx / d) * 0.85, mother.pos.z + (dz / d) * 0.85, lamb.target);
      }
      if (told) lamb.frisk = FRISK_FOR;
    }
    if (!told) return;
    setDowns++;
    say(SET_DOWN_CAPTION);
    bleats++;
  }

  // It leaps down out of his arms of itself, onto the nearest dry grass, and
  // his hands are free from this moment: he was asked to do something else.
  // True if he had it.
  function leap() {
    if (asked === 'lamb') asked = null;
    if (stage === 'lowering') { stage = 'leaping'; leapFor = LIFT_TIME; return true; }
    if (!inArms()) return false;
    const { x, z } = last;
    const a0 = heading + Math.PI / 2;
    for (const r of LEAP_TO) {
      for (let k = 0; k < 8; k++) {
        const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 4);
        if (!setDownSpot(x + Math.sin(a) * r, z + Math.cos(a) * r, spot)) continue;
        if (Math.hypot(spot.x - x, spot.z - z) < 0.7) continue;
        stage = 'leaping';
        stageT = 0;
        leapFor = LEAP_TIME + 0.07 * r;
        liftFrom.copy(lamb.pos);
        putTo.set(spot.x, 0, spot.z);
        return true;
      }
    }
    letGo();
    return true;
  }

  // One frame of it: stooping for the lamb, holding it, and setting it down.
  // `o.arms` holds where his arms hold it at his breast and on his shoulders
  // (`bosom`, `shoulders`, world), or is null while they are wanted elsewhere.
  function carry(dt, walker, jumped, o) {
    const { arms, facing = 0, handsFull = false } = o;
    // Up on his shoulders once he has walked on with it a moment; down into
    // his arms again as soon as he stands.
    walkFor = stage === 'held' && speed > 0.9 ? walkFor + dt : 0;
    if (stage !== 'held' || still > 0.35) onShoulders = false;
    else if (walkFor > 0.4) onShoulders = true;
    shoulder = damp(shoulder, onShoulders ? 1 : 0, 5, dt);
    if (shoulder < 0.002 && !onShoulders) shoulder = 0;
    let cradle = null;
    if (arms) {
      cradle = holdAt.lerpVectors(arms.bosom, arms.shoulders, shoulder);
      cradle.y += Math.sin(Math.PI * shoulder) * 0.12;   // swung up, not slid
    }
    stageT += dt;
    if (stage === 'none') {
      // Only ever because it was asked for.
      if (asked === 'lamb' && cradle && !handsFull && speed < 0.6 && fromHim(lamb.pos) < LIFT_REACH
        && riverEdgeDist(walker.x, walker.z) > BRINK) {
        asked = null;
        stage = 'lifting';
        stageT = 0;
        lifts++;
        lamb.mode = 'carried';
        lamb.rank = -1;
        lamb.rested = false;
        lamb.drinking = false;
        lamb.frisk = 0;
        liftFrom.copy(lamb.pos);
        rerank();
        gatherIn();       // its mother comes with it, and the ram
        say(CARRY_CAPTION);
        bleats++;
        callT = 1.6;
      }
    } else if (jumped) {
      letGo();
    } else if (!cradle && inArms()) {
      leap();             // (his arms are wanted for the ladder)
    } else if (inArms()) {
      const k = stage === 'lifting' ? smoothstep(0, 1, stageT / LIFT_TIME) : 1;
      lamb.heldY = cradle.y - 0.36 * lamb.s;
      lamb.up = k;
      lamb.pos.x = liftFrom.x + (cradle.x - liftFrom.x) * k;
      lamb.pos.z = liftFrom.z + (cradle.z - liftFrom.z) * k;
      // Across his arms, its head up by his left shoulder, turned back
      // over it — toward whoever comes after; on his shoulders,
      // lying straight across them.
      lamb.yaw += shortestAngle(lamb.yaw, facing + Math.PI / 2 + 0.7 * (1 - shoulder)) * clamp(dt * (stage === 'held' ? 12 : 5), 0, 1);
      if (stage === 'lifting' && stageT >= LIFT_TIME) { stage = 'held'; stageT = 0; }
      tryT = Math.max(0, tryT - dt);
      if (stage === 'held' && down) {
        if (speed > STILL_SPEED && still === 0) {
          // He walked on before there was anywhere to set it (he stood in the
          // water, say): he has it until he stops again.
          down = false;
        } else if (tryT === 0) {
          tryT = TRY_EVERY;
          const fs = Math.sin(facing), fc = Math.cos(facing);
          for (const [ahead, right] of SET_DOWN_AT) {
            // His right is (−cos, sin) of his facing (character.js).
            if (!setDownSpot(walker.x + fs * ahead - fc * right, walker.z + fc * ahead + fs * right, spot)) continue;
            stage = 'lowering';
            stageT = 0;
            liftFrom.copy(lamb.pos);
            putTo.set(spot.x, 0, spot.z);
            break;
          }
        }
      }
    } else {
      // On its way down: lowered by his hands, or leaping of itself.
      const leaping = stage === 'leaping';
      const k = clamp(stageT / (leaping ? leapFor : LIFT_TIME), 0, 1);
      const e = leaping ? k : smoothstep(0, 1, k);
      if (!leaping) lamb.heldY = (cradle || holdAt).y - 0.36 * lamb.s;
      lamb.up = leaping ? 1 - k * k : 1 - e;
      lamb.pos.x = liftFrom.x + (putTo.x - liftFrom.x) * e;
      lamb.pos.z = liftFrom.z + (putTo.z - liftFrom.z) * e;
      if (leaping) lamb.yaw += shortestAngle(lamb.yaw, Math.atan2(putTo.x - liftFrom.x, putTo.z - liftFrom.z)) * clamp(dt * 9, 0, 1);
      if (k >= 1) landed();
    }
    // How far he is bent down to it: all the way as he takes it up from the
    // grass, rising as it comes; and down again as he sets it on the grass.
    const want = stage === 'lifting' ? 1 - smoothstep(0.15, 1, stageT / LIFT_TIME)
      : stage === 'lowering' ? smoothstep(0, 0.7, stageT / LIFT_TIME) : 0;
    stoop = damp(stoop, want, 10, dt);

    // While he holds it its mother calls up to it now and then, and it answers.
    if (stage === 'held') {
      callT -= dt;
      if (callT <= 0 && mother.mode === 'follow' && fromHim(mother.pos) < 6) {
        ewes++;
        answerT = 0.7;
        callT = CALL_EVERY * (0.8 + 0.4 * ((ewes * 0.618) % 1));
      }
    }
    if (answerT >= 0) {
      answerT -= dt;
      if (answerT < 0) bleats++;
    }
  }

  // Parted from its mother by the river, and neither of them in the
  // visitor's sight (`eye`: where it looks from, and which way), the lamb is
  // with her again.
  function reunite(eye) {
    if (!eye || stage !== 'none' || asked === 'lamb' || lamb.mode === 'follow' || lamb.mode === 'settle') return;
    const seen = p => (p.x - eye.x) * eye.fx + (p.z - eye.z) * eye.fz > -1;
    if (fromHim(lamb.pos) < 12 || seen(lamb.pos) || seen(mother.pos)) return;
    if (dryWay(lamb.pos.x, lamb.pos.z, mother.pos.x, mother.pos.z)) return;
    besideMother(spot);
    lamb.pos.set(spot.x, heightAt(spot.x, spot.z), spot.z);
  }

  // Where sheep `i` walks while it goes with him: its place at his side, or
  // (false) none there, for the rock or the water.
  function atHisSide(i, walker, out) {
    const [side, behind] = i === 0 && stage !== 'none' ? AT_HEEL : PLACES[i];
    const s = Math.sin(heading), c = Math.cos(heading), right = side * hand;
    out.x = walker.x - s * behind - c * right;
    out.z = walker.z - c * behind + s * right;
    out.x = crossing.keepIn(out.x, out.z);
    const { x, z } = out;
    footing.keepOut(out);
    if (Math.hypot(out.x - x, out.z - z) > 0.3) return false;
    return riverEdgeDist(out.x, out.z) > BRINK + 0.1;
  }

  // Which side of him the ewe and the ram each take: whichever is nearer as
  // they stand, so that when he turns about they need not run round him.
  function takeSides(dt, walker) {
    handT -= dt;
    if (handT > 0 || !followers) return;
    const cost = (h) => {
      const was = hand;
      hand = h;
      let sum = 0;
      sheep.forEach((S, i) => {
        if (S.mode !== 'follow') return;
        atHisSide(i, walker, place);
        sum += Math.hypot(S.pos.x - place.x, S.pos.z - place.z);
      });
      hand = was;
      return sum;
    };
    if (cost(-hand) + 1 < cost(hand)) { hand = -hand; handT = 1.2; }
  }

  function update(dt, walker, cycleT = 0.075, night = 0, o = {}) {
    if (!walker || dt <= 0) return;
    const { facing = 0, free = true } = o;
    let jumped = false;
    // How he goes: a jump (a teleport) starts the way afresh.
    if (!hasLast || Math.hypot(walker.x - last.x, walker.z - last.z) > 3) {
      jumped = hasLast;
      crumbCount = 0;
      layCrumb(walker.x, walker.z);
      speed = 0;
      heading = facing;
    } else {
      const step = Math.hypot(walker.x - last.x, walker.z - last.z);
      setOut += step;
      speed = damp(speed, step / dt, 8, dt);
      const j = crumbAt(0);
      if (Math.hypot(walker.x - crumbs[j * 2], walker.z - crumbs[j * 2 + 1]) >= CRUMB) {
        layCrumb(walker.x, walker.z);
      }
      if (speed > 0.5) heading += shortestAngle(heading, facing) * (1 - Math.exp(-4 * dt));
    }
    last.copy(walker);
    hasLast = true;
    still = speed < STILL_SPEED ? still + dt : 0;
    calling = Math.max(0, calling - dt);
    greetT = Math.max(0, greetT - dt);

    // What he was asked and has not yet come to.
    if (asked && ((askedLeft -= dt) <= 0 || !free)) asked = null;
    if (asked === 'call' && Math.min(fromHim(sheep[0].pos), fromHim(sheep[1].pos)) < 5) call();

    // He has stood a moment, or sat down, or gone off where they cannot come
    // (the ladder, the eagle's back): it is over. (Not while he dances, or the
    // garden rejoices with him: then they are glad round him.)
    if (o.joy) still = 0;
    if ((followers || (inArms() && !down))
      && (!free || o.resting || still > (setOut > SET_OUT ? REST_AFTER : WAIT_FIRST))) end();

    carry(dt, walker, jumped, o);
    if ((apartT -= dt) <= 0) { apartT = 1; reunite(o.eye); }

    if (o.joy) {
      for (const S of sheep) {
        if (S.lamb && S.mode !== 'carried' && fromHim(S.pos) < JOY_NEAR) {
          // Topped up only once it has nearly run down, so the skipping
          // (which keeps time by it) goes on rather than holding still.
          if (S.frisk === 0) leaps++;
          if (S.frisk < JOY_AGAIN) S.frisk = JOY_FRISK;
        }
      }
    }
    // v44 (Psalm 148:10; 150:6): as the ring of the garden's praise passes
    // each lamb, wherever it is, it leaps up — out of its rest too.
    const ring = o.praise;
    if (ring && ring.on) {
      for (const S of sheep) {
        if (!S.lamb || S.mode === 'carried') continue;
        const d = Math.hypot(S.pos.x - ring.x, S.pos.z - ring.z);
        if (d < ring.r && d > ring.r - 1.6) {
          if (S.frisk === 0) leaps++;
          if (S.frisk < JOY_AGAIN) S.frisk = JOY_FRISK;
        }
      }
    }
    const holding = stage !== 'none';

    // Who has let him go: gone on so far that they graze where they are,
    // and the place they were left becomes the pasture.
    let lostX = 0, lostZ = 0, lost = 0;
    for (const S of sheep) {
      if (S.mode !== 'follow' || fromHim(S.pos) <= LEAVE) continue;
      lostX += S.pos.x; lostZ += S.pos.z; lost++;
      release(S);
    }
    if (lost) {
      rerank();
      if (!followers && !holding) settleHome(lostX / lost, lostZ / lost);
    }

    takeSides(dt, walker);
    const rest = restOf(cycleT, night);
    lying = 0;
    round = 0;
    let roundX = 0, roundZ = 0, grown = 0, settling = 0;

    for (let i = 0; i < COUNT; i++) {
      const S = sheep[i];
      const dW = fromHim(S.pos);
      const toHim = shortestAngle(S.yaw, Math.atan2(walker.x - S.pos.x, walker.z - S.pos.z));
      let lieTo = 0;
      let dipTo = 0.05;
      let turnTo = 0;
      S.drinking = false;   // set afresh by a step at the water's edge below
      // He comes by: it looks up at him a while, and then grazes on.
      if (dW > HEED + 2) S.heed = HEED_FOR;
      const heeds = dW < HEED && S.heed > 0 && S.mode !== 'follow' && S.mode !== 'carried';
      if (heeds) S.heed -= dt;
      // One that lay down at his stopping stays down until he has gone off.
      if (S.rested && dW > AWAY) S.rested = false;

      if (S.mode === 'carried') {
        // In his arms: legs folded under it, head up, looking about — and
        // unfolding them as it is set down, so it lands on its feet.
        S.pace = 0;
        lieTo = inArms() ? 1 : 0;
        dipTo = -0.35 + Math.sin(S.phase * 0.7) * 0.12;
        turnTo = 0.3 + 0.45 * shoulder + Math.sin(S.phase * 0.43) * 0.4;
        S.phase += dt;
      } else if (S === lamb && asked === 'lamb' && !crossing.on(S.pos.x, S.pos.z)) {
        // He is coming for it: it stands and waits for him, looking up; and
        // if he has stopped a little short, it comes the rest of the way.
        const d = Math.max(dW, 1e-3);
        if (still > 0.25 && dW > 0.95 && dW < 5) {
          walkToward(S, walker.x + (S.pos.x - walker.x) / d * 0.85, walker.z + (S.pos.z - walker.z) / d * 0.85, 1.8, dt);
        } else {
          S.pace = damp(S.pace, 0, 8, dt);
          S.yaw += toHim * (1 - Math.exp(-4 * dt));
        }
        dipTo = -0.3;
      } else if (S.mode === 'follow') {
        // At his side — or, where there is no room for it there, along the way
        // he went.
        const heel = holding && S === mother;
        if (!atHisSide(i, walker, place)) {
          pointBack(walker, 1.5 + S.rank * 0.65, back);
          place.x = crossing.keepIn(back.x, back.z);
          place.z = back.z;
        } else if (speed > 0.5) {
          // Aimed a little ahead, so that at a walk they are beside him and
          // not always coming up behind.
          const lead = Math.min(speed / EAGER, 2);
          place.x += Math.sin(heading) * lead;
          place.z += Math.cos(heading) * lead;
          place.x = crossing.keepIn(place.x, place.z);
        }
        let tx = place.x, tz = place.z;
        // v49 (Psalm 77:20): over the river with him, where it stands
        // parted — between the walls of water, and turning in to the end
        // of the way first if it comes to the bank a little wide of it.
        if (Math.abs(S.pos.x - crossing.x) > 0.9 && crossing.across(S.pos.x, S.pos.z, tx, tz)
          && crossing.mouth(S.pos.x, S.pos.z, mouth)) {
          tx = mouth.x;
          tz = mouth.z;
        }
        const d = Math.hypot(tx - S.pos.x, tz - S.pos.z);
        if (d > 2.5) {
          // Some way off (called, or left behind): round any trunk or rock.
          const way = footing.steer(S.pos, { x: tx, z: tz }, S.memo);
          tx = S.pos.x + way.x * 2.5;
          tz = S.pos.z + way.z * 2.5;
        } else S.memo = {};
        walkToward(S, tx, tz, clamp((d - 0.1) * EAGER, 0, RUN), dt);
        // Standing by him it looks up at him, and turns as he is turned; and
        // the mother looks up at her lamb all the while.
        if (S.pace < 0.3 && !S.drinking) {
          S.yaw += shortestAngle(S.yaw, heading) * (1 - Math.exp(-2 * dt));
          turnTo = clamp(toHim, -1.1, 1.1);
          dipTo = -0.15;
        }
        if (heel) { dipTo = -0.2; turnTo = clamp(toHim, -1, 1); }
      } else if (crossing.on(S.pos.x, S.pos.z)) {
        // v49: left on the dry bed of the parted river, it goes up out of
        // it before it grazes or lies down — and then grazes a while on the
        // bank, so that the waters have room to come together.
        S.rested = false;
        S.mode = 'graze';
        S.until = 6;
        if (crossing.out(S.pos.x, S.pos.z, mouth)) walkToward(S, mouth.x, mouth.z, 1.4, dt);
        dipTo = 0.1;
      } else if (S.mode === 'settle') {
        // It is over: to its place, and down.
        settling++;
        S.until -= dt;
        const left = walkToward(S, S.target.x, S.target.z, 1.6, dt);
        if (left < 0.35 || S.until <= 0 || S.drinking) {
          S.mode = 'graze';
          S.until = 2 + rng() * 3;
          S.rested = true;
        }
      } else if (S.rested || rest > 0.5) {
        // Lying where it lay down at his stopping, while he stays near; or
        // at noon, or at night, where it grazes.
        S.pace = damp(S.pace, 0, 8, dt);
        lieTo = 1;
        dipTo = 0.3;
        if (heeds) { dipTo = -0.05; turnTo = clamp(toHim, -1.1, 1.1); }
      } else if (heeds) {
        S.pace = damp(S.pace, 0, 8, dt);
        if (Math.abs(toHim) > 0.9) S.yaw += toHim * (1 - Math.exp(-1.6 * dt));
        turnTo = clamp(toHim, -1.1, 1.1);
        dipTo = -0.15;
        if (S.lamb && greetT === 0 && !followers) {
          greetT = GREET_EVERY;
          bleats++;
        }
      } else {
        S.until -= dt;
        if (S.mode === 'graze') {
          S.pace = damp(S.pace, 0, 8, dt);
          dipTo = 0.85;
          if (S.until <= 0) {
            S.mode = 'walk';
            wanderTarget(S);
            S.until = 30;   // generous cap; arrival ends the walk
          }
        } else {
          const d = walkToward(S, S.target.x, S.target.z, 0.65, dt);
          if (d < 0.3 || S.until <= 0 || S.drinking) {
            S.mode = 'graze';
            S.until = 3 + rng() * 6;
          }
        }
      }
      if (S.drinking) { dipTo = 1.05; turnTo = 0; }
      if (S.frisk > 0) {
        // Set down, it skips about: little hops, and its head tossed side to side.
        S.frisk = Math.max(0, S.frisk - dt);
        turnTo = Math.sin(S.frisk * 7) * 0.5;
      }
      S.turn = damp(S.turn, turnTo, 5, dt);
      S.lie = damp(S.lie, S.frisk > 0 ? 0 : lieTo, S.mode === 'carried' ? 5 : 2, dt);
      if (S.lie > 0.6 && S.mode !== 'carried') {
        lying++;
        if (S.rested) {
          round++;
          if (!S.lamb) { grown++; roundX += S.pos.x; roundZ += S.pos.z; }
        }
      }
      S.dip = damp(S.dip, dipTo, 4, dt);
      S.phase += dt * S.pace * (S.lamb ? 9 : 6.5);
      // Lambs frisk when the flock trots to keep up with him.
      S.hop = S.frisk > 0
        ? Math.abs(Math.sin(S.frisk * 9)) * 0.2 * S.s * Math.min(1, S.frisk)
        : S.lamb && S.pace > 1.4
          ? Math.abs(Math.sin(S.phase * 0.5)) * 0.16 * S.s * (1 - S.lie)
          : damp(S.hop, 0, 10, dt);
    }

    // Shoulder room: no two sheep in one place, and none underfoot. A push
    // that would put a sheep into the river is not given.
    for (let i = 0; i < COUNT; i++) {
      const A = sheep[i];
      if (A.mode === 'carried') continue;   // up in his arms, it takes no room on the grass
      for (let j = i + 1; j < COUNT; j++) {
        const B = sheep[j];
        if (B.mode === 'carried') continue;
        const dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z;
        const d = Math.hypot(dx, dz), want = 0.42 * (A.s + B.s);
        if (d >= want || d < 1e-5) continue;
        const push = (want - d) * 0.5 / d;
        nudge(A, -dx * push, -dz * push);
        nudge(B, dx * push, dz * push);
      }
      const dx = A.pos.x - walker.x, dz = A.pos.z - walker.z;
      const d = Math.hypot(dx, dz), want = 0.55 + 0.4 * A.s;
      if (d < want && d > 1e-5) nudge(A, dx * (want - d) / d, dz * (want - d) / d);
      footing.keepOut(A.pos);
      A.pos.y = heightAt(A.pos.x, A.pos.z);
    }

    // They have lain down round him: the psalm's word for it, and where they
    // lie is where they graze from now on. (Once the lamb is down too, if he
    // had it; and told only if he is there to hear.)
    if (resting) {
      resting.left -= dt;
      const all = !settling && !holding && round > 0 && lamb.frisk === 0 && round === sheep.filter(S => S.rested).length;
      if (all || resting.left <= 0) {
        resting = null;
        if (round) {
          rests++;
          // (The pasture is where the grown ones lie: the lamb may be over
          // the river from them, if he carried it there.)
          if (grown) settleHome(roundX / grown, roundZ / grown);
          if (sheep.some(S => S.rested && fromHim(S.pos) < 8)) say(REST_CAPTION);
          owed = 0;
          tune = 0;
          sing(0);
          noteT = NOTE_GAP;
        }
      }
    }

    // The pipe: first any notes owed for sheep that have just fallen in, one
    // by one; then a note every few steps while the flock walks with him.
    noteT = Math.max(0, noteT - dt);
    if (owed > 0) {
      if (noteT === 0) {
        sing(MELODY[tune++ % MELODY.length]);
        owed--;
        noteT = NOTE_GAP;
      }
    } else if (followers >= 2 && speed > 0.8) {
      pipeT += dt;
      if (pipeT >= PIPE_EVERY && noteT === 0) {
        pipeT = 0;
        sing(MELODY[tune++ % MELODY.length]);
        noteT = NOTE_GAP;
      }
    } else {
      pipeT = Math.min(pipeT, PIPE_EVERY * 0.6);
    }

    if (captionLeft > 0) {
      captionLeft -= dt;
      if (captionLeft <= 0) caption = null;
    }
    sync();
  }

  function nudge(S, dx, dz) {
    const nx = S.pos.x + dx, nz = S.pos.z + dz;
    if (riverEdgeDist(nx, nz) < BRINK && riverEdgeDist(nx, nz) < riverEdgeDist(S.pos.x, S.pos.z)) return;
    S.pos.x = nx;
    S.pos.z = nz;
  }

  return {
    update,
    caption: () => caption,
    // Their name, as he draws near them where they graze (for when nothing
    // else near him is being named).
    near: () => (hasLast && !followers && stage === 'none' && !resting
      && sheep.some(S => S.mode !== 'settle' && S.heed > 0 && fromHim(S.pos) < HEED - 1) ? NEAR_CAPTION : null),
    song() {
      sung.notes = notes;
      sung.note = note;
      sung.bleats = bleats;
      sung.calls = ewes;
      return sung;
    },
    // AB#201: what a tap asks (main.js). `call`: he calls them to him, if they
    // can hear; `ask`: he is on his way to lift the 'lamb', or to where they
    // will hear his 'call' — or, with nothing, not any more; `end`: they lie
    // down, and he sets down the lamb; `leap`: the lamb leaps down, and his
    // hands are free at once.
    call, end, leap,
    ask(what = null) { if (what) ask(what); else asked = null; },
    get asked() { return asked; },
    get calling() { return calling > 0; },
    // v36: whether his arms are full with the lamb (they are from the
    // moment he stoops for it until it stands on the grass again), and how
    // far he is bent down to it.
    get cradling() { return inArms() || stage === 'lowering'; },
    get takingUp() { return stage === 'lifting'; },
    get stoop() { return stoop; },
    get shoulder() { return shoulder; },
    // v49: how many walk with him, and where each of them all stands.
    get following() { return followers; },
    places: sheep.map(S => S.pos),
    sheep,
    state() {
      return {
        count: COUNT,
        home: { x: home.x, z: home.z },
        remembered,
        following: followers,
        lying,
        round,
        asked,
        calls,
        joins,
        rests,
        // v36 (Isaiah 40:11): the lamb carried — none|lifting|held|lowering|leaping.
        carry: { stage, lifts, setDowns, calls: ewes, bleats, shoulders: onShoulders },
        // v38: how many times a lamb has started leaping for joy with him.
        leaps,
        sheep: sheep.map(S => ({ x: S.pos.x, z: S.pos.z, s: S.s, mode: S.mode, lie: S.lie, lamb: S.lamb, rested: S.rested,
          up: S.up, heeds: S.heed > 0 && S.heed < HEED_FOR })),
      };
    },
  };
}
