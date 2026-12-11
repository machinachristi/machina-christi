# The page of works: a list that fills with gold

*Board item AB#187. Built December 2026. Words in **bold** are explained in
[foundations.md](foundations.md).*

## What changed, in one sentence

Eden now has a small gold leaf in the corner that opens a page of everything
Adam has done there, each thing written as a Bible verse whose first letter
has turned to gold.

## Why

There are sixteen things Adam can do in the garden, from riding an eagle to
planting a fig tree, and almost nobody could know it. The owner's idea was a
list that marks itself off, and that tells you *how* a thing is done only
after you have stumbled on it once.

That order is an old one. God did not hand Adam a book about the animals; he
brought them to him, and Adam knew them by meeting them (Genesis 2:19). Saint
Ambrose taught new Christians the same way: first they were baptized, and
only afterwards was it explained to them.

It had one weakness. A visitor who found nothing would get no help at all.
So each thing not yet found shows its verse, and the verse is the clue. "They
that **wait** upon the LORD… shall mount up with wings as eagles": wait, and
the eagle comes.

## What it is like

1. Adam stands still. The birds come. A gold leaf appears, and the words "You
   found one."
2. Tap the leaf. The verse is there, its first letter painted gold like the
   letters in a hand-copied Bible, with how it is done and one small thing to
   do in real life ("Tonight, go outside and look up").
3. Under it, three verses still to find. Stuck? "Show me" says it plainly, and
   for some, "take me there" sets Adam walking.
4. One is gold from the start: the tree he must leave alone. It is the only
   one you keep by doing nothing.
5. When the last turns gold there is no prize. The page says to rest.

There is no "4 of 16". The garden's rules are no scores and no way to fail,
and a number would quietly turn a walk into a chore.

## How it works, as a story

Picture a big house with sixteen rooms, and something happening in each. To
keep a diary of it all, you could rebuild every room so that it writes in the
diary itself. Or you could hire a doorman who looks in on each room now and
then and writes down what he sees. The rooms never know he is there.

The page is the doorman. Each part of the garden already kept its own little
tally (how many times the birds came, how many lambs were lifted), so three
times a second the page asks, "Has this happened yet?" Programmers call this
an **observer**, and parts that can change without upsetting each other
*loosely coupled*. It is why one new feature could be added without touching
the sixteen old ones.

The list itself is one plain file, `world-app/works-list.js`: a verse, how to
do it, what to do next. The part that draws the page
(`world-app/works.js`) knows nothing about eagles or lambs. Keeping *what it
says* apart from *how it looks* means a verse can be corrected without any
risk of breaking the page.

## Keeping it true

The garden gets something new every week, made by an unattended robot. Left
alone, this list would be out of date in seven days. So the list carries the
number of the garden's version it was last checked against, and a **test**
compares the two. If somebody builds version 51 and forgets the list, the
test fails, the new version cannot go live, and the message says exactly what
to add.

That is a habit worth having anywhere: when something is easy to forget,
don't promise to remember; make forgetting impossible.

## Where it is kept

On the visitor's own device, in **browser storage**. Nothing is sent to us or
anyone. The catch: an iPhone may clear a site's notebook after about a week
without a visit, and the page then starts again (as do the trees Adam has
planted).
