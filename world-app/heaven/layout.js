// Where everything in heaven stands (AB#106) — one place to read it, so
// every module agrees. North is +z, as in Eden. The walker comes up the
// ladder at its head in the south, facing north, and the whole of heaven
// opens before him: the street of gold and the river of the water of life
// running up the middle toward the glory, the saints standing in ranks on
// both banks, and the Tree of Life over the river beyond them, at the foot of
// the image of Christ crowning His Mother (image.js, AB#204).

export const RADIUS = 45;                       // how far the walk may wander

// The head of the ladder, where it comes up through an opening in the sea of
// glass — and the way down again. He arrives a little north of it, far
// enough that the follow camera starts out in front of it, not over it.
export const LADDER_HEAD = { x: 0, z: -26, r: 1.7 };
export const ARRIVAL = { x: 0, z: -18.5, facing: 0 };

// The glory (Revelation 21:23; 4:3): light alone, out past where the walk
// can reach, with the emerald bow round about it. The image of the King and
// Queen of Heaven hangs before it, its middle at IMAGE: the light behind Them.
export const GLORY = { x: 0, y: 12.5, z: 78 };
export const IMAGE = { x: 0, y: 20.2, z: 67.8 };

// The river of the water of life, clear as crystal, proceeding out of the
// glory down the middle of the street (Revelation 22:1), and the street of
// pure gold, as it were transparent glass, on either side of it (21:21).
export const RIVER = { halfWidth: 1.25, from: -14 };
export const STREET = { halfWidth: 2.9 };

// The Tree of Life, on either side of the river (Revelation 22:2): a trunk on
// each bank of it, one crown over the water. It stands at the foot of the
// throne, where the river comes out (22:1), low enough that its crown never
// hides the image: not from the ladder, and not from where he stands nearest.
export const TREE = { z: 62, trunkX: 2.35, scale: 0.68 };

// Where the leaves of the tree come to the nations, and one into his hand
// (v37): on the banks just past the saints, where the tree itself first stood.
export const LEAVES_AT = { z: 35 };

// The saints in ranks on both banks, from just before the arrival to just
// before the tree: four rows a side, twenty ranks deep.
export const RANKS = { rowsX: [3.9, 6.1, 8.3, 10.5], from: -10.5, step: 2.15, count: 20 };

// Today's saint (if today keeps one) greets him at the head of the ladder.
export const GREETING = { x: 2.2, z: -15.4 };

// v54: the table prepared before him (Psalm 23:5). A few strides north of
// where he comes up a little table stands, set for one; when he sits down at
// it, it is laid on before him up the middle of everything — over the river,
// between the ranks of the saints and the two trunks of the Tree of Life — to
// the front of the multitude. `from` and `to` are its two ends, `set` how much
// of it always stands; its guests sit at `guestX` on either side.
export const TABLE = { from: -13.1, to: 49.5, half: 1.0, top: 0.78, set: 1.3, guestX: 1.58 };
// His own place at the near end of it: where he sits, and where he stands
// before he sits down and after he gets up.
export const HIS_PLACE = { x: 0, z: -13.62, standZ: -14.25, facing: 0 };
