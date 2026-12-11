// The list behind the garden's page of works (AB#187; works.js draws it):
// every thing Adam can do here, the verse that is the clue to it, how it is
// done, and one small thing to do outside the garden afterwards.
//
// ADDING SOMETHING NEW FOR HIM TO DO? Three steps:
//   1. add its entry below, in the order a newcomer should be led to it;
//   2. add its line to DID in main.js (how the garden knows it was done);
//   3. set KEPT_FOR to the new version of the garden.
// If a version gives him nothing new to do, step 3 alone. The check in
// tests/world-start.spec.js fails until KEPT_FOR matches manifest.json.
//
// Every verse is the King James, word for word. `by: 'night'` or `by: 'day'`
// means it can only be done then, so it is not offered at another hour.
// The golden fish is a secret, and never goes on this list.

export const KEPT_FOR = 50;

export const WORKS = [
  {
    id: 'birds', by: 'day',
    verse: 'Behold the fowls of the air.', source: 'Matthew 6:26',
    how: 'Stand still in the open, morning or evening, and the birds come.',
    go: 'Next time you are worried, stop and watch a bird.',
  },
  {
    id: 'naming',
    verse: 'Whatsoever Adam called every living creature, that was the name thereof.', source: 'Genesis 2:19',
    how: 'Walk up to a creature or a tree, and its name is given.',
    go: 'Learn the name of one tree near your home.',
  },
  {
    id: 'dance',
    verse: 'Praise him with the timbrel and dance.', source: 'Psalm 150:4',
    how: 'Tap Adam.',
    go: 'Sing to God today, even if nobody is listening.',
  },
  {
    id: 'fruit',
    verse: 'Of every tree of the garden thou mayest freely eat.', source: 'Genesis 2:16',
    how: 'Stand under a fig tree or a pomegranate.',
    go: 'Say grace before your next meal.',
  },
  {
    id: 'heavens',
    verse: 'When I consider thy heavens, the work of thy fingers.', source: 'Psalm 8:3',
    how: 'Tap the sky, and he lies back to look. The stars come out at night.',
    go: 'Tonight, go outside and look up.',
  },
  {
    id: 'eagle',
    verse: 'They that wait upon the LORD … shall mount up with wings as eagles.', source: 'Isaiah 40:31',
    how: 'Stand still in the open until the great eagle lands. Then tap her.',
    go: 'Wait on God for five quiet minutes today.',
  },
  {
    id: 'lamb',
    verse: 'He shall gather the lambs with his arm, and carry them in his bosom.', source: 'Isaiah 40:11',
    how: 'Walk in among the sheep, and stand with them.',
    go: 'Think of someone who has drifted away. Ask how they are.',
  },
  {
    id: 'river',
    verse: 'Be still, and know that I am God.', source: 'Psalm 46:10',
    how: 'Stand still on the bank of the river, and he sits down.',
    go: 'Turn your phone off, and sit quietly for one minute.',
  },
  {
    id: 'praise',
    verse: 'Let every thing that hath breath praise the LORD.', source: 'Psalm 150:6',
    how: 'Stand under the great golden tree, the Tree of Life.',
    go: 'Thank God out loud for three things you can see.',
  },
  {
    id: 'parting',
    verse: 'He turned the sea into dry land: they went through the flood on foot.', source: 'Psalm 66:6',
    how: 'Walk between the two great trees, straight to the river and over it.',
    go: 'Bring God the thing that looks impossible.',
  },
  {
    id: 'ground',
    verse: 'The parched ground shall become a pool, and the thirsty land springs of water.', source: 'Isaiah 35:7',
    how: 'Stand at the river’s edge to take up water. Then stand on a patch of dry ground.',
    go: 'Water something, or someone, who cannot ask you to.',
  },
  {
    id: 'planting',
    verse: 'He shall be like a tree planted by the rivers of water, that bringeth forth his fruit in his season.', source: 'Psalm 1:3',
    how: 'Eat a fruit, and he keeps its seed. Stand on the grass by the river to plant it, then bring it water. It grows a little every day you are away.',
    go: 'Plant one seed this week.',
  },
  {
    id: 'living', by: 'night',
    verse: 'He shewed me a pure river of water of life, clear as crystal.', source: 'Revelation 22:1',
    how: 'Walk about in the river at night, and it lights up round him.',
    go: 'Next time you pass holy water, remember your baptism.',
  },
  {
    id: 'dove',
    verse: 'O my dove, that art in the clefts of the rock … let me hear thy voice.', source: 'Song of Solomon 2:14',
    how: 'Walk up to the tall rock near the edge of the garden, and a dove comes out to call.',
    go: 'Call someone who would love to hear your voice.',
  },
  {
    id: 'ladder',
    verse: 'Behold a ladder set up on the earth, and the top of it reached to heaven.', source: 'Genesis 28:12',
    how: 'Walk into the foot of the ladder.',
    go: 'Step into a church this week, and stay a few minutes.',
  },
  {
    id: 'road',
    verse: 'An highway shall be there, and a way, and it shall be called The way of holiness.', source: 'Isaiah 35:8',
    how: 'Walk into the stone beside the east gate.',
    go: 'Take a walk today, and pray as you go.',
  },
];

// The one that is kept by doing nothing: gold from the first moment.
export const KEPT = {
  id: 'tree',
  verse: 'But of the tree of the knowledge of good and evil, thou shalt not eat of it.', source: 'Genesis 2:17',
  how: 'Already gold. You keep it by leaving that tree alone.',
  go: 'Choose one thing to go without today.',
};

// When every one is gold.
export const REST = {
  verse: 'And he rested on the seventh day from all his work which he had made.', source: 'Genesis 2:2',
  go: 'Rest now. Put the phone down, and be with someone you love.',
};
