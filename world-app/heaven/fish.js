// "And it shall come to pass, that every thing that liveth, which moveth,
// whithersoever the rivers shall come, shall live: and there shall be a very
// great multitude of fish … for every thing shall live whither the river
// cometh" (Ezekiel 47:9). "Their fish shall be according to their kinds, as
// the fish of the great sea, exceeding many" (47:10).
//
// v48: heaven's river of the water of life is alive. Fish of six kinds —
// gold, coral, blue, green, violet and silver, and here and there a great one
// "as the fish of the great sea" — swim in it the whole way from the glory
// down past the saints, most of them up the stream toward the light, some
// with it. Now and then one leaps clear of the water and falls back in a
// ring of white, near and far.
//
// - Walking on the river or beside it, the fish dart away from his feet and
//   close in again behind him.
// - Standing still by the river (on its water or the street of gold on
//   either bank), the fish come to him from up and down the stream and go
//   round and round before him in two rings, an inner and an outer, against
//   each other: "a very great multitude of fish".
// - Then they leap: half of them, one close after another, spring up out of
//   the near end of the rings, arc right over his head and dive in again
//   beyond him, toward the glory — a bow of fish over him, its colours
//   going round coral, gold, green, blue, violet and silver — and every
//   other one falling in strikes a harp note, climbing and coming down
//   again, with a ring on the water; and when the last is in, a chime.
//   Walk off while they leap and no more set out; those in the air go on
//   down into the stream.
//   While they gather and leap he does not lift his hands to pray; once they
//   are done, kept standing there, he does (song.js) — and they go round him
//   still. Walk on, and they go back to their swimming.
//
// The fish are one draw call: a small quad each, every one's whole path —
// its swimming, its leaps, its coming to him and its leap over him — worked
// out in the vertex shader from a few numbers this module sets each frame,
// and its shape (body, sweeping tail, eye, sheen) drawn by the fragment
// shader. The same swimming is worked out here too (`freeAt`), so as to know
// where a leaping fish falls back in, and which fish are nearest him when he
// stands. Its own seeded stream (20260870), drawn only at build time.

import * as THREE from 'three';
import { mulberry32, clamp } from '../util.js';
import { RIVER } from './layout.js';

const COUNT = 420;
const Z0 = -12;                 // where the river's fish begin (it fades in from −14)…
const LEN = 76;                 // …and how far up it toward the glory they swim
const LANE = 0.92;              // how far across the river a fish's lane may lie
const WOBBLE = 0.16;            // and how far it weaves from side to side
const ADV = 1.1;                // metres a leap carries a fish along the stream
const TAU = Math.PI * 2;

// The kinds, after their kinds (47:10): colour (linear) and length (m).
const KINDS = [
  { tint: [0.86, 0.5, 0.06], len: 0.42, breadth: 0.12 },    // gold
  { tint: [0.84, 0.2, 0.15], len: 0.36, breadth: 0.13 },    // coral
  { tint: [0.1, 0.32, 0.8], len: 0.48, breadth: 0.105 },    // blue
  { tint: [0.05, 0.52, 0.26], len: 0.4, breadth: 0.115 },   // green
  { tint: [0.4, 0.16, 0.68], len: 0.34, breadth: 0.14 },    // violet
  { tint: [0.42, 0.5, 0.62], len: 0.55, breadth: 0.1 },     // silver
];
const GREAT = 0.04;             // of them, great fish "as the fish of the great sea"

// Where he may stand for them to come: on the river or the street beside it,
// between the saints' first ranks and a little short of the Tree of Life
// (under it, its leaves are given, healing.js).
const ZONE = { halfX: 3.2, from: -8, to: 27 };
const JUMP = 3;                 // a move longer than this in one frame is a teleport
const STILL_SPEED = 0.2;        // m/s; slower than this he is standing
const CALL_AFTER = 1.2;         // seconds standing still before they come
const LEAVE_R = 1.0;            // moving this far from where he stood sends them off
const FOLLOW = 96;              // fish that come to him (two rings of 48)…
const NEAR_Z = 12;              // …from this far up or down the river at most
const GATHER = 2.6;             // seconds for them to come…
const SCATTER = 2.0;            // …and to go back to their swimming
const SPIN = 0.9;               // radians a second the rings go round
const LEAP_AT = 3.2;            // seconds after they were called that the first leaps
const GAP = 0.18;               // seconds between one leap and the next
const DUR = 1.35;               // seconds one leap is in the air
const RETURN = 0.7;             // seconds for a fish to swim back into its ring
const APPROACH = 0.6;           // …and to come out to the near end before its leap
const REACH = 2.55;             // the leap: from this far short of him to this far past
const APEX = 2.9;               // metres above the glass over his head (he stands 1.8)
const SPLASH_NEAR = 22;         // a fish leaping this near him shows its ring in the water
const WORD_AFTER = 3.5;         // seconds the leap's word stays once all are in

// The harp's steps as every other leaping fish falls in (audio.js scale):
// up the whole harp, down again, and up to end.
const NOTES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 4, 5, 7, 9, 10];

// The order of the kinds in the bow of fish over him: coral, gold, green,
// blue, violet, silver.
const BOW = [1, 0, 3, 2, 4, 5];

const GATHER_WORD = { name: 'Rabbah me\'od', label: 'fish exceeding many, after their kinds' };
const LEAP_WORD = { name: 'Vachai kol', label: 'every thing shall live whither the river cometh' };

export function createFish(scene, sea) {
  const rng = mulberry32(20260870);

  // aSwim: x where along the river it starts (0..1), y its speed (m/s, + up
  // the stream toward the glory), z its lane across (−1..1), w its weaving.
  // aLook: x its kind, y its length, z its leaping's period (0: it never
  // leaps), w when in that period it leaps. aJump: x how long a leap is in
  // the air, y how high, z when its tail sweeps, w its breadth.
  const swim = new Float32Array(COUNT * 4);
  const look = new Float32Array(COUNT * 4);
  const jump = new Float32Array(COUNT * 4);
  const tint = new Float32Array(COUNT * 3);
  // aFollow, set when he stands and they come: x its place round its ring
  // (0..1, or −1 if it stays in the stream), y how late it comes (0..1),
  // z its turn to leap over him (−1: it does not), w its ring (0 inner, 1 outer).
  const follow = new Float32Array(COUNT * 4);
  let great = 0;
  for (let i = 0; i < COUNT; i++) {
    const kind = Math.floor(rng() * KINDS.length);
    const k = KINDS[kind];
    const big = rng() < GREAT;
    if (big) great++;
    const len = k.len * (0.82 + rng() * 0.36) * (big ? 2.1 : 1);
    const up = rng() < 0.7;
    swim[i * 4] = rng();
    swim[i * 4 + 1] = up ? 0.35 + rng() * 0.6 : -(0.25 + rng() * 0.35);
    swim[i * 4 + 2] = rng() * 2 - 1;
    swim[i * 4 + 3] = rng();
    const leaps = !big && rng() < 0.3;
    look[i * 4] = kind;
    look[i * 4 + 1] = len;
    look[i * 4 + 2] = leaps ? 22 + rng() * 38 : 0;
    look[i * 4 + 3] = rng() * 60;
    jump[i * 4] = 0.85 + rng() * 0.35;
    jump[i * 4 + 1] = 0.45 + rng() * 0.6;
    jump[i * 4 + 2] = rng();
    jump[i * 4 + 3] = k.breadth * (0.9 + rng() * 0.2);
    const shade = 0.85 + rng() * 0.3;
    tint.set([k.tint[0] * shade, k.tint[1] * shade, k.tint[2] * shade], i * 3);
    follow.set([-1, 0, -1, 0], i * 4);
  }

  // One quad, long along the fish and half as wide; the shader places it.
  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('uv', base.getAttribute('uv'));
  const swimAttr = new THREE.InstancedBufferAttribute(swim, 4);
  geo.setAttribute('aSwim', swimAttr);
  geo.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4));
  geo.setAttribute('aJump', new THREE.InstancedBufferAttribute(jump, 4));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
  const followAttr = new THREE.InstancedBufferAttribute(follow, 4);
  followAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aFollow', followAttr);
  geo.instanceCount = COUNT;

  const u = {
    uTime: { value: 0 },
    uWalker: { value: new THREE.Vector3(0, -1e3, 0) },   // his x, z, and how near the water
    uGather: { value: 0 },
    uRing: { value: new THREE.Vector4(0, 0, 0, 0) },     // the rings' centre x, z; his x, z
    uLeapT: { value: -1e3 },
    uLeapCut: { value: 1e6 },
    uSpin: { value: 0 },
    uCalm: { value: 0 },                                 // v54: 1 while none leaps
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aSwim;
      attribute vec4 aLook;
      attribute vec4 aJump;
      attribute vec4 aFollow;
      attribute vec3 aTint;
      uniform float uTime;
      uniform vec3 uWalker;
      uniform float uGather;
      uniform vec4 uRing;
      uniform float uLeapT;
      uniform float uLeapCut;
      uniform float uSpin;
      uniform float uCalm;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vAlpha;
      varying float vWag;
      varying float vAir;
      varying float vSeed;
      varying float vBreadth;
      const float PI = 3.14159265;

      void main() {
        float t = uTime;
        // Swimming in the stream, as freeAt() in fish.js works it out.
        float P = aLook.z;
        float D = aJump.x;
        float spd = aSwim.y;
        float sgn = spd < 0.0 ? -1.0 : 1.0;
        float adv = 0.0, hop = 0.0, dadv = 0.0, dhop = 0.0, air = 0.0;
        if (P > 0.0) {
          float c = (t + aLook.w) / P;
          float n = floor(c);
          float lp = (c - n) * P;
          float s = clamp(lp / D, 0.0, 1.0);
          adv = sgn * ${ADV.toFixed(2)} * (n + s * s * (3.0 - 2.0 * s));
          if (lp < D) {
            hop = aJump.y * sin(PI * s);
            dhop = aJump.y * PI / D * cos(PI * s);
            dadv = sgn * ${ADV.toFixed(2)} * 6.0 * s * (1.0 - s) / D;
            air = sin(PI * s);
          }
          // (v54: while the table stands over the river, none leaps through it.)
          hop *= 1.0 - uCalm; dhop *= 1.0 - uCalm; air *= 1.0 - uCalm;
        }
        float zr = aSwim.x * ${LEN.toFixed(1)} + spd * t + adv;
        float z = ${Z0.toFixed(1)} + mod(zr, ${LEN.toFixed(1)});
        float wr = 0.45 + 0.5 * aSwim.w;
        float w = t * wr + aSwim.w * 6.2831853;
        vec3 p = vec3(aSwim.z * ${LANE.toFixed(2)} + ${WOBBLE.toFixed(2)} * sin(w), 0.05 + hop, z);
        vec3 v = vec3(${WOBBLE.toFixed(2)} * wr * cos(w), dhop, spd + dadv);
        // Faded in where the river begins, and out again far up it.
        float fade = smoothstep(${Z0.toFixed(1)}, ${(Z0 + 3.5).toFixed(1)}, z)
          * (1.0 - smoothstep(${(Z0 + LEN - 6).toFixed(1)}, ${(Z0 + LEN).toFixed(1)}, z));

        // Come to him: round and round in two rings before him.
        float k = 0.0;
        if (aFollow.x >= 0.0) {
          k = clamp(uGather * 1.7 - aFollow.y * 0.7, 0.0, 1.0);
          k = k * k * (3.0 - 2.0 * k);
        }
        float dart = 0.0;
        if (k < 1.0) {
          // Darting from his feet as he walks the river or stands by it.
          vec2 d = p.xz - uWalker.xy;
          float dist = length(d);
          float push = uWalker.z * (1.0 - smoothstep(0.3, 2.3, dist)) * (1.0 - k);
          vec2 dir = dist > 0.001 ? d / dist : vec2(0.0, 1.0);
          p.x = clamp(p.x + dir.x * push * 0.7, -${(RIVER.halfWidth - 0.13).toFixed(2)}, ${(RIVER.halfWidth - 0.13).toFixed(2)});
          p.z += dir.y * push * 1.7;
          v.z += dir.y * push * 2.0;
          dart = push;
        }
        if (k > 0.0) {
          // Each keeps a little to its own line round the ring, so they go
          // round as a shoal does, not as beads on a string.
          float outer = aFollow.w;
          float turn = mix(-1.25, 1.0, outer);
          float own = fract(aJump.z * 7.31);
          float ang = aFollow.x * 6.2831853 + uSpin * turn
            + 0.3 * sin(uTime * (0.5 + own) + aJump.z * 19.0);
          float rx = mix(0.5, 0.98, outer) * (0.78 + 0.34 * own);
          float rz = mix(1.5, ${REACH.toFixed(2)}, outer) * (0.84 + 0.3 * fract(aJump.z * 3.17));
          vec3 ring = vec3(uRing.x + rx * sin(ang), 0.06, uRing.y + rz * cos(ang));
          vec3 rv = vec3(rx * cos(ang), 0.0, -rz * sin(ang)) * turn;
          vec3 g = ring, gv = rv;
          float gair = 0.0;
          // Its turn to leap over him: out to the near end of the rings,
          // up over his head, down beyond him, and back into its ring —
          // unless he went on before it set out.
          if (aFollow.z >= 0.0 && uLeapT > -${APPROACH.toFixed(2)}
            && aFollow.z * ${GAP.toFixed(2)} - ${APPROACH.toFixed(2)} < uLeapCut) {
            float t0 = uLeapT - aFollow.z * ${GAP.toFixed(2)};
            vec2 a0 = vec2(uRing.x, uRing.y - ${REACH.toFixed(2)});
            vec2 a2 = vec2(uRing.x, uRing.y + ${REACH.toFixed(2)});
            // The arc's middle passes over his head, wherever on the bank he stands.
            vec2 a1 = 2.0 * uRing.zw - 0.5 * (a0 + a2);
            if (t0 < 0.0) {
              float a = clamp((t0 + ${APPROACH.toFixed(2)}) / ${APPROACH.toFixed(2)}, 0.0, 1.0);
              a = a * a * (3.0 - 2.0 * a);
              g = mix(ring, vec3(a0.x, 0.06, a0.y), a);
              // Turned toward the near end as it sets out, and up the
              // stream toward the glory as it gets there.
              vec3 toA = vec3(a0.x - ring.x, 0.0, a0.y - ring.z);
              gv = mix(mix(rv, toA, smoothstep(0.0, 0.25, a)), vec3(0.0, 0.0, 1.5), smoothstep(0.6, 1.0, a));
            } else if (t0 < ${DUR.toFixed(2)}) {
              float s = t0 / ${DUR.toFixed(2)};
              float r = 1.0 - s;
              vec2 b = r * r * a0 + 2.0 * r * s * a1 + s * s * a2;
              vec2 db = 2.0 * r * (a1 - a0) + 2.0 * s * (a2 - a1);
              g = vec3(b.x, 0.06 + ${APEX.toFixed(2)} * sin(PI * s), b.y);
              gv = vec3(db.x, ${APEX.toFixed(2)} * PI * cos(PI * s), db.y);
              gair = sin(PI * s);
            } else {
              float a = clamp((t0 - ${DUR.toFixed(2)}) / ${RETURN.toFixed(2)}, 0.0, 1.0);
              a = a * a * (3.0 - 2.0 * a);
              g = mix(vec3(a2.x, 0.06, a2.y), ring, a);
              // Turned from its dive back toward its place, and on round.
              vec3 toR = vec3(ring.x - a2.x, 0.0, ring.z - a2.y);
              gv = mix(mix(vec3(0.0, 0.0, 1.5), toR, smoothstep(0.0, 0.3, a)), rv, smoothstep(0.6, 1.0, a));
            }
          }
          p = mix(p, g, k);
          v = mix(v, gv, k);
          air = mix(air, gair, k);
          fade = mix(fade, 1.0, k);
        }

        // Laid along its way: flat on the water as it swims (turned a little
        // toward the eye, so that it is seen), turned to the eye as it leaps.
        float lv = length(v);
        vec3 hd = lv > 0.0001 ? v / lv : vec3(0.0, 0.0, 1.0);
        vec3 flatS = cross(vec3(0.0, 1.0, 0.0), hd);
        float fl = length(flatS);
        flatS = fl > 0.001 ? flatS / fl : vec3(1.0, 0.0, 0.0);
        vec3 axS = cross(hd, normalize(cameraPosition - p));
        float al = length(axS);
        axS = al > 0.001 ? axS / al : flatS;
        if (dot(axS, flatS) < 0.0) axS = -axS;
        vec3 side = normalize(mix(flatS, axS, 0.25 + 0.75 * air));
        // Out of the water and in the light, it is seen the larger.
        float len = aLook.y * (1.0 + 0.7 * air);
        vec3 world = p + hd * position.x * len + side * position.y * len * 0.5;
        vec4 mv = viewMatrix * vec4(world, 1.0);
        gl_Position = projectionMatrix * mv;

        vUv = uv;
        vTint = aTint;
        vAir = air;
        vSeed = aJump.z;
        vBreadth = aJump.w;
        // Its tail sweeps faster as it darts or leaps.
        vWag = sin(uTime * (6.0 + 5.0 * min(1.5, lv)) + aJump.z * 6.2831853) * (0.1 + 0.08 * min(1.0, dart + air));
        // And any that comes right up against the eye fades rather than filling it.
        vAlpha = fade * smoothstep(0.5, 1.5, -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vAlpha;
      varying float vWag;
      varying float vAir;
      varying float vSeed;
      varying float vBreadth;
      void main() {
        if (vAlpha < 0.01) discard;
        float x = vUv.x - 0.5;              // −0.5 its tail … 0.5 its head
        float y = (vUv.y - 0.5) * 0.5;      // across it, in its lengths
        // The tail sweeps from side to side.
        float back = max(0.0, -x - 0.05);
        y -= vWag * back * back * 2.2;
        float bx = (x - 0.07) / 0.34;
        float by = y / vBreadth;
        float e = bx * bx + by * by;
        float body = 1.0 - smoothstep(0.78, 1.0, e);
        float tx = -0.2 - x;
        float tail = step(0.0, tx) * (1.0 - smoothstep(0.24, 0.29, tx))
          * (1.0 - smoothstep(tx * 0.85 + 0.02, tx * 0.85 + 0.045, abs(y)));
        float a = max(body, tail);
        if (a < 0.02) discard;
        vec3 col = vTint;
        // Its back darker, its sides lighter, and a sheen running along it.
        col *= 0.78 + 0.45 * smoothstep(0.0, vBreadth, abs(y));
        float sh = max(0.0, sin(x * 10.0 - uTime * 2.6 + vSeed * 6.0));
        sh *= sh; sh *= sh * sh;
        col += vec3(0.35, 0.3, 0.22) * sh * body;
        // An eye on either side of its head.
        float eye = 1.0 - smoothstep(0.012, 0.022, length(vec2(x - 0.31, abs(y) - vBreadth * 0.55)));
        col = mix(col, vec3(0.05, 0.04, 0.08), eye * body);
        // In the water the river's clear colour lies a little over it; out
        // of it, in the light, it shines.
        col = mix(col, vec3(0.62, 0.86, 0.9), 0.22 * (1.0 - vAir));
        col += vec3(0.25, 0.2, 0.1) * vAir;
        gl_FragColor = vec4(col, a * vAlpha);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;   // every fish's place is the shader's
  mesh.renderOrder = 1.8;       // over the glass and the river they swim in, and the image beyond them
  scene.add(mesh);

  // A fish's place in the stream at heaven's time t — the shader's swimming,
  // worked out the same way here (out: an object to fill).
  function freeAt(i, t, out) {
    const P = look[i * 4 + 2];
    const D = jump[i * 4];
    const spd = swim[i * 4 + 1];
    const sgn = spd < 0 ? -1 : 1;
    let adv = 0;
    let hop = 0;
    if (P > 0) {
      const c = (t + look[i * 4 + 3]) / P;
      const n = Math.floor(c);
      const lp = (c - n) * P;
      const s = clamp(lp / D, 0, 1);
      adv = sgn * ADV * (n + s * s * (3 - 2 * s));
      if (lp < D) hop = jump[i * 4 + 1] * Math.sin(Math.PI * s);
    }
    const zr = swim[i * 4] * LEN + spd * t + adv;
    out.z = Z0 + (zr - LEN * Math.floor(zr / LEN));
    const wob = swim[i * 4 + 3];
    out.x = swim[i * 4 + 2] * LANE + WOBBLE * Math.sin(t * (0.45 + 0.5 * wob) + wob * TAU);
    out.y = 0.05 + hop;
    return out;
  }
  const _p = { x: 0, y: 0, z: 0 };

  // …and pushed aside from his feet as the shader pushes it (`wake`: how
  // near the water he is, 0..1), so that its ring on the water is where it
  // is seen to fall in.
  function pushed(p, walker, wake) {
    if (wake <= 0 || !walker) return p;
    const dx = p.x - walker.x;
    const dz = p.z - walker.z;
    const dist = Math.hypot(dx, dz);
    const s = clamp((dist - 0.3) / 2.0, 0, 1);
    const push = wake * (1 - s * s * (3 - 2 * s));
    const ux = dist > 0.001 ? dx / dist : 0;
    const uz = dist > 0.001 ? dz / dist : 1;
    const edge = RIVER.halfWidth - 0.13;
    p.x = clamp(p.x + ux * push * 0.7, -edge, edge);
    p.z += uz * push * 1.7;
    return p;
  }

  // His stillness (as song.js keeps it).
  let last = null;
  let speed = 0;
  let still = 0;
  // The fish coming to him and leaping over him.
  let calling = false;     // they come, or are round him
  let callT = 0;           // seconds since they were called (kept running while they go back)
  let g = 0;               // uGather, eased
  let assigned = false;    // aFollow holds this gathering's fish
  let leapers = 0;         // of them, how many leap over him
  let landed = 0;          // and how many have fallen in again beyond him
  let leaptAt = -1;        // callT when the last was back in its ring, or −1
  let followers = 0;
  let rounds = 0;          // times they have all leapt over him
  let notes = 0;           // harp notes struck by them falling in
  let note = 0;
  let jumps = 0;           // fish leaping in the stream that have fallen back in, all told
  let spin = 0;
  let leapCut = 1e6;       // once he has gone: how far the leaps had got (no more set out)
  let clock = 0;
  let calm = 0;            // v54: how still the stream is kept, 0..1
  const spot = { x: 0, z: 0 };
  const ring = u.uRing.value;
  const cand = [];          // reused: [distance, index] of the fish near enough to come

  const inZone = w => Math.abs(w.x) < ZONE.halfX && w.z >= ZONE.from && w.z <= ZONE.to;

  // He has stood still long enough: the nearest fish come, and some of them
  // will leap over him.
  function call(w, time) {
    cand.length = 0;
    for (let i = 0; i < COUNT; i++) {
      freeAt(i, time, _p);
      const dz = Math.abs(_p.z - w.z);
      if (dz > NEAR_Z || _p.z < Z0 + 2 || _p.z > Z0 + LEN - 6) continue;
      cand.push(dz + Math.abs(_p.x) * 0.1, i);
    }
    const order = [];
    for (let j = 0; j < cand.length; j += 2) order.push(j);
    order.sort((a, b) => cand[a] - cand[b]);
    followers = Math.min(FOLLOW, order.length);
    // Half of them will leap, the outer ring's: sorted into the bow's
    // colours, and then taken a kind at a time, round and round.
    const byKind = BOW.map(() => []);
    for (let j = 0; j < followers; j++) {
      const i = cand[order[j] + 1];
      const outer = j % 2;
      follow[i * 4] = (Math.floor(j / 2) + 0.5 * outer) / (FOLLOW / 2);
      follow[i * 4 + 1] = j / FOLLOW;
      follow[i * 4 + 2] = -1;
      follow[i * 4 + 3] = outer;
      if (outer) byKind[BOW.indexOf(look[i * 4])].push(i);
    }
    leapers = 0;
    for (let more = true; more;) {
      more = false;
      for (const fishes of byKind) {
        if (!fishes.length) continue;
        follow[fishes.shift() * 4 + 2] = leapers++;
        more = true;
      }
    }
    followAttr.needsUpdate = true;
    assigned = true;
    calling = true;
    callT = 0;
    landed = 0;
    // (With none to leap — never, with fish the whole river's length — his
    // prayer is not held back.)
    leaptAt = leapers > 0 ? -1 : 0;
    spot.x = w.x;
    spot.z = w.z;
    // The rings lie in the river, abreast of him.
    ring.set(0, w.z, w.x, w.z);
  }

  // How far fish i has come to him (the shader's k).
  function come(i) {
    const k = clamp(g * 1.7 - follow[i * 4 + 1] * 0.7, 0, 1);
    return k * k * (3 - 2 * k);
  }

  // He has gone on: they go back to their swimming. Those right round him
  // take up the stream from where they are, not from wherever their old
  // place in it has got to while they were with him, so none of them races
  // off up or down the river to catch it up. And no more leaps set out.
  function release(time) {
    calling = false;
    leapCut = callT - LEAP_AT;
    for (let i = 0; i < COUNT; i++) {
      if (follow[i * 4] < 0 || come(i) < 0.999) continue;
      const outer = follow[i * 4 + 3];
      const ang = follow[i * 4] * TAU + spin * (outer ? 1 : -1.25);
      const here = ring.y + (outer ? REACH : 1.5) * Math.cos(ang);
      freeAt(i, time, _p);
      const v = swim[i * 4] + (here - _p.z) / LEN;
      swim[i * 4] = v - Math.floor(v);
    }
    swimAttr.needsUpdate = true;
  }

  // All of them back in the stream: forget who came.
  function forget() {
    for (let i = 0; i < COUNT; i++) {
      follow[i * 4] = -1;
      follow[i * 4 + 2] = -1;
    }
    followAttr.needsUpdate = true;
    assigned = false;
    leapCut = 1e6;
    followers = 0;
    leapers = 0;
    landed = 0;
    leaptAt = -1;
    callT = 0;
    spin = 0;
  }

  // dt: seconds; time: heaven's clock; walker: his position; pace: how fast
  // he is walking or trying to; busy: he dances, or a leaf of the tree is
  // coming down to him or in his hand — then the fish do not come, or go.
  function update(dt, time, walker, pace = 0, busy = false) {
    clock = time;
    let jumped = false;
    if (walker) {
      if (!last) last = { x: walker.x, z: walker.z };
      const moved = Math.hypot(walker.x - last.x, walker.z - last.z);
      last.x = walker.x;
      last.z = walker.z;
      if (moved > JUMP) {
        still = 0;
        speed = 0;
        jumped = true;
      } else {
        speed += (moved / Math.max(dt, 1e-4) - speed) * Math.min(1, dt * 10);
      }
      const calm = speed < STILL_SPEED && pace < STILL_SPEED;
      still = calm && !busy && !jumped ? still + dt : 0;
    }

    // They go back to the stream when he walks on, is set down elsewhere,
    // dances, or takes a leaf.
    if (calling && (!walker || jumped || busy || !inZone(walker)
      || Math.hypot(walker.x - spot.x, walker.z - spot.z) > LEAVE_R)) release(time);
    if (!calling && g <= 0 && assigned) forget();
    if (!calling && !assigned && walker && still >= CALL_AFTER && inZone(walker)) call(walker, time);

    const target = calling ? 1 : 0;
    if (g < target) g = Math.min(target, g + dt / GATHER);
    else if (g > target) g = Math.max(target, g - dt / SCATTER);
    if (assigned) {
      callT += dt;
      spin += dt * SPIN;
    }

    // The leaps over him, each falling in beyond him with a note.
    const leapT = assigned ? callT - LEAP_AT : -1e3;
    if (calling && leapT >= 0) {
      while (landed < leapers && leapT >= landed * GAP + DUR) {
        if (landed % 2 === 0) {
          sea.splash(ring.x, ring.y + REACH, time, 1);
          note = NOTES[(landed / 2) % NOTES.length];
          notes++;
        }
        landed++;
      }
      if (leaptAt < 0 && leapers > 0 && landed >= leapers && leapT >= (leapers - 1) * GAP + DUR + RETURN) {
        leaptAt = callT;
        rounds++;
      }
    }

    // Near the water, the fish dart from his feet.
    const wake = walker && walker.z > Z0 - 1 && walker.z < Z0 + LEN
      ? clamp((2.6 - Math.abs(walker.x)) / 1.3, 0, 1) : 0;

    // The fish leaping in the stream fall back in with a ring in the water.
    for (let i = 0; i < COUNT; i++) {
      const P = look[i * 4 + 2];
      if (P <= 0) continue;
      const D = jump[i * 4];
      const c = (time + look[i * 4 + 3]) / P;
      const lp = (c - Math.floor(c)) * P;
      if (!(lp >= D && lp - dt < D)) continue;
      jumps++;
      if (!walker || calm > 0.5 || (assigned && follow[i * 4] >= 0)) continue;
      pushed(freeAt(i, time, _p), walker, wake);
      if (Math.hypot(_p.x - walker.x, _p.z - walker.z) < SPLASH_NEAR && _p.z > Z0 + 2) {
        sea.splash(_p.x, _p.z, time, 0.55);
      }
    }

    u.uTime.value = time;
    u.uGather.value = g;
    u.uSpin.value = spin;
    u.uLeapT.value = leapT;
    u.uLeapCut.value = calling ? 1e6 : leapCut;
    if (wake > 0) u.uWalker.value.set(walker.x, walker.z, wake);
    else u.uWalker.value.set(0, -1e3, 0);
  }

  // While they come and leap, his hands are not lifted to pray (song.js).
  const busy = () => calling && leaptAt < 0;
  const leaping = () => calling && callT >= LEAP_AT && leaptAt < 0;

  function caption() {
    if (!calling) return null;
    if (callT < LEAP_AT) return g > 0.3 ? GATHER_WORD : null;
    if (leaptAt < 0 || callT - leaptAt < WORD_AFTER) return LEAP_WORD;
    return null;
  }

  return {
    update,
    busy,
    caption,
    // v54: while the table is laid over the river (feast.js), its fish swim on
    // under it and none leaps.
    hush(on, dt) {
      calm = clamp(calm + (on ? dt : -dt) / 0.5, 0, 1);
      u.uCalm.value = calm;
    },
    // For main.js, every frame: the notes struck as they fall in, and each
    // time they have all leapt.
    notes: () => notes,
    note: () => note,
    rounds: () => rounds,
    state() {
      freeAt(0, clock, _p);
      return {
        count: COUNT,
        kinds: KINDS.length,
        great,
        // the first fish's place in the stream, to see that they swim
        lead: { x: Math.round(_p.x * 100) / 100, z: Math.round(_p.z * 100) / 100 },
        jumps,
        calling,
        followers: calling ? followers : 0,
        gather: Math.round(g * 1000) / 1000,
        leapers,
        landed,
        leaping: leaping(),
        rounds,
        notes,
        center: { x: ring.x, z: ring.y },
        splashes: sea.splashes(clock),
      };
    },
  };
}
