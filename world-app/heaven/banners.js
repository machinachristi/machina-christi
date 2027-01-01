// "He brought me to the banqueting house, and his banner over me was love"
// (Song of Solomon 2:4).
//
// v54: two tall banners of silk stand over his place at the table, one on
// either hand. When the table is laid on before him up the middle of heaven
// (table.js, feast.js), banners spring up with it all the way, two and two, to
// the front of the multitude: a pole of gold rising out of the glass, and the
// silk let down from it, its colour going round from rose through gold and
// green to blue and violet, and to rose again. They hang over the heads of the
// saints' first ranks and leave the middle open, so that the light of the
// glory is at the end of them. The silk stirs in a wind of its own, and billows
// as the joy goes by.
//
// One draw call, every banner the same one set up over and over, its rising,
// its letting down and its stirring worked out on the graphics chip. Nothing
// in it is random.

import * as THREE from 'three';
import { clamp } from '../util.js';
import { TABLE } from './layout.js';
import { FEAST_GLSL, LENGTH } from './table.js';

const EVERY = 4.05;            // metres from one pair to the next
const POLE_X = 2.72;           // at the street's edge, before the saints' first row
const POLE_H = 6.9;
const TOP = 6.45;              // where the silk hangs from…
const DROP = 3.75;             // …and how long it is
const WIDE = 1.12;
const ARM = 0.1;               // the silk begins this far out from the pole

// The silks, round the colours from rose to rose.
const SILKS = [0xD9365E, 0xE8553F, 0xF0832E, 0xF3B12C, 0xC9BE35, 0x7DB745, 0x35A667, 0x22A39A, 0x2B8FC9, 0x3E66D0, 0x6A4FC4, 0x9A45B5, 0xC93C93];

export function createBanners(scene, u) {
  // ── One banner: pole, arm and finials of gold, and the silk.
  const pos = [], cloth = [], index = [];
  const add = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position;
    const from = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      cloth.push(-1, 0);
      index.push(from + i);
    }
  };
  add(new THREE.CylinderGeometry(0.035, 0.055, POLE_H, 6, 1, true).translate(0, POLE_H / 2, 0));
  add(new THREE.CylinderGeometry(0.026, 0.026, WIDE + 0.26, 5, 1, true).rotateZ(Math.PI / 2).translate((WIDE + 0.26) / 2 - 0.06, TOP + 0.03, 0));
  add(new THREE.OctahedronGeometry(0.13, 0).scale(0.8, 1.35, 0.8).translate(0, POLE_H + 0.12, 0));
  add(new THREE.OctahedronGeometry(0.06, 0).translate(WIDE + 0.24, TOP + 0.03, 0));
  const COLS = 5, ROWS = 12;
  const from = pos.length / 3;
  for (let r = 0; r <= ROWS; r++) {
    for (let c = 0; c <= COLS; c++) {
      pos.push(ARM + WIDE * c / COLS, TOP - DROP * r / ROWS, 0);
      cloth.push(c / COLS, r / ROWS);
      if (r < ROWS && c < COLS) {
        const a = from + r * (COLS + 1) + c, b = a + 1, d = a + COLS + 1, e = d + 1;
        index.push(a, d, b, b, d, e);
      }
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aCloth', new THREE.Float32BufferAttribute(cloth, 2));
  geo.setIndex(index);

  // ── Where each stands: two and two, the nearest first.
  const PAIRS = Math.floor((TABLE.to - TABLE.from - 1) / EVERY) + 1;
  const at = [], tint = [];
  const c = new THREE.Color();
  for (let i = 0; i < PAIRS; i++) {
    for (const side of [-1, 1]) {
      // Each of a pair a little before the other, so that they wave apart.
      at.push(side, TABLE.from + 0.35 + i * EVERY, i === 0 ? 1 : 0, i * 1.7 + (side > 0 ? 2.3 : 0));
      c.set(SILKS[i % SILKS.length]);
      tint.push(c.r, c.g, c.b);
    }
  }
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  geo.setAttribute('aSilk', new THREE.InstancedBufferAttribute(new Float32Array(tint), 3));
  geo.instanceCount = 2;

  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...u },
    fog: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec2 aCloth;     // across the silk and down it, 0..1; or −1 for the gold
      attribute vec4 aAt;        // which side, where along, whether it always stands, its moment
      attribute vec3 aSilk;
      ${FEAST_GLSL}
      varying vec2 vCloth;
      varying vec3 vSilk;
      varying vec3 vWorld;
      varying float vJoy;
      varying float vOpen;
      #include <fog_pars_vertex>
      void main() {
        float s = along(aAt.y);
        // The pole comes up as the cloth passes, and then the silk is let down.
        float up = aAt.z > 0.5 ? 1.0 : come(s - 2.4, 3.2);
        // (The last of them as the cloth comes to its end.)
        float done = 6.0 * smoothstep(${(LENGTH - 7).toFixed(1)}, ${LENGTH.toFixed(1)}, uFront);
        float open = aAt.z > 0.5 ? 1.0 : smoothstep(0.0, 1.0, (uFront + done - s - 1.0) / 5.5);
        vJoy = joy(s);
        vOpen = open;
        vCloth = aCloth;
        vSilk = aSilk;
        vec3 p = position;
        if (aCloth.x >= 0.0) {
          float v = aCloth.y;
          p.y = ${TOP.toFixed(2)} - ${DROP.toFixed(2)} * v * open;
          // Stirring: more the lower down it, and the farther from its pole.
          float free = v * (0.35 + 0.65 * aCloth.x);
          float t = uTime + aAt.w;
          p.z += free * (0.26 * sin(t * 1.5 - v * 3.4 - aCloth.x * 2.2) + 0.1 * sin(t * 3.1 - v * 6.5 + aCloth.x * 3.0));
          p.x += free * 0.09 * sin(t * 1.1 - v * 2.6);
          p.z += free * vJoy * 0.95;
          p.y += free * vJoy * 0.3;
        }
        p.y *= up;
        p.x = aAt.x * (${POLE_X.toFixed(2)} + p.x);
        p.z += aAt.y;
        vWorld = p;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        // (Not yet risen, it is nowhere at all.)
        if (up < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vCloth;
      varying vec3 vSilk;
      varying vec3 vWorld;
      varying float vJoy;
      varying float vOpen;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        vec3 v = normalize(cameraPosition - vWorld);
        if (dot(n, v) < 0.0) n = -n;
        vec3 col;
        vec3 gold = mix(vec3(0.66, 0.37, 0.08), vec3(1.0, 0.8, 0.36), 0.5 + 0.5 * n.y + 0.25 * n.z);
        if (vCloth.x < 0.0) {
          col = gold;
        } else {
          float x = vCloth.x, y = vCloth.y;
          // Its foot is cut in two tails.
          float tails = 1.0 - 0.13 * (1.0 - abs(2.0 * x - 1.0));
          if (y > tails) discard;
          // The light of the glory comes through it, and runs along its folds.
          float through = 0.62 + 0.22 * abs(n.z) + 0.34 * n.x + 0.2 * n.y;
          // It hangs in long folds from the arm, closer together at the top.
          float fold = sin(x * 21.0 + 2.2 * sin(y * 2.4 + vWorld.y) ) * (0.5 + 0.5 * (1.0 - y));
          through += 0.09 * fold;
          col = vSilk * through;
          // Thin, it is paler where the light is behind it, and deepens below.
          col = mix(col, vSilk * 0.55 + vec3(0.42, 0.38, 0.32), 0.22 * (1.0 - 0.7 * y) * (0.7 + 0.3 * fold));
          col *= 1.0 - 0.16 * y;
          // A border of gold, and a sun of it worked in the middle, with the
          // light going out from it.
          float ex = min(x, 1.0 - x) * ${WIDE.toFixed(2)};
          float ey = min(y, (tails - y)) * ${DROP.toFixed(2)};
          float e = min(ex, ey);
          float w = fwidth(e) + 0.004;
          float edge = 1.0 - smoothstep(0.045 - w, 0.045 + w, e);
          edge += (smoothstep(0.085 - w, 0.085 + w, e) - smoothstep(0.1 - w, 0.1 + w, e));
          vec2 q = vec2((x - 0.5) * ${WIDE.toFixed(2)}, (y - 0.36) * ${DROP.toFixed(2)});
          float r = length(q);
          float rays = 0.5 + 0.5 * cos(atan(q.y, q.x + 1e-5) * 12.0);
          float wr = fwidth(r) + 0.004;
          float sun = 1.0 - smoothstep(0.15 - wr, 0.15 + wr, r);
          sun += (smoothstep(0.19 - wr, 0.19 + wr, r)) * (1.0 - smoothstep(0.27 + 0.1 * rays - wr, 0.27 + 0.1 * rays + wr, r)) * smoothstep(0.35, 0.6, rays);
          col = mix(col, gold * 1.05, clamp(edge + sun, 0.0, 1.0));
        }
        col += vec3(1.0, 0.85, 0.5) * vJoy * 0.28;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);

  let count = 2;
  return {
    // front: metres of the cloth laid. Only the banners it has come to are drawn.
    update(front) {
      const pairs = front > TABLE.set + 0.01 ? clamp(Math.ceil((front - 0.35 + 2.4) / EVERY) + 1, 1, PAIRS) : 1;
      count = pairs * 2;
      geo.instanceCount = count;
    },
    count: () => count,
    of: PAIRS * 2,
  };
}
