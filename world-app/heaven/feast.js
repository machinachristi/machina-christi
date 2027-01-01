// "Thou preparest a table before me … my cup runneth over" (Psalm 23:5).
//
// v54, the feast. A little table stands a few strides before the head of the
// ladder, set for one, between two banners: "come, eat of my bread" (Proverbs
// 9:5). When he sits down at it (supper.js, at the world's root, sits him
// down and minds the view), this happens, each thing out of the one before:
//
// 1. The table is laid on before him up the middle of all heaven — over the
//    river, between the saints, under the Tree of Life, to the front of the
//    multitude — its lamps kindling one by one and its banners springing up
//    (table.js, banners.js).
// 2. From every gate of the city the guests come, "from the east, and from the
//    west, from the north, and from the south" (Psalm 107:3; Luke 13:29), and
//    sit down along both sides of it (guests.js).
// 3. His cup fills with light and runs over, and the gold of it runs up the
//    table, everything flaring and every guest rising to it as it goes by,
//    to the light at the head; and heaven answers.
//
// Then he may sit as long as he likes. Whenever he lifts up his cup — "I will
// take the cup of salvation" (116:13) — the joy goes up the table again. When
// he gets up, the guests go home to the multitude and the table is taken up
// behind them, and the river runs open as before.
//
// He sits at the lowest place (Luke 14:10), and no one is shown at the head
// of it: there is only the light.
//
// This module keeps the time of it, and the numbers its shaders read. It costs
// five draws while only his place stands, seven once the whole is laid, and
// eight while the cloth is still running out.

import { clamp } from '../util.js';
import { TABLE, HIS_PLACE } from './layout.js';
import { createTable, feastUniforms, LENGTH, JOYS, JOY_SPEED, HIS_CUP } from './table.js';
import { createBanners } from './banners.js';
import { createGuests, GATHERED, GO_HOME } from './guests.js';

// Seconds from his sitting down.
const LAY_AT = 0.9, LAY = 4.6;                 // the cloth runs out
const CALL_AT = 3.3;                           // the guests are called, before it is all laid
const FILL_AT = CALL_AT + GATHERED * 0.86;     // his cup begins to fill…
const FILL = 1.3;                              // …to the brim in this long…
const OVER = 0.5;                              // …and over it in this much more
const POUR = 5.8;                              // the gold's run from his cup to the head of the table
const TAKE = 1.9;                              // the table is taken up, when he goes
const AGAIN = 9;                               // heaven answers his lifted cup no oftener than this

// The harp's steps: one for each lamp as it kindles, as the gold passes it and
// as the joy does, climbing by thirds (audio.js harp() takes steps 0..10).
const CLIMB = [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 8, 7, 9, 8, 10, 9, 10];
// …and a bell for every so many guests as they sit down.
const EACH_BELL = 9;
const BELLS = [0, 4, 2, 5, 3, 7, 4, 6, 5, 9, 7, 8, 10];

const WORDS = {
  bidden: { name: 'Lekhu lachamu velachmi', label: 'come, eat of my bread' },
  table: { name: "Ta'arokh lefanai shulchan", label: 'thou preparest a table before me' },
  guests: { name: "Mimizrach umima'arav", label: 'from the east, and from the west' },
  cup: { name: 'Kosi revayah', label: 'my cup runneth over' },
  answer: { name: 'Hallelujah', label: 'the voice of a great multitude' },
  banner: { name: 'Vediglo alai ahavah', label: 'and his banner over me was love' },
  lifted: { name: 'Kos yeshuot essa', label: 'I will take the cup of salvation' },
};
const GUESTS_WORD = 1.3;                       // seconds after they are called that their own word is given
const BIDDEN_WITHIN = 6.4;                     // metres from his place: the bidding is given
const WORD_FOR = 5.5;                          // seconds a word stays once its moment is past

// gates: [{x, z}] the city's twelve (city.js). fish: the river's (fish.js).
export function createFeast(scene, { glory, gates, fish }) {
  const u = feastUniforms();
  const table = createTable(scene, u);
  const banners = createBanners(scene, u);
  const guests = createGuests(scene, u, gates, table.places);

  let stage = 'set';       // set | laying | coming | filling | running | joy | taking
  let sat = false;         // he sits at it (or is sitting down)
  let t = 0;               // seconds since he did
  let front = TABLE.set;   // metres of it laid
  let come = -1;           // seconds since the guests were called, or −1
  let go = 0;              // how far they have gone home, 0..1
  let fill = 0;            // his cup: 0..1 filling, 1..2 running over
  let gold = -50;          // metres the gold has run
  let clock = 0;
  let takenFrom = TABLE.set;
  let takenFor = 0;
  let joyAt = -1e6;        // when he last lifted his cup
  let nextJoy = 0;
  let answeredAt = -1e6;
  let joyAnswers = false;  // whether heaven will answer that lifting of it
  let word = null, wordUntil = -1;
  let feasts = 0, lifts = 0, answers = 0, notes = 0, note = 0, bells = 0, bell = 0, overs = 0;
  let layLit = 0, goldLit = 0, joyLit = table.lamps.length, seated = 0;
  let walker = null;
  const pace = k => k * k * (3 - 2 * k);

  const give = (w, secs) => { word = w; wordUntil = clock + secs; };
  const pluck = (i) => { notes++; note = CLIMB[i % CLIMB.length]; };

  function answer() {
    answers++;
    answeredAt = clock;
    glory.answer(clock);
  }

  // He sits down at it (from wherever it stands: still being taken up, it
  // waits for that), or gets up from it.
  function sit() {
    if (sat) return;
    sat = true;
    t = 0;
    feasts++;
    if (stage !== 'taking') stage = 'laying';
  }
  function rise() {
    if (!sat) return;
    sat = false;
    word = null;
    if (stage === 'taking') return;      // (it is being taken up already)
    takenFrom = front;
    takenFor = 0;
    stage = 'taking';
  }
  // Put back at once as it always stands: he has been set down elsewhere, or
  // has come up the ladder anew.
  function clear() {
    sat = false;
    stage = 'set';
    t = 0;
    front = TABLE.set;
    come = -1; go = 0; fill = 0; gold = -50;
    layLit = goldLit = seated = 0;
    joyLit = table.lamps.length;
    u.uJoy.value.fill(-1e6);
    joyAt = -1e6;
    joyAnswers = false;
    word = null;
  }

  // His cup lifted up: the joy goes up the table from him.
  function lift() {
    if (!sat || t < LAY_AT) return false;
    lifts++;
    u.uJoy.value[nextJoy] = clock;
    nextJoy = (nextJoy + 1) % JOYS;
    joyAt = clock;
    joyLit = 0;
    joyAnswers = stage === 'joy' && clock - answeredAt > AGAIN;
    if (stage === 'joy') give(WORDS.lifted, 4);
    return true;
  }

  function update(dt, time, him) {
    clock = time;
    walker = him || null;
    u.uTime.value = time;

    if (stage === 'taking') {
      // Taken up, from the far end back to his place; the guests first.
      takenFor += dt;
      const k = clamp(takenFor / TAKE, 0, 1);
      front = TABLE.set + (takenFrom - TABLE.set) * (1 - pace(k));
      if (come >= 0) go = clamp(takenFor / GO_HOME, 0, 1);
      fill = Math.max(0, fill - dt * 2.4);
      u.uGold.value = Math.max(0, u.uGold.value - dt * 1.6);
      if (k >= 1 && (come < 0 || go >= 1)) {
        const waiting = sat;
        clear();
        if (waiting) { sat = true; stage = 'laying'; }
      }
    } else if (sat) {
      t += dt;
      front = TABLE.set + (LENGTH - TABLE.set) * pace(clamp((t - LAY_AT) / LAY, 0, 1));
      while (layLit < table.lamps.length && front >= table.lamps[layLit] + 0.8) pluck(layLit++);
      if (t >= LAY_AT - 0.4 && t - dt < LAY_AT - 0.4) give(WORDS.table, WORD_FOR);

      if (t >= CALL_AT) {
        if (come < 0) { come = 0; go = 0; seated = 0; stage = 'coming'; }
        if (come < GUESTS_WORD && come + dt >= GUESTS_WORD) give(WORDS.guests, WORD_FOR);
        come += dt;
        const now = guests.sat(come);
        if (Math.floor(now / EACH_BELL) > Math.floor(seated / EACH_BELL)) { bell = BELLS[bells % BELLS.length]; bells++; }
        seated = now;
      }
      if (t >= FILL_AT) {
        const f = t - FILL_AT;
        if (stage === 'coming') { stage = 'filling'; give(WORDS.cup, FILL + OVER + POUR); }
        fill = clamp(f / FILL, 0, 1) + clamp((f - FILL) / OVER, 0, 1);
        const run = f - FILL - OVER * 0.5;
        if (run >= 0 && gold < LENGTH) {
          if (stage === 'filling') { stage = 'running'; goldLit = 0; overs++; }
          u.uGold.value = 1;
          gold = HIS_CUP.z - TABLE.from + (LENGTH + 2) * pace(clamp(run / POUR, 0, 1));
          while (goldLit < table.lamps.length && gold >= table.lamps[goldLit]) pluck(goldLit++);
          if (gold >= LENGTH) {
            stage = 'joy';
            gold = LENGTH + 30;        // (its head gone into the light; it runs on behind)
            give(WORDS.answer, 4.6);
            answer();
          }
        }
      }
      // At rest, the banners' own word, when heaven's answer has been heard.
      if (stage === 'joy' && word === WORDS.answer && clock >= wordUntil) give(WORDS.banner, WORD_FOR + 1.5);
    }

    // The joy of his lifted cup, on its way up the table: a note at each lamp,
    // and heaven answers it at the head.
    const ran = (clock - joyAt) * JOY_SPEED;
    if (sat && joyLit < table.lamps.length) {
      while (joyLit < table.lamps.length && ran >= table.lamps[joyLit]) {
        if (table.lamps[joyLit] <= front) pluck(joyLit);
        joyLit++;
      }
      if (joyLit >= table.lamps.length && joyAnswers) { joyAnswers = false; answer(); }
    }

    u.uFront.value = front;
    u.uFill.value = fill;
    u.uPour.value = gold;
    table.update(front, (stage === 'laying' || stage === 'coming' || stage === 'taking') && front < LENGTH - 0.02);
    banners.update(front);
    guests.update(come, go);
    fish.hush(front > TABLE.set + 0.01, dt);
  }

  const caption = () => (sat && word && clock < wordUntil ? word : null);
  // Passing near it, he is bidden.
  const near = () => !!walker && Math.hypot(walker.x - HIS_PLACE.x, walker.z - HIS_PLACE.z) < BIDDEN_WITHIN;
  const bidding = () => (!sat && stage === 'set' && near() ? WORDS.bidden : null);

  // For supper.js, every frame: how things stand, for the view of them.
  const told = { sat: false, t: 0, stage: 'set', gold: null, cup: table.cup };
  function tell() {
    told.sat = sat;
    told.t = t;
    told.stage = stage;
    // Where the gold's head is, up the middle of heaven, while it runs.
    told.gold = stage === 'running' ? TABLE.from + gold : null;
    return told;
  }

  return {
    update, sit, rise, clear, lift, caption, bidding, tell,
    busy: () => sat,
    // While it is laid (or not yet taken up), he goes round it, not through.
    keepOut(p) {
      const wide = TABLE.half + 0.4;
      if (front > TABLE.set + 0.2 && p.z > TABLE.from && p.z < TABLE.from + front && Math.abs(p.x) < wide) {
        p.x = p.x < 0 ? -wide : wide;
      }
      return p;
    },
    // His table for one, and the stool before it, to go round. (Set a little to
    // one side of the middle, so that a walk straight up at it slides by.)
    solid: { x: 0.28, z: TABLE.from + 0.5, r: 1.16 },
    // For main.js, every frame: the harp's notes and the bells, each time his
    // cup has begun to run over, and each time heaven has answered.
    notes: () => notes,
    note: () => note,
    bells: () => bells,
    bell: () => bell,
    overs: () => overs,
    answers: () => answers,
    state() {
      return {
        stage,
        sitting: sat,
        t: Math.round(t * 100) / 100,
        laid: Math.round((front - TABLE.set) / (LENGTH - TABLE.set) * 1000) / 1000,
        lamps: layLit,
        banners: banners.count(),
        guests: come >= 0 ? seated : 0,
        of: guests.count,
        cup: Math.round(fill * 100) / 100,
        ran: Math.round(clamp(gold / LENGTH, 0, 1) * 1000) / 1000,
        feasts, lifts, answers, notes, bells,
        place: { x: HIS_PLACE.x, z: HIS_PLACE.z, standZ: HIS_PLACE.standZ },
        drawn: table.drawn + 1 + guests.drawn,
      };
    },
  };
}
