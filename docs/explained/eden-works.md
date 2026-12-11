# What Adam can do: a light, a verse, and a page of pictures

*Board item AB#187. Built December 2026. Words in **bold** are explained in
[foundations.md](foundations.md).*

## What changed, in one sentence

Eden now shows a visitor what Adam can do by getting them to do it: a gold
light stands over one thing at a time, and a tap on it sends him there.

## Why

Adam can do fifteen things in the garden, from carrying a lamb to riding an
eagle. Almost nobody could know it. The first words a newcomer saw were a
paragraph of instructions about thumbs and tapping, and most people do not
read instructions.

Think of meeting a friend's new puppy. Nobody hands you a leaflet about
puppies. They hand you the ball.

## What it is like

1. The garden opens. A gold light hangs over a man's head: "This is Adam. Tap
   him." You do, and he dances.
2. The dancing turns out to have a verse: "Praise him with the timbrel and
   dance." Its gold picture comes up with it, stays a few seconds, and flies
   to a small leaf in the corner.
3. The light moves to the next thing nearby: "Carry a lamb." Tap it, and off
   he goes.
4. After a few of these you know how the place works, so the light hangs back
   and leaves you to play.
5. Tap the leaf for one page of fifteen pictures. Outlines are things still to
   do, gold ones are done. Tap a picture and it tells you what it is, with a
   button: "Show me."

There is no score and no "4 of 15". When every picture is gold there is no
prize either. The page says to put the phone down and be with someone you
love.

## The first try, and what was wrong with it

The first version of this feature was a page of verses with painted first
letters. It was handsome, and it worked. Then the owner tried it on a phone
and said it was too crowded: it wasn't clear what the top was, or why some
things were there and not others.

Counting showed why. The page held 150 words when it first opened and 343
after a few finds. And its top half listed what you had *already* done, which
is the one thing you don't need help with.

So before building again, we made a **prototype**, a rough cardboard model
good enough to play with, and filmed it. The page in the new version opens
with five words. All the rest became pictures, or moved into the garden
itself, where the thing is.

Two lessons worth keeping:

- **Watch someone use it.** The builder already knows what everything means,
  so the builder is the last person who can see that it's confusing.
- **Cutting is building.** The better version has fewer parts than the first.
  What a visitor can do grew; what they must read shrank.

## How it works, as a story

Picture a big house with fifteen rooms, and something happening in each.

**The doorman** looks in on every room a few times a second and writes down
what he sees: the lamb was lifted, the eagle was ridden. The rooms never know
he is there, so none of them had to be rebuilt. Programmers call this an
**observer**. (`works.js`)

**The guide** knows the way to every room, and how to get there. For the
river, walk to the bank and sit. For the eagle, step out into the open and
call her. (`leading.js`)

**The card file** holds one card per room: its picture, its name, its verse.
(`works-list.js`) Because it is a separate file, a verse can be corrected
without any risk of breaking the doorman or the guide.

The guide has a few manners that took some care:

- It never points at fruit anywhere near the forbidden tree. If the tree would
  stand in the way, it picks another.
- It chooses the nearest thing you can already see, so you are rarely marched
  across the garden.
- If something is happening right now, like the eagle landing beside you, that
  goes first.
- If you walk off on your own, it lets go at once.

## Keeping it true

The garden gets something new every week, made by an unattended robot. Left
alone, this list would be out of date in seven days. So it carries the number
of the garden's version it was last checked against, and a **test** compares
the two. If somebody builds version 51 and forgets the list, the test fails,
the new version cannot go live, and the message says exactly what to add.

That is a habit worth having anywhere: when something is easy to forget,
don't promise to remember; make forgetting impossible.

## Where it is kept

On the visitor's own device, in **browser storage**. Nothing is sent to us or
anyone. The catch: an iPhone may clear a site's notebook after about a week
without a visit, and the pictures then go back to outlines (as do the trees
Adam has planted).
