// "Behold, I have given you every herb bearing seed, which is upon the face
// of all the earth, and every tree, in the which is the fruit of a tree
// yielding seed" (Genesis 1:29). "I have planted, Apollos watered; but God
// gave the increase" (1 Corinthians 3:6).
//
// v47: the trees he plants. When he has eaten a fruit given him under a fig
// or a pomegranate (gather.js), its seed is left in his hand: he holds it up
// a moment to look at it (Zera, seed), and then carries it, a small gold
// light in his hand. Stand still with it on the grass by the river, and he
// bends down and sets it in the ground before his feet, and at once a shoot
// springs up out of it ("a time to plant", Ecclesiastes 3:2).
//
// Bring it water from the river (watering.js's own cupped hands), stand by
// it, and he pours it out at its root: the tree springs up taller each time
// (Yisgeh, it shall grow — Psalm 92:12). The fourth time it is grown, and in
// fruit after its kind (Genesis 1:11): figs on the fig, pomegranates on the
// pomegranate. A grown tree gives him its fruit as the garden's own fruiting
// trees do, and its seed is left in his hand again — "they shall plant ...
// and eat the fruit of them" (Isaiah 65:21). The pomegranate flowers scarlet
// and the fig puts forth her green figs (Song of Solomon 2:13) the time
// before.
//
// The garden remembers. What he has planted is kept in the browser
// (localStorage `camino_planted`) and stands where he left it on the next
// visit — and grows while he is away, a step for every day since it was
// planted, "and the seed should spring and grow up, he knoweth not how"
// (Mark 4:27). Seven trees at most on one device. If storage is blocked the
// garden forgets between visits; nothing else changes.
//
// Nothing here is drawn on a visit where nothing has been planted. With
// trees, three draw calls: every trunk is one InstancedMesh, every crown one
// more, and every fruit and blossom a third; the motes that rise round a
// tree as it springs up are one small Points cloud, drawn only while it does.
// The seed in his hand belongs to the figure (character.js). Nothing is
// placed at build time from any seeded stream the garden already draws on:
// the motes' offsets are drawn from a stream of their own.

import * as THREE from 'three';
import { heightAt, riverEdgeDist } from './terrain.js';
import { mergeColored, mergeGeos, mulberry32, clamp, damp, smoothstep } from '../util.js';

const KEY = 'camino_planted';
const MOST = 7;                 // trees one device may plant
const GROWN = 5;                // 1 a shoot … 5 a grown tree in fruit
const SIZE = [0, 0.26, 0.44, 0.62, 0.81, 1];
const DAY = 24 * 3600e3;        // and a step of growth for every day since it was planted

const BAND = [1.4, 8];          // by the rivers of water: this far from the water's edge
const APART = 4.5;              // the trees he plants stand at least this far apart
const RIM = 7;                  // …and this far inside the garden's rim
const LEVEL_RISE = 0.7;         // the ground under it nearly level
const AHEAD = 0.9;              // the seed goes into the ground this far before his feet…
// …before them and a little to his left, where the hand with the seed is
// and where the view from behind him sees past him to it; or, if that will
// not do, straighter before him, or further round (radians; + is his left).
const REACH_TURNS = [0.55, 0.2, 0.95, -0.3, -0.75];

const STILL_SPEED = 0.25;       // m/s; slower than this he is standing
const LOOK_FOR = 1.6;           // seconds he holds the seed up to look at it
const PLANT_AFTER = 1.0;        // seconds standing still with it on good ground
const KNEEL = 1.15;             // bent down to set it in the ground…
const SET_AT = 0.7;             // …when it leaves his hand
const RISE = 0.55;              // and up again
const POUR_AFTER = 0.6;         // seconds standing by his tree with water
const POUR_REACH = 2.0;         // this near its trunk is by it
const POUR_AWAY = 1.0;          // …and this far from the water: past the brink where he dips (0.9)
const SURGE = 2.6;              // seconds a step of growth takes to show
const CAPTION_FOR = 3.5;

const FRUITS = 6;               // fruits (or buds) on a tree
// Where they hang on a grown tree, at the crown's edge (the tree turns each
// its own way, so no two look the same).
const FRUIT_AT = [
  [0.98, 2.12, 0.34], [-0.92, 2.0, -0.3], [0.3, 1.94, 0.98],
  [-0.36, 2.36, 0.96], [0.56, 2.62, -0.86], [-0.78, 2.6, -0.62],
];
// The crown: a few leafy lobes, the shade of each its own.
const LOBES = [
  [0, 2.5, 0, 0.98, 1],
  [-0.66, 2.2, 0.22, 0.7, 0.86],
  [0.64, 2.28, -0.18, 0.74, 0.94],
  [0.08, 2.08, 0.66, 0.62, 0.8],
  [0.12, 2.2, -0.66, 0.64, 0.9],
  [-0.2, 2.95, -0.1, 0.6, 1.06],
];

// After his kind (Genesis 1:11): the fig's smooth grey bark and broad fresh
// leaves, its green figs ripening purple; the pomegranate's brown bark and
// darker leaves, its scarlet flowers and red fruit.
const KINDS = {
  fig: { bark: 0x8E887B, leaf: 0x80B65F, bud: 0x9DBB5A, ripe: 0x86598C },
  pomegranate: { bark: 0x7A5C3E, leaf: 0x4F904D, bud: 0xE5532F, ripe: 0x9E2C3E },
};

const SAY = {
  seed: { name: 'Zera', label: 'seed' },
  planted: { name: "Et lata'at", label: 'a time to plant' },
  grows: { name: 'Yisgeh', label: 'it shall grow' },
  grown: { name: "Me'asot peri", label: 'yielding fruit' },
};
// What is said as his own tree gives him its fruit (gather.js says it).
const OWN_FRUIT = { name: "Ve'akhlu piryam", label: 'and eat the fruit of them' };

// He holds the seed up to look at it: the hand raised as for a fruit, with
// nothing in it but the seed (character.js).
const LOOKING = { seed: true };

const MOTES = 44;
const MOTE_LIFE = 2.4;

function trunkGeometry() {
  return mergeGeos([
    new THREE.CylinderGeometry(0.1, 0.17, 1.75, 6).toNonIndexed().translate(0, 0.875, 0),
    new THREE.CylinderGeometry(0.045, 0.075, 0.95, 5).toNonIndexed()
      .translate(0, 0.475, 0).rotateZ(0.62).translate(0.05, 1.28, 0),
    new THREE.CylinderGeometry(0.04, 0.07, 0.85, 5).toNonIndexed()
      .translate(0, 0.425, 0).rotateZ(-0.7).rotateY(0.9).translate(-0.04, 1.42, 0.02),
  ]);
}

function crownGeometry() {
  return mergeColored(LOBES.map(([x, y, z, s, shade]) => ({
    geo: new THREE.IcosahedronGeometry(1, 0).scale(s, s * 0.86, s).translate(x, y, z),
    color: new THREE.Color(shade, shade, shade),
  })));
}

// Overshoots a little and settles, as a green thing springs up.
function spring(k) {
  const c1 = 1.2, c3 = c1 + 1;
  const u = k - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

// The same turn for the same tree every visit, from where it stands.
function yawOf(x, z) {
  const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return (h - Math.floor(h)) * Math.PI * 2;
}

function levelOf(t, now) {
  const days = Math.floor(Math.max(0, now - t.at) / DAY);
  return clamp(1 + t.w + days, 1, GROWN);
}

function readMemory(now) {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!Array.isArray(v)) return [];
    const out = [];
    for (const e of v) {
      if (!e || typeof e !== 'object' || !KINDS[e.k]) continue;
      const x = Number(e.x), z = Number(e.z), at = Number(e.at), w = Number(e.w);
      if (![x, z, at, w].every(Number.isFinite)) continue;
      if (Math.abs(x) > 80 || Math.abs(z) > 80 || at <= 0 || at > now + DAY) continue;
      out.push({ x, z, kind: e.k, at, w: clamp(Math.floor(w), 0, GROWN) });
      if (out.length >= MOST) break;
    }
    return out;
  } catch (_) {
    return [];
  }
}

function writeMemory(trees) {
  try {
    localStorage.setItem(KEY, JSON.stringify(trees.map(t => ({
      x: Math.round(t.x * 100) / 100, z: Math.round(t.z * 100) / 100, k: t.kind, at: t.at, w: t.w,
    }))));
  } catch (_) { /* the garden forgets between visits */ }
}

// gather, watering: the garden's own gathering (v30) and watering (v27).
// avoid: everything the garden would not have a tree planted on — { p, r }
// circles (p read afresh each time: some of it goes about).
// radius: the garden's rim. onTree(tree): told of each tree as it is
// planted (or found remembered), so the garden can keep clear of it.
export function createPlanting(scene, { gather, watering, avoid, radius, onTree = () => {} }) {
  const trunks = new THREE.InstancedMesh(
    trunkGeometry(), new THREE.MeshLambertMaterial({ flatShading: true }), MOST);
  const crowns = new THREE.InstancedMesh(
    crownGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), MOST);
  const fruits = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshLambertMaterial({ flatShading: true }), MOST * FRUITS);
  const white = new THREE.Color(1, 1, 1);
  for (const m of [trunks, crowns, fruits]) {
    // Each instance's colour is set before the first draw, so the material
    // is built with it from the start.
    for (let i = 0; i < m.count; i++) m.setColorAt(i, white);
    m.count = 0;
    m.visible = false;
    m.frustumCulled = false;
    scene.add(m);
  }

  // The motes that rise round a tree as it springs up: offsets drawn once,
  // here, from a stream of their own, so the update never draws from it.
  const rng = mulberry32(20260869);
  const motes = [];
  for (let i = 0; i < MOTES; i++) {
    motes.push({ a: rng() * Math.PI * 2, r: 0.35 + rng() * 0.75, up: 0.6 + rng() * 0.6, delay: rng() * 0.7, turn: 1.2 + rng() * 1.6 });
  }
  const motePos = new Float32Array(MOTES * 3);
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const g2 = dot.getContext('2d');
  const grad = g2.createRadialGradient(16, 16, 1, 16, 16, 16);
  grad.addColorStop(0, 'rgba(250, 246, 200, 1)');
  grad.addColorStop(0.4, 'rgba(236, 238, 160, 0.55)');
  grad.addColorStop(1, 'rgba(236, 238, 160, 0)');
  g2.fillStyle = grad;
  g2.fillRect(0, 0, 32, 32);
  const moteMat = new THREE.PointsMaterial({
    color: 0xF2F0B8, size: 0.34, map: new THREE.CanvasTexture(dot),
    transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true,
  });
  const moteCloud = new THREE.Points(moteGeo, moteMat);
  moteCloud.frustumCulled = false;
  moteCloud.visible = false;
  scene.add(moteCloud);
  let burst = null;               // the tree the motes rise round, or null
  let burstT = 0;

  const trees = [];
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _p = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _c = new THREE.Color();

  function fruitOf(level) { return level >= GROWN ? 1 : level === GROWN - 1 ? 0.55 : 0; }

  // Draw tree i as it now stands.
  function place(i) {
    const t = trees[i];
    const s = Math.max(t.shown, 1e-4);
    _q.setFromAxisAngle(_up, t.yaw);
    _p.set(t.x, t.y - 0.04, t.z);
    _s.setScalar(s);
    _m.compose(_p, _q, _s);
    trunks.setMatrixAt(i, _m);
    crowns.setMatrixAt(i, _m);
    const sin = Math.sin(t.yaw), cos = Math.cos(t.yaw);
    const k = t.fruitShown;
    for (let j = 0; j < FRUITS; j++) {
      const [fx, fy, fz] = FRUIT_AT[j];
      // Turned with the tree (three.js turns +z toward +x by the yaw).
      _p.set(t.x + (fx * cos + fz * sin) * s, t.y + fy * s, t.z + (-fx * sin + fz * cos) * s);
      _s.setScalar(Math.max(1.25 * s * k * (0.85 + 0.3 * ((j * 7) % 3) / 2), 1e-4));
      _q.setFromAxisAngle(_up, t.yaw + j);
      _m.compose(_p, _q, _s);
      fruits.setMatrixAt(i * FRUITS + j, _m);
      fruits.setColorAt(i * FRUITS + j, t.fruitColor);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    fruits.instanceMatrix.needsUpdate = true;
    if (fruits.instanceColor) fruits.instanceColor.needsUpdate = true;
  }

  function show() {
    trunks.count = crowns.count = trees.length;
    fruits.count = trees.length * FRUITS;
    trunks.visible = crowns.visible = trees.length > 0;
    fruits.visible = trees.some(t => t.fruitShown > 0.001 || t.fruitTo > 0);
  }

  // The tree's own colours, set once as it is planted.
  function paint(i) {
    const t = trees[i];
    const kind = KINDS[t.kind];
    trunks.setColorAt(i, _c.setHex(kind.bark));
    crowns.setColorAt(i, _c.setHex(kind.leaf));
    trunks.instanceColor.needsUpdate = true;
    crowns.instanceColor.needsUpdate = true;
  }

  let bearing = 0;
  function bear(t) {
    if (t.bearing) return;
    t.bearing = true;
    bearing++;
    gather.bear({ pos: { x: t.x, y: t.y + 2.2, z: t.z }, kind: t.kind, caption: OWN_FRUIT });
  }

  function addTree(rec, level, now) {
    const t = {
      x: rec.x, z: rec.z, kind: rec.kind, at: rec.at, w: rec.w,
      y: heightAt(rec.x, rec.z), yaw: yawOf(rec.x, rec.z),
      level, shown: SIZE[level], from: SIZE[level], to: SIZE[level], surgeT: -1,
      fruitShown: fruitOf(level), fruitFrom: fruitOf(level), fruitTo: fruitOf(level),
      fruitColor: new THREE.Color(KINDS[rec.kind][level >= GROWN ? 'ripe' : 'bud']),
      budColor: new THREE.Color(KINDS[rec.kind].bud), ripeColor: new THREE.Color(KINDS[rec.kind].ripe),
      bearing: false,
    };
    trees.push(t);
    paint(trees.length - 1);
    place(trees.length - 1);
    show();
    onTree(t);
    if (level >= GROWN) bear(t);
    return t;
  }

  // Where a tree may be planted: by the river, on the grass (not in the
  // water, nor on the stones), nearly level, inside the garden, and clear
  // of every tree, rock, landmark and named thing, of the dry ground he
  // waters, and of the trees he has already planted.
  function goodGround(x, z) {
    if (Math.hypot(x, z) > radius - RIM) return false;
    const edge = riverEdgeDist(x, z);
    if (edge < BAND[0] || edge > BAND[1]) return false;
    const h = heightAt(x, z);
    for (const [dx, dz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
      if (Math.abs(heightAt(x + dx, z + dz) - h) > LEVEL_RISE) return false;
    }
    for (const a of avoid) {
      const dx = a.p.x - x, dz = a.p.z - z;
      if (dx * dx + dz * dz < a.r * a.r) return false;
    }
    for (const t of trees) {
      if (Math.hypot(t.x - x, t.z - z) < APART) return false;
    }
    return true;
  }

  // The trees the garden remembers him planting, as they stand today.
  const now0 = Date.now();
  for (const rec of readMemory(now0)) {
    // A tree from an older garden that no longer stands on land is let go.
    if (riverEdgeDist(rec.x, rec.z) < 0.6 || Math.hypot(rec.x, rec.z) > radius - 2) continue;
    addTree(rec, levelOf(rec, now0), now0);
  }
  const remembered = trees.length;

  let seed = null;                // the kind of the seed in his hand, or null
  let stage = 'idle';             // idle | looking | kneeling | rising
  let stageT = 0;
  let spot = null;                // where the seed is going into the ground
  let seenEaten = 0;
  let speed = 0;
  let last = null;
  let still = 0;
  let caption = null;
  let captionLeft = 0;
  let planted = 0;
  let watered = 0;
  let bend = 0;
  let notes = 0;
  let note = 0;
  let chimes = 0;
  let hint = null;
  let hinted = { seed: false, water: false };
  let recheck = 1;
  const sung = { notes: 0, note: 0, chimes: 0 };
  const growing = { x: 0, z: 0 };

  function say(c) { caption = c; captionLeft = CAPTION_FOR; }

  // A step (or more) of growth begins to show.
  function surge(t, level) {
    t.from = t.shown;
    t.to = SIZE[level];
    t.fruitFrom = t.fruitShown;
    t.fruitTo = fruitOf(level);
    t.level = level;
    t.surgeT = 0;
    t.notesGiven = 0;
    burst = t;
    burstT = 0;
    show();
  }

  function plant(kind, carrying) {
    const rec = { x: spot.x, z: spot.z, kind, at: Date.now(), w: 0 };
    const t = addTree(rec, 1, rec.at);
    // From nothing: it springs up out of the ground as he rises.
    t.shown = t.from = 0;
    t.fruitShown = t.fruitFrom = 0;
    place(trees.length - 1);
    // If he came with water in his hands as well, it is watered as it is set.
    if (carrying && watering.pourAt(t.x, t.z)) t.w = 1;
    surge(t, levelOf(t, Date.now()));
    writeMemory(trees);
    planted++;
    chimes++;
    say(SAY.planted);
    if (!remembered && planted === 1 && !hinted.water && t.level < GROWN) { hinted.water = true; hint = 'water'; }
  }

  // busy: he is not free to plant (a lamb in his arms, dancing, lying back,
  // sitting, on the ladder). carrying: water in his hands (watering.js).
  function update(dt, walker, facing = 0, busy = false, carrying = false) {
    if (walker) {
      if (last) speed = damp(speed, Math.hypot(walker.x - last.x, walker.z - last.z) / Math.max(dt, 1e-4), 10, dt);
      if (last && Math.hypot(walker.x - last.x, walker.z - last.z) > 3) speed = 0;   // a teleport is not a walk
      last = last || new THREE.Vector3();
      last.copy(walker);
      still = speed < STILL_SPEED ? still + dt : 0;
    }

    // A fruit eaten leaves its seed in his hand, while there is room left
    // to plant one.
    const eaten = gather.eatenCount;
    if (eaten !== seenEaten) {
      seenEaten = eaten;
      if (!seed && trees.length < MOST && KINDS[gather.lastKind]) {
        seed = gather.lastKind;
        if (stage === 'idle') { stage = 'looking'; stageT = 0; }
        say(SAY.seed);
        if (!remembered && !planted && !hinted.seed) { hinted.seed = true; hint = 'seed'; }
      }
    }

    stageT += dt;
    if (stage === 'looking') {
      if (stageT >= LOOK_FOR || busy) { stage = 'idle'; stageT = 0; }
    } else if (stage === 'idle' && walker) {
      if (seed && !busy && still >= PLANT_AFTER) {
        // Before his feet — or, if that will not do, a little to either
        // side of before them, where his hand can still reach.
        for (const turn of REACH_TURNS) {
          const a = facing + turn;
          const ax = walker.x + Math.sin(a) * AHEAD, az = walker.z + Math.cos(a) * AHEAD;
          if (!goodGround(ax, az)) continue;
          spot = { x: ax, z: az };
          stage = 'kneeling';
          stageT = 0;
          break;
        }
      }
      // Water brought to a tree he planted is poured out at its root —
      // brought, so never where he stands to take it up: at the brink (or
      // in the river) the next dip would follow every pour, frame on frame.
      if (stage === 'idle' && carrying && !busy && still >= POUR_AFTER
        && riverEdgeDist(walker.x, walker.z) >= POUR_AWAY) {
        let best = null, bestD = POUR_REACH;
        for (const t of trees) {
          const d = Math.hypot(t.x - walker.x, t.z - walker.z);
          if (t.level < GROWN && d < bestD) { best = t; bestD = d; }
        }
        if (best && watering.pourAt(best.x, best.z)) {
          best.w++;
          watered++;
          still = 0;
          const level = levelOf(best, Date.now());
          surge(best, level);
          writeMemory(trees);
          say(level >= GROWN ? SAY.grown : SAY.grows);
        }
      }
    } else if (stage === 'kneeling') {
      // Walked off before it was set in the ground: he keeps it.
      if (stageT < SET_AT && (speed > 0.6 || busy)) {
        stage = 'idle';
        stageT = 0;
        spot = null;
      } else if (seed && stageT >= SET_AT) {
        const kind = seed;
        seed = null;
        plant(kind, carrying);
      }
      if (stage === 'kneeling' && stageT >= KNEEL) { stage = 'rising'; stageT = 0; }
    } else if (stage === 'rising') {
      if (stageT >= RISE) { stage = 'idle'; stageT = 0; spot = null; }
    }
    const want = stage === 'kneeling' ? smoothstep(0, 0.45, stageT)
      : stage === 'rising' ? 1 - smoothstep(0, RISE, stageT) : 0;
    bend = damp(bend, want, 14, dt);
    if (bend < 0.002 && want === 0) bend = 0;

    // Once a second, ask the clock whether a day has turned for any of them
    // (the growth he did not see).
    recheck -= dt;
    if (recheck <= 0) {
      recheck = 1;
      const now = Date.now();
      for (const t of trees) {
        const level = levelOf(t, now);
        if (level > t.level) surge(t, level);
      }
    }

    // Each tree that is springing up.
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (t.surgeT < 0) continue;
      t.surgeT += dt;
      const k = clamp(t.surgeT / SURGE, 0, 1);
      t.shown = t.from + (t.to - t.from) * spring(k);
      const fk = smoothstep(0.35, 1, k);
      t.fruitShown = t.fruitFrom + (t.fruitTo - t.fruitFrom) * fk;
      // Buds the step before it is grown; ripening as it comes into fruit.
      if (t.level < GROWN) t.fruitColor.copy(t.budColor);
      else if (t.fruitFrom >= 1) t.fruitColor.copy(t.ripeColor);
      else t.fruitColor.copy(t.budColor).lerp(t.ripeColor, fk);
      // A harp note climbing with it, four to a step of growth.
      while (t.notesGiven < 4 && k >= 0.06 + t.notesGiven * 0.2) {
        note = Math.min(10, t.level - 1 + t.notesGiven * 2);
        notes++;
        t.notesGiven++;
      }
      if (k >= 1) {
        t.surgeT = -1;
        t.shown = t.to;
        t.fruitShown = t.fruitTo;
        if (t.level >= GROWN) {
          t.fruitColor.copy(t.ripeColor);
          if (!t.bearing) chimes++;
          bear(t);
        }
        show();
      }
      place(i);
    }

    if (burst) {
      burstT += dt;
      const fade = 1 - smoothstep(MOTE_LIFE * 0.55, MOTE_LIFE, burstT);
      moteCloud.visible = true;
      moteMat.opacity = 0.85 * smoothstep(0, 0.2, burstT) * fade;
      const s = Math.max(burst.to, 0.3);
      for (let i = 0; i < MOTES; i++) {
        const m = motes[i];
        const u = clamp((burstT - m.delay) / (MOTE_LIFE - 0.7), 0, 1);
        const a = m.a + u * m.turn;
        const r = m.r * (0.5 + 0.9 * u) * (0.6 + s);
        motePos[i * 3] = burst.x + Math.cos(a) * r;
        motePos[i * 3 + 1] = burst.y + 0.1 + u * m.up * (1 + 2.8 * s);
        motePos[i * 3 + 2] = burst.z + Math.sin(a) * r;
      }
      moteGeo.attributes.position.needsUpdate = true;
      if (burstT >= MOTE_LIFE) { burst = null; moteCloud.visible = false; }
    }

    if (captionLeft > 0) {
      captionLeft -= dt;
      if (captionLeft <= 0) caption = null;
    }
  }

  return {
    update,
    goodGround,
    caption: () => caption,
    // The kind of seed in his hand, or null.
    get seed() { return seed; },
    // How far he is bent down to set it in the ground, 0..1.
    get bend() { return bend; },
    // Whether he is about it just now (looking at the seed, or bent to plant
    // it): no lamb is taken up, no dance begun, the eagle waits.
    get busy() { return stage !== 'idle'; },
    // What he holds up to look at, for the figure, or null.
    looking: () => (stage === 'looking' && seed ? LOOKING : null),
    // Whether any tree he planted would still take water.
    get thirsty() { return trees.some(t => t.level < GROWN); },
    // Where a tree is springing up just now (for his companion), or null.
    growing: () => {
      if (!burst || burstT > SURGE) return null;
      growing.x = burst.x;
      growing.z = burst.z;
      return growing;
    },
    // A few words to give once: 'seed' the first time he holds one, 'water'
    // after the first he plants — only on a device that has planted nothing.
    hint: () => { const h = hint; hint = null; return h; },
    song: () => { sung.notes = notes; sung.note = note; sung.chimes = chimes; return sung; },
    // Where the nearest good ground for a tree is (searched outward from
    // (x, z)), and where to stand before it, facing it — for tests, and the
    // curious. Never asked per frame.
    spotNear(x, z) {
      for (let r = 0; r <= 40; r += 0.5) {
        const n = Math.max(1, Math.round(r * 4));
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r;
          if (!goodGround(tx, tz)) continue;
          // Stand on the side away from the water, turned so that the place
          // lies where he would first set the seed: before him, a little to
          // his left.
          const gx = riverEdgeDist(tx + 0.5, tz) - riverEdgeDist(tx - 0.5, tz);
          const gz = riverEdgeDist(tx, tz + 0.5) - riverEdgeDist(tx, tz - 0.5);
          const gl = Math.hypot(gx, gz) || 1;
          const sx = tx + (gx / gl) * AHEAD, sz = tz + (gz / gl) * AHEAD;
          // …and the brink of the water nearest it, to take up water for it.
          let wx = tx, wz = tz;
          for (let i = 0; i < 100 && riverEdgeDist(wx, wz) > 0.55; i++) {
            const hx = riverEdgeDist(wx + 0.25, wz) - riverEdgeDist(wx - 0.25, wz);
            const hz = riverEdgeDist(wx, wz + 0.25) - riverEdgeDist(wx, wz - 0.25);
            const hl = Math.hypot(hx, hz) || 1;
            wx -= (hx / hl) * 0.2;
            wz -= (hz / hl) * 0.2;
          }
          return {
            tree: { x: tx, z: tz },
            stand: { x: sx, z: sz, facing: Math.atan2(tx - sx, tz - sz) - REACH_TURNS[0] },
            water: { x: wx, z: wz },
          };
        }
      }
      return null;
    },
    state: () => ({
      seed, stage, planted, watered, bearing, remembered,
      surging: trees.some(t => t.surgeT >= 0),
      motes: moteCloud.visible,
      trees: trees.map(t => ({
        x: t.x, z: t.z, kind: t.kind, level: t.level, w: t.w,
        shown: Math.round(t.shown * 1000) / 1000, fruit: Math.round(t.fruitShown * 1000) / 1000,
      })),
      drawn: { trunks: trunks.visible ? trunks.count : 0, crowns: crowns.visible ? crowns.count : 0, fruits: fruits.visible },
    }),
  };
}
