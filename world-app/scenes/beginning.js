// "In the beginning God created the heaven and the earth" (Genesis 1:1).
//
// v53: the corner stone in the eastern meadow (Job 38:4-6), and what is seen
// when he stands by it and the garden goes back to its first days
// (../beginning.js, which keeps the time, the view, the words and the
// sounds). This file is only the seeing of it: given how many seconds into
// it we are, it shows that moment, and nothing here remembers the one before.
//
// Most of what is seen is the garden itself: its own ground and trees and
// beasts, raised out of the deep in a ring (rising.js), and its own sky, sun,
// moon and stars, each kept out of sight until its day. What is drawn only
// for this is five draw calls: the face of the deep, the light before there
// was a sun, the great whale, the birds, and the motes (the sea it throws up,
// and the dust of the ground). God is shown only as light, without form.
//
// The stone is one draw call at all times. Its own seeded stream.

import * as THREE from 'three';
import { heightAt, riverZ } from './terrain.js';
import { greatGeometry } from './parting.js';
import { rising, teach, HEART, GROUND_SLOPE } from './rising.js';
import { mergeColored, mulberry32, clamp, lerp, smoothstep } from '../util.js';

// Which way the view looks while it is shown: west, and a little south, over
// the two sacred trees to where the sun goes down.
const WAY = { x: -0.985, z: -0.17 };
// Where he stands, facing west (so that the view behind him is clear of the
// trees on either hand), and the stone before him.
export const STAND = { x: 27.3, z: 1.4, facing: -Math.PI / 2 };
// Where she stands when they are made: at his side.
export const BESIDE = { x: STAND.x + WAY.z * 1.5, z: STAND.z + WAY.x * 1.5 };
export const STONE = { x: STAND.x + WAY.x * 1.95, z: STAND.z + WAY.z * 1.95 };

// The days, in seconds from the first of it.
export const AT = {
  dark: 1.8,                      // the veil has closed: the deep
  light: 8.4,
  firmament: 12.7, open: 17.2,
  land: 17.7, landed: 24.6,
  grass: 20.2, grown: 26.4,
  lights: 27.0, evening: 28.4, morning: 36.0,
  whale: 37.2, splash: 39.6,
  fowl: 38.3,
  beasts: 42.6, walking: 46.2,
  dust: 46.8, man: 48.7,
  good: 51.0, end: 52.2,
};

// ── The light before the sun, and the face of the deep ──
// One account of the sky, used by both: what is overhead, and what the water
// mirrors of it.
const SKY = /* glsl */`
  uniform float uLight;    // 0 darkness → 1 the light has come
  uniform float uOpen;     // the firmament: 0 → 1 open from the horizon to the height
  uniform float uTime;
  uniform vec3 uHorizon;   // the day's own horizon and height
  uniform vec3 uHeight;
  const vec3 FROM = vec3(-0.98527, 0.02, -0.17005);
  vec3 unformed(vec3 d) {
    float up = max(d.y, 0.0);
    float c = max(dot(d, normalize(FROM)), 0.0);
    // It breaks from one place, low over the waters, and fills everything.
    float glow = pow(c, exp(mix(7.6, 0.5, smoothstep(0.0, 0.9, uLight))));
    float come = smoothstep(0.0, 0.06, uLight);
    float turn = atan(d.y + 0.02, dot(d.xz, vec2(0.17005, -0.98527)));
    float streaks = 0.75 + 0.25 * sin(turn * 11.0 + 0.4 * uTime) * sin(turn * 23.0 - 0.3 * uTime);
    vec3 pearl = mix(vec3(0.92, 0.74, 0.50), vec3(0.42, 0.50, 0.66), smoothstep(0.0, 0.75, up));
    vec3 col = vec3(0.0035, 0.005, 0.011) * (1.0 - uLight);
    col += pearl * smoothstep(0.35, 1.0, uLight) * 0.92;
    col += vec3(1.0, 0.80, 0.46) * glow * come * mix(streaks, 1.0, uLight * 0.7) * mix(1.5, 0.45, smoothstep(0.5, 1.0, uLight));
    return col;
  }
  // How much of the firmament has opened at this height over the horizon.
  float opened(vec3 d) {
    float edge = max(d.y, 0.0) + 0.05 * sin(d.x * 9.0 + uTime * 0.3) * sin(d.z * 7.0 - uTime * 0.23) + 0.02 * sin(d.x * 31.0 - d.z * 23.0);
    return smoothstep(0.0, 0.28, uOpen * 1.45 - 0.05 - edge);
  }
`;
const SKY_VERTEX = /* glsl */`
  varying vec3 vWay;
  void main() {
    vWay = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0);
  }
`;
const SKY_FRAGMENT = /* glsl */`
  ${SKY}
  varying vec3 vWay;
  void main() {
    vec3 d = normalize(vWay);
    float a = 1.0 - opened(d);
    if (a < 0.004) discard;
    // The mist drawn up off the waters where it parts.
    vec3 col = unformed(d) + vec3(0.10, 0.10, 0.09) * a * (1.0 - a) * 4.0;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;
const DEEP_VERTEX = /* glsl */`
  uniform float uSea;
  varying vec3 vAt;
  void main() {
    vAt = vec3(cameraPosition.x + position.x, uSea, cameraPosition.z + position.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`;
const DEEP_FRAGMENT = /* glsl */`
  ${SKY}
  uniform float uShore;    // how far out from the heart the new land's shore lies
  varying vec3 vAt;
  void main() {
    vec3 to = vAt - cameraPosition;
    float dist = length(to);
    vec3 eye = to / dist;
    vec2 p = vAt.xz;
    float t = uTime;
    // "And the Spirit of God moved upon the face of the waters": a breath
    // going over them, seen only in how they stir.
    float breath = smoothstep(-0.2, 1.0, sin(p.x * 0.045 + t * 0.9 + 1.3 * sin(p.y * 0.05)) );
    float rough = (0.35 + 0.95 * breath) / (1.0 + dist * 0.012);
    vec2 n = vec2(0.0);
    n += vec2(0.80, 0.60) * cos(dot(p, vec2(0.80, 0.60)) * 0.9 + t * 1.1) * 0.050;
    n += vec2(0.96, -0.28) * cos(dot(p, vec2(0.96, -0.28)) * 1.7 + t * 1.6) * 0.045;
    n += vec2(-0.42, 0.91) * cos(dot(p, vec2(-0.42, 0.91)) * 2.9 - t * 1.9) * 0.034;
    n += vec2(0.60, 0.80) * cos(dot(p, vec2(0.60, 0.80)) * 5.3 + t * 2.7 + 2.0 * n.x * 20.0) * 0.030;
    vec3 N = normalize(vec3(-n.x * rough, 1.0, -n.y * rough));
    vec3 R = reflect(eye, N);
    R.y = abs(R.y) + 0.01;
    R = normalize(R);
    vec3 day = mix(uHorizon, uHeight, smoothstep(0.0, 0.55, R.y));
    vec3 over = mix(unformed(R), day, opened(R));
    float facing = max(dot(-eye, N), 0.0);
    float mirror = 0.03 + 0.97 * pow(1.0 - facing, 5.0);
    vec3 under = mix(vec3(0.0012, 0.0025, 0.006), vec3(0.008, 0.10, 0.145), uLight);
    vec3 col = mix(under, over, mirror);
    // The road of light over the waters.
    col += vec3(1.0, 0.82, 0.5) * pow(max(dot(R, normalize(FROM)), 0.0), 220.0) * smoothstep(0.02, 0.4, uLight) * mix(1.6, 0.5, uOpen);
    col += vec3(0.05, 0.075, 0.12) * breath * pow(1.0 - facing, 2.0) * (1.0 - uLight) * 0.34;
    // The surf round the shore of the new land.
    float off = distance(p, vec2(${HEART.x.toFixed(2)}, ${HEART.z.toFixed(2)})) - uShore;
    float lap = sin(p.x * 0.31 + p.y * 0.17 + t) + 0.6 * sin(p.y * 0.43 - p.x * 0.23 - t * 1.3) + 0.35 * sin(p.x * 1.1 + p.y * 0.9 + t * 1.9);
    float lace = 0.6 + 0.4 * sin(p.x * 2.3 - p.y * 1.7 + 2.5 * lap + t) * sin(p.y * 2.9 + p.x * 0.8 - t * 1.4);
    float foam = smoothstep(3.4, 0.0, abs(off - 0.6 + 0.7 * lap)) * lace;
    foam += 0.45 * smoothstep(1.1, 0.0, abs(off - 6.5 + 1.3 * lap)) * lace;
    col = mix(col, vec3(0.86, 0.92, 0.92), clamp(foam, 0.0, 1.0) * 0.85 * smoothstep(-2.0, 6.0, uShore));
    // Far off it goes into the sky, with no line between.
    vec3 flat_ = normalize(vec3(eye.x, 0.012, eye.z));
    vec3 far = mix(unformed(flat_), uHorizon, opened(flat_));
    col = mix(col, far, smoothstep(50.0, 260.0, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// ── The birds ──
// "And fowl that may fly above the earth in the open firmament of heaven"
// (1:20): up off the river one after another, round over the garden in one
// great widening wheel, and away. Each bird's whole flight is worked out on
// the graphics chip from the seconds since the first of them rose.
const BIRDS = 260;
const BIRD_VERTEX = /* glsl */`
  attribute float aWing;
  attribute vec3 aFrom;
  attribute vec4 aSeed;
  uniform float uT;
  varying float vShade;
  vec3 flight(float a) {
    float up = smoothstep(0.0, 3.4, a);
    float turn = aSeed.x * 6.2832 + a * (0.62 + 0.16 * aSeed.y);
    float wide = 9.0 + 15.0 * aSeed.y + a * 1.6;
    vec3 wheel = vec3(-4.0 + cos(turn) * wide, 6.5 + 13.0 * aSeed.z + a * 0.55 + sin(a * 0.9 + aSeed.w * 6.0), 5.0 + sin(turn) * wide * 0.8);
    return mix(aFrom, wheel, up);
  }
  void main() {
    float a = uT - aSeed.w * 2.2;
    float size = (0.75 + 0.85 * aSeed.z) * smoothstep(0.0, 0.35, a) * (1.0 - smoothstep(9.5, 13.0, uT));
    vec3 P = flight(max(a, 0.0));
    vec3 H = normalize(flight(max(a, 0.0) + 0.06) - P + vec3(0.0001));
    // Each turned about its own line of flight to be seen.
    vec3 V = normalize(cameraPosition - P);
    vec3 S = cross(H, V);
    float l = length(S);
    S = l > 0.12 ? S / l : normalize(cross(H, vec3(0.0, 1.0, 0.0)) + vec3(0.0001));
    vec3 U = cross(S, H);
    float beat = sin(uT * (10.0 + 3.0 * aSeed.y) + aSeed.x * 40.0);
    vec3 b = position;
    vec3 at = P + (S * b.x * (1.0 - 0.22 * abs(beat) * aWing) + H * b.z + U * aWing * beat * 0.24) * size;
    vShade = 0.82 + 0.18 * beat * aWing;
    gl_Position = size > 0.001 ? projectionMatrix * viewMatrix * vec4(at, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const BIRD_FRAGMENT = /* glsl */`
  varying float vShade;
  void main() {
    gl_FragColor = vec4(vec3(0.95, 0.94, 0.90) * vShade, 1.0);
    #include <colorspace_fragment>
  }
`;

// ── The motes ──
// The water the great one throws up as it breaks out and as it falls in; and
// the dust of the ground, gathered out of the grass into the two of them.
const SPLASH = 240, DUST = 460;
const MOTE_VERTEX = /* glsl */`
  attribute vec4 aWay;     // which way it is thrown, and its size; or, of the dust, the place in him it comes to
  attribute vec3 aKind;    // 0 out, 1 in, 2 dust; and its own two numbers
  uniform float uT;
  uniform vec3 uTimes;     // when each of the three begins
  uniform float uScale;
  varying vec4 vCol;
  void main() {
    float born = aKind.x < 0.5 ? uTimes.x : aKind.x < 1.5 ? uTimes.y : uTimes.z;
    float a = uT - born - aKind.y * (aKind.x < 1.5 ? 0.35 : 0.7);
    vec3 P;
    float see;
    if (aKind.x < 1.5) {
      P = position + aWay.xyz * a - vec3(0.0, 4.9 * a * a, 0.0);
      see = step(0.0, a) * (1.0 - smoothstep(1.0, 1.9, a)) * step(-1.0, P.y);
      vCol = vec4(0.90, 0.96, 0.98, 0.85 * see);
    } else {
      // Round and in: wide and low at first, and at the last where it belongs.
      float k = clamp(a / 1.75, 0.0, 1.0);
      float in_ = k * k * (3.0 - 2.0 * k);
      float turn = aKind.z * 6.2832 + 3.4 * in_;
      float wide = (1.2 + 4.4 * aKind.y) * (1.0 - in_);
      P = mix(vec3(position.x, position.y + 0.1, position.z), position + aWay.xyz, in_);
      P += vec3(cos(turn) * wide, 0.9 * sin(3.14159 * k) * aKind.y, sin(turn) * wide);
      see = smoothstep(0.0, 0.2, a) * (1.0 - smoothstep(1.9, 2.9, a));
      vCol = vec4(1.0, 0.80 - 0.1 * aKind.y, 0.42, see);
    }
    vec4 mv = viewMatrix * vec4(P, 1.0);
    gl_Position = see > 0.003 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = see > 0.003 ? clamp(uScale * aWay.w / max(-mv.z, 0.5), 1.0, 60.0) : 0.0;
  }
`;
const MOTE_FRAGMENT = /* glsl */`
  varying vec4 vCol;
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    float a = vCol.a * smoothstep(1.0, 0.25, d);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vCol.rgb, a);
    #include <colorspace_fragment>
  }
`;

// The great one's leap (1:21): up out of the river beyond the sacred trees,
// over, and in again nearer this way.
const LEAP_OUT = -17, LEAP_IN = 5, LEAP_HIGH = 7.5;
const WHALE = 2.3;                 // how much greater than the one that leaps the parted road
function leapAt(s, out) {
  const x = lerp(LEAP_OUT, LEAP_IN, s), q = 2 * s - 1;
  return out.set(x, -2.6 + (LEAP_HIGH + 2.6) * (1 - q * q), riverZ(x));
}

// ── The corner stone ──
// "Whereupon are the foundations thereof fastened? or who laid the corner
// stone thereof" (Job 38:6): a great squared stone where two courses meet,
// each a stone or two long and no more, and gold along its edge, the line
// that was stretched upon it (38:5).
function stoneGeometry() {
  const PALE = new THREE.Color(0xDAD3C4), WORN = new THREE.Color(0xC2BAA9), DEEP = new THREE.Color(0xA9A294), GOLD = new THREE.Color(0xE2B04A);
  const parts = [];
  // A hewn block: its corners a little cut off, no two sides quite alike.
  const block = (w, h, d, x, y, z, turn, color) => {
    const c = 0.045;
    const g = new THREE.CylinderGeometry(1, 1.03, 1, 8, 1).toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
      if (Math.hypot(px, pz) < 1e-6) { p.setXYZ(i, 0, py * h, 0); continue; }
      // The eight round it, sent to the eight points of a square with its corners cut.
      const k = Math.round(Math.atan2(pz, px) / (Math.PI / 4) - 0.001);
      const a = ((k % 8) + 8) % 8;
      const side = [[1, -1], [1, 1], [1, 1], [-1, 1], [-1, 1], [-1, -1], [-1, -1], [1, -1]][a];
      const cutX = a % 4 === 1 || a % 4 === 2 ? c : 0, cutZ = cutX ? 0 : c;
      const low = py < 0 ? 1.03 : 1;
      p.setXYZ(i, side[0] * (w / 2 - cutX) * low, py * h, side[1] * (d / 2 - cutZ) * low);
    }
    g.rotateY(turn).translate(x, y + h / 2, z);
    parts.push({ geo: g, color });
  };
  const bar = (w, h, d, x, y, z) => parts.push({ geo: new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z), color: GOLD });
  block(1.5, 0.3, 1.34, 0, -0.12, 0, 0, DEEP);
  block(1.26, 0.78, 1.1, 0, 0.14, 0, 0, PALE);
  // The two courses going out from it, at right angles.
  block(1.0, 0.42, 0.72, 1.2, -0.08, 0.16, 0.02, WORN);
  block(0.62, 0.3, 0.64, 2.06, -0.14, 0.2, -0.05, DEEP);
  block(0.72, 0.4, 0.96, -0.24, -0.08, -1.1, 0.03, WORN);
  block(0.62, 0.26, 0.58, -0.2, -0.14, -1.92, 0.09, DEEP);
  // The line along its upper edge…
  const top = 0.925;
  bar(1.2, 0.03, 0.04, 0, top, 0.46);
  bar(1.2, 0.03, 0.04, 0, top, -0.46);
  bar(0.04, 0.03, 0.96, 0.54, top, 0);
  bar(0.04, 0.03, 0.96, -0.54, top, 0);
  // …and on its top a star of eight points, for the morning stars (38:7).
  for (let i = 0; i < 4; i++) {
    const long = i % 2 ? 0.3 : 0.52;
    parts.push({ geo: new THREE.CylinderGeometry(1, 1, 0.03, 4, 1).toNonIndexed().scale(long / 2 * 1.4, 1, 0.045).rotateY(i * Math.PI / 4).translate(0, top, 0), color: GOLD });
  }
  const geo = mergeColored(parts);
  for (const p of parts) p.geo.dispose();
  return geo;
}

export function createBeginning(scene) {
  const rng = mulberry32(20260875);

  const y = heightAt(STONE.x, STONE.z);
  const gold = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xC98A2A, emissiveIntensity: 0.25 });
  // (Only the gold gives light, as on the psaltery, whose drawing this shares.)
  gold.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= clamp((vColor.r - vColor.b) * 2.4 - 0.35, 0.0, 1.0);');
  };
  gold.customProgramCacheKey = () => 'psaltery';
  const stone = new THREE.Mesh(stoneGeometry(), gold);
  stone.position.set(STONE.x, y, STONE.z);
  stone.rotation.y = STAND.facing + Math.PI * 0.78;     // its corner toward him, a course going off to either side
  stone.updateMatrix();
  stone.matrixAutoUpdate = false;
  scene.add(stone);

  // ── What is drawn only while it is shown ──
  const u = {
    uLight: { value: 0 }, uOpen: { value: 0 }, uTime: { value: 0 }, uSea: { value: 0.1 }, uShore: { value: -99 },
    uHorizon: { value: new THREE.Color(0.8, 0.85, 0.75) }, uHeight: { value: new THREE.Color(0x66ACE8) },
    uT: { value: -1 }, uTimes: { value: new THREE.Vector3(AT.whale + 0.28, AT.splash - 0.28, AT.dust) }, uScale: { value: 700 },
  };
  const mat = (vertexShader, fragmentShader, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, ...o });
  const drawn = [];
  const add = (thing, order) => {
    thing.renderOrder = order;
    thing.frustumCulled = false;
    thing.visible = false;
    // Made ready a little after the garden opens, not while a visitor waits
    // at the gate (main.js, readyLater).
    thing.userData.later = true;
    scene.add(thing);
    drawn.push(thing);
    return thing;
  };

  const first = add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20),
    mat(SKY_VERTEX, SKY_FRAGMENT, { transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide })), -8);
  // (Drawn straight after the garden's own sky and before everything else,
  // though it can be seen through: three.js would leave it to the last.)
  first.material.transparent = false;
  first.material.blending = THREE.CustomBlending;
  first.material.blendSrc = THREE.SrcAlphaFactor;
  first.material.blendDst = THREE.OneMinusSrcAlphaFactor;

  const deepGeo = new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2);
  const deep = add(new THREE.Mesh(deepGeo, mat(DEEP_VERTEX, DEEP_FRAGMENT)), -4);

  const whale = add(new THREE.Mesh(greatGeometry().scale(WHALE, WHALE, WHALE),
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x16262E })), 0);
  whale.rotation.order = 'YXZ';

  const birdGeo = new THREE.InstancedBufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0.42, -0.08, 0, -0.34, 0.08, 0, -0.34,
    0, 0, 0.16, -0.78, 0, -0.12, 0, 0, -0.15,
    0, 0, 0.16, 0, 0, -0.15, 0.78, 0, -0.12,
  ], 3));
  birdGeo.setAttribute('aWing', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 1], 1));
  {
    const from = new Float32Array(BIRDS * 3), seed = new Float32Array(BIRDS * 4);
    for (let i = 0; i < BIRDS; i++) {
      const x = -30 + rng() * 46;
      from.set([x, -0.4, riverZ(x) + (rng() - 0.5) * 3], i * 3);
      seed.set([rng(), rng(), rng(), rng()], i * 4);
    }
    birdGeo.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 3));
    birdGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    birdGeo.instanceCount = BIRDS;
  }
  // (Its own clock, from the first of them rising.)
  const birdU = { uT: { value: 0 } };
  const birds = add(new THREE.Mesh(birdGeo, new THREE.ShaderMaterial({
    uniforms: birdU, vertexShader: BIRD_VERTEX, fragmentShader: BIRD_FRAGMENT, side: THREE.DoubleSide,
  })), 1);

  const moteGeo = new THREE.BufferGeometry();
  {
    const at = [], way = [], kind = [];
    const p = new THREE.Vector3();
    for (let i = 0; i < SPLASH; i++) {
      const falls = i % 2;
      leapAt(falls ? 0.9 : 0.1, p);
      const a = rng() * Math.PI * 2, out = 0.6 + rng() * 3.6;
      at.push(p.x + Math.cos(a) * rng() * 1.8, -0.5, p.z + Math.sin(a) * rng() * 1.4);
      way.push(Math.cos(a) * out, 3.5 + rng() * 6.5, Math.sin(a) * out, 0.16 + rng() * 0.36);
      kind.push(falls, rng(), rng());
    }
    // The dust: two of every three to him, the third to her beside him.
    for (let i = 0; i < DUST; i++) {
      const her = i % 3 === 2;
      const q = her ? BESIDE : STAND;
      const a = rng() * Math.PI * 2, r = 0.26 * Math.sqrt(rng());
      at.push(q.x, heightAt(q.x, q.z), q.z);
      way.push(Math.cos(a) * r, 0.08 + rng() * 1.66, Math.sin(a) * r, 0.05 + rng() * 0.09);
      kind.push(2, rng(), rng());
    }
    moteGeo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    moteGeo.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 4));
    moteGeo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 3));
  }
  const motes = add(new THREE.Points(moteGeo, mat(MOTE_VERTEX, MOTE_FRAGMENT, { transparent: true, depthWrite: false })), 5);

  // ── The garden's own things, each with the day it comes on ──
  // Given once, when the garden is whole (`cast`): `sky` the sky's own
  // parts; `beasts`, `fowl`, `people`, `last` what is no part of those days,
  // `never` what is not to be seen in any of them; and everything else with drawing code of its own, which cannot
  // rise with the ground, comes when the ground has risen.
  let sky = null;
  let untaught = null;             // what rising.js needs told, until it has been
  const from = [];                 // { o, at }: `o` is not seen before `at`
  function cast(parts) {
    sky = parts.sky;
    untaught = { ground: parts.ground, beasts: parts.beasts,
      not: [sky.dome, sky.celestial, sky.clouds, sky.rain, ...sky.bodies, ...parts.people, ...parts.last] };
    const named = new Set([sky.dome, sky.celestial, sky.clouds, sky.rain, ...sky.shades, ...sky.bodies, ...drawn]);
    // (A lamp is never put out of sight: with one fewer of them, every shape's
    // drawing code would have to be made ready afresh.)
    const put = (list, at) => { for (const o of list) { if (o && !o.isLight && !named.has(o)) { named.add(o); from.push({ o, at }); } } };
    for (const o of [...sky.bodies, ...sky.shades]) from.push({ o, at: AT.lights });
    from.push({ o: sky.celestial, at: AT.lights }, { o: sky.clouds, at: AT.firmament }, { o: sky.rain, at: Infinity });
    // (Nor any bow or lightning of a shower that had only just gone by.)
    put(parts.never, Infinity);
    put(parts.beasts, AT.beasts);
    put(parts.fowl, AT.fowl + 1);
    put(parts.people, AT.man);
    put(parts.last, AT.good);
    put(scene.children.filter((o) => {
      let own = false;
      o.traverse((c) => { if (c.isSprite || (c.material && c.material.isShaderMaterial)) own = true; });
      return own;
    }), AT.grown);
  }

  // ── The moment `T` seconds into it ──
  // Dresses the garden for one frame's drawing and gives back what undresses
  // it again, so that nothing the garden's own modules keep is ever changed.
  const pearl = new THREE.Color(0.92, 0.74, 0.50);
  const _q = new THREE.Quaternion(), _was = new THREE.Quaternion(), _p = new THREE.Vector3(), _p2 = new THREE.Vector3();
  const unseen = [];
  let count = 0;
  function undress() {
    for (const o of unseen) o.visible = true;
    unseen.length = 0;
    for (const o of drawn) o.visible = false;
    sky.clouds.position.y = 0;
    sky.celestial.quaternion.copy(_was);
    sky.sunGlow.scale.setScalar(120);
    rising[0] = 0;
  }
  const ease = (a, b, T) => smoothstep(a, b, T);
  function dress(T, time, camera, px, calm) {
    // The first time, the garden's shapes learn to rise: a pause, under the
    // veil, and all of them drawn in that one unseen frame, so that none makes
    // another when its own day comes.
    const learning = !!untaught;
    if (learning) { teach(scene, untaught); untaught = null; }
    const light = ease(AT.light, AT.light + 3.0, T);
    const open = ease(AT.firmament, AT.open, T);
    if (!learning) for (const { o, at } of from) if (T < at && o.visible) { o.visible = false; unseen.push(o); }

    // The rings. The ground's goes out slowly at first, then runs.
    const out = (a, b, pow) => 150 * Math.pow(clamp((T - a) / (b - a), 0, 1), pow);
    rising[0] = T < AT.walking ? 1 : 0;
    rising[1] = out(AT.land, AT.landed, 1.7);
    rising[2] = out(AT.grass, AT.grown, 1.55);
    rising[3] = out(AT.beasts, AT.walking, 1.4);

    u.uTime.value = time;
    u.uLight.value = light;
    u.uOpen.value = open;
    u.uT.value = T;
    u.uScale.value = px / (2 * Math.tan(camera.fov * Math.PI / 360));
    u.uHorizon.value.copy(scene.fog.color);
    first.visible = open < 0.999;
    // "Let the waters under the heaven be gathered together unto one place":
    // as the land comes up the sea goes down from it, and is gone.
    u.uSea.value = 0.12 - 6 * ease(AT.land + 2.6, AT.landed + 0.6, T);
    u.uShore.value = rising[1] - GROUND_SLOPE * 0.7;
    deep.visible = T < AT.landed + 0.6;

    // The garden's lamps are out until the light comes.
    sky.greatLight.intensity *= light;
    sky.hemi.intensity *= light;
    scene.fog.color.lerpColors(_dark, pearl, light * light * light).lerp(u.uHorizon.value, open);
    // "And divided the waters which were under the firmament from the waters
    // which were above the firmament": the clouds go up off the sea.
    sky.clouds.position.y = -96 * (1 - ease(AT.firmament + 0.3, AT.open + 0.8, T));
    // The sun, as it kindles; and the stars, wheeling through that one night.
    _was.copy(sky.celestial.quaternion);
    if (!calm && T > AT.lights) sky.celestial.quaternion.premultiply(_q.setFromAxisAngle(sky.pole, -0.16 * Math.max(0, T - AT.evening)));
    sky.sunGlow.scale.setScalar(120 * (1 + (calm ? 0.6 : 2.2) * Math.exp(-Math.max(0, T - AT.lights) * 2.2)));

    const s = (T - AT.whale) / (AT.splash - AT.whale);
    whale.visible = s > 0 && s < 1;
    if (whale.visible) {
      leapAt(s, whale.position);
      leapAt(s - 0.02, _p); leapAt(s + 0.02, _p2);
      _p2.sub(_p);
      whale.rotation.set(-Math.atan2(_p2.y, Math.hypot(_p2.x, _p2.z)), Math.atan2(_p2.x, _p2.z), 0.7 * Math.sin(s * Math.PI));
    }
    birdU.uT.value = T - AT.fowl;
    birds.visible = birdU.uT.value > 0 && birdU.uT.value < 13;
    motes.visible = (T > AT.whale && T < AT.splash + 2.4) || (T > AT.dust && T < AT.dust + 3.8);
    count = drawn.reduce((n, o) => n + (o.visible ? 1 : 0), 0);
    return undress;
  }
  const _dark = new THREE.Color(0.0035, 0.005, 0.011);

  // Each frame, whatever is going on: the gold on the stone, brighter by
  // night and as he comes near.
  let near = 0;
  function update(dt, off, night, time) {
    near += ((off < 9 ? 1 - off / 9 : 0) - near) * (1 - Math.exp(-3 * dt));
    gold.emissiveIntensity = 0.25 + 0.35 * night + 0.5 * near * (0.8 + 0.2 * Math.sin(time * 1.9));
  }

  return {
    cast, dress, update,
    solid: { x: STONE.x, z: STONE.z, r: 1.1 },
    spot: { pos: new THREE.Vector3(STONE.x, y + 0.9, STONE.z), name: 'Even pinnatah', label: 'the corner stone thereof', kind: 'cornerstone' },
    // How many draw calls beyond the stone's the last moment shown had.
    get count() { return count; },
  };
}
