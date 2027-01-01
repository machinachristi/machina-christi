// Adam or Eve — "naked and unashamed" (Genesis 2:25) — built from abstracted
// low-poly primitives: dignity through simplicity. A uniform skin tone over
// simple capsule forms reads as iconography, not anatomy; there is nothing to
// model carefully because there is no detail at all. The walk cycle is
// procedural (sine-swung limbs keyed to speed), so no rigs and no binary
// model files — every future change to the figure stays a readable diff.

import * as THREE from 'three';
import { clamp, damp, shortestAngle, smoothstep, mergeColored, mergeGeos } from './util.js';
import { riverEdgeDist, poolEdgeDist, POOL_Y } from './scenes/terrain.js';

// Two gaits, not a continuous speed (v25, Psalm 37:23): any input is the
// steady walk, and only a clearly extended drag (or Shift) the quickened
// pace. Each pace holds constant for as long as the input does.
const WALK_SPEED = 3.0;     // m/s, the steady walk
const QUICK_SPEED = 4.6;    // m/s, the quickened pace (Isaiah 40:31)
const STRIDE_REF = 3.6;     // the speed the stride animation was drawn for
const TURN_LAMBDA = 9;      // how eagerly the body turns to face travel
// v26 (Psalm 17:5, "that my footsteps slip not"): he gathers pace at the
// old easy rate, but halts on a much quicker one, so letting go stops him
// within a short step instead of sliding on with his legs still swinging.
const START_LAMBDA = 6;
const STOP_LAMBDA = 13;
const HALTED = 0.05;        // below this he simply stands
const WALK_FREQ = 3.1;      // stride cycles per second at full speed
// v27 (Psalm 18:33, "he maketh my feet like hinds' feet, and setteth me upon
// my high places"): his body follows the ground's height on an easing, not
// frame by frame, so stepping up onto a stone of the crossing or down off
// it reads as a step rather than a jolt of half his own height in one frame.
// Rising is quicker than settling, so on a climb his feet never sink.
const RISE_LAMBDA = 30;
const SETTLE_LAMBDA = 16;
const SNAP_Y = 2.5;          // a drop this far is a teleport, not a step: take it outright
// Climbing Jacob's ladder (Genesis 28:12, AB#106): while he is on it, realm.js
// sets where he is, and here the limbs only keep the rungs — hands reaching
// up in turn, feet stepping up after them.
const CLIMB_FREQ = 0.85;     // hand-over-hand cycles per second at the full climb
// Lying back to look up (v34, Psalm 8:3): down onto the grass, legs out,
// then back. Getting up is quicker than lying down, and he only walks off
// once he is most of the way up.
const LIE_DOWN = 1.9;        // seconds from standing to lying back
const LIE_UP = 0.65;         // seconds from lying back to standing
const LIE_WALKS = 0.12;      // he may walk once lying back has eased below this
const LIE_SLOPE = 0.6;       // the most (radians) he lies tilted along a slope
const HIP = 0.9;             // the hips' height standing, which he lies back about
const HIP_LYING = 0.21;      // …and lying, so his back rests on the grass
// Dancing for joy (v38, Psalm 150:4, "praise him with the timbrel and
// dance"): dance.js keeps the time; here the body keeps the steps — arms
// flung up and wide, light skipping steps, two whole turns, one leap, and a
// bow at the end. The turn is the inner body's alone, so the camera holds
// still while he whirls.
// Waters to swim in (v51, Ezekiel 47:5): in heaven's river, deeper than
// this he swims — a front crawl as he goes, arms reaching over in turn and
// a flutter of the feet, his body along the water; treading water when he
// stops, upright, arms sculling out to the sides. heaven/waters.js keeps
// the same depth for the water.
const SWIM_DEPTH = 1.25;
const SWIM_PACE = 0.7;       // of his walking pace
const STROKE_FREQ = 1.15;    // arm-over-arm cycles per second at full speed
const WADE_DEEP = 0.3;       // in heaven's river, deeper than this he wades
// How he sits (v54): `hip` the height his hips come down to, `legs` and
// `arms` how far each is swung before him, `lean` how his back leans. On the
// ground by the river, his legs out before him and his hands in his lap; at
// the table in heaven, on its stool, his hands on the cloth. (On the great
// eagle's back, v46, he keeps the seat he was first given there.)
const SEATS = {
  ground: { hip: 0.15, legs: -1.46, arms: -0.6, lean: -0.1 },
  table: { hip: 0.58, legs: -0.98, arms: -0.94, lean: 0.04 },
};
export const DANCE_LEN = 5.6;        // seconds, from the first step to the bow
export const DANCE_STEP = 1 / 3.8;   // seconds a skipping step takes: left, right, left…
export const LEAP = [4.15, 4.8];     // the leap, from leaving the ground to landing
const DANCE_TURNS = 2;               // whole turns in the dance

export function createCharacter({ eve = false } = {}) {
  const skin = new THREE.MeshLambertMaterial({ color: 0xC69572, flatShading: true });
  const hair = new THREE.MeshLambertMaterial({ color: 0x3A2C1E, flatShading: true });

  const group = new THREE.Group();          // root sits at the feet
  const scale = eve ? 0.955 : 1;
  // Everything but the shadow, so that lying back (v34) can lay the whole
  // figure down at once; it stands as it always did when untouched.
  const body = new THREE.Group();
  group.add(body);

  // Torso — a single tapered capsule; shoulders slightly narrower for Eve —
  // and the head on it. Both are the one skin, so they are one mesh (v38:
  // a draw call fewer for each of the pair, the same figure).
  const torso = new THREE.Group();
  const torsoMesh = new THREE.Mesh(mergeGeos([
    new THREE.CapsuleGeometry(0.205, 0.42, 3, 8).toNonIndexed().scale(eve ? 0.9 : 1.04, 1, 1).translate(0, 0.32, 0),
    new THREE.SphereGeometry(0.155, 10, 8).toNonIndexed().translate(0, 0.88, 0),
  ]), skin);
  torso.add(torsoMesh);
  torso.position.y = 0.9;
  body.add(torso);

  // Hair. Adam: a close cap. Eve: the cap plus hair falling down the back.

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), hair);
  cap.scale.set(1, 0.72, 1);
  cap.position.set(0, 0.95, -0.03);
  torso.add(cap);
  if (eve) {
    const fall = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.38, 3, 7), hair);
    fall.position.set(0, 0.62, -0.16);
    fall.rotation.x = 0.16;
    torso.add(fall);
  }

  // Limbs pivot at shoulder/hip; meshes hang below their pivots. A leg
  // and its simple foot, grounded at its base, are one mesh (v38).
  function limb(radius, length, px, py, parent, foot = false) {
    const pivot = new THREE.Group();
    pivot.position.set(px, py, 0);
    const parts = [new THREE.CapsuleGeometry(radius, length, 3, 7).toNonIndexed().translate(0, -(length / 2 + radius), 0)];
    if (foot) parts.push(new THREE.BoxGeometry(0.11, 0.07, 0.24).toNonIndexed().translate(0, -0.845, 0.05));
    pivot.add(new THREE.Mesh(mergeGeos(parts), skin));
    parent.add(pivot);
    return pivot;
  }
  const armL = limb(0.062, 0.5, -0.285, 0.62, torso);
  const armR = limb(0.062, 0.5, 0.285, 0.62, torso);
  const legL = limb(0.082, 0.6, -0.115, 0.9, body, true);
  const legR = limb(0.082, 0.6, 0.115, 0.9, body, true);

  // A soft blob shadow grounds the figure without shadow maps.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 18),
    new THREE.MeshBasicMaterial({ color: 0x1c2814, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  group.scale.setScalar(scale);

  let speed = 0;
  let phase = 0;
  let idle = Math.random() * Math.PI * 2;
  let sitting = false;
  let seat = 0;             // 0 standing → 1 fully settled; damped, never a snap
  let seatAs = null;        // which of SEATS he sits in, or null for the eagle's back
  let toast = 0;            // v54: 0 his hand at rest → 1 his cup lifted up

  let gait = 'still';       // still | walk | quick — what the input asks for
  let align = 1;            // how nearly he faces the way he is asked to go
  let wading = false;
  let wade = 0;             // 0 on dry ground → 1 in the water; eased, for the stride
  let deepWater = false;    // v51: whether the ground's depth below 0 is water (heaven's river)
  let swimming = false;
  let swim = 0;             // 0 on his feet → 1 swimming; eased
  let stroke = 0;           // 0 treading water → 1 swimming on; eased
  let swimPhase = 0;
  let swum = false;         // whether the body is presently turned for swimming at all
  let carrying = false;
  let carry = 0;            // 0 arms free → 1 hands cupped before him; eased
  let climbing = false;
  let climb = 0;            // 0 on the ground → 1 on the rungs; eased, never a snap
  let climbRate = 1;        // how quickly he is going up or down, 0..1
  let climbPhase = 0;
  let praying = false;
  let orans = 0;            // 0 hands down → 1 lifted up in prayer; eased slowly
  let lying = false;
  let lie = 0;              // 0 standing → 1 lying back looking up; eased in and out (v34)
  let laid = false;         // whether the body is presently turned from standing at all
  let cradling = false;
  let cradle = 0;           // 0 arms free → 1 a lamb held in them at his breast (v36); eased
  let stoopTo = 0;          // how far down he is bent to the grass for it, 0..1
  let stoop = 0;
  let bend = 0;             // v47: bent down to set a seed in the ground, 0..1
  let seeded = false;       // v47: a seed in his right hand
  let beckoning = false;    // AB#201: his right hand up, calling the flock to him
  let beckon = 0;           // …eased
  let shoulder = 0;         // 0 at his breast → 1 up across his shoulders (flock.js eases it)
  let danceT = -1;          // seconds into the dance (v38), or −1 when he is not dancing
  let danceDir = 1;         // which way round he turns
  let jig = 0;              // 0 his own stance → 1 the dance's; eased in and out
  let poseT = 0;            // the moment of the dance his pose is drawn from (held once it stops)
  let whirl = 0;            // the inner body's turn about itself, radians
  let whirlFrom = 0;        // …and where it stood as this dance began
  let harping = false;      // v52: his hands on the strings of the harp
  let harpK = 0;            // …eased in and out
  let harpTo = 0.5;         // which string his hand is at, 0 the lowest → 1
  let harpHand = 0.5;       // …eased

  // Water held in his cupped hands (v27, Genesis 2:6) — shown only while he
  // carries it from the still pool (v50) to the ground he is going to water.
  const held = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 8, 6),
    new THREE.MeshLambertMaterial({ color: 0x8FC3E4, emissive: 0x2A5470, transparent: true, opacity: 0.88 }),
  );
  held.scale.set(1.3, 0.75, 1.1);
  held.position.set(0, 0.29, 0.43);
  held.visible = false;
  torso.add(held);
  // AB#202: seen from behind, as the view mostly is, his body hides his
  // hands; but cupped hands drip, and the drops fall bright at either side
  // of him, where they can be seen. One small cloud of points.
  const DRIPS = 8;
  const dripPos = new Float32Array(DRIPS * 3);
  const dripGeo = new THREE.BufferGeometry();
  dripGeo.setAttribute('position', new THREE.BufferAttribute(dripPos, 3));
  const drop = document.createElement('canvas');
  drop.width = drop.height = 32;
  const wg = drop.getContext('2d');
  const wr = wg.createRadialGradient(16, 16, 0, 16, 16, 16);
  wr.addColorStop(0, 'rgba(255, 255, 255, 1)');
  wr.addColorStop(0.4, 'rgba(190, 232, 255, 1)');
  wr.addColorStop(0.75, 'rgba(96, 176, 232, 0.85)');
  wr.addColorStop(1, 'rgba(96, 176, 232, 0)');
  wg.fillStyle = wr;
  wg.fillRect(0, 0, 32, 32);
  const drips = new THREE.Points(dripGeo, new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(drop), size: 0.17, transparent: true, depthWrite: false,
  }));
  drips.frustumCulled = false;
  drips.visible = false;
  torso.add(drips);
  function drip() {
    for (let i = 0; i < DRIPS; i++) {
      const side = i % 2 ? 1 : -1;
      const u = (idle * 1.1 + i * 0.39) % 1;      // each in its own time
      dripPos[i * 3] = side * (0.4 + 0.05 * (i % 3) + 0.05 * u);
      dripPos[i * 3 + 1] = 0.3 - 1.05 * u * u;    // falling, faster as it goes
      dripPos[i * 3 + 2] = 0.16;
    }
    dripGeo.attributes.position.needsUpdate = true;
  }
  // A fruit given into the same cupped hands (v30, Genesis 2:16) — shown
  // while he holds it, growing smaller with each bite.
  let holding = null;
  const fruitHeld = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.12, 0),
    new THREE.MeshLambertMaterial({ flatShading: true }),
  );
  // In his raised hand, held up before him to look at — which is also
  // where the follow camera can see it past his shoulder.
  fruitHeld.position.set(0.19, 0.56, 0.6);
  let lift = 0;             // 0 → 1 the hand raised with the fruit in it
  fruitHeld.visible = false;
  torso.add(fruitHeld);
  // A leaf of the Tree of Life in heaven (v37, Revelation 22:2), held up in
  // the same hand: a pointed leaf of green light, drawn only while held.
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -0.13);
  leafShape.quadraticCurveTo(0.085, -0.02, 0, 0.14);
  leafShape.quadraticCurveTo(-0.085, -0.02, 0, -0.13);
  const leafHeld = new THREE.Mesh(
    new THREE.ShapeGeometry(leafShape, 6),
    new THREE.MeshBasicMaterial({ color: 0xA8F5A0, side: THREE.DoubleSide }),
  );
  leafHeld.position.set(0.24, 0.74, 0.56);
  leafHeld.rotation.set(-0.35, 0, 0.25);
  leafHeld.scale.setScalar(1.5);
  leafHeld.visible = false;
  torso.add(leafHeld);
  // The seed of a fruit he has eaten (v47, Genesis 1:29), carried in his
  // right hand until he plants it: a small seed of gold light that goes
  // wherever the hand does — at his side as he walks, held up when he looks
  // at it, down to the ground when he sets it there.
  const glow = document.createElement('canvas');
  glow.width = glow.height = 32;
  const gg = glow.getContext('2d');
  const gr = gg.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255, 248, 220, 1)');
  gr.addColorStop(0.22, 'rgba(255, 226, 140, 0.95)');
  gr.addColorStop(0.55, 'rgba(246, 200, 100, 0.3)');
  gr.addColorStop(1, 'rgba(246, 200, 100, 0)');
  gg.fillStyle = gr;
  gg.fillRect(0, 0, 32, 32);
  // Seen from behind him (as the view mostly is), the hand that holds it is
  // half hidden by his arm or his body: the light shows through them.
  const seedHeld = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glow), transparent: true, depthWrite: false, depthTest: false,
  }));
  seedHeld.renderOrder = 5;
  seedHeld.scale.set(0.26, 0.26, 1);
  seedHeld.position.set(0.02, -0.7, 0.04);
  seedHeld.visible = false;
  armR.add(seedHeld);

  // Where a lamb lies in his arms (v36, Isaiah 40:11): high at his breast,
  // a little to his right (−x: his right is the screen's right seen from
  // behind), out before him on his forearms. The point rides the torso, so it
  // goes wherever he does — walking, wading, sitting or bent to the grass.
  const cradlePoint = new THREE.Object3D();
  cradlePoint.position.set(-0.08, 0.3, 0.38);
  torso.add(cradlePoint);
  // …and where it lies when he walks on with it: up across his shoulders
  // behind his head, "he layeth it on his shoulders, rejoicing" (Luke 15:5).
  const shoulderPoint = new THREE.Object3D();
  shoulderPoint.position.set(0, 0.66, -0.22);
  torso.add(shoulderPoint);

  // A white robe (v54): "for he hath clothed me with the garments of
  // salvation, he hath covered me with the robe of righteousness" (Isaiah
  // 61:10). It is given him in heaven when he sits down at the table set for
  // him, and he wears it there until he goes back down the ladder (main.js).
  // A piece on each part of him that moves — the body of it on his torso, a
  // sleeve on each arm, a fall of cloth on each leg — so that it goes with him
  // whatever he does; made only when it is first put on.
  let robe = null;
  let robed = false;
  let robeK = 0;            // 0 not yet → 1 on; it comes down over him in a line of light
  function sewRobe() {
    const WHITE = new THREE.Color(0xFFFDF7), GOLD = new THREE.Color(0xDDB04A);
    const turned = (outline, sides) => new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), sides).toNonIndexed();
    const band = (r0, r1, y0, y1, sides) => new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, true).toNonIndexed().translate(0, (y0 + y1) / 2, 0);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xB4AFA4, side: THREE.DoubleSide });
    // (Lit from within in its own colours, as the saints' robes are; and there
    // only above `uEdge`, a height over the ground, which is a line of light.)
    const edge = { value: 3 };
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uEdge = edge;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vUp;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n  vUp = (modelMatrix * vec4(transformed, 1.0)).y;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uEdge;\nvarying float vUp;')
        .replace('vec3 totalEmissiveRadiance = emissive;', `
          if (vUp < uEdge) discard;
          vec3 totalEmissiveRadiance = emissive * vColor.rgb + vec3(1.0, 0.85, 0.5) * 1.5 * exp(-(vUp - uEdge) * 9.0) * step(-2.5, uEdge);`);
    };
    material.customProgramCacheKey = () => 'robe';
    const piece = (parent, parts) => {
      const mesh = new THREE.Mesh(mergeColored(parts), material);
      mesh.visible = false;
      parent.add(mesh);
      return mesh;
    };
    const long = [
      { geo: turned([[0.215, -0.8], [0.17, -0.42], [0.135, -0.04]], 9), color: WHITE },
      { geo: band(0.222, 0.212, -0.805, -0.75, 9), color: GOLD },
    ];
    const sleeve = [
      { geo: turned([[0.13, -0.47], [0.1, -0.2], [0.095, 0.02], [0.06, 0.085], [0.001, 0.1]], 8), color: WHITE },
      { geo: band(0.136, 0.128, -0.475, -0.435, 8), color: GOLD },
    ];
    return {
      edge,
      pieces: [
        piece(torso, [
          { geo: turned([[0.3, -0.34], [0.262, -0.06], [0.232, 0.14], [0.238, 0.42], [0.236, 0.6], [0.17, 0.7], [0.088, 0.76]], 11), color: WHITE },
          { geo: band(0.246, 0.24, 0.07, 0.13, 11), color: GOLD },
          { geo: band(0.1, 0.085, 0.735, 0.775, 9), color: GOLD },
        ]),
        piece(armL, sleeve), piece(armR, sleeve), piece(legL, long), piece(legR, long),
      ],
    };
  }
  let robeReady = false;    // it is to be drawn once, all unseen, to be ready
  function wearRobe(dt) {
    if ((robed || robeReady) && !robe) robe = sewRobe();
    if (!robe) return;
    if (robeReady) {
      robeReady = false;
      for (const p of robe.pieces) p.visible = true;
      robe.edge.value = 1e4;   // (nothing of it is above this: not a mark is made)
      return;
    }
    robeK = robed ? Math.min(1, robeK + dt / 1.2) : 0;
    for (const p of robe.pieces) p.visible = robeK > 0;
    robe.edge.value = robeK < 1 ? group.position.y + 1.75 - 1.95 * robeK : -3;
  }

  // move: camera-space input { x: right, z: forward, |v| ≤ 1, quick? }.
  // camYaw: yaw of the camera's view line, from the rig — or null when
  // `move` is already a world-space direction (the companion's own walks).
  // keepOut (v27): optional — pushes a position out of the garden's solid
  // rock (footing.js), so he slides round the crag rather than through it.
  function update(dt, move, camYaw, heightAt, boundsRadius, keepOut = null) {
    // Seated, the figure neither walks nor turns — it rests where it is. On
    // the ladder he goes only where realm.js sets him.
    // Lying back he stays where he lies until he is mostly up again.
    lie = lying ? Math.min(1, lie + dt / LIE_DOWN) : Math.max(0, lie - dt / LIE_UP);
    if (sitting || climbing || lying || lie > LIE_WALKS) move = { x: 0, z: 0 };
    const mag = clamp(Math.hypot(move.x, move.z), 0, 1);

    if (mag > 0.001) {
      // Rotate camera-space input into the world: "drag up" is always
      // "away from the camera", whichever way the body currently faces.
      // The view's forward is (sin, cos) and — three.js's lookAt builds the
      // camera's right as up × back — its right is (−cos, sin). Until v25
      // the right was taken as (cos, −sin), so every drag or key to the
      // right walked him off to the left of the screen and the reverse
      // (Isaiah 30:21: "when ye turn to the right hand, and when ye turn to
      // the left").
      let wx = move.x, wz = move.z;
      if (camYaw !== null) {
        const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
        wx = -cos * move.x + sin * move.z;
        wz = sin * move.x + cos * move.z;
      }
      const targetYaw = Math.atan2(wx, wz);
      const off = shortestAngle(group.rotation.y, targetYaw);
      group.rotation.y += off * (1 - Math.exp(-TURN_LAMBDA * dt));
      // Turned well away from where he is asked to go, he turns before he
      // strides off (Proverbs 14:15, "the prudent man looketh well to his
      // going"): the pace is held back while he comes round, so a drag to
      // the side or behind him no longer sends him wheeling off in a wide
      // loop along the way he happened to be facing. Within ~35° it is the
      // full pace, as before.
      align = clamp((Math.cos(off) + 0.25) / 1.07, 0.18, 1);
    } else {
      align = 1;
    }

    // Wading slows the stride: below the banks the water takes its share.
    // Only in the water itself (wake.js's own test) — a dry hollow that
    // merely lies low used to slow him too, which read as his pace changing
    // for no reason on open grass (v25).
    const gx = group.position.x, gz = group.position.z, ground = heightAt(gx, gz);
    wading = (ground < -0.6 && riverEdgeDist(gx, gz) < 0.01)   // 0 on the water, give or take the seams between channels
      // …and the still pool, now he may walk into it: out where its bed
      // lies more than a little under the water, not at the shallow brink.
      || (poolEdgeDist(gx, gz) === 0 && ground < POOL_Y - 0.25);
    // v51: in heaven's river every depth below the glass is water.
    swimming = false;
    if (deepWater) {
      wading = ground < -WADE_DEEP;
      swimming = ground < -SWIM_DEPTH;
    }
    gait = mag > 0.001 ? (move.quick ? 'quick' : 'walk') : 'still';
    const pace = gait === 'quick' ? QUICK_SPEED : WALK_SPEED;
    const want = mag * pace * align * (swimming ? SWIM_PACE : wading ? 0.6 : 1);
    speed = damp(speed, want, want < speed ? STOP_LAMBDA : START_LAMBDA, dt);
    if (want === 0 && speed < HALTED) speed = 0;

    // Walk along the facing direction — turning carves smooth arcs.
    if (climbing) speed = 0;
    if (speed > 0.01) {
      group.position.x += Math.sin(group.rotation.y) * speed * dt;
      group.position.z += Math.cos(group.rotation.y) * speed * dt;

      // Keep the walk inside the garden; the rim and fog do the storytelling.
      const r = Math.hypot(group.position.x, group.position.z);
      if (r > boundsRadius) {
        group.position.x *= boundsRadius / r;
        group.position.z *= boundsRadius / r;
      }
      // Rock does not give way: he is set back out to its edge, which keeps
      // whatever part of his step ran along it — so a walk into the side of
      // the crag slides on round it instead of stopping dead.
      if (keepOut) keepOut(group.position);
    }
    if (!climbing) {
      const ground = heightAt(group.position.x, group.position.z);
      const dy = ground - group.position.y;
      group.position.y = Math.abs(dy) > SNAP_Y
        ? ground
        : damp(group.position.y, ground, dy > 0 ? RISE_LAMBDA : SETTLE_LAMBDA, dt);
    }

    // Stride: limbs swing opposite pairs; a light bob; a slight lean forward.
    // The quickened pace lengthens and quickens the stride past the walk's.
    const stride = Math.min(speed / STRIDE_REF, 1.3);
    // In the water (v27, Isaiah 43:2, "when thou passest through the
    // waters, I will be with thee") the stride itself changes, not only the
    // pace: a slower cadence, a shorter, higher-kneed step pushed through
    // the current, the body leaning into it and the arms lifted a little
    // out to the sides for balance.
    wade = damp(wade, wading ? 1 : 0, 5, dt);
    phase += dt * WALK_FREQ * Math.PI * 2 * (0.35 + 0.65 * stride) * (1 - 0.3 * wade) * (stride > 0.02 ? 1 : 0);
    idle += dt;

    const swing = Math.sin(phase) * 0.62 * stride;
    const kneeUp = 0.22 * wade * Math.min(stride * 2, 1);
    legL.rotation.x = swing * (1 - 0.3 * wade) - kneeUp * Math.max(0, -Math.sin(phase));
    legR.rotation.x = -swing * (1 - 0.3 * wade) - kneeUp * Math.max(0, Math.sin(phase));
    armL.rotation.x = -swing * 0.72 * (1 - 0.5 * wade);
    armR.rotation.x = swing * 0.72 * (1 - 0.5 * wade);

    const breathe = Math.sin(idle * 1.7) * 0.012;
    torso.position.y = 0.9 + Math.abs(Math.cos(phase)) * 0.05 * stride * (1 - 0.5 * wade) + breathe;
    torso.rotation.x = 0.10 * Math.min(stride, 1) + 0.12 * Math.max(0, stride - 1) + 0.1 * wade * Math.min(stride * 3, 1);

    // At rest the arms settle just off the body; wading, they lift out.
    armL.rotation.z = 0.10 - 0.42 * wade + Math.sin(idle * 1.7) * 0.015 * Math.max(0, 1 - stride);
    armR.rotation.z = -0.10 + 0.42 * wade - Math.sin(idle * 1.7) * 0.015 * Math.max(0, 1 - stride);

    // Sitting down: the legs swing out before him, the hands come to rest,
    // and the whole of him is let down (at the foot of this function) until
    // he is on the ground, or on his stool. Blended in and out of the walk
    // pose so it reads as a slow, natural settling — not a snap between two
    // stances.
    // (Lying back from where he sat, he keeps his seat until he is down.)
    const lowered = lie > 0.001 ? smoothstep(0, 0.5, lie) : 0;
    seat = damp(seat, sitting || (lying && seatAs && seat > 0.01 && lowered < 1) ? 1 : 0, 6, dt);
    if (seat > 0.001 && seatAs) {
      const mix = (from, to) => from * (1 - seat) + to * seat;
      legL.rotation.x = mix(legL.rotation.x, seatAs.legs);
      legR.rotation.x = mix(legR.rotation.x, seatAs.legs);
      armL.rotation.x = mix(armL.rotation.x, seatAs.arms);
      armR.rotation.x = mix(armR.rotation.x, seatAs.arms);
      torso.rotation.x = mix(torso.rotation.x, seatAs.lean);
      // His cup lifted up (v54, Psalm 116:13), his face lifted with it.
      if (toast > 0.001) {
        armR.rotation.x = armR.rotation.x * (1 - toast) - 2.55 * toast;
        armR.rotation.z = armR.rotation.z * (1 - toast) + 0.16 * toast;
        torso.rotation.x -= 0.12 * toast;
      }
    } else if (seat > 0.001) {
      const rest = 0.5 + Math.sin(idle * 1.1) * 0.03;   // faint breathing at rest
      legL.rotation.x = legL.rotation.x * (1 - seat) + 1.5 * seat;
      legR.rotation.x = legR.rotation.x * (1 - seat) + 1.5 * seat;
      armL.rotation.x = armL.rotation.x * (1 - seat) + rest * seat;
      armR.rotation.x = armR.rotation.x * (1 - seat) + rest * seat;
      torso.position.y = torso.position.y * (1 - seat) + 0.62 * seat;
      torso.rotation.x = torso.rotation.x * (1 - seat) + (-0.16) * seat;
    }

    // Lying back to look up (v34, Psalm 8:3): first down onto the grass with
    // his legs out before him, then back about his hips until he lies flat,
    // arms out on the grass and his face to the sky. The body is turned
    // about the hips and lowered with them; the legs keep along the ground
    // all the way.
    if (lie > 0.001) {
      laid = true;
      const low = smoothstep(0, 0.5, lie);
      const tilt = smoothstep(0.35, 1, lie) * Math.PI / 2;
      // On a slope he lies along it, his head neither sunk into the bank
      // behind him nor held up in the air (the water's surface counts as
      // ground for this).
      const f = group.rotation.y, fs = Math.sin(f), fc = Math.cos(f);
      const gx = group.position.x, gz = group.position.z;
      const behind = Math.max(heightAt(gx - fs * 0.88, gz - fc * 0.88), -0.5);
      const ahead = Math.max(heightAt(gx + fs * 0.9, gz + fc * 0.9), -0.5);
      const slope = clamp(Math.atan2(behind - ahead, 1.78), -LIE_SLOPE, LIE_SLOPE);
      const turn = -tilt + slope * (tilt / (Math.PI / 2));
      const hipY = HIP - (HIP - HIP_LYING) * low;
      body.rotation.x = turn;
      body.position.set(0, hipY - HIP * Math.cos(turn), -HIP * Math.sin(turn));
      const legs = (tilt - Math.PI / 2) * low;
      legL.rotation.x = legL.rotation.x * (1 - low) + legs;
      legR.rotation.x = legR.rotation.x * (1 - low) + legs;
      armL.rotation.x *= 1 - low;
      armR.rotation.x *= 1 - low;
      armL.rotation.z = armL.rotation.z * (1 - low) - 0.62 * low;
      armR.rotation.z = armR.rotation.z * (1 - low) + 0.62 * low;
      torso.rotation.x *= 1 - low;
    } else if (laid) {
      laid = false;
      body.rotation.x = 0;
      body.position.set(0, 0, 0);
    }

    // Carrying water (v27, Genesis 2:6): both hands brought together before
    // him and cupped, held there whatever his legs are doing, sitting or
    // walking, until he lets it go on the ground he came to water.
    carry = damp(carry, carrying || holding ? 1 : 0, 7, dt);
    if (carry > 0.001) {
      armL.rotation.x = armL.rotation.x * (1 - carry) - 0.9 * carry;
      armR.rotation.x = armR.rotation.x * (1 - carry) - 0.9 * carry;
      armL.rotation.z = armL.rotation.z * (1 - carry) + 0.4 * carry;
      armR.rotation.z = armR.rotation.z * (1 - carry) - 0.4 * carry;
    }
    // A lamb in his arms (v36, Isaiah 40:11): both arms brought round
    // under it at his breast, the body leaning back a little to bear it —
    // and before that, bent down to the grass to take it up.
    cradle = damp(cradle, cradling ? 1 : 0, 6, dt);
    stoop = damp(stoop, cradling ? stoopTo : bend, 9, dt);
    if (cradle > 0.001) {
      // At his breast both arms come round under it; on his shoulders both
      // hands go up to hold it there by its legs.
      const c = cradle, u = shoulder;
      armL.rotation.x = armL.rotation.x * (1 - c) + (-0.95 * (1 - u) - 2.75 * u) * c;
      armR.rotation.x = armR.rotation.x * (1 - c) + (-0.8 * (1 - u) - 2.75 * u) * c;
      armL.rotation.z = armL.rotation.z * (1 - c) + (0.42 * (1 - u) + 0.3 * u) * c;
      armR.rotation.z = armR.rotation.z * (1 - c) + (-0.36 * (1 - u) - 0.3 * u) * c;
      torso.rotation.x = torso.rotation.x * (1 - c) + (-0.06 * (1 - u) + 0.05 * u) * c;
    }
    if (stoop > 0.001) {
      // Bent at the hips, knees a little given, arms down toward the grass.
      torso.rotation.x += 0.95 * stoop;
      torso.position.y -= 0.12 * stoop;
      armL.rotation.x += 0.75 * stoop;
      armR.rotation.x += 0.75 * stoop;
      legL.rotation.x -= 0.25 * stoop;
      legR.rotation.x -= 0.25 * stoop;
    }
    // A fruit given him takes the hands' place until it is eaten; water he
    // was carrying shows again after.
    lift = damp(lift, holding ? 1 : 0, 7, dt);
    if (lift > 0.001) {
      armR.rotation.x = armR.rotation.x * (1 - lift) - 1.35 * lift;
      armR.rotation.z = armR.rotation.z * (1 - lift) - 0.15 * lift;
    }
    // In prayer (v33, Psalm 141:2, "the lifting up of my hands as the
    // evening sacrifice"): both hands lifted up and open, a little apart, and
    // the face lifted with them — coming up slowly, going down as soon as he
    // walks on.
    orans = damp(orans, praying ? 1 : 0, praying ? 2.2 : 6, dt);
    if (orans > 0.001) {
      const o = orans, sway = Math.sin(idle * 0.9) * 0.03;
      armL.rotation.x = armL.rotation.x * (1 - o) + (-2.3 + sway) * o;
      armR.rotation.x = armR.rotation.x * (1 - o) + (-2.3 - sway) * o;
      armL.rotation.z = armL.rotation.z * (1 - o) - 0.5 * o;
      armR.rotation.z = armR.rotation.z * (1 - o) + 0.5 * o;
      torso.rotation.x = torso.rotation.x * (1 - o) - 0.08 * o;
    }
    // Calling the flock (AB#201, John 10:3, "he calleth his own sheep by
    // name"): his right hand up over his head, and waved to them.
    beckon = damp(beckon, beckoning ? 1 : 0, 8, dt);
    if (beckon > 0.001) {
      armR.rotation.x = armR.rotation.x * (1 - beckon) - 2.7 * beckon;
      armR.rotation.z = armR.rotation.z * (1 - beckon) + (0.28 + 0.3 * Math.sin(idle * 11)) * beckon;
    }
    // Playing the harp (v52, Psalm 33:2): both hands lifted before him to the
    // strings, the near one going to whichever sounds.
    harpK = damp(harpK, harping ? 1 : 0, 6, dt);
    if (harpK > 0.001) {
      harpHand = damp(harpHand, harpTo, 12, dt);
      const h = harpK;
      armL.rotation.x = armL.rotation.x * (1 - h) + (-1.2 - 0.45 * harpHand) * h;
      armR.rotation.x = armR.rotation.x * (1 - h) - 1.15 * h;
      armL.rotation.z = armL.rotation.z * (1 - h) + (0.12 - 0.75 * harpHand) * h;
      armR.rotation.z = armR.rotation.z * (1 - h) - 0.38 * h;
    }
    // On the ladder (AB#106): both hands up on the rungs, reaching higher in
    // turn; each knee lifted as the other hand goes up, the body close in to
    // the ladder. Blended over whatever else he was doing, like the seat.
    climb = damp(climb, climbing ? 1 : 0, 8, dt);
    if (climb > 0.001) {
      climbPhase += dt * CLIMB_FREQ * Math.PI * 2 * climbRate;
      const s = Math.sin(climbPhase);
      const mix = (from, to) => from * (1 - climb) + to * climb;
      armL.rotation.x = mix(armL.rotation.x, -2.55 - 0.32 * s);
      armR.rotation.x = mix(armR.rotation.x, -2.55 + 0.32 * s);
      armL.rotation.z = mix(armL.rotation.z, 0.16);
      armR.rotation.z = mix(armR.rotation.z, -0.16);
      legL.rotation.x = mix(legL.rotation.x, -0.62 * Math.max(0, s));
      legR.rotation.x = mix(legR.rotation.x, -0.62 * Math.max(0, -s));
      torso.rotation.x = mix(torso.rotation.x, 0.1);
      torso.position.y = mix(torso.position.y, 0.9 + 0.025 * Math.abs(s));
    }

    // Dancing for joy (v38): over whatever else he was doing, standing.
    // Cut short, he eases out of the very pose he was in (not the first
    // step's), and the body comes the short way back round to face forward;
    // begun again while it is still turning back, the new dance takes up
    // the turn from where it is.
    jig = damp(jig, danceT >= 0 ? 1 : 0, danceT >= 0 ? 7 : 8, dt);
    if (danceT >= 0) {
      poseT = danceT;
      whirl = whirlFrom * (1 - smoothstep(0, 0.45, danceT))
        + danceDir * Math.PI * 2 * DANCE_TURNS * smoothstep(0.45, 4.1, danceT);
    } else if (whirl !== 0) {
      whirl += shortestAngle(whirl, 0) * (1 - Math.exp(-8 * dt));
      if (Math.abs(shortestAngle(whirl, 0)) < 0.002) whirl = 0;
    }
    body.rotation.y = whirl;
    if (jig > 0.001 && lie < 0.001) {
      const t = poseT, w = jig;
      const mix = (from, to) => from * (1 - w) + to * w;
      const up = smoothstep(0, 0.6, t) * (1 - smoothstep(4.95, 5.5, t));
      // One whole swing of this is two steps, a knee lifted on each.
      const step = t * Math.PI / DANCE_STEP;
      const s = Math.sin(step);
      const leap = Math.sin(Math.PI * clamp((t - LEAP[0]) / (LEAP[1] - LEAP[0]), 0, 1));
      const bow = Math.sin(Math.PI * clamp((t - 4.95) / 0.65, 0, 1));
      const skip = (1 - leap) * smoothstep(0.2, 0.6, t) * (1 - smoothstep(4.85, 5.1, t));
      // Each knee lifted in turn, both tucked up in the leap.
      legL.rotation.x = mix(legL.rotation.x, -0.55 * Math.max(0, s) * skip - 0.55 * leap);
      legR.rotation.x = mix(legR.rotation.x, -0.55 * Math.max(0, -s) * skip - 0.4 * leap);
      // Arms up and wide, waving a little with the steps, highest in the leap.
      const wave = Math.sin(step * 0.5) * 0.22;
      const high = 2.3 + 0.35 * leap;
      armL.rotation.x = mix(armL.rotation.x, (-0.15 + wave * 0.4) * up);
      armR.rotation.x = mix(armR.rotation.x, (-0.15 - wave * 0.4) * up);
      armL.rotation.z = mix(armL.rotation.z, 0.1 * (1 - up) - (high + wave) * up);
      armR.rotation.z = mix(armR.rotation.z, -0.1 * (1 - up) + (high - wave) * up);
      // Face lifted while he dances; bent forward in the bow.
      torso.rotation.x = mix(torso.rotation.x, -0.13 * up + 0.42 * bow);
      body.position.y = (0.075 * Math.abs(s) * skip + 0.34 * leap) * w;
    } else if (!laid) {
      body.position.y = 0;
    }

    // Swimming (v51): over everything else. The body turns about the hips —
    // upright treading water, along the water swimming on — and is held up
    // so that his head is out of it, whatever the bed's depth under him.
    swim = damp(swim, swimming && !climbing ? 1 : 0, 4, dt);
    stroke = damp(stroke, swimming && stride > 0.15 ? 1 : 0, 3, dt);
    if (swim > 0.001) {
      swum = true;
      const w = swim, k = stroke;
      const mix = (from, to) => from * (1 - w) + to * w;
      swimPhase += dt * STROKE_FREQ * Math.PI * 2 * (0.25 + 0.75 * k);
      const bob = Math.sin(swimPhase * 2) * 0.03;
      const tilt = 0.18 + 0.97 * k;
      // The hips' height in the world: lower treading water, nearer the
      // surface swimming on; and where that puts them on the body.
      const hipW = -0.6 + 0.29 * k + bob;
      const hipY = HIP + (hipW - group.position.y - HIP) * w;
      const turn = tilt * w;
      body.rotation.x = turn;
      body.position.set(0, hipY - HIP * Math.cos(turn), -HIP * Math.sin(turn));
      torso.rotation.x = mix(torso.rotation.x, 0);
      torso.position.y = mix(torso.position.y, 0.9);
      // Arms: over and over in turn, the wrap of each turn kept to where the
      // arm is straight down under the water; treading, sculling out wide.
      const over = a => ((a + Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI / 2;
      const scull = Math.sin(swimPhase * 1.6);
      const lx = over(swimPhase) * k + 0.25 * scull * (1 - k);
      const rx = over(swimPhase + Math.PI) * k - 0.25 * scull * (1 - k);
      armL.rotation.x = mix(armL.rotation.x, lx);
      armR.rotation.x = mix(armR.rotation.x, rx);
      armL.rotation.z = mix(armL.rotation.z, -0.12 * k - (1.2 + 0.15 * scull) * (1 - k));
      armR.rotation.z = mix(armR.rotation.z, 0.12 * k + (1.2 + 0.15 * scull) * (1 - k));
      // Feet: a quick flutter swimming on, a slow tread standing.
      const kick = Math.sin(swimPhase * 3) * 0.32 * k + Math.sin(swimPhase * 1.6) * 0.4 * (1 - k);
      legL.rotation.x = mix(legL.rotation.x, kick);
      legR.rotation.x = mix(legR.rotation.x, -kick);
    } else if (swum) {
      swum = false;
      if (!laid) {
        body.rotation.x = 0;
        body.position.set(0, 0, 0);
      }
    }

    // Let down onto his seat (v54), last of all, whatever the rest has done
    // with his height.
    if (seat > 0.001 && seatAs && !swum) body.position.y -= (HIP - seatAs.hip) * seat * (1 - lowered);

    wearRobe(dt);
    held.visible = carry > 0.6 && carrying && !holding && climb < 0.5;
    drips.visible = held.visible;
    if (held.visible) drip();
    fruitHeld.visible = !!holding && !holding.leaf && !holding.seed && climb < 0.5;
    seedHeld.visible = seeded && climb < 0.5;
    leafHeld.visible = !!holding && !!holding.leaf && climb < 0.5;
  }

  // as: 'ground' or 'table' (SEATS), or nothing for the eagle's back. Getting
  // up, he gets up from whatever he was sitting on.
  function setSitting(b, as = null) {
    sitting = !!b;
    if (sitting) seatAs = SEATS[as] || null;
  }
  // v54: whether he wears the white robe given him in heaven.
  function setRobed(b) { robed = !!b; }
  // …and made ready ahead of time (main.js, behind the veil), so that putting
  // it on never makes the picture wait.
  function readyRobe() { if (!robe) robeReady = true; }
  // v54: how far his cup is lifted (0..1), sitting at the table in heaven.
  function setToast(k) { toast = clamp(k || 0, 0, 1); }
  // v51: whether the ground below 0 is water to wade and swim in (heaven's
  // river), so that the depth itself says how he goes.
  function setDeepWater(b) { deepWater = !!b; }
  // v38: t seconds into the dance (dance.js keeps the time), or a negative
  // t (or null) when he is not dancing; dir which way round he turns.
  function setDance(t, dir = 1) {
    const next = typeof t === 'number' && t >= 0 ? Math.min(t, DANCE_LEN) : -1;
    if (next >= 0 && danceT < 0) whirlFrom = shortestAngle(0, whirl);
    danceT = next;
    danceDir = dir < 0 ? -1 : 1;
  }
  function setLying(b) { lying = !!b; }
  // on: whether he is on the ladder; rate: how quickly he is going, 0..1
  // (0 holds the rungs still).
  function setClimbing(on, rate = 1) {
    climbing = !!on;
    climbRate = rate;
  }
  function setCarrying(b) { carrying = !!b; }
  // v47: a seed carried in his right hand (shown), and how far he is bent
  // down to the ground to plant it (0..1).
  function setSeed(b) { seeded = !!b; }
  function setBend(b) { bend = clamp(b || 0, 0, 1); }
  function setPraying(b) { praying = !!b; }
  function setBeckoning(b) { beckoning = !!b; }
  // v52: whether he plays the harp, and how far along its strings (0..1).
  function setHarping(b, at = harpTo) { harping = !!b; harpTo = clamp(at, 0, 1); }
  // v36: a lamb held in his arms, and how far he is bent down to it (0..1).
  // up: 0 at his breast → 1 across his shoulders.
  function setCradling(b, bend = 0, up = 0) {
    cradling = !!b;
    stoopTo = clamp(bend, 0, 1);
    shoulder = cradling ? clamp(up, 0, 1) : 0;
  }
  // Where the lamb lies in his arms and on his shoulders, written into
  // `out.bosom` and `out.shoulders` (world).
  function cradleAt(out) {
    cradlePoint.getWorldPosition(out.bosom);
    shoulderPoint.getWorldPosition(out.shoulders);
    return out;
  }
  // h: { color, left } while he holds a fruit, { leaf: true } while he holds
  // a leaf of the tree in heaven (v37), { seed: true } while he holds up a
  // seed to look at it (v47; the seed itself is setSeed's), or null.
  function setHolding(h) {
    holding = h || null;
    if (!holding || holding.leaf || holding.seed) return;
    fruitHeld.material.color.setHex(holding.color);
    fruitHeld.scale.setScalar(0.25 + 0.95 * holding.left);
  }

  return {
    group, update, setSitting, setCarrying, setHolding, setClimbing, setPraying, setLying,
    setCradling, cradleAt, setBeckoning, setDance, setSeed, setBend, setDeepWater, setHarping, setToast, setRobed, readyRobe,
    get robed() { return robed; },
    // v54: his right hand's own arm, for what is put into it (supper.js's cup).
    hand: armR,
    get climbing() { return climbing; },
    get lie() { return lie; },
    get speed() { return speed; },
    get gait() { return gait; },
    get sitting() { return sitting; },
    get wading() { return wading; },
    get swimming() { return swimming; },
  };
}
