// The land: gently rolling low-poly ground, rising to a soft rim at the
// garden's edge (the fog swallows anything beyond), with a riverbed carved
// along a meandering curve — "a river went out of Eden to water the garden;
// and from thence it was parted, and became into four heads" (Genesis 2:10).
// West of the parting the river runs whole; east of the garden it fans into
// four channels that carve through the rim and vanish into the mist. One
// analytic height function is shared by the mesh, the character, the camera,
// and every planted thing, so they always agree.

import * as THREE from 'three';
import { lerp, mulberry32, smoothstep } from '../util.js';

export const GARDEN_RADIUS = 50;   // how far the walk may wander
const SIZE = 170;                  // ground plane extent (edges hide in fog)
const SEGMENTS = 64;

// The river's centreline: z as a gentle function of x. Upstream this is the
// whole river; past the parting it is the spine the four heads fan out from.
export function riverZ(x) {
  return Math.sin(x * 0.055) * 9 + 14;
}

// Where the parting begins, how far the fan takes to open, and where each
// head rides across it (in multiples of the growing gap).
const SPLIT_X = 22;
const FAN_LENGTH = 32;
const HEADS = [-1.5, -0.5, 0.5, 1.5];

// The river's cross-section at x: four channel centrelines and their shared
// half-width. Upstream the four lie edge to edge, tiling the one wide course
// exactly (4 × 1.3 = the old 5.2-wide river), so land and water stay seamless
// where the parting begins; eastward the gap grows and each head narrows.
export function riverCourse(x) {
  const t = smoothstep(SPLIT_X, SPLIT_X + FAN_LENGTH, x);
  const ease = t * t;
  const zc = riverZ(x);
  const gap = 1.3 + ease * 16;
  return {
    centers: HEADS.map(h => zc + h * gap),
    halfWidth: 0.65 + ease * 1.05,
  };
}

// Distance from (x, z) to the edge of the river's course — 0 anywhere on it.
// The bed and the sandy banks are carved by this, whatever the water does.
function courseDist(x, z) {
  const { centers, halfWidth } = riverCourse(x);
  let d = Infinity;
  for (const zc of centers) d = Math.min(d, Math.abs(z - zc));
  return Math.max(0, d - halfWidth);
}

// v49 (Isaiah 43:16, "which maketh a way in the sea, and a path in the mighty
// waters"): while the river stands parted (parting.js), the bed between the
// walls of water is dry ground. `fn(x, z)` gives how far a place on it is
// from the standing water — 0 anywhere else — or it is null while the river
// runs whole.
let dryWay = null;
export function setDryWay(fn) { dryWay = fn; }
// No place on the dry way ever counts as further than this from the water:
// short of every rule for where a thing may be planted, or graze, or make
// its home, so nothing is ever left standing in the river when it closes.
export const DRY_MOST = 1.3;

// Distance from (x, z) to the nearest water's edge — 0 anywhere on water.
// Every planting rule, every creature and every step he takes shares this
// measure, so wherever the waters part all of them find dry ground at once.
export function riverEdgeDist(x, z) {
  const d = courseDist(x, z);
  return dryWay && d < DRY_MOST ? Math.max(d, dryWay(x, z)) : d;
}

// The crossing: six stepping stones ford the river north of the sacred
// trees, where a walk from the heart of the garden meets the water. They
// live in the height function itself, so the walker truly climbs onto them.
// Their whole footprint sits between two terrain grid columns (x ≈ 7.97 and
// 10.63 at 64 segments over 170), so no ground vertex ever lands on a stone
// — the mesh stays smooth and the stones render as their own geometry.
export const CROSSING = [
  { x: 9.15, z: 15.9 },
  { x: 9.50, z: 16.9 },
  { x: 9.20, z: 17.9 },
  { x: 9.45, z: 18.9 },
  { x: 9.10, z: 19.9 },
  { x: 9.40, z: 20.9 },
];
const STONE_TOP = -0.18;   // proud of the ripples (crest ≈ -0.4), below the banks

function crossingLift(x, z) {
  let h = -Infinity;
  for (const s of CROSSING) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < 0.9) h = Math.max(h, STONE_TOP - 1.4 * smoothstep(0.38, 0.9, d));
  }
  return h;
}

export function heightAt(x, z) {
  // Rolling meadow.
  let h = 1.5 * Math.sin(x * 0.085) * Math.cos(z * 0.07)
        + 0.8 * Math.sin(x * 0.16 + 1.7) * Math.sin(z * 0.13 + 0.6);

  // A calm clearing at the heart of the garden, where the two trees stand.
  const r = Math.hypot(x, z);
  h = lerp(0.25, h, smoothstep(6, 13, r));

  // The rim: land rises toward the edges so the horizon is always garden.
  h += smoothstep(40, 58, r) * 3.2;

  // The riverbed — one course through the garden, four heads past the
  // parting — blended smoothly into the banks.
  h = lerp(-1.3, h, smoothstep(0, 3.4, courseDist(x, z)));

  // The stepping stones of the crossing rise from the bed (cheap gate box
  // first — heightAt is called for every mesh vertex and every footstep).
  if (x > 8 && x < 10.7 && z > 14.8 && z < 22) h = Math.max(h, crossingLift(x, z));

  return h;
}

// Meadow palette, chosen per-face for the classic faceted low-poly look.
const SAND = new THREE.Color(0xD9C58C);
const GRASS_LO = new THREE.Color(0x5E9B54);
const GRASS_HI = new THREE.Color(0x8CC072);
const GRASS_DRY = new THREE.Color(0x9FB56A);

// v49: the road through the river (parting.js). Where the waters part, the
// bed is walked on in plain sight, and the land's own wide triangles (2.7 m
// across) stand as much as half a metre off the ground he really walks on.
// So the ground there is drawn in triangles four times finer, each corner
// set at the true height — but along the edge of the patch on the wide
// triangles' own straight sides, so no seam shows.
const CELL = SIZE / SEGMENTS;
const FORD_CELLS = { x0: 31, x1: 33, z0: 35, z1: 40 };   // grid lines: x ±2.7, z 8.0 to 21.3
const FORD_FINE = 4;
const gridAt = i => i * CELL - SIZE / 2;
function inFord(x, z) {
  return x > gridAt(FORD_CELLS.x0) && x < gridAt(FORD_CELLS.x1)
    && z > gridAt(FORD_CELLS.z0) && z < gridAt(FORD_CELLS.z1);
}
function fordGround(add) {
  const own = mulberry32(20260871);   // its own stream: no draw taken from the garden's
  const { x0, x1, z0, z1 } = FORD_CELLS;
  const nx = (x1 - x0) * FORD_FINE, nz = (z1 - z0) * FORD_FINE;
  const at = (i, j) => {
    const x = gridAt(x0 + i / FORD_FINE), z = gridAt(z0 + j / FORD_FINE);
    let y = heightAt(x, z);
    if (i === 0 || i === nx) {
      const k = Math.floor(j / FORD_FINE), f = j / FORD_FINE - k;
      y = lerp(heightAt(x, gridAt(z0 + k)), heightAt(x, gridAt(z0 + Math.min(k + 1, z1 - z0))), f);
    } else if (j === 0 || j === nz) {
      const k = Math.floor(i / FORD_FINE), f = i / FORD_FINE - k;
      y = lerp(heightAt(gridAt(x0 + k), z), heightAt(gridAt(x0 + Math.min(k + 1, x1 - x0)), z), f);
    }
    return [x, y, z];
  };
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const a = at(i, j), b = at(i, j + 1), d = at(i + 1, j), e = at(i + 1, j + 1);
      for (const [p, q, r] of (i + j) % 2 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]]) {
        add([...p, ...q, ...r], (p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3, own);
      }
    }
  }
}

export function createTerrain(scene, rng) {
  let geo = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).toNonIndexed();
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  }

  // Per-face colours: all three vertices of a triangle share one tone.
  const c = new THREE.Color();
  function tone(cx, cy, cz, rng) {
    const nearRiver = 1 - smoothstep(0, 2.7, riverEdgeDist(cx, cz));
    const high = smoothstep(1.2, 4.2, cy);

    c.copy(GRASS_LO).lerp(GRASS_HI, smoothstep(-0.5, 1.6, cy) * 0.9 + rng() * 0.1);
    c.lerp(GRASS_DRY, high * 0.55);          // paler on the rim heights
    c.lerp(SAND, nearRiver);                 // sandy banks along the water
    c.offsetHSL(0, 0, (rng() - 0.5) * 0.045); // faceted shimmer
    return c;
  }
  const verts = [], colors = [];
  for (let f = 0; f < pos.count; f += 3) {
    const cx = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3;
    const cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const cz = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    tone(cx, cy, cz, rng);   // (always, so the garden's own stream of draws is unchanged)
    if (inFord(cx, cz)) continue;   // the road through the river has finer ground (below)
    for (let v = f; v < f + 3; v++) {
      verts.push(pos.getX(v), pos.getY(v), pos.getZ(v));
      colors.push(c.r, c.g, c.b);
    }
  }
  fordGround((tri, cx, cy, cz, own) => {
    tone(cx, cy, cz, own);
    verts.push(...tri);
    for (let v = 0; v < 3; v++) colors.push(c.r, c.g, c.b);
  });
  geo.dispose();
  geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();   // non-indexed → true per-face normals

  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(mesh);

  // The crossing's stones as seen: one instanced mesh of low seven-sided
  // drums, each turned and squashed a little, tops flush with the height
  // function's plateaus so feet and stone always agree.
  const stones = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.52, 0.66, 1.24, 7),
    new THREE.MeshLambertMaterial({ color: 0xB3A78D, flatShading: true }),
    CROSSING.length,
  );
  {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    for (let i = 0; i < CROSSING.length; i++) {
      const c = CROSSING[i];
      e.set(0, (i * 2.39) % (Math.PI * 2), 0);
      s.set(1 + (i % 3) * 0.08, 1, 0.92 + ((i + 1) % 3) * 0.08);
      m.compose(new THREE.Vector3(c.x, STONE_TOP - 0.62, c.z), q.setFromEuler(e), s);
      stones.setMatrixAt(i, m);
    }
  }
  scene.add(stones);

  return { mesh, heightAt, riverZ, radius: GARDEN_RADIUS };
}
