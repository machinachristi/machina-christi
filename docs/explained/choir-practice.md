# Cantate — the songs of the coming Mass in the order they're sung, and tools for every voice

*Built December 2026 (board item AB#184), and reshaped for every singer the
same month (AB#186). Words in **bold** are explained in
[foundations.md](foundations.md).*

## What it is, in one sentence

A page at `/choir/` for learning the songs sung at Mass: it opens on the
coming Sunday and shows its songs in the order they're sung, each with its
songbook number, plays each song's video slower or round and round on one
hard phrase, and has a metronome, and a warm-up and a held note for your
voice.

## Its name

**Cantate** is Latin for "Sing!", the first word of Psalm 96: "Sing to the
Lord a new song" (*Cantate Domino canticum novum*). Under the name the page
says just that, *Sing to the Lord*. Like Camino and Logos beside it, it's one
word. Only the name you see changed over time: the address is still
`/choir/`, and what the phone keeps is still stored under `choir.…`, so
nobody's ticks or notes were lost.

It has an **About Cantate** page (`/choir/about.html`), like Camino's and
Logos's: where the name comes from, why singing is prayer ("He who sings
prays twice", from the Catechism of the Catholic Church, 1156), and how the
page is made. The site's own About page lists it too, under Build, after
Logos (AB#188).

## Where it lives

On the Build page, under Projects, beside Camino and Logos ("the songs of
Sunday Mass"). Its "‹ build" link at the top leads back there (or to whichever
page you came from).

It started as an **unlisted page**, for one singer. After a first try on a
phone it moved onto Build, and became a page anyone could use: a choir member
of any part, or someone in the pews who wants to know the songs. It still
asks search engines not to list it, and stays out of the sitemap, until it's
ready to share widely.

The page and its song list name no one in the choir (only the songs'
composers), and no parish or city, because the whole project (the code, and
its issues) is public. Where it needs someone to ask, it says "whoever leads
your choir".

It keeps only what can be shared: each song's title, who wrote it (or the name
of its tune), its number in the songbook, and the ID of a YouTube video. No
words of songs and no pictures of songbook pages: those belong to their
publishers (**copyright and credit**).

## How it works, like you're five

**One list of songs, read fresh each visit.** Everything the page shows comes
from one file, `choir/songs.json` (**a file, not a database**). It names each
song once, then each Sunday's songs by their moment in the Mass (Entrance,
Offertory, Communion, Final), and the season's sung Mass parts (Lord, have
mercy; Holy; and so on). A weekly update adds one Sunday to it, and nothing
else changes.

**Which Sunday.** The page looks at the phone's own calendar and opens on the
first Sunday that is today or later. If that week's songs aren't in yet, it
says so and shows the next Sunday that has them.

**One board, like the hymn board in church.** The Sunday's songs and the Mass
parts are one list, in the order they're sung: Entrance, Lord have mercy,
Offertory, Holy, the Memorial Acclamation, Amen, Lamb of God, Communion,
Final. Each line shows the songbook number, the title, and a small line under
it: when it's sung and who wrote it. The page knows the moments by their
usual names, and by a few others ("Gathering" is the Entrance, "Recessional"
is the Final); a moment it doesn't know keeps its place after the one written
before it. Under the board, one line names the Mass setting the parts come
from, with a link to all of it on YouTube.

**What's new.** A song is "New" on the first Sunday it's sung. Sung again a
week later, it's one you know.

**To confirm.** When a Sunday has open questions (a number on the list that
doesn't match the sheet), a small "2 to confirm ›" button sits by the date.
A tap shows the questions; the songs they're about say "To confirm" too.

**Other Sundays** fold away under the board: the next Sunday, then "Past
Sundays". Their songs are drawn only when a fold is first opened, so a long
season doesn't slow the page down.

**The colour of the Sunday.** Every page of the site wears the Church's
season in a thin line of colour along the top (`assets/season.js`). Cantate
wears the colour of the Sunday it prepares for, not of today: rose for
Gaudete Sunday, violet for the rest of Advent. The words *Sing to the Lord*
take that colour, in a shade checked to be easy to read in light and dark
mode. The season comes from the site's own API, which answers only the live
site, so on a preview or a test copy the page stays gold.

**Keeping track, if you want to** (**opt-in**). At the foot of the Sunday
tab, one switch: "Keep track of my practice". Off, the page is just the
songs. On, each song gets a circle to tick when practiced, and "My notes";
and one line under the date counts them: "Practiced 4 of 11 · next: Jesus,
Come to Us". The next song is the first one not yet ticked, the new songs
first. A phone that already has ticks or notes starts with it on, so nothing
anyone kept disappears; switching it off only hides them. The ticks and
notes are kept in **browser storage** on that phone only. If the phone
refuses storage, the page keeps them for that visit, and forgets them when
it's closed.

**Videos that load only when you tap.** Each video is a plain "Play the
video" button until it's tapped (**load on tap**). Only then does the page
fetch YouTube's player and show the video in a frame (**embedding**), from
YouTube's privacy-enhanced address. Under it: 0.5×, 0.75× and 1× speed;
**Set A** and **Set B** around a hard phrase, and **Loop** to sing it again
and again; and Restart. If a video's owner doesn't allow it to play on other
sites, the player gives way to an "Open in YouTube" button, and that link is
always there under every video too. Where a link was missing or wrong,
Claude found one, and the song says "Found by Claude, confirm at rehearsal".

**Your voice.** The Voice tab has a warm-up and a held note. They work at
once, before you choose anything, starting on C3, in the middle: most men
sing them as they sound, most women an octave higher. Choose soprano, alto,
tenor or bass, and the phone remembers it and moves them to your range, the
way a hymnbook might print one tune in four keys:

| Part | Warm-up starts on | and climbs to |
|---|---|---|
| Soprano | C4 (middle C) | F4 |
| Alto | G3 | C4 |
| Tenor | C3 | F3 |
| Bass | A2 | D3 |

A short guide, "Finding your part", says which part usually sings what, and
which notes on the page are yours.

**A metronome that keeps perfect time.** Clicks are booked a moment ahead on
the sound engine's own clock (**booking ahead**), so they never wobble, with
the first beat of each bar higher. Tap tempo sets the speed from your taps.
The warm-up sings 1-2-3-4-5-4-3-2-1, a half step higher each round, then back
down. The held note plays one note for as long as you like. Phone speakers
are weak on low notes, so both use a buzzy tone whose higher overtones let
your ear hear the low note anyway; headphones are better, above all for
tenors and basses. The screen stays on while they play (**wake lock**).

**On the home screen.** "Add to Home Screen" gives it a gold icon and opens it
full-screen like an app (**home-screen app**), named Cantate. It follows the
phone's light or dark setting (**light and dark mode**).

## How it's laid out

**The first redesign (layout A, December 2026).** The first version was one
long page: 13 phone screens. On a phone, the owner found the metronome 8
screens down, the song library 11 screens down at the very bottom, and no way
to use the metronome while a song's video played. Three layouts were tried as
**look tests** (real pixels on a phone-sized screen, in light and dark), and
the owner chose tabs, folded songs and a metronome bar.

**For every singer (AB#186, the same month).** A second review asked: does
this work for any singer, not just the one it was first made for? Three
directions were shot as look tests: a hymn board, a page that helps you
choose, and a way through the Mass. The owner chose the hymn board, with
changes all three shared. What changed:

- The Sunday's songs and the Mass parts became **one board in Mass order**,
  with their numbers, instead of two lists.
- The **week's plan** and the **Today** box went. A day-by-day plan suits a
  few people and asks everyone else to skip it; one honest line, how many are
  practiced and which is next, does the same job for those who want it.
- Ticks and notes became **opt-in**, behind one switch.
- "To confirm" moved from a box above everything into a **small button** by
  the date.
- The tabs were renamed **Sunday · Songs · Voice · Guide** (from Sunday ·
  Library · Warm-up · Guide). The old addresses, `/choir/#library` and
  `/choir/#warm-up`, still open the right tab.
- The warm-up works **before a part is chosen**.
- The page takes the **colour of the Sunday**, and gained its **About**
  page.
- Wording for any choir: "ask whoever leads your choir", and "Cantate ·
  Machina Christi" in the browser's tab.

What stayed: the four tabs, songs folded to one line (**progressive
disclosure**), the metronome bar at the foot of every tab (**pinned
controls**), and things stopping when they're put away: switching tabs or
folding a song stops its video, and leaving the Voice tab stops the warm-up
and the held note. The metronome keeps going, because keeping time beside a
video is its point.

## The one surprise: YouTube's "Error 153"

The first try at showing a video in the page failed with "Error 153". Here's
why. When a page shows a YouTube frame, the browser tells YouTube which site
the frame is on (the **referrer**), and YouTube's player now refuses to play
without that note. But the site's front door, Cloudflare, tells browsers to
keep that note inside machinachristi.com, for privacy. So YouTube got no note,
and refused.

The fix changes nothing for the rest of the site. The page makes the frame
itself and gives that one frame its own rule: tell YouTube the site's name,
"machinachristi.com", and nothing more (never which page). It was checked in a
browser under the live site's own rules: a plain frame showed Error 153, and
the page's own frame played.

The site's **content security policy** also had to change, for this page
only: YouTube's player script and its frames are on Cantate's guest list and
on no other page's (**rules for one path**).

## A sooner play button (December 2026, AB#190)

Tapping "Play the video" set off two downloads from YouTube: a small helper
script (the IFrame API, which lets the page work the speed and loop buttons)
and the video's frame (the heavy part: YouTube's own player, about 1 MB). The
page waited for the first to arrive before starting the second, like waiting
for the kettle to boil before getting the cups out. Now both start at the tap
(**side by side**, or *in parallel*), and the script takes hold of the frame
whenever it arrives. Measured on the live page: 1.5 → 1.35 s to the song on a
computer, 2.8 → 2.55 s on a simulated phone.

On an iPhone the song still waits for a tap on YouTube's red button. That's
Apple's rule, not the page's: a video with sound may only start from a tap on
the video itself (**autoplay policy**). Asking YouTube to start by itself was
tried and refused. The red button now just appears sooner.

## How it's checked

`tests/choir.spec.js` sets the phone's calendar by hand (**fake clock**) and
stands in for YouTube and for the season API (**stand-in**), so no test ever
reaches either. It checks that:

- the song list is well formed: every video ID is 11 characters, every Sunday
  is a Sunday, every song a Sunday names exists, and nothing but titles,
  credits, numbers and IDs is kept;
- the page opens on the right Sunday on a Tuesday, on the Sunday itself, the
  Monday after, and after the last Sunday in the list;
- the board comes out in the order of the Mass, with the right numbers, "New"
  tags, "and"/"or", and "To confirm" marks, even when a list calls the
  moments by other names;
- "2 to confirm" opens and closes the questions, and a Sunday without
  questions has no button;
- the next and past Sundays fold away, and their songs are drawn when opened;
- the four tabs show one at a time, the address remembers the tab without
  adding Back steps, old addresses still work, and the arrow keys move
  between them;
- a song opens in place and folds again; an address naming a song opens it;
- the Songs tab's search finds a song by title, composer or number;
- keeping track is off for a newcomer and on for a phone that already keeps
  ticks; a choice made is remembered; ticks and notes are kept, every copy of
  a song agrees, the "Practiced" line counts right and names the right next
  song, and the page works when storage is refused;
- nothing is asked of YouTube before a tap, and then speed, the loop, restart
  and "Open in YouTube" all work; a video stops when its tab or its song is
  put away;
- under the live site's own rules, the video frame breaks no rule and tells
  YouTube only the site's name;
- the page asks the season for the Sunday it shows (never the weekday), and
  wears its colour; the words in every season's colour are easy to read in
  both light and dark mode;
- the metronome's clicks are exactly evenly spaced, with beat one accented;
  it keeps going beside a playing video and on every tab, and its settings
  open from the bar;
- the warm-up works before a part is chosen; each part has its own range, the
  choice is kept; leaving the Voice tab stops it;
- the weekly plan, the Today box and "the director" are gone;
- About Cantate is reached from every tab, leads back, quotes its sources
  with links, and is easy to read;
- Build is the one page that links to it, and its way back leads there;
- on every tab, with everything open, every button is big enough for a thumb,
  no words are smaller than 14 pixels, and every word passes the reading test
  in both light and dark mode.

## Keeping it up to date

[`choir/UPDATING.md`](../../choir/UPDATING.md) says how a week's songs go in:
reuse a song's ID when it comes back, store video IDs only, check every video
with `scripts/check-choir-videos.mjs` (it asks YouTube what each link is,
using **oEmbed**), mark any video found rather than given as "found", and
leave out names. A GitHub issue form, "Choir: add Sunday", collects the date,
the Sunday's name and the song list in one place. Nothing about the weekly
update changed in the redesign: the page reads the same file.

## Every Mass, not only Sunday (Christmas 2026, AB#189)

**In plain words:** Cantate used to think every Mass happens on a Sunday.
Then Christmas came: Christmas night is a Thursday, Christmas Day a Friday,
and Mary, Mother of God, on 1 January, another Friday. The song list is like
a form the page fills in, and the form had a box that only took Sundays. So
the form changed: each entry is now **a Mass**, on whatever day it falls, and
the page opens on the first Mass from today on. The first tab now reads
**Mass**.

A few smaller things came with it:

- **Christmas night wears Christmas white.** By the calendar, 24 December is
  still Advent (violet), but the Mass during the Night belongs to Christmas.
  An entry can say which day's colour it wears (`colourOf`).
- **One moment, two Masses.** The Christmas sheet offers the Kyrie and the
  Gloria from either Mass of a Joyful Heart or the Heritage Mass, and the
  Gloria also from the carol "Angels We Have Heard on High". All three show,
  joined by "or", and each says which Mass it is from.
- **No more "Found by Claude" tag.** The song list is a working list: when a
  link is wrong, it gets fixed. The data still records where each link came
  from (`source`), for whoever updates it.
- **The videos come from the publisher.** No links came with this list, so
  every recording was looked up: the publisher's own (OCP) first, in the
  tune the songbook prints. The songbook's small print and OCP's video
  descriptions name the same composer, word for word.

## What it shows about software

- **When the content changes shape, the page has to change too.** Most
  weeks only the song list changes. Weekday holy days didn't fit the list's
  rules (its **schema**), so the rules, the page and the tests changed
  together, in one pull request.
- **Separate the content from the page.** Every week only `songs.json`
  changes; the page that reads it doesn't. That's why a weekly update is
  small, safe and quick to check, and why the whole page could be redesigned
  without touching the song list.
- **Design for where it's used.** The page made sense read top to bottom;
  on a phone, held in one hand while singing, it didn't. Trying it on the
  real device, then comparing real pixels, found what a description never
  would.
- **Design for everyone who'll use it, not only the first person.** A weekly
  plan fitted one singer; most people want the songs in order and a way to
  practise them. The extras didn't go away: they moved behind one switch
  (**opt-in**), and nobody who used them lost anything.
- **Respect the visitor's privacy by default.** Nothing is sent to YouTube
  until it's asked for; ticks and notes never leave the phone.
- **The rules you set for one reason can surprise you somewhere else.** The
  privacy rule about referrers was right for the whole site, and broke one
  new thing. The fix was the smallest exception that works, made in one place,
  with a test that fails if it ever spreads to other pages.
