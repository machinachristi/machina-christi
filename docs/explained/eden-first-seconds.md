# Eden's first seconds: a full shopping list, no double asking, and the title card that stays

*November 2026, AB#169. The second of several small steps from the review of
how Eden first loads (after AB#167, which let the homepage's gate open the
garden straight away). A later part, near the end, tells why Adam stumbled as he
set out, and how that was mended (January 2027, AB#199).*

## What a visitor notices

You tap the Eden gate on the homepage. While the garden downloads, the screen
now keeps the tree, **EDEN** and Genesis 2:8, with *entering…* breathing
quietly beneath. Before, all of that faded away and left an almost empty dark
screen with one small line, for the second or two the garden takes to arrive.
Then the card dissolves into the moving garden, as before.

The garden should also arrive a little sooner. In a lab copy of the site, a
pretend Thai phone (a tenth of a second per [round trip](foundations.md),
20 Mbit/s, a processor four times slower than a laptop's) went from about
2.9 seconds to about 2.25 seconds. The real proof is measured on the live site
after this change goes live. Test copies of the site (PR previews) take 20–26
seconds to start, so their numbers don't compare.

## Why the garden was slower than it needed to be

The garden is about 120 small files of code. Each one names, at its top, the
others it needs (its *imports*). A browser left alone finds them the way you'd
cook from a recipe that says "see page 40" on page 12: open the first file,
read it, discover the next files, fetch those, read them, discover more. Each
"discover, then fetch" is a full round trip.

To skip that, the garden's own page (`world-app/index.html`) hands the browser
a shopping list up front: one `<link rel="modulepreload">` line per file, so
everything is fetched together from the first moment (see *Preload vs
prefetch* in [foundations.md](foundations.md)).

Eight files had never made it onto that list: the game stations and the
waymarker by the gate, Adam's dance, the almond, frankincense and hyssop
plants, and heaven's city and healing leaves. Nothing on screen broke, because
a file missing from the list still loads; it just loads *late*, about two extra
round trips after the rest. That's exactly the kind of mistake nobody notices.
So the fix has two halves:

1. **The eight lines are added.**
2. **A check makes sure it can't happen again.** `tests/world-start.spec.js`
   reads the garden's files without running them, follows every import from
   `main.js` (the garden's family tree, its *import graph*), and fails if any
   file in that tree is missing from the list. The failure message prints the
   exact line to add. It also fails the other way round, if the list names a
   file the garden doesn't use (a typo, or a scene that was removed), because
   that would be downloaded for nothing.

The weekly robot that grows the garden (the `update-world` routine) adds new
files most weeks, so its instructions now say: every new module gets its
line in `world-app/index.html`. If it forgets, the check stops its change
before it goes live, and tells it which line to add.

## No double asking

`world.html` is the page around the garden. While a visitor reads its intro
("A rendition of the first garden…"), it quietly fetches the four heaviest
files in the background, so they're ready when "enter the garden" is tapped.
That's a *prefetch*: buying tomorrow's bread on the way home.

Since AB#167, visitors who come through the homepage's gate skip the intro:
the address ends in `#enter`, and the garden starts loading at once. Then the
background fetch was pointless. The garden was already asking for those same
files at full speed, so they could be asked for twice. Now the background
fetch stands aside whenever the garden is already on its way: arriving at
`#enter`, or tapping "enter the garden" before the quiet moment it waits for.

## The title card that stays

This was a small change to the page's style rules (CSS). One rule said "while
loading, fade the tree, the name and the verse to nothing". That rule is gone.
The intro's sentence and its button still step aside, and *entering…* takes
their place, right under the verse.

Three things were kept on purpose:

- **"return home" stays** in its corner the whole time.
- **Kind to the eyes.** Every word on the card is at least 14 pixels tall on
  a phone. The verse's "GENESIS 2 : 8" line grew a little to meet that.
- **Less motion if you ask for it.** A phone set to reduce motion shows
  *entering…* still, without the breathing, and nothing on the card fades.
  The page still can't be pinch-zoomed, as for all of Eden.

The owner chose the look from real phone-size screenshots, before and after,
not from sketches.

## The checks that guard it

`tests/world-start.spec.js` runs with the site's quick tests: none of it needs
the garden itself to run, so it doesn't slow the heavy garden tests.

- **The list:** every file the garden imports is preloaded, and every
  preloaded file is really imported, once. A check on the check makes sure the
  file-reading still finds three.js and the waymarker (two steps from
  `main.js`), so it can't pass by finding nothing.
- **The background fetch:** it happens while the intro is read, and not after
  `#enter` or a quick tap. The test catches the browser's "quiet moment"
  itself and decides when it comes, so nothing depends on timing.
- **The card:** on two phone sizes, both ways in (gate and button), the tree,
  EDEN, the verse, *entering…* and "return home" are visible, the button is
  gone, and every word is at least 14px. With reduced motion, the line holds
  still.

The garden's own page is held back on purpose in these checks (a *stand-in*),
so the page stays on its loading screen while the test looks at it.

## What comes next

From the same review, in order: the homepage fetching Eden's two pages ahead
of time; packing the garden's 120 files into a few (with names that change
whenever their contents do, so phones can keep them forever); and a richer
loading moment (the verse unfolding, the tree's fruits lighting up as real
progress, a soft first picture of the garden).

## January 2027: why Adam stumbled at first (AB#199)

**What was seen.** For about the first ten seconds, Adam did not walk
smoothly. After that he was fine. It happened more than once, so it was not
chance.

**What it looked like it might be.** A slow connection, or the garden still
downloading. It was neither: by the time Adam can walk, everything has
arrived. A stopwatch on every single picture the garden drew showed the real
pattern: eleven short stops, each 50 to 75 thousandths of a second, spaced out
between the second and the seventh second. A smooth picture changes every 16.

**The cause.** Some things in the garden are not seen until something happens:
the walls of the parted waters, the petals of Adam's dance, the strings of the
great harp, the first days of Genesis. Each needs its own *shader*, a small
program the phone has to translate before it can draw that thing. In December
these were taken out of the opening, so that the garden would open sooner, and
were got ready just afterwards, one at a time. That was a good idea with one
flaw. The garden asked for each one and then **stood waiting** until it was
translated, and while it waited, nothing moved. Like a waiter who stops in the
middle of the room, eleven times, to fold a napkin.

**The fix.** The same work, asked for in a different way. As soon as the
garden is shown, it hands the shaders to the graphics chip and carries on.
Each effect takes its turn only after the chip says its shader is finished.
The napkins are folded in the kitchen now. Nothing was removed, and if the
background way ever fails, the garden falls back to doing it the old way.

**What changed, measured.** Each number is from a true first visit (the
computer's memory of earlier visits was deliberately defeated, because a
second visit hides the problem):

| First nine seconds, walking | Stops before | Stops after |
|---|---|---|
| Chrome | 11, of 48 to 74 thousandths of a second | none |
| Chrome, processor slowed four times | 11, of 43 to 54 | none |
| Safari's engine (what iPhones use) | 11, of 66 to 92 | none that long; about ten single missed pictures of 31 to 35 |

The garden opens as quickly as before (2.7 to 2.8 seconds here, against 2.7 to
3.0). Safari's engine still misses one picture as each effect is first drawn,
which is hard to see. And a longer walk still meets a short hitch or two (about
five seconds in, and on a slow processor about ten). Those were there before,
happen only while he walks, and have another cause.

**Why it can't quietly come back.** The weekly update adds new effects to the
garden, so a check in `tests/world-timing.spec.js` listens to what the garden
asks of the graphics chip just after opening. It fails if any shader is used
before it is finished. It checks the *order* of things and not their speed, so
a slow test machine can't upset it.

**The lesson.** Moving slow work to a better moment is only half of the job.
The other half is asking for it in a way that lets everything else carry on
(see *In the background, or in the way* in [foundations.md](foundations.md)).
And "it feels slow" can have several causes that feel the same, so measure
before mending: a faster connection would not have helped here at all.

## The frozen moment before the garden appears (January 2027, AB#212)

**What a visitor notices.** On a first visit, Eden opens in about half the
time, and the white light at the top of Jacob's ladder no longer stands still
for a second. The Workshop appears sooner too. The same goes for returning
visitors after a weekly update, because new drawing work has to be got ready
again.

**What was wrong.** Before a phone can draw a thing, its graphics chip has to
translate that thing's little program, its *shader*. Eden's first picture needs
about fifty. It asked for them one at a time, and stood and waited for each,
like a cook who sends for one ingredient, waits at the door until it comes, and
only then sends for the next.

**The fix.** Ask for all of them first, then draw. The chip works on many at
once, and the page is free meanwhile. Only what the first picture shows is
asked for. Heaven's are made a piece at a time while Adam is still walking to
the ladder, so that he doesn't stumble on the way.

**What changed, measured** on true first visits:

| | Before | After |
|---|---|---|
| Eden: from the tap to the garden | 1.8 to 2.1 s | 1.0 to 1.1 s |
| Eden: longest freeze | 1.3 to 1.5 s | under 0.2 s |
| Heaven: frozen white light | 1.0 to 1.1 s | 0.27 s |
| The Workshop: first picture | 0.7 s | 0.4 s |
| A gate on the home page, slow line | 1.1 s | 0.8 s |

(The gates are a different cure for the same illness. The page behind a gate
was only asked for once its doors had swung open. Now it is asked for at the
tap, and the doors open while it travels.)

**If it goes wrong.** Nobody waits more than four seconds for this. Whatever
isn't ready by then is made the old way, as it is drawn. Tests pretend to be a
phone that never answers, and the garden and the Workshop still open.

## Words used here

Round trip, import graph, and preload vs prefetch are in
[foundations.md](foundations.md), under *Speed and cost*. *Stand-in (mock)* is
under *Making changes safely*.
