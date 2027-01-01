# Novenas — nine days of prayer, and a reminder that needs no account

*AB#203 · January 2027*

## What changed, in one sentence

The Pray room has a Novenas card: choose a saint, put a daily reminder in your
own calendar, and each day the site leads you through about five minutes of
prayer, one step at a time. St Joseph is the first.

## The story, like you're five

**A bookshelf, not a bookcase for every book.** A novena is nine days of
prayer, usually the nine days before a saint's feast. There will be many, so
the site has one shelf (`novenas.html`) and one reading desk (`novena.html`).
Each novena is a book: a line in `pray/novenas/list.json` that puts it on the
shelf, and a file of its words beside it. Adding a saint means adding a book.
The desk is never rebuilt. The novena whose days come soonest stands first.

**The reminder is a diary note with the page number on it.** The site doesn't
send anything. It writes a small calendar file, "every day, nine times, at
eight in the evening", and your phone's own calendar rings. The note holds a
link, and the link holds the day you began. When you tap it, the page looks at
today's date, counts from that day, and opens the right one. So there is no
account, and the site keeps nothing about who is praying, or for what.

**Android gets the same note by another road.** Android's calendar doesn't
always open such a file, so there the page fills in a new event in Google
Calendar instead, and you press Save.

**One thing at a time.** A day has eight steps: the Sign of the Cross, a page
of the saint's life, the novena prayer, a silence to name what you are asking
for, the rest of the prayer, the Our Father, the Hail Mary and the Glory Be.
The screen shows only the step you are on. ไทย shows the common prayers in Thai.
"Listen" reads aloud and turns the pages itself, except at the silence, where it
waits for you.

**Kind to people who are late.** Arrive on the third day, and you can join at
day three with reminders for the days left. Miss a day, and its light can
still be tapped. Nothing scolds.

## Where the words come from

Nothing here was written by a computer. The readings are from Butler's *Lives
of the Saints*, and the prayer from F. X. Lasance's *With God* (1911). Where a
reading leaves something out, "…" shows it. Each page names its source.

## What this shows about software

- **Keep the words apart from the page.** When content lives in its own file,
  new content needs no new code, and new code can't damage the words.
- **The best place to keep private things is nowhere.** What a site never
  stores can't leak. The start date travels in the link, like a cloakroom
  ticket (see "State in the address" in [foundations](foundations.md)).
- **Some promises last.** The links sit in people's calendars, where the site
  can't change them. So that address must keep working, and a test guards it.
- **Dates are trickier than they look.** Clocks change, midnight comes at a
  different moment in every country, and feasts move: in 2028, 19 March is a
  Sunday of Lent, so St Joseph is kept on the 20th. The tests stand on each of
  these days by setting a pretend clock.

## Adding another novena

1. Add an entry to `pray/novenas/list.json`: its name, the feast's date each
   year as Ordo has it, and a small line drawing.
2. Add `pray/novenas/<id>.json`: nine readings, the prayer in two halves (the
   silence falls between them), and the sources.
3. Run the tests. They check the nine days, the sources, and the feast's date
   against Ordo's calendar.

## Left for later

- Recorded voices: for now "Listen" uses the phone's own voice.
- The readings and the novena prayer in Thai, once a Thai speaker can check them.
- Reminders sent by the site itself (push notifications).
