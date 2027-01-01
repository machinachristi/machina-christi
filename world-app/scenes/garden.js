// Assembles the whole of Eden: heavens, land, river, vegetation, creatures.
// Everything Genesis 1–2 names has at least a simple presence from this first
// version — refinement passes deepen what is already here.

import * as THREE from 'three';
import './rising.js';   // (first: before any material is drawn)
import { createSky, HORIZON } from './sky.js';
import { createTerrain, heightAt, riverZ, riverEdgeDist, GARDEN_RADIUS, CROSSING, POOL, POOL_MOST, poolReach } from './terrain.js';
import { createWater } from './water.js';
import { createParting, ROAD_X } from './parting.js';
import { createMemorial } from './memorial.js';
import { createPsaltery } from './psaltery.js';
import { createBeginning } from './beginning.js';
import { createVegetation, TREE_OF_LIFE_POS, TREE_OF_KNOWLEDGE_POS } from './vegetation.js';
import { createCreatures } from './creatures.js';
import { createStones } from './stones.js';
import { createMist } from './mist.js';
import { createReeds } from './reeds.js';
import { createGate, GATE_POS } from './gate.js';
import { createPresence } from './presence.js';
import { createReflections } from './reflections.js';
import { createWake } from './wake.js';
import { createPetals } from './petals.js';
import { createDew } from './dew.js';
import { createSpring, SPRING_POS } from './spring.js';
import { createFruit } from './fruit.js';
import { createFootprints } from './footprints.js';
import { createApron } from './apron.js';
import { createWealth } from './wealth.js';
import { createNests } from './nests.js';
import { createWaterTree } from './watertree.js';
import { createGrain } from './grain.js';
import { createStorks } from './storks.js';
import { createLocusts } from './locusts.js';
import { createPuddles } from './puddles.js';
import { createWildflowers } from './wildflowers.js';
import { createRainbow } from './rainbow.js';
import { createCedars } from './cedars.js';
import { createWeb } from './web.js';
import { createWillows } from './willows.js';
import { createAnts } from './ants.js';
import { createShadows } from './shadows.js';
import { createVine } from './vine.js';
import { createLeaves } from './leaves.js';
import { createConies } from './conies.js';
import { createCranes } from './cranes.js';
import { createPalms } from './palms.js';
import { createAlmond } from './almond.js';
import { createFrankincense } from './frankincense.js';
import { createHyssop } from './hyssop.js';
import { createLilies } from './lilies.js';
import { createCamphire } from './camphire.js';
import { createFig } from './fig.js';
import { createVapours } from './vapours.js';
import { createMyrtle } from './myrtle.js';
import { createFoxes } from './foxes.js';
import { createSheaves } from './sheaves.js';
import { createHoarfrost } from './hoarfrost.js';
import { createOlive } from './olive.js';
import { createSprings } from './springs.js';
import { createMandrakes } from './mandrakes.js';
import { createBehemoth } from './behemoth.js';
import { createRays } from './rays.js';
import { createOwl } from './owl.js';
import { createDeeps } from './deeps.js';
import { createRam } from './ram.js';
import { createRods } from './rods.js';
import { createSeed } from './seed.js';
import { createWildVine } from './wildvine.js';
import { createRocks } from './rocks.js';
import { createSwallows } from './swallows.js';
import { createSpices } from './spices.js';
import { createStump } from './stump.js';
import { createCleft } from './cleft.js';
import { createHoney } from './honey.js';
import { createOstrich } from './ostrich.js';
import { createLightning } from './lightning.js';
import { createMustard } from './mustard.js';
import { createManna } from './manna.js';
import { createEyrie, CRAG } from './eyrie.js';
import { createHind } from './hind.js';
import { createAcacia } from './acacia.js';
import { createTender } from './tender.js';
import { createFlags } from './flags.js';
import { createFry } from './fry.js';
import { createDoves } from './doves.js';
import { createWatering } from './watering.js';
import { createBlossom } from './blossom.js';
import { createMurmuration } from './murmuration.js';
import { createLiving } from './living.js';
import { createGather } from './gather.js';
import { createPlanting } from './planting.js';
import { createFlock } from './flock.js';
import { createHost } from './host.js';
import { createLadder, LADDER_FOOT } from './ladder.js';
import { createPraise } from './praise.js';
import { windOf } from './wind.js';
import { breathe } from '../util.js';
import { gatherTroupes } from '../troupe.js';

// Async, with a breath between the heavy build steps: the iframe shares the
// parent page's main thread, so yielding here is what lets the veil's
// "entering…" line keep breathing while the garden takes shape behind it.
export async function createGarden(scene, rng) {
  // Fog shares the sky's horizon tone so the garden's edge dissolves into
  // light rather than ending — no walls, no visible boundary.
  scene.fog = new THREE.Fog(HORIZON.getHex(), 55, 115);

  // v53 (Genesis 1:20-25): which of the garden's things are beasts and which
  // are of the water and the air, noted as each is built, so that when the
  // first days are shown (beginning.js) none is seen before its own. `part`
  // picks the living part, where it was built along with its tree or its rock.
  const beasts = [], fowl = [], weather = [];
  const noting = (list, build, part = made => made) => {
    const n = scene.children.length;
    const made = build();
    list.push(...part(scene.children.slice(n)));
    return made;
  };
  const last = made => made.slice(-1);
  const lastOf = made => made[0].children.slice(-1);

  const sky = createSky(scene);
  await breathe();
  const terrain = createTerrain(scene, rng);
  // v26 (Deuteronomy 32:2): the ground's own material answers the rain — the
  // grass stands greener for a while after a shower. No geometry, no draws,
  // no stream draws.
  const tender = createTender(terrain.mesh.material);
  await breathe();
  const water = createWater(scene);   // draws its own course from terrain's riverCourse()
  await breathe();
  const vegetation = createVegetation(scene, rng);
  await breathe();
  // Fruit in season (v10) picks a few of vegetation's own tree spots, so it
  // must come after planting and before creatures — creatures.js folds its
  // spots into the one naming candidate list. The Tree of Life's own fruit
  // (v11) joins that same list.
  const fruit = createFruit(scene, vegetation.treeSpots);
  // v12 (Psalm 1:3): a tree apart at the river's bank, always fruited, joins
  // the same one naming candidate list as every other fruit in the garden.
  const waterTree = createWaterTree(scene);
  // v13 (Psalm 104:17): the stork's own nest, high in her own fir tree,
  // joins the same list — built here so her spot is ready for it.
  const storks = noting(fowl, () => createStorks(scene), lastOf);
  // v15: the sacred trees' nests are built before the creatures now, not
  // after, so their keepers (Psalm 84:3) and the spiders at their webs
  // (Proverbs 30:28) can join that one naming list too. Both carry their own
  // seeded streams, so building them earlier shifts nothing already planted.
  const nests = noting(fowl, () => createNests(scene), made => made.slice(1));
  const web = noting(beasts, () => createWeb(scene), last);
  // v16: the willows of the brook (Leviticus 23:40) and the ants' own road
  // (Proverbs 6:6-8) are built here too, before the creatures, so their
  // spots fold into the one naming list. Both carry their own seeded
  // streams, so building them here shifts nothing already planted.
  const willows = createWillows(scene);
  const ants = noting(beasts, () => createAnts(scene));
  // v17: the vine (Micah 4:4) climbs one of vegetation's own planted trees,
  // and the conies (Proverbs 30:26) keep the goats' own rocky rim — both
  // built here too, before the creatures, so their spots fold into the one
  // naming list. Both carry their own seeded streams, so building them here
  // shifts nothing already planted.
  const vine = createVine(scene, vegetation.treeSpots);
  const conies = noting(beasts, () => createConies(scene));
  // v18: the almond (Jeremiah 1:11) and frankincense (Song of Solomon 4:14)
  // stands, and the hyssop tucked among the rocky rim (1 Kings 4:33, the
  // freshly-generated idea this run) — built here too, before the
  // creatures, so their spots fold into the one naming list. Each carries
  // its own seeded stream, so building them here shifts nothing already
  // planted. The palms (v17, Psalm 92:12) move up alongside them: their
  // spots were built but never folded into this list — fixed now, on the
  // same idiom as everything else here.
  const almond = createAlmond(scene);
  const frankincense = createFrankincense(scene);
  const hyssop = createHyssop(scene);
  const palms = createPalms(scene);
  // v19: the lilies among their thorns (Song of Solomon 2:2), the camphire
  // orchard (Song of Solomon 4:13), and the one fig tree that keeps the long
  // year rather than the day (Matthew 24:32) — built here too, before the
  // creatures, so their spots fold into the one naming list. Each carries
  // its own seeded stream, so building them here shifts nothing already
  // planted.
  const lilies = createLilies(scene);
  const camphire = createCamphire(scene);
  const fig = createFig(scene);
  // v20: the myrtle and the fir come up beside the lilies' own thorn stands
  // (Isaiah 55:13), so they are built straight after them; the sheaves stand
  // at the edge of the grain (Genesis 37:7); and the little foxes keep to
  // the one vine (Song of Solomon 2:15). All three fold their spots into the
  // one naming list, and each carries its own seeded stream, so building
  // them here shifts nothing already planted.
  const myrtle = createMyrtle(scene, lilies.spots);
  const sheaves = createSheaves(scene);
  const foxes = noting(beasts, () => createFoxes(scene, vine.spot.pos));
  // v21: the olive one dove goes to for a leaf (Genesis 8:11), the springs
  // broken out of the rim (Psalm 104:10), the mandrakes keeping the ground
  // under the vine (Song of Solomon 7:13 — so they come after it), and
  // behemoth lying on a bank the willows compass about (Job 40:21-22 — so
  // he comes after them). All four fold their spots into the one naming
  // list, and each carries its own seeded stream, so building them here
  // shifts nothing already planted.
  const olive = createOlive(scene);
  const springs = createSprings(scene);
  const mandrakes = createMandrakes(scene, vine.spot.pos);
  const behemoth = noting(beasts, () => createBehemoth(scene, willows.spots));
  // v22: where the one rill that finds the great river runs into it, deep
  // calls to deep (Psalm 42:7 — so it comes after the springs); the ram held
  // by his horns on the eastern rim (Genesis 22:13); and the poplar, hazel
  // and chestnut standing over the watering place (Genesis 30:37). All three
  // fold their spots into the one naming list, and each carries its own
  // seeded stream, so building them here shifts nothing already planted.
  const deeps = createDeeps(scene, springs.mouths);
  const ram = noting(beasts, () => createRam(scene));
  const rods = createRods(scene);
  // v23: the wild vine that ran out along open meadow with no one to plant
  // it (Psalm 80:8-9); the conies' own houses in the rock, worn pale at the
  // doorway (Proverbs 30:26 — so they come after the conies, and are set
  // from the homes those conies were already given); the bed of spices on
  // the warm south slope (Song of Solomon 4:16); and the cut stump that
  // sprouts again within the scent of water (Job 14:7-9, the freshly-
  // generated idea this run). All four fold their spots into the one naming
  // list, and each carries its own seeded stream, so building them here
  // shifts nothing already planted.
  const wildvine = createWildVine(scene);
  const rocks = createRocks(scene, conies.homes);
  const spices = createSpices(scene);
  const stump = createStump(scene);
  // v24: the dove in the clefts of the rock, in the secret places of the
  // stairs (Song of Solomon 2:14); the honey the same rock keeps in a hollow
  // of its far shoulder (Psalm 81:16, the freshly-generated idea this run —
  // so it comes after the rock, which says where the hollow is); and the
  // ostrich ranging the south with her eggs left in the dust behind her
  // (Job 39:13-16). All three fold their spots into the one naming list,
  // and each carries its own seeded stream, so building them here shifts
  // nothing already planted.
  const cleft = noting(fowl, () => createCleft(scene), lastOf);
  const honey = createHoney(scene, cleft.honey);
  const ostrich = noting(beasts, () => createOstrich(scene));
  // v25: the mustard grown into a tree with the birds of the air lodging
  // in it (Matthew 13:31-32), and the manna found lying on the meadow as the
  // dew goes up (Exodus 16:14) — both built here, before the creatures, so
  // their spots fold into the one naming list. Each carries its own seeded
  // stream, so building them here shifts nothing already planted.
  const mustard = noting(fowl, () => createMustard(scene), last);
  const manna = createManna(scene);
  // v26: the hind keeping the stair of ledges under the eagle's crag
  // (Habakkuk 3:19), and the shittah trees on the dry southern rim (Isaiah
  // 41:19, the freshly-generated idea this run — they keep clear of
  // vegetation's own tree spots, so they come after the planting). Both
  // fold their spots into the one naming list, and each carries its own
  // seeded stream, so building them here shifts nothing already planted.
  const hind = noting(beasts, () => createHind(scene), made => made.slice(1));
  const acacia = createAcacia(scene, vegetation.treeSpots);
  // The cedars move up here from further down (v22): the owl keeps her night
  // watch on their boughs, so the stand has to stand before she does. Their
  // own seeded stream means building them earlier shifts nothing planted.
  const cedars = createCedars(scene);
  const owl = noting(fowl, () => createOwl(scene, cedars.spots));
  // v27: the flags standing up out of the mire in the shallows (Job 8:11),
  // built here, before the creatures, so their spots fold into the one
  // naming list; their own seeded stream shifts nothing already planted.
  const flags = createFlags(scene);
  // v36 (Song of Solomon 5:12): doves washing in a shallow of the slow
  // reach — built before the creatures so they can be named, on their own
  // seeded stream, so nothing already planted shifts.
  const doves = noting(fowl, () => createDoves(scene));
  const namables = [
    ...fruit.spots, vegetation.lifeFruitSpot, waterTree.spot, storks.spot,
    ...nests.spots, ...web.spots, ...willows.spots, ...ants.spots,
    vine.spot, ...conies.spots, ...palms.spots, ...almond.spots,
    ...frankincense.spots, ...hyssop.spots, ...lilies.spots,
    ...camphire.spots, fig.spot, ...myrtle.spots, ...sheaves.spots,
    ...foxes.spots, olive.spot, ...springs.spots, ...mandrakes.spots,
    ...behemoth.spots, ...deeps.spots, ...ram.spots, ...rods.spots,
    ...wildvine.spots, ...rocks.spots, ...spices.spots, ...stump.spots,
    ...cleft.spots, ...honey.spots, ...ostrich.spots,
    ...mustard.spots, ...manna.spots, ...hind.spots, ...acacia.spots,
    ...flags.spots, ...doves.spots,
  ];
  const creaturesFrom = scene.children.length;
  const creatures = createCreatures(scene, rng, namables);
  // v46: the creatures' many moving parts — bodies, heads, legs, wings —
  // drawn by a few troupes instead of one draw call apiece (troupe.js).
  // They still move exactly as before; only the drawing is gathered.
  const troupe = gatherTroupes(scene, scene.children.slice(creaturesFrom));
  beasts.push(...scene.children.slice(creaturesFrom));
  // v27: the fry swarming in the shallows of the slow reach (Genesis 1:20),
  // and the first of Adam's own work — the dry patches of ground he waters
  // (Genesis 2:5-6, 2:15), since v50 round the still pool and with its
  // water, laid clear of every tree and every named thing. Each on its own
  // seeded stream, after everything above.
  const fry = noting(fowl, () => createFry(scene));
  const watering = createWatering(scene, vegetation.treeSpots, namables);
  // Jacob's ladder on the far bank (Genesis 28:12, AB#106): the way up to
  // heaven, with the angels going up and down it and Jacob's stone at its
  // foot. Built here, before the solids, because the stone is one of them;
  // its own seeded stream, so nothing already planted shifts.
  const ladderFrom = scene.children.length;
  const ladder = createLadder(scene);
  const ladderParts = scene.children.slice(ladderFrom);
  // The garden's solid rock, as circles on the ground (v27, footing.js):
  // the eagle's crag with the hind's stair against it, the dove's stepped
  // rock, the conies' houses, and Jacob's stone. The walker goes round
  // these, not through. And (v50) the still pool's water, which is no
  // circle: flowers and the flock keep out of it, but he may wade in
  // (it is marked `water`, and footing leaves it out).
  const solids = [
    { x: CRAG.x, z: CRAG.z, r: 4.6 },
    cleft.rock,
    ...rocks.state().houses.map(h => ({ x: h.x, z: h.z, r: 1.0 })),
    ladder.solid,
    { x: POOL.x, z: POOL.z, r: POOL_MOST, reach: poolReach, water: true },
  ];
  // v28 (Isaiah 35:1-2): the ground blossoms wherever he walks, and sings
  // as it does. Nothing is placed at build time — it needs only the rock to
  // keep its flowers out of, so it comes straight after the solids.
  const blossom = createBlossom(scene, solids);
  // v31 (John 10:4; Psalm 23:2): a flock of its own that knows him — it
  // follows where he goes, round the same rock he goes round, and lies down
  // round him when he stands. It grazes round the trees rather than through
  // them, so it takes vegetation's tree spots. Its own seeded stream, drawn
  // only here.
  const flock = noting(beasts, () => createFlock(scene, solids, vegetation.treeSpots));
  // v25 (Deuteronomy 32:11): the crag under the eagle's nest, and her two
  // young in it. Built after the creatures because it answers to her — it
  // is told each frame whether she is stirring them up — and on its own
  // seeded stream, so nothing already planted shifts.
  const eyrie = noting(fowl, () => createEyrie(scene), last);
  const stones = createStones(scene);
  const mist = createMist(scene);
  await breathe();
  // The v8/v9 refinements each carry their own seeded stream, so building them
  // shifts nothing already planted from the shared `rng` above. Yield between
  // the clusters so their geometry-building doesn't block the main thread in
  // one stretch — that freeze is what made entering feel slow.
  const reeds = createReeds(scene);
  const gate = createGate(scene);
  await breathe();
  const presence = createPresence(scene);
  const reflections = createReflections(scene, vegetation.treeSpots);
  await breathe();
  const wake = createWake(scene);
  const petals = createPetals(scene, vegetation.treeSpots);
  const dew = createDew(scene);
  await breathe();
  // v10, each on its own seeded stream (spring) or none at all (footprints,
  // purely event-driven): the spring of Eden, and the walker's own steps.
  const spring = createSpring(scene);
  const footprints = createFootprints(scene);
  await breathe();
  // v11, each its own seeded stream (or none, apron — a fixed cluster needs
  // no per-frame update at all): the fig-leaf foreshadowing and the Pishon's
  // wealth. (The nests themselves now build further up, with the creatures.)
  const apron = createApron(scene);
  const wealth = createWealth(scene);
  // v12 (Psalm 65:13): grain in two low valleys, still until the same
  // evening gust that already bows the trees reaches them.
  const grain = createGrain(scene);
  // v13 (Proverbs 30:27): locust bands drift the open meadow, no king over
  // any of them.
  const locusts = noting(beasts, () => createLocusts(scene));
  // v14: low puddles glisten after a shower (Psalm 65:10), wildflowers dot
  // the meadow (Genesis 1:11 — no per-frame update at all, a fixed
  // dressing), and a rainbow eases in with the same clearing glow the sky
  // already carries once the rain has passed (Genesis 9:13).
  const puddles = createPuddles(scene);
  const wildflowers = createWildflowers(scene);
  const rainbow = noting(weather, () => createRainbow(scene));
  // v16 (Psalm 102:11): every tree's own shadow, drawn out long toward
  // evening and swinging round with the sun. Needs vegetation's tree spots,
  // so it comes after the planting.
  const shadows = createShadows(scene, vegetation.treeSpots);
  // v17: leaves scud before the same evening wind that already bows the
  // trees (Psalm 1:4), and a skein of cranes crosses at their own appointed
  // hour (Jeremiah 8:7) — cranes carry no per-frame dependency on anything
  // above, so they build here too. (Palms now build earlier, alongside
  // v18's own fixed plantings — see above.)
  const leaves = createLeaves(scene);
  const cranes = noting(fowl, () => createCranes(scene));
  // v19 (Psalm 135:7, the freshly-generated idea this run): vapours ascend
  // off the water and the warm ground through the heat of the middle day —
  // the mist's own opposite number, and no dependency on anything above it.
  const vapours = createVapours(scene);
  // v20 (Psalm 147:16, the freshly-generated idea's neighbour in the
  // backlog): hoarfrost lies over the open grass on the coldest turn of the
  // long year, through the last watch of the night only — no dependency on
  // anything above it.
  const hoarfrost = createHoarfrost(scene);
  // v21 (Job 38:24, the freshly-generated idea this run): where a low sun
  // finds a gap in a crown the light comes through it and lies out across
  // the grass — shadows.js's other half, and it needs the same tree spots,
  // so it builds here beside it.
  const rays = createRays(scene, vegetation.treeSpots);
  // v22 (Genesis 1:11-12, the freshly-generated idea this run): the meadow
  // stands full of seed, and it is the walker brushing past a head — not the
  // hour and not the gust — that looses the down off it.
  const seed = createSeed(scene);
  // v23 (Psalm 84:3): at evening the swallows come down onto the river and
  // work it end to end, touching the water at the bottom of every beat. They
  // ride the course itself, so they need nothing built above them.
  const swallows = noting(fowl, () => createSwallows(scene));
  // v24 (Job 38:25): lightning kindled far off in the heaviest of a shower,
  // and the thunder a while after it. It reads only the sky's own rain.
  const lightning = noting(weather, () => createLightning(scene));
  // v29 (Matthew 6:26; Genesis 1:20): the great flock keeping the garden's
  // sky, wheeling as one body, that comes to wheel before him when he stands
  // still to look. Its own seeded stream, drawn only here; it needs nothing
  // built above it.
  const murmuration = noting(fowl, () => createMurmuration(scene));
  // v30: the river alive with light — the sun's glittering path on it by
  // day, the moon's by night, and the water's own soft light where he wades
  // (Revelation 22:1). Its own seeded stream, drawn only here.
  const living = createLiving(scene);
  // v30 (Genesis 2:16): a fig or a pomegranate gives a ripe fruit into his
  // hands when he stands under it. It reads fruit.js's own trees; nothing
  // placed, nothing drawn from any stream.
  const gather = createGather(scene, fruit.spots);
  // v34 (Genesis 15:5; Psalm 147:4): the host of the night sky — thousands
  // more stars and the Milky Way, for whoever lies back in the grass at night
  // to look up. It rides the sky's own firmament and reads its signs; its
  // own seeded streams, drawn only here.
  const host = createHost(sky.celestial, sky.signs);
  // v44 (Psalm 150:6; Isaiah 55:12): stand under the Tree of Life and the
  // whole garden praises — its fruit kindles, and a ring of light goes out
  // from its root to the rim, the trees bowing, the river flashing and the
  // lambs leaping as it passes. It draws on the ground's own material (after
  // tender's lines), and counts the planted trees it reaches. Its own seeded
  // stream, drawn only here.
  const praise = createPraise(scene, terrain.mesh.material, vegetation.treeSpots);
  // v49 (Isaiah 43:16; Psalm 66:6): the waters part. Walking up the road
  // through the heart of the garden he comes to the river, and it divides
  // and stands up in two walls, and he goes over on dry ground, the flock
  // after him. Built after everything that stands in the river or by it.
  const parting = createParting(scene);
  // …and the twelve stones set up on the far bank the first time he does
  // (Joshua 4:7), named like any living thing once they stand.
  const memorial = createMemorial(scene, { onStand: spot => namables.push(spot) });
  // v52 (Psalm 33:2; 144:9): the golden harp in the meadow, and the ten
  // strings of light that spring up when he plays it (harping.js). Built
  // after everything placed by the rock and the named things, and only then
  // added to them, so nothing already planted shifts. Its own seeded stream.
  const psaltery = createPsaltery(scene);
  namables.push(psaltery.spot);
  solids.push(psaltery.solid);
  // v53 (Genesis 1; Job 38:4-7): the corner stone in the eastern meadow, and
  // the garden's first days, shown to him who stands by it (../beginning.js).
  // Added to the rock and the named things last, like the harp, and with its
  // own seeded stream, so nothing already planted shifts.
  const beginning = createBeginning(scene);
  namables.push(beginning.spot);
  solids.push(beginning.solid);
  const onTheWay = [];   // whoever may be on the bed, for whom the waters wait

  for (const p of flock.places) onTheWay.push(p);
  const partedFor = { free: true, nightNow: 0, others: onTheWay, following: 0, sky: scene.fog ? scene.fog.color : null };

  // Where the establishing shot gazes: between the two sacred trees.
  const sacredMidpoint = new THREE.Vector3()
    .addVectors(TREE_OF_LIFE_POS, TREE_OF_KNOWLEDGE_POS)
    .multiplyScalar(0.5);
  sacredMidpoint.y = heightAt(sacredMidpoint.x, sacredMidpoint.z);

  // The sky keeps the day's clock; its state (how deep into night, etc.)
  // flows to everything that keeps the hours — and back to the caller,
  // where the ambience listens to it too. The walker's position flows the
  // other way, so drawing near the sacred trees can be felt (reverence),
  // and drawing near a creature gives its name (the naming).
  let reverence = 0;
  let windNow = 0;
  // `lure`: the seat of a still walker by the water, or null — passed on to
  // the creatures, who draw near it (see creatures.js).
  // `facing`: the walker's yaw, radians — footprints alone need it, to point
  // each print the way it was walking.
  // `gaze` (v34, consider.js): whether he lies looking up, how far, and
  // where his eyes are — or null.
  // dancing (v38): whether he dances for joy just now — no fruit falls into
  // his hands meanwhile, he takes up no lamb, and the lambs leap with him.
  // speed, free (v44): how fast he goes, m/s, and whether he stands on his
  // feet as himself (not lying back, nor on the ladder) — what the Tree of
  // Life asks before the garden's praise goes out from it.
  // eye (AB#201): where the visitor sees from, and which way (x, z, fx, fz) —
  // for what may only happen out of their sight.
  // dryHands (v50): whether he is taken up with something other than water
  // — he lets any in his hands fall, and takes up none meanwhile.
  // asked (AB#202): whether something other than water was asked for and
  // waits for him (watering.js).
  function update(dt, playerPos, lure = null, facing = 0, gaze = null, arms = null, dancing = false,
    speed = 0, free = true, eye = null, dryHands = false, asked = false) {
    sky.setGaze(gaze ? gaze.k : 0);
    const hour = sky.update(dt, playerPos);   // the rain's drum rides with the walker
    // On the seventh day (v11, Genesis 2:2-3) the wind holds still and every
    // creature keeps a deeper rest — threaded through from the sky's own
    // day count rather than each module guessing at it independently.
    windNow = windOf(hour.t, hour.sabbath);
    // The praise first (v44): the tree, the trees, the river and the flock
    // below each answer where its ring stands this frame.
    praise.update(dt, playerPos, speed, free && !dancing, hour.night);
    // The waters next (v49): whether they stand parted is asked by everything
    // below that walks, grows, swims or drinks.
    partedFor.free = free;
    partedFor.nightNow = hour.night;
    partedFor.following = flock.following;
    parting.update(dt, playerPos, partedFor);
    memorial.update(dt, parting.northward);
    water.update(dt, hour.night);
    reverence = vegetation.update(dt, hour.night, playerPos, hour.t, hour.sabbath, praise);
    creatures.update(dt, hour.night, playerPos, lure, hour.sabbath, hour.t);
    reeds.update(dt, playerPos, hour.t);
    gate.update(dt, hour.night, hour.t);
    presence.update(dt);
    reflections.update(dt, hour.night);
    wake.update(dt, playerPos);
    petals.update(dt, hour.t);
    dew.update(dt, hour.t);
    mist.update(dt, hour.t);
    spring.update(dt);
    footprints.update(dt, playerPos, facing);
    wealth.update(dt);
    nests.update(dt);
    waterTree.update(hour.t, hour.sabbath);
    grain.update(hour.t, hour.sabbath, hour.year);
    storks.update(dt);
    locusts.update(dt);
    puddles.update(dt, hour.rain);
    rainbow.update(dt, hour.rain, hour.clearing, hour.sunElev, hour.sunAz);
    web.update(dt, hour.t);
    ants.update(dt, hour.night);
    shadows.update(dt, hour.sunElev, hour.sunAz, hour.rain);
    conies.update(dt);
    leaves.update(dt, hour.t, hour.sabbath);
    cranes.update(dt, hour.t);
    camphire.update(hour.t, hour.sabbath);
    fig.update(hour.year);
    vapours.update(dt, hour.t, hour.rain);
    foxes.update(dt, hour.t);
    hoarfrost.update(dt, hour.year, hour.t);
    springs.update(dt, hour.rain);
    mandrakes.update(dt, hour.t);
    behemoth.update(dt, hour.night, parting.rising);
    rays.update(dt, hour.sunElev, hour.sunAz, hour.rain);
    owl.update(dt, hour.night);
    deeps.update(dt, hour.rain);
    ram.update(dt, hour.sabbath);
    seed.update(dt, playerPos, hour.t, hour.sabbath);
    swallows.update(dt, hour.t);
    spices.update(dt, hour.t);
    stump.update(hour.year);
    cleft.update(dt, playerPos);
    honey.update(dt, hour.night, hour.rain);
    ostrich.update(dt, hour.sabbath);
    lightning.update(dt, hour.rain);
    mustard.update(dt);
    manna.update(dt, hour.t, hour.sabbath);
    eyrie.update(dt, creatures.eagleMode());
    hind.update(dt, hour.sabbath);
    tender.update(dt, hour.rain);
    flags.update(hour.year);
    fry.update(dt, playerPos);
    doves.update(dt, playerPos, hour.night);
    // With a lamb in his arms (v36) his hands are full: no water is taken
    // up and no fruit given until it is down again — nor while he dances (v38).
    // v47: water is worth taking up while a tree he planted would drink it.
    // v50: on his way to anything but water, he lets it fall, and takes up none.
    // AB#201: nor with the lamb in his arms, or on his way to take it up —
    // however the water came there, it falls, and the lamb is never kept
    // waiting for it.
    const forLamb = flock.cradling || flock.asked === 'lamb';
    if (dryHands || forLamb) watering.spill();
    watering.update(dt, playerPos, forLamb || dancing || dryHands, planting.thirsty, asked);
    blossom.update(dt, playerPos, hour.night);
    murmuration.update(dt, hour.t, playerPos, facing, hour.sunAz, !!(gaze && gaze.lying));
    living.update(dt, playerPos, hour, hour.moonDir, praise.ring);
    // (Nor while he is bent down planting, v47.)
    gather.update(dt, playerPos, facing, forLamb || dancing || planting.busy);
    // v47: the seed of a fruit eaten, planted by the river and watered —
    // not with a lamb in his arms, nor dancing, sitting, lying back or on
    // the ladder.
    planting.update(dt, playerPos, facing, forLamb || dancing || !!lure || !free, watering.carrying);
    flock.update(dt, playerPos, hour.t, hour.night, {
      arms, facing, resting: !!lure, handsFull: watering.carrying || gather.busy || planting.busy || dancing, joy: dancing || parting.rejoicing,
      praise: praise.ring, free, eye,
    });
    host.update(dt, hour, gaze);
    ladder.update(dt);
    return hour;
  }

  // Where a watcher lying in the grass looking up (v34) should turn his
  // eyes, if anywhere: a sign or the moon by night, the flock come to wheel
  // over him by day. `eye` is where he looks from; `out` gets a unit
  // direction (world).
  function heavensGuide(eye, out) {
    if (host.guide(out)) return true;
    if (!murmuration.aboveHim(out)) return false;
    out.sub(eye);
    if (out.lengthSq() < 1e-6) return false;
    out.normalize();
    return true;
  }

  // v46 (Ezekiel 17:3): whether a great eagle could come down to the grass
  // here — dry, nearly level, inside the garden, and a wingspan clear of
  // every tree, every rock, every named thing and every landmark. Asked only
  // when she is about to come (wings.js), never per frame.
  // Each is held by its own place (`p`), read afresh each time it is asked:
  // the ostrich, the hind and her fawn, the foxes, the doves go about. Of
  // the named things, many are trees and bushes and some are big beasts;
  // the small ones (a lily, an ant, a coney) she will not land on, but may
  // fly low over.
  const LOW_KINDS = new Set(['lily', 'hyssop', 'mandrake', 'spice', 'ant', 'honey', 'manna', 'sheaf',
    'eggs', 'spring', 'deep', 'flag', 'coney', 'fox', 'dove', 'sparrow', 'swallow', 'spider', 'stump', 'rock', 'stones', 'psaltery', 'cornerstone']);
  const tall = [
    ...vegetation.treeSpots.map(t => ({ p: t, r: 3.6 })),
    ...cedars.spots.map(c => ({ p: c, r: 3.6 })),
    ...namables.map((n) => {
      const p = n.group ? n.group.position : n.pos;
      const low = LOW_KINDS.has(n.kind);
      return p ? { p, r: low ? 2.4 : 3.6, low } : null;
    }).filter(Boolean),
    ...solids.map(s => ({ p: s, r: s.r + 2.5 })),
    { p: TREE_OF_LIFE_POS, r: 8 },
    { p: TREE_OF_KNOWLEDGE_POS, r: 8 },
    { p: LADDER_FOOT, r: 8 },
    { p: GATE_POS, r: 8 },
    { p: SPRING_POS, r: 6 },
    { p: memorial.at, r: 2.4, low: true },
  ];
  function openGround(x, z) {
    if (Math.hypot(x, z) > GARDEN_RADIUS - 7) return false;
    // (The meadow lies low in places, below the water's own surface, and is
    // dry grass there all the same: only the channels are water.)
    if (riverEdgeDist(x, z) < 1.6) return false;
    const h = heightAt(x, z);
    for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
      if (Math.abs(heightAt(x + dx, z + dz) - h) > 0.8) return false;
    }
    for (const t of tall) {
      const dx = t.p.x - x, dz = t.p.z - z;
      if (dx * dx + dz * dz < t.r * t.r) return false;
    }
    return true;
  }
  // …and, for her way down to the grass and up from it, whether (x, z) lies
  // within the reach of anything tall: a tree, a bush, a big beast, a rock,
  // a landmark.
  function tallNear(x, z) {
    for (const t of tall) {
      if (t.low) continue;
      const dx = t.p.x - x, dz = t.p.z - z;
      if (dx * dx + dz * dz < t.r * t.r) return true;
    }
    return false;
  }

  // v47 (Genesis 1:29; 1 Corinthians 3:6): the trees he plants by the river
  // from the seed of a fruit he has eaten, and waters, and that the garden
  // remembers. Never on anything the eagle keeps clear of, nor on the dry
  // ground he waters; and once planted, she keeps clear of them too. Built
  // last: it places nothing at build time but what this device remembers,
  // and draws only from a stream of its own.
  // A tree needs less room than her wings: a stride or two clear of each
  // tree, named thing and rock, wider round the landmarks, and clear of the
  // dry patches by more than both their reaches, so water brought to one is
  // never poured on the other.
  const plantAvoid = [
    ...vegetation.treeSpots.map(t => ({ p: t, r: 3.0 })),
    ...cedars.spots.map(c => ({ p: c, r: 3.2 })),
    ...namables.map((n) => {
      const p = n.group ? n.group.position : n.pos;
      return p ? { p, r: LOW_KINDS.has(n.kind) ? 1.6 : 2.6 } : null;
    }).filter(Boolean),
    ...solids.map(s => ({ p: s, r: s.r + 1.2 })),
    { p: TREE_OF_LIFE_POS, r: 6.5 },
    { p: TREE_OF_KNOWLEDGE_POS, r: 6.5 },
    { p: LADDER_FOOT, r: 6 },
    { p: GATE_POS, r: 6 },
    { p: SPRING_POS, r: 4.5 },
    { p: { x: ROAD_X, z: riverZ(ROAD_X) }, r: 8.5 },   // the road through the river (v49)
    ...watering.spots.map(p => ({ p, r: 4.2 })),
  ];
  const planting = createPlanting(scene, {
    gather, watering, radius: GARDEN_RADIUS, avoid: plantAvoid,
    onTree: t => tall.push({ p: t, r: 3.6 }),
  });

  return {
    update, heightAt, riverZ, radius: GARDEN_RADIUS, sacredMidpoint, openGround, tallNear,
    // v46: how the creatures are drawn — how many troupes, holding how many parts.
    troupes: { count: troupe.count, parts: troupe.parts },
    setTime: sky.setTime,
    setRain: sky.setRain,
    setDay: sky.setDay,
    hour: sky.state,
    // AB#130, the light pass: the one great light it takes its sun from,
    // and a word to the garden when it comes on or steps aside (the old
    // wedges of low light rest while it draws the shafts itself).
    greatLight: sky.greatLight,
    lightPass(on) { rays.rest(on); },
    stones: stones.list,
    crossing: CROSSING,
    constellations: sky.constellations,
    fauna: creatures.fauna,
    // (AB#201: and the flock's, as he comes near them, if nothing else is named.)
    named: () => creatures.named() || flock.near(),
    namedThing: creatures.namedThing,
    gate: gate.state,
    reeds: reeds.count,
    presence: presence.state,
    stir: presence.stir,
    reflections: reflections.count,
    wake: wake.state,
    petals: petals.state,
    dew: dew.state,
    spring: spring.state,
    footprints: footprints.state,
    fruit: fruit.spots,
    wealth: wealth.count,
    nests: nests.state,
    waterTree: waterTree.spot,
    storks: storks.spot,
    locusts: locusts.state,
    puddles: puddles.state,
    wildflowers: wildflowers.count,
    rainbow: rainbow.state,
    cedars: cedars.count,
    web: web.state,
    willows: willows.count,
    ants: ants.state,
    shadows: shadows.state,
    vine: vine.spot,
    conies: conies.state,
    leaves: leaves.state,
    cranes: cranes.state,
    palms: palms.count,
    almond: almond.count,
    frankincense: frankincense.count,
    hyssop: hyssop.count,
    lilies: lilies.count,
    camphire: camphire.count,
    fig: fig.state,
    vapours: vapours.state,
    myrtle: myrtle.count,
    sheaves: sheaves.count,
    foxes: foxes.state,
    hoarfrost: hoarfrost.state,
    olive: olive.pos,
    springs: springs.state,
    mandrakes: mandrakes.state,
    behemoth: behemoth.state,
    rays: rays.state,
    owl: owl.state,
    deeps: deeps.state,
    ram: ram.state,
    rods: rods.state,
    seed: seed.state,
    wildvine: wildvine.state,
    rocks: rocks.state,
    swallows: swallows.state,
    spices: spices.state,
    stump: stump.state,
    cleft: cleft.state,
    honey: honey.state,
    ostrich: ostrich.state,
    lightning: lightning.state,
    mustard: mustard.state,
    manna: manna.state,
    eyrie: eyrie.state,
    grain: grain.state,
    hind: hind.state,
    acacia: acacia.state,
    tender: tender.state,
    flags: flags.state,
    fry: fry.state,
    doves: doves.state,
    watering: watering.state,
    // A word for the work just done has the line first (the watering, then
    // the fruit given, v30); then the garden's praise, as it goes out (v44);
    // then the living water's name (v30); then the sheep's, as they come
    // to him or lie down round him (v31); then the great flock of birds'
    // own name, the moment it comes to him (v29).
    // (Before them all, v49, the waters' own word as they part.)
    tending: () => parting.caption() || planting.caption() || watering.caption() || gather.caption() || praise.caption() || living.caption()
      || flock.caption() || murmuration.caption(),
    // v44: the garden's praise — its state, its notes and voices, whether he
    // lifts up his hands in it, and a way to call it now (tests, the curious).
    // v49: the parted waters — their state, their sounds, how far he is in
    // between them, how close the view draws in there, whether he lifts up
    // his hands; and for his steps, what holds him off the standing water
    // and what leads him to the end of the way.
    parting: () => ({ ...parting.state(), memorial: memorial.state() }),
    partingSong: parting.song,
    get between() { return parting.within; },
    get partingNear() { return parting.near; },
    get partingHands() { return parting.hands; },
    keepDry: parting.keepIn,
    leadDry: parting.lead,
    onDryBed: parting.onBed,
    praise: praise.state,
    praiseSong: praise.song,
    praiseNow: praise.start,
    get praising() { return praise.praying; },
    get praiseRising() { return praise.rising; },
    flock: flock.state,
    ladder: ladder.state,
    flockSong: flock.song,
    living: living.state,
    livingSong: living.song,
    gather: gather.state,
    gatherSong: gather.song,
    // A fruit in his hand, or (v47) the seed he holds up to look at.
    holding: () => gather.holding() || planting.looking(),
    // v47: the trees he plants — their state, their notes, the seed in his
    // hand, how far he is bent to the ground, where one springs up now, a
    // word to give once, and where good ground lies (tests, the curious).
    planting: planting.state,
    plantSong: planting.song,
    plantHint: planting.hint,
    plantingGrowing: planting.growing,
    plantingSpot: (x, z) => planting.spotNear(x, z),
    get seedHeld() { return !!planting.seed; },
    get bend() { return planting.bend; },
    get plantingBusy() { return planting.busy; },
    murmuration: murmuration.state,
    blossom: blossom.state,
    bloomAt: blossom.bloomAt,
    psaltery,
    // v53: the first days. `others`: what the garden did not build itself —
    // the people, the great eagle — and so cannot give (main.js).
    beginning,
    castBeginning({ people, eagle }) {
      beginning.cast({ sky: sky.parts, ground: [terrain.mesh.material, water.mesh.material], beasts,
        fowl: [...fowl, ...eagle], people, last: ladderParts, never: weather });
    },
    song: blossom.song,
    // v34: the host of the night sky — `host` its state, `signNamed` the
    // sign whose name is given as a lying watcher's eyes come to it, and
    // `starSong` the notes the stars in sight have sung.
    host: host.state,
    signNamed: host.caption,
    starSong: host.song,
    heavensGuide,
    alsoWalking(pos) {
      blossom.alsoWalking(pos);
      onTheWay.push(pos);   // (v49: nor do the waters close on her)
    },
    solids,
    get carrying() { return watering.carrying; },
    // v50: the water in his hands let fall — asked to do something else, he
    // never keeps it at the cost of that. Returns whether there was any.
    spill: () => watering.spill(),
    // AB#201: and a lamb in his arms leaps down. Both, and his hands are
    // free: nothing he holds ever keeps him from a thing he is asked to do.
    freeHands() { const a = watering.spill(), b = flock.leap(); return a || b; },
    lambDown: () => flock.leap(),
    // What a tap on one of the flock asks (flock.js).
    sheep: flock.sheep,
    callFlock: flock.call,
    askFlock: flock.ask,
    endFlock: flock.end,
    get flockAsked() { return flock.asked; },
    get beckoning() { return flock.calling; },
    get takingUp() { return flock.takingUp; },
    // v38: whether a fruit is falling into his hands, held, or being eaten.
    get gathering() { return gather.busy; },
    // v36 (Isaiah 40:11): the lamb in his arms, and how far he is bent to it.
    get cradling() { return flock.cradling; },
    get stoop() { return flock.stoop; },
    get shoulder() { return flock.shoulder; },
    get reverence() { return reverence; },
    get wind() { return windNow; },
    get rush() { return murmuration.rush; },
  };
}
