# The way back: every back button returns where you came from

*Board item AB#176. Built 29 November 2026. Words in **bold** are explained
in [foundations.md](foundations.md).*

## What changed, in one sentence

Every back button on the site now takes you to the page you came from and
says its name ("‹ ordo", "‹ build"). If you didn't come from one of the
site's pages, it takes you to the room the page belongs to.

## Why

The owner found it while using the site. From the Build page, the Workshop's
back button went to the front door, not Build. Logos did the same. Ordo,
which lives in the Pray room, went to the front door too. Camino, opened from
Build, had no back button at all. Each page had its own back link written by
hand, pointing at whatever made sense when it was written. When the front
door became three gates (AB#172), the rooms moved, but those links stayed
where they were.

A walk through every page found a few more:

| Page | Its back button before | Now |
|---|---|---|
| Workshop | a bare "‹" to the front door | back where you came from (usually Build) |
| Logos | "‹ home" | back where you came from (usually Build) |
| Camino, first screen | none, unless opened inside Eden | "‹ build", or the page you came from |
| Ordo | "‹ home" | back where you came from (usually the Pray room) |
| A prayer | always the Pray room, even from Ordo or "Pray today" | back where you came from |
| Search | always the front door | the page you searched from |
| About Logos, About Workshop | always About, even when opened from Logos or the Workshop | back where you came from |
| A mistyped address | Azure's grey "404: Not found", no way out | the site's own "Not here" page, with the way home |

Camino's ending screen still says "Return home". That's the right place to
go once a journey is over.

## The rule: back when you can, up when you can't

There are two ways out of a page (see **back versus up**):

- **Back** retraces your own steps. It is different for each visitor.
- **Up** goes to the room the page belongs to. It is the same for everyone.

The buttons go back whenever there are steps to retrace. When there aren't
(a friend texted you a link to a prayer, or you came from a search engine),
they go up. Up means:

```
the front door
├── Pray room      ← Ordo, and every prayer
├── Eden           ← Camino, when opened inside the garden
├── Build          ← the Workshop, Camino, Logos
├── Search
└── About          ← About Ordo, About Pray, About Eden, …
```

## How a page knows where you came from

Two things the browser already does make this work:

1. **The referrer.** When you follow a link, the browser tells the new page
   which page you were on. The site's settings pass that note only between
   its own pages, never to or from other sites. So a visitor from outside
   arrives with no note, and the button falls back to up.
2. **Browser history.** To go back, the button takes the browser's own step
   back, the same one the phone's swipe or the browser's arrow takes. That
   means you return to the page as you left it: Ordo on the same day, Search
   with your words still typed, the same place down the page. The page's
   button and the browser's button can never disagree.

The page's back link still has a written address, its room. That matters
when scripts don't run, when you open the link in a new tab, or when there
is no step to take back.

## The pieces

- **One switch for every room.** `assets/back.js` is a small file every page
  loads (see **shared code**). Each page only marks its back link with
  `data-back` and writes its room's address on it. The file knows the names
  of the site's pages. When the page you came from is one of them, it
  changes the link's words to that name and makes the tap a step back. An
  old address that only forwards somewhere else, or a page that doesn't
  exist, is never a place to go back to.
- **Camino.** The game draws its buttons with paint on a canvas, not as
  links, so it asks the same file directly (`window.siteBack`). Its first
  screen now always has a back button. Inside Eden it still says
  "‹ the garden" and closes the game, as it did before. Escape does the same
  on the first screen.
- **The Workshop.** Its round "‹" now says where it goes, like every other
  page.
- **"Not here."** `404.html` is the page for any address with nothing behind
  it. It offers the front door, the three gates and search. A broken link can
  open it at any depth (`/a/b/c.html`), so every link on it starts with `/`,
  and a test checks that.
- **Search.** The search index still names prayers by their old address,
  `prayer.html?p=…`, which only forwards to the prayer's own page. Search now
  links straight to the prayer's page instead. That saves a hop, and it means
  the prayer's back button can see you came from search.
- **The Mass.** Tapping a part in "In this order" used to add a step to the
  browser history, so Back only scrolled up the page. It now jumps without
  adding a step. The address still names the part, so it can still be shared.

## How it was checked

`tests/navigation.spec.js` walks the site the way a visitor does: Build →
Workshop → back, Pray → Ordo → back, Ordo → a prayer → back (same day),
"Pray today" → back, Logos → About Logos → back. It also covers a search that
unwinds two steps, Camino from Build and from a shared link, a page opened in
a new tab, every room's "up", the Mass's list, and the not-found page. The
older tests (the whole site, Eden's core, and Camino's waymarker inside Eden)
still pass.

## What this shows about software

- **Copies drift; one source stays true.** Fourteen hand-written back links
  had drifted apart as the site changed shape. One shared file means the next
  change to "back" is made once.
- **Use what the platform already does.** The browser already keeps your
  steps and remembers how each page looked. Asking it to step back is shorter
  than tracking it ourselves, and better: it restores the page as it was.
- **Plan for the visitor with no history.** Shared links are how most new
  people arrive. Every rule here has an answer for them.

## Left for later

- When Logos gets its station in the garden (AB#173), its back button should
  say "‹ the garden", the way Camino's does.
- The search index itself could learn the prayers' new addresses (in
  `functions/src/lib/search-docs.js`). The page already corrects them as it
  draws, so nothing waits on it.
