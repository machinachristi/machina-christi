# Cantate (choir practice) — the coming Sunday's songs, a week's plan, and tools for every voice

*Built December 2026 (board item AB#184). Words in **bold** are explained in
[foundations.md](foundations.md).*

## What it is, in one sentence

A page at `/choir/` for learning the songs a choir sings each Sunday: it opens
on the coming Sunday, shares that week's new songs out over the days left,
plays each song's video slower or round and round on one hard phrase, and has
a metronome, and a warm-up and a held note for whichever part you sing.

## Its name

**Cantate** is Latin for "Sing!", the first word of the psalms that begin
"Sing to the Lord a new song" (Psalms 96 and 98, *Cantate Domino canticum
novum*). Like Camino and Logos beside it, it's one word. Only the name you
see changed: the address is still `/choir/`, and what the phone keeps is
still stored under `choir.…`, so nobody's ticks or notes were lost.

## Where it lives

On the Build page, under Projects, beside Camino and Logos. Its "‹ build"
link at the top leads back there (or to whichever page you came from).

It started as an **unlisted page**, for one singer. After a first try on a
phone it moved onto Build, and became a page any member of a choir could use:
nothing on it assumes which part you sing. It still asks search engines not
to list it, and stays out of the sitemap, until it's ready to share widely.

The page and its song list name no one in the choir (only the songs'
composers), and no parish or city, because the whole project (the code, and
its issues) is public.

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

**What's new.** A song is "New" on the first Sunday it's sung. Sung again a
week later, it's one you know.

**The week's plan.** The days from today until Saturday share the new songs
out, one a day; with fewer days than songs, some days get two. Each day also
reviews one song you already know, or a Mass part. Tick "Practiced" on a song
and the plan moves on; skip a day and the song waits. The ticks and your notes
are kept in **browser storage** on that phone only, and if the phone refuses
storage the page still works, it just can't remember.

**Videos that load only when you tap.** Each video is a plain "Play the
video" button until it's tapped (**load on tap**). Only then does the page
fetch YouTube's player and show the video in a frame (**embedding**), from
YouTube's privacy-enhanced address. Under it: 0.5×, 0.75× and 1× speed;
**Set A** and **Set B** around a hard phrase, and **Loop** to sing it again
and again; and Restart. If a video's owner doesn't allow it to play on other
sites, the player gives way to an "Open in YouTube" button, and that link is
always there under every video too.

**Your part.** Choose soprano, alto, tenor or bass once, and the phone
remembers it. The warm-up and the held note move to your range, the way a
hymnbook might print one tune in four keys:

| Part | Warm-up starts on | and climbs to |
|---|---|---|
| Soprano | C4 (middle C) | F4 |
| Alto | G3 | C4 |
| Tenor | C3 | F3 |
| Bass | A2 | D3 |

Until a part is chosen, those two tools ask for one instead of guessing. A
short guide, "Finding your part", says which part usually sings what, and
which notes on the page are yours.

**A metronome that keeps perfect time.** Clicks are booked a moment ahead on
the sound engine's own clock (**booking ahead**), so they never wobble, with
the first beat of each bar higher. Tap tempo sets the speed from your taps.
The warm-up sings 1-2-3-4-5-4-3-2-1, a half step higher each round, then back
down. The held note plays one note for as long as you like. Phone speakers
are weak on low notes, so both use a buzzy tone whose higher overtones let
your ear hear the low note anyway; headphones are better, above all for
tenors and basses. The screen stays on while they play (**wake lock**).

**To confirm.** When this Sunday has open questions of its own (a number on
the list that doesn't match the sheet), they show first, above everything
else, under "To confirm".

**On the home screen.** "Add to Home Screen" gives it a gold icon and opens it
full-screen like an app (**home-screen app**). It follows the phone's light or
dark setting (**light and dark mode**).

## How it's laid out (the December 2026 redesign)

The first version was one long page: 13 phone screens. On a phone, the owner
found the metronome 8 screens down, the song library 11 screens down at the
very bottom, and no way to use the metronome while a song's video played,
because the two were far apart. Three layouts were tried as **look tests**
(real pixels on a phone-sized screen, in light and dark), and the owner
chose this one:

- **Four tabs**, as on Logos: **Sunday** (this week), **Library** (every
  song, with a search box), **Warm-up** (your part, the warm-up and the held
  note) and **Guide** (how to practice). The address remembers the tab
  (`/choir/#library`), so a reload or a saved link opens the same one, but
  switching tabs doesn't add steps to the phone's Back button.
- **Songs fold to one line** (**progressive disclosure**): the title, who
  wrote it, its number and "New". A tap opens it in place: the video,
  "Practiced", and "My notes". The week's plan folds under Today, and a song
  named in Today opens its card and brings it up just under the tabs.
- **A metronome bar** at the foot of every tab (**pinned controls**): the
  speed, Tap and Start. Tap the speed for −/+, a slider and the beats in a
  bar. Because it's always there, it keeps time while a video plays above
  it; to match a video's speed, press Tap in time with it. The bar steps
  aside while you type a note, so the keyboard has room.
- **Things stop when they're put away.** Switching tabs or folding a song
  stops its video. Leaving the Warm-up tab stops the warm-up and the held
  note (they'd clash with a video). The metronome is the one thing that
  keeps going, because keeping time beside a video is its point.

The "Questions for the director" section was taken out at the owner's
request; "To confirm" stays at the top.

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
only: YouTube's player script and its frames are on choir practice's guest
list and on no other page's (**rules for one path**).

## How it's checked

`tests/choir.spec.js` sets the phone's calendar by hand (**fake clock**) and
stands in for YouTube (**stand-in**), so no test ever reaches YouTube. It
checks that:

- the song list is well formed: every video ID is 11 characters, every Sunday
  is a Sunday, every song a Sunday names exists, and nothing but titles,
  credits, numbers and IDs is kept;
- the page opens on the right Sunday on a Tuesday, on the Sunday itself, the
  Monday after, and after the last Sunday in the list;
- "New" tags and the week's plan come out right, including doubling up;
- the four tabs show one at a time, the address remembers the tab without
  adding Back steps, and the arrow keys move between them;
- songs start folded; a link in Today, or an address naming a song, opens
  that song's card under the tabs;
- the library's search finds a song by title, composer or number;
- ticks and notes are kept, "My notes" waits for a tap (or opens at once when
  there is a note), and the page works when storage is refused;
- nothing is asked of YouTube before a tap, and then speed, the loop, restart
  and "Open in YouTube" all work; a video stops when its tab or its fold is
  put away;
- under the live site's own rules, the video frame breaks no rule and tells
  YouTube only the site's name;
- the metronome's clicks are exactly evenly spaced, with beat one accented;
  it keeps going beside a playing video and on every tab, and its settings
  open from the bar;
- each part's warm-up has its own range, the choice is kept, and the warm-up
  waits until a part is chosen; leaving the Warm-up tab stops it;
- "Questions for the director" is gone;
- Build is the one page that links to it, and its way back leads there;
- on every tab, with every fold open, every button is big enough for a thumb,
  no words are smaller than 14 pixels, and every word passes the reading
  test in both light and dark mode.

## Keeping it up to date

[`choir/UPDATING.md`](../../choir/UPDATING.md) says how a week's songs go in:
reuse a song's ID when it comes back, store video IDs only, check every video
with `scripts/check-choir-videos.mjs` (it asks YouTube what each link is,
using **oEmbed**), mark any video found rather than given as "found", and
leave out names. A GitHub issue form, "Choir: add Sunday", collects the date,
the Sunday's name and the song list in one place.

## What it shows about software

- **Separate the content from the page.** Every week only `songs.json`
  changes; the page that reads it doesn't. That's why a weekly update is
  small, safe and quick to check.
- **Design for where it's used.** The page made sense read top to bottom;
  on a phone, held in one hand while singing, it didn't. Trying it on the
  real device, then comparing real pixels, found what a description never
  would: the two tools you need together were 8 screens apart.
- **Respect the visitor's privacy by default.** Nothing is sent to YouTube
  until it's asked for; ticks and notes never leave the phone.
- **The rules you set for one reason can surprise you somewhere else.** The
  privacy rule about referrers was right for the whole site, and broke one
  new thing. The fix was the smallest exception that works, made in one place,
  with a test that fails if it ever spreads to other pages.
