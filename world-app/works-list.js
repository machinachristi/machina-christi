// What Adam can do in the garden (AB#187; works.js draws it): for each thing
// its picture, its name in two or three plain words, and the verse a visitor
// is given once he has done it.
//
// ADDING SOMETHING NEW FOR HIM TO DO? Four steps:
//   1. add its entry below, where its picture should stand on the page;
//   2. add its line to DID in main.js (how the garden knows it was done);
//   3. add its line to LEADS in leading.js (where the gold light stands for
//      it when "Show me" is tapped, and what a tap on the light sets him
//      doing);
//   4. set KEPT_FOR to the new version of the garden.
// If a version gives him nothing new to do, step 4 alone. The check in
// tests/world-start.spec.js fails until KEPT_FOR matches manifest.json.
//
// Name: begins with a verb, so that "Adam can…" runs on into it. Verse: the
// King James, word for word. Picture: lines on a 48 by 48 square, drawn to be
// understood without its name. `by: 'night'` means it can only be done then.
// `again: true`: once he has begun it himself, the light shows what comes next
// every time, and not only until he has done it once.
// The golden fish is a secret, and never goes on this list.

export const KEPT_FOR = 54;

export const WORKS = [
  {
    id: 'dance', name: 'Dance',
    verse: 'Praise him with the timbrel and dance.', source: 'Psalm 150:4',
    pic: '<circle cx="24" cy="9.5" r="4.2"/><path d="M11 8c3 6 7 9 13 9s10-3 13-9M24 17v11M24 28l-9 5 2 8M24 28l8 4 5 8"/>',
  },
  {
    id: 'psaltery', name: 'Play the harp',
    verse: 'Praise the LORD with harp: sing unto him with the psaltery and an instrument of ten strings.', source: 'Psalm 33:2',
    pic: '<path d="M13 41C8 30 8 18 12 8c5-3 9 0 13 4s8 4 13 1c1 12-9 24-25 28z"/><path d="M17.5 12v25.5M22 12.5v21.5M26.5 15.5v15M31 17.5v9"/>',
  },
  {
    id: 'beginning', name: 'See creation',
    verse: 'In the beginning God created the heaven and the earth.', source: 'Genesis 1:1',
    pic: '<path d="M5 31.5c4-3 7-3 11 0s7 3 11 0 7-3 11 0c2 1.5 3.5 2 5 2M9 39.5c4-2.5 7-2.5 10.5 0s7 2.5 10.5 0 6-2.5 9-.5"/><path d="M14.5 26a9.5 9.5 0 0 1 19 0"/><path d="M24 5v6M9.5 11.5l4 4.200M38.5 11.5l-4 4.200M4.5 24.5h4.5M39 24.5h4.5"/>',
  },
  {
    id: 'fruit', name: 'Eat some fruit',
    verse: 'Of every tree of the garden thou mayest freely eat.', source: 'Genesis 2:16',
    pic: '<path d="M24 16c8 0 13 5.5 13 12.5S31.5 41 24 41 11 35.5 11 28.5 16 16 24 16z"/><path d="M19.5 16.5L18 8.5l4 3 2-4 2 4 4-3-1.5 8"/><path d="M20 26.5v.1M27.5 25v.1M24 32v.1M30.5 31.5v.1M18 33v.1" stroke-width="3.6"/>',
  },
  {
    id: 'praise', name: 'Light the tree',
    verse: 'Let every thing that hath breath praise the LORD.', source: 'Psalm 150:6',
    pic: '<path d="M24 41V25M24 33l-5-5M24 30l5-5M17 41h14"/><path d="M24 6.5c5 0 8 3 8.5 6.5 4.5.5 7 3.5 7 7 0 4-3 7-7.5 7H16c-4.5 0-7.5-3-7.5-7 0-3.5 2.5-6.5 7-7 .5-3.5 3.5-6.5 8.5-6.5z"/>',
  },
  {
    id: 'lamb', name: 'Carry a lamb',
    verse: 'He shall gather the lambs with his arm, and carry them in his bosom.', source: 'Isaiah 40:11',
    pic: '<path d="M17 32.5a5.5 5.5 0 0 1-1.5-10.5 6 6 0 0 1 8.5-6 6.5 6.5 0 0 1 11 2.5 6 6 0 0 1 3 11 5 5 0 0 1-6 3z"/><path d="M15.5 18.5c-4-1.5-8 1-8 5.5 0 3.5 2 5.5 5 5.5M20 33v8M32 33v8"/><path d="M11 23.5v.1" stroke-width="3"/>',
  },
  {
    id: 'eagle', name: 'Ride an eagle',
    verse: 'They shall mount up with wings as eagles.', source: 'Isaiah 40:31',
    pic: '<path d="M3 15c8-2.5 14-.5 18.5 5.5L24 17l2.5 3.5C31 14.5 37 12.5 45 15c-3 1-4.5 2-5.5 4-2 .2-3.5 1-4.5 3-2 0-3.5.8-5 2.5L27 30l2.5 6-5.5-2.5-5.5 2.5 2.5-6-3-5.5c-1.5-1.7-3-2.5-5-2.5-1-2-2.5-2.8-4.5-3C7.5 17 6 16 3 15z"/>',
  },
  {
    id: 'parting', name: 'Part the river',
    verse: 'He turned the sea into dry land.', source: 'Psalm 66:6',
    pic: '<path d="M6 41V18c0-6 5-9 9-7 3 1.5 3.5 5.5.5 6.5C17 25 18.5 33 18.5 41M42 41V18c0-6-5-9-9-7-3 1.5-3.5 5.5-.5 6.5C31 25 29.5 33 29.5 41"/><path d="M24 41v-3M24 33v-3M24 25.5v-2.5M24 18.5v-2"/>',
  },
  {
    id: 'naming', name: 'Name an animal',
    verse: 'Whatsoever Adam called every living creature, that was the name thereof.', source: 'Genesis 2:19',
    pic: '<ellipse cx="13.5" cy="22" rx="3.8" ry="5"/><ellipse cx="20" cy="13.5" rx="3.8" ry="5"/><ellipse cx="28" cy="13.5" rx="3.8" ry="5"/><ellipse cx="34.5" cy="22" rx="3.8" ry="5"/><path d="M24 24c5.5 0 10.5 6 10.5 11 0 4-3.5 5.5-6 4.5-3-1.2-6-1.2-9 0-2.5 1-6-.5-6-4.5 0-5 5-11 10.5-11z"/>',
  },
  {
    id: 'heavens', name: 'Watch the sky',
    verse: 'The heavens declare the glory of God.', source: 'Psalm 19:1',
    pic: '<path d="M30 9.5A13.5 13.5 0 1 0 39 30 11 11 0 0 1 30 9.5z"/><path d="M38 9v7M34.5 12.5h7M12 7v5M9.5 9.5h5"/>',
  },
  {
    id: 'river', name: 'Sit by the river',
    verse: 'He leadeth me beside the still waters.', source: 'Psalm 23:2',
    pic: '<circle cx="19" cy="10" r="4"/><path d="M18 14.5c-2 4-2.5 8-1.5 13H28l3 6M18.5 20l8 3"/><path d="M6 36c3-2.5 6-2.5 9 0s6 2.5 9 0 6-2.5 9 0 6 2.5 9 0M12 42c3-2.5 6-2.5 9 0s6 2.5 9 0 6-2.5 9 0"/>',
  },
  {
    id: 'ladder', name: 'Climb to heaven',
    verse: 'Behold a ladder set up on the earth, and the top of it reached to heaven.', source: 'Genesis 28:12',
    pic: '<path d="M16 42l4-36M32 42L28 6M17.2 35h13.8M18 28h12.2M18.8 21h10.6M19.5 14h9"/>',
  },
  {
    id: 'dove', name: 'Find the dove',
    verse: 'Let me hear thy voice; for sweet is thy voice.', source: 'Song of Solomon 2:14',
    pic: '<path d="M7 20c5 2.5 9.5 2 13-1.5C22 12 26 9 31 9c4 0 6.5 2.5 6.5 6l4.5 2-4.5 2.5C37.5 30 31 36 22 36c-3 0-6-.8-8.5-2.5l6-2.5C12.5 29.5 8 26 7 20z"/><path d="M20 18.5c1 5.5 4.5 8.5 10 9"/><path d="M33 14v.1" stroke-width="3"/>',
  },
  {
    id: 'ground', name: 'Water the ground', again: true,
    verse: 'The desert shall rejoice, and blossom as the rose.', source: 'Isaiah 35:1',
    pic: '<path d="M24 6c5 6 8 10 8 14a8 8 0 0 1-16 0c0-4 3-8 8-14z"/><path d="M7 41h34M14 41c0-4-1.5-6.5-4.5-8M14 41c0-5 1-7 3.5-9M34 41c0-4 1.5-6.5 4.5-8M34 41c0-5-1-7-3.5-9M24 41v-6"/>',
  },
  {
    id: 'planting', name: 'Plant a tree',
    verse: 'He shall be like a tree planted by the rivers of water.', source: 'Psalm 1:3',
    pic: '<path d="M24 41V21M24 29c-8.5 0-12-4.5-12-11 8.5 0 12 4.5 12 11zM24 22c0-7 3.5-12 12.5-12 0 8-4 12-12.5 12M11 41h26"/>',
  },
  {
    id: 'living', name: 'Light the river', by: 'night',
    verse: 'A pure river of water of life, clear as crystal.', source: 'Revelation 22:1',
    pic: '<path d="M6 32c3-2.5 6-2.5 9 0s6 2.5 9 0 6-2.5 9 0 6 2.5 9 0M6 40c3-2.5 6-2.5 9 0s6 2.5 9 0 6-2.5 9 0 6 2.5 9 0"/><path d="M24 7v15M16.5 14.5h15M19 9.5l10 10M29 9.5l-10 10" stroke-width="1.8"/>',
  },
  {
    id: 'road', name: 'Walk the Camino',
    verse: 'This is the way, walk ye in it.', source: 'Isaiah 30:21',
    pic: '<path d="M21 39.5L9.5 27C7 17 13 8.5 24 8.5S41 17 38.5 27L27 39.5"/><path d="M19 42h10l-2-4.5h-6z"/><path d="M22 37L14 14.5M23.3 37L20.5 10M24.7 37l2.8-27M26 37l8-22.5"/>',
  },
];

// When he has done it all there is no prize: "and he rested on the seventh
// day from all his work which he had made" (Genesis 2:2).
export const REST = 'Rest now. Put the phone down, and be with someone you love.';
