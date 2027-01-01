# Novenas — nine days of prayer, and a page that knows your day

*AB#203 · January 2027*

## What changed, in one sentence

The Pray room has a Novenas card: choose a saint, press Begin, and each day you
come back the site leads you through about five minutes of prayer, one step at a
time. St Joseph and St Carlo Acutis are the first two.

## The story, like you're five

**A bookshelf, not a bookcase for every book.** A novena is nine days of
prayer, usually the nine days before a saint's feast. There will be many, so
the site has one shelf (`novenas.html`) and one reading desk (`novena.html`).
Each novena is a book: a line in `pray/novenas/list.json` that puts it on the
shelf, and a file of its words beside it. Adding a saint means adding a book.
The desk is never rebuilt. The one you are praying stands first; after that,
the one whose days come soonest.

**A bookmark that stays in your copy.** When you begin, your own browser writes
down one thing: the date. Next time, the page looks at the bookmark and at
today's date, counts, and opens the right day. The bookmark never leaves your
phone. So there is no account, and the site never learns who is praying, or for
what. It also means your laptop doesn't know where your phone is up to.

**One thing at a time.** A day has eight or nine steps: the Sign of the Cross,
a page of the saint's life, a prayer, a silence to name what you are asking
for, the rest of the prayers, the Our Father, the Hail Mary and the Glory Be.
The screen shows only the step you are on. ไทย shows the common prayers in Thai.
"Listen" reads aloud and turns the pages itself, except at the silence, where it
waits for you.

**Kind to people who are late.** Arrive on the third of the nine days before a
feast, and you can join at day three. Miss a day, and its light can still be
tapped. If the nine days run out before you finish, the last one waits five days
more. Nothing scolds.

## Where the words come from

**No prayer here was written by a computer.** Each is copied from an old prayer
book and checked against a photograph of the page.

- *St Joseph:* the readings are from Butler's *Lives of the Saints*, and the
  prayer from F. X. Lasance's *With God* (1911). Where a reading leaves
  something out, "…" shows it.
- *St Carlo Acutis:* he died in 2006, so no old book tells his life. Claude
  retold it in plain words from the Vatican's account, Pope Leo XIV's homily and
  the Friends of Carlo Acutis, which is why his pages say "told from" and not
  "from". The prayers are ones that fit his love of the Eucharist: St Alphonsus
  Liguori's prayer for a visit to the Blessed Sacrament (1849 edition), his act
  of spiritual communion, and the Soul of Christ (both from *With God*). In the
  visit, "in this church" is "now in spirit", as the 1849 book tells people
  praying at home to say.

## What this shows about software

- **Keep the words apart from the page.** When content lives in its own file,
  new content needs no new code, and new code can't damage the words. St Carlo
  was the test of that: his novena has different prayers in a different order,
  and the page needed only to learn that each book may bring its own.
- **Keep private things with the person they belong to.** What a site never
  receives can't leak (see "Browser storage" in [foundations](foundations.md)).
- **Plan for the notebook being shut.** Some browsers won't let a page remember
  anything. Then the address in the bar carries the date instead (see "State in
  the address").
- **Dates are trickier than they look.** Clocks change, midnight comes at a
  different moment in every country, and feasts move: in 2028, 19 March is a
  Sunday of Lent, so St Joseph is kept on the 20th. The tests stand on each of
  these days by setting a pretend clock.

## Adding another novena

1. Add an entry to `pray/novenas/list.json`: its name, the feast's date each
   year, the saint's name in Ordo's calendar if that calendar keeps the day, and
   a small line drawing.
2. Add `pray/novenas/<id>.json`: nine readings (`days`), the prayers `before`
   and `after` the silence, and the sources (a day may name one of its own). `"told": true` marks a life retold
   from its sources instead of quoted. `invocation` is an optional last line.
3. Run the tests. They check the nine days, the sources, and the feast's date
   against Ordo's calendar.

## Left for later

- Reminders. A first version put nine entries in your own calendar; it worked,
  and was taken out so the prayer itself could come first. Its code is in the
  first commit of pull request 186.
- Recorded voices: for now "Listen" uses the phone's own voice.
- The readings and the novena prayers in Thai, once a Thai speaker can check them.
