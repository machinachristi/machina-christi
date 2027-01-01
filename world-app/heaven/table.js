// "Thou preparest a table before me" (Psalm 23:5): the table itself, and all
// that stands on it (v54; feast.js keeps the time of it).
//
// A little table always stands a few strides before the head of the ladder,
// set for one: a stool, a white cloth, a lamp, a loaf and a golden cup. When
// he sits down the cloth runs out from it, off a bolt rolling on ahead, up
// the middle of heaven to the front of the multitude, and as it comes to each
// place lamps of gold spring up on it, and bread, and bowls of fruit, and
// clusters of grapes, and a cup for everyone who is coming: "a feast of fat
// things, a feast of wines on the lees well refined" (Isaiah 25:6).
//
// And when his cup runs over, the gold of it goes up the middle of the cloth
// like a river, and everything it passes flares.
//
// Where a thing stands along the table is all its shader needs to know: how
// far the cloth has come (uFront), how far the gold has run (uPour), and the
// few joys running along it (uJoy) are the same numbers for the cloth, the
// lamps, the banners (banners.js) and the guests (guests.js), so that one
// wave goes through them all together. Four draws while only his own place
// stands, and five once it is laid (six while the bolt of cloth is rolling).
// Its own seeded stream (20260876), drawn at build time.

import * as THREE from 'three';
import { mulberry32, clamp } from '../util.js';
import { TABLE, HIS_PLACE } from './layout.js';

export const LENGTH = TABLE.to - TABLE.from;
export const JOYS = 4;             // joys running along the table at once, oldest let go first
export const JOY_SPEED = 24;       // metres a second each runs
const JOY_WIDTH = 2.4;             // …and how wide it is

// One length of table, set over and over up it, every other one turned about.
const BAY = 3.13;
const BAYS = Math.floor((LENGTH - TABLE.set) / BAY);

// The numbers the whole feast shares, and what each shader makes of them.
export function feastUniforms() {
  return {
    uTime: { value: 0 },
    uFront: { value: TABLE.set },  // metres of the cloth laid
    uPour: { value: -50 },         // metres the gold from his cup has run
    uGold: { value: 0 },           // how much of that gold is to be seen, 0..1
    uJoy: { value: new Float32Array(JOYS).fill(-1e6) },   // when each joy set out
    uFill: { value: 0 },           // how full his cup is, 0..1, and past 1 running over
  };
}

// For a vertex or a fragment shader: `along(z)` how far along the table a
// place stands; `joy(s)` how brightly the joy stands there now.
export const FEAST_GLSL = /* glsl */ `
  uniform float uTime;
  uniform float uFront;
  uniform float uPour;
  uniform float uGold;
  uniform float uJoy[${JOYS}];
  float along(float z) { return z - (${TABLE.from.toFixed(2)}); }
  float joy(float s) {
    float j = 0.0;
    for (int i = 0; i < ${JOYS}; i++) {
      float age = uTime - uJoy[i];
      if (age < 0.0 || age > ${(LENGTH / JOY_SPEED + 0.6).toFixed(2)}) continue;
      float d = (s - age * ${JOY_SPEED.toFixed(1)}) / ${JOY_WIDTH.toFixed(2)};
      j += exp(-d * d);
    }
    float d = (s - uPour) / 2.1;
    j += 1.15 * exp(-d * d) * uGold;
    return min(j, 1.5);
  }
  // A thing comes up as the cloth reaches it: 0 not yet, 1 there, and a
  // little past it on the way.
  float come(float s, float over) {
    float k = clamp((uFront - s) / over, 0.0, 1.0);
    float r = k - 1.0;
    return 1.0 + 2.4 * r * r * r + 1.4 * r * r;
  }
`;

const LINEN = 0xFFFBF2;
const GOLD = new THREE.Color(0xE9B949);
const GOLD_DEEP = new THREE.Color(0xC98F2B);
const BREAD = new THREE.Color(0xCB8A45);
const BREAD_PALE = new THREE.Color(0xE9C58C);
const LEAF = new THREE.Color(0x6FA84E);
const LEAF_PALE = new THREE.Color(0x9CCB68);
const FRUITS = [0xD8433F, 0x8A3F7C, 0xF08A35, 0xF2C445, 0x86B94A, 0xC2355A].map(c => new THREE.Color(c));
const GRAPES = [new THREE.Color(0x6D3A86), new THREE.Color(0x9CBF4E)];
const CUSHION = new THREE.Color(0xB83A4E);

// Gather parts (each a non-indexed geometry, its colour, the place it stands
// on, and how like gold it shines) into one geometry for the shader below.
function gather(parts) {
  let n = 0;
  for (const p of parts) n += p.geo.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const base = new Float32Array(n * 3), shine = new Float32Array(n);
  let v = 0;
  for (const { geo, color, at, gold = 0 } of parts) {
    const c = geo.attributes.position.count;
    geo.computeVertexNormals();
    pos.set(geo.attributes.position.array, v * 3);
    nor.set(geo.attributes.normal.array, v * 3);
    for (let i = 0; i < c; i++) {
      col.set([color.r, color.g, color.b], (v + i) * 3);
      base.set(at, (v + i) * 3);
      shine[v + i] = gold;
    }
    v += c;
    geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  out.setAttribute('aBase', new THREE.BufferAttribute(base, 3));
  out.setAttribute('aGold', new THREE.BufferAttribute(shine, 1));
  return out;
}

// A turned piece (cup, bowl, lampstand): its outline [radius, height]…
function turned(outline, sides) {
  const g = new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  // (Its own smooth normals are let go: everything here is cut in facets.)
  return g.toNonIndexed();
}
const ball = (r, d = 0) => {
  const g = new THREE.IcosahedronGeometry(r, d);
  return g.index ? g.toNonIndexed() : g;
};

// A lampstand of gold: a foot, a stem, and a bough to either side, each
// bearing a little bowl for its flame. Where the three flames burn is kept in
// `flames`, for the lights below.
const FLAME_Y = [0.66, 0.5, 0.5];
const FLAME_X = [0, -0.23, 0.23];
function lampstand(parts, x, z, turn = 0) {
  const at = [x, TABLE.top, z];
  const put = g => g.rotateY(turn).translate(x, TABLE.top, z);
  parts.push({ geo: put(turned([[0.13, 0], [0.12, 0.03], [0.03, 0.07], [0.022, 0.3], [0.045, 0.34], [0.02, 0.38], [0.02, 0.56], [0.065, 0.62], [0.05, 0.63]], 6)), color: GOLD, at, gold: 1 });
  for (const side of [-1, 1]) {
    const bough = new THREE.TorusGeometry(0.155, 0.014, 3, 6, Math.PI / 2).toNonIndexed();
    // A quarter ring hanging out from the stem and curving up to its bowl.
    bough.rotateZ(-Math.PI / 2).translate(0.075, 0.455, 0);
    if (side < 0) bough.scale(-1, 1, 1);
    // (Mirrored, its faces are wound the other way about: set right.)
    if (side < 0) flip(bough);
    parts.push({ geo: put(bough), color: GOLD_DEEP, at, gold: 1 });
    parts.push({ geo: put(turned([[0.012, 0.44], [0.05, 0.47], [0.04, 0.475]], 5).translate(side * 0.23, 0, 0)), color: GOLD, at, gold: 1 });
  }
}
function flip(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 3) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
    p.setXYZ(i + 1, x, y, z);
  }
  return geo;
}

function cup(parts, x, z, size, sides) {
  const o = [[0.052, 0], [0.013, 0.03], [0.014, 0.075], [0.052, 0.108], [0.06, 0.155], [0.028, 0.12]];
  parts.push({
    geo: turned(o.map(([r, y]) => [r * size, y * size]), sides).translate(x, TABLE.top, z),
    color: GOLD, at: [x, TABLE.top, z], gold: 1,
  });
}

function loaf(parts, x, z, r, turn) {
  const at = [x, TABLE.top, z];
  const g = new THREE.SphereGeometry(r, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
  parts.push({ geo: g.scale(1.25, 0.72, 0.95).rotateY(turn).translate(x, TABLE.top + 0.01, z), color: BREAD, at });
  // Two cuts across the crust, showing the crumb.
  for (const d of [-0.34, 0.3]) {
    const cut = new THREE.BoxGeometry(r * 0.2, r * 0.12, r * 1.05).toNonIndexed();
    parts.push({ geo: cut.translate(d * r * 1.25, r * 0.66, 0).rotateY(turn).translate(x, TABLE.top + 0.01, z), color: BREAD_PALE, at });
  }
}

function grapes(parts, x, z, color, rng) {
  const at = [x, TABLE.top, z];
  const rows = [[0, 0.15], [-0.055, 0.1], [0.055, 0.09], [-0.03, 0.03], [0.035, 0.025], [0, -0.045]];
  for (const [dx, dz] of rows) {
    parts.push({ geo: ball(0.045).rotateY(rng() * 3).translate(x + dx, TABLE.top + 0.04 + rng() * 0.035, z + dz), color, at });
  }
  leaf(parts, x + 0.07, z + 0.2, 0.15, rng() * 6, at, LEAF);
}

function leaf(parts, x, z, size, turn, at, color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, -0.5, -0.3, 0.1, 0, 0, 0.02, 0.5, 0, 0, -0.5, 0, 0.02, 0.5, 0.3, 0.1, 0,
  ], 3));
  parts.push({ geo: g.scale(size, size, size).rotateY(turn).translate(x, TABLE.top + 0.02, z), color, at });
}

// One bay of the long table: a lampstand, a bowl heaped with fruit, loaves,
// grapes, and cups along both its edges where its guests will sit.
export const CUPS_A_SIDE = 4;
function bayGeometry(rng) {
  const parts = [];
  lampstand(parts, 0, 0.4);
  // The bowl, and the fruit in it.
  const at = [0, TABLE.top, 1.9];
  parts.push({ geo: turned([[0.1, 0], [0.05, 0.04], [0.2, 0.13], [0.25, 0.17], [0.19, 0.15]], 7).translate(0, TABLE.top, 1.9), color: GOLD, at, gold: 1 });
  const heap = [[0.12, 0.2, 0], [-0.1, 0.2, 0.09], [-0.04, 0.21, -0.12], [0.02, 0.3, 0.02]];
  heap.forEach(([x, y, z], i) => parts.push({ geo: ball(0.085).rotateY(i).translate(x, TABLE.top + y, 1.9 + z), color: FRUITS[i], at }));
  loaf(parts, -0.1, 1.12, 0.17, 0.5);
  loaf(parts, 0.12, 2.72, 0.17, -0.4);
  grapes(parts, 0.42, 1.2, GRAPES[0], rng);
  grapes(parts, -0.42, 2.45, GRAPES[1], rng);
  for (const [x, z, r] of [[-0.3, 0.62, 0.4], [0.3, 0.16, 2.2], [0.34, 2.06, 1.1], [-0.33, 1.7, 2.7]]) {
    leaf(parts, x, z, 0.2, r, [x, TABLE.top, z], LEAF_PALE);
  }
  for (let i = 0; i < CUPS_A_SIDE; i++) {
    const z = (i + 0.5) * BAY / CUPS_A_SIDE;
    cup(parts, -0.78, z, 1, 5);
    cup(parts, 0.78, z, 1, 5);
  }
  return gather(parts);
}

// His own place: the stool, the lamp, a loaf, and the cup that will run over.
export const HIS_CUP = { x: 0.5, z: TABLE.from + 0.5, size: 2.5, rim: 0.375 };
function placeGeometry() {
  const parts = [];
  const floor = [HIS_PLACE.x, 0, HIS_PLACE.z];
  parts.push({ geo: turned([[0.2, 0], [0.2, 0.03], [0.07, 0.08], [0.06, 0.3], [0.21, 0.38], [0.22, 0.42]], 10).translate(HIS_PLACE.x, 0, HIS_PLACE.z), color: GOLD, at: floor, gold: 1 });
  parts.push({ geo: turned([[0.235, 0.41], [0.25, 0.45], [0.21, 0.5], [0.001, 0.51]], 10).translate(HIS_PLACE.x, 0, HIS_PLACE.z), color: CUSHION, at: floor });
  lampstand(parts, -0.52, TABLE.from + 0.62);
  loaf(parts, -0.16, TABLE.from + 0.92, 0.17, 0.4);
  leaf(parts, 0.16, TABLE.from + 0.86, 0.24, 1.9, [0, TABLE.top, 0], LEAF);
  leaf(parts, 0.22, TABLE.from + 1.02, 0.2, 0.7, [0, TABLE.top, 0], LEAF_PALE);
  return gather(parts);
}

// Everything that stands on the cloth, in one shader: lit evenly from all
// round as all heaven is, the gold catching the light of it.
function thingsMaterial(u, { set = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...u },
    fog: true,
    defines: set ? { SET: 1 } : {},
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec3 aBase;
      attribute float aGold;
      #ifndef SET
      attribute vec3 aBay;       // where it begins, which way about it is, its seed
      #endif
      ${FEAST_GLSL}
      varying vec3 vColor;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying float vGold;
      varying float vJoy;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position, b = aBase, n = normal;
        vColor = aColor;
        vGold = aGold;
        #ifdef SET
          vJoy = joy(along(b.z));
        #else
          // Every other length of table is turned about, end for end.
          if (aBay.y < 0.0) {
            p.x = -p.x; b.x = -b.x; n.x = -n.x;
            p.z = ${BAY.toFixed(3)} - p.z; b.z = ${BAY.toFixed(3)} - b.z; n.z = -n.z;
          }
          p.z += aBay.x; b.z += aBay.x;
          float s = along(b.z);
          float k = come(s, 1.7);
          vJoy = joy(s);
          // It comes up out of the cloth, and leaps a little as the joy goes by.
          p = b + (p - b) * k;
          p.y += 0.045 * vJoy;
          // No two bowls alike: the fruit's colour goes round from one to the next.
          if (aGold < 0.5) vColor = mix(vColor, vColor.gbr, 0.28 * aBay.z);
        #endif
        vNormal = n;
        vWorld = p;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying float vGold;
      varying float vJoy;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(cameraPosition - vWorld);
        if (dot(n, v) < 0.0) n = -n;
        float lit = 0.74 + 0.26 * max(dot(n, normalize(vec3(0.2, 0.75, 0.6))), 0.0) + 0.1 * n.y;
        vec3 col = vColor * lit;
        // The gold gives back the sky: bright above, warm at its edge, and the
        // white of the glory where it lies between.
        vec3 r = reflect(-v, n);
        vec3 sky = mix(vec3(0.62, 0.36, 0.1), vec3(1.0, 0.86, 0.5), smoothstep(-0.5, 0.5, r.y));
        sky += vec3(1.0, 0.95, 0.8) * pow(max(dot(r, normalize(vec3(0.0, 0.45, 0.9))), 0.0), 12.0) * 0.9;
        col = mix(col, vColor * (0.45 + 0.4 * lit) + sky * 0.42, vGold);
        col += vec3(1.0, 0.8, 0.42) * vJoy * (0.16 + 0.3 * vGold);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// The cloth: a white linen, a runner of crimson up the middle of it bordered
// with gold, hanging to the glass on either side; and round its foot, on the
// glass, the soft gold of its lamps.
const HEM = 0.1;
const GLOW = 1.25;              // how far out on the glass the lamps' gold lies
function clothGeometry() {
  const H = TABLE.half, T = TABLE.top;
  // Across it, from one side to the other: x, y, the way it faces, and how far
  // from the middle along the cloth (past `half` it hangs).
  const drop = T - HEM;
  const profile = [
    [-(H + 0.07), HEM, -1, 0.06, -(H + drop)], [-(H + 0.02), T - 0.05, -1, 0.2, -(H + 0.05)], [-(H - 0.01), T, -0.5, 0.8, -H],
    [-0.5 * H, T, 0, 1, -0.5 * H], [0, T, 0, 1, 0], [0.5 * H, T, 0, 1, 0.5 * H],
    [H - 0.01, T, 0.5, 0.8, H], [H + 0.02, T - 0.05, 1, 0.2, H + 0.05], [H + 0.07, HEM, 1, 0.06, H + drop],
  ];
  const SEGS = 26;
  const pos = [], nor = [], at = [], index = [];
  const row = (pts, z, kind) => {
    const from = pos.length / 3;
    for (const [x, y, nx, ny, a] of pts) { pos.push(x, y, z); nor.push(nx, ny, 0); at.push(a, kind); }
    return from;
  };
  const sew = (pts, z0, z1, segs, kind, up) => {
    let was = row(pts, z0, kind);
    for (let i = 1; i <= segs; i++) {
      const now = row(pts, z0 + (z1 - z0) * i / segs, kind);
      for (let j = 0; j < pts.length - 1; j++) {
        const a = was + j, b = was + j + 1, c = now + j, d = now + j + 1;
        if (up) index.push(a, c, b, b, c, d);
      }
      was = now;
    }
  };
  // The gold on the glass first, under it all; then the cloth.
  for (const side of [-1, 1]) {
    const near = H + 0.02, far = H + GLOW;
    const pts = [[side * near, 0.028, 0, 1, 0], [side * far, 0.028, 0, 1, 1]];
    sew(side < 0 ? pts.reverse() : pts, TABLE.from, TABLE.to, 2, 2, true);
  }
  sew(profile, TABLE.from, TABLE.to, SEGS, 0, true);
  // The end before him, hanging short, so that his knees go under it.
  const from = pos.length / 3;
  for (const [x, y] of [[-H, 0.42], [H, 0.42], [-H, T], [H, T]]) {
    pos.push(x, y, TABLE.from); nor.push(0, 0, -1); at.push(H + (T - y), 1);
  }
  index.push(from, from + 2, from + 1, from + 1, from + 2, from + 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aCloth', new THREE.Float32BufferAttribute(at, 2));
  geo.setIndex(index);
  return geo;
}

function clothMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...u,
      uLinen: { value: new THREE.Color(LINEN) },
      uRunner: { value: new THREE.Color(0xA92C45) },
      uGoldCol: { value: new THREE.Color(0xDFA63A) },
    },
    fog: true,
    transparent: true,            // only for the gold on the glass: the cloth itself is whole
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec2 aCloth;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying vec2 vCloth;
      #include <fog_pars_vertex>
      void main() {
        vNormal = normal;
        vWorld = position;
        vCloth = aCloth;
        vec4 mvPosition = viewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      ${FEAST_GLSL}
      uniform float uFill;
      uniform vec3 uLinen;
      uniform vec3 uRunner;
      uniform vec3 uGoldCol;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying vec2 vCloth;
      #include <fog_pars_fragment>
      // A soft-edged band: 1 inside [a, b], its edges no finer than the picture.
      float band(float a, float b, float v) {
        float w = max(fwidth(v), 0.004);
        return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v));
      }
      void main() {
        float s = along(vWorld.z);
        if (s > uFront) discard;
        float glad = joy(s);
        if (vCloth.y > 1.5) {
          // The lamps' gold on the glass, brightest at the cloth's foot, in a
          // pool under each lamp; and a flood of it as the joy goes by.
          float pool = 0.62 + 0.38 * cos((vWorld.z - ${(TABLE.from + TABLE.set + 0.4).toFixed(2)}) * ${(Math.PI * 2 / BAY).toFixed(4)});
          float out1 = 1.0 - vCloth.x;
          float a = out1 * out1 * (0.3 * pool + 0.5 * glad) * smoothstep(0.0, 0.8, uFront - s) * smoothstep(-0.1, 0.7, s);
          gl_FragColor = vec4(vec3(1.0, 0.66, 0.2), clamp(a, 0.0, 0.85));
          #include <colorspace_fragment>
          return;
        }
        float a = abs(vCloth.x);
        float hangs = smoothstep(${TABLE.half.toFixed(2)}, ${(TABLE.half + 0.12).toFixed(2)}, a);
        vec3 col = uLinen;
        // Hanging, it falls in folds, a little in its own shade.
        float u = vCloth.y > 0.5 ? vWorld.x : vWorld.z;
        float fold = 0.5 + 0.5 * sin(u * 11.0 + 1.3 * sin(u * 2.7));
        col *= mix(1.0, 0.74 + 0.2 * fold, hangs);
        if (vCloth.y < 0.5) {
          // The runner, with a chain of gold lozenges worked along it.
          float runner = 1.0 - smoothstep(0.335, 0.345, a);
          vec3 cloth = uRunner * (0.95 + 0.1 * sin(vWorld.z * 90.0) * (1.0 - smoothstep(3.0, 12.0, distance(cameraPosition, vWorld))));
          float cell = abs(fract(vWorld.z / 0.62) - 0.5) * 0.62;
          float loz = cell * 0.8 + a;
          cloth = mix(cloth, uGoldCol, band(0.19, 0.215, loz) + band(-1.0, 0.045, loz));
          col = mix(col, cloth, runner);
          col = mix(col, uGoldCol, band(0.335, 0.375, a) + band(0.405, 0.418, a));
          // The gold running over from his cup, up the middle of it all: full
          // to the runner's edges behind its head, light playing along it.
          float wet = (1.0 - smoothstep(uPour - 0.5, uPour + 0.1, s)) * uGold;
          float edge = 0.33 + 0.035 * sin(vWorld.z * 4.1 - uTime * 5.0) + 0.02 * sin(vWorld.z * 9.7 + uTime * 3.1);
          wet *= 1.0 - smoothstep(edge - 0.05, edge, a);
          // (And round the foot of his cup, where it comes down.)
          vec2 cup = vec2(vCloth.x - ${HIS_CUP.x.toFixed(2)}, vWorld.z - (${HIS_CUP.z.toFixed(2)}));
          float pool = 0.36 * clamp(uFill - 1.0, 0.0, 1.0) * (1.0 + 0.06 * sin(atan(cup.y, cup.x + 1e-5) * 5.0 + uTime * 2.0));
          wet = max(wet, (1.0 - smoothstep(pool - 0.04, pool, length(cup))) * step(0.01, pool) * uGold);
          if (wet > 0.001) {
            float flow = sin(vWorld.z * 3.2 - uTime * 9.0 + sin(vCloth.x * 9.0 + uTime) * 1.2)
              + 0.6 * sin(vWorld.z * 7.9 - uTime * 14.0 + vCloth.x * 6.0);
            vec3 gold = mix(vec3(0.95, 0.5, 0.06), vec3(1.0, 0.86, 0.4), smoothstep(-0.9, 1.3, flow));
            gold = mix(gold, vec3(1.0, 0.98, 0.86), smoothstep(1.1, 1.6, flow) * 0.8);
            col = mix(col, gold, wet);
          }
        }
        // The hem, worked with gold.
        float foot = vCloth.y > 0.5 ? 0.42 : ${HEM.toFixed(2)};
        col = mix(col, uGoldCol, (band(foot + 0.05, foot + 0.1, vWorld.y) + band(foot - 1.0, foot + 0.02, vWorld.y)) * hangs);
        // Where it is being laid, its edge is light.
        float fresh = exp(-(uFront - s) * 1.6) * step(${(TABLE.set + 0.02).toFixed(2)}, uFront);
        col = mix(col, vec3(1.0, 0.9, 0.55), 0.8 * fresh);
        col += vec3(1.0, 0.82, 0.45) * glad * 0.1;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// The flames, and the sparks of gold that fly where the cloth is being laid
// and where the gold runs: one cloud of points, every one's place worked out
// from the same few numbers.
const SPARKS = 150;
function flameGeometry(rng) {
  const pos = [], kind = [];
  const flame = (x, y, z) => { pos.push(x, y, z); kind.push(0, rng(), 0.9 + rng() * 0.3, 0); };
  const at = (x0, z0, turn) => FLAME_X.forEach((dx, i) => flame(x0 + dx * turn, TABLE.top + FLAME_Y[i] + 0.05, z0));
  at(-0.52, TABLE.from + 0.62, 1);
  for (let i = 0; i < BAYS; i++) {
    const turn = i % 2 ? -1 : 1;
    at(0, bayAt(i) + (turn > 0 ? 0.4 : BAY - 0.4), turn);
  }
  const flames = kind.length / 4;
  for (let i = 0; i < SPARKS; i++) {
    pos.push((rng() * 2 - 1), rng(), rng());
    kind.push(i % 3 === 0 ? 2 : 1, rng(), 0.6 + rng() * 0.9, rng());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 4));
  return { geo, flames };
}
const bayAt = i => TABLE.from + TABLE.set + i * BAY;

function flameMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, uHalfH: { value: 400 }, uLaying: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aKind;      // 0 a flame, 1 a spark of the cloth or the gold, 2 of his cup; its seed; its size; its turn
      ${FEAST_GLSL}
      uniform float uHalfH;
      uniform float uLaying;
      uniform float uFill;
      varying float vAlpha;
      varying float vKind;
      varying float vHot;
      void main() {
        vec3 p = position;
        float size;
        vKind = aKind.x;
        vHot = 0.0;
        if (aKind.x < 0.5) {
          float s = along(p.z);
          float lit = s < ${TABLE.set.toFixed(2)} ? 1.0 : clamp((uFront - s - 0.8) / 1.6, 0.0, 1.0);
          float glad = joy(s);
          float flick = 0.9 + 0.1 * sin(uTime * 9.0 + aKind.y * 40.0) + 0.06 * sin(uTime * 23.0 + aKind.y * 90.0);
          // Each catches with a flare, and flares again as the joy goes by.
          float flare = lit * (1.0 - lit) * 4.0;
          size = 0.5 * aKind.z * lit * (flick + 0.9 * glad + 0.8 * flare);
          p.y += 0.05 * size + 0.09 * glad;
          vAlpha = lit;
          vHot = clamp(glad + flare, 0.0, 1.0);
        } else if (aKind.x < 1.5) {
          // Flung up where the cloth runs out, or where the gold's head runs.
          float pouring = step(0.5, uGold) * step(0.0, uPour) * step(uPour, ${LENGTH.toFixed(1)});
          float on = max(uLaying, pouring);
          float head = pouring > 0.5 ? uPour : uFront;
          float age = fract(uTime * (0.9 + 0.5 * aKind.y) + aKind.w);
          p = vec3(position.x * 0.95, ${TABLE.top.toFixed(2)} + 0.1 + (1.6 * age - 1.5 * age * age) * (0.6 + position.y),
            ${TABLE.from.toFixed(2)} + head - age * 3.4 * position.z);
          size = 0.15 * aKind.z * (1.0 - 0.5 * age);
          vAlpha = on * (1.0 - age) * smoothstep(0.0, 0.08, age);
        } else {
          // Welling up over the rim of his cup and falling about it.
          float age = fract(uTime * 0.85 + aKind.w);
          float way = aKind.y * 6.2831853;
          float over = smoothstep(1.0, 1.25, uFill);
          p = vec3(${HIS_CUP.x.toFixed(2)} + cos(way) * (0.12 + 0.3 * age), ${(TABLE.top + HIS_CUP.rim).toFixed(3)} + 1.0 * age - 2.0 * age * age * (0.7 + 0.3 * position.y),
            ${HIS_CUP.z.toFixed(2)} + sin(way) * (0.12 + 0.3 * age));
          size = 0.13 * aKind.z;
          vAlpha = over * (1.0 - age * age) * step(${TABLE.top.toFixed(2)}, p.y);
        }
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vAlpha *= smoothstep(0.35, 1.1, -mv.z);
        gl_PointSize = vAlpha > 0.004 ? clamp(size * projectionMatrix[1][1] * uHalfH / -mv.z, 1.5, 120.0) : 0.0;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vKind;
      varying float vHot;
      void main() {
        if (vAlpha < 0.004) discard;
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        vec3 col;
        float a;
        if (vKind < 0.5) {
          // A flame: a tongue of light standing in its own glow.
          float y = -q.y;
          float w = 0.17 * (1.0 - smoothstep(-0.3, 0.62, y)) * smoothstep(-0.5, -0.28, y) + 0.02;
          float tongue = (1.0 - smoothstep(w * 0.5, w, abs(q.x))) * smoothstep(-0.5, -0.38, y) * (1.0 - smoothstep(0.45, 0.66, y));
          float r2 = dot(q, q);
          float glow = exp(-r2 * 5.0) * (1.0 - smoothstep(0.7, 1.0, r2));
          col = mix(vec3(1.0, 0.6, 0.12), vec3(1.0, 0.95, 0.7), clamp(tongue * 1.2 + 0.25 * vHot, 0.0, 1.0));
          a = clamp(tongue + glow * (0.5 + 0.4 * vHot), 0.0, 1.0);
        } else {
          float r2 = dot(q, q);
          if (r2 > 1.0) discard;
          float star = max(0.0, 1.0 - 9.0 * abs(q.x * q.y)) * (1.0 - r2);
          a = clamp(exp(-r2 * 6.0) + 0.5 * star, 0.0, 1.0);
          col = mix(vec3(1.0, 0.62, 0.1), vec3(1.0, 0.95, 0.72), exp(-r2 * 12.0));
        }
        gl_FragColor = vec4(col, a * vAlpha);
        #include <colorspace_fragment>
      }`,
  });
}

// His cup, by itself, so that it can be lifted off the table: gold, and the
// light in it rising to the brim and running down over it (uFill).
export function cupMesh(u) {
  const o = [[0.058, 0], [0.05, 0.012], [0.015, 0.03], [0.02, 0.05], [0.013, 0.075], [0.046, 0.1], [0.062, 0.15], [0.057, 0.15], [0.03, 0.108]];
  const geo = new THREE.LatheGeometry(o.map(([r, y]) => new THREE.Vector2(r * HIS_CUP.size, y * HIS_CUP.size)), 14).toNonIndexed();
  geo.computeVertexNormals();
  const light = new THREE.CircleGeometry(0.056 * HIS_CUP.size, 14).rotateX(-Math.PI / 2).toNonIndexed();
  const n = geo.attributes.position.count, m = light.attributes.position.count;
  const pos = new Float32Array((n + m) * 3), nor = new Float32Array((n + m) * 3), lit = new Float32Array(n + m);
  pos.set(geo.attributes.position.array); pos.set(light.attributes.position.array, n * 3);
  nor.set(geo.attributes.normal.array); nor.set(light.attributes.normal.array, n * 3);
  lit.fill(1, n);
  const all = new THREE.BufferGeometry();
  all.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  all.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  all.setAttribute('aLight', new THREE.BufferAttribute(lit, 1));
  return new THREE.Mesh(all, new THREE.ShaderMaterial({
    uniforms: { uTime: u.uTime, uFill: u.uFill },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aLight;
      uniform float uFill;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying float vY;
      varying float vLight;
      void main() {
        vec3 p = position;
        float full = clamp(uFill, 0.0, 1.0);
        // The light in it, rising from the foot of the bowl to the brim.
        if (aLight > 0.5) {
          p.y = ${HIS_CUP.size.toFixed(1)} * mix(0.106, 0.149, full);
          p.xz *= mix(0.45, 1.0, full) * step(0.01, full);
        }
        vY = position.y / ${HIS_CUP.rim.toFixed(3)};
        vLight = aLight;
        vec4 w = modelMatrix * vec4(p, 1.0);
        vWorld = w.xyz;
        vNormal = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFill;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying float vY;
      varying float vLight;
      void main() {
        if (vLight > 0.5) {
          gl_FragColor = vec4(1.0, 0.93, 0.66, 1.0);
          #include <colorspace_fragment>
          return;
        }
        vec3 n = normalize(vNormal);
        vec3 v = normalize(cameraPosition - vWorld);
        if (dot(n, v) < 0.0) n = -n;
        vec3 r = reflect(-v, n);
        vec3 col = mix(vec3(0.5, 0.26, 0.05), vec3(0.96, 0.72, 0.28), smoothstep(-0.6, 0.6, r.y));
        col += vec3(1.0, 0.95, 0.8) * pow(max(dot(r, normalize(vec3(0.0, 0.45, 0.9))), 0.0), 14.0) * 0.8;
        // Running over, the light comes down its sides.
        float over = clamp(uFill - 1.0, 0.0, 1.0);
        float sheet = smoothstep(1.0 - 1.1 * over, 1.1 - 1.1 * over, vY) * over;
        float play = 0.5 + 0.5 * sin(vY * 16.0 + uTime * 10.0 + atan(n.z, n.x + 1e-4) * 3.0);
        col = mix(col, mix(vec3(0.98, 0.56, 0.08), vec3(1.0, 0.9, 0.58), play), 0.6 * sheet);
        col += vec3(1.0, 0.75, 0.3) * 0.08 * clamp(uFill, 0.0, 1.0);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
}

export function createTable(scene, u) {
  const rng = mulberry32(20260876);

  const cloth = new THREE.Mesh(clothGeometry(), clothMaterial(u));
  cloth.renderOrder = 0;
  cloth.frustumCulled = false;
  scene.add(cloth);

  const place = new THREE.Mesh(placeGeometry(), thingsMaterial(u, { set: true }));
  scene.add(place);

  const cupOnTable = cupMesh(u);
  cupOnTable.position.set(HIS_CUP.x, TABLE.top, HIS_CUP.z);
  scene.add(cupOnTable);

  const bay = bayGeometry(rng);
  const geo = new THREE.InstancedBufferGeometry();
  for (const name of Object.keys(bay.attributes)) geo.setAttribute(name, bay.attributes[name]);
  const at = new Float32Array(BAYS * 3);
  for (let i = 0; i < BAYS; i++) at.set([bayAt(i), i % 2 ? -1 : 1, rng()], i * 3);
  geo.setAttribute('aBay', new THREE.InstancedBufferAttribute(at, 3));
  geo.instanceCount = BAYS;
  const things = new THREE.Mesh(geo, thingsMaterial(u));
  things.frustumCulled = false;
  scene.add(things);

  const { geo: flameGeo, flames } = flameGeometry(rng);
  const lights = new THREE.Points(flameGeo, flameMaterial(u));
  lights.frustumCulled = false;
  lights.renderOrder = 4;
  const _buf = new THREE.Vector2();
  lights.onBeforeRender = (renderer) => { lights.material.uniforms.uHalfH.value = renderer.getDrawingBufferSize(_buf).y / 2; };
  scene.add(lights);

  // The bolt of cloth, rolling on ahead as it is laid.
  const bolt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, TABLE.half * 2 + 0.1, 12).rotateZ(Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: LINEN, emissive: 0xBFA98A, emissiveIntensity: 0.55, flatShading: true }),
  );
  scene.add(bolt);

  // front: metres of cloth laid; laying: whether it is running out (or being
  // taken up) just now.
  let was = TABLE.set;
  function update(front, laying) {
    const long = front > TABLE.set + 0.01;
    things.visible = long;
    // (Only as many lengths of it as the cloth has come to are drawn.)
    geo.instanceCount = clamp(Math.ceil((front - TABLE.set) / BAY), 1, BAYS);
    lights.material.uniforms.uLaying.value = laying && long ? 1 : 0;
    bolt.visible = laying && long && front < LENGTH - 0.05;
    if (bolt.visible) {
      bolt.position.set(0, TABLE.top + 0.15, TABLE.from + front + 0.1);
      bolt.rotation.x += (front - was) / 0.17;
    }
    was = front;
  }

  return {
    update,
    cup: cupOnTable,
    flames,
    bays: BAYS,
    // Where each lamp stands along the table, for the harp as it kindles.
    lamps: Array.from({ length: BAYS }, (_, i) => bayAt(i) + (i % 2 ? BAY - 0.4 : 0.4) - TABLE.from),
    // …and each guest's place along either side, a cup to each.
    places: Array.from({ length: BAYS * CUPS_A_SIDE }, (_, i) => TABLE.set + (i + 0.5) * BAY / CUPS_A_SIDE),
    get drawn() { return 4 + (things.visible ? 1 : 0) + (bolt.visible ? 1 : 0); },
  };
}
