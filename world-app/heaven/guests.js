// "And they shall come from the east, and from the west, and from the north,
// and from the south, and shall sit down in the kingdom of God" (Luke 13:29).
//
// v54: when the table is laid (table.js), its guests come. From all twelve
// gates of the city at once, lights rise and stream in over the glass and the
// heads of the saints, each to its own place, and as each sits down it is seen
// to be someone: a man or a woman of one of the nations, in a robe of bright
// colour, drawn as simply as he is himself and with no face — "a great
// multitude … of all nations, and kindreds, and people, and tongues"
// (Revelation 7:9). None of them is anyone in particular, and none is ever
// veiled or crowned. As the joy goes along the table each one rises to it. When he gets up from the
// table they go up as lights again, home to the multitude round the glory.
//
// One draw call, a quad for each, drawn from the far end to the near (as he
// always looks up the table, those behind are painted first). Where each one
// is on its way is worked out on the graphics chip from the moment they were
// called. Its own seeded stream (20260877), drawn at build time.

import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { TABLE, LEAVES_AT, GLORY } from './layout.js';
import { FEAST_GLSL, LENGTH } from './table.js';

const FLIGHT = 3.3;            // seconds each is on its way
const SPREAD = 3.4;            // the last sets out this long after the first
export const GATHERED = FLIGHT + SPREAD + 0.5;
export const GO_HOME = 2.2;    // seconds to go up again

// The robes: colours of the nations, as light.
const ROBES = [0xE89A2C, 0xE2654F, 0xDB4F80, 0x9F6BD8, 0x5D80E0, 0x36A5C8, 0x3FB083, 0x84B83E, 0xEDB934, 0xEC7D35];

// Their heads and their hair, of every nation; and whether it is long.
const PEOPLE = [
  [0x5B3A26, 0x1E1712, 0], [0x7A4E33, 0x1E1712, 1], [0x9A6743, 0x241A14, 0], [0xB98258, 0x2E2018, 1],
  [0xC99670, 0x3A2A1C, 0], [0xD9AE87, 0x1F1A18, 1], [0xE6C3A0, 0x6B4526, 0], [0xEBCDB0, 0x8E4F2A, 1],
  [0x8A5B3C, 0xD9D4CA, 0], [0xDDB48E, 0xE6E1D6, 0], [0x6A432C, 0x15110E, 1], [0xE2BC98, 0xB98A4A, 1],
];

// gates: [{x, z}] the city's twelve; places: how far along the table each
// seat is, on either side.
export function createGuests(scene, u, gates, places) {
  const rng = mulberry32(20260877);
  const seats = [];
  for (const s of places) {
    const z = TABLE.from + s;
    // A gap is left where the leaves of the tree come to the nations.
    if (Math.abs(z - LEAVES_AT.z) < 1.7) continue;
    for (const side of [-1, 1]) seats.push({ side, z, s });
  }
  seats.reverse();             // the far end first
  const N = seats.length;
  const seat = new Float32Array(N * 4);
  const from = new Float32Array(N * 4);
  const robe = new Float32Array(N * 3);
  const skin = new Float32Array(N * 3);
  const hair = new Float32Array(N * 4);
  const arrive = [];
  const c = new THREE.Color();
  // Each side is filled from the gates on that side and at both ends, turn
  // about, so that they come from every quarter at once.
  const near = { [-1]: gates.filter(g => g.x < 20), 1: gates.filter(g => g.x > -20) };
  let last = -1;
  seats.forEach((p, i) => {
    const from4 = near[p.side];
    const gate = from4[(i * 5 + Math.floor(rng() * 2)) % from4.length];
    const delay = (p.s / LENGTH) * (SPREAD - 1.1) + rng() * 1.1;
    seat.set([p.side * (TABLE.guestX + (rng() - 0.5) * 0.14), p.z + (rng() - 0.5) * 0.16, delay, rng()], i * 4);
    from.set([gate.x + (rng() - 0.5) * 4, gate.z + (rng() - 0.5) * 4, 5 + rng() * 5, 0.9 + rng() * 0.2], i * 4);
    // (Never two of one colour side by side.)
    let k = Math.floor(rng() * ROBES.length);
    if (k === last) k = (k + 3) % ROBES.length;
    last = k;
    c.set(ROBES[k]);
    robe.set([c.r, c.g, c.b], i * 3);
    const [face, locks, long] = PEOPLE[Math.floor(rng() * PEOPLE.length)];
    c.set(face); skin.set([c.r, c.g, c.b], i * 3);
    c.set(locks); hair.set([c.r, c.g, c.b, long], i * 4);
    arrive.push(delay + FLIGHT);
  });
  arrive.sort((a, b) => a - b);

  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('aSeat', new THREE.InstancedBufferAttribute(seat, 4));
  geo.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 4));
  geo.setAttribute('aRobe', new THREE.InstancedBufferAttribute(robe, 3));
  geo.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 3));
  geo.setAttribute('aHair', new THREE.InstancedBufferAttribute(hair, 4));
  geo.instanceCount = N;

  const mine = {
    uCome: { value: -1 },        // seconds since they were called, or −1
    uGo: { value: 0 },           // how far gone home again, 0..1
  };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...u, ...mine },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aSeat;      // its place: x, z; how late it sets out; its seed
      attribute vec4 aFrom;      // its gate: x, z; how high it comes over; its size
      attribute vec3 aRobe;
      attribute vec3 aSkin;
      attribute vec4 aHair;
      uniform float uCome;
      uniform float uGo;
      ${FEAST_GLSL}
      varying vec2 vQ;
      varying vec3 vRobe;
      varying float vSat;
      varying float vAlpha;
      varying float vJoy;
      varying float vStretch;
      varying vec3 vSkin;
      varying vec4 vHair;
      const float TALL = 1.62;
      // Where it is on its way, k from 0 (its gate) to 1 (its place).
      vec3 wayIn(float k) {
        float e = 1.0 - (1.0 - k) * (1.0 - k);          // swift, and slowing
        vec2 xz = mix(aFrom.xy, aSeat.xy, e);
        // Round and in, not straight across.
        vec2 d = aSeat.xy - aFrom.xy;
        xz += vec2(-d.y, d.x) * 0.13 * sin(3.14159 * e) * (aSeat.w - 0.5) * 2.0;
        float y = mix(1.2, 0.83, e) + aFrom.z * sin(3.14159 * pow(e, 0.8));
        return vec3(xz.x, y, xz.y);
      }
      void main() {
        float k = clamp((uCome - aSeat.z) / ${FLIGHT.toFixed(2)}, 0.0, 1.0);
        // Sat down, it takes its form over the last of the way.
        float sat = smoothstep(0.9, 1.0, k);
        float glad = joy(along(aSeat.y));
        vec3 at = wayIn(k);
        vec3 v = wayIn(min(1.0, k + 0.012)) - at;
        float go = clamp(uGo * 1.5 - aSeat.w * 0.5, 0.0, 1.0);
        if (go > 0.0) {
          // Home again, up to the multitude before the light.
          vec3 up = vec3(${GLORY.x.toFixed(1)} + (aSeat.w - 0.5) * 46.0, 7.0 + 12.0 * fract(aSeat.w * 7.3), ${(GLORY.z - 14).toFixed(1)});
          float g = go * go;
          vec3 to = mix(at, up, g) + vec3(0.0, 5.0 * sin(3.14159 * go), 0.0);
          v = up - at;
          at = to;
          sat *= 1.0 - smoothstep(0.0, 0.22, go);
        }
        // A light on the wing is drawn out along its way; a guest stands upright.
        vec4 mv = viewMatrix * vec4(at, 1.0);
        vec3 vv = mat3(viewMatrix) * v;
        vec2 dir = length(vv.xy) > 1e-5 ? normalize(vv.xy) : vec2(0.0, 1.0);
        float speed = (1.0 - k) * step(0.0, uCome);
        // (From above or ahead its train is seen the shorter.)
        float seen = length(vv.xy) / max(length(vv), 1e-5);
        float trail = 1.0 + 4.4 * speed * (0.25 + 0.75 * seen) * (1.0 - sat);
        vStretch = trail;
        vec2 upright = vec2(position.x * 0.98, position.y * TALL) * aFrom.w;
        vec2 flying = vec2(dir.y, -dir.x) * position.x * 0.85 + dir * position.y * 0.85 * trail;
        float stir = 0.03 * sin(uTime * (0.9 + aSeat.w) + aSeat.w * 40.0);
        // Each rises to the joy as it goes by.
        mv.y += sat * (0.05 * sin(uTime * 1.3 + aSeat.w * 30.0) * 0.4 + 0.34 * glad);
        mv.xy += mix(flying, upright * (1.0 + 0.1 * glad) + vec2(stir * (position.y + 0.5), 0.0), sat);
        gl_Position = projectionMatrix * mv;
        vQ = position.xy * 2.0;
        vRobe = aRobe;
        vSkin = aSkin;
        vHair = aHair;
        vSat = sat;
        vJoy = glad;
        vAlpha = step(0.0001, k) * step(0.0, uCome) * smoothstep(0.0, 0.1, k) * (1.0 - smoothstep(0.75, 1.0, go))
          * smoothstep(0.5, 1.4, -mv.z);
        if (vAlpha < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vQ;
      varying vec3 vRobe;
      varying float vSat;
      varying float vAlpha;
      varying float vJoy;
      varying float vStretch;
      varying vec3 vSkin;
      varying vec4 vHair;
      void main() {
        // On the wing: a bright heart, and a fine train of colour behind it.
        float ahead = (vQ.y - 0.6) * (vQ.y > 0.6 ? 2.2 : vStretch);
        float d2 = vQ.x * vQ.x * 4.0 + ahead * ahead * 4.0;
        float heart = exp(-d2 * 6.0);
        float glow = exp(-d2 * 1.7) * 0.5;
        float back = clamp((0.6 - vQ.y) / 1.55, 0.0, 1.0);
        float wide = mix(0.24, 0.03, back);
        float train = exp(-(vQ.x * vQ.x) / (wide * wide)) * pow(1.0 - back, 1.3) * smoothstep(0.66, 0.5, vQ.y) * 0.9;
        float orb = clamp(heart + glow + train, 0.0, 1.0) * (1.0 - smoothstep(0.8, 1.0, max(abs(vQ.x), abs(vQ.y))));
        vec3 orbCol = mix(mix(vRobe, vec3(1.0, 0.72, 0.28), 0.3), vec3(1.0, 0.97, 0.84), clamp(heart * 1.2, 0.0, 1.0));

        // At the table: one of the nations, in a robe of their own colour —
        // head and shoulders and hands come together before them. No face.
        float y = vQ.y * 0.5 + 0.5;
        float x = abs(vQ.x);
        float w = mix(0.66, 0.5, smoothstep(0.0, 0.55, y));
        float round = clamp((y - 0.57) / 0.13, 0.0, 1.0);
        w *= sqrt(max(0.0, 1.0 - round * round));
        float body = (1.0 - smoothstep(w - 0.03, w + 0.012, x)) * (1.0 - step(0.7, y)) * smoothstep(0.0, 0.03, y);
        float neck = (1.0 - smoothstep(0.08, 0.1, x)) * step(0.66, y) * (1.0 - step(0.77, y));
        vec2 h = vec2(vQ.x / 0.2, (y - 0.805) / 0.08);
        float head = 1.0 - smoothstep(0.9, 1.03, length(h));
        // Hair: close to the head, and on some falling to the shoulders.
        vec2 hh = vec2(vQ.x / 0.228, (y - 0.822) / 0.087);
        float hair = (1.0 - smoothstep(0.92, 1.05, length(hh))) * smoothstep(-0.008, 0.008, y - 0.842 + 1.3 * vQ.x * vQ.x);
        float fall = vHair.w * (1.0 - smoothstep(0.225, 0.25, x)) * smoothstep(0.63, 0.67, y) * (1.0 - step(0.83, y));
        float form = max(max(max(body, neck), max(head, hair)), fall);

        // The robe: folds falling from the shoulders, sleeves come together
        // before them, a collar and a girdle of gold.
        float folds = 0.5 + 0.5 * sin(x * 22.0 + 1.5 * sin(y * 7.0));
        vec3 col = vRobe * (0.74 + 0.14 * folds * smoothstep(0.62, 0.3, y) + 0.34 * y);
        float sleeve = y - (0.33 + 0.62 * x * x + 0.1 * x);
        col *= 1.0 - 0.24 * exp(-sleeve * sleeve * 2600.0) * step(x, 0.47);
        col = mix(col, vRobe * 1.12 + 0.05, smoothstep(0.0, 0.02, sleeve) * (1.0 - smoothstep(0.06, 0.3, sleeve)) * 0.4);
        col *= 1.0 - 0.25 * smoothstep(w - 0.13, w, x);
        float collar = length(vec2(vQ.x / 0.17, (y - 0.7) / 0.05));
        col = mix(col, vec3(0.93, 0.68, 0.24), (1.0 - smoothstep(0.07, 0.13, abs(collar - 0.95))) * step(y, 0.7));
        col = mix(col, vHair.rgb, fall);
        col = mix(col, vSkin * 0.84, neck * (1.0 - step(0.01, body) * smoothstep(0.7, 0.68, y)));
        col = mix(col, vSkin * (1.02 - 0.14 * dot(h, h)), head);
        col = mix(col, vHair.rgb * (1.0 + 0.35 * (y - 0.82) / 0.09), hair);
        col += vec3(1.0, 0.82, 0.45) * (0.05 + 0.17 * vJoy);
        // And the light they came as, soft about them still.
        float halo = exp(-(vQ.x * vQ.x * 2.4 + vQ.y * vQ.y * 1.7) * 2.0) * (0.13 + 0.36 * vJoy) * (1.0 - smoothstep(0.75, 1.0, max(x, abs(vQ.y))));
        float aSat = form + (1.0 - form) * halo;
        vec3 satCol = mix(vec3(1.0, 0.84, 0.46), col, form);
        float a = mix(orb, aSat, vSat) * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(orbCol, satCol, vSat), a);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);

  return {
    // come: seconds since they were called, or −1; go: how far gone home, 0..1.
    update(come, go) {
      mine.uCome.value = come;
      mine.uGo.value = go;
      mesh.visible = come >= 0 && go < 1;
    },
    count: N,
    // How many have sat down, this long after they were called.
    sat(come) {
      let n = 0;
      while (n < N && arrive[n] <= come) n++;
      return n;
    },
    get drawn() { return mesh.visible ? 1 : 0; },
  };
}
