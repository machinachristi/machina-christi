// v51, waters to swim in (Ezekiel 47:3-5). "And when the man that had the
// line in his hand went forth eastward, he measured a thousand cubits, and
// he brought me through the waters; the waters were to the ankles. Again he
// measured a thousand, and brought me through; the waters were to the knees.
// Again he measured a thousand, and brought me through; the waters were to
// the loins. Afterward he measured a thousand; and it was a river that I
// could not pass over: for the waters were risen, waters to swim in."
//
// Heaven's river of the water of life deepens as he walks up it toward the
// glory. Four lines of gold lie across it, a thousand cubits apart as it
// were — the measuring line, with no one holding it — and at each the water
// is deeper: to the ankles, to the knees, to the loins, and then he swims.
// Under the Tree of Life the bed comes up again into a ford (its leaf still
// comes down into his hand there, v37), and beyond it the river is deep to
// the rim of the walk, "a river that could not be passed over".
//
// The bed is drawn by nothing: heaven's floor stays one flat plane of glass
// (sea.js) and only his footing sinks (heaven.js's heightAt), so the water's
// surface hides whatever of him is under it. The deepening colour of the
// water and the four lines are painted by the sea's own shader from the same
// numbers kept here (BED, LINES), so they cost no draw of their own.
// character.js gives him his wading stride and, out of his depth, his
// swimming; here only the water is kept — how deep it is where he is, the
// lines he has walked over, the word each gives, a harp note for each, the
// rings his strokes send over the water, and heaven's answer the first time
// in a visit that he swims.

import { RIVER, STREET } from './layout.js';

// The bed along the river, as a sum of smooth steps: [from z, to z, how much
// deeper (or, negative, shallower) it gets between them]. The same list is
// handed to the sea's shader, so the water's colour and his footing agree.
// Each deepening begins at its line, so he wades only once past the second
// and swims only once past the fourth.
export const BED = [
  [-4, 0, 0.15],       // to the ankles at the first line
  [0, 5, 0.05],
  [8, 10, 0.30],       // to the knees past the second
  [10, 15, 0.06],
  [15, 17, 0.39],      // to the loins past the third
  [17, 21, 0.07],
  [21, 23, 0.53],      // out of his depth past the fourth
  [23, 28, 0.05],
  [28, 30, -1.44],     // up into the ford under the Tree of Life, all its shade
  [40.5, 43, 1.44],    // and deep again beyond it, to the rim
];

// The four lines of the measuring, a thousand cubits apart as it were, each
// with its word (the Hebrew of Ezekiel 47:3-5) and the harp note it plucks.
export const LINES = [
  { z: 0, note: 3, word: { name: 'Mei afsayim', label: 'the waters were to the ankles' } },
  { z: 8, note: 5, word: { name: 'Mayim birkayim', label: 'the waters were to the knees' } },
  { z: 15, note: 7, word: { name: 'Mei motnayim', label: 'the waters were to the loins' } },
  { z: 21, note: 9, word: { name: 'Mei sachu', label: 'waters to swim in, a river that could not be passed over' } },
];

// Out of his depth: deeper than this he swims (character.js keeps the same
// number for his body).
export const SWIM_DEPTH = 1.25;
export const WADE_DEPTH = 0.3;   // deeper than this he wades
const BANK = 0.55;          // metres over which the bed comes up to the street at either edge
const JUMP = 1.5;           // a move longer than this in one frame is a set-down, not a step
const WORD_HELD = 4.5;      // seconds a line's word stays on the line under the screen
const STROKE_EVERY = 0.42;  // seconds between the rings of his strokes
const TREAD_EVERY = 1.7;    // …and between the rings round him treading water
const FLARE_FADE = 1.6;     // seconds a line takes to dim again after he crosses it

function smooth(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// How deep the bed of the river is along its middle at z.
export function bedAt(z) {
  let d = 0;
  for (const [a, b, by] of BED) d += by * smooth(a, b, z);
  return Math.max(0, d);
}

// How deep the water is at (x, z): the bed along the river, coming up at its
// edges to the street of gold, and nothing anywhere else on the glass.
export function depthAt(x, z) {
  const ax = Math.abs(x);
  if (ax >= RIVER.halfWidth) return 0;
  const bank = 1 - smooth(RIVER.halfWidth - BANK, RIVER.halfWidth - 0.06, ax);
  return bedAt(z) * bank;
}

// The same bed in GLSL, for the sea's shader: `float bedAt(float z)`.
export function bedGLSL() {
  const f = n => (Number.isInteger(n) ? n.toFixed(1) : String(n));
  const terms = BED.map(([a, b, by]) => `${f(by)} * smoothstep(${f(a)}, ${f(b)}, z)`).join(' + ');
  return `float bedAt(float z) { return max(0.0, ${terms}); }`;
}

export function createWaters(sea, glory) {
  let last = null;
  let depth = 0;
  let swimming = false;
  let swamThisVisit = false;
  let crossed = 0;           // lines walked over, all told
  let notes = 0;
  let note = 0;
  let answers = 0;
  let word = null;
  let wordUntil = -1;
  let strokes = 0;
  let nextRing = 0;
  const flares = [0, 0, 0, 0];
  const flaredAt = [-1e6, -1e6, -1e6, -1e6];
  let clock = 0;

  // dt: seconds; time: heaven's clock; walker: his position; facing: his yaw.
  function update(dt, time, walker, facing = 0) {
    clock = time;
    if (!walker) return;
    depth = depthAt(walker.x, walker.z);
    const was = swimming;
    swimming = depth > SWIM_DEPTH;
    if (!last) last = { x: walker.x, z: walker.z };
    const dx = walker.x - last.x, dz = walker.z - last.z;
    const moved = Math.hypot(dx, dz);
    const from = last.z;
    last.x = walker.x; last.z = walker.z;
    if (moved > JUMP) {
      // Set down somewhere new (come up the ladder again, or a test's
      // set-down): no line is crossed by it, and a new visit may swim anew.
      swamThisVisit = swimming;
      nextRing = time + TREAD_EVERY;
    } else {
      // Walked over a line, going up the river toward the glory.
      if (Math.abs(walker.x) < STREET.halfWidth + 0.5) {
        for (let i = 0; i < LINES.length; i++) {
          const z = LINES[i].z;
          if (from < z && walker.z >= z) {
            crossed++;
            notes++;
            note = LINES[i].note;
            word = LINES[i].word;
            wordUntil = time + WORD_HELD;
            flaredAt[i] = time;
          }
        }
      }
      // The first time in a visit that he swims, heaven answers.
      if (swimming && !was && !swamThisVisit) {
        swamThisVisit = true;
        answers++;
        glory.answer(time);
      }
      // Rings on the water: one at each stroke as he swims on, now on his
      // right and now on his left, just before him; treading water, a slow
      // one round him.
      if (swimming && time >= nextRing) {
        const speed = moved / Math.max(dt, 1e-4);
        const fs = Math.sin(facing), fc = Math.cos(facing);
        if (speed > 0.3) {
          const side = strokes % 2 ? 0.32 : -0.32;
          sea.splash(walker.x + fs * 0.75 + fc * side, walker.z + fc * 0.75 - fs * side, time, 0.8);
          strokes++;
          nextRing = time + STROKE_EVERY;
        } else {
          sea.splash(walker.x, walker.z, time, 0.45);
          nextRing = time + TREAD_EVERY;
        }
      }
    }
    for (let i = 0; i < flares.length; i++) {
      flares[i] = Math.max(0, 1 - (time - flaredAt[i]) / FLARE_FADE);
    }
    sea.setMeasure(flares);
  }

  return {
    update,
    depth: () => depth,
    swimming: () => swimming,
    // The line under the screen: a line's word for a few seconds after he
    // walks over it.
    caption: () => (word && clock < wordUntil ? word : null),
    notes: () => notes,
    note: () => note,
    answers: () => answers,
    state() {
      return {
        depth: Math.round(depth * 100) / 100,
        wading: depth > WADE_DEPTH && !swimming,
        swimming,
        crossed,
        lines: LINES.length,
        notes,
        answers,
        strokes,
      };
    },
  };
}
