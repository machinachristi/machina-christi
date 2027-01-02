# Small everyday faults: the way home, yesterday's page, and a weak signal

*January 2027, AB#213. Nine small faults found by looking over the whole site,
mended together because each is small and they touch the same pages.*

## The way home from a shared link

Someone sends you the Our Father. You read it and tap "‹ prayers". Now you are
on the prayers page, and its back button said "‹ our father". Tap that, and you
are where you began: round and round, and never at the front door.

Each page only knew one thing: which page had sent you. It's like asking the
way out at every door, and each doorman pointing to the door you just came
through. Now, when a back button leads *up* (from a prayer to the prayers), it
leaves a short note for the next page: "going up". That page reads the note and
leads on up as well. Walking in from the front door works just as before.

The note lives in the browser's own short memory for that one tab. It never
leaves your phone.

## Yesterday's page

A page is drawn once, when it opens. Leave it open overnight, and in the
morning it still says what it said last night. Ordo showed yesterday's saint,
and Cantate showed last Sunday's songs as "today". Programmers call this *stale*
(see [foundations.md](foundations.md)). Now both look at the calendar when you
come back to them, and turn the page if the day has changed. If you had chosen
another day in Ordo, it stays there. If a video is open in Cantate, nothing
moves until it is closed.

## A weak signal

- If Ordo failed once to fetch its calendar, it remembered the failure, and
  said that the year "isn't available yet" on every day after that. Now it
  forgets a failure, says what really happened, and tries again at the next tap.
- If one file of code was lost on the way, the prayers, novenas and Logos said
  "Loading…" for ever. Now they say that it didn't work, and to try again.

## And four smaller ones

- **A warning that wasn't true.** A phone without a Thai voice was told the Thai
  might not be read aloud, and the warning stayed after the recordings came.
- **The browser's own keys.** On a computer, Alt or Cmd with an arrow means
  "back". The front door and Camino took those keys for themselves.
- **The metronome after a nap.** If the phone slept, all the missed beats
  sounded at once on waking. Now they are let go, and the count goes on.
- **Links to sources** on the prayer pages must now be proper web addresses.

## How we know

`tests/everyday-faults.spec.js` acts out each fault as a visitor would meet it.
Every check was also run on the *old* site, to see it fail there. That step
found a mistake in a check itself: it looked for "20" in the date, and "2026"
always has a 20 in it, so it would have passed for ever and guarded nothing.

**The lesson.** Most of these faults never show while you build, because you
always come in by the front door, on a good signal, on the same day. Visitors
don't. A good test starts where the visitor starts. And a test that you have
never seen fail has not yet told you anything.
