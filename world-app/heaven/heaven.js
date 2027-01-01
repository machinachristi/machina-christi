// Heaven (AB#106): the realm above the garden, reached by Jacob's ladder
// (Genesis 28:12). It is its own scene, built only when the walker first
// heads for the ladder (realm.js decides when, and keeps him safe if any of
// this ever fails), and drawn only while he is in it — so it costs the
// garden nothing.
//
// This first heaven is a foundation. It has no night (Revelation 22:5); God
// is light (21:23), and before that light hangs one image, the King and Queen
// of Heaven (image.js); the river of the water
// of life runs up the middle of the street of gold to the Tree of Life
// (22:1-2); a multitude no man could number stands as lights round the glory
// (7:9); and the saints of the site's own calendar stand on both banks, today's
// saint greeting him at the head of the ladder. The weekly update-world
// routine furnishes it further, week by week — but who the saints are comes
// only from heaven/saints.js, which it may never change.
//
// The heaven modules: layout.js (where everything stands), sky.js, sea.js
// (the floor, river and street), head.js (the ladder's head), tree.js,
// glory.js (the glory and the multitude) and figures.js (the saints).
// v33, the new song: song.js (his steps, his stillness, and heaven's answer
// to them), incense.js (the prayers rising) and leaves.js (the Tree of Life's
// leaves carried down the river).
// v35, the holy city: city.js (the wall foursquare round it all, its twelve
// foundations and twelve gates of pearl, and the nations walking in).
// v37, the healing of the nations: healing.js (the leaves of the tree carried
// out through every gate, and one given into his hand to carry), and the
// tree's fruit of the month hanging ripe (tree.js).
// v43, a great and high mountain: the view carried up to show the whole city
// (behold.js, at the world's root, moves the camera), and reed.js (the golden
// reed's light measuring the wall and its gates while he looks).
// v45, dancing before the glory: chorus.js (tap him and he dances; a ring of
// the multitude's lights comes down to dance round him, fire kindles in the
// glass at every stroke of the timbrel, the multitude sways with him, and
// heaven answers when he bows).
// v48, every thing shall live whither the river cometh: fish.js (the river
// alive with fish after their kinds, darting from his feet; standing by it,
// they come round him and leap over his head toward the glory), and their
// rings on the water where they fall back in (sea.js).
// v51, waters to swim in: waters.js (the river deepening up toward the glory
// past four lines of gold — to the ankles, the knees, the loins — until he
// swims, Ezekiel 47:3-5; his footing sinks into it through heightAt here).
// v54, the feast: feast.js (a little table before the head of the ladder, set
// for one; when he sits down the whole table is laid before him up to the
// light, its guests come, and his cup runs over), with table.js (the cloth and
// all that stands on it), banners.js and guests.js. Sitting him down, and the
// view of it, are supper.js's, at the world's root.
// AB#204, the King and Queen: image.js (Christ crowning His Mother, in living
// light, with the Tree of Life at the throne's foot). Changed only by hand.

import * as THREE from 'three';
import { breathe, smoothstep } from '../util.js';
import { RADIUS, ARRIVAL, LADDER_HEAD, IMAGE } from './layout.js';
import { createHeavenSky } from './sky.js';
import { createSea } from './sea.js';
import { createHead } from './head.js';
import { createTree } from './tree.js';
import { createGlory } from './glory.js';
import { createFigures } from './figures.js';
import { createIncense } from './incense.js';
import { createLeaves } from './leaves.js';
import { createSong } from './song.js';
import { createCity } from './city.js';
import { createHealing } from './healing.js';
import { createReed } from './reed.js';
import { createChorus } from './chorus.js';
import { createFish } from './fish.js';
import { createWaters, depthAt } from './waters.js';
import { createFeast } from './feast.js';
import { createImage } from './image.js';

// Near the head of the ladder the line under the screen names the way down
// (realm.js), so the new song keeps its words for the rest of heaven.
const HEAD_WORDS = 3.6;

// The gold air (sky.js, sea.js): how far he sees on the glass, and how far
// when he is shown the city from on high (v43) — there the far wall stands a
// good 370 m off, and must be seen.
const AIR = { near: 70, far: 260 };
const AIR_HIGH = { near: 215, far: 800 };

// The month it is (0 = January), for the tree's fruit of the month — the
// day realm.js was asked for (?day=YYYY-MM-DD), or today.
function monthNow() {
  try {
    const day = new URLSearchParams(window.location.search).get('day');
    const m = day && /^\d{4}-(\d{2})-\d{2}$/.exec(day);
    if (m && +m[1] >= 1 && +m[1] <= 12) return +m[1] - 1;
  } catch (_) { /* today, then */ }
  return new Date().getMonth();
}

// scene: heaven's own (empty) scene. saintsData: what heaven/saints.js gave —
// { saints: [...], today: {...} | null }; with no saints, heaven still opens.
// prepare: main.js's way to make a thing ready without drawing it (image.js).
export async function createHeaven(scene, saintsData, prepare = null) {
  createHeavenSky(scene);
  await breathe();
  const sea = createSea(scene);
  const head = createHead(scene);
  await breathe();
  const tree = createTree(scene, monthNow());
  const glory = createGlory(scene);
  const image = createImage(scene, {
    forced: /[?&]debug=imageError\b/.test(window.location.search),
    forceSpare: /[?&]debug=imageSpare\b/.test(window.location.search),
    prepare,
  });
  await breathe();
  const saints = createFigures(scene, saintsData);
  await breathe();
  const leaves = createLeaves(scene);
  const incense = createIncense(scene, saints.places);
  const song = createSong({ sea, incense, glory, depthAt });
  await breathe();
  const city = createCity(scene);
  await breathe();
  const healing = createHealing(scene, city.ways, saints.places);
  await breathe();
  const reed = createReed(scene, city.wall, city.gateSpots);
  const chorus = createChorus(scene, sea, glory);
  await breathe();
  const fish = createFish(scene, sea);
  const waters = createWaters(sea, glory);
  await breathe();
  const feast = createFeast(scene, { glory, gates: city.gateSpots, fish });

  // v45: how far into his dance he is (seconds, or −1), which way he turns,
  // the timbrel's strokes so far, and how many dances he has danced right
  // through to the bow — told by main.js every frame.
  let danceT = -1;
  let danceDir = 1;
  let danceBeats = 0;
  let danceBows = 0;
  function dance(t, dir, beats, bows) {
    danceT = typeof t === 'number' && t >= 0 ? t : -1;
    danceDir = dir < 0 ? -1 : 1;
    danceBeats = beats | 0;
    danceBows = bows | 0;
  }
  // A dancer is not standing still: under the tree, his stillness for a
  // leaf (healing.js) begins again only once he has bowed.
  const DANCER_PACE = 99;

  // v43: how far up the view has been carried (0 with him, 1 on high), and
  // whether it is there and looking — told by main.js, every frame.
  let lifted = 0;
  let looking = false;
  let airAt = -1;
  function behold(k, settled) {
    lifted = Math.min(1, Math.max(0, +k || 0));
    looking = !!settled;
    if (lifted === airAt) return;
    airAt = lifted;
    // The air clears as he rises, and closes in again as he comes down.
    const near = AIR.near + (AIR_HIGH.near - AIR.near) * lifted;
    const far = AIR.far + (AIR_HIGH.far - AIR.far) * lifted;
    if (scene.fog) { scene.fog.near = near; scene.fog.far = far; }
    sea.setFog(near, far, lifted);
  }

  let time = 0;
  let lastWalker = null;
  // v54: set down somewhere new in one frame (come up the ladder again, or a
  // test's set-down), the table stands as it always does, set for one.
  const SET_DOWN = 3;
  const STEP = 1 / 30;      // (supper.js's `seek`, for the tests: on through the feast, this much at a time)
  let wasX = 0, wasZ = 1e6;
  // walker: his position, read for drawing near the saints, for his steps on
  // the glass and his stillness; pace and facing: how fast he is walking (or
  // trying to — against the rim he strides on the spot) and which way he faces.
  // view: the camera, which at the feast goes up to the image without him.
  function update(dt, walker, pace = 0, facing = 0, view = null) {
    time += dt;
    lastWalker = walker || null;
    if (walker) {
      if (Math.hypot(walker.x - wasX, walker.z - wasZ) > SET_DOWN) feast.clear();
      wasX = walker.x;
      wasZ = walker.z;
    }
    // v54: the feast. While he sits at it he does not lift his hands to pray.
    feast.update(dt, time, walker);
    // v45: the dance first, so that while he dances he neither prays nor
    // has a leaf come down to him (his arms are flung up and wide).
    if (chorus.update(dt, time, walker, danceT, danceDir, danceBeats, danceBows)) glory.answer(time);
    const dancing = chorus.dancing();
    // v51: how deep the river is where he is, and whether he swims.
    waters.update(dt, time, walker, facing);
    const swimming = waters.swimming();
    // (His prayer as it stood last frame: no leaf comes down into lifted hands.)
    // (Swimming, no leaf comes down to him either: his arms are in the water.)
    healing.update(dt, time, walker, dancing || swimming ? DANCER_PACE : pace, facing, !!song.prayerWord() || dancing);
    // v48: the river's fish come to him standing by it, unless he dances or
    // a leaf of the tree is his; while they come and leap he does not pray.
    fish.update(dt, time, walker, dancing ? DANCER_PACE : pace, dancing || healing.busy());
    song.update(dt, time, walker, pace, facing, healing.busy() || dancing || fish.busy() || swimming || feast.busy());
    sea.update(time);
    head.update(time);
    glory.update(time);
    image.update(dt, time, walker, { view, flare: glory.flare(), since: glory.since(time) });
    tree.update(time);
    leaves.update(time);
    saints.update(dt, walker);
    city.update(dt, time, walker);
    // The reed measures while he looks from on high; as it comes home,
    // heaven answers (the wave through the multitude, the glory brightening).
    if (reed.update(dt, time, looking)) glory.answer(time);
  }

  // The line under the screen. Away from the ladder's head (whose own name
  // realm.js gives there): the multitude's answer for the few seconds it
  // sounds — it is rare, and the one moment heaven speaks — then the saint
  // drawn near to, then — standing in a gate of the city — its word, then his
  // prayer while it rises, then a leaf of the tree floating by him on the river.
  // A leaf of the tree given into his hand, or given by him (v37), comes
  // straight after the answer: it is his own doing, and brief.
  const LEAF_WORD = { name: 'Aleh', label: 'the leaves of the tree, for the healing of the nations' };
  function caption() {
    const w = lastWalker;
    const byHead = !!w && Math.hypot(w.x - LADDER_HEAD.x, w.z - LADDER_HEAD.z) < HEAD_WORDS;
    // Shown the city from on high (v43), the reed's word comes before all.
    const measure = reed.caption();
    if (measure) return measure;
    // Dancing (v45), the dance's own word.
    const danced = chorus.caption();
    if (danced) return danced;
    // At the table (v54), its own words in their turn, and between them none:
    // a saint's name, given under him as he sits there robed in white, would
    // be read as his.
    if (feast.busy()) return feast.caption();
    const answer = byHead ? null : song.answerWord();
    if (answer) return answer;
    // A line of the measuring he has just walked over (v51): his own doing,
    // and brief.
    const measured = waters.caption();
    if (measured) return measured;
    const leaf = byHead ? null : healing.caption();
    if (leaf) return leaf;
    const named = saints.caption();
    if (named || byHead) return named;
    // The river's fish, come to him and leaping over him (v48).
    const fished = fish.caption();
    if (fished) return fished;
    // Passing by the table set for him (v54), he is bidden to it.
    return city.caption() || feast.bidding() || song.prayerWord() || (leaves.near(w) ? LEAF_WORD : null);
  }

  return {
    update,
    // The ground is a flat sea of glass: his height is the same everywhere —
    // except in the river, which deepens up toward the glory (v51), where
    // his footing is its bed and the water's surface hides what is under it.
    heightAt: (x, z) => -depthAt(x, z),
    // …and the surface itself, flat everywhere, for the camera and for taps.
    surfaceAt: () => 0,
    radius: RADIUS,
    solids: [...tree.solids, feast.solid],
    // v54: the long table, while it is laid: he goes round it, not through.
    keepOut: feast.keepOut,
    // v54: supper.js's way to the feast — he sits down at it ('sit'), gets up
    // ('rise'), lifts up his cup ('lift': whether he could), or is taken from
    // it all at once ('clear'); 'step' goes on a thirtieth of a second in it
    // (for the tests); and with no command, how it stands.
    table(cmd) {
      if (cmd === 'sit') {
        // (He is here now, however he came: that is not a setting down.)
        if (lastWalker) { wasX = lastWalker.x; wasZ = lastWalker.z; }
        feast.sit();
      } else if (cmd === 'rise') feast.rise();
      else if (cmd === 'clear') feast.clear();
      else if (cmd === 'lift') return feast.lift();
      else if (cmd === 'step') {
        time += STEP;
        feast.update(STEP, time, lastWalker);
        if (lastWalker) { wasX = lastWalker.x; wasZ = lastWalker.z; }
      }
      return feast.tell();
    },
    arrival: ARRIVAL,
    ladderHead: LADDER_HEAD,
    // Where the arriving camera first looks: the King and Queen.
    focus: new THREE.Vector3(IMAGE.x, IMAGE.y, IMAGE.z),
    // How far the view lifts toward Them (0..1) as he comes before the image
    // looking its way (yaw: the camera's), so They are never lost off the top.
    raise: (p, yaw) => smoothstep(27, 43, p.z) * smoothstep(0.35, 0.85, Math.cos(yaw)),
    // The caption line: the saint drawn near to, the new song's word, a
    // leaf's, or null.
    caption,
    namedThing: saints.namedThing,
    // v43: main.js says how far up the view is, and whether it looks.
    behold,
    // v45: main.js says how far into his dance he is.
    dance,
    // For main.js, every frame: the harps' notes and heaven's answers, and
    // (v37) whether a leaf of the tree is in his hand and how many he has
    // been given and has given.
    song() {
      const sung = song.song();
      const c = healing.counts();
      sung.leaf = healing.holding();
      sung.received = c.received;
      sung.given = c.given;
      // v43: the harp's note as the reed passes each gate, and each time the
      // whole city has been measured.
      const r = reed.song();
      sung.reedNotes = r.notes;
      sung.reedNote = r.note;
      sung.measured = r.rounds;
      // v45: each time heaven has answered his dance; and whether a leaf of
      // the tree is on its way down into his hand (he does not begin to
      // dance then).
      sung.danceAnswers = chorus.answers();
      // v48: a harp note as each fish leaping over him falls in beyond him,
      // and each time they have all leapt.
      sung.fishNotes = fish.notes();
      sung.fishNote = fish.note();
      sung.fishRounds = fish.rounds();
      sung.leafComing = healing.busy() && !sung.leaf;
      // v51: a harp note at each line of the measuring he walks over, and
      // heaven's answer the first time in a visit he swims; and how deep he
      // stands (he does not dance in the river much above his ankles).
      sung.watersNotes = waters.notes();
      sung.watersNote = waters.note();
      sung.watersAnswers = waters.answers();
      sung.deep = waters.depth();
      // v54: a harp note as each lamp of the table kindles, and as the gold
      // and the joy go by it; a bell as the guests sit down; his cup running
      // over; and heaven's answer.
      sung.feastNotes = feast.notes();
      sung.feastNote = feast.note();
      sung.feastBells = feast.bells();
      sung.feastBell = feast.bell();
      sung.feastOvers = feast.overs();
      sung.feastAnswers = feast.answers();
      return sung;
    },
    state() {
      return {
        saints: saints.count,
        figures: saints.figures,
        multitude: glory.count,
        // AB#204, the image of the King and Queen: whether it is `ready` or
        // has `failed` to come, whether it is `spared` for a slow phone, how far it is `shown` and `gather`ed (0..1),
        // its `pieces`, and how many lights are `drawn` just now.
        image: image.state(),
        fruits: tree.fruits,
        today: saints.today(),
        near: saints.near(),
        saint: saints.sample(),
        arrival: { x: ARRIVAL.x, z: ARRIVAL.z },
        ladderHead: { x: LADDER_HEAD.x, z: LADDER_HEAD.z },
        // v33, the new song (Revelation 14:2-3; 15:2; 19:6): `steps` taken
        // on the glass and `rings` of fire burning in it now, `notes` the
        // harps have played, `praying` while his hands are lifted, `prayers`
        // begun, `incense` puffs rising (`his` own among them), `answers`
        // the multitude has given (`answering` while it does, `flare` how
        // bright the glory is with it), and `leaves` floating on the river.
        song: (() => {
          const st = song.state();
          const inc = incense.state();
          return {
            ...st, incense: inc.rising, his: inc.his, flare: glory.flare(), leaves: leaves.floating(),
          };
        })(),
        // v35, the holy city (Revelation 21:12-26): its `gates` of pearl and
        // `foundations` of precious stones, the `travellers` walking in at its
        // gates and the `lights` over them, whether he stands `atGate`, how
        // the gate brightens (`gateGlow`), and where the south middle gate's
        // first traveller (`lead`) has walked to.
        city: city.state(),
        // v37, the healing of the nations (Revelation 22:2): the leaf-
        // `bearers` going out through all the `gates`; his own leaf's `stage`
        // (none | falling | holding), how many he has `received` and
        // `given`, whether one is `out` on its way, how bright its gate's
        // stream is (`glow`), and where the south middle gate's first bearer
        // (`lead`) has walked to; and the tree's `ripe` fruit, by month.
        healing: { ...healing.state(), ripe: tree.ripe },
        // v43, the golden reed (Revelation 21:15-16): `measuring` while its
        // light runs the wall, `measured` how far round it has gone (0..1),
        // `gates` it has passed `of` twelve, `rounds` the whole city measured,
        // `shown` how much of the gold is to be seen; and `air`, how far the
        // gold air has cleared for the view from on high (0..1).
        reed: { ...reed.state(), air: lifted },
        // v45, dancing before the glory (2 Samuel 6:14): whether he is
        // `dancing`, how far `out` of the multitude its lights have come to
        // dance round him (0..1), how many `lights` are drawn, the dances
        // `danced` here and `answers` heaven gave, the `center` he dances
        // at, and how far the multitude `sway`s with him (0..1).
        chorus: chorus.state(),
        // v48, the river's fish (Ezekiel 47:9-10): how many swim in it
        // (`count`, of `kinds`, `great` ones among them), where the first
        // (`lead`) is in the stream, how many leaps have fallen back in all
        // told (`jumps`); standing by it, whether they are `calling` (come to
        // him), how many `followers` came, how far gathered (`gather`, 0..1),
        // the `leapers` among them, how many have `landed` beyond him,
        // whether they are `leaping` now, the `rounds` they have all leapt
        // and the `notes` struck, the rings' `center`, and the `splashes`
        // running on the water.
        fish: fish.state(),
        // v51, waters to swim in (Ezekiel 47:3-5): how `depth` the river is
        // where he stands, whether he is `wading` or `swimming`, how many of
        // the `lines` of the measuring he has `crossed` walking up the river
        // (all told), the harp `notes` they struck, heaven's `answers` to his
        // first swim of a visit, and the `strokes` he has swum.
        waters: waters.state(),
        // v54, the feast (Psalm 23:5): its `stage` (set: a table for one |
        // laying | coming: the guests | filling: his cup | running: the gold
        // up the table | joy: at rest | taking: taken up again), whether he is
        // `sitting` at it and for how long (`t`), how much is `laid` (0..1),
        // the `lamps` kindled, the `banners` up, the `guests` seated (`of` all
        // there are), how full his `cup` is (past 1, running over), how far
        // the gold `ran` (0..1); `feasts` he has sat down to, `lifts` of his
        // cup, heaven's `answers`, harp `notes` and `bells`; his `place`; and
        // `drawn`, how many draw calls it all costs just now.
        feast: feast.state(),
      };
    },
  };
}
