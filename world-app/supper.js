// "But when thou art bidden, go and sit down in the lowest room … Friend, go
// up higher" (Luke 14:10).
//
// v54: in heaven a little table stands before the head of the ladder, set for
// one (heaven/feast.js). This sits him down at it: he walks up to it, or it is
// tapped, and he takes the stool; and the whole table is laid before him up to
// the light, its guests come, and his cup runs over.
//
// Here are only the three things heaven itself cannot do, for they are him,
// the camera and the visitor's finger:
//
// - Where he is: the step to the stool, sitting down and getting up, and the
//   cup lifted in his hand.
// - The view: close behind him, looking up the table. The first time his cup
//   runs over, the view goes with the gold, low between the lamps and the
//   guests, under the Tree of Life and out before the glory; then it draws
//   back, high over the whole feast, to him. (For whoever asks their device
//   for less motion, it stays with him.) A drag sideways looks about.
// - The finger: a tap lifts up his cup, and the joy goes up the table. A tap
//   on the glass this side of the table, or a drag to walk, and he gets up.
//
// The view rides on the same hook as the one from on high (behold.js), blended
// over the follow camera, which waits behind him. All of heaven's own part is
// asked for through realm.js, inside its guard.

import * as THREE from 'three';
import { clamp, smoothstep, shortestAngle } from './util.js';
import { TABLE, HIS_PLACE } from './heaven/layout.js';

const NEAR = 0.95;            // standing this near his place, he sits down…
const STAND_FOR = 0.55;       // …after this long
const AWAY = 2.6;             // once he has got up, only after he has gone this far
const DOWN = 1.0;             // seconds to sit down…
const UP = 0.55;              // …and to get up, before he may walk on
const EASE_IN = 2.0, EASE_OUT = 1.3;   // seconds for the view to come round to the table, and to leave it
const TURN_MAX = 0.8;         // how far a drag may look to either side…
const TURN_KEPT = 2.6;        // …and how long it is kept before the view comes round to the table again
const FURTHEST = 36.5;        // how far up the table the view goes: just out from under the Tree of Life
const HOLD = 1.9;             // seconds the view stays before the glory as heaven answers…
const HOME = 4.6;             // …and takes to draw back to him
const LIFT = [0.35, 0.95, 0.5];        // his cup goes up, is held, comes down
const FOOT = 0.14;            // the lowest part of the picture, where a tap always gets him up
const HELD = { move: { x: 0, z: 0, quick: false }, world: true };

// table(cmd): realm.js's way to the feast — 'sit', 'rise', 'lift' or nothing;
// gives back how it stands. walk(x, z): sends him there on foot.
export function createSupper({ character, rig, camera, canvas, table, walk }) {
  let stage = 'none';         // none | down | sat | up
  let t = 0;
  let near = 0;
  let asked = false;
  let armed = true;
  let then = null;            // where he goes once he has got up
  let k = 0;                  // how far the view is the table's, 0..1
  let turned = 0;
  let turnedAt = 0;
  let flight = -1;            // seconds since the gold came to the head of the table, or −1
  let flown = 0;              // how far along the view has gone with it (metres north)
  let gone = false;           // the view has made its journey, this sitting
  let liftT = -1;
  let raised = 0;             // how high his cup is, 0..1
  let lifts = 0;
  let clock = 0;
  const from = { x: 0, z: 0, yaw: 0 };
  let quiet = false;
  try { quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { /* fine */ }

  const me = character.group.position;
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let info = null;

  // The cup in his hand: the very one off the table, lent to him.
  let cup = null;
  function inHand(on) {
    if (on === !!(cup && cup.visible)) return;
    if (!cup) {
      if (!info || !info.cup) return;
      cup = new THREE.Mesh(info.cup.geometry, info.cup.material);
      cup.scale.setScalar(0.8);
      // In the hand, whatever the arm does, its foot toward the wrist.
      cup.position.set(0.01, -0.57, 0.03);
      cup.rotation.x = Math.PI;
      character.hand.add(cup);
    }
    cup.visible = on;
    if (info && info.cup) info.cup.visible = !on;
  }

  function begin() {
    if (stage !== 'none') return false;
    stage = 'down';
    t = 0;
    near = 0;
    asked = false;
    then = null;
    gone = false;
    flight = -1;
    flown = 0;
    turned = 0;
    liftT = -1;
    from.x = me.x; from.z = me.z; from.yaw = character.group.rotation.y;
    table('sit');
    return true;
  }

  // He gets up, and goes on to (x, z) if he was sent there.
  function rise(x, z) {
    asked = false;
    if (stage !== 'down' && stage !== 'sat') { if (stage === 'up' && typeof x === 'number') then = { x, z }; return; }
    stage = 'up';
    t = 0;
    armed = false;
    then = typeof x === 'number' ? { x, z } : null;
    from.x = me.x; from.z = me.z;
    character.setSitting(false);
    liftT = -1;
    table('rise');
  }

  // At once, with no getting up: he is set down elsewhere, or the realm has him.
  function reset() {
    if (stage === 'none' && k === 0 && !asked) return;
    if (stage !== 'none') {
      character.setSitting(false);
      character.setToast(0);
      inHand(false);
      table('clear');
    }
    stage = 'none';
    asked = false;
    armed = true;
    near = 0;
    then = null;
    k = 0;
    liftT = -1;
    raised = 0;
    flight = -1;
  }

  // His cup lifted up: from the table, or again from wherever it is.
  function lift() {
    if (stage !== 'sat' || (liftT >= 0 && liftT < LIFT[0] + 0.25)) return false;
    if (!table('lift')) return false;
    lifts++;
    liftT = LIFT[0] * (0.5 - Math.sin(Math.asin(1 - 2 * raised) / 3));   // (where smoothstep gives `raised`)
    return true;
  }

  // ── The finger ──
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function aim(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / Math.max(r.width, 1)) * 2 - 1, -((y - r.top) / Math.max(r.height, 1)) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray;
  }
  // Whether a tap falls on his table for one (or the stool, or the lamp on it).
  const box = new THREE.Box3(
    new THREE.Vector3(-TABLE.half - 0.15, 0, HIS_PLACE.z - 0.3),
    new THREE.Vector3(TABLE.half + 0.15, TABLE.top + 0.75, TABLE.from + TABLE.set + 0.1),
  );
  const hit = new THREE.Vector3();
  const tapped = (x, y) => stage === 'none' && !!aim(x, y).intersectBox(box, hit);

  // Where the table for one is on the screen (client px), a little to one side,
  // clear of him as he comes up to it (for the tests, to tap it).
  function where() {
    const r = canvas.getBoundingClientRect();
    hit.set(0.72, TABLE.top, TABLE.from + 0.6).project(camera);
    return { x: r.left + (hit.x + 1) / 2 * r.width, y: r.top + (1 - hit.y) / 2 * r.height };
  }

  // A tap while he sits. On the glass this side of the table, or anywhere at
  // the very foot of the picture (on a phone held sideways hardly any of that
  // glass is to be seen), he gets up and goes there; anywhere else — the
  // table, its guests, the light — he lifts his cup.
  function tap(x, y) {
    if (stage !== 'sat') return;
    const r = aim(x, y);
    if (r.direction.y < -1e-3) {
      const s = -r.origin.y / r.direction.y;
      const gx = r.origin.x + r.direction.x * s, gz = r.origin.z + r.direction.z * s;
      const c = canvas.getBoundingClientRect();
      const low = y - c.top > c.height * (1 - FOOT);
      if (gz < HIS_PLACE.z - 0.4 || low) { rise(gx, Math.min(gz, HIS_PLACE.standZ - 0.9)); return; }
    }
    lift();
  }

  // Sent to it by a tap: he sits down as soon as he is there.
  function ask() { asked = true; armed = true; }
  function unask() { asked = false; }

  // ── The view ──
  // Close behind him and over his head, looking up the table.
  function home(out, at) {
    const wide = smoothstep(0.7, 1.5, camera.aspect || 1);
    out.set(0, 3.35 - 0.3 * wide, HIS_PLACE.z - 6.7 + 1.0 * wide);
    at.set(0, 1.75 - 0.85 * wide, HIS_PLACE.z + 14);
  }
  function view(dt) {
    home(eye, look);
    const running = info && info.stage === 'running' && info.gold !== null;
    if (!quiet && !gone && stage === 'sat') {
      if (running) {
        // With the gold, a little behind its head; low, and between the
        // trunks of the Tree of Life.
        const want = clamp(info.gold - 9.5, eye.z, FURTHEST) - eye.z;
        flown += (want - flown) * (1 - Math.exp(-3.2 * dt));
        flight = 0;
      } else if (flight >= 0) {
        flight += dt;
      }
    }
    if (flight < 0) return;
    const out = smoothstep(0, 9, flown);
    // Going with it: down from behind him to just over the lamps.
    a.set(0, eye.y + (2.55 - eye.y) * out + 1.1 * smoothstep(36, 54, flown), eye.z + flown);
    // …looking on ahead, and up into the light as it nears.
    const up = smoothstep(30, 54, flown);
    const on = (look.z - eye.z) + (17 - (look.z - eye.z)) * out;
    b.set(0, look.y + (2.4 - look.y) * out + up * 7.2, a.z + on + up * 6);
    if (flight > HOLD) {
      // Then back, high over the whole of it, to him.
      const h = clamp((flight - HOLD) / HOME, 0, 1);
      const e = h * h * (3 - 2 * h);
      const r = 1 - e;
      // (Level at first, out from under the Tree again, and only then up.)
      const p0 = r * r * r, p1 = 3 * r * r * e, p2 = 3 * r * e * e, p3 = e * e * e;
      a.set(0, p0 * a.y + p1 * 3.1 + p2 * 27 + p3 * eye.y, p0 * a.z + p1 * 21 + p2 * 7 + p3 * eye.z);
      // The light first, then down along the table and its guests, then up it.
      const over = Math.sin(Math.PI * e);
      b.set(0, b.y * r + look.y * e - 3.5 * over, b.z * r + look.z * e + 6 * over);
      if (h >= 1) { flight = -1; flown = 0; gone = true; }
    }
    eye.copy(a);
    look.copy(b);
  }

  // dt: seconds; here: he is in heaven, and the realm does not have him;
  // free: nothing else is under way; still: he stands, and goes nowhere;
  // pushing: he is walking up against the table. Once a frame, before the
  // camera and after behold.js.
  function update(dt, here, free, still, pushing) {
    clock += dt;
    if (!here) { reset(); info = null; return; }
    info = table();
    // (Or heaven has put the table back of itself: he sits at it no longer.)
    if (!info || ((stage === 'down' || stage === 'sat') && !info.sat)) { reset(); return; }
    const d = Math.hypot(me.x - HIS_PLACE.x, me.z - HIS_PLACE.standZ);

    if (stage === 'none') {
      if (d > AWAY) armed = true;
      const ready = free && d < NEAR && (armed || asked);
      if (ready && (still || pushing)) {
        near += dt * (asked ? 4 : pushing ? 2 : 1);
        if (near >= STAND_FOR) begin();
      } else near = 0;
      // (Sent to it and stopped short of it: let go.)
      if (asked && still && d >= NEAR) asked = false;
    }
    if (stage === 'down' || stage === 'sat') {
      t += dt;
      // A step to the stool, turning to the table, and down.
      const s = stage === 'sat' ? 1 : smoothstep(0, 0.75, t / DOWN);
      me.x = from.x + (HIS_PLACE.x - from.x) * s;
      me.z = from.z + (HIS_PLACE.z - from.z) * s;
      character.group.rotation.y = from.yaw + shortestAngle(from.yaw, HIS_PLACE.facing) * s;
      if (t > DOWN * 0.45) {
        character.setSitting(true, 'table');
        // "Bring forth the best robe, and put it on him" (Luke 15:22).
        character.setRobed(true);
      }
      if (stage === 'down' && t >= DOWN) stage = 'sat';
    } else if (stage === 'up') {
      t += dt;
      const s = smoothstep(0, 1, t / UP);
      me.x = from.x + (HIS_PLACE.x - from.x) * s;
      me.z = from.z + (HIS_PLACE.standZ - 0.1 - from.z) * s;
      if (t >= UP) {
        stage = 'none';
        if (then) { walk(then.x, then.z); then = null; }
      }
    }

    // His cup, up and held and down again; getting up, he puts it down first.
    if (liftT >= 0) {
      liftT += dt;
      const [u, h, l] = LIFT;
      raised = smoothstep(0, u, liftT) * (1 - smoothstep(u + h, u + h + l, liftT));
      if (liftT > u + h + l) liftT = -1;
    } else if (raised > 0) raised = Math.max(0, raised - dt / 0.3);
    character.setToast(raised);
    inHand(raised > 0.25);

    const on = stage === 'down' || stage === 'sat';
    k = clamp(k + (on ? dt / (quiet ? 0.8 : EASE_IN) : -dt / EASE_OUT), 0, 1);
    if (k > 0) {
      if (on) view(dt);
      // Looking about, by a drag: round where the view stands.
      if (clock - turnedAt > TURN_KEPT) turned = Math.abs(turned) < 0.002 ? 0 : turned * Math.exp(-1.6 * dt);
      if (on && turned !== 0) {
        const tw = turned * (1 - smoothstep(0, 4, flown));
        const sin = Math.sin(tw), cos = Math.cos(tw);
        const dx = look.x - eye.x, dz = look.z - eye.z;
        look.x = eye.x + dx * cos + dz * sin;
        look.z = eye.z - dx * sin + dz * cos;
      }
      rig.setGaze(k, eye, look);
    }
  }

  // On to `to` seconds into the feast, while he sits at it (for the tests).
  function seek(to) {
    for (let n = 0; n < 1800 && stage !== 'none' && stage !== 'up'; n++) {
      const now = table('step');
      if (!now || now.t >= to) break;
      update(1 / 30, true, false, false, false);
    }
  }

  return {
    update, tap, tapped, ask, unask, begin, rise, reset, lift, seek, where,
    turn(d) {
      if (stage !== 'sat') return;
      turned = clamp(turned + d * 0.6, -TURN_MAX, TURN_MAX);
      turnedAt = clock;
    },
    // While he sits down, sits or gets up, he goes nowhere.
    drive: () => (stage === 'none' ? null : HELD),
    get on() { return stage === 'down' || stage === 'sat'; },
    get asked() { return asked; },
    // How far the view is the table's: it is not carried up on high meanwhile.
    get k() { return k; },
    state: () => ({ stage, k: +k.toFixed(3), asked, flown: +flown.toFixed(1), gone, lifts, cupInHand: !!(cup && cup.visible) }),
  };
}
