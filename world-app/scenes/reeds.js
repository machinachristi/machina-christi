// Reeds and rushes (the banks grown soft with swaying green). Along the
// river's margins — the shallow, sandy verge between open water and dry
// meadow — stand clumps of tall thin blades that lean and sway together on
// the same slow wind that moves the wider garden. They tie the water to the
// land, and they are the first sign of the river: seen swaying at the bank
// before the water itself comes into view. Their placement rides the very
// same riverCourse() the terrain is carved from, so a reed never stands in
// open water nor out on the dry meadow — always on the living edge.

import * as THREE from 'three';
import { riverCourse, riverEdgeDist, heightAt, POOL, poolReach } from './terrain.js';
import { mulberry32 } from '../util.js';
import { gustAt } from './wind.js';

// The stretch of bank that falls within the seen garden; past this the river
// runs on into the fog and reeds there would only be drawn for no one.
const X_MIN = -44;
const X_MAX = 34;
const CLUMPS = 30;          // clusters of blades along the banks
const PER_CLUMP = 3;        // blades to a clump

export function createReeds(scene) {
  // Own seeded stream, independent of the garden's shared planting rng, so
  // adding the reeds shifts nothing already planted (trees, creatures, motes).
  const rng = mulberry32(20260708);

  // Gather bank points: walk the stretch, and for a scatter of x's drop a
  // clump just off the water on one of the four heads' banks.
  const blades = [];
  let guard = 0;
  while (blades.length < CLUMPS * PER_CLUMP && guard++ < CLUMPS * 40) {
    const x = X_MIN + rng() * (X_MAX - X_MIN);
    const { centers, halfWidth } = riverCourse(x);
    const head = Math.floor(rng() * centers.length);
    const side = rng() < 0.5 ? -1 : 1;
    // Just beyond the water's edge, in the shallow verge (still low ground).
    const off = halfWidth + 0.15 + rng() * 0.7;
    const cz = centers[head] + side * off;
    // Guard against a neighbouring head's channel falling right here.
    if (riverEdgeDist(x, cz) < 0.05) continue;
    for (let k = 0; k < PER_CLUMP; k++) {
      const bx = x + (rng() - 0.5) * 0.5;
      const bz = cz + (rng() - 0.5) * 0.5;
      blades.push({
        x: bx, z: bz,
        y: heightAt(bx, bz),
        h: 0.55 + rng() * 0.7,
        lean: (rng() - 0.5) * 0.14,
        phase: rng() * Math.PI * 2,
        rate: 0.7 + rng() * 0.5,
        yaw: rng() * Math.PI * 2,
      });
    }
  }

  // v50: rushes round the still pool (terrain.js), on a stream of their
  // own, so the river's stay where they stood: a few clumps just up from its
  // water on the far side and at the two ends, and the near side, toward
  // where he starts, left open, so the water is seen.
  {
    const own = mulberry32(20261214);
    const ARCS = [[-2.6, -1.2], [-0.9, 0.2], [2.2, 3.4]];   // radians round its middle
    for (const [a0, a1] of ARCS) {
      for (let c = 0; c < 2; c++) {
        const a = a0 + own() * (a1 - a0);
        const r = poolReach(a) + 0.15 + own() * 0.3;
        const cx = POOL.x + Math.cos(a) * r, cz = POOL.z + Math.sin(a) * r;
        for (let k = 0; k < 4; k++) {
          const bx = cx + (own() - 0.5) * 0.7, bz = cz + (own() - 0.5) * 0.7;
          blades.push({
            x: bx, z: bz, y: heightAt(bx, bz),
            h: 0.7 + own() * 0.8, lean: (own() - 0.5) * 0.14,
            phase: own() * Math.PI * 2, rate: 0.7 + own() * 0.5, yaw: own() * Math.PI * 2,
          });
        }
      }
    }
  }

  // One thin tapered blade, its base translated to the origin so a per-blade
  // scale grows it upward and a per-blade tilt sways it from the root.
  const geo = new THREE.ConeGeometry(0.055, 1, 4).translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(
    geo,
    new THREE.MeshLambertMaterial({ flatShading: true }),
    blades.length,
  );

  const lo = new THREE.Color(0x6E8F4A);
  const hi = new THREE.Color(0x9DB06A);
  const c = new THREE.Color();
  for (let i = 0; i < blades.length; i++) {
    c.copy(lo).lerp(hi, rng());
    mesh.setColorAt(i, c);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  // Instances spread along the whole river; the base blade's bounding sphere
  // sits at the origin, so leave culling off rather than trust it.
  mesh.frustumCulled = false;
  scene.add(mesh);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();

  let t = 0;
  // `walker` (v9, the walker's wake): reeds within arm's reach lean away from
  // whoever passes among them, and spring gently back behind them.
  // `cycleT` (v10, the cool of the day): as the evening gust's leading edge
  // sweeps through, the same stand leans toward it and trembles harder —
  // the first sign of the wind, seen at the water's edge before it's heard.
  function update(dt, walker = null, cycleT = 0.1) {
    t += dt;
    for (let i = 0; i < blades.length; i++) {
      const b = blades[i];
      const gust = gustAt(cycleT, b.x);
      // The reed leans on the wind: a slow base tilt plus a small quick
      // tremor, both swelling as the gust passes this stand.
      const sway = b.lean + Math.sin(t * b.rate + b.phase) * (0.12 + gust * 0.22)
                 + Math.sin(t * 2.6 + b.phase) * (0.03 + gust * 0.05);
      let tx = 0, tz = -gust * 0.4;   // the gust itself leans every blade toward +x
      if (walker) {
        const dx = b.x - walker.x;
        const dz = b.z - walker.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 1.69) {   // within 1.3 of the walker
          const d = Math.sqrt(d2) || 0.001;
          const push = (1 - d / 1.3) * 0.55;
          tx += (dz / d) * push;    // +x rotation leans the tip toward +z
          tz += -(dx / d) * push;   // −z rotation leans the tip toward +x
        }
      }
      // World-frame tilt applied after the blade's own yaw, so the lean away
      // from the walker points the same way whichever way the blade faces.
      e.set(sway + tx, 0, sway * 0.6 + tz);
      q.setFromEuler(e).multiply(qYaw.setFromAxisAngle(Y_AXIS, b.yaw));
      p.set(b.x, b.y, b.z);
      s.set(1, b.h, 1);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  update(0);   // seat the blades before the first (pre-ready) frame renders
  return { update, count: blades.length };
}
