# Logos — a sound that starts when you tap

*Built November 2026 (board items AB#180 to AB#183). Words in **bold** are
explained in [foundations.md](foundations.md).*

## What changed, in one sentence

A Logos play button now speaks about three hundredths of a second after the
tap, instead of 0.6 to 1.2 seconds: each card's sounds are fetched and
unpacked while the card is being turned over and read, and the browser's own
sound engine starts them just before the voice.

## Why it was slow: five small waits in a row

Some play buttons took up to a second to speak on my phone. Measured
(30 November 2026, from Cloudflare's log of my phone, timings from this Mac
and a test bench), the second was made of five separate waits, added
together:

1. **Fetched only at the tap.** The page asked for a sound only when play was
   tapped, like ordering a meal only once you are already hungry.
2. **Two trips on an iPhone.** Safari's audio player first asks for the first
   two bytes of the file ("is this really a sound?"), then for the rest: two
   **round trips** where one would do (**byte ranges**). And it keeps no copy
   of what it downloaded, even though the site allows keeping the sounds for a
   year (**cache rules are permission, not a promise**). A sound played again
   after another one was fetched all over again.
3. **The nearby shelf was usually empty.** Cloudflare keeps copies of the site
   in cities around the world (the **edge**), but it drops files that are
   seldom asked for. On 29 November, 34 of the 38 sounds I played were not on
   its shelf, so each question went on to Azure in the United States.
4. **A long way round.** My phone goes through a VPN that comes out in the
   United States, so every trip went there and back: about 0.29 s each, about
   0.48 s when Cloudflare didn't have the file. The files are tiny (6 to 13 KB);
   it was the distance that cost the time, not the size (**bandwidth versus
   latency**).
5. **Quiet at the start of every recording.** Each recording opens with about
   0.19 s of quiet before the voice begins.

## The fix, like you're five

**Getting ready while you read.** Turning a card over is a good sign that you
are about to hear it. So at that moment the page fetches the card's sounds (one
trip each, not two) and unpacks them (**packed and unpacked**) for the
browser's sound engine (**Web Audio**). By the time you have read the card,
even for half a second, its sound is waiting (**working ahead**).

**Starting just before the voice.** The page finds where each voice begins and
starts 20 thousandths of a second before it, so the quiet at the start is
skipped. The first rule tried, "the first moment louder than a whisper",
started too early in most recordings: they carry a faint click a tenth of a
second before the voice, and the rule found the click. Measuring all 103
recordings showed it in 83 of them. The page now looks for the first
*hundredth of a second* that is loud enough on average, which a click can't
fill and a voice always does (**averaging over a window**).

**A tap that comes early.** Tap play before the sound has arrived and the ring
on the button shows it is coming; it plays the moment it lands. Tap another
button meanwhile and only the newest plays (**last tap wins**).

**Listen & pick.** Here the sound plays the moment a question appears, so there
is no card to turn first. Instead each question is chosen one question early,
and its sound is made ready while you answer the one before. The rule that the
same letter never comes twice in a row still holds, now also from one round to
the next.

**Room to keep them.** A downloaded sound is small, but unpacked it is about 35
times bigger (about 0.4 MB). The page keeps every download (about 1.2 MB for
all of them) but only the 20 most recently used unpacked (**least recently
used**). An older one is unpacked again from its download when wanted, in a few
thousandths of a second, without fetching it again.

## The iPhone's silent switch

An iPhone sorts sound into kinds (its **audio session**). *Ambient* sound
mixes with your music and goes quiet when the ring/silent switch is on silent;
*playback* sound plays even on silent, like music or a podcast. Safari's audio
player counts as playback, so Logos always played on silent. Its sound engine
counts as ambient unless the page asks, which iPhones allow from iOS 16.4.
Logos asks for playback before its first sound, so the switch treats it as it
always did.

An older iPhone can't be asked, so it keeps the old audio player. The page
checks for the setting itself, not for a phone's name (**feature detection**).
An iPad says it is a Mac, but its touch screen gives it away.

The test copy of the iPhone on this Mac has no switch, so this needs a real
phone: see "How we know it's right".

## If the engine can't be used

Older browsers, a sound that couldn't be downloaded or unpacked, an older
iPhone: in each case the old audio player plays the sound exactly as before,
fetching it at the tap. If that fails too, the phone's own Thai voice reads the
words (**fallback**). Nothing is worse than before; it is only faster where it
can be.

## Why it was built this way

- **Not "download first, then use the old player" (Fix 1).** It was tried on the
  test bench: it saves the trips, but the old player still takes 60 to 140
  thousandths of a second to start and still plays the quiet. That came to
  0.25 to 0.40 s; the engine's way came to 0.03 s. I chose the engine's way.
- **Not every sound on opening.** That would download 1.2 MB on every visit,
  mostly sounds nobody plays that day. Turning a card is a better sign of what
  is wanted.
- **Not trimming the quiet out of the files.** It would mean remaking all 103
  recordings, which were checked by machine as they are; the page can skip the
  quiet by itself, and finds the voice in any new recording without being told.
- **Not a change to the server or to Cloudflare.** The biggest waits were the
  distance and the two trips. Getting ready in the page helps on every network,
  near or far.

## How we know it's right

**The test bench (lab).** A small server on this Mac serves the Logos page and
its sounds with set delays: like my phone through the VPN (0.29 s a trip, 0.19 s
more when Cloudflare hasn't got the file), and like a phone in Thailand without
one (0.035 s a trip, 0.35 s more when the file must come from the US). Real
browser engines (WebKit, the iPhone's, and Chromium, Chrome's) tap through the
same steps, and the bench times each tap to the moment the voice can be heard.
Today's page and the new one, side by side:

| Time from tap to voice | WebKit (iPhone) VPN | WebKit Thailand | Chromium VPN | Chromium Thailand |
|---|---|---|---|---|
| A new sound, card turned about 1 s before | 1.00–1.21 s → **0.03 s** | 0.66–0.86 s → **0.03 s** | 0.69–0.87 s → **0.03 s** | 0.59–0.77 s → **0.03 s** |
| The same sound again, after another | 0.82–0.85 s → **0.03 s** | 0.29–0.30 s → **0.03 s** | 0.21 s → **0.03 s** | 0.21–0.22 s → **0.03 s** |
| The same sound, straight again | 0.20 s → **0.03 s** | 0.20 s → **0.03 s** | 0.20 s → **0.03 s** | 0.20 s → **0.03 s** |
| Practice flip card | 1.00 s → **0.02–0.03 s** | 0.65 s → **0.02–0.03 s** | 0.69–0.70 s → **0.02–0.03 s** | 0.58–0.59 s → **0.02–0.03 s** |
| Listen & pick, each new question | 1.00–1.10 s → **0.02–0.03 s** | 0.64–0.74 s → **0.02–0.03 s** | 0.68–0.71 s → **0.02–0.03 s** | 0.59–0.61 s → **0.02–0.03 s** |
| Listen & pick, the page opened straight into it | 0.84 s → **0.03 s** | 0.67 s → **0.02 s** | 0.54 s → **0.03 s** | 0.63 s → **0.03 s** |
| Play tapped the instant the card turns | 1.07 s → 0.47 s | 0.67 s → 0.38 s | 0.69 s → 0.48 s | 0.60 s → 0.39 s |

Two runs each (30 November 2026). The 0.03 s is the 20 thousandths of a second
left on purpose before the voice, plus a few more: the engine itself starts
within one or two thousandths. The page opened straight into Listen & pick has
had no tap yet, so its engine is only made by the Start tap; it is still
quick, because its first sound was fetched while the page opened.

The last row is the one place a wait remains: a tap 0.04 s after turning the
card, while the sound is still on its way. It then waits only for that one
download, already moving, instead of starting two from scratch.

**Tests.** The page's tests swap the sound engine for a stand-in (**stand-in
(mock)**) that notes what would be fetched, unpacked and heard. They check that
a turned card fetches its sounds once; that a tap plays the ready sound from
just before its voice; that a tap during the download waits, and a newer tap
wins; that the old player takes over without the engine, for a sound that
can't be downloaded or unpacked, and on an older iPhone or iPad; that a newer
iPhone asks for playback sound; that Listen & pick fetches each question's
sound before its tap; and that only 20 sounds stay unpacked. One test uses the
real engine and a real recording, standing in only for the last step (the
sound itself). Every test passes in WebKit and Chromium. Each new test was also
tried against a broken version of the page, and caught it (**mutation
testing**).

**The iPhone test copy (Simulator).** Real iPhone Safari (iOS 27) on this
Mac, with the VPN's delays added, and a small listening probe in the page
that measured how loud the sound really was as it played and reported back.
Turning a card made the sound engine (already set to "playback") and woke it
within 0.03 s; its sound came in one request and was unpacked. A tap on play
started the sound 3 thousandths of a second after the click (the click itself
came 4 thousandths after the finger lifted), the voice was loud (peak 0.6 of
full scale), and it ended exactly when it should, so it really played from just
before the voice. Listen & pick's Start played in 2 thousandths, and the next
question's sound was fetched as the first one began. One thing to watch: the
first sound unpacked on each page took about 0.3 s (once, just after Safari
started, 1.9 s), later ones about 0.01 s. That happens while the card is read,
so it is normally hidden.

**A real iPhone.** The silent switch can only be tried on a real phone: with
the switch on silent and on ring, a sound should play at once either way.
Still to do, on the preview site of this change.

## Things to remember

- The test bench picks today's page or the new one by a cookie, not by
  Playwright's `page.route`: that switches the browser's cache off, which would
  hide the iPhone's two trips.
- An automated tap "at once" waits for the card's turning animation to finish,
  about a second; the instant tap is measured with the animation off.
- The faint click before the voice is in most recordings. A start rule must
  average over a short window, never trust one loud moment.
- Turning a card wakes the sound engine. With "playback" sound, an iPhone may
  pause music from another app at that moment rather than at the first sound.
- Eden and Camino also use the sound engine but don't ask for playback sound,
  so an iPhone on silent keeps them quiet. Whether they should is a separate
  question.

## New foundations met here

**Bandwidth versus latency** · **working ahead** · **cache rules are
permission, not a promise** · **packed and unpacked** · **least recently
used** · **Web Audio** · **audio session** · **tap to start sound** ·
**feature detection** · **last tap wins** · **averaging over a window** ·
**mutation testing**
