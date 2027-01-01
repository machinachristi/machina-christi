// Leading him to a thing (AB#187): for each thing Adam can do (works-list.js),
// where in the garden the gold light stands for it just now, and what a tap
// on the light sets him doing. works.js draws the light and decides which
// thing it is for; this only knows the garden.
//
// "And thine ears shall hear a word behind thee, saying, This is the way,
// walk ye in it." (Isaiah 30:21)

import { Vector3 } from 'three';
import { riverZ, riverEdgeDist, poolBrink, poolEdgeDist } from './scenes/terrain.js';
import { TREE_OF_LIFE_POS, TREE_OF_KNOWLEDGE_POS } from './scenes/vegetation.js';
import { LADDER_FOOT } from './scenes/ladder.js';
import { HARP_AT, HARP_STAND } from './scenes/psaltery.js';
import { STONE, STAND } from './scenes/beginning.js';
import { CARRY } from './scenes/watering.js';
import { clamp, shortestAngle } from './util.js';

const HALF_RIVER = 2.6;       // m: from the river's middle to its edge (terrain.js), west of where it divides
const OFF_ROAD = 10.5;        // m: kept this far to the side of the road, where the waters would part for him
const DOVES_ROCK = { x: -27.4, z: -30 };   // before it, on the meadow's side (cleft.js)
const WARY = new Set(['lamb', 'wildass']); // not to be led to for a name: the flock's own, and one that runs
const FORBIDDEN = TREE_OF_KNOWLEDGE_POS;
const NARROW = 0.3;           // rad: this near the forbidden tree's bearing, a thing behind it seems to be it
const SHUN = 60;              // m: …and is counted so much farther off
const CALL_FOR = 40;          // s: how long he goes on calling the eagle, if there is no open ground
const FOLLOW_FOR = 30;        // s: how long he goes on after a beast that wanders

const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// garden, wings, stations, wayfinding: the garden's own. may.dance(),
// may.fly(): whether he may just now; may.begin(): whether his standing by
// the corner stone is enough (v53). act.ready(): he gets up and leaves off
// whatever he was at; act.dance(), act.lie(): he does it, and says whether he
// could.
export function createLeading({ garden, character, camera, wings, stations, wayfinding, may, act }) {
  const me = character.group.position;
  const over = (p, lift) => ({ x: p.x, y: garden.heightAt(p.x, p.z) + lift, z: p.z });
  const nearest = (spots, cost = p => apart(p, me)) => spots.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  // A step short of a thing, on his own side of it.
  const beside = (p, off) => {
    const d = apart(p, me) || 1;
    return { x: p.x + (me.x - p.x) / d * off, z: p.z + (me.z - p.z) / d * off };
  };
  // The river's bank nearest him, `off` metres up from the water (or, less
  // than nothing, out in it) — never by the road, where the waters part.
  const bank = (off) => {
    let x = clamp(me.x, -34, 18);
    if (Math.abs(x) < OFF_ROAD) x = x > 3 ? OFF_ROAD + 2 : -OFF_ROAD;
    const z = riverZ(x);
    return { x, z: z + (me.z < z ? -1 : 1) * (HALF_RIVER + off) };
  };
  // Near enough the pool to be at the watering (AB#202).
  const nearPool = () => poolEdgeDist(me.x, me.z) < CARRY;
  // v50: the still pool's shore on his side of it, `off` out from its water
  // (terrain.js) — at 0.5, where he stands to take water up.
  const poolSide = (off) => poolBrink(me.x, me.z, off);
  // …and dry ground `off` up from whichever water is nearer him.
  const upFromWater = (off) => (poolEdgeDist(me.x, me.z) < riverEdgeDist(me.x, me.z) ? poolSide(off) : bank(off));
  // The forbidden tree is never to seem the one the light is over (Genesis
  // 2:17): whether a thing at `p` stands behind it as the visitor sees it,
  // or (byForbidden) anywhere near it.
  const behindForbidden = (p) => {
    const eye = camera.position;
    const off = shortestAngle(
      Math.atan2(FORBIDDEN.x - eye.x, FORBIDDEN.z - eye.z), Math.atan2(p.x - eye.x, p.z - eye.z));
    return Math.abs(off) < NARROW && apart(FORBIDDEN, eye) < apart(p, eye) + 2;
  };
  const byForbidden = p => apart(p, FORBIDDEN) < 10 || behindForbidden(p);

  // ── Sending him ──
  // One place after another, and then, perhaps, a thing to do there. Any tap
  // or drag of his own, and it is let go.
  let sent = false;
  let legs = [];
  let then = null;
  let follow = null;         // () => where the beast he was sent after is now
  let followLeft = 0;
  let calling = 0;           // s left of his calling the eagle down
  let callWait = 0;
  let wanted = null;         // what the visitor has asked for and not yet had (works.js)
  let handsWanted = false;   // his hands kept for it, or for the eagle come for him

  function go(places, { after = null, following = null } = {}) {
    act.ready();
    sent = true;
    legs = places.slice(1);
    then = after;
    follow = following;
    followLeft = FOLLOW_FOR;
    wayfinding.walkTo(places[0].x, places[0].z);
  }
  function letGo() {
    sent = false;
    legs = [];
    then = null;
    follow = null;
    calling = 0;
  }
  // Asked for something on the page (works.js): whatever he was sent to
  // before is let go, and he leaves off what he was at.
  function ready() {
    if (sent) wayfinding.cancel();
    letGo();
    act.ready();
  }

  function update(dt) {
    const { mode } = wings.state();
    // A lamb at his feet would go up in his arms, and what was asked be lost:
    // so not on his way to anything, nor while she is down for him, nor while
    // anything asked for waits for him — unless the lamb is what was asked.
    handsWanted = sent || calling > 0 || (mode !== 'soar' && mode !== 'leaving')
      || (!!wanted && wanted !== 'lamb');
    if (sent) {
      const { target, how } = wayfinding.state();
      if (target) {
        // A beast that has wandered off meanwhile: after it.
        if (follow && (followLeft -= dt) > 0) {
          const p = follow();
          if (apart(p, target) > 1.5) wayfinding.walkTo(p.x, p.z);
        }
      } else if (how === 'cancelled') letGo();
      else if (legs.length) { const p = legs.shift(); wayfinding.walkTo(p.x, p.z); }
      else { const f = then; sent = false; then = null; follow = null; if (f) f(); }
    }
    if (calling > 0) {
      calling -= dt;
      if (mode !== 'soar') calling = 0;                     // she comes
      else if (!sent && (callWait -= dt) <= 0 && may.fly() && character.speed < 0.1) {
        callWait = 1;
        if (!wings.come()) {
          // Nowhere for her to come down by him: out into the open first.
          const spot = openSpot();
          if (spot) { const left = calling; go([spot]); calling = left; }
        }
      }
    }
  }

  // Open meadow not far off, on his own side of the river, with room for her
  // to come down before him a little to either side (as wings.js has her do),
  // facing the way he will have come.
  function openSpot() {
    const side = p => p.z < riverZ(p.x);
    for (let r = 3; r <= 36; r += 1.5) {
      let best = null, most = 1;
      for (let k = 0; k < 24; k++) {
        const a = k * Math.PI / 12;
        const p = { x: me.x + Math.sin(a) * r, z: me.z + Math.cos(a) * r };
        if (side(p) !== side(me) || !garden.openGround(p.x, p.z)) continue;
        let room = 0;
        for (const turn of [0.5, -0.5, 0.62, -0.62, 0.75, -0.75]) {
          if (garden.openGround(p.x + Math.sin(a + turn) * 6.2, p.z + Math.cos(a + turn) * 6.2)) room++;
        }
        if (room > most) { most = room; best = p; }
      }
      if (best) return best;
    }
    return null;
  }

  // Good ground for the seed in his hand: a search, so kept while he has it.
  let spot = null, spotFrom = null;
  function plantingSpot() {
    if (!spotFrom || (!sent && apart(spotFrom, me) > 12)) {
      spotFrom = { x: me.x, z: me.z };
      spot = garden.plantingSpot(me.x, me.z);
    }
    return spot;
  }

  // ── Where the light stands ──
  // Each gives { at, act } — and perhaps `say`, words for the light in place
  // of the thing's name; `still`, that he has only to stand still now; `now`,
  // that this is the moment for it; `far`, how far off to count it. Or, if it
  // cannot be done just now, a few words saying why.
  const HANDS = 'Empty hands first';
  const LATER = 'Another time';
  // (Water is never in the way of a thing asked for, v50: he lets it fall —
  // `want`, below. Only a lamb in his arms is.)
  const handsFull = () => garden.cradling;

  function toFruit() {
    if (handsFull()) return HANDS;
    const t = nearest(garden.fruit.map(f => f.pos), p => apart(p, me) + (byForbidden(p) ? SHUN : 0));
    return {
      at: over(t, 2.9), still: apart(t, me) < 3,
      far: apart(t, me) + (byForbidden(t) ? SHUN : 0),
      act: () => go([beside(t, 2)]),
    };
  }

  const LEADS = {
    dance: () => (may.dance() ? { at: over(me, 2.75), act: act.dance } : handsFull() ? HANDS : LATER),
    // v52: to the near side of the golden harp; there he begins of himself.
    psaltery: () => (handsFull() ? HANDS : {
      at: over(HARP_AT, 2.3), still: apart(HARP_STAND, me) < 0.6,
      act: () => go([HARP_STAND], { after: act.play }),
    }),
    // v53: to the corner stone, the garden before him; there it begins of itself.
    beginning: () => (handsFull() ? HANDS : {
      // (Only just come back from it, his standing there is not enough: the
      // tap on the light is.)
      at: over(STONE, 2.1), still: may.begin() && apart(STAND, me) < 0.8,
      act: () => go([STAND], { after: act.begin }),
    }),
    fruit: toFruit,
    praise: () => {
      const t = TREE_OF_LIFE_POS;
      const hid = behindForbidden(t);
      const p = hid ? { x: t.x - 1, z: t.z - 3 } : beside(t, 3.2);
      // Lit just now and he has not stirred since: it answers only once he
      // comes to stand again (praise.js), so the way there is a step out
      // and back, never "stand still" where nothing would come of it.
      const armed = garden.praise().armed;
      return {
        at: over(t, 4.6), still: armed && apart(t, me) < 4.4,
        far: apart(t, me) + (hid ? SHUN : 0),
        act: () => go(armed ? [p] : [beside(t, 6), p]),
      };
    },
    lamb: () => {
      const lamb = () => { const { sheep } = garden.flock(); return sheep.find(s => s.lamb) || nearest(sheep); };
      const l = lamb();
      return {
        at: over(l, 1.5), still: apart(l, me) < 3.5,
        act: () => go([beside(l, 0.9)], { following: () => beside(lamb(), 0.9) }),
      };
    },
    eagle: () => {
      const e = wings.state();
      if (e.mode === 'waiting') {
        return {
          at: over(e.landing, 3.2), say: 'Climb on', now: true,
          act: () => { letGo(); act.ready(); wings.ask(true); wayfinding.walkTo(e.landing.x, e.landing.z); },
        };
      }
      const at = { x: e.x, y: e.y + 1.5, z: e.z };
      if (e.mode === 'coming') return { at, now: true, act() {} };
      if (e.mode !== 'soar') return LATER;
      if (handsFull()) return HANDS;
      return { at, far: 16, act: () => { letGo(); act.ready(); wayfinding.cancel(); calling = CALL_FOR; callWait = 0; } };
    },
    parting: () => {
      const z = riverZ(0), side = me.z < riverZ(me.x) ? -1 : 1;
      const onto = { x: 0, z: z + side * 9 }, across = { x: 0, z: z - side * 9 };
      const straight = Math.abs(me.x) < 2.5 && Math.abs(me.z - z) > 8;   // already on the road, short of the water
      return { at: { x: 0, y: 1.6, z }, act: () => go(straight ? [across] : [onto, across]) };
    },
    naming: () => {
      const beasts = () => garden.fauna().grazers.filter(g => !WARY.has(g.kind));
      const all = beasts();
      const i = all.indexOf(nearest(all));
      return { at: over(all[i], 1.9), act: () => go([beside(all[i], 1.4)], { following: () => beside(beasts()[i], 1.4) }) };
    },
    heavens: () => ({
      sky: true, far: 12,
      // (Too near the water to lie down? Up from it a little first.)
      act: () => { act.ready(); if (!act.lie()) go([upFromWater(4)], { after: act.lie }); },
    }),
    river: () => {
      const b = bank(2), d = riverEdgeDist(me.x, me.z);
      return { at: over(b, 1.2), still: d > 0.2 && d < 3.2 && !garden.cradling, act: () => go([b]) };
    },
    ladder: () => ({ at: over(LADDER_FOOT, 3), far: apart(LADDER_FOOT, me) + 15, act: () => go([LADDER_FOOT]) }),
    dove: () => ({ at: over(DOVES_ROCK, 3), act: () => go([DOVES_ROCK]) }),
    ground: () => {
      const dry = garden.watering().patches.filter(p => p.wet < 0.5);
      if (!dry.length) return LATER;                       // all of it green today
      if (garden.carrying) {
        const p = nearest(dry);
        return { at: over(p, 1.2), say: 'Pour it here', now: nearPool(), act: () => go([p]) };
      }
      if (garden.cradling) return HANDS;
      // v50: water is taken up at the still pool, in it or at its edge.
      const b = poolSide(0.5);
      return { at: over(b, 1.2), still: poolEdgeDist(me.x, me.z) < 0.9, act: () => go([b]) };
    },
    planting: () => {
      if (!garden.seedHeld) {
        spotFrom = null;
        // First the fruit, for its seed.
        const f = toFruit();
        return typeof f === 'string' ? f : { ...f, say: 'Eat some fruit' };
      }
      if (handsFull()) return HANDS;
      const s = plantingSpot();
      if (!s) return LATER;
      // Come up to it facing the place, as he must to set the seed there.
      const { x, z, facing } = s.stand;
      const before = { x: x - Math.sin(facing) * 1.8, z: z - Math.cos(facing) * 1.8 };
      return { at: over(s.tree, 1), say: 'Plant it here', now: true, act: () => go([before, { x, z }]) };
    },
    living: () => {
      const b = bank(-HALF_RIVER);
      return { at: over(bank(0), 1), far: apart(b, me) * 0.4, act: () => go([b]) };
    },
    road: () => {
      const p = stations.places().find(q => q.id === 'camino');
      return p ? { at: over(p, 2.6), far: apart(p, me) + 15, act: () => go([p]) } : LATER;
    },
  };

  // Where a place in the garden shows on the screen: whether it is ahead of
  // the camera at all, and if not, to which side it lies.
  const _v = new Vector3();
  function look(at) {
    camera.updateMatrixWorld();
    _v.set(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse);
    const ahead = _v.z < -0.5, right = _v.x >= 0;
    _v.applyMatrix4(camera.projectionMatrix);
    return { ahead, right, x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight };
  }

  return {
    update, letGo, ready, look,
    // What the visitor has asked for and not yet had, or null (works.js, each
    // frame): his hands are kept for it, and as it is asked for any water in
    // them is let fall (v50), so that it never stands in the way.
    want(id) {
      if (id && id !== 'ground' && id !== wanted) garden.spill();
      wanted = id;
    },
    // Everything let go, for good (main.js, if the light ever fails).
    putOut() { letGo(); wanted = null; handsWanted = false; },
    ids: Object.keys(LEADS),
    // What leads him to a thing now: the light's place and its tap, or (as
    // `not`) why there is none.
    lead(id) {
      try {
        const l = LEADS[id]();
        return typeof l === 'string' ? { not: l } : l;
      } catch (_) {
        return { not: LATER };   // a thing a later version moved: never worth stopping the garden for
      }
    },
    far: l => (l.far !== undefined ? l.far : apart(l.at, me)),
    get sent() { return sent; },
    get busy() { return sent || calling > 0; },
    // Whether he is to keep his hands free for what he was asked to do (a
    // lamb at his feet would go up in his arms, and that be lost).
    get handsWanted() { return handsWanted; },
    // Whether something other than water was asked for, and waits for him…
    get asked() { return !!wanted && wanted !== 'ground'; },
    // …and whether he is on his way to it just now: no water is taken up
    // then, though his way lie through the pool (garden.js).
    get dryHands() { return this.asked && this.busy; },
    // AB#202: with something else asked for he has come into the pool of
    // himself and taken up water, which is the newer wish (works.js) — and
    // whether that water is still in his hands, and he still by the pool.
    get tookWater() { return this.asked && garden.carrying && !!this.lead('ground').now; },
    get hasWater() { return garden.carrying && nearPool(); },
  };
}
