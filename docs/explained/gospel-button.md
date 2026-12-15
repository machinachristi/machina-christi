# The Gospel button: the day's readings in one tap, and why they can't live inside the site

*December 2026 (AB#192; the button of light, AB#193).*

## What changed

The owner reads the day's readings every morning, and they live on the US
bishops' site (USCCB). From the front door that took three taps: Pray, then
Ordo, then a small link under the Gospel. The **Pray today** button under the
gates was never used.

So **Pray today** is gone, and in its place, in the same quiet frame, is one
word: **Gospel**. One tap opens that day's readings at USCCB in a new tab.
(It first carried a small arrow, ↗, saying "this leaves the site"; see *The
button is the light* below for why it went.) The prayers have not gone
anywhere: they are all inside the Pray gate, as before.

## Why not show the readings inside the site?

The first wish was to show USCCB's page *inside* this site, through an
**iframe** (a page shown inside another page, see
[foundations.md](foundations.md)), so the readings could be read without
leaving.

That can't be done, and the reason sits in USCCB's own pages. Every page a
site sends comes with a few notes for the browser that the reader never sees
(**headers**). USCCB's readings pages carry one that says
`X-Frame-Options: SAMEORIGIN`: "only show me inside my own site". Every
browser obeys it, so a frame on this site would stay empty. It is like a
neighbour who asks that their window never be filmed: you can walk over and
look, but you can't put their room on your television.

Two other ways in were turned down:

- **Copying their page through this site's own server** and passing it off as
  ours would get round a choice they made on purpose, and the translation
  read at Mass belongs to its publisher.
- **Ordo already shows the day's Gospel** in the Douay-Rheims, an old
  translation everyone may use. But it is only the Gospel, and its words are
  not the ones heard at Mass, so it doesn't replace USCCB for daily reading.

A link, then, but as short a one as possible.

## Which day it opens

The button reads the date from the visitor's own phone, like glancing at the
kitchen calendar, and builds that day's address at USCCB
(`…/bible/readings/121526.cfm` is 15 December 2026). No server is asked, so
it is instant. USCCB posts its days ahead, so a morning in Thailand, while it
is still yesterday in America, opens the right day.

A phone often keeps a page open for days and shows it again without loading
it afresh. So the button also checks the calendar again whenever the page
comes back into view, and at the moment it is tapped. Without that, a front
door opened on Monday evening could still point at Monday on Tuesday morning.

If the phone doesn't run the page's script at all, the button opens USCCB's
own "today's readings" page instead: a **fallback**, a plan B written into
the page itself.

## The tests that guard it

- On a pretend date of 15 December 2026, the button points at that day's
  readings, says "Gospel", opens in a new tab, and is at least 44 pixels
  tall (easy for a thumb).
- A page opened at ten to midnight on New Year's Eve and looked at again at
  six the next morning points at New Year's Day.
- Without the script, the button still opens USCCB's readings.
- **Pray today** is no longer on the front door.

## What it shows about software in general

A web page is not only what you see. It travels with instructions for the
browser, and the browser is the referee: it will not show a page somewhere
that page has said no to, whatever the other site wants. Sites say no to
framing to protect their readers from **clickjacking** (see
[foundations.md](foundations.md)). This site says the same about itself.

## The button is the light (AB#193)

On an iPhone the little arrow after "Gospel" didn't look like the page at all.
Some characters are drawn by the phone as an **emoji** (see
[foundations.md](foundations.md)): the phone swaps in its own small coloured
picture, so the thin gold arrow became a bright blue tile. The owner asked
for the button to be redesigned as *a button of light*: plainly something to
press, and saying something of the Gospel by itself.

It took three rounds of **look tests** (throwaway copies of the real front
door with only the button changed, photographed and filmed at phone size):

1. **Five ideas**: an oil lamp on its stand, an illuminated letter, letters
   kindled one by one with a light walking round the edge, the Book carried
   between two candles, and a dawn sky. The owner chose the dawn, but said
   what mattered: *the button is the Gospel, and the Gospel is the light*. So
   the button itself should be the light, not hold a picture of one (no lamp,
   no flame). And they loved the light walking round the edge: the Gospel is
   living.
2. **Six versions built on the dawn**: one with the walking light, one that
   rises into white-gold daylight, rays reaching out across the page, moving
   light drawn by the phone's graphics chip, and a word that shines. The rays
   were too much (the light should stay in the button); the daylight was
   right, but its edge was a soft glow, and a clear edge looked better.
3. **Daylight with a clear edge**: five more, all ending in daylight inside a
   crisp gold line. The owner chose the whitest, *White as the light*
   (Matthew 17:2, where at the Transfiguration "his raiment was white as the
   light"), and asked for just its final look, with no sunrise first.

So the button is now a **white face in a gold edge**, with a short white-hot
light that keeps walking round that edge, once every seven seconds. Nothing
glows outside it. Under a finger it presses in a little; a tap still opens
the readings in a new tab, as before.

### How the walking light works

The gold edge is a ring cut out of a **sweep of colour** that goes round like
the hand of a clock: gold all the way round except for one bright stretch,
gold to white. Turn where the sweep starts, and the bright stretch travels
round the ring. To turn it smoothly the browser needs to know the value is an
**angle**; told that (`@property`, see **Animation** in
[foundations.md](foundations.md)), it moves it a little every frame by itself,
with no script. It's the same trick as a lighthouse: the lamp doesn't move
round the coast, the beam turns.

Just inside the gold there's a hairline of darker gold, so the white face
always has a clean edge, even where the bright light passes.

### Kept small and kind

- **No new technology on the page.** Everything is style rules the browser
  already had (a gradient, a mask that keeps only the ring, one turning
  angle). The look tests tried live graphics-chip drawing (WebGL), but the
  chosen button doesn't need it.
- **Less motion if you ask for it.** Phones have a setting for people who
  find movement on screen unsettling. With it on, the light rests on the
  edge and doesn't walk.
- **Cheap to run.** Only the button itself, a small patch of the screen, is
  redrawn as the light moves, and browsers pause animations on pages you
  can't see.

### The tests that guard it

- The button says exactly "Gospel", with no arrow.
- Its face is a white gradient, its edge is the turning sweep, nothing is
  drawn outside it, and its light's angle is somewhere else a moment later.
- A finger down presses it; lifting the finger lets it go.
- With "less motion" asked for, it stands still.

### What it shows about software in general

**What you write isn't always what's drawn.** A character is only a number
until the phone picks a picture for it, and phones choose differently, which
is why the same arrow looked fine on a computer and wrong on an iPhone. The
safest designs don't leave the look of something important to the device's
choice of font or emoji.

**Decide by looking, in rounds.** Each round of look tests was cheap and
thrown away, but each one turned a feeling ("this clashes", "a button of
light") into something precise enough to build: a white face, a clear gold
edge, a light that walks.
