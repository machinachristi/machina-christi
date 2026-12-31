// "Thus saith the LORD, which maketh a way in the sea, and a path in the
// mighty waters" (Isaiah 43:16). "He turned the sea into dry land: they went
// through the flood on foot: there did we rejoice in him" (Psalm 66:6).
//
// v49: the waters part. A road runs through the heart of the garden — from
// where he wakes, between the two sacred trees, through the flock, over the
// river and up to the foot of Jacob's ladder. Walk up it toward the water,
// from either side, and the river divides before him: it draws back to the
// right hand and to the left and stands up in two walls, "the floods stood
// upright as an heap" (Exodus 15:8), tall as the trees and clear as glass,
// with the fish of the river swimming on in them. Between them the bed lies
// dry; and as he comes down to it one great creature leaps, out of the one
// wall and over the road and into the other — "there is that leviathan, whom
// thou hast made to play therein" (Psalm 104:26). He goes over on foot, the light off the water dancing on the sand, and the
// flock — which will never wade — comes after him, "thou leddest thy people
// like a flock" (Psalm 77:20). On the far bank there is a timbrel, and the
// lamb leaps (Wisdom 19:9). When he has gone on, the waters come together
// again behind him.
//
// Nothing has to be done for it but to walk that way, and nothing hangs on
// it: everywhere else the river is waded as it always was. It is not his
// doing, and no one in the garden has told it to.
//
// How the rest of the garden knows: everything here asks terrain.js how far
// the nearest water is (riverEdgeDist), and while the river stands parted
// that answer knows about the dry way. So his stride, his wake, the sheep,
// the flowers, his footprints and his sitting down to rest all find dry
// ground there by themselves. The river's own surface and the lights on it
// are told by one shader uniform (`way`), below.
//
// Six draw calls at most, and only while the waters stand parted: the two
// walls are one mesh, the fish one, the light on the bed one, the spray one,
// the pebbles one, and the great one while it leaps. All of it but that leap
// moves on the graphics chip; a frame hands over a few numbers. Its own
// seeded stream.

import * as THREE from 'three';
import { heightAt, riverZ, setDryWay, DRY_MOST } from './terrain.js';
import { mergeColored, mulberry32, clamp, damp, smoothstep } from '../util.js';

export const ROAD_X = 0;        // the road, from the sacred trees to the ladder's foot
const REACH = 4.4;              // the walls run this far along it, either side of the river's middle
const HALF = 1.8;               // half the width of the way between them
const TALL = 7;                 // how high they stand over the river
const OPEN_FOR = 3.0;           // seconds for the waters to part
const CLOSE_FOR = 3.8;          // …and to come together again
const STAGGER = 0.9;            // how much later the far side parts than the near

const SEEN_FROM = 11.5;         // it parts for him this far off, along the road, from the middle of the river
const AIM = 3.6;                // …if his way would bring him to the water this near the road
const AIMED_FOR = 0.16;         // …and he has kept to it this long (no passing turn opens it)
const GONE = 14.5;              // …and it closes once he is further off than this
const GONE_WIDE = 9;            // (or this far to one side of the road)
const GONE_FOR = 1.5;           // for this long
const BESIDE = 8;               // it never opens for one further than this to the side of the road
const SEEN_SOONER = 2.5;        // at the quickened pace it parts for him this much further off
const BANK = 4.7;               // further than this from the middle of the river he is up on its bank
const JOY_FOR = 4.5;            // seconds of rejoicing on the far bank

// The great one's leap: how long it takes, how far to either side of the
// road it begins and ends (well inside the walls), how high it goes from and
// how much higher it rises, and how far past the river's middle.
const LEAP_FOR = 3.0;
const LEAP_REACH = 5.0;
const LEAP_FROM = 1.7;
const LEAP_RISE = 3.0;
const LEAP_AHEAD = 2.7;

const PARTED = { name: "Vayibake'u hamayim", label: 'and the waters were divided' };
const GREAT = { name: 'Livyatan', label: 'made to play therein' };
const A_WALL = { name: 'Hamayim chomah', label: 'the waters were a wall' };
const LED = { name: 'Nachita chatson', label: 'thou leddest them like a flock' };
const REJOICED = { name: 'Sham nismechah bo', label: 'there did we rejoice in him' };

// The timbrel on the far bank, and the harp over it: [seconds, harp step or
// null, whether the beat is a strong one].
const SONG = [
  [0.1, 4, true], [0.5, null, false], [0.9, 6, true], [1.1, null, false], [1.3, 7, false],
  [1.7, 8, true], [2.1, null, false], [2.5, 7, true], [2.7, null, false], [2.9, 9, true],
];

// ── The parting itself ────────────────────────────────────────

// Where the river stands parted, for every shader that draws it: the road's
// x, how far it is parted (0 → 1), which end goes first (1 the south, -1 the
// north), and half the way's width.
export const way = { value: new THREE.Vector4(ROAD_X, 0, 1, HALF) };
export const WAY_GLSL = /* glsl */`
  uniform vec4 uWay;
  // How far the waters have drawn back at this place along the road
  // (u: -1 the south end of the walls, 1 the north): 0 → 1.
  float wayOpen(float u) {
    float q = clamp(uWay.y * ${(1 + STAGGER).toFixed(3)} - ${(STAGGER * 0.5).toFixed(3)} * (u * uWay.z + 1.0), 0.0, 1.0);
    return q * q * (3.0 - 2.0 * q);
  }
  // The river's middle (terrain.js riverZ).
  float wayMid(float x) { return 14.0 + 9.0 * sin(x * 0.055); }
  // Whether the water has drawn back from here.
  bool wayDry(vec2 xz) {
    if (uWay.y <= 0.0 || abs(xz.x - uWay.x) > uWay.w + 0.2) return false;
    float u = (xz.y - wayMid(xz.x)) / ${REACH.toFixed(3)};
    return abs(u) < 1.0 && abs(xz.x - uWay.x) < (uWay.w + 0.14) * wayOpen(u);
  }
`;

function openAt(u) {
  const q = clamp(way.value.y * (1 + STAGGER) - STAGGER * 0.5 * (u * way.value.z + 1), 0, 1);
  return q * q * (3 - 2 * q);
}
const alongAt = (x, z) => (z - riverZ(x)) / REACH;

// How far (x, z) lies inside the dry way from the nearer wall of water, or 0
// where there is none (terrain.js asks this, for everything in the garden).
function dryAt(x, z) {
  const a = Math.abs(x - ROAD_X);
  if (a >= HALF) return 0;
  const u = alongAt(x, z);
  if (u <= -1 || u >= 1) return 0;
  return clamp(HALF * openAt(u) - a, 0, DRY_MOST);
}

// The river's own fish (creatures.js) swim up to the standing water and no
// further: `x` along the river, kept on the side of the way it is at now.
export function besideWay(x, now) {
  if (way.value.y <= 0) return x;
  const off = HALF * smoothstep(0, 0.5, way.value.y) + 0.7;
  return now < ROAD_X ? Math.min(x, ROAD_X - off) : Math.max(x, ROAD_X + off);
}

// For the flock, which comes over after him. Whether
// (x, z) lies on the dry bed between them; an x for a place
// to walk to there, kept off the walls; and the end of the way on the bank
// nearest (x, z), if it is near enough to turn in at.
export const crossing = {
  x: ROAD_X,
  on: (x, z) => way.value.y > 0 && dryAt(x, z) > 0,
  keepIn(x, z) {
    if (way.value.y <= 0.5 || Math.abs(x - ROAD_X) > HALF + 1 || Math.abs(alongAt(x, z)) > 1.1) return x;
    const lim = HALF - 0.6;
    return clamp(x, ROAD_X - lim, ROAD_X + lim);
  },
  // Whether the way from (x, z) to (tx, tz) goes down to the bed, or over it.
  across(x, z, tx, tz) {
    if (way.value.y <= 0.85) return false;
    const a = z - riverZ(x), b = tz - riverZ(tx);
    return Math.abs(a) > 2.4 && (Math.abs(b) < 2.4 || Math.sign(a) !== Math.sign(b));
  },
  // Up out of the bed, on whichever bank is nearer.
  out(x, z, out) {
    const off = z - riverZ(ROAD_X);
    out.x = ROAD_X;
    out.z = riverZ(ROAD_X) + (off < 0 ? -1 : 1) * (REACH + 1);
    return out;
  },
  mouth(x, z, out) {
    if (way.value.y <= 0.85 || Math.abs(x - ROAD_X) > HALF + 3) return null;
    const mid = riverZ(ROAD_X);
    const off = z - riverZ(x);
    if (Math.abs(off) < 2.4 || Math.abs(off) > 6) return null;
    out.x = ROAD_X;
    out.z = mid + Math.sign(off) * 3.4;
    return out;
  },
};

// ── How it looks ──────────────────────────────────────────────

const COMMON = /* glsl */`
  #define REACH ${REACH.toFixed(3)}
  #define TALL ${TALL.toFixed(3)}
  ${WAY_GLSL}
  // How the walls' height runs along them: full through the middle, coming
  // down to the bank at either end.
  float wallEnd(float u) { return pow(max(1.0 - u * u * u * u, 0.0), 0.6); }
`;

const NOISE = /* glsl */`
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float ridge(float n) { return 1.0 - abs(2.0 * n - 1.0); }
`;

// Across a wall, from its foot on the bed, up its face (leaning out over the
// way at the crest, as a wave does), over, and down its back to the river:
// [metres out from the edge of the way, the height of its foot, its share of
// the wall's height, how it is coloured: 0 as the foot → 1 as the white
// crest, 1 on the face / 0 on the back].
const FACE = [
  [0.14, -1.45, 0.00, 0.00, 1],
  [0.02, -1.15, 0.10, 0.10, 1],
  [0.10, -0.95, 0.25, 0.25, 1],
  [0.16, -0.80, 0.42, 0.42, 1],
  [0.10, -0.70, 0.60, 0.60, 1],
  [-0.06, -0.60, 0.77, 0.77, 1],
  [-0.34, -0.55, 0.91, 0.91, 1],
  [-0.30, -0.55, 1.00, 1.00, 1],
];
const BACK = [
  [-0.30, -0.55, 1.00, 1.00, 0],
  [0.40, -0.55, 0.97, 0.80, 0],
  [1.05, -0.55, 0.74, 0.66, 0],
  [1.70, -0.55, 0.42, 0.40, 0],
  [2.35, -0.55, 0.15, 0.15, 0],
  [3.00, -0.62, 0.00, 0.00, 0],
];
const ALONG = 30;

function wallGeometry(rng) {
  const at = [], prof = [], index = [];
  let n = 0;
  // The backs first, then the faces over them.
  for (const rows of [BACK, FACE]) {
    for (const side of [-1, 1]) {
      const from = n;
      for (let i = 0; i <= ALONG; i++) {
        const jog = i === 0 || i === ALONG ? 0 : (rng() - 0.5) * 0.9 / ALONG;
        for (const [out, base, up, h, face] of rows) {
          at.push(side, (i / ALONG) * 2 - 1 + jog, rng() * 2 - 1, face);
          prof.push(out, base, up, h);
          n++;
        }
      }
      const R = rows.length;
      for (let i = 0; i < ALONG; i++) {
        for (let j = 0; j < R - 1; j++) {
          const a = from + i * R + j, b = a + R;
          // (Each turned to be seen from its own outside, and painted from there
          // alone: the water one looks through is painted once, not twice.)
          if (side > 0) index.push(a, b, a + 1, a + 1, b, b + 1);
          else index.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4));
  geo.setAttribute('aProf', new THREE.Float32BufferAttribute(prof, 4));
  geo.setIndex(index);
  return geo;
}

const WALL_VERTEX = /* glsl */`
  ${COMMON}
  attribute vec4 aAt;      // which side, how far along (-1..1), its own chance (-1..1), face or back
  attribute vec4 aProf;    // metres out, the foot's height, share of the height, 0 foot → 1 crest
  uniform float uTime;
  varying vec3 vW;
  varying float vH;
  varying float vK;
  varying float vAlong;
  varying float vSide;
  varying float vFace;
  void main() {
    float side = aAt.x, u = aAt.y, j = aAt.z, t = uTime;
    float k = wayOpen(u), end = wallEnd(u);
    float rise = TALL * end * k;
    // The water stands, but it is still water: it swells and leans a little.
    float swell = 0.11 * sin(u * 7.0 + t * 1.1 + aProf.w * 4.0 + side * 1.7)
                + 0.06 * sin(u * 15.0 - t * 1.9 + aProf.w * 8.0);
    float out_ = (aProf.x * (0.35 + 0.65 * end) + j * 0.08 + swell * aProf.z) * k;
    float x = uWay.x + side * (uWay.w * k + out_);
    float y = aProf.y + rise * aProf.z
            + (0.20 * sin(u * 11.0 + t * 1.7 + side * 2.0) + j * 0.22) * aProf.z * end * k;
    float z = wayMid(x) + u * REACH;
    vW = vec3(x, y, z);
    vH = aProf.w;
    vK = k * end;
    vAlong = u * REACH;
    vSide = side;
    vFace = aAt.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }
`;

const WALL_FRAGMENT = /* glsl */`
  uniform float uTime;
  uniform float uNight;
  uniform vec3 uSky;
  varying vec3 vW;
  varying float vH;
  varying float vK;
  varying float vAlong;
  varying float vSide;
  varying float vFace;
  ${NOISE}

  void main() {
    if (vK < 0.004) discard;
    vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
    vec3 toEye = cameraPosition - vW;
    float dist = length(toEye);
    vec3 V = toEye / dist;
    if (dot(N, V) < 0.0) N = -N;

    float day = 1.0 - uNight;
    vec2 q = vec2(vAlong, vW.y);

    // Deep at the foot, clear and bright toward the crest.
    vec3 deep = mix(vec3(0.010, 0.095, 0.170), vec3(0.003, 0.016, 0.045), uNight);
    vec3 mid = mix(vec3(0.016, 0.215, 0.340), vec3(0.006, 0.070, 0.120), uNight);
    vec3 high = mix(vec3(0.150, 0.600, 0.700), vec3(0.040, 0.300, 0.370), uNight);
    vec3 col = mix(deep, mid, smoothstep(0.0, 0.45, vH));
    col = mix(col, high, smoothstep(0.35, 1.0, vH));

    // The light falling through it: slanting shafts, and bright threads
    // wandering over them.
    float shaft = smoothstep(0.45, 0.95, vnoise(vec2((q.x + q.y * 0.42) * 0.85 + uTime * 0.06, uTime * 0.11)));
    float n1 = vnoise(vec2(q.x * 0.9 + uTime * 0.16, q.y * 0.6 - uTime * 0.42));
    float n2 = vnoise(vec2(q.x * 1.9 - uTime * 0.21, q.y * 1.15 - uTime * 0.7) + 7.3);
    float thread = pow(ridge(n1) * 0.55 + ridge(n2) * 0.45, 7.0);
    col += shaft * mix(vec3(0.09, 0.20, 0.20), vec3(0.01, 0.05, 0.06), uNight) * (0.25 + 0.75 * vH);
    col += thread * mix(vec3(0.20, 0.38, 0.38), vec3(0.05, 0.42, 0.40), uNight) * (0.35 + 0.65 * vH);

    // Each facet takes the light its own way.
    col *= 0.80 + 0.30 * clamp(N.y * 0.6 + 0.4, 0.0, 1.0) + 0.16 * N.z;

    // The sky in it, where it is seen aslant.
    float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
    col = mix(col, uSky * (0.9 * day + 0.35 * uNight), 0.26 * fres);

    // White along the crest, and where it meets the sand.
    float lip = vH + 0.16 * (vnoise(vec2(q.x * 2.6 + uTime * 0.5, q.y * 1.6 - uTime * 0.9)) - 0.5);
    float foam = smoothstep(0.90, 1.02, lip);
    float foot = vFace * smoothstep(0.10, 0.0, vH + 0.05 * (vnoise(vec2(q.x * 4.0, uTime * 1.3)) - 0.5));
    vec3 white = mix(vec3(0.82, 0.93, 0.95), vec3(0.16, 0.46, 0.52), uNight);
    col = mix(col, white, clamp(foam * 0.85 + foot * 0.5, 0.0, 1.0));

    float a = mix(0.93, 0.74, smoothstep(0.1, 0.95, vH)) * mix(0.8, 1.0, vFace);
    a = max(a, 0.9 * foam);
    a *= smoothstep(0.0, 0.10, vK);
    a *= smoothstep(0.5, 2.2, dist);          // never a pane of water across the eye
    gl_FragColor = vec4(col, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The fish: each a quad that always shows its side, swimming along its wall
// and turned the way it is seen to go.
const FISH = 44;
const FISH_VERTEX = /* glsl */`
  ${COMMON}
  attribute vec4 aA;       // its place along at first (0..1), its height (0..1), its speed (m/s, signed), its length
  attribute vec4 aB;       // which wall, how deep in it, its own turn, its kind's colour (0..1)
  uniform float uTime;
  uniform vec3 uHim;       // where he stands still: along, how high, how far they have come to him
  varying vec2 vP;
  varying float vSee;
  varying float vKind;
  varying float vTurn;
  void main() {
    float own = fract(aA.x + uTime * aA.z / (2.0 * REACH)) * 2.0 - 1.0;
    // Most of them, when he stands, come and look at him through the glass.
    float come = uHim.z * step(aB.z, 0.72);
    float u = mix(own, clamp(uHim.x + own * 0.24, -0.9, 0.9), come);
    float k = wayOpen(u);
    float rise = TALL * wallEnd(u) * k;
    float x = uWay.x + aB.x * (uWay.w + aB.y * (1.0 - 0.8 * come)) * k;
    float y = mix(-0.95, -0.4 + rise * 0.84, aA.y);
    y = mix(y, uHim.y + (aA.y - 0.5) * 2.2, come) + 0.16 * sin(uTime * 0.8 + aB.z * 6.28);
    vec4 mv = viewMatrix * vec4(x, y, wayMid(x) + u * REACH, 1.0);
    // The way it goes, as it is seen from here.
    vec3 dv = (viewMatrix * vec4(0.0, 0.0, sign(aA.z), 0.0)).xyz;
    vec2 goes = dv.xy - mv.xy * (dv.z / mv.z);
    float g = length(goes);
    vec2 f = g > 1e-4 ? goes / g : vec2(1.0, 0.0);
    f = normalize(vec2(f.x, f.y * 0.55));       // never standing on its tail
    vec2 up = vec2(-f.y, f.x);
    if (up.y < 0.0) up = -up;
    float shown = smoothstep(0.35, 1.0, k) * smoothstep(1.0, 0.74, abs(own));
    float len = aA.w * mix(0.6, 1.0, shown);
    mv.xy += (f * position.x + up * position.y * 0.56) * len;
    vP = position.xy * 2.0;
    vSee = shown * smoothstep(0.8, 2.6, -mv.z);
    vKind = aB.w;
    vTurn = aB.z;
    gl_Position = vSee > 0.002 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const FISH_FRAGMENT = /* glsl */`
  uniform float uTime;
  uniform float uNight;
  varying vec2 vP;         // nose at x 1, tail at x -1
  varying float vSee;
  varying float vKind;
  varying float vTurn;
  void main() {
    vec2 p = vP;
    p.y += 0.22 * sin(uTime * 7.0 + vTurn * 30.0 + p.x * 2.4) * smoothstep(0.5, -1.0, p.x);
    vec2 b = (p - vec2(0.22, 0.0)) / vec2(0.74, 0.40);
    float body = smoothstep(1.0, 0.86, length(vec2(b.x, b.y * (1.0 + 0.25 * b.x))));
    float tail = step(-0.96, p.x) * smoothstep(-0.36, -0.44, p.x)
      * smoothstep(0.06, -0.02, abs(p.y) - (0.07 + 0.75 * (-0.38 - p.x)));
    float fin = smoothstep(0.08, 0.0, length((p - vec2(0.12, 0.40)) / vec2(1.5, 1.0)) - 0.13);
    float m = max(max(body, tail), fin * 0.8);
    if (m < 0.02) discard;
    // After their kinds: silver, coral, gold, pearl.
    vec3 c = vKind < 0.40 ? vec3(0.55, 0.74, 0.80) : vKind < 0.66 ? vec3(0.95, 0.36, 0.17)
           : vKind < 0.86 ? vec3(0.96, 0.62, 0.14) : vec3(0.92, 0.86, 0.74);
    c *= 0.62 + 0.55 * smoothstep(-0.35, 0.3, p.y);
    c = mix(c, vec3(0.95, 0.96, 0.9), 0.5 * smoothstep(-0.05, -0.3, p.y) * body);
    c = mix(c, vec3(0.02, 0.05, 0.07), smoothstep(0.1, 0.06, length(p - vec2(0.68, 0.06))));
    // Seen through the water, and by night in its own light.
    c = mix(c, vec3(0.05, 0.36, 0.45), 0.30);
    c = mix(c, c * 0.35 + vec3(0.04, 0.34, 0.36), uNight);
    gl_FragColor = vec4(c, m * 0.94 * vSee);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The bed: wet sand, and the light the water throws on it.
const BED_VERTEX = /* glsl */`
  varying vec3 vW;
  void main() {
    vW = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;
const BED_FRAGMENT = /* glsl */`
  ${COMMON}
  uniform float uTime;
  uniform float uNight;
  varying vec3 vW;
  ${NOISE}
  void main() {
    float u = (vW.z - wayMid(vW.x)) / REACH;
    float k = wayOpen(u);
    float a = abs(vW.x - uWay.x);
    float in_ = smoothstep(uWay.w * k + 0.25, uWay.w * k - 0.1, a) * smoothstep(1.0, 0.72, abs(u)) * k;
    if (in_ < 0.01) discard;
    float t = uTime;
    float w1 = ridge(vnoise(vW.xz * 1.25 + vec2(t * 0.23, t * 0.13)));
    float w2 = ridge(vnoise(vW.xz * 1.9 - vec2(t * 0.17, t * 0.26) + 5.0));
    float web = pow(w1 * 0.5 + w2 * 0.5, 6.0);
    float near = smoothstep(0.0, uWay.w, a);               // strongest under the walls
    vec3 light = mix(vec3(0.34, 0.42, 0.34), vec3(0.04, 0.34, 0.32), uNight) * web * (0.55 + 0.75 * near);
    float wet = (0.44 + 0.16 * near) * in_;
    gl_FragColor = vec4(light * in_, wet);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Spray: drops let fall from the crests, and a fine smoke along the feet.
const DROPS = 150;
const THROWN = 110;       // …and those the great one throws as it leaps
const SPRAY_VERTEX = /* glsl */`
  ${COMMON}
  attribute vec4 aDrop;    // which wall, how far along, when, its own chance
  uniform float uTime;
  uniform float uHalfH;
  uniform float uBurst;    // harder while the waters are on the move
  uniform vec4 uLeap;      // the great one's leap: how far along, which way over, seconds into it, whether at all
  varying float vA;
  varying float vSoft;
  void main() {
    float u = aDrop.y, r = aDrop.w;
    // The last of them fly where the great one breaks out of the one wall,
    // and where it goes into the other.
    if (abs(aDrop.x) > 1.5) {
      float face = sign(aDrop.x);                  // the wall it is thrown from
      float first = step(face * uLeap.y, 0.0);     // the one it leaps out of
      float T = uLeap.z - mix(1.35 + 1.1 * aDrop.z, 0.25 + 1.2 * aDrop.z, first);
      vA = uLeap.w * step(0.0, T) * (1.0 - smoothstep(0.5, 1.1, T)) * 0.95;
      vSoft = 0.0;
      float X = uWay.x + face * (1.7 - T * (0.3 + 1.7 * r));
      float Y = 3.2 + 1.5 * u + T * (1.0 + 1.8 * fract(r * 7.0)) - 2.6 * T * T;
      vec4 mv = viewMatrix * vec4(X, Y, wayMid(X) + uLeap.x + 1.1 * sin(u * 17.0), 1.0);
      gl_Position = vA > 0.004 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = min(2.0 * (0.05 + 0.1 * fract(r * 13.0)) * projectionMatrix[1][1] * uHalfH / max(-mv.z, 0.1), 160.0);
      return;
    }
    float k = wayOpen(u), end = wallEnd(u);
    float foot = step(0.62, r);
    float life = fract(uTime * mix(0.42, 0.2, foot) + aDrop.z);
    float T = life * 1.5;
    float rise = TALL * end * k;
    float x = uWay.w * k + mix(-0.28 - T * (0.25 + 0.5 * r), 0.1 - life * 0.7 * r, foot);
    float y = mix(-0.5 + rise + T * 0.8 - 2.4 * T * T, -1.2 + life * (0.5 + r), foot);
    float X = uWay.x + aDrop.x * x;
    vec4 mv = viewMatrix * vec4(X, y, wayMid(X) + u * REACH, 1.0);
    float on = smoothstep(0.02, 0.3, k * end);
    vA = on * sin(3.14159 * life) * mix(0.9, 0.11, foot) * mix(0.55, 1.4, uBurst) * smoothstep(0.6, 2.0, -mv.z);
    vSoft = foot;
    gl_Position = vA > 0.004 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
    float size = mix(0.05 + 0.07 * fract(r * 13.0), 0.8, foot);
    gl_PointSize = min(2.0 * size * projectionMatrix[1][1] * uHalfH / max(-mv.z, 0.1), 160.0);
  }
`;
const SPRAY_FRAGMENT = /* glsl */`
  uniform float uNight;
  varying float vA;
  varying float vSoft;
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    float a = mix(smoothstep(1.0, 0.3, d), exp(-d * d * 4.0) * smoothstep(1.0, 0.8, d), vSoft) * vA;
    if (a < 0.004) discard;
    vec3 c = mix(vec3(0.85, 0.96, 1.0), vec3(0.22, 0.70, 0.72), uNight);
    gl_FragColor = vec4(c, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// What lies on the bed: water-worn pebbles, shells, a little green weed.
function pebbles(rng) {
  const parts = [];
  const stone = [0x9AA0A0, 0xB7A88C, 0x7F8C93, 0xC9BCA2].map(c => new THREE.Color(c));
  const shell = [0xF3D9C6, 0xF6EBDC, 0xE7B9B0].map(c => new THREE.Color(c));
  const weed = [0x4F8F5A, 0x6AA56A].map(c => new THREE.Color(c));
  for (let i = 0; i < 62; i++) {
    // Thicker toward the feet of the walls, and few in the middle, where he walks.
    const side = rng() < 0.5 ? -1 : 1;
    const x = ROAD_X + side * HALF * (0.28 + 0.68 * Math.sqrt(rng()));
    const z = riverZ(x) + (rng() * 2 - 1) * REACH * 0.72;
    const y = heightAt(x, z);
    const pick = rng(), yaw = rng() * Math.PI * 2, s = 0.05 + rng() * 0.09, hue = rng();
    if (pick < 0.6) {
      parts.push({
        geo: new THREE.IcosahedronGeometry(s, 0).scale(1.25, 0.6, 1).rotateY(yaw).translate(x, y + s * 0.3, z),
        color: stone[Math.floor(hue * stone.length)],
      });
    } else if (pick < 0.84) {
      // A shell: a small fan of five ribs, tilted up off the sand.
      const r = 0.07 + s * 0.6;
      for (let k = 0; k < 5; k++) {
        const a0 = -0.9 + k * 0.36, a1 = a0 + 0.36;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([
          0, 0.01, 0,
          Math.sin(a0) * r, 0.05 + (k % 2) * 0.015, Math.cos(a0) * r,
          Math.sin(a1) * r, 0.05 + ((k + 1) % 2) * 0.015, Math.cos(a1) * r,
        ], 3));
        parts.push({ geo: g.rotateY(yaw).translate(x, y + 0.01, z), color: shell[Math.floor(hue * shell.length)] });
      }
    } else {
      for (let k = 0; k < 3; k++) {
        parts.push({
          geo: new THREE.ConeGeometry(0.025, 0.22 + s, 3, 1, true).toNonIndexed()
            .translate(0, 0.1, 0).rotateZ(0.9 - k * 0.3).rotateY(yaw + k * 2.1).translate(x, y, z),
          color: weed[k % 2],
        });
      }
    }
  }
  const geo = mergeColored(parts);
  for (const p of parts) p.geo.dispose();
  return geo;
}

// The great one, nose toward +z, a little over four metres long: a body in
// rings, dark over the back and pale beneath, its flukes and its flippers.
export function greatGeometry() {
  // [z, half its width, half its height, how far up its middle is]
  const RINGS = [
    [2.05, 0.30, 0.22, -0.04], [1.80, 0.58, 0.46, -0.02], [1.25, 0.78, 0.68, 0], [0.5, 0.84, 0.76, 0],
    [-0.3, 0.70, 0.64, 0.02], [-1.0, 0.46, 0.44, 0.08], [-1.6, 0.25, 0.27, 0.17], [-2.1, 0.10, 0.13, 0.28],
  ];
  const AROUND = 8;
  const back = new THREE.Color(0x3E7396), belly = new THREE.Color(0xE4EEEA);
  const dark = new THREE.Color(0x4C86AC), eye = new THREE.Color(0x10161C);
  const parts = [];
  const tri = (a, b, c, color) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
    parts.push({ geo: g, color });
  };
  const point = ([z, w, h, up], i) => {
    const a = ((i + 0.5) / AROUND) * Math.PI * 2;
    return [Math.sin(a) * w, up + Math.cos(a) * h, z];
  };
  for (let r = 0; r < RINGS.length - 1; r++) {
    for (let i = 0; i < AROUND; i++) {
      const a = point(RINGS[r], i), b = point(RINGS[r], i + 1), c = point(RINGS[r + 1], i), d = point(RINGS[r + 1], i + 1);
      const under = Math.cos(((i + 1) / AROUND) * Math.PI * 2) < -0.4 && r < 5;
      tri(a, c, b, under ? belly : back);
      tri(b, c, d, under ? belly : back);
    }
  }
  for (const [ring, flip] of [[RINGS[0], 1], [RINGS[RINGS.length - 1], -1]]) {
    for (let i = 1; i < AROUND - 1; i++) {
      const a = point(ring, 0), b = point(ring, i), c = point(ring, i + 1);
      if (flip > 0) tri(a, b, c, back); else tri(a, c, b, back);
    }
  }
  for (const s of [-1, 1]) {
    tri([0, 0.30, -1.95], [s * 1.15, 0.42, -2.75], [s * 0.2, 0.30, -2.45], dark);      // flukes
    tri([s * 0.62, -0.30, 0.95], [s * 1.75, -0.85, 0.05], [s * 0.60, -0.36, 0.25], dark);  // flippers
    parts.push({ geo: new THREE.IcosahedronGeometry(0.075, 0).translate(s * 0.72, 0.06, 1.42), color: eye });
  }
  const geo = mergeColored(parts);
  for (const p of parts) p.geo.dispose();
  geo.computeVertexNormals();
  return geo;
}

export function createParting(scene) {
  const rng = mulberry32(20260872);

  const u = {
    uWay: way,
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSky: { value: new THREE.Color(0.7, 0.8, 0.85) },
    uLeap: { value: new THREE.Vector4(0, 1, 0, 0) },
    uHim: { value: new THREE.Vector3(0, 0, 0) },
    uHalfH: { value: 400 },
    uBurst: { value: 0 },
  };
  const shader = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({
    uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o,
  });

  const walls = new THREE.Mesh(wallGeometry(rng), shader(WALL_VERTEX, WALL_FRAGMENT, { side: THREE.FrontSide }));
  walls.renderOrder = 4;

  // The fish.
  const fishGeo = new THREE.InstancedBufferGeometry();
  fishGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0].map(v => v / 2), 3));
  fishGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const aA = [], aB = [];
  for (let i = 0; i < FISH; i++) {
    const wall = i % 2 ? 1 : -1;
    // They go along in two streams, each wall's own way, a few against it.
    const turn = (rng() < 0.82 ? wall : -wall);
    aA.push(rng(), 0.08 + 0.9 * rng(), turn * (0.28 + rng() * 0.5), 0.42 + rng() * rng() * 0.62);
    aB.push(wall, 0.02 + rng() * 0.5, rng(), rng());
  }
  fishGeo.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(aA), 4));
  fishGeo.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(aB), 4));
  fishGeo.instanceCount = FISH;
  const fish = new THREE.Mesh(fishGeo, shader(FISH_VERTEX, FISH_FRAGMENT));
  fish.renderOrder = 5;

  // The bed's light: a small grid laid just over the ground.
  const bedGeo = new THREE.PlaneGeometry(2 * (HALF + 0.3), 1, 14, 32).rotateX(-Math.PI / 2);
  {
    const p = bedGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = ROAD_X + p.getX(i);
      const z = riverZ(x) + p.getZ(i) * 2 * REACH * 1.02;
      p.setXYZ(i, x, heightAt(x, z) + 0.05, z);
    }
  }
  const bed = new THREE.Mesh(bedGeo, shader(BED_VERTEX, BED_FRAGMENT, {
    // Light added, and the wet sand under it darkened, in one go.
    // (Drawn over the sand it lies on, whichever way that slopes.)
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -60,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
  }));
  bed.renderOrder = 3;

  const drops = [];
  for (let i = 0; i < DROPS; i++) drops.push(i % 2 ? 1 : -1, (rng() * 2 - 1) * 0.95, rng(), rng());
  for (let i = 0; i < THROWN; i++) drops.push(i % 2 ? 2 : -2, rng() * 2 - 1, rng(), rng());
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((DROPS + THROWN) * 3), 3));
  sprayGeo.setAttribute('aDrop', new THREE.Float32BufferAttribute(drops, 4));
  const spray = new THREE.Points(sprayGeo, shader(SPRAY_VERTEX, SPRAY_FRAGMENT, { blending: THREE.AdditiveBlending }));
  spray.renderOrder = 6;
  const _buf = new THREE.Vector2();
  spray.onBeforeRender = renderer => { u.uHalfH.value = renderer.getDrawingBufferSize(_buf).y / 2; };

  const stones = new THREE.Mesh(pebbles(rng), new THREE.MeshLambertMaterial({
    vertexColors: true, flatShading: true, side: THREE.DoubleSide,
  }));

  const great = new THREE.Mesh(greatGeometry(), new THREE.MeshLambertMaterial({
    vertexColors: true, flatShading: true, side: THREE.DoubleSide,
  }));

  const drawn = [walls, fish, bed, spray, stones, great];
  for (const m of drawn) {
    m.frustumCulled = false;   // placed in the shader, or no larger than the way itself
    m.visible = false;         // (update() brings them out)
    m.userData.later = true;   // their shaders are made ready a little after the garden opens (main.js, readyLater)
    scene.add(m);
  }
  way.value.y = 0;
  setDryWay(null);

  let t = 0;                    // how far the waters stand parted, 0 → 1
  let want = false;             // whether they should
  let clock = 0;
  let night = 0;
  let aimed = 0;                // seconds he has been making for it
  let gone = 0;                 // seconds he has been away from it
  let vx = 0, vz = 0;           // how he goes
  const last = { x: 0, z: 0, known: false };
  let bank = 0;                 // the bank he was last on: 1 the south, -1 the north
  let from = 0;                 // …when he came down onto the bed
  let on = false;               // whether he is on the dry bed
  let within = 0;               // 0..1, how far he is in between the walls
  let near = 0;                 // 0..1, how close the view draws in
  let said = false;             // whether the walls' word has been given, this crossing
  let joy = 0;                  // seconds of rejoicing left
  let songT = -1;               // …and how far into its song
  let songAt = 0;
  let times = 0, crossings = 0;
  let northward = 0;            // …of those crossings, how many toward the ladder
  let caption = null, captionLeft = 0;
  const sung = { parts: 0, closes: 0, notes: 0, note: 0, beats: 0, accent: false, chimes: 0, leaps: 0 };
  let climbed = 0;              // harp notes given as they rose, this time
  let full = false;
  // The great one's leap: how far through it (or -1), from which wall it
  // comes, where along the river, whether it has leapt this crossing, and
  // how often it has.
  const leap = { s: -1, dir: 1, at: 0, done: false, times: 0 };
  let stood = 0;                // seconds he has stood still on the bed
  let come = 0;                 // 0..1, how far the fish have come to him

  function say(c, secs) { caption = c; captionLeft = secs; }

  function begin(side) {
    if (t === 0) way.value.z = side;   // his own end of it first
    want = true;
    gone = 0;
    times++;
    climbed = 0;
    full = false;
    said = false;
    sung.parts++;
    say(PARTED, 5);
  }

  function end(side) {
    if (t === 1) way.value.z = side;   // …and his own end last
    want = false;
    aimed = 0;
    sung.closes++;
  }

  // walker: where he stands. free: on his own feet in the garden, going where
  // he is sent. others: whoever else may be on the bed (positions); the
  // waters never close on them. following: how many sheep walk after him.
  // sky: the hour's own horizon colour.
  function update(dt, walker, { free = true, nightNow = 0, others = [], following = 0, sky = null } = {}) {
    clock += dt;
    night = nightNow;

    // How he goes. (Set down somewhere in a moment, he is not walking.)
    if (walker && dt > 0) {
      const dx = walker.x - last.x, dz = walker.z - last.z;
      if (!last.known || Math.hypot(dx, dz) > 0.8) { vx = vz = 0; aimed = 0; on = false; bank = 0; from = 0; }
      else { vx = damp(vx, dx / dt, 12, dt); vz = damp(vz, dz / dt, 12, dt); }
      last.x = walker.x; last.z = walker.z; last.known = true;
    }
    const off = walker ? walker.z - riverZ(walker.x) : 99;      // metres from the river's middle, along the road
    const wide = walker ? Math.abs(walker.x - ROAD_X) : 99;
    const side = off < 0 ? 1 : -1;                              // 1: over the river from here is north

    // Is he making for it?
    let making = false;
    const speed = Math.hypot(vx, vz);
    const seen = SEEN_FROM + SEEN_SOONER * smoothstep(3.2, 4.4, speed);
    if (walker && free && speed > 0.7 && wide < BESIDE && Math.abs(off) > 2.2 && Math.abs(off) < seen && vz * side > speed * 0.6) {
      making = Math.abs(walker.x - (vx / vz) * off - ROAD_X) < AIM;
    }
    aimed = making ? aimed + dt : 0;
    if (!want && aimed > AIMED_FOR) begin(side);

    // Is he by it still, or is anyone on the bed?
    if (want) {
      let held = wide < GONE_WIDE && Math.abs(off) < GONE;
      for (const p of others) if (dryAt(p.x, p.z) > 0) { held = true; break; }
      gone = held ? 0 : gone + dt;
      if (gone > GONE_FOR) end(side);
    }

    if (want && t < 1) t = Math.min(1, t + dt / OPEN_FOR);
    else if (!want && t > 0) t = Math.max(0, t - dt / CLOSE_FOR);
    way.value.y = t;
    setDryWay(t > 0 ? dryAt : null);

    // A harp climbing as they rise, and a chime when they stand.
    if (want) {
      while (climbed < 8 && t >= 0.08 + climbed * 0.115) { sung.notes++; sung.note = climbed + 1; climbed++; }
      if (t >= 1 && !full) { full = true; sung.chimes++; }
    }

    // On the bed, and up again on the one bank or the other.
    const onNow = !!walker && free && t > 0.5 && wide < HALF + 0.3 && Math.abs(off) < REACH;
    if (onNow && !on) from = bank;
    on = onNow;
    if (on && !said && Math.abs(off) < 2.6) {
      said = true;
      say(following > 0 ? LED : A_WALL, 4.5);
    }
    if (walker && Math.abs(off) > BANK && Math.abs(off) < GONE) {
      if (bank && side !== bank && from === bank && t > 0.5 && wide < HALF + 3) {
        // Over on dry ground: "there did we rejoice in him".
        crossings++;
        if (side < 0) northward++;
        joy = JOY_FOR;
        songT = 0;
        songAt = 0;
        said = false;
        say(REJOICED, 5);
      }
      from = 0;   // (up again on the bank he came from, he has not gone over)
      bank = side;
      if (Math.abs(off) > BANK + 1 && leap.s < 0) leap.done = false;
    }
    if (joy > 0) joy = Math.max(0, joy - dt);
    if (songT >= 0) {
      songT += dt;
      while (songAt < SONG.length && songT >= SONG[songAt][0]) {
        const [, step, strong] = SONG[songAt++];
        sung.beats++;
        sung.accent = strong;
        if (step !== null) { sung.notes++; sung.note = step; }
      }
      if (songAt >= SONG.length) songT = -1;
    }

    const inTo = t * (1 - smoothstep(2.6, 6.5, Math.abs(off))) * (1 - smoothstep(HALF + 0.4, HALF + 2, wide));
    within = damp(within, inTo, 3, dt);
    if (within < 0.001 && inTo === 0) within = 0;
    const nearTo = want ? t * (1 - smoothstep(5, 9, Math.abs(off))) * (1 - smoothstep(HALF + 0.6, HALF + 3, wide)) : 0;
    near = damp(near, nearTo, 1.7, dt);
    if (near < 0.001 && nearTo === 0) near = 0;

    if (captionLeft > 0) {
      captionLeft -= dt;
      if (captionLeft <= 0) caption = null;
    }

    // What there is to see.
    const show = t > 0;
    for (const m of drawn) m.visible = show;
    if (!show) { leap.s = -1; return; }
    u.uTime.value = clock;
    u.uNight.value = night;
    if (sky) u.uSky.value.copy(sky);
    u.uBurst.value = damp(u.uBurst.value, (want && t < 1) || (!want && t > 0) ? 1 : 0, 4, dt);

    // As he comes down in between them the great one leaps, out of the one
    // wall and over the way before him and into the other.
    // (One who comes at the quickened pace is down there sooner: it does not
    // wait for the waters to stand their full height, and goes a little
    // further on before him.)
    const ahead = vz < 0 ? -1 : 1, past = off * ahead;   // how far past the river's middle he is, the way he goes
    if (leap.s < 0 && !leap.done && want && t > (speed > 3.6 ? 0.5 : 0.78) && speed > 0.6
      && wide < HALF + 0.5 && past > -5.6 && past < 1 && Math.abs(vz) > speed * 0.5) {
      leap.s = 0;
      leap.done = true;
      leap.dir = -leap.dir;
      leap.at = ahead * clamp(past + 2.6, LEAP_AHEAD, 3.5);
      leap.times++;
      sung.leaps++;
      if (leap.times === 1) { said = true; say(GREAT, 4.5); }
    }
    if (leap.s >= 0) {
      leap.s += dt / LEAP_FOR;
      if (leap.s >= 1) leap.s = -1;
    }
    great.visible = leap.s >= 0;
    if (great.visible) {
      const q = 2 * leap.s - 1;
      const x = ROAD_X + leap.dir * LEAP_REACH * q;
      great.position.set(x, LEAP_FROM + LEAP_RISE * (1 - q * q), riverZ(x) + leap.at);
      // Along its own way through the air, and rolling a little for joy.
      const run = LEAP_REACH, climb = -2 * LEAP_RISE * q;
      great.rotation.set(-Math.atan2(climb, run) * 1.3, Math.atan2(leap.dir, leap.dir * 0.49), leap.dir * 0.5 * Math.sin(leap.s * Math.PI), 'YXZ');
      great.material.emissive.setRGB(0.01, 0.06, 0.08).multiplyScalar(night);
      u.uLeap.value.set(leap.at, leap.dir, leap.s * LEAP_FOR, 1);
    } else {
      u.uLeap.value.w = 0;
    }

    // Standing still in between them, he is looked at: "to have dominion
    // over the fish of the sea" (Genesis 1:28) is to have them come to him.
    stood = on && speed < 0.3 ? stood + dt : 0;
    come = damp(come, stood > 0.7 && want ? 1 : 0, 1.1, dt);
    if (walker) u.uHim.value.set(clamp(off / REACH, -0.8, 0.8), walker.y + 1.5, come);
  }

  // Between the walls, the standing water holds: a step into it is set back
  // to its face, which keeps whatever part of the step ran along it. (Never
  // in one jump: one who wades in through a wall is brought on through it.)
  function keepIn(p, dt = 0.016) {
    if (t < 0.5) return p;
    const a = p.x - ROAD_X, wideNow = Math.abs(a);
    if (wideNow > HALF + 0.25) return p;
    const along = alongAt(p.x, p.z);
    if (Math.abs(along) > 0.8) return p;
    const lim = HALF * openAt(along) - 0.45;
    if (lim > 0.4 && wideNow > lim) p.x = ROAD_X + Math.sign(a) * Math.max(lim, wideNow - 6 * dt);
    return p;
  }

  // Walking toward the parted water a little wide of it, he is led to the end
  // of the way. Given where he is and the way he would go (a world direction,
  // any length), gives that way bent toward it, the same length — or null
  // when there is nothing to bend: when he is going away from the road, or
  // his way would bring him down to the river well clear of the walls, or
  // the place he was sent to (target, if he was) is on his own side of it.
  const bent = { x: 0, z: 0 };
  function lead(x, z, dx, dz, target = null) {
    if (!want || t < 0.15) return null;
    const len = Math.hypot(dx, dz);
    if (len < 1e-3) return null;
    const off = z - riverZ(x), side = off < 0 ? 1 : -1, out = Math.abs(off);
    if (dz * side < 0.4 * len || out < 2.2 || out > 9) return null;
    const a = x - ROAD_X, w = Math.abs(a);
    const lane = 0.7 + Math.max(0, out - 4) * 0.35;      // as wide as the way at its mouth, wider further off
    if (w < lane || w > 5.5) return null;
    if (dx * a > 0.2 * len * w) return null;
    const mouth = x + dx / (dz * side) * (out - 3.2);    // where he would come to the end of the walls
    if (Math.abs(mouth - ROAD_X) > HALF + 1.4) return null;
    if (target && dryAt(target.x, target.z) <= 0 && (target.z - riverZ(target.x)) * side < -1) return null;
    // Make for a place just inside the end of the way.
    const tx = ROAD_X - x, tz = riverZ(ROAD_X) - side * 3.2 - z;
    const tl = Math.hypot(tx, tz) || 1;
    const k = 0.85;
    bent.x = dx / len * (1 - k) + tx / tl * k;
    bent.z = dz / len * (1 - k) + tz / tl * k;
    const bl = Math.hypot(bent.x, bent.z) || 1;
    bent.x *= len / bl;
    bent.z *= len / bl;
    return bent;
  }

  return {
    update, keepIn, lead,
    // Whether (x, z) is on the dry bed, between the walls.
    onBed: crossing.on,
    caption: () => caption,
    song: () => sung,
    // Parting now (he lifts up his hands, and Behemoth his head).
    get rising() { return want && t < 1; },
    // Rejoicing on the far bank: the lamb leaps.
    get rejoicing() { return joy > 0; },
    // How many times he has gone over on dry ground, this visit.
    get crossings() { return crossings; },
    // …and how many of those were toward the ladder.
    get northward() { return northward; },
    get hands() { return (want && t > 0.05 && t < 1 && !on) || joy > JOY_FOR - 2.6; },
    get within() { return within; },
    get near() { return near; },
    state: () => ({
      stage: want ? (t < 1 ? 'parting' : 'parted') : t > 0 ? 'closing' : 'whole',
      open: Math.round(t * 1000) / 1000,
      on, within: Math.round(within * 100) / 100,
      times, crossings, rejoicing: joy > 0,
      road: { x: ROAD_X, z: riverZ(ROAD_X) },
      fish: FISH,
      leaps: leap.times, leaping: leap.s >= 0,
      drawn: walls.visible,
    }),
  };
}
