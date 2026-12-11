// "That this may be a sign among you, that when your children ask their
// fathers in time to come, saying, What mean ye by these stones? Then ye
// shall answer them, That the waters of Jordan were cut off... and these
// stones shall be for a memorial" (Joshua 4:6-7).
//
// v49: the first time he goes over the river on dry ground toward the
// ladder (parting.js), twelve stones out of the midst of it are set up on the far bank, beside
// the road to the ladder: they come up one upon another as he steps ashore,
// in time with the timbrel. They stand there ever after — this device
// remembers it (`camino_stones`) — so whoever comes again finds that they
// have been this way. If storage is blocked they stand for the visit.
//
// One draw call, and none until they stand. Its own seeded stream.

import * as THREE from 'three';
import { heightAt, riverZ } from './terrain.js';
import { ROAD_X } from './parting.js';
import { mulberry32, clamp } from '../util.js';

const KEY = 'camino_stones';
const X = ROAD_X + 1.9;            // beside the road, on the ladder's side of the river
const PAST = 6.1;                  // metres past the river's middle
const FIRST = 0.35, EACH = 0.24;   // seconds before the first stone comes up, and between them
const RISE = 0.5;                  // …and for each to come to rest
// The heap, course by course: how many stones, how far out, how high.
const COURSES = [[5, 0.56, 0.17], [4, 0.36, 0.50], [2, 0.17, 0.83], [1, 0, 1.13]];
const TONES = [0x9C9384, 0x8A8E90, 0xB2A68E, 0x7E7F7C];

export function createMemorial(scene, { onStand = () => {} } = {}) {
  const rng = mulberry32(20260873);

  // One water-worn stone, its corners knocked about a little.
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.16 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 - x * 2.2);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();

  const z = riverZ(X) + PAST;
  const at = new THREE.Vector3(X, heightAt(X, z), z);
  const stones = [];
  const color = new THREE.Color();
  const tints = [];
  COURSES.forEach(([count, out, high], c) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + c * 0.7 + (rng() - 0.5) * 0.25;
      const x = X + Math.sin(a) * out, sz = z + Math.cos(a) * out;
      const s = (c === 3 ? 0.27 : 0.31) * (0.92 + rng() * 0.2);
      stones.push({
        x, z: sz, y: (c === 0 ? heightAt(x, sz) : at.y) + high,
        scale: new THREE.Vector3(s * 1.12, s * 0.68, s),
        turn: new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 0.3, rng() * 6.28, (rng() - 0.5) * 0.3)),
      });
      tints.push(TONES[Math.floor(rng() * TONES.length)]);
    }
  });
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ flatShading: true }), stones.length);
  stones.forEach((_, i) => mesh.setColorAt(i, color.setHex(tints[i])));

  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const size = new THREE.Vector3();
  // Set every stone as it is `secs` after the heap began to rise.
  function place(secs) {
    stones.forEach((s, i) => {
      const k = clamp((secs - FIRST - i * EACH) / RISE, 0, 1);
      // Up a little past its full size, and back to it.
      const grown = k === 0 ? 0 : k === 1 ? 1 : 1 + 1.9 * Math.pow(k - 1, 3) + 0.9 * Math.pow(k - 1, 2);
      pos.set(s.x, s.y - (1 - k) * 0.35, s.z);
      mesh.setMatrixAt(i, m.compose(pos, s.turn, size.copy(s.scale).multiplyScalar(Math.max(grown, 1e-4))));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  const whole = FIRST + stones.length * EACH + RISE;
  place(whole);
  mesh.computeBoundingSphere();
  scene.add(mesh);

  const spot = { pos: at.clone().setY(at.y + 0.8), name: "Ha'avanim ha'eleh", label: 'what mean these stones?', kind: 'stones' };
  let stands = false;
  try { stands = localStorage.getItem(KEY) === '1'; } catch (_) { /* each visit, then */ }
  let rising = -1;          // seconds since they began to rise, or -1
  mesh.visible = stands;
  if (stands) onStand(spot);

  return {
    at: { x: at.x, z: at.z },
    // over: how many times he has gone over on dry ground to the ladder's
    // side (where they stand, so that he sees them rise), this visit.
    update(dt, over) {
      if (!stands && over > 0) {
        stands = true;
        rising = 0;
        mesh.visible = true;
        onStand(spot);
        try { localStorage.setItem(KEY, '1'); } catch (_) { /* for this visit alone */ }
      }
      if (rising < 0) return;
      rising += dt;
      place(rising);
      if (rising >= whole) rising = -1;
    },
    state: () => ({ stones: stands ? stones.length : 0, rising: rising >= 0, x: at.x, z: at.z }),
  };
}
