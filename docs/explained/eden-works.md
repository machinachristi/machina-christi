# What Adam can do: a verse, a page of pictures, and a light when you ask

*Board item AB#187. Built December 2026. Words in **bold** are explained in
[foundations.md](foundations.md).*

## What changed, in one sentence

Eden still lets a visitor wander first; now it also notices what Adam does,
gives a verse for it, and keeps a page of everything he can do, with a gold
light to show the way to any of it, but only when asked.

## Why

Adam can do fifteen things in the garden, from carrying a lamb to riding an
eagle. Almost nobody could know it. But the garden is first of all a place to
walk about in, and that matters more than any list.

## What it is like

1. The garden opens with a single line on how to walk and look about. Nothing
   else.
2. Wander. When Adam happens to do one of the fifteen things (you tap him and
   he dances, or he sits by the river), its gold picture comes up with its
   verse: "Praise him with the timbrel and dance." After a few seconds the
   picture flies to a small leaf in the corner, and the leaf says "Adam can…".
3. If a minute goes by with nothing found, the leaf comes anyway, glowing
   softly, with the same two words. After that, if a few minutes pass with
   nothing new, it glows again for a moment. It never puts anything in the
   garden itself.
4. Tap the leaf for one page of fifteen pictures. Outlines are things still to
   do, gold ones are done. Tap a picture and it tells you what it is, with a
   button: "Show me."
5. "Show me" closes the page and puts a gold light over the place. Walk there
   and do it, or tap the light and Adam walks there himself. When it is done
   the verse comes up, and the garden goes quiet again.

Only three things ever show a light unasked, because they are moments that
pass and they come from something the visitor did: the eagle landing beside
Adam after he stood still, a seed in his hand after eating fruit, and water in
his hands from the pool.

There is no score and no "4 of 15". When every picture is gold there is no
prize either. The page says to put the phone down and be with someone you
love.

## Three tries, and what each one taught

**The first try** was a page of verses with painted first letters. It was
handsome, and it worked. Then the owner tried it on a phone and said it was
too crowded: it wasn't clear what the top was, or why some things were there
and not others. Counting showed why: 150 words when it opened, 343 after a
few finds, and the top half listed what you had *already* done, which is the
one thing you don't need help with.

So before building again, we made a **prototype**, a rough cardboard model
good enough to play with, and filmed it.

**The second try** cut the page to pictures and five words, and moved the
help into the garden: a gold light over the next thing to do, starting with
"This is Adam. Tap him." The owner liked how it looked, but found it took the
garden away. As soon as one thing was done the light pointed at the next, so
Adam was always being marched somewhere, and nobody was simply exploring.

**The third try**, this one, keeps the look and changes who decides. The
garden waits. It says how to walk, rewards what you find, keeps the page of
pictures in the corner, and puts up a light when you ask for one.

Lessons worth keeping:

- **Watch someone use it.** The builder already knows what everything means,
  so the builder is the last person who can see that it's confusing.
- **Cutting is building.** The better version has fewer parts than the first.
  What a visitor can do grew; what they must read shrank.
- **Push only what can't wait.** Help that arrives unasked interrupts, however
  kind it is. Pleasant software lets you ask for help when you want it. See
  **push and pull** in foundations.md.

## How it works, as a story

Picture a big house with fifteen rooms, and something happening in each.

**The doorman** looks in on every room a few times a second and writes down
what he sees: the lamb was lifted, the eagle was ridden, and how many times.
The rooms never know he is there, so none of them had to be rebuilt.
Programmers call this an **observer**. (`works.js`)

**The guide** knows the way to every room, and how to get there. For the
river, walk to the bank and sit. For the eagle, step out into the open and
call her. Since the third try, the guide waits to be asked. (`leading.js`)

**The card file** holds one card per room: its picture, its name, its verse.
(`works-list.js`) Because it is a separate file, a verse can be corrected
without any risk of breaking the doorman or the guide.

The guide has a few manners that took some care:

- It never points at fruit anywhere near the forbidden tree. If the tree would
  stand in the way, it picks another.
- What Adam is holding never stands in the way of what you asked for. He lets
  water fall, and a lamb in his arms leaps down by itself. (Since January 2027
  he picks the lamb up only when you tap it: see
  [the flock](eden-flock.md).)
- The light goes out the moment Adam does the thing, even one already gold.
  At first the doorman only noted *whether* each thing had ever been done, so
  a visitor who had watered the ground before could pour water again and
  watch the light stay up and go back to the river for more. Now he counts,
  and the light watches for the count to go up.
- If you never go to the thing you asked for, the light lets go quietly after
  a few minutes.
- Things Adam can do again, he can do again at once. The Tree of Life used to
  light only once until he had walked well away from it, an old rule nobody
  could see. With "Show me" it looked broken: the light said "stand still"
  and nothing came. Now one step and standing again is enough, and if he is
  standing there when you ask, the light walks him a step out and back.

## The still pool (the owner's idea)

Trying the third version, the owner found a trap. Every time Adam waded
across the river, his hands filled with water. A man carrying water cannot
dance, lie back in the grass, or climb onto an eagle, and the river runs
right across the garden, so almost every visitor got caught. The garden
seemed to stop working, and nothing said why. That is a **mode** slipped into
by accident, like typing with Caps Lock on.

We weighed three ways out: river water only when Adam stands still at the
edge, water only when the visitor taps it, or the owner's own idea, a pool of
its own for watering. The pool won, with one rule added.

What it is like now:

1. A still pool lies in the hollow just behind where Adam begins, with rushes
   round its far side. Wade in, or stand at its edge, and he takes up water.
2. The four dry patches lie a few steps from it, so watering is a short walk:
   to the pool, then to a patch.
3. The river is for crossing. Wading it leaves his hands empty.
4. Water is never in the way. Tap him to dance, ask for anything else, tap
   the eagle, or tap the sky to lie back, and he lets the water fall first.

How it was built, as a story:

- **The ground was dug.** The land is made by a height recipe, a sum that
  says how high the ground is at any point. The pool is a hollow taken out
  of that sum, so everything that stands on the ground (Adam, the animals,
  the camera) finds the new low place by itself.
- **The water was added to the river's own sheet.** The garden is drawn many
  times a second, and each separate thing costs a little every time. The
  pool's surface is part of the river's surface, so it costs nothing extra.
  The rushes joined the reeds the same way.
- **Everyone walks round it.** It has its own **collision shape**, the outline
  things bump into, and Adam, Eve, the flock and the wild animals all use it.
  A lamb sent straight across walks round the edge instead.
- **Nothing else moved.** The garden's flowers and stones are scattered by
  **seeded random**, the same for every visitor. A check over the whole garden
  found a few things now standing in the new water: one flower, one seed head,
  and fallen leaves and petals. Rather than change the scatter, which would
  have moved everything after them, the flower and the seed head are simply
  not drawn, and leaves and petals that fall on the pool now float.

### Later: the pool that seemed broken (AB#202)

The owner walked Adam into the pool and nothing seemed to happen. The garden
was obeying its rules: he had to stand still, another "Show me" kept his hands
empty, and when he did take water his own back hid it. But a rule nobody can
see looks just like a fault. Showing that the software heard you is called
**feedback**, like the click of a light switch.

- **Going in is enough.** Wading into the pool fills his hands, even if he
  does not stop. At the edge he still has to stand still.
- **The newest wish comes first.** If you asked for the dove and then walk into
  the pool, the light shows where to pour. Afterwards the dove's light comes
  back. This is a tiny **stack**: a pile where the last thing put on is dealt
  with first, and the one under it is waiting when you are done.
- **You can see it.** Rings spread on the pool, drops fall from his hands, and
  "Pour it here" shows on every visit, not only the first.
- **It lets go by itself.** Carry the water far from the dry ground and it runs
  out, unless a tree he planted still needs it.

The rings were already drawn on the river. Teaching them about the pool took a
few lines: **reuse** what works before building something new.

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
