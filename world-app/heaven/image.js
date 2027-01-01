// The King and Queen of Heaven (AB#204): "a throne was set in heaven, and one
// sat on the throne" (Revelation 4:2); "upon thy right hand did stand the
// queen in gold of Ophir" (Psalm 45:9). Christ crowns His Mother.
//
// The figures are Jacopo Torriti's, from the apse of Saint Mary Major in Rome
// (1295), faces and all; they were never drawn or redrawn by AI. Only the
// colour of skin and hair, a little shade and clearness in the faces and
// hands, and the emerald ring are new. (Photograph: Jastrow, Wikimedia
// Commons, public domain.)
//
// It does what a mosaic does, with light. The image is 126,303 small lights
// laid along the lines of the drawing. Each leans its own way, so others wake
// as he walks; a slow light runs along the folds of the robes; the gold has
// light behind it, and life moving in that light, for the image is only a
// sign of Them. It is soft from the ladder and clear when he stands before
// it. THE FIGURES NEVER MOVE. Only the light does.
//
// It is five draws and next to no triangles: the veil (the golden air, in the
// shape of an apse, with the soft picture under the lights), its back (never
// seen: it hides what passes behind the gold), all the lights together, their
// glow on the glass, and the seven lamps. From far off only a share of the
// lights is drawn. Its files (heaven/light/) are fetched in the background,
// and it is all made ready before any of it is shown; until then, or if the
// files never come, heaven stands without it.
//
// When heaven answers him, the light behind the image swells, and a wave of
// brightness goes out from it through the choirs.
//
// LOCKED: the weekly update-world routine may never edit this file or
// heaven/light/ (the World Diff Guard, guard 4, enforces it). How Christ and
// His Mother are shown changes only by hand.

import * as THREE from 'three';
import { breathe, mulberry32, smoothstep } from '../util.js';

// Where things stand, in metres. The image hangs in a half-dome of golden
// air: the apse of a church, but with no walls (Revelation 21:22).
const CENTRE = new THREE.Vector3(0, 8, 52);            // the middle of the dome
const DOME = 20;                                       // its radius
const EYE = new THREE.Vector3(0, 2.2, 40);             // the image is drawn true from here
const LIFT = THREE.MathUtils.degToRad(33);             // how far up one looks to it
const HALF = THREE.MathUtils.degToRad(17.3);           // from its middle to its ring
const AXIS = new THREE.Vector3(0, Math.sin(LIFT), Math.cos(LIFT));
const UP = new THREE.Vector3(0, Math.cos(LIFT), -Math.sin(LIFT));
const RIGHT = new THREE.Vector3(-1, 0, 0);

// The middle of the image on the dome, and two directions round it.
const out = EYE.clone().sub(CENTRE), along = out.dot(AXIS);
const middle = EYE.clone().addScaledVector(AXIS, -along + Math.sqrt(along * along - out.lengthSq() + DOME * DOME));
const A0 = middle.sub(CENTRE).normalize(), A1 = new THREE.Vector3(1, 0, 0), A2 = new THREE.Vector3().crossVectors(A0, A1).normalize();
const RING = 9.98 / DOME;                              // the ring, as an angle from the dome's middle

const LARGEST = 0.008673752658069134;                  // the largest piece, for unpacking
const STILL = [0, 0.5, 0.8, 1];                        // how still a piece keeps: faces keep stillest

// (Browsers keep these for a month: give them a new ?v= whenever they change.)
const PIECES_URL = new URL('./light/pieces.bin?v=1', import.meta.url);
const UNDER_URL = new URL('./light/under.jpg?v=1', import.meta.url);
const PIECE = 10;              // bytes: where it lies (4), its turn, its size, its colour (3), how golden and how still
const SPARKS = 0.07;           // this share of the pieces are seen as sparks while the rest are on their way
const FAR_SHARE = 0.12;        // and from far off only this share of them is drawn at all
// Where drawing it all is too much for the phone it is spared: fewer pieces,
// each a little larger, over more of the soft picture, and no life behind.
const SPARED_SHARE = 0.4;
// What is see-through is drawn in this order: the glory and the multitude
// (glory.js), then the image before them, and after it whatever may pass in
// front of it — his prayer's smoke, the lights of the dance, the nations.
const ORDER = { veil: 1.3, back: 1.4, glow: 1.5, lights: 1.6, lamps: 1.7 };
const BEHIND_HIM = 10.5;       // m the view keeps behind him (camera-rig.js)
const SLOW = 0.042;            // s a frame takes, on the whole, that is too long
const SLOW_FOR = 3;            // s of that before it is spared (for the rest of the visit)

const SHARED = `
  uniform vec3 uE, uAx, uRt, uUp, uC, uA0, uA1, uA2;
  uniform float uTan, uTime, uGather, uBehind, uSpare;`;

const VEIL_VERTEX = `
  varying vec3 vP;
  void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

const VEIL_FRAGMENT = `
  precision highp float;
  ${SHARED}
  uniform sampler2D tUnder;
  uniform float uShown;
  varying vec3 vP;

  vec2 h2(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  // Bright gold goes toward pale gold, never toward lemon.
  vec3 warm(vec3 c) {
    float m = max(c.r, max(c.g, c.b));
    if (m > .86) {
      vec3 h = c / m;
      c = mix(h * (.86 + .14 * (1. - exp(-(m - .86) * 2.2))), vec3(1., .955, .80), smoothstep(1., 2.6, m) * .8);
    }
    return c;
  }
  // What is on the far side: a great light, its rays, and a moving multitude of lights.
  vec3 behind(vec3 P, vec3 V) {
    vec3 Q = P + V * ((78. - P.z) / max(V.z, .25));
    vec2 c = Q.xy - vec2(0., 24.5);
    float d = length(c), a = atan(c.y, c.x);
    vec3 L = vec3(1., .91, .70) * (.95 * exp(-d * d * .0042) + .42 * exp(-d * .045));
    float ray = pow(.5 + .5 * sin(a * 18. + uTime * .05 + sin(a * 5. - uTime * .09) * 1.6), 2.) * .6
              + pow(.5 + .5 * sin(a * 31. - uTime * .07), 3.) * .4;
    L *= .66 + .95 * ray * smoothstep(5., 15., d);
    // (Each light keeps inside a square of its own and is dark at its edge, so
    // only one has to be looked at in each of the two depths.)
    if (uSpare < 1.) for (int k = 0; k < 2; k++) {
      float s = k == 0 ? 4.2 : 2.7, z = k == 0 ? 75. : 88.;
      vec3 W = P + V * ((z - P.z) / max(V.z, .25));
      vec2 g = W.xy / s + vec2(0., -uTime * (k == 0 ? .05 : .03));
      g.x += .5 * mod(floor(g.y), 2.);
      vec2 id = floor(g), h = h2(id + float(k) * 41.);
      vec2 o = .5 + .13 * vec2(sin(uTime * (.3 + h.x * .4) + h.y * 40.), cos(uTime * (.25 + h.y * .4) + h.x * 40.)) - fract(g);
      float q = dot(o, o), edge = smoothstep(.135, .0, q);
      L += (1. - uSpare) * step(.5, h.x + h.y) * mix(vec3(1., .80, .44), vec3(1., .97, .9), h.y)
         * (exp(-q * 42.) * .9 + edge * edge * .40) * (.55 + .45 * sin(uTime * (.6 + h.x) + h.x * 50.));
    }
    return L;
  }
  void main() {
    vec3 V = normalize(vP - cameraPosition);
    vec3 n = normalize(vec3(vP.x - uC.x, max(vP.y - uC.y, 0.), vP.z - uC.z));
    if (dot(V, n) < 0.) discard;
    float near = acos(clamp(dot(n, uA0), -1., 1.)) * 20. - 9.98;      // metres out from the ring
    float lit = exp(-max(near, 0.) * .085);
    vec3 deep = mix(vec3(.235, .098, .012), vec3(.58, .330, .052), smoothstep(-.1, 1., n.y * .35 + lit * .8));
    vec3 b = behind(vP, V);
    vec3 c = deep * (.98 + .5 * lit) + b * vec3(1., .72, .30) * (.10 + .44 * uBehind);
    c += vec3(1., .78, .40) * exp(-abs(near) * 1.5) * (.25 + .9 * uBehind) * .26;

    // The image itself, soft, under its lights. Light going by behind it shines through.
    vec3 D = vP - uE;
    float dz = dot(D, uAx);
    vec2 q = vec2(dot(D, uRt), dot(D, uUp)) / max(dz, .01) / uTan;
    float rq = length(q);
    if (dz > 0. && rq < 1.) {
      vec3 im = texture2D(tUnder, q * .4785 + .5).rgb;
      float shown = smoothstep(.0, .6, uGather) * smoothstep(1., .992, rq), own = smoothstep(.56, .95, uGather);
      vec3 blaze = vec3(1., .76, .36) * (.92 + .34 * (1. - rq));
      float bl = min(dot(b, vec3(.33)), 1.5);
      vec3 body = im * (mix(1.10, .58, own * (1. - .75 * uSpare)) + .08 * uBehind + .50 * uBehind * bl) + b * vec3(1., .70, .30) * (.010 + .022 * uBehind);
      c = mix(mix(c, blaze, (1. - rq * .55) * .95), body, shown);
    }
    // The river of life goes out from under it (Revelation 22:1).
    float fall = smoothstep(1.9, .2, abs(vP.x) - .25 * (1. - vP.y / 11.)) * smoothstep(11.4, 9.5, vP.y) * step(60., vP.z);
    if (fall > 0.) {
      float s = 0.;
      vec2 w = vec2(vP.x * 2.6, vP.y * .32 + uTime * .55), id = floor(w), f = fract(w);
      for (int i = -1; i <= 1; i++) {
        vec2 h = h2(id + vec2(float(i), 0.));
        float x = (f.x - float(i) - h.x) * 3.2;   // (squared by hand: pow() of a number below 0 is undefined)
        s += exp(-x * x) * (.4 + .6 * sin((f.y + h.y) * 6.283));
      }
      c = mix(c, vec3(.74, .93, 1.) * (.86 + .34 * s), fall * .74);
    }
    float a = smoothstep(.0, 6.5, vP.z - uC.z) * .985;
    a *= smoothstep(-.6, 2.4, vP.y + 4. * smoothstep(8., 18., vP.z - uC.z));
    gl_FragColor = vec4(warm(c), max(a, 0.) * uShown);
    #include <colorspace_fragment>
  }`;

const LIGHTS_VERTEX = `
  ${SHARED}
  uniform float uH, uShown, uSince;
  attribute vec4 a1, a2, a3;
  varying float vO;
  varying vec3 vC;
  varying vec4 vS;
  varying vec2 vR;
  void main() {
    float seed = a3.z, orb = a3.x, g = 1., size, out1 = 1., answer = 0.;
    vec3 P;
    vec2 dir = vec2(cos(a1.z), sin(a1.z)), q = a1.xy;
    if (orb < .5) {
      // A piece of the image: it finds its own place, in its own time.
      float late = .46 * fract(seed * 7.13) * (1. - .35 * a3.y);
      g = smoothstep(late, late + .42, uGather);
      float s = 1. - g, r = length(q), th = atan(q.y, q.x) + s * (.25 + .9 * fract(seed * 3.7));
      vec2 q2 = vec2(cos(th), sin(th)) * (r + s * (.10 + .55 * fract(seed * 5.1)) * (1.1 - r));
      vec3 d = normalize(uAx + uTan * (q2.x * uRt + q2.y * uUp)), o = uE - uC;
      float b = dot(o, d), t = -b + sqrt(b * b - dot(o, o) + 400.);
      P = uE + d * (t * .996 + s * (-1.5 - 3. * fract(seed * 9.7)));
      size = a1.w * t * uTan * (1. + .35 * uSpare);
    } else {
      // A light of the choirs, going round.
      float al = a1.x, ph = a1.y + a1.z * uTime;
      P = uC + 19.93 * (cos(al) * uA0 + sin(al) * (cos(ph) * uA1 + sin(ph) * uA2));
      if (P.y < uC.y) P.xz = uC.xz + normalize(P.xz - uC.xz) * 19.93;
      // Heaven's answer goes out through them, as through the multitude.
      float d = ((al - .499) * 20. + 2. - uSince * 12.) / 3.2;
      answer = exp(-d * d) * (1. - smoothstep(4., 5.5, uSince));
      size = a1.w * (.50 + .36 * fract(seed * 13.7)) * (1. + .55 * answer);
      out1 = smoothstep(.2, 7., P.z - uC.z) * smoothstep(.1, 1.6, P.y);
    }
    vec4 mv = viewMatrix * vec4(P, 1.);
    gl_Position = projectionMatrix * mv;
    vec3 V = normalize(P - cameraPosition);
    float px = size * projectionMatrix[1][1] * uH / -mv.z;

    // Each leans its own way, and answers as you move…
    vec3 lean = vec3(fract(seed * 17.1) - .5, fract(seed * 29.7) - .5, fract(seed * 41.3) - .5);
    float glint = pow(.5 + .5 * cos(dot(V, lean) * 95. + seed * 6.283 + uTime * .16 * (.4 + seed)), 22.);
    // …and a slow light runs along the rows of the drawing.
    float wave = pow(.5 + .5 * sin(dot(q, dir) * 30. + sin(q.x * 9. + q.y * 7.) * 1.6 - uTime * .9), 6.);

    float gold = a2.w, still = step(.75, a3.y);
    float lum = mix(.98, .86, gold) + gold * (.26 * wave + 1.15 * glint)
              + (1. - gold) * (1. - still) * (.10 * wave + .35 * glint) + still * .05 * glint;
    if (orb > .5) {
      float h = fract(seed * 7.7);
      lum = .40 + .62 * h * h * h + .14 * sin(uTime * (.5 + seed) + seed * 40.) + 1.7 * glint
          + .30 * pow(.5 + .5 * sin(a1.x * 9. - uTime * .55 + a1.y * 2.), 4.) + .75 * exp(-(a1.x - .507) * 9.);
      lum += 1.1 * answer;
    }
    lum *= 1. + .16 * uBehind * gold;
    if (orb < .5) lum *= 1. + uBehind * (1. - .6 * still)
      * (.30 * pow(.5 + .5 * sin(q.x * 3.1 + uTime * .31) * sin(q.y * 2.6 - uTime * .23 + 1.), 2.) + .10 * exp(-dot(q, q) * 1.6));

    // On the way in it is a spark; in its place it takes its own colour.
    float own = smoothstep(.56, .95, uGather) * smoothstep(.5, .98, g);
    vC = mix(vec3(1., .80, .42) * (.9 + .8 * glint), a2.rgb * lum, orb > .5 ? 1. : own);
    vC = mix(vC, vec3(1.12, 1.03, .80), .75 * answer);   // (pale gold, never lemon)
    float halo = orb > .5 ? .20 + .9 * glint : gold * glint * .9;
    vO = max(orb, 1. - own);
    float show = orb > .5 ? out1
      : max(mix(.55 * a3.w * smoothstep(.0, .3, uGather), 1., own), .9 * gold * glint * smoothstep(.3, .9, g));
    float want = px * (orb > .5 ? 3.0 : 1.12 + max(1.5 * step(.5, halo), 1.5 * step(.02, vO)));
    gl_PointSize = clamp(want, 1.6, 64.);
    vS = vec4(px / gl_PointSize, halo, show * min(1., pow(want / 1.6, 2.)), gl_PointSize);
    vR = orb > .5 ? vec2(1., 0.) : dir;
    vS.z *= uShown;
    if (show * uShown < .004) gl_Position = vec4(2., 2., 2., 1.);
  }`;

const LIGHTS_FRAGMENT = `
  precision highp float;
  varying float vO;
  varying vec3 vC;
  varying vec4 vS;
  varying vec2 vR;
  void main() {
    vec2 p = (gl_PointCoord - .5) * vec2(1., -1.) * 2.;
    float r0 = length(p);
    p = vec2(p.x * vR.x + p.y * vR.y, -p.x * vR.y + p.y * vR.x) / vS.x * vec2(.94, 1.12);
    vec2 a = abs(p);
    float e = pow(a.x * a.x * a.x + a.y * a.y * a.y, 1. / 3.), w = 2.2 / (vS.w * vS.x) + .10;
    float core = mix(1. - smoothstep(1. - w, 1. + w * .35, e), exp(-e * e * 1.5) * (1. - smoothstep(.8, 1., r0)), smoothstep(0., .6, vO));
    float h = vS.y * pow(max(0., 1. - r0), 2.2) * .55;
    gl_FragColor = vec4(vC * (1.10 - .24 * min(e * e, 1.)), 1.);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * core * (1. - .25 * vO) + vec3(1., .82, .48) * h, core * (1. - .78 * vO)) * vS.z;
  }`;

// Where the walker is, in hearing of the image: 0 at the ladder, 1 before it.
const nearness = z => 0.5 + 0.05 * smoothstep(-12, 27, z) + 0.45 * smoothstep(29, 42, z);
// …and where he would stand for the view to be where it is, looking this way.
const _way = new THREE.Vector3();
const viewFrom = view => (view && view.getWorldDirection(_way).z > 0.5 ? view.position.z + BEHIND_HIM : -Infinity);
const ANSWER = 0.8;    // how much the light behind swells when heaven answers

// Heaven's way to it: fetched and set up in the background, never in heaven's
// way. `forced`: a test asking how heaven stands when it cannot come;
// `forceSpare`: asking to see it as a slow phone does. `prepare(thing, scene,
// pictures)`: main.js's way to make a thing's shaders ready, and its pictures,
// without drawing it and without holding up the page.
export function createImage(scene, { forced = false, forceSpare = false, prepare = null } = {}) {
  let set = null, failed = false;
  (async () => {
    if (forced) throw new Error('forced (debug=imageError)');
    const [bytes, under] = await Promise.all([
      fetch(PIECES_URL).then(r => {
        if (!r.ok) throw new Error(`pieces ${r.status}`);
        return r.arrayBuffer();
      }),
      new THREE.TextureLoader().loadAsync(UNDER_URL.href),
    ]);
    if (!bytes.byteLength || bytes.byteLength % PIECE) throw new Error('pieces cut short');
    under.colorSpace = THREE.SRGBColorSpace;
    under.anisotropy = 4;
    await breathe();
    const made = await setLights(new Uint8Array(bytes), under);
    // All made ready first, then shown together: coming late, it does not
    // catch his step (AB#199).
    if (prepare) {
      try { await prepare(made.parts, scene, [under]); } catch (_) { /* made ready as it is drawn, then */ }
    }
    for (const part of [...made.parts.children]) {
      scene.add(part);   // (unseen as yet, uShown being 0: one at a time, for their numbers go to the chip as each is first drawn)
      await breathe();
    }
    set = made;
  })().catch(err => {
    failed = true;
    console.warn('heaven: the image could not come, so heaven stands without it —', err && err.message ? err.message : err);
  });

  let shown = 0, gather = 0;
  let last = 0, mean = 0, slowFor = 0, spared = forceSpare, spare = 0;
  function mindSpeed() {
    const now = performance.now() / 1000, took = now - last;
    last = now;
    if (spared || took > 1) return;       // (longer than that, he was away)
    mean += (took - mean) * 0.1;
    slowFor = mean > SLOW ? slowFor + took : 0;
    if (slowFor > SLOW_FOR) spared = true;
  }
  return {
    // walker: his position; view: the camera, which may go up to the image
    // without him (the feast); flare: how brightly heaven answers (0..1), and
    // since: for how many seconds.
    update(dt, time, walker, { view = null, flare = 0, since = 1e6 } = {}) {
      if (!set) return;
      mindSpeed();
      spare = spared ? Math.min(1, spare + dt / 2) : 0;
      // It comes up out of the light, and gathers as he draws near.
      shown = Math.min(1, shown + dt / 2.5);
      const near = Math.max(walker ? walker.z : 0, viewFrom(view));
      gather += (nearness(near) - gather) * (1 - Math.exp(-1.1 * dt));
      const u = set.uniforms;
      u.uTime.value = time;
      u.uShown.value = shown;
      u.uSpare.value = spare;
      u.uGather.value = gather;
      u.uBehind.value = 0.35 + 0.35 * smoothstep(33, 43, near) + ANSWER * flare;
      u.uSince.value = since;
      set.share(FAR_SHARE + (1 - FAR_SHARE) * smoothstep(0.5, 0.56, gather), 1 + (SPARED_SHARE - 1) * spare);
    },
    state: () => ({
      ready: !!set, failed, spared, shown: +shown.toFixed(3), gather: +gather.toFixed(3),
      behind: set ? +set.uniforms.uBehind.value.toFixed(3) : 0,
      pieces: set ? set.pieces : 0, drawn: set ? set.drawn() : 0,
    }),
  };
}

// The apse's shape, `r` metres round its middle: a half-dome on a round wall,
// open to the south. `from`: how far north of the middle it begins.
function apse(r, N, M, from = 0) {
  const P = [], I = [], wide = Math.acos(from / r);
  for (let i = 0; i <= N; i++) {
    const a = (i / N * 2 - 1) * wide;
    for (let j = 0; j <= M; j++) {
      const k = j / M, e = Math.max(0, (k - 0.25) / 0.75) * Math.PI / 2;
      P.push(Math.sin(a) * Math.cos(e) * r, k < 0.25 ? k / 0.25 * CENTRE.y : CENTRE.y + Math.sin(e) * r, CENTRE.z + Math.cos(a) * Math.cos(e) * r);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j;
    I.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  shape.setIndex(I);
  return shape;
}

async function setLights(bytes, under) {
  const parts = new THREE.Group();
  const u = {
    uE: { value: EYE }, uAx: { value: AXIS }, uRt: { value: RIGHT }, uUp: { value: UP }, uC: { value: CENTRE },
    uA0: { value: A0 }, uA1: { value: A1 }, uA2: { value: A2 }, uTan: { value: Math.tan(HALF) },
    uTime: { value: 0 },       // seconds
    uGather: { value: 0 },     // 0 a blaze, 1 every piece in its place
    uSpare: { value: 0 },      // 1 when it is spared, for a slow phone
    uBehind: { value: 0.35 },  // how strong the light on the far side is
    uSince: { value: 1e6 },    // seconds since heaven last answered him
    uShown: { value: 0 }, uH: { value: 400 }, tUnder: { value: under },
  };

  // The veil: golden air in the shape of an apse.
  const veil = new THREE.Mesh(apse(DOME, 64, 30), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: VEIL_VERTEX, fragmentShader: VEIL_FRAGMENT,
  }));
  veil.frustumCulled = false;
  veil.renderOrder = ORDER.veil;
  parts.add(veil);

  // Its back: no colour, only how far off it is, so that what goes by on the
  // far side of the gold is not drawn over it. (Only where the gold is thick,
  // and a little way behind it.)
  const back = new THREE.Mesh(apse(DOME + 0.6, 24, 10, 3.5), new THREE.MeshBasicMaterial({
    side: THREE.BackSide, transparent: true, colorWrite: false, fog: false,   // (BackSide: as seen from within)
  }));
  back.frustumCulled = false;
  back.renderOrder = ORDER.back;
  parts.add(back);

  // The choirs: rows of lights going round the image, no two alike.
  const roll = mulberry32(20270101), choir = [];
  for (let al = RING + 0.008, row = 0; al < 2.25; row++) {
    const far = (al - RING) * DOME, size = 0.19 + 0.25 * Math.min(1, far / 22) + (row % 6 === 5 ? 0.07 : 0);
    const count = Math.max(8, Math.round(2 * Math.PI * Math.sin(Math.min(al, 3.1)) * DOME / (size * 1.16)));
    const pace = (row % 2 ? -1 : 1) * (0.016 + 0.010 * roll()) / (1 + far * 0.05), from = roll() * 6.28;
    for (let i = 0; i < count; i++) choir.push([al + (roll() - 0.5) * 0.42 * size / DOME, from + (i + (roll() - 0.5) * 0.5) / count * 2 * Math.PI, pace, size]);
    al += size * 1.13 / DOME;
  }

  // The pieces of the image, unpacked, and the choirs after them: one draw for them all.
  await breathe();
  const n = bytes.length / PIECE, all = n + choir.length, c = new THREE.Color();
  const a1 = new Float32Array(all * 4), a2 = new Float32Array(all * 4), a3 = new Float32Array(all * 4);
  choir.forEach((light, j) => {
    const t = roll();
    a1.set(light, j * 4);
    a2.set([1, 0.74 + 0.22 * t, 0.32 + 0.50 * t * t, 1], j * 4);
    a3.set([1, 0, roll(), 0], j * 4);
  });
  // (The pieces lie shuffled in their file, so any first share of them is
  // spread over the whole image.)
  for (let i = 0; i < n; i++) {
    if (i % 30000 === 29999) await breathe();
    const k = i * PIECE, to = (choir.length + i) * 4;
    const x = (bytes[k] | bytes[k + 1] << 8) / 65535 * 2 - 1, y = (bytes[k + 2] | bytes[k + 3] << 8) / 65535 * 2 - 1;
    const rim = Math.hypot(x, y) > 0.981;             // the outermost row is a row of gold lights
    a1.set([x, y, bytes[k + 4] / 256 * 2 * Math.PI, bytes[k + 5] / 255 * LARGEST], to);
    if (rim) c.setRGB(1, 0.80, 0.36, THREE.SRGBColorSpace);
    else c.setRGB(bytes[k + 6] / 255, bytes[k + 7] / 255, bytes[k + 8] / 255, THREE.SRGBColorSpace);
    a2.set([c.r, c.g, c.b, rim ? 1 : (bytes[k + 9] >> 4) / 15], to);
    a3.set([0, STILL[bytes[k + 9] >> 2 & 3], roll(), i < n * SPARKS ? 1 : 0], to);
  }
  const shape = new THREE.BufferGeometry();
  // (The shader finds each light's place from these; `position` is only there
  // because three.js counts by it, and the sphere so that it need not.)
  shape.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(all), 1));
  shape.boundingSphere = new THREE.Sphere(CENTRE.clone(), DOME + 5);
  shape.setAttribute('a1', new THREE.BufferAttribute(a1, 4));
  shape.setAttribute('a2', new THREE.BufferAttribute(a2, 4));
  shape.setAttribute('a3', new THREE.BufferAttribute(a3, 4));
  const lights = new THREE.Points(shape, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, vertexShader: LIGHTS_VERTEX, fragmentShader: LIGHTS_FRAGMENT,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  }));
  const size = new THREE.Vector2();
  lights.onBeforeRender = renderer => { u.uH.value = renderer.getDrawingBufferSize(size).y / 2; };
  lights.frustumCulled = false;
  lights.renderOrder = ORDER.lights;
  parts.add(lights);

  // Its light on the sea of glass before it (Revelation 15:2).
  const glowShape = new THREE.CircleGeometry(30, 64);
  glowShape.rotateX(-Math.PI / 2);
  glowShape.translate(0, 0.05, CENTRE.z);
  const glow = new THREE.Mesh(glowShape, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, vertexShader: VEIL_VERTEX,
    fragmentShader: `
      precision highp float;
      ${SHARED}
      uniform float uShown;
      varying vec3 vP;
      void main() {
        vec2 d = vP.xz - uC.xz;
        float r = length(d), inside = smoothstep(20.3, 19.6, r), back = smoothstep(-16., 15., d.y);
        float s = .5 + .5 * sin(vP.x * 3. + sin(vP.z * 1.7 + uTime * .3) * 1.4) * sin(vP.z * 2.3 - uTime * .22);
        vec3 c = mix(vec3(.93, .66, .24), vec3(1., .88, .56), .35 + .5 * s);
        float side = smoothstep(1.35, 2.6, abs(vP.x));
        gl_FragColor = vec4(c, uShown * inside * back * back * (.34 + .55 * smoothstep(10., 20., r)) * side);
        #include <colorspace_fragment>
      }`,
  }));
  glow.renderOrder = ORDER.glow;
  parts.add(glow);

  // "Seven lamps of fire burning before the throne" (Revelation 4:5), low under
  // the crown of the Tree of Life.
  const lampSpots = [];
  for (let i = -3; i <= 3; i++) lampSpots.push(Math.sin(i * 0.2) * 15.5, 3.3 + Math.abs(i) * 0.12, 52 + Math.cos(i * 0.2) * 9.5);
  const lampShape = new THREE.BufferGeometry();
  lampShape.setAttribute('position', new THREE.Float32BufferAttribute(lampSpots, 3));
  const lamps = new THREE.Points(lampShape, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uH, uTime, uShown;
      varying float vF;
      void main() {
        vec4 mv = viewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mv;
        vF = (.88 + .12 * sin(uTime * 3.1 + position.x * 5.)) * uShown;
        gl_PointSize = 3.3 * projectionMatrix[1][1] * uH / -mv.z;
      }`,
    fragmentShader: `
      varying float vF;
      void main() {
        vec2 p = gl_PointCoord - .5;
        p.y = -p.y;
        p.x *= 1. + 2.2 * max(p.y, -.1);
        float f = exp(-dot(p * vec2(13., 6.6), p * vec2(13., 6.6)));
        float g = exp(-length(p) * 9.) * .5 * (1. - smoothstep(.35, .5, length(p)));
        gl_FragColor = vec4(vec3(1., .95, .78) * f * 1.35 + vec3(1., .60, .20) * g, 1.) * vF;
      }`,
  }));
  lamps.frustumCulled = false;
  lamps.renderOrder = ORDER.lamps;
  parts.add(lamps);

  let drawn = all;
  return {
    parts,
    uniforms: u,
    pieces: n,
    drawn: () => drawn,
    share(k, most) {
      drawn = choir.length + Math.ceil(n * Math.min(k, most));
      shape.setDrawRange(0, drawn);
    },
  };
}
