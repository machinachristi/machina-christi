// The land rising out of the deep (v53, Genesis 1:9-11, 24): one small rule
// given to every shape in the garden, so that when the beginning is shown
// (beginning.js) the garden's own ground, trees and beasts come up in a ring
// that widens from its heart, instead of a likeness of them being drawn.
//
// Every built-in three.js material works out where each corner of a shape
// goes with the same few lines (its "project_vertex" part). A rule is added
// to the end of those lines: beyond a certain ring, a corner stands so far
// below its own place; inside the ring, it is where it always is. The ring
// is one set of four numbers shared by them all, so raising the whole land
// is a matter of changing one number a frame. While the first number is 0,
// the rule does nothing.
//
// Making drawing code ready is slow on a slow phone, and the rule is more of
// it: a second and a half more, while the visitor waits at the gate, if every
// shape had it from the start. So the lines are written here but left out,
// until `teach` tells the garden's shapes to take them in. That is done once,
// the first time the beginning is shown, under the dark before it, where the
// pause is not seen; whoever never comes to the stone never pays for it.
//
// This file must be read before any material is first drawn, since that is
// when its settings are handed out; garden.js imports it first. Shapes with
// drawing code wholly their own (ShaderMaterial, Sprite) do not have the
// rule, and beginning.js keeps them out of sight instead.

import * as THREE from 'three';

// Whether the rule is on (0 or 1), and how far out the ring has come for the
// ground, for what grows on it, and for the beasts: metres from the heart.
// (A plain typed array: three.js gives each material a copy of its settings,
// but hands a plain array round uncopied, so this one is the same for all.)
export const rising = new Float32Array(4);

// The heart of it: between the two sacred trees.
export const HEART = { x: 0.1, z: 0.15 };
// How wide the ring's own slope is for the ground, and how deep it lies.
export const GROUND_SLOPE = 18;
export const GROUND_DEEP = 11;

const f = n => n.toFixed(2);

THREE.ShaderChunk.logdepthbuf_pars_vertex += /* glsl */`
#ifdef RISES
  uniform vec4 uRising;
#endif
`;
THREE.ShaderChunk.project_vertex += /* glsl */`
#ifdef RISES
  if (uRising.x > 0.5) {
    vec4 riseAt = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      riseAt = instanceMatrix * riseAt;
    #endif
    riseAt = modelMatrix * riseAt;
    // (Not the sky, nor the clouds, nor those on their way up from the sea.)
    float riseFar = distance(riseAt.xz, vec2(${f(HEART.x)}, ${f(HEART.z)}));
    if (riseAt.y < 45.0 && riseFar < 170.0 && modelMatrix[3].y > -12.0) {
      #if RISES == 1
        float riseK = clamp((riseFar - uRising.y) / ${f(GROUND_SLOPE)} + 1.0, 0.0, 1.0);
        float riseBy = -${f(GROUND_DEEP)} * riseK * riseK;
      #elif RISES == 2
        float riseK = clamp((riseFar - uRising.w) / 8.0 + 1.0, 0.0, 1.0);
        float riseBy = -30.0 * riseK * riseK + 1.1 * sin(3.14159 * min(riseK * 4.0, 1.0));
      #else
        float riseK = clamp((riseFar - uRising.z) / 11.0 + 1.0, 0.0, 1.0);
        float riseBy = -20.0 * riseK * riseK + 0.9 * sin(3.14159 * min(riseK * 4.0, 1.0));
      #endif
      mvPosition.xyz += viewMatrix[1].xyz * riseBy;
      gl_Position = projectionMatrix * mvPosition;
    }
  }
#endif
`;
for (const lib of Object.values(THREE.ShaderLib)) {
  if (lib.vertexShader && lib.vertexShader.includes('#include <project_vertex>')) lib.uniforms.uRising = { value: rising };
}

const GROUND = 1, BEAST = 2, GROWING = 3;

// Gives the rule to everything in the garden that can have it: `ground`, the
// materials of the ground and of the water on it; `beasts`, the things that
// come up as beasts; all the rest as what grows, but for `not` (the sky's).
export function teach(scene, { ground, beasts, not }) {
  const seen = new Set();
  const give = (material, as) => {
    if (!material || seen.has(material)) return;
    seen.add(material);
    if (material.isShaderMaterial || material.isSpriteMaterial) return;
    material.defines = { ...material.defines, RISES: as };
    material.needsUpdate = true;
  };
  for (const m of ground) give(m, GROUND);
  for (const root of beasts) root.traverse((o) => { if (o.layers.mask === 1) give(o.material, BEAST); });
  const sky = new Set(not);
  for (const root of scene.children) if (!sky.has(root)) root.traverse(o => give(o.material, GROWING));
}
