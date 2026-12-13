// The river alive: low-poly water lying in the carved bed, built from the
// same riverCourse() the terrain carves — one course through the garden,
// parted into four heads east of it (Genesis 2:10). The surface is four
// narrow strips that tile the wide course edge-to-edge upstream and fan
// apart past the parting, and its vertices ripple downstream every frame,
// so the water visibly flows toward the heads. The still pool behind where
// he starts (v50) is in the same mesh, and keeps still.

import * as THREE from 'three';
import { riverCourse, POOL, POOL_Y, POOL_MOST } from './terrain.js';
import { way, WAY_GLSL } from './parting.js';

const SURFACE_Y = -0.5;   // between the bed (-1.3) and the banks — wadable
const X_MIN = -90;
const X_MAX = 90;
const STEP_X = 3;                    // sampling pitch along the flow
const ACROSS = [-1, -0.4, 0.4, 1];   // cross-section, as fractions of halfWidth

// The flowing surface: two waves travelling downstream (+x) and a soft
// cross-ripple. Amplitudes sum to ±0.1, so the water never climbs the banks
// (y = 0) nor drains below the bed (y = -1.3).
function surfaceY(x, z, t) {
  return SURFACE_Y
    + 0.050 * Math.sin(x * 0.55 - t * 2.2 + z * 0.30)
    + 0.030 * Math.sin(x * 1.40 - t * 3.5 + z * 0.80)
    + 0.020 * Math.sin(z * 1.20 + t * 0.90);
}

export function createWater(scene) {
  // Non-indexed triangles: computeVertexNormals then gives true per-face
  // normals, so the rippling surface glints facet by facet like the terrain.
  const verts = [];
  const sections = Math.round((X_MAX - X_MIN) / STEP_X);

  for (let head = 0; head < 4; head++) {
    for (let i = 0; i < sections; i++) {
      const xA = X_MIN + i * STEP_X;
      const xB = X_MIN + (i + 1) * STEP_X;
      const a = riverCourse(xA);
      const b = riverCourse(xB);
      for (let c = 0; c < ACROSS.length - 1; c++) {
        const zA0 = a.centers[head] + ACROSS[c] * a.halfWidth;
        const zA1 = a.centers[head] + ACROSS[c + 1] * a.halfWidth;
        const zB0 = b.centers[head] + ACROSS[c] * b.halfWidth;
        const zB1 = b.centers[head] + ACROSS[c + 1] * b.halfWidth;
        verts.push(
          xA, SURFACE_Y, zA0, xA, SURFACE_Y, zA1, xB, SURFACE_Y, zB0,
          xA, SURFACE_Y, zA1, xB, SURFACE_Y, zB1, xB, SURFACE_Y, zB0,
        );
      }
    }
  }

  // v50: the still pool (terrain.js), in the same mesh and so no more to
  // draw: a disc of facets laid at its level, wide enough that its rim lies
  // buried under the bank all the way round, the land itself drawing its
  // shore. Each ring is turned a little from the one inside it, so the
  // facets do not line up.
  const poolFrom = verts.length;
  {
    const SEG = 18;
    const RINGS = [0, 0.35, 0.7, 1].map(f => f * (POOL_MOST + 0.4));
    const at = (k, ring) => {
      const a = (k % SEG) / SEG * Math.PI * 2 + ring * 0.17;
      return [POOL.x + Math.cos(a) * RINGS[ring], POOL_Y, POOL.z + Math.sin(a) * RINGS[ring]];
    };
    for (let ring = 0; ring < RINGS.length - 1; ring++) {
      for (let k = 0; k < SEG; k++) {
        if (ring === 0) { verts.push(...at(0, 0), ...at(k + 1, 1), ...at(k, 1)); continue; }
        verts.push(...at(k, ring), ...at(k + 1, ring), ...at(k + 1, ring + 1));
        verts.push(...at(k, ring), ...at(k + 1, ring + 1), ...at(k, ring + 1));
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
    color: 0x4E8FB8,
    transparent: true,
    opacity: 0.84,
  }));
  // v49 (Isaiah 43:16): where the river stands parted, its surface is gone
  // from between the walls of water (parting.js says where).
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.uWay = way;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWayXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWayXZ = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vWayXZ;\n${WAY_GLSL}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (wayDry(vWayXZ)) discard;');
  };
  scene.add(mesh);

  // The sky mirrored (v9): the water wears the hour's colour — day-blue under
  // the sun, deepening toward a dark night-blue as the stars come out.
  const DAY_TONE = new THREE.Color(0x4E8FB8);
  const NIGHT_TONE = new THREE.Color(0x20304E);

  let t = 0;
  function update(dt, night = 0) {
    t += dt;
    mesh.material.color.lerpColors(DAY_TONE, NIGHT_TONE, night);
    const arr = geo.attributes.position.array;
    for (let i = 0; i < poolFrom; i += 3) {
      arr[i + 1] = surfaceY(arr[i], arr[i + 2], t);
    }
    // The pool is still water: only the faintest breath moves over it.
    for (let i = poolFrom; i < arr.length; i += 3) {
      arr[i + 1] = POOL_Y + 0.012 * Math.sin(arr[i] * 0.9 + t * 0.6) + 0.008 * Math.sin(arr[i + 2] * 1.3 - t * 0.45);
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }

  return { mesh, update };
}
