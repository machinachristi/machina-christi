# The Gospel button: the day's readings in one tap, and why they can't live inside the site

*December 2026 (AB#192).*

## What changed

The owner reads the day's readings every morning, and they live on the US
bishops' site (USCCB). From the front door that took three taps: Pray, then
Ordo, then a small link under the Gospel. The **Pray today** button under the
gates was never used.

So **Pray today** is gone, and in its place, in the same quiet frame, is one
word: **Gospel ↗**. One tap opens that day's readings at USCCB in a new tab.
The small arrow says "this leaves the site". The prayers have not gone
anywhere: they are all inside the Pray gate, as before.

## Why not show the readings inside the site?

The first wish was to show USCCB's page *inside* this site, through an
**iframe** (a page shown inside another page, see
[foundations.md](foundations.md)), so the readings could be read without
leaving.

That can't be done, and the reason sits in USCCB's own pages. Every page a
site sends comes with a few notes for the browser that the reader never sees
(**headers**). USCCB's readings pages carry one that says
`X-Frame-Options: SAMEORIGIN`: "only show me inside my own site". Every
browser obeys it, so a frame on this site would stay empty. It is like a
neighbour who asks that their window never be filmed: you can walk over and
look, but you can't put their room on your television.

Two other ways in were turned down:

- **Copying their page through this site's own server** and passing it off as
  ours would get round a choice they made on purpose, and the translation
  read at Mass belongs to its publisher.
- **Ordo already shows the day's Gospel** in the Douay-Rheims, an old
  translation everyone may use. But it is only the Gospel, and its words are
  not the ones heard at Mass, so it doesn't replace USCCB for daily reading.

A link, then, but as short a one as possible.

## Which day it opens

The button reads the date from the visitor's own phone, like glancing at the
kitchen calendar, and builds that day's address at USCCB
(`…/bible/readings/121526.cfm` is 15 December 2026). No server is asked, so
it is instant. USCCB posts its days ahead, so a morning in Thailand, while it
is still yesterday in America, opens the right day.

A phone often keeps a page open for days and shows it again without loading
it afresh. So the button also checks the calendar again whenever the page
comes back into view, and at the moment it is tapped. Without that, a front
door opened on Monday evening could still point at Monday on Tuesday morning.

If the phone doesn't run the page's script at all, the button opens USCCB's
own "today's readings" page instead: a **fallback**, a plan B written into
the page itself.

## The tests that guard it

- On a pretend date of 15 December 2026, the button points at that day's
  readings, says "Gospel", opens in a new tab, and is at least 44 pixels
  tall (easy for a thumb).
- A page opened at ten to midnight on New Year's Eve and looked at again at
  six the next morning points at New Year's Day.
- Without the script, the button still opens USCCB's readings.
- **Pray today** is no longer on the front door.

## What it shows about software in general

A web page is not only what you see. It travels with instructions for the
browser, and the browser is the referee: it will not show a page somewhere
that page has said no to, whatever the other site wants. Sites say no to
framing to protect their readers from **clickjacking** (see
[foundations.md](foundations.md)). This site says the same about itself.
