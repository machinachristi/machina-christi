// "Praise the LORD with harp: sing unto him with the psaltery and an
// instrument of ten strings" (Psalm 33:2; Psalm 144:9).
//
// v52: a golden harp standing on a stone in the meadow, a few strides to the
// side of where he begins. When he comes to it to play (harping.js), ten
// strings of light spring up out of the grass before him, in a harp of light
// as tall as the sky: this file only shapes the two of them, and shows what
// each string is doing.
//
// The harp is one draw call. The great one — ten strings and the frame round
// them — is another, and the motes that fly from a touched string a third,
// both drawn only while he plays. A string's shivering, the bead of light
// running along it and every mote's flight are worked out on the graphics
// chip from the moment it was touched. Its own seeded stream, drawn at
// build time and as it is played, so nothing already planted shifts.

import * as THREE from 'three';
import { heightAt } from './terrain.js';
import { mergeColored, mulberry32, clamp, lerp } from '../util.js';

export const STRINGS = 10;
// Where he stands to play and the way he faces: east, over open meadow,
// toward the gate and the dawn. The harp stands just before him, a little to
// his right, so that he does not hide it from the view behind him.
export const HARP_STAND = { x: 8.3, z: -9.6, facing: Math.PI / 2 };
const F = { x: Math.sin(HARP_STAND.facing), z: Math.cos(HARP_STAND.facing) };
const R = { x: -Math.cos(HARP_STAND.facing), z: Math.sin(HARP_STAND.facing) };   // the screen's right, seen from behind him
const out = (ahead, right) => ({
  x: HARP_STAND.x + F.x * ahead + R.x * right,
  z: HARP_STAND.z + F.z * ahead + R.z * right,
});
export const HARP_AT = out(1.0, 0.72);
// Where his companion comes to listen, and dances: before him, to his left.
export const LISTEN_AT = out(3.6, -1.7);

const AHEAD = 7;                 // how far before him the great strings stand
const STRING_SEGS = 36, FRAME_SEGS = 120;
const STRING_HALF = 0.2, FRAME_HALF = 0.42;   // half the width of each ribbon, metres (mostly glow)
const MOTES = 420;
const MOTE_LIFE = 2.4;
const GONE = -1e4;

// The strings' own colours, low to high: the flowers' colours, round from
// rose through gold and green to blue and violet.
const TINTS = [0xF58FA8, 0xF7A07C, 0xF9BE62, 0xF7DC6A, 0xCBE27A, 0x8FDDA0, 0x7FD8D2, 0x8CBEF7, 0xA9A2F6, 0xD79CF0]
  .map(c => new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace));   // (written out as they are)

const GOLD = new THREE.Color(0xE2B04A), GOLD_DEEP = new THREE.Color(0xB98230);
const STRING = new THREE.Color(0xFFF1C4), ROCK = new THREE.Color(0xA59C8A), MOSS = new THREE.Color(0x7E9A62);

// The golden harp: a bowed pillar, a neck in an S, a sounding-box slanting
// down to its foot, ten strings, and the stone it stands on.
function harpGeometry() {
  const parts = [];
  const V = (x, y) => new THREE.Vector3(x, y, 0);
  const curve = pts => new THREE.CatmullRomCurve3(pts);
  const tube = (c, segs, r, color) => parts.push({ geo: new THREE.TubeGeometry(c, segs, r, 6).toNonIndexed(), color });
  const FOOT = V(-0.36, 0.3);
  const neck = curve([V(-0.5, 1.66), V(-0.28, 1.72), V(-0.02, 1.5), V(0.24, 1.36), V(0.46, 1.42)]);
  const box = curve([V(0.46, 1.42), V(0.3, 1.05), V(-0.02, 0.62), FOOT]);
  tube(curve([FOOT, V(-0.56, 0.8), V(-0.6, 1.3), V(-0.5, 1.66)]), 12, 0.04, GOLD);
  tube(neck, 14, 0.043, GOLD);
  tube(box, 12, 0.075, GOLD_DEEP);
  for (const p of [V(-0.5, 1.66), V(0.46, 1.42)]) {
    parts.push({ geo: new THREE.IcosahedronGeometry(0.075, 1).translate(p.x, p.y, 0), color: GOLD });
  }
  for (let i = 0; i < STRINGS; i++) {
    const u = (i + 0.7) / (STRINGS + 0.4);
    const a = box.getPoint(1 - u), b = neck.getPoint(clamp(0.1 + u * 0.86, 0, 1));
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(0.007, 0.007, len, 3, 1, true).toNonIndexed();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
    parts.push({ geo: g, color: STRING });
  }
  parts.push({ geo: new THREE.IcosahedronGeometry(1, 1).scale(0.52, 0.24, 0.4).translate(-0.24, 0.1, 0), color: ROCK });
  parts.push({ geo: new THREE.IcosahedronGeometry(1, 0).scale(0.24, 0.12, 0.22).translate(0.2, 0.03, 0.12), color: MOSS });
  const geo = mergeColored(parts);
  for (const p of parts) p.geo.dispose();
  return geo;
}

export function createPsaltery(scene) {
  const rng = mulberry32(20260874);

  // ── The golden harp ──
  const at = { x: HARP_AT.x, y: heightAt(HARP_AT.x, HARP_AT.z), z: HARP_AT.z };
  const gold = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xC98A2A, emissiveIntensity: 0.2 });
  // (Only the gold gives light, not the stone under it.)
  gold.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= clamp((vColor.r - vColor.b) * 2.4 - 0.35, 0.0, 1.0);');
  };
  gold.customProgramCacheKey = () => 'psaltery';
  const harp = new THREE.Mesh(harpGeometry(), gold);
  harp.matrixAutoUpdate = false;
  // Its face to him, turned a little so that its depth shows.
  harp.matrix.makeBasis(new THREE.Vector3(R.x, 0, R.z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-F.x, 0, -F.z))
    .multiply(new THREE.Matrix4().makeRotationY(-0.5))
    .setPosition(at.x, at.y - 0.03, at.z);
  harp.matrixWorldNeedsUpdate = true;
  scene.add(harp);

  // ── The great harp of light ──
  // Each string, and the frame, a ribbon lying in the one upright plane
  // before him: a point of its line, twice over, set to either side of it.
  const lines = [];
  for (let i = 0; i < STRINGS; i++) lines.push({ i, segs: STRING_SEGS });
  lines.push({ i: STRINGS, segs: FRAME_SEGS });
  let count = 0;
  for (const l of lines) { l.from = count; count += (l.segs + 1) * 2; }
  const pos = new Float32Array(count * 3);
  const side = new Float32Array(count * 3);     // which way, and how far, its edge lies
  const along = new Float32Array(count * 3);    // across it −1..1, along it 0..1, which line
  const index = [];
  for (const l of lines) {
    for (let k = 0; k <= l.segs; k++) {
      for (const s of [0, 1]) along.set([s * 2 - 1, k / l.segs, l.i], (l.from + k * 2 + s) * 3);
      if (k < l.segs) { const a = l.from + k * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSide', new THREE.BufferAttribute(side, 3));
  geo.setAttribute('aAlong', new THREE.BufferAttribute(along, 3));
  geo.setIndex(index);

  // For each string: when it was last touched, how hard, and which way its
  // bead of light runs (1 up from the grass, −1 down out of the sky).
  const touched = Array.from({ length: STRINGS }, () => new THREE.Vector3(GONE, 0, 1));
  const uniforms = {
    uNow: { value: 0 },
    uRise: { value: 0 },
    uGlow: { value: 0 },
    uNight: { value: 0 },
    uRight: { value: new THREE.Vector3(R.x, 0, R.z) },
    uTouched: { value: touched },
    uTint: { value: TINTS },
  };
  const light = new THREE.ShaderMaterial({
    uniforms,
    transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec3 aSide;
      attribute vec3 aAlong;
      uniform float uNow;
      uniform float uRise;
      uniform vec3 uRight;
      uniform vec3 uTouched[${STRINGS}];
      uniform vec3 uTint[${STRINGS}];
      varying vec2 vAt;
      varying vec3 vTint;
      varying float vRing;
      varying float vBead;
      varying float vTo;
      varying float vFrame;
      void main() {
        int i = int(aAlong.z + 0.5);
        float s = aAlong.y;
        vAt = aAlong.xy;
        vFrame = step(${(STRINGS - 0.5).toFixed(1)}, aAlong.z);
        vTint = vec3(1.0, 0.82, 0.42);
        vRing = 0.0;
        vBead = -9.0;
        vec3 p = position;
        if (i < ${STRINGS}) {
          vec3 t = uTouched[i];
          float age = max(uNow - t.x, 0.0);
          vTint = uTint[i];
          vRing = t.y * exp(-1.5 * age);
          float swing = sin(3.14159 * s) * sin(age * 47.0) + 0.45 * sin(6.28318 * s) * sin(age * 81.0);
          p += uRight * (swing * 0.2 * vRing);
          float run = age * 1.25 - 0.05;
          vBead = t.z > 0.0 ? run : 1.0 - run;
          // They spring up one after another, the lowest first.
          vTo = clamp(uRise * 1.7 - aAlong.z * 0.07, 0.0, 1.0);
        } else {
          vTo = clamp(uRise * 1.5 - 0.2, 0.0, 1.0);
        }
        p += aSide * (1.0 + 0.5 * vRing);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uGlow;
      uniform float uNight;
      varying vec2 vAt;
      varying vec3 vTint;
      varying float vRing;
      varying float vBead;
      varying float vTo;
      varying float vFrame;
      void main() {
        float s = vAt.y;
        if (s > vTo) discard;
        float d = abs(vAt.x);
        float w = mix(0.13, 0.16, vFrame);
        float core = 1.0 - smoothstep(w, w + 0.14, d);
        float halo = exp(-d * d * 7.0) * (1.0 - smoothstep(0.75, 1.0, d));
        float tip = exp(-pow((s - vTo) / 0.05, 2.0)) * step(vTo, 0.995);
        float bead = exp(-pow((s - vBead) / 0.05, 2.0)) * clamp(vRing * 2.0, 0.0, 1.0);
        float lit = clamp(vRing + bead + tip + uGlow * mix(0.35, 0.8, vFrame), 0.0, 1.6);
        // By day, against a bright sky, their colours are deep; by night
        // they are pale and give light.
        vec3 tint = mix(pow(vTint, vec3(3.0)), vTint, 0.15 + 0.6 * uNight);
        vec3 gold = mix(vec3(0.88, 0.56, 0.12), vec3(1.0, 0.86, 0.48), uNight);
        vec3 rest = mix(gold, tint, mix(0.7, 0.0, vFrame));
        vec3 col = mix(rest, mix(tint, vec3(1.0, 0.97, 0.86), (0.35 + 0.2 * uNight) * core), clamp(lit, 0.0, 1.0));
        float a = core * (0.88 + 0.12 * lit) + halo * (0.2 + 0.1 * uNight + 0.55 * lit);
        a = clamp(a, 0.0, 1.0);
        // More than its own share of light when it sounds: added, not laid over.
        vec3 more = tint * (halo * lit * (0.05 + 0.5 * uNight) + bead * core * 0.4);
        gl_FragColor = vec4(col * a + more, a);
      }
    `,
  });
  const great = new THREE.Mesh(geo, light);
  great.frustumCulled = false;
  great.renderOrder = 3;
  // Its shader, and the motes', are made ready a little after the garden
  // opens (main.js, readyLater), not while a visitor waits at the gate.
  great.visible = false;
  great.userData.later = true;
  scene.add(great);

  // ── The motes ──
  const mBorn = new Float32Array(MOTES).fill(GONE);
  const mFrom = new Float32Array(MOTES * 3);
  const mWay = new Float32Array(MOTES * 4);     // which way it flies, and its size
  const mTint = new Float32Array(MOTES * 3);
  const mGeo = new THREE.BufferGeometry();
  const mAttr = {};
  for (const [name, arr, n] of [['position', mFrom, 3], ['aBorn', mBorn, 1], ['aWay', mWay, 4], ['aTint', mTint, 3]]) {
    mAttr[name] = new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    mGeo.setAttribute(name, mAttr[name]);
  }
  const mUniforms = { uNow: uniforms.uNow, uScale: { value: 800 } };
  const motes = new THREE.Points(mGeo, new THREE.ShaderMaterial({
    uniforms: mUniforms,
    transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: /* glsl */`
      attribute float aBorn;
      attribute vec4 aWay;
      attribute vec3 aTint;
      uniform float uNow;
      uniform float uScale;
      varying vec3 vTint;
      varying float vA;
      void main() {
        float age = uNow - aBorn;
        float life = clamp(age / ${MOTE_LIFE.toFixed(2)}, 0.0, 1.0);
        float alive = step(0.0, age) * step(life, 0.999);
        // Out quickly, slowing, and on up; a little sway as it goes.
        vec3 p = position + aWay.xyz * (1.0 - exp(-2.4 * age)) + vec3(0.0, 0.42 * age, 0.0);
        p.x += sin(age * 3.0 + aWay.w * 40.0) * 0.12 * life;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vTint = aTint;
        vA = alive * (1.0 - life) * smoothstep(0.0, 0.04, life + 0.02);
        gl_PointSize = alive * uScale * aWay.w * (1.0 - 0.4 * life) / max(-mv.z, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vTint;
      varying float vA;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        float d = length(q);
        if (d > 1.0 || vA < 0.01) discard;
        // A small four-pointed glint in a soft round light.
        float star = max(0.0, 1.0 - 9.0 * abs(q.x * q.y)) * (1.0 - d);
        float a = clamp(exp(-d * d * 9.0) + 0.6 * star, 0.0, 1.0) * vA;
        gl_FragColor = vec4(mix(vTint, vec3(1.0, 0.98, 0.9), 0.5 * exp(-d * d * 14.0)) * a, a * 0.85);
      }
    `,
  }));
  motes.frustumCulled = false;
  motes.renderOrder = 4;
  motes.visible = false;
  motes.userData.later = true;
  scene.add(motes);
  let nextMote = 0;
  let airUntil = GONE;

  // ── Fitting it to the screen ──
  // The strings stand as wide apart as the picture has room for, so that on
  // a phone each is a finger's width from the next, and the frame as tall.
  const feet = Array.from({ length: STRINGS }, () => new THREE.Vector3());
  const tops = Array.from({ length: STRINGS }, () => new THREE.Vector3());
  let fitted = '';
  // half: half the picture's angle from top to bottom; aspect: its shape;
  // back, eye: how far behind him the view is, and how high over his feet;
  // tilt: how far up it looks.
  function fit(half, aspect, back, eye, tilt) {
    const key = `${half.toFixed(3)} ${aspect.toFixed(3)}`;
    if (key === fitted) return;
    fitted = key;
    const deep = back + AHEAD;
    const wide = 2 * Math.tan(half) * aspect * deep;
    const gap = Math.min(wide * 0.84 / (STRINGS - 1), 1.5);
    const base = heightAt(HARP_STAND.x, HARP_STAND.z);
    const most = eye + deep * Math.tan(tilt + half) * 0.88;
    // The neck's height over a place `t` along the strings, 0 the longest.
    const neck = t => most * (0.95 - 0.4 * t + 0.055 * Math.sin(t * Math.PI * 2 - 0.5));
    const place = (v, u, h) => {
      const p = out(AHEAD, u);
      return v.set(p.x, h === null ? heightAt(p.x, p.z) - 0.04 : base + h, p.z);
    };
    const width = gap * (STRINGS - 1);
    const L = -width / 2 - gap * 0.62, Rt = width / 2 + gap * 0.62;   // the frame's two sides
    for (let i = 0; i < STRINGS; i++) {
      const u = i * gap - width / 2;
      place(feet[i], u, null);
      place(tops[i], u, neck((u - L) / (Rt - L)));
    }
    // The frame: up the pillar, over the neck, and round down to the grass.
    const V = (u, h) => place(new THREE.Vector3(), u, h);
    const over = [];
    for (let k = 0; k <= 8; k++) over.push(V(lerp(L, Rt, k / 8), neck(k / 8)));
    const loop = new THREE.CatmullRomCurve3([
      V(L * 0.97, null), V(L * 1.03, most * 0.3), V(L * 1.035, most * 0.66),
      ...over,
      V(Rt * 1.0, most * 0.34), V(Rt * 0.97, null),
    ], false, 'catmullrom', 0.5);
    const c = new THREE.Vector3(), d = new THREE.Vector3();
    const set = (l, k, p, dir, halfWidth) => {
      // At right angles to the line, in the plane they all stand in.
      const r = dir.x * R.x + dir.z * R.z, y = dir.y, n = Math.hypot(r, y) || 1;
      for (const s of [0, 1]) {
        const v = (l.from + k * 2 + s) * 3, w = (s * 2 - 1) * halfWidth / n;
        pos[v] = p.x; pos[v + 1] = p.y; pos[v + 2] = p.z;
        side[v] = y * R.x * w; side[v + 1] = -r * w; side[v + 2] = y * R.z * w;
      }
    };
    for (const l of lines) {
      for (let k = 0; k <= l.segs; k++) {
        const t = k / l.segs;
        if (l.i < STRINGS) set(l, k, c.lerpVectors(feet[l.i], tops[l.i], t), d.subVectors(tops[l.i], feet[l.i]), STRING_HALF);
        else set(l, k, loop.getPointAt(t, c), loop.getTangentAt(t, d), FRAME_HALF);
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aSide.needsUpdate = true;
  }

  // String i sounded: `up` how far along it was touched (0..1), `hard` how
  // hard; `down`, that the light comes down it out of the sky (the garden's
  // answer) instead of running up it from the grass.
  const _p = new THREE.Vector3();
  function pluck(i, up, hard = 1, down = false) {
    const now = uniforms.uNow.value;
    touched[i].set(now, hard, down ? -1 : 1);
    uniforms.uGlow.value = Math.min(1, uniforms.uGlow.value + 0.22);
    _p.lerpVectors(feet[i], tops[i], clamp(up, 0, 1));
    for (let n = 0; n < 9; n++) {
      const m = nextMote;
      nextMote = (nextMote + 1) % MOTES;
      const a = rng() * Math.PI * 2, r = 0.35 + rng() * 1.5;
      mBorn[m] = now + (n < 5 ? 0 : rng() * 0.25);
      mFrom.set([_p.x, _p.y + (n < 5 ? 0 : (rng() - 0.5) * 3), _p.z], m * 3);
      mWay.set([R.x * Math.cos(a) * r - F.x * rng() * 0.8, Math.sin(a) * r, R.z * Math.cos(a) * r - F.z * rng() * 0.8, 0.14 + rng() * 0.24], m * 4);
      mTint.set([TINTS[i].r, TINTS[i].g, TINTS[i].b], m * 3);
    }
    airUntil = now + 0.25 + MOTE_LIFE;
    for (const a of Object.values(mAttr)) a.needsUpdate = true;
  }

  // k: how far the great harp has risen, 0..1. px: the picture's height in
  // the screen's own dots, for the size of the motes.
  function update(dt, k, night, px, half) {
    uniforms.uNow.value += dt;
    uniforms.uRise.value = k;
    uniforms.uNight.value = night;
    uniforms.uGlow.value *= Math.exp(-0.9 * dt);
    mUniforms.uScale.value = px / (2 * Math.tan(half));
    great.visible = k > 0.001;
    motes.visible = uniforms.uNow.value < airUntil;
    // The gold catches a little light of its own: more by night, and as he plays.
    gold.emissiveIntensity = 0.2 + 0.28 * night + 0.05 * Math.sin(uniforms.uNow.value * 1.3) + 0.3 * k;
  }

  return {
    at, feet, tops, fit, pluck, update,
    solid: { x: at.x, z: at.z, r: 0.5 },
    spot: { pos: new THREE.Vector3(at.x, at.y + 1.0, at.z), name: 'Nevel asor', label: 'a psaltery of ten strings', kind: 'psaltery' },
    // How many of its draw calls are in the picture beyond the harp's own.
    get drawn() { return (great.visible ? 1 : 0) + (motes.visible ? 1 : 0); },
  };
}
