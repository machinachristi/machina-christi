# Software foundations, in plain words

A growing glossary. Each idea gets an everyday comparison and a line on where
it shows up in Machina Christi. New ideas are added as the project meets them.

## The pieces

**Website (the client side).** The pages you see on your phone. Your phone
downloads them and shows them, like picking up a printed leaflet: once it's in
your hand, everything on it is already decided.
*Here:* the three gates on machinachristi.com (Pray, Wander and Build) and
every room behind them: the prayers, Ordo, Eden, Camino, Logos, the Workshop.

**CSS (the style sheet).** The rules that say how a page looks: colours,
sizes, spacing, borders, glows. The page's words and links (HTML) are the
furniture; CSS is the paint, the lighting and where everything stands. You
can repaint a room without moving the furniture, and the browser does the
painting itself, so it costs no extra download.
*Here:* the homepage gates' gold edge, the glow around each emblem, and the
light filling the gate you're on are all CSS rules in `index.html`.

**HTML and scripts (written, then drawn).** A page arrives as a written sheet,
the HTML: its words, links and pictures, in order. Then its scripts (small
programs in JavaScript, the browser's own language) can fetch more and add it
to the sheet, which takes a moment and needs scripts switched on. What's
written is there the instant the page arrives; what's drawn follows. Like a
sign painted on a door versus one someone comes to hang up later.
*Here:* the Pray page's prayer cards are drawn by a script from the prayer
list; the Ordo card above them is written into the page, so it's there first
(November 2026, AB#172).

**Class name (a name tag for styles and tests).** A hidden label on a piece of
a page, like `portal--eden`, that visitors never see. Style rules find pieces by
their tags ("everything tagged `portal` gets a gold edge"), and so do scripts
and tests ("open on the gate tagged `portal--eden`"). Because nobody sees it, a
tag can outlive the words on the piece: a coat-check ticket still finds your
coat after you've taken your hat off.
*Here:* the front door's middle gate now says **Wander**, but keeps the tag
`portal--eden`, because the door's script, a locked Eden test and the daily
live check all find it by that tag (AB#172).

**Contrast ratio.** A number for how clearly words stand out from what's behind
them: 1 to 1 is grey on the same grey, 21 to 1 is black on white. Like reading
a sign at dusk: faint gold on near-black fades first for tired or older eyes.
The usual line for easy reading is 4.5 to 1.
*Here:* the site's quiet notes ("literally, …", the sources) were gold at half
strength, about 4 to 1; they are now at 0.6, about 5.3 to 1, and
`tests/kind-to-eyes.spec.js` measures every reading page.

**Tap target (hit area).** The patch of screen that answers a finger, which
can be bigger than the shape you see, like a doorbell set in a wide brass
plate. Phone makers recommend about 44 pixels square, roughly a fingertip.
*Here:* Ordo's small day arrows keep their look, but an invisible ring around
each makes the tap area 44 pixels; the test taps 21 pixels off-centre to prove it.

**Layers (what sits on top).** A page is drawn like a stack of clear sheets:
wherever two things overlap, the one on the higher sheet hides the one below,
the way a sticky note covers whatever is written under it. CSS gives each piece
its sheet with a number (`z-index`), and the higher number wins.
*Here:* the Workshop's card sits on a higher sheet than the coloured tier
lights, so on a phone a tall card hid the lights beneath it (the Bicep card hid
three). Now the card starts just past the lights, so the two never overlap at
all (November 2026, AB#177).

**Responsive design (one page, many screens).** A single page that rearranges
itself for the screen it lands on, rather than one page for phones and another
for computers. CSS rules can say "only on screens narrower than this" (a
*media query*), like a shop that moves its shelves when it opens in a narrower
room: the same goods, arranged for the space.
*Here:* the Workshop's card stands at the right on a computer or a phone on its
side; on an upright phone it rests at the foot of the screen, starting just past
the tier lights so they stay in reach (AB#177).

**Light and dark mode (following the phone's setting).** A phone can be set
to show light pages or dark ones, and a page can ask which (`prefers-color-scheme`)
and dress to match, like a shop that turns its sign to whichever side faces
the street. Each set of colours has to pass the same reading test on its own.
*Here:* choir practice is the first page with both: gold on near-black by
night, dark ink on cream by day.

**Home-screen app (web app manifest).** A small file that tells a phone how a
web page should look when someone adds it to the home screen: its name, its
icon, its colours, and that it should open full-screen without the browser's
address bar. It is still the same web page, the way a bookmark with a picture
is still a bookmark, but it opens like an app.
*Here:* choir practice has one (`choir/manifest.webmanifest`), and an icon
drawn for it.

**Fonts and fallbacks (the same words, a different width).** A page names the
typefaces it would like, in order of preference, and each device uses the first
one it has, like a recipe that says "butter, or else oil". An iPhone or a Mac
has Iowan Old Style; most Android phones fall back to Noto Serif; the test
robot's Linux computer probably uses a Times-like font. Each draws the same
sentence a little wider or narrower, the way two people's handwriting would, so
a line that fits on one phone can run out of room on another. That's why "does
it fit?" is measured on real screens rather than guessed. When a line does run
out of room, the page can be told where it may break, so it breaks between whole
pieces ("The workbench", then "Tier 7 of 7" below) and never mid-phrase.
*Here:* each tool's card in the Workshop names its tier and where that tier
stands ("The house · Tier 3 of 7") in the row beside its close button. On an
iPhone three tiers' names are too long for that row, so their line breaks in
two and the dot between the pieces drops away; the card test opens all 33 cards
on four phone sizes to prove none of them has to scroll (November 2026, AB#178).

**Server.** A computer somewhere else that is always on, waiting for questions.
Unlike a leaflet, it can work out a fresh answer each time it's asked.
*Here:* the Azure Function app, which wakes up when someone asks it something.

**API.** The agreed way to ask a server a question and get an answer back —
like the counter at a post office: you hand over a form filled in the expected
way, and you get a reply in the expected shape. The "endpoint" is the specific
counter window, i.e. the web address you ask at.
*Here:* `api.machinachristi.com/api/season?date=2026-10-13` asks "what is this
day in the Church's year?"

**JSON.** The format the answer comes in: a tidy list of labels and values,
like a filled-in form. `{"season": "Advent", "color": "violet"}` reads as
"season: Advent, colour: violet".

**Stateless.** A server that remembers nothing between questions — a calculator,
not a diary. Every answer is worked out fresh from the question alone. That
makes it simple, cheap and safe to copy or restart.
*Here:* the season API works the season out from the date every time.

**Pure function.** A piece of code that, given the same input, always gives the
same output and touches nothing else — like 2 + 2. The easiest kind of code to
trust and to test.
*Here:* the season formula: give it a date, it gives back the season.

**Database.** A filing cabinet for information, with labelled drawers (tables)
and a card for each thing in a drawer (rows). Unlike a single file, you can ask
it precise questions and change one card without rewriting everything.
*Here:* Azure SQL holds Ordo's saints.

**SQL.** The language for asking a database questions: "show me every saint
who died in the 4th century" is one short sentence of SQL. T-SQL is Microsoft's
dialect of it.

**Schema.** The layout of the cabinet: which drawers exist, what goes on each
card, and how cards in different drawers point at each other (a feast day card
points at the saint cards it celebrates). A plain file has one too.
*Here:* Cantate's `songs.json` said every Mass was on a Sunday, until Christmas
brought holy days in the week and the schema had to change.

**Empty state (what shows when there's nothing yet).** Every list has a day
when it's empty or half full. If nobody plans for that day, the page looks
broken, or worse, looks finished. An empty state is what you put there on
purpose, like a name card on an empty chair, or "Reserved" on a table. It
should say what will go there, and clear itself away when the thing arrives.
*Here:* Cantate's "Song to come" (AB#195) holds the place of a song the
January sheet hadn't chosen yet.

**Namespace (which book a number belongs to).** The same name or number can
mean different things in different places: hymn 62 in one book is not hymn
62 in another. A namespace is the "which book" that goes with it, like a
street name before a house number. Software labels its numbers and names
with their namespace so two that look alike are never mixed up.
*Here:* Cantate shows two numbers for each song. In the songbook, O Little
Town of Bethlehem is 62. In the keyboard book it's 258, and *that* book's 62
is a different song. So the keyboard number always carries its label, "Acc",
and searching "#62" only ever means the songbook.

**Migration.** A numbered, written-down change to the cabinet's layout or
contents ("add a drawer for patron causes"). They're applied in order, each
exactly once, and never edited afterwards — like entries in a ledger. That way
the cabinet in the cloud can always be rebuilt from the files.

**Transaction.** A group of changes that either all happen or none do, like a
bank transfer that can't take money out without putting it in. A *dry run* does
the work inside a transaction and then cancels it: a rehearsal that keeps nothing.

**Managed identity.** A staff badge Azure gives to a piece of software, so it can
prove who it is without a password. No password means nothing to leak, forget
or rotate.
*Here:* the API, the deploy robot and the database all use badges.

**Source (provenance).** Where a fact came from, kept with the fact, like a
footnote. It lets anyone check it, and lets us fix it when the source is fixed.
*Here:* the database refuses a bio or a date of death that doesn't point at its
source; the site links each one.

**Scheduled job (timer).** A program that nobody asks for: it runs by itself
on a clock, like a dishwasher set to start at 2 a.m.
*Here:* every Sunday the "librarian" wakes the database and writes out the
saints. The alarm clock lives in GitHub (a scheduled workflow), not in the
API, because Azure charged for watching the API's own clocks (see polling).

**Polling (asking "anything yet?").** Checking again and again whether
something has arrived, like opening the letterbox every ten seconds instead
of waiting for the doorbell. Simple, but every look costs a little, and the
looks add up even when nothing ever comes.
*Here:* Azure looked in each of the API's four mailboxes and alarm clocks
every 10 seconds, about a million looks a month, billed to the API's storage
account (AB#126). Moving the Sunday alarms to GitHub took away two of them.

**Blob storage.** A cupboard for files in the cloud. "Blob" just means "a lump
of data", whatever's in it: a photo, a video, a JSON file. Much cheaper and
simpler than a database, but it can only hand back whole files, not answer
questions.
*Here:* the saints snapshot and the API's own packages.

**Document database (NoSQL).** A database that stores each thing as one whole
folder (a *document*, written in JSON) instead of cards spread across drawers
that point at each other. Best when you always fetch the whole thing at once.
*Here:* Cosmos DB holds the prayers; SQL holds the saints, whose facts point at
each other.

**Document.** One folder in a document database: everything about one thing,
together. *Here:* one prayer: its Thai lines, pronunciation, English, source and
recordings.

**Container.** A shelf of documents of one kind inside a document database, like
a drawer, but holding whole folders. *Here:* the `prayers` container.

**Partition key.** The label that decides where each document is stored. Ask by
that label and the database goes straight to the right place; ask any other
way and it has to look around. Choose the label you'll search by most.
*Here:* each prayer's own name (`/id`).

**Point read.** Fetching one document by its name and partition key: straight to
the shelf, nothing else read. The cheapest question there is.
*Here:* one prayer costs 1 request unit.

**Neural text-to-speech.** A computer voice trained on many hours of real
speech, so it sounds natural, unlike the older robotic voices.
*Here:* Niwat (Thai) and Andrew (English), from Azure AI Speech.

**SSML.** A script for a computer voice: the words, plus instructions such as
"pause 0.6 seconds" or "read 30% slower".

**Bookmark (speech).** An invisible flag in an SSML script. The voice reports the
exact moment it reaches each one. *Here:* one at the start of each line, which
gives the timings the Pray highlight follows.

**Web Audio (the browser's sound engine).** Browsers have two ways to make
sound. The *audio player* (`<audio>`) is like a CD player: give it a file's
address and press play, and it fetches, unpacks and plays it in its own time.
*Web Audio* is a mixing desk the page drives itself: the page hands it sound
that is already unpacked, says exactly when and from where in it to start, and
it starts within a few thousandths of a second.
*Here:* Camino's chant and Eden's ambience are composed on it; since AB#180 it
also plays the Logos recordings, ready before the tap.

**Audio session (the phone's sound rules).** An iPhone sorts every app's sound
into kinds. *Ambient* sound (a game's music, a page's background hum) mixes
with whatever else is playing and goes quiet when the ring/silent switch is on
silent. *Playback* sound (music, podcasts, a voice you asked to hear) plays
even on silent and pauses other music. Safari's audio player counts as
playback; its sound engine counts as ambient unless the page asks for playback,
which iOS 16.4 and later allow (`navigator.audioSession`).
*Here:* Logos asks for playback before its first sound, so the switch treats it
as it always did. Eden and Camino don't ask yet, so on silent they stay quiet.

**Tap to start sound (autoplay rules).** Browsers won't let a page make sound
until the person has tapped or pressed something on it, so a page can't blare
at you the moment it opens. A phone also puts a page's sound engine to sleep
(a phone call, the lock screen), and only a tap wakes it again.
*Here:* Logos makes its sound engine inside the first tap that needs it (turning
a card, or a play button) and wakes it on every tap.

**Booking ahead (lookahead scheduling).** A page's own timers are a little
unreliable: one set for "in 500 milliseconds" may fire a few milliseconds late
when the phone is busy, and a metronome that wobbles is worse than none. The
sound engine, though, keeps perfect time. So a helper wakes every 25
milliseconds and books, on the engine's own clock, every click due in the next
tenth of a second, like a stage manager calling each cue a moment early so the
actor is never late.
*Here:* the choir practice metronome and bass warm-up (`choir/tools.js`).

**Emoji (a picture the phone chooses).** Some characters, like ↗ or ❤, can
be drawn two ways: as plain text in the page's own font, or as an emoji, a
small coloured picture that the phone draws in its own style. Phones often
pick the emoji by themselves, so the same arrow can be a thin gold line on a
computer and a bright blue tile on an iPhone.
*Here:* the Gospel button's ↗ became a blue tile on iPhones, out of keeping
with the page; it went when the button became a button of light (AB#193).

**Animation (a value that changes by itself).** Style rules can move a value
smoothly over time with no script: a colour, a size, an angle. For a value of
its own making, the page has to tell the browser what kind of thing it is
(`@property`: "this is an angle"), or the browser can only jump from start to
finish. Like telling someone the hands of a clock go round, so they sweep
rather than teleport.
*Here:* the Gospel button's gold edge is a sweep of colour whose starting
angle turns once every seven seconds, so a short bright light walks round it
(AB#193).

**Less motion (the reduced-motion setting).** Phones and computers have a
setting for people who find movement on screen unsettling or distracting.
Pages can ask about it (`prefers-reduced-motion`) and hold still, like
turning off a fairground ride's lights for someone who gets dizzy.
*Here:* the front door's arrival is quicker and the Gospel button's light
rests on its edge instead of walking.

**Keeping the screen awake (wake lock).** A page can ask the phone not to dim
and lock its screen for a while (`navigator.wakeLock`), and the phone lets go
as soon as the page is hidden. It's how a recipe site keeps the screen on while
your hands are in the dough.
*Here:* choir practice keeps the screen on only while a metronome, warm-up or
held note is playing.

**Feature detection (ask, don't guess).** Checking whether this browser has a
feature before using it, rather than guessing from its name. A browser's name
for itself (its *user agent*) can mislead: an iPad says it is a Mac, so that
websites built for computers show their full pages. Its touch screen gives it
away.
*Here:* Logos uses its sound engine on an iPhone or iPad only where the
"playback" setting exists; an older one keeps the audio player.

**Accessible controls.** Buttons and tabs labelled so that everyone can use
them, including people who listen to a page with a screen reader instead of
looking at it. A play button that only shows a triangle is silent to a screen
reader; one labelled "Play gaw gài" says what it does. Labels can also say a
control's state ("pressed", "selected"), like the click of a light switch you
can hear in the dark. Using a real button, not a box made to look like one,
also means it works with a keyboard for free.
*Here:* Logos's tabs are marked as tabs, a turned card reports that it's
pressed, every play button says what it plays, and the practice counts are read
aloud when they change. In the Workshop, the top line of a tool's card is a real
button that a screen reader hears as one phrase, "The house, tier 3 of 7", and
pressing it opens that tier's card.

**Iframe (a page inside a page).** A window cut into one web page through
which a second, complete web page shows, like a television standing in a
room: the room and the programme are separate things, and switching the
television off changes nothing in the room. Each page keeps its own code and
cannot reach into the other's.
*Here:* the Eden garden is shown inside `world.html` through an iframe, and
when Adam walks into the waymarker the Camino game is shown over the garden
through another one. Camino is still its own page, which is why it also
opens by itself at `/game.html`.

**Who may frame a page (frame permission).** A site can tell browsers
whether other sites may show its pages inside theirs, through a note sent
with every page (`X-Frame-Options`, or `frame-ancestors` in its guest list).
The browser obeys, and a frame of a page that says no stays empty. It is like
a neighbour who asks that their window never be filmed: you may walk over and
look, but not put their room on your television. Sites say no because of
**clickjacking**: a bad page could lay a real page, made invisible, over a
button of its own, so that a tap meant for "play" really lands on "send" or
"buy" on the hidden page.
*Here:* USCCB's readings pages say "only inside my own site", which is why
the front door's **Gospel** button opens them in a new tab instead of showing
them inside this site. This site says the same about itself
(`frame-ancestors 'self'`).

**The parts of a web address (`?` and `#`).** After the page's name, an
address can carry two kinds of extra note. A `?` note (`world.html?controls=old`)
travels to the server with the request, like writing on the outside of an
envelope. A `#` note (`world.html#enter`) stays in your own browser and is
read only by the page once it arrives, like a sticky note on the letter
inside. Either way it is still the same page; the note just tells it how to
greet you.
*Here:* the homepage's Eden gate and the About Eden page link to
`world.html#enter`. The page sees the note and goes straight into the garden,
skipping its own "enter the garden" button. A plain `world.html` (a shared
link, a search result) still shows that welcome first.

**Messages between pages (postMessage).** Because a page in an iframe cannot
reach into the page around it, the two pass notes instead. One says "here is
a note for you"; the other listens, checks who sent it, and decides what to
do. It is the note pushed under a door between two rooms.
*Here:* when the game is over, Camino pushes a note saying "close me" to the
garden. The garden checks that the note really comes from its own game
before it acts, then takes the game's frame away.

**Browser history and the back button.** The browser keeps a list of where
you have been, and Back goes one step down that list. A page can add its own
step to the list without loading anything new ("the game was opened here"),
and is told when you step back over it. That is how Back can close a pop-up
or a game rather than throwing you out of the page.
*Here:* opening the Camino game from the garden adds one step. Pressing Back
closes the game and leaves you in the garden; pressing it again leaves the
garden as it always did. Since November 2026 every page's own back button
takes the same step down the same list as the browser's (AB#176), so the two
can never disagree about where "back" is.

**Referrer (the page that sent you).** When you follow a link, your browser
tells the new page which page you were on, like a receptionist who knows
which door you came in by. A site can choose to pass this note only between
its own pages, never to other sites, so nobody else learns where you were.
*Here:* every back button reads it to know where you came from and say so
("‹ ordo"). The site's `Referrer-Policy: same-origin` header keeps the note
inside Machina Christi, so a visitor from outside arrives with no note at all.

**Back versus up.** Two different ways out of a page. *Back* retraces your
own steps: wherever you came from. *Up* goes to the room this page belongs
to, the same for everyone. In a house: back is the hallway you just walked
through, up is the room's own door to the landing. When there are no steps
to retrace (someone texted you the link), back has nothing to follow, so it
falls back on up.
*Here:* every back button goes back when it can and up when it can't: the
prayers and Ordo belong to the Pray room; the Workshop, Camino and Logos to
Build; the About pages to About; everything else to the front door (AB#176).

## Speed and cost

**Snapshot (publishing).** Copying what you need from a slow or costly place
into a quick, cheap one, ahead of time. A newspaper is printed once in the
night and read by thousands; nobody phones the reporters.
*Here:* the database sleeps; once a week (and after every change) its saints
are printed to one JSON file, and the API reads only that file.

**Cache.** Keeping a copy of an answer so you don't have to ask again — a sticky
note on the fridge instead of phoning your mum every time. The trick is knowing
how long the note stays true.
*Here:* Cloudflare keeps each day's season answer for a day, so most visitors
never reach our server at all; it's faster for them and costs us nothing.

**Edge / CDN.** Cache copies kept in many cities around the world, so the
answer comes from somewhere near you rather than from one faraway computer.
*Here:* Cloudflare.

**Round trip (latency).** The time for one question to travel to a server and
its answer to travel back, before any of the answer's size counts. Like
posting a letter: even a one-line reply takes days if the post office is far
away. Many small files asked for *one after another* pay that wait each time;
asked for *together*, they pay it about once. On a phone in Thailand a round
trip to the site is often a tenth of a second or more.
*Here:* Eden's garden is about 120 small files, so how many round trips its
start takes matters more than how big they are.

**Bandwidth versus latency (how wide, how far).** Two different things make a
download slow. *Bandwidth* is how wide the pipe is: how much can flow at once.
*Latency* is how long the pipe is: how long the first drop takes to arrive. A
wide pipe doesn't help a thimbleful of water that has to travel across the
world; only a shorter pipe, or setting off sooner, does. For small files,
latency is nearly everything.
*Here:* a Logos sound is 6 to 13 KB, a thimbleful. Through a VPN to the US, each
trip took about 0.29 s whatever the size, and an iPhone made two trips per
sound.

**Import graph (a family tree of files).** A program split into many files
says at the top of each one which others it needs ("import …"). Following
those lines from the first file gives the whole family: everything the
program will load. Reading the lines is enough; nothing has to run. Like
working out a recipe's shopping list by reading the recipe, not by cooking it.
*Here:* `tests/world-start.spec.js` follows the garden's imports from
`main.js` and checks the list in `world-app/index.html` against them (AB#169).

**Preload vs prefetch (two kinds of head start).** Both ask the browser to
fetch a file before it would find it alone, but they mean different things.
*Preload* (for script files, `modulepreload`) means "this page needs this
now: fetch it at full speed, alongside everything else". It is a shopping
list handed over at the door, so the shop collects everything at once instead
of you coming back for each forgotten item. *Prefetch* means "the visitor may
need this next: fetch it quietly, only if there's nothing better to do".
That's buying tomorrow's bread on the way home, just in case. Preload a file
that isn't used and it's wasted; prefetch something the page is about to ask
for anyway and the same file may be fetched twice.
*Here:* the garden's page preloads all its modules (eight were missing until
AB#169, so they were found late). `world.html` prefetches the heaviest
four while a visitor reads the intro. It no longer does when the visitor
came through the gate (`#enter`), because the garden is already loading.

**Working ahead (while they read).** Doing the slow part of a job before
anyone asks for it, at a moment that shows what they'll ask for next, like a
waiter who sees you open the menu and brings water before you ask. The wait
doesn't vanish; it happens while the person is busy with something else. The
skill is in choosing the moment: too early and you fetch things nobody wants,
too late and they still wait.
*Here:* turning a Logos card is the sign: its sounds are fetched and unpacked
while it is read, so a tap on play speaks at once (AB#180). Listen & pick
picks each question one early, for the same reason.

**CORS (the permission slip).** Browsers are careful: a page from one website
may only read answers from another web address if that address hands back a
note saying "this website is allowed to read me". Without the note, the browser
throws the answer away. It stops strange sites quietly reading things on your
behalf.
*Here:* the API gives the note to machinachristi.com and nobody else, which is
also why the season accent only appears on the real site, not on test copies.

**Sleeping (serverless) database.** A database that switches itself off when
nobody's using it and wakes when someone knocks, like lights on a motion
sensor. Cheap, but the first knock waits while it wakes.
*Here:* Azure SQL's free offer sleeps after an hour alone and takes about a
minute to wake, which is why visitors read a published snapshot instead.

**Cold start.** A slow first answer after a quiet spell: to save money, the
cloud parks a program nobody is using, and the next visitor waits while it
starts again, like a car on a frosty morning. Later answers come quickly.
*Here:* the daily live-site check gives every check a second try, in case the
API was parked overnight. Not every slow answer is a cold start: the waits of
10 to 55 seconds found while building it (AB#125) came even while the API was
busy answering. They were a concurrency limit (next entry).

**Show what you have, then check (stale-while-revalidate).** Answer at once
from a copy you already hold, and ask the slow source in the background; if
its answer turns out different, quietly swap it in. Like a shop that hands
you the loaf on the shelf while it phones the baker, instead of making you
wait for the call. The copy might be a little out of date, so this suits
things that change rarely. *Here:* since AB#134 the Pray list and each
prayer's words come at once from `pray/prayers.json`, which ships with the
site; the API is asked alongside, and only adds the recordings or redraws the
list if its answer differs. A sleeping API no longer means a 5-second
"Loading…". A test proves it by holding the API's answer back on purpose.

**Concurrency (and its limit).** How many things a program handles at the
same moment, like the number of seats in a café. A program that mostly waits
on others (a database, a file store) can serve many people at once, the way a
waiter takes many orders while the kitchen cooks. Cloud platforms set a limit
per copy of a program and add copies when it is full; if no more copies are
allowed, newcomers wait at the door.
*Here:* Azure let the API's single copy seat only 4 requests at once, and
checked the queue only every 5 seconds, so visitors waited 5, 10 … 60 seconds
and sometimes were turned away. Raising the limit to 32 fixed it at no cost
(AB#125, [the waiting room at Azure's door](api-waiting-room.md)).

**Cache-busting (versioning).** Changing the question slightly (adding
"version 2") so every cache treats it as new and fetches a fresh answer,
instead of serving a copy kept from before. Like reprinting a menu with a new
date so nobody reads the old one pinned by the door.
*Here:* when the season answer gained the day's saint, old copies kept by
Cloudflare and browsers hid it until the question became `…&v=2`.

**Request unit (RU).** Cosmos DB's measure of effort: reading one small
document costs about 1, writing one about 5–10, a search across documents more.
Like counting a delivery in parcels, not in hours. *Here:* writing all 10
prayers cost 403.7 RU.

**Provisioned throughput, and its cap.** Booking a fixed amount of effort per
second in advance, like a phone plan's monthly minutes. A cap says "never book
more than this". *Here:* 1,000 RU every second, free for life, capped at 1,000
so nothing can cost money.

**Rate limit.** A limit on how *fast* you may ask, not just how much: "no more
than 20 questions a minute". Go faster and you're told to wait, or hung up on.
*Here:* the free speech studio's limit tripped the recording robot once; it now
paces itself (and Cloudflare rate-limits the API the same way, to protect it).

**Byte ranges (206 Partial Content).** Asking for part of a file ("bytes 0 to
1, please"), and getting just that piece back, marked 206. Media players use it
to start quickly and to jump around; iPhones refuse to play audio from a server
that can't do it. *Here:* the API's recording relay.

**Content hash, and immutable caching.** A short fingerprint worked out from a
file's contents: change anything and the fingerprint changes. Put it in the
file's name and the file under that name can never change, so every cache may
keep it forever ("immutable"). *Here:* `our-father/th-slow-5ea7f0c694.mp3`.

**Stale.** Something that was true when it was fetched or drawn, and isn't any
more: yesterday's newspaper still on the table. Every copy can go stale, and so
can a page that is simply left open. The cure is to choose a moment to look
again.
*Here:* Ordo and Cantate look at the calendar when you come back to them, and
turn to the new day (AB#213).

**Cache rules are permission, not a promise.** When a site says "you may keep
this for a year", each part of the browser still decides for itself whether to
keep it, like a shop allowing you to keep the receipt: you may still throw it
away. Measure what really happens before counting on a cache.
*Here:* the Logos sounds may be kept for a year, yet iPhone Safari's audio
player kept no copy: a sound played again after another one was fetched again.
A file the page fetches for itself is kept as allowed.

**Shared code (one switch for every room).** When many pages need the same
behaviour, it lives in one file they all load, not copied into each, like
one light switch wired to every room. Fix it once and every room behaves
the same; copies, by contrast, drift apart as one gets fixed and another
doesn't.
*Here:* `assets/back.js` is the back button for every page (AB#176). Each
page only marks its link (`data-back`) and writes its room's address on it.

**Deduplication (one copy of each thing).** Keeping a single copy of anything
that would otherwise be stored twice, and pointing every user of it at that
one copy, like a family sharing one dictionary instead of buying one each.
It saves space, and a fix made to the copy reaches everyone at once.
*Here:* when two Logos buttons say exactly the same words (จ จาน's name and its
Mid row), the recipe records them once: 184 sounds come from 158 files.

**Stopwatch marks (`performance.mark`).** Every page in a browser has its own
stopwatch, started the moment that page began to load. `performance.mark`
writes down what the stopwatch reads at that moment, under a name, like a race
official calling out the time at each lap. The difference between two marks
is how long the part between them took. Because each page has its own
stopwatch, comparing a page with the page inside it (an iframe) first means
putting both on one clock: `performance.timeOrigin` says when each stopwatch
was started. The marks also show up in the browser's own developer tools.
*Here:* Eden's garden marks five moments as it opens, and `world.html` turns
them into steps. With `?timing=1` on the address it shows them in a corner
(AB#168, [a ruler for Eden's opening](eden-timing-readout.md)).

**Waiting versus working.** There are two different reasons something can be
slow. It can be *waiting* for things to arrive over the network, like a cook
waiting for the groceries to be delivered. Or the device can be *working* on
what has arrived, like the cooking itself. They need different fixes. Fewer,
nearer or smaller deliveries (caching, fetching ahead, packing files
together) shorten the waiting. A faster road does nothing for the cooking:
only less work, or a quicker cook, shortens that. Measure which one it is
before fixing anything.
*Here:* in Eden's readout, "scripts" is mostly waiting, while "build" and
"first picture" are the phone working. A test computer can fake a slow
network well, but not a slow phone, which is why the numbers that count come
from real phones.

**Packed and unpacked (compressed and decoded).** A sound file such as an MP3
is packed small for the journey, like a vacuum-packed duvet. Before a speaker
can play it, it must be unpacked into the full list of numbers the speaker
moves to, many thousands a second, and that takes up far more room: a Logos
sound is about 35 times bigger unpacked (about 0.4 MB instead of 11 KB).
Unpacking takes a moment, so it is worth doing before the sound is wanted.
*Here:* Logos unpacks a card's sounds as the card turns (AB#180).

**Least recently used (a small fridge).** When there isn't room to keep
everything ready, keep the things used most recently, and let the one untouched
longest go first. It's a small fridge: what you had yesterday stays at the
front; what you haven't touched in weeks goes back to the freezer, still there
but slower to get at.
*Here:* Logos keeps every sound it has downloaded (about 1.2 MB for all of
them) but only the 20 most recently used unpacked. An older one is unpacked
again from its download, in a few thousandths of a second, without fetching it
again.

## Networks and security

**Firewall.** A list at the door saying who may even knock. It works alongside
sign-in: the firewall decides who can reach the door, the badge decides who gets in.

**Region.** Which of the cloud provider's cities a piece of the system lives
in (East US 2 is Virginia, Central US is Iowa). Things in the same region talk
fastest, and some features only work within one region.
*Here:* the API and the database both live in Central US.

**Virtual network and subnet.** A private building in the cloud (the virtual
network, or VNet), divided into hallways (subnets). What's inside can talk
privately; the outside world can't wander in.
*Here:* `vnet-machina`, with one hallway, `func`, for the API.

**Service endpoint.** A pass that lets everyone in one hallway reach a
particular Azure service by a private route, so that service can say "I only
open the door to that hallway".
*Here:* the database admits only the API's hallway.

**Defence in depth.** Several independent locks instead of one, so a single
failure (a stolen badge, a mistaken rule) isn't enough to get in.
*Here:* to reach the saints, you must be inside our network *and* hold a badge
with a database account; the API's badge can only read.

**Content security policy (the guest list).** A list the site sends with each
page, naming the only places that page may load anything from: scripts,
pictures, sounds, frames. Anything else is refused by the browser itself, even
if someone manages to slip a line of their own into the page. Like a party
with a guest list at the door: being in the house isn't enough, your name has
to be on the list.
*Here:* every page's list is in `staticwebapp.config.json`. YouTube is on no
page's list but one: choir practice may load YouTube's player script and
show its videos in a frame, and a test fails if any other page could.

**Rules for one path (route headers).** A site can send the same rules with
every page, and then extra or different rules for one address and the pages
under it, like a building whose house rules apply everywhere except one room
with its own sign on the door. When both name the same rule, the room's sign
wins.
*Here:* `/choir*` has its own guest list (with YouTube on it), asks search
engines not to list it, and asks browsers to check for a newer copy each time.

**Certificate (the padlock).** A website's ID card, signed by an authority
browsers trust. The browser checks it before showing the padlock: it proves
you reached the real site, and it lets the two sides scramble everything sent
between them (HTTPS), so no one on the way can read or change it. Certificates
run out on purpose, so a stolen one is soon useless, and an expired one makes
browsers show a full-page warning instead of the site.
*Here:* Cloudflare renews the site's certificates by itself; the daily
live-site check makes sure it has, with two weeks to spare. There are two
trips, and each has its own check: your phone checks Cloudflare's card, and
Cloudflare checks Azure's ("Full (strict)"). The API is the one exception:
Azure has no card made out to `api.machinachristi.com`, so for the API alone
Cloudflare still encrypts the trip but doesn't ask for the name on the card.

**Bot protection.** A doorman who turns away visitors that look like
machines rather than people: too fast, too regular, or coming from a computer
centre instead of a home. It stops scrapers and floods, but it can't tell a
friendly robot from a hostile one.
*Here:* Cloudflare's Bot Fight Mode turns GitHub's test machines away, so the
deploy lets its own machine in by the back door for a minute, and the daily
live-site check runs from the builder's Mac instead of from GitHub.

**Role and least privilege.** A role is a named set of permissions, like a job
description: "may file cards, may not change the locks". Least privilege means
giving each person or program the smallest role that lets it do its job, so a
mistake or a break-in can only do small damage.
*Here:* you own the database server; the deploy robot may change tables and
data but not the server or its owner; the API may only read.

**Custom role.** A role written to fit one job exactly, when the ready-made
ones give too much, like a key cut for one door instead of a master key.
*Here:* "Machina Search Schema Writer" may change the search index's layout and
nothing else; the ready-made role could also read the keys and switch them back
on.

**Injection and XSS.** Tricking a program by slipping instructions in where it
expects plain words. In search, typing `-mary` must not mean "NOT mary". On a web
page, a result containing `<img onerror=…>` must not run as code (that's
*cross-site scripting*, XSS). The cure is the same: treat everything from
outside as plain text, never as instructions.
*Here:* only letters and digits reach the search engine, and results are drawn
as text.

**Default deny.** Start with every door shut and open only the ones you need,
rather than starting open and trying to remember what to shut.

**Fallback (graceful degradation).** A plan B that kicks in by itself when plan
A fails, so a visitor sees something slightly older or simpler, not an error.
Like candles in the drawer for a power cut.
*Here:* if the saints snapshot can't be read, the API answers from the bios
bundled with the site; if the database is asleep or broken, last week's
snapshot stays up. And Eden's new light steps aside by itself on a slow phone
or a computer without a graphics card, and the garden is drawn plainly.

**Master key.** One key that can start or change anything in an app. Handing
it out is only safe to someone who could already do all that, so it adds no
power. The deploy robot installs the app's code, so it could make the app do
anything anyway.
*Here:* the deploy used it to start the librarian right after a change, until
October 2026: now it leaves a note in a queue instead (below), and the robot
can't even read the key. Fewer keys in circulation is safer, even "harmless" ones.

**Queue (message queue).** A mailbox between two programs: one drops a note in,
the other picks it up when it's ready and does the job. The sender needs only
the right to post notes, not the power to run anything; and if the job fails,
the note goes back in the box to be tried again.
*Here:* after a database change, the deploy posts to the `saints-publish` queue,
and the API publishes the saints.

**Control plane and data plane.** Two different doors: one for managing a
service (create it, delete it, change its settings) and one for using what's
inside it (read or write the data). Holding a key to one doesn't open the
other: the owner of a library building still needs a reader's card to take out a
book. *Here:* you own the Cosmos DB account, but it refused to show you the
prayers; only the robot and the API hold data badges.

**Private container, and relaying.** Files no outsider may open directly; an
app that holds a badge fetches them and passes them on, like a librarian
fetching a book from the closed stacks. *Here:* the recordings, passed on by
`/api/audio`.

**SAS (shared access signature).** A ticket written into a link that lets
whoever holds the link open one file for a while. Handy, but anyone who gets the
link gets in, and a ticket signed with an account key works until it expires.
*Here:* not used. Storage keys are switched off (so key-signed tickets can't
even be made), and every machine uses its own managed identity instead.

**Synthetic-voice disclosure.** Saying plainly when a voice is computer-made, so
nobody mistakes it for a person. *Here:* a line under each prayer names the
voices as synthetic.

## Finding things

**Search index (inverted index).** A card catalogue made ahead of time: instead
of reading every book each time someone asks, you keep, for every word, a list
of the books it appears in, like the index at the back of a book. Asking "which
pages mention Agnes?" is then instant.
*Here:* Azure AI Search keeps one index, `site-v1`, of 184 cards: one per
saint's feast, prayer and page.

**Field.** One labelled box on a search card: the title, the Thai title, the
lines of the prayer, the saint's patronages. Each box can be searched in its own
way and count for more or less.

**Analyzer (word-cutter), token.** Before a card is filed, its text is cut into
words, made lowercase and tidied; each piece is a *token*. The same cutter runs
on what you type, so both sides match. Different languages need different
cutters.
*Here:* Thai, English, and names each get their own.

**Word breaking.** Finding where words end when nothing marks it. Thai is
written without spaces between words, so "ข้าแต่พระบิดาของข้าพเจ้า" has to be cut
by a cutter that knows Thai (ข้า | แต่ | พระ | บิดา | ของ | ข้าพเจ้า). Without one,
the whole line is a single "word" and nothing inside it can be found.

**Stemming vs lemmatization.** Two ways to match a word's family. *Stemming*
chops endings by rule (praying → "prai"); *lemmatization* looks the word up in a
dictionary (praying → pray, women → woman). The second is gentler.
*Here:* prose uses Microsoft's English lemmatizer, so "lawyers" finds "lawyer".

**Accent folding (ASCII folding).** Treating é like e, so "Therese" finds
"Thérèse" and "phra" finds "phrá" in the pronunciation guide.

**Prefix search.** Matching the start of a word, so results can appear as you
type: "agn" finds Agnes. Written `agn*`.

**Stop words.** Little words such as "of", "the" and "and" that some cutters
throw away because they're everywhere. Mixing fields that keep them with fields
that drop them can make a search fail, so our search drops them from the
question.

**Phrase search.** Asking for words in this exact order, side by side, in
quotes: `"พระแม่มารีย์"` (Holy Mother Mary) finds only the prayer that has that
exact run.

**Relevance (BM25).** How a search engine decides which match comes first. A word
that is rare across all cards, appearing in a short field, counts for more than
a common word in a long bio. BM25 is the standard recipe for that score.

**Scoring profile.** Our own adjustment on top: a match in a title counts five
times a match in a bio. *Here:* `titles-first`.

**Synonym map.** A list of words to treat as the same: "st" and "saint", "ghost"
and "spirit". Longer names for a thing ("Ave Maria" for the Hail Mary) work
better stored on the card itself, as its other names (`aka`).

**Fuzzy search.** Forgiving a typo by allowing a word to be a letter or two off
(the *edit distance*): `fransis~1` finds Francis.
*Here:* tried only when the strict search finds nothing.

**Indexer, and push vs pull.** An *indexer* is a robot that reads your data and
fills the index. *Pull*: the search service fetches the data itself (Azure's
built-in indexers). *Push*: your own code reads the data and hands the cards
over.
*Here:* push. On the free plan Azure's indexers would need keys, and we use
none, so our API, which already has the badges, does the indexer's job.

**Highlighting.** Showing which words matched, in bold or colour. The search
service marks them; the page draws the marks.

**Versioned rebuild.** When a change can't be made to something in place, build
the new one next to the old one under a new name (`site-v2` beside `site-v1`),
switch over, then remove the old: blue-green, for an index.

**Debounce.** Waiting for a pause before acting, like a lift that waits for the
last person before closing its doors. The search page asks only after you stop
typing for 0.3 seconds, rather than once for every letter.

**Last tap wins (cancelling stale work).** When an answer takes a while, the
person may ask for something else before it comes. Each request takes a
numbered ticket, like the "now serving" sign at a deli counter; when a slow
answer finally arrives, it is used only if its ticket is still the newest.
Otherwise an old answer could arrive late and trample the new one.
*Here:* a Logos tap while its sound is still on the way waits for it, unless
another tap comes first; then only the newest is played (AB#180).

**Link to a place in a page (anchor).** A web address can end with `#` and a
name, which opens the page at that spot instead of at the top, like a ribbon
bookmark in a book.
*Here:* `prayer.html?p=mass#part-lamb-of-god` opens The Mass at the Lamb of
God, and the numbered list at the top of that page is made of these links.
Normally each tap on one adds a step to the **browser history**, so Back
would only scroll up the page; the Mass's list now jumps without adding a
step, so Back still leaves the page (AB#176).

**404 (page not found).** The number a website answers with when there is
nothing at an address: a mistyped link, or a page that was never there. The
site still sends *some* page back, and it can be its own: a signpost in the
site's colours with a way home, instead of the host's plain grey notice.
*Here:* any missing address on machinachristi.com shows `404.html`, "Not
here", with the front door and the three gates (a rule in
`staticwebapp.config.json`, AB#176). Before, it was Azure's page, with no way
back.

**Link preview (Open Graph tags).** The little card a chat app shows when you
paste a link: a picture, a title, a line of description. The app fetches the
page and reads a few labelled lines at the top of it, like reading the label
on a jar without opening it. It never runs the page's code, so whatever the
card says has to be written into the page itself.
*Here:* every page carries these lines (`og:title`, `og:image`…). Each prayer
now has its own page with its own card picture, and the rest of the site shows
the gold sprig with the name; Eden's pages keep the garden.

**Search engine crawler, sitemap and robots.txt.** A crawler is the search
engine's robot reader, walking from page to page to learn what's there. Two
small files greet it at the door. `robots.txt` is the sign on the gate saying
where it may and may not go. `sitemap.xml` is the visitors' map listing every
room worth seeing, so none is missed.
*Here:* `robots.txt` already says "everything is welcome", so it needed no
change; the sitemap now names all 14 prayers' pages (November 2026, AB#147).

**Orphan page (a room with no door).** A page no link points to. It exists
and works, but only someone who already knows its address can find it, like a
room whose doorway has been plastered over. Search engines may still list it
from the sitemap, which makes it worse: a visitor arrives there and can't find
the rest of the house. Reorganizing a site's menus is the usual way pages get
orphaned, by accident.
*Here:* `tests/site-map.spec.js` walks from the front door, following every
link, and fails if any page in the sitemap is never reached (AB#172).

**Unlisted page (noindex).** A page that works for anyone who has its
address, but that the site doesn't point to and asks search engines not to
list: no link from any menu, no line in the sitemap, and a note in the page
(and in its rules) saying `noindex`. Like an unlisted phone number: not
secret, just not in the book. It is not a lock; anyone given the address can
open it.
*Here:* choir practice began unlisted. Now that it sits on Build's Projects
card it is no longer hidden from visitors, but it still asks search engines
not to list it and stays out of the sitemap, until it is ready to share
widely. A test fails if any page but Build links to it.

**Canonical address.** When the same page can be reached by more than one
address, the page says which one is its real name, so a search engine files
it once rather than as several look-alikes. Like a person who answers to a
nickname but signs forms with one full name.
*Here:* each prayer's page names `machinachristi.com/pray/<prayer>.html`
as its own.

## Learning and remembering

**Spaced repetition (the box system).** Reviewing what you're about to forget,
not what you already know. Picture five boxes of flash cards: a card you know
moves up a box and waits longer before it comes back (a day, three days, a
week, two weeks); a card you miss goes back to the first box and comes back
today. This version is the Leitner system, described by the German writer
Sebastian Leitner in the 1970s, with real cardboard boxes.
*Here:* Logos's first card trainer used it; its Practice tab now goes through
the deck in up to four rounds instead.

**Browser storage (localStorage).** A small notebook each website may keep
inside your browser. It's private to that site, that browser and that device,
and nothing in it is sent anywhere unless the page sends it. It isn't a safe:
private browsing, clearing site data, or (in Safari) a week without visiting
can wipe it.
*Here:* your Know it / Revisit marks on Logos's Practice tab, and the day you
began a novena, so that the page opens on the right day when you come back.

**State in the address (the ticket in your hand).** A website often needs to
know where you are up to. It can write that down in its own books, which
means an account. Or it can put it in the link itself, like a cloakroom
ticket: you carry the number, and the cloakroom keeps no list of names.
Everything after the "?" in a web address is that kind of ticket.
*Here:* a novena's link ends `?to=st-joseph&from=2027-03-10`. From that alone
the page counts which of the nine days it is (AB#203). It works even where a
browser isn't allowed to remember anything.

**A file, not a database.** Not everything needs a database. A database earns
its keep when information changes often, is shared, or needs searching; a small
list that changes only when you edit it can simply be a file delivered with the
pages.
*Here:* Logos's 44 consonants and 32 vowels are one file, `logos/thai.json`.

**Romanization.** Writing one language's sounds in another's letters, so a
learner can read them before learning the script. There are many systems; what
matters is using one consistently.
*Here:* Pray uses kh/ph/th for breathy sounds; Logos follows a Thai learner's
workbook and my phone guide (g/k, bp/dt, a tone mark over the vowel, hyphens
between syllables).

**Tone and pitch.** Pitch is how high or low a voice is at each moment;
drawn over time, it makes a line. In a tonal language like Thai, the shape of
that line is part of the word: the same syllable said level, low, falling, high
or rising means different things.

**Declination.** Pitch drifts down toward the end of anything said, in every
language, as the breath runs out. A program judging tones has to allow for it,
or every last syllable sounds "falling".
*Here:* the first tone check in the Logos lab forgot this and flagged nearly
every card. Comparing each syllable with the same voice's own five tones
quietened it, but hid a bigger problem: those five were themselves off. The
later tone check compared with the published shapes instead.

**Second opinion (a cross-check).** Checking one machine's work with another,
independent one before trusting it, especially where you can't judge yourself.
Where both agree, you can be fairly confident; where they disagree, look
closer.
*Here:* Azure's Thai speech recognition listened to every Logos sound. The
three names it heard wrongly now have spellings the voice can't misread.

**Speech-to-text (speech recognition).** A computer listening and writing
down what it hears. Think of a careful stranger: it knows common words very
well and rare ones badly, so it may "hear" a familiar word in place of an
unfamiliar one, the way you might hear a song lyric wrong.
*Here:* in the Pray voice check it wrote โดยเฉพาะ ("especially") for the rare
เดชะ, while the voice was fine.

**Pronunciation assessment.** Speech-to-text that is told what *should* be
said. It scores each word and sound against native speakers (0 to 100) and
reports words missing ("omitted"), added, or said wrong. It needs the text cut
into words first (see word breaking), and it trips over words it doesn't
know. Azure's version doesn't grade Thai tones.
*Here:* the second check on every Pray line; with spaces between the words,
most of its alarms went away.

**Measuring a voice (length, pitch, vowel sound).** A recording is just a long
list of numbers, and a small program can read three things from it: how long
a sound lasts (where it gets loud and where it goes quiet), its pitch at each
moment (how often the sound wave repeats), and which vowel it is (the shape of
its loud and quiet frequencies, like a fingerprint of the mouth's shape). No
listening service is needed, and it judges things a scorer can't, such as
whether a short vowel is really short.
*Here:* every Logos vowel was measured on this Mac: each short one is shorter
than its long twin, and sounds closest to it.

**Averaging over a window (a click is not a voice).** One number out of
thousands can be a fluke: a faint click, a crackle. Judging by the average over
a short stretch (a *window*, say a hundredth of a second) ignores a blip that
lasts an instant and still catches anything that lasts, the way you judge a
room's noise by listening for a moment, not by one dropped pin.
*Here:* most Logos recordings carry a faint click a tenth of a second before
the voice. Looking for "the first loud moment" found the click; looking for
"the first loud hundredth of a second" finds the voice (AB#180).

**Calibration (testing the tester).** Before you trust a measuring tool, try it
on something whose answer you already know, the way you'd check a kitchen scale
with a bag of sugar that says 1 kg. If the tool gets the known thing wrong, the
tool is what needs fixing.
*Here:* the Logos tone checker first measured a native speaker saying the five
tones. It got two wrong, both its own fault; fixed, it passed all ten, and only
then judged the computer voice (which failed, so the tones were left off).

**Normalizing (comparing voices fairly).** A child's voice sits higher than a
man's, so comparing them in raw numbers (hertz, vibrations a second) says
nothing about the *shape* of what they said. Instead, each voice is measured
against its own middle and its own range: pitch in semitones (the steps of a
piano keyboard, which sound the same size at any height), then split into five
levels from the voice's lowest to its highest, the scale the linguist Chao
Yuen Ren drew up in 1930 for writing tones as numbers (Thai mid is 33).
*Here:* the Logos tone check put a native speaker, the published shapes and
the computer voice on the same five-level scale.

**Homophone.** Words that sound the same but are spelled differently: "there"
and "their" in English, กาล and การ (both *gaan*) in Thai. A listening machine
may write either, and that is not a pronunciation mistake.

**Respelling (for a computer voice).** Writing a word the way it sounds, for
the voice only, when the voice misreads the real spelling: ประกาศก
("prophets") becomes ประกา สก, so it isn't read as ประกาศ ("announce"). The
page still shows the real spelling.
*Here:* Logos's `say`, and the `say` list in `pray/prayers.json`'s audio
settings.

**A control (in a test).** The "nothing changed" version you test next to
your change. If the control still goes wrong and your version doesn't, your
change is what fixed it. And change one thing at a time, or you won't know
which change did it.
*Here:* every respelling trial also recorded the line as written. The first
round changed the sound *and* the word-cutting at once, and gave one wrong
answer (ปฐมกาล); spacing every syllable fixed the test.

**Unicode normalization (NFC).** The same accented letter can be stored two
ways in a computer: as one character, or as a letter plus a separate accent.
They look identical but don't match when compared. NFC is the agreed "one
character where possible" form, so stored text always compares cleanly.
*Here:* a test checks every Logos card's Thai and romanization are stored in
NFC.

## Drawing a world

**Scene.** The box of everything a 3D program draws: the ground, the trees,
the sky, the lights, the people. Each frame, the computer looks at the scene
from the camera and paints what it sees. Two scenes are like two floors of a
house: you can only be on one at a time, and nobody lights the other.
*Here:* Eden is one scene and heaven another; only the one Adam is in is drawn.

**Draw call.** One "paint this" instruction from the program to the graphics
chip, and the main cost of a frame on a phone. A thousand identical things
drawn one by one are a thousand draw calls; drawn together as one batch
(*instancing*), they're one. *Here:* Eden's budget is under 200 draw calls,
and all 194 saint figures in heaven are a single one.

**Shader (and why the first picture is slow).** A small program that runs on
the graphics chip itself and decides the colour of each point on the screen:
how grass catches the light, how water shimmers. The chip can't read it as
written. The phone must first translate (compile) each one into the chip's
own language, which happens the first time it is needed. So the first picture
of a 3D scene takes much longer than every picture after it, like a
translator reading a play before the first performance.
*Here:* Eden has about 38 of them. It draws one hidden "warm-up" picture
behind the veil so the translating is done before you see anything, and the
readout's "first picture" step is mostly that.

**In the background, or in the way (blocking).** Some work can go on beside
everything else, like bread in the oven while you lay the table. Other work
makes everything wait until it is done, like standing at the oven door with
your arms folded. Programmers call the second kind *blocking*. Often it is the
very same work, asked for in a different way: "make this, and tell me when it
is ready" instead of "make this, and I'll stand here". A moving picture has
only about 16 thousandths of a second for each frame, so even a short wait
shows as a stumble.
*Here:* Eden used to stand and wait for some of its shaders as Adam took his
first steps, and he stumbled eleven times in seven seconds. Since AB#199 they
are made in the background, and each is used only once it is ready.
Since AB#212 so are the fifty its first picture needs, and heaven's, and the
Workshop's: all asked for together, and then drawn.

**Pointer events (touch input).** How a web page learns about fingers: the
browser reports "a finger came down here", "it moved to there", "it lifted".
The page's own code decides what that means. This is separate from drawing,
so the look of a game and the feel of steering it are two different jobs.
*Here:* in Eden's new controls a finger that comes down low on the screen is
a thumb stick for Adam's feet, and one that comes down higher turns the view.

**Touch target.** The area that counts as "you tapped this". A fingertip is
about 9 mm wide and hides what it touches, so the target should be at least
that big even when the thing drawn is smaller.
*Here:* a tap within 44 pixels of a far-off lamb walks Adam to the lamb.

**Camera and field of view.** A 3D world is drawn as a pretend camera would
see it: from where it stands, pointing where it points. Its *field of view*
is how much fits in the picture, as an angle: a wide angle sees more but
makes each thing smaller, and stretches what's at the edges.
*Here:* Eden's camera stands 10.5 m behind Adam and sees 72° from top to
bottom on an upright phone, so he is a small figure in a large place.

**Aspect ratio.** How wide a screen is compared to how tall: an upright phone
is about 0.46 (much taller than wide), a laptop about 1.6. Anything drawn to
fill a screen has to take it into account, or it looks squashed or stretched.
*Here:* Eden's camera picks its field of view from the screen's aspect ratio,
and picks again when a phone is turned on its side.

**Merged mesh.** Many small shapes melted into one before the program
starts, so the graphics chip paints them with one draw call, like baking
forty biscuits as one tray. The price: they can no longer move separately.
*Here:* the new Tree of Life is about 80 tubes and squashed balls, merged
into two meshes (wood and crown).

**Procedural and seeded random.** *Procedural* means made by a recipe in
code, not drawn by hand. A *seeded* random source gives the same "random"
numbers every time it starts from the same seed, so a recipe that uses it
makes the same thing for everyone.
*Here:* the Tree of Life's boughs, and the whole garden's planting, are grown
this way: every visitor sees the same Eden.

**Single source of truth.** Keeping each fact in exactly one place, and
having everything that needs it read it from there, like one master clock.
*Here:* `lifetree.js` says how tall the Tree of Life is and where its
perches, nest and fruits are; the birds, the shadow and the flock read it.

**Observer (watching without touching), and loose coupling.** One part of a
program keeping an eye on others without those others knowing, like a doorman
who writes down who comes in. Parts that can be changed or taken away without
upsetting each other are *loosely coupled*; parts that break whenever a
neighbour moves are *tightly coupled*, like books leaning on each other.
*Here:* Eden's list of what Adam can do (AB#187) notices fifteen different
things by looking at tallies the garden already kept. None of the fifteen had
to change.

**Built from parts (composition).** Making something bigger by naming the
smaller things it is made of, instead of copying them in, like a playlist that
lists songs rather than holding copies of them. Fix a song and every playlist
with it plays the fixed one. Before it is shown, the list is *expanded*: each
name is swapped for the real thing. Expanding twice changes nothing the second
time (programmers call that *idempotent*), so it is safe wherever it runs.
*Here:* The Mass in `pray/prayers.json` names its six parts. The publisher and
the Pray pages each expand it, and a test checks they get the same 53 lines.

**Render target (off-screen picture).** A picture the graphics chip paints
into its own memory instead of straight onto the screen, like a painter
working on a sheet at the back of the studio before hanging it. Once it's
there, the program can work on the whole picture before anyone sees it.
*Here:* with the light pass on, the garden is first painted off screen, in
extra-fine colour that can hold light brighter than white.

**Post-processing.** Changing a finished picture as a whole after it has been
drawn, the way a photo is developed and graded after it's taken: haze,
glow, colour, darkened corners. It costs a few extra paint orders per frame,
however much is in the picture.
*Here:* `lightpass.js` takes the off-screen garden and adds the air, the
sun's beams, the glow and the colour of the hour, in five short steps.

**Bloom.** Light spilling softly round anything very bright, the way a lamp
seems to glow into the air in a photo or to tired eyes. It's made by picking
out the brightest parts of the picture, blurring them, and laying them back
on top.
*Here:* the Tree of Life's gold, its twelve fruits, the lamps and the stars.

**Tone mapping.** Squeezing a picture whose lights are far brighter than a
screen can show into the screen's range, without the bright parts turning
into flat white patches, like a photographer choosing how to print a sunset.
*Here:* the garden uses ACES, a curve borrowed from film, and the whole
picture's colour then follows the hour: clear by day, gold at evening, blue
and silver by night.

**Lazy loading.** Doing the work only when it's first needed, not up front,
like a theatre setting up the second stage only once the audience heads for
it. People who never go there never pay for it.
*Here:* heaven is built in the background when Adam first comes near the
ladder.

**Same-origin request.** A page asking its own website for one of its own
files. Browsers trust these more than requests to other sites, and the site's
security rules (CSP) allow them.
*Here:* heaven reads the saints from `/ordo/saints.json` and the calendar,
the same files the Ordo page uses.

**State machine.** A short list of states something can be in, and the moves
allowed between them, like a lift: stopped at a floor, going up, or going
down, never half of two. Writing it this way makes it hard for anything to be
left half-done.
*Here:* the journey between the realms: in Eden, climbing, under the veil,
arriving, in heaven, leaving, climbing down, stepping off. And each Logos
practice card: new, revisit in round 1 to 4, or known.

**Fail-safe.** Designing something so that when it breaks, it breaks into a
safe state, like a lift whose brakes close when the power goes. It's different
from a fallback, which swaps in a plan B; a fail-safe makes sure the failure
itself can't do harm.
*Here:* if anything in heaven goes wrong, Adam stays in, or is brought back
to, the garden, and the world carries on.

**The drawing loop, and pausing it.** A 3D world is not a picture but a
habit: sixty times a second the program moves everything a little and paints
it again. Stop the habit and the world freezes exactly as it is, costing
nothing, like a film paused on one frame; start it again and it carries on
from that frame. Nothing has to be loaded again, because nothing was thrown
away.
*Here:* while the Camino game is open over the garden, the garden's loop is
stopped and its sound is put to rest, so the phone spends its strength on
the game alone. When Adam comes back, the loop starts again and he is
standing where he stood.

## Other people's work

**Copyright and credit.** Words someone wrote belong to them, the way a
photograph belongs to whoever took it. When the site uses words that belong to
someone, it says whose they are, like the name printed under a photo in a
newspaper. That line is the credit.
*Here:* every prayer page names where its Thai and its English come from. The
English of the prayers said at Mass comes from the Church's English Missal of
2010, and its credit line is at the foot of those pages and under search
results that show them.

**Public domain.** Words so old, or so freely given, that they belong to
everyone, like a folk song.
*Here:* the traditional English of the older prayers, such as the Our Father
and the Hail Mary.

**Embedding (someone else's player in your page).** Showing a video that
lives on another site through a frame in your own page, so it plays there
without the visitor leaving. The video, its player and any adverts still come
from the other site; your page only cuts the window.
*Here:* choir practice shows YouTube's player. It uses YouTube's
privacy-enhanced address (`youtube-nocookie.com`), which keeps no record of
the visitor until a video is played.

**Load on tap (a poster in the player's place).** Showing a simple button
where an embedded player will go, and fetching the real player only when the
button is tapped. Nothing is asked of the other site until then, and the page
opens faster. Like a cinema poster in the lobby: the film only runs once you
go in.
*Here:* every video on choir practice is a "Play the video" button until it
is tapped.

**oEmbed (asking a site about a link).** A public way to ask a site such as
YouTube "what is at this link?" and get back its title and who posted it,
without opening the page. If the answer is "not found", the link is broken
or private.
*Here:* `scripts/check-choir-videos.mjs` asks this about every video on choir
practice before a week's songs go up, and prints each title so a wrong video
stands out (the Holy that turned out to be the Gloria was found this way).

**Package (dependency).** Code other people wrote and share, which we use and
don't write again ourselves. Packages use packages in turn, like flat-pack
furniture that comes with its own screws: we chose six for the API, and about
a hundred came along inside them. A *lock file* writes down the exact version
of every one, so each computer builds the same thing.
*Here:* `functions/package.json` names the ones we chose, and
`functions/package-lock.json` lists them all.

**Version numbers (major, minor, patch).** In 12.8.10 the last number goes up
for a repair, the middle one for an addition, and the first when something may
work differently than before. So a change in the first number means: read what
changed, and try it, before you trust it.
*Here:* when the database connector went from 11 to 12 (AB#214), it stopped
making its own copy of our settings. We use the same settings again when we
retry, so a test now checks that this still works.

## Making changes safely

**Branch.** A photocopy of the whole project you can scribble on while the real
one stays untouched. Nothing you do there reaches the live site until it's merged.

**Worktree (a second desk).** A second folder holding the same project on
another branch, so two pieces of work can lie open at once without disturbing
each other, like a second desk with its own papers. Both desks share one
history, so finished work from either is merged the usual way.
*Here:* each morning the live-site check sets up a fresh desk holding main
(what is live) and runs from there, whatever branch the usual folder is on.

**Feature flag.** A switch in the code that turns a new piece of work on or
off without removing it. The new work can be merged and live on the site but
stay off for visitors until it has been tried. Like wiring a new light into
the house and leaving the switch off until you like the bulb.
*Here:* Eden's new phone controls were first only on with `?controls=new` in
the address. After a try on a real phone the switch was flipped: now the old
controls are the ones behind a flag (`?controls=old`).

**Pull request (PR).** Asking to fold the scribbled copy back into the real one.
It's where the changes are reviewed and the automatic checks run first.

**Test.** An exam with known answers that the computer marks every time the
code changes. If someone breaks something later, a test fails and says where.
A good test is one you've seen fail when the code is wrong.
*Here:* the season formula is checked against an independent calendar for
every day of 2026 and 2027.

**Regression test (keeping a fixed bug fixed).** A *regression* is a step
backwards: something that worked, or was fixed, going wrong again. A regression
test is written for a bug someone has actually seen, so it can't quietly come
back. The order matters: write the test first, watch it fail on the broken
version, then fix the code and watch it pass. A smoke alarm you've heard go off
is one you can trust.
*Here:* the Workshop's card test opens all 33 cards on four phone sizes and taps
each tier light while the last card is still open. Before the fix it failed on
every size; after it, it passes (November 2026, AB#177).

**Mutation testing (breaking it on purpose).** Checking the tests themselves:
break the code in a small, deliberate way (leave out one step, change one
number) and see whether a test notices. A test that still passes against
broken code is a smoke alarm with no battery.
*Here:* the new Logos sound tests were tried against four broken versions (a
card that doesn't fetch its sounds, the click-finding start, Listen & pick not
picking ahead, no memory limit); each was caught (AB#180).

**Core tests vs feature tests.** Two kinds of exam. A *core* test checks what
must stay true however much the project changes ("the page loads", "nothing
crashes", "it fits on a phone"), like a building inspector's safety rules.
A *feature* test checks one particular thing someone once built ("there's a
gate in the east"), like a photo of how a room was decorated. If a redesign is
on purpose, the photo should be retaken; the safety rules never bend. Keeping
them in separate files means you can let someone change one kind without
letting them touch the other.
*Here:* Eden's tests are split into `tests/world-core.spec.js` (locked: the
weekly AI run may never edit it) and `tests/world-features.spec.js` (the run may
add tests for new things, and update or retire a feature's test only when it
deliberately reshaped that feature, explaining each change in its PR).

**CI (continuous integration).** A robot that runs all the tests on every pull
request, so nothing gets merged on trust alone.
*Here:* GitHub Actions — the "Smoke Test" and "Azure Platform" checks.

**Workflow.** The robot's recipe: a file listing the steps to run and when
("on every pull request: install the test tools, run the tests; on a merge to
main: deploy"). GitHub provides the robot, but it does only what our recipes
say, and the recipes are code like any other, changed through pull requests.
*Here:* the files in `.github/workflows/`, one for the website and one for the
API and Azure.

**Runner.** The computer a workflow runs on: a fresh, empty machine GitHub
lends for the length of the run and wipes afterwards, like a kitchen hired by
the hour. Starting clean every time means a test can't pass just because of
something left over on someone's laptop.
*Here:* a new Linux machine for every check you see on a pull request.

**Running tests side by side (workers).** To finish sooner, the test robot
splits the exams between a few helpers ("workers") who sit them at the same
time, like two cashiers instead of one queue. That's only safe when the exams
don't share anything scarce. Two helpers both needing the one oven makes each
dish late, and a test with a time limit then fails, even though nothing is
broken. A test that passes or fails depending on luck like this is called
*flaky*, and the fix is to find what's being shared, not to keep pressing
"run again".
*Here:* CI's runner has two workers and draws the Eden garden without a
graphics chip, so two gardens at once each ran at half speed and the "rain
arrives" check ran out of time. The Eden feature tests now wait for the core
tests to finish, while the rest of the site's tests keep the second worker
busy (`projects` in `tests/playwright.config.js`).

**Time limit (timeout).** How long a test may take before the robot stops it
and calls it failed, so that a stuck test can't hold everyone up for ever, like
an exam that ends when the bell goes. Limits can sit one inside another, and
the shortest one wins: an hour allowed for one question means nothing if the
whole exam ends in forty-five minutes. When the bell stops a test, whatever it
saw last is reported as if it were the answer, so look for "timeout" before
believing the number.
*Here:* one Eden test let Adam walk for 60 seconds but was itself stopped at 45.
On slow test computers it ended seven pictures into his walk and seemed to say
he was stuck (AB#197).

**Required check.** A check GitHub must see pass before it lets a pull request
merge, like a signature a bank needs before releasing money. Other checks still
run and report, but don't block on their own.
*Here:* "Smoke Test" (the browser tests) and "World Diff Guard" (Eden's update
rules: which files the weekly AI run may change, no network or hidden code, and
any borrowed three.js add-on must match the official copy byte for byte) are
required for `main`; the Azure preview isn't, so it's read before
asking to merge.

**Stand-in (mock).** A pretend version of something a test can't use for real
(a voice, a server, a sign-in), which behaves the way the test tells it to.
It lets a test try situations that are hard to cause on purpose.
*Here:* the Pray tests use a pretend voice, because the test computer has no
speakers; it can even skip announcing a line, to imitate an iPhone glitch.

**Fake clock.** In a test, a stand-in for time itself that the test moves by
hand ("now it's 4.2 seconds in"), so anything time-based can be checked at exact
moments without waiting. *Here:* the Pray tests swap the audio player for one
whose clock the test controls. The choir practice tests set the phone's
calendar to a Tuesday in Advent, a Friday or a Sunday, and check which Sunday
the page opens on and how it shares out the week.

**Setup step (a "pre" script).** A chore that has to happen before a job can
start, written down so it's never forgotten, like a dishwasher that always
rinses before it washes. npm, the tool that runs the API's recipes, has a
rule: a recipe called `pretest` runs by itself just before the one called
`test`. The catch is that it only happens if you start the job through that
recipe; start the dishwasher by its back panel and the rinse is skipped.
*Here:* `npm test` first runs `npm run copy-data`, which copies the Ordo
calendars into the API's folder. Running `node --test` by hand skips that.

**Made, not kept (generated files).** Some files in a project are written by
hand and saved in its history; others are *made* from those by a script, every
time, and deliberately left out of the history (listed in `.gitignore`), like
photocopies made fresh from an original instead of filed beside it. Only the
original can then drift out of date, never the copy. But a brand-new folder
(a fresh worktree) has no copies until the script runs.
*Here:* the API's `functions/src/data/` is a copy of `ordo/`'s calendar files.
It ships with the live API; a fresh checkout doesn't have it yet, so the API
then reads `ordo/` itself (`functions/src/lib/data-dir.js`).

**Change one thing at a time (finding the real cause).** When something
breaks, the first difference you notice isn't always the reason. Two things
that change together can look like cause and effect: the rooster crows and the
sun rises. The way to tell is to change just one thing and watch whether the
breakage follows it, like swapping one bulb at a time to find the dead one in
a string of lights.
*Here:* five API tests failed on a Mac with a newer Node (26) than the test
robot's (24), so Node looked guilty. Keeping Node 26 and changing only whether
the calendar copy was there showed the copy was the cause (AB#175).

**Blue-green deployment.** Replacing a live system by building the new one
next to the old, switching visitors over, and only then removing the old one,
like moving house by living in both for a day. There's never a moment without
a working system, and if the new one misbehaves you switch back.
*Here:* how the API moved from East US 2 to Central US.

**Expand, then contract.** Changing something people rely on in two separate
steps: first *expand* (add the new way alongside the old, and check it works),
then *contract* (take the old way away). It's building the new road before
closing the old one, so nobody is ever stranded. Each step is small and can be
checked on its own, and if the second goes wrong the first still stands. It's
the everyday cousin of blue-green deployment, used for links, data and
settings as well as whole systems.
*Here:* the three-gate front door. Step 1 gave Ordo, Camino and Logos their new
doors (the Pray room and the Build page); step 2 removes their old gates
(AB#172).

**Dead code.** Code still in a file that nothing uses any more: a colour no
part of the page wears, a rule for a piece that's gone. It does no harm on the
day, but it misleads the next reader, who has to wonder whether it matters,
like a key on the ring whose door was bricked up years ago. So it's removed in
the same change that makes it dead, while everyone still remembers why.
*Here:* when the About, Ordo and Logos gates left the front door, their three
colours and style rules went with them (AB#172).

**Deploy.** Putting the new version where the public can reach it — moving the
finished dish from the kitchen to the table.
*Here:* merging a PR into `main` makes GitHub Actions deploy it automatically.

**Preview site (staging).** A private copy of the website built from a pull
request, at its own web address, so a change can be tried on a real phone
before anyone else sees it: a dress rehearsal before opening night. Merging
the pull request is what puts it on the real stage.
*Here:* every pull request gets one from Azure Static Web Apps; a robot
comments its address on the PR ("Your stage site is ready").

**Development version and stable version (the test kitchen and the menu).**
A service that other programs use often offers two addresses: a stable one
that promises not to change under you, and a development one where new things
are tried first. The test kitchen has the newest dishes, and tomorrow they may
have different names. Depend on it only for what you check each time.
*Here:* the Ordo's calendars come from a calendar service's development
address, which has the more accurate facts. When it renamed many feasts, the
site began taking the names from the stable address (AB#140).

**Redirect (301).** A forwarding address for a page that has moved or been
retired. Someone who visits the old address is sent on to the new one
automatically, the way the post office forwards letters after you move. The
number 301 means "moved for good", so browsers and search engines update their
records instead of asking again.
*Here:* the old Logos card trainer, `cards.html`, now forwards to `logos.html`
(a rule in `staticwebapp.config.json`).

**Telemetry.** The server keeping a log of what happened — how many questions,
how fast, anything that failed — like a shop's till roll. You read it to learn
how things are really going rather than guessing.
*Here:* Azure Application Insights, read with saved queries.

**Spike (a throwaway experiment).** A quick, disposable trial of the risky part
before building the real thing, like a test patch of paint before doing the
whole wall. Whatever it teaches goes into the plan; the trial is thrown away.
*Here:* the network test (Phase 2), the sound test (Phase 4) and the search lab
(Phase 5), which caught that a broad role could change search indexes even
though the documentation said it couldn't.

**Look test.** A spike for how something *looks*: a quick, throwaway render of
a design idea at the real size of a real screen, put next to what's there
today, so it's judged by eye in real pixels, not from a sketch or a
description. Like holding a fabric sample against the sofa before buying the
roll. Measurements go with it, so "too small" or "brighter" become numbers.
*Here:* the homepage's 3D gate rooms (AB#115). Three were tried; none was
built, and the three touches people liked came to today's page as CSS. For
Cantate, the choir practice page (AB#184), three layouts were shot on a
phone-sized screen in light and dark, playing a video and just opened; the
owner picked tabs with a metronome bar. For the Gospel button (AB#193), three rounds
(five ideas, then six built on the dawn, then six in daylight) were filmed
arriving and being tapped; the owner chose a white face in a gold edge with
a light walking round it.

**Verification (check the result, not the report).** "Succeeded" means the
steps ran, not that the outcome is right. After a change, look at the thing
itself: is the role really there, does the live search really find Agnes?

**Monitoring (checking the live thing).** A test asks "did my change break
anything?" and runs when something changes. Monitoring asks "is it working
right now?" and runs on a clock, whether or not anything changed, like a
caretaker's morning walk round a building nobody has touched. Things do break
on their own: a service the site relies on goes down, a certificate runs out,
a cache keeps a bad copy. A healthy project needs both.
*Here:* the daily live-site check (`tests/live/`), run each morning by a
scheduled task on the Mac, which adds an Issue to the board when something is
really broken.

**Flaky test.** A test that sometimes fails without anything being wrong, often
because it checks something timed on a slow, busy machine. Run once more to
tell a flake from a real fault; then fix the test, because a test that cries
wolf stops being believed. Automatic retries can hide one: the run shows green
even though the first try failed, so read the log, not just the tick.
*Here:* one of Eden's water checks gave the ripples 5 real seconds to fade, but
they fade on the garden's own clock, which slows down on GitHub's small test
machines; CI's second try passed often enough to hide it. The check now reads
the garden's clock and waits until 2 garden seconds have passed, however long
that takes in real time (AB#95).

**Name collision.** Two different things given the same name, so an
instruction meant for one also lands on the other, like two people called Sam
in one office: shout "Sam, your coffee!" and both look up. On a web page, the
style rules are shared by the whole page, so a rule written for one name
reaches everything with that name. Unique, specific names prevent it.
*Here:* Logos's "‹ home" link and the back of every card were both called
`back`, so turned cards borrowed the link's spacing and left a dark strip
under them. The link is now called `home`.

**Old and new side by side (version skew).** A site in two halves, the pages
and the API, is updated in two steps, so for a few minutes new pages can talk
to an old API. It's like a shop that has put up new price labels before the
till knows the new prices. Each half is built to cope with the other being a
step behind.
*Here:* an API from before The Mass says nothing about which prayers have a
card on the Pray list, so the list goes by the site's own copy and Lamb of God
never appears there as a card.

**Generated file.** A file a program wrote from a smaller file of rules, the
way a printed timetable is produced from the railway's rules instead of being
typed out train by train. People check and edit the rules; the program redoes
the big file whenever they change. A test can rerun the program and compare,
so nobody quietly edits the big file by hand.
*Here:* `ordo/gospel-2026.json` names the Gospel for all 365 days. It is made
by `scripts/build-gospel-table.mjs` from the year's calendar and one file of
rules, and a test fails if the two ever disagree (AB#152). The 14 prayers'
own pages, `pray/<prayer>.html`, are made the same way from `prayer.html` by
`scripts/build-prayer-pages.mjs` (AB#147).

**Boundary case (edge case).** A mistake that only shows at the edge of a
rule: the last day of a month, the first item in a list, the moment one season
turns into the next. Like a shop sign saying "closed from the 24th" that
forgets to say which month. Most days pass; the edge fails, so edges get tests
of their own.
*Here:* "from the 17th, use the special December Gospels" looked only at the
day of the month, so 29 November 2027 got a Christmas-week reading. Comparing
with a printed calendar found it, and a test now names that date.

**Progressive disclosure (show a little, open for more).** Show the few
things most people need first, and keep the rest one tap away, folded,
instead of laying everything out at once. A restaurant menu does this:
dishes by course, with the full list of ingredients only if you ask the
waiter. Nothing is taken away; the page just stops shouting it all at once.
Tabs, folds that open in place (a `<details>` element, which the browser
knows how to open and close by itself), and "more" buttons are its usual
tools.
*Here:* Cantate (AB#184) was one page 13 phone screens long. Now it has
four tabs; each song is one line until it's tapped; the Sunday's open
questions wait behind one "2 to confirm" button (AB#186); and "My notes"
opens only when tapped, or at once when a note is already there.

**Showing instead of telling (learning by doing).** Teaching somebody a
program by having them use it, one small step at a time, rather than by
writing down how. A good door needs no sign: a flat plate says "push", a
handle says "pull". When a screen needs a paragraph to explain it, the screen
is usually what wants fixing.
*Here:* Eden's page of what Adam can do (AB#187) is fifteen pictures and five
words. Tap one, then "Show me", and a gold light stands over the place: the
visitor learns where the dove lives by walking there, not by reading about it.

**Push and pull (interrupting, or waiting to be asked).** Software can *push*
something at you, like a pop-up, an alert or a notification, or wait for you
to *pull* it, like a menu you open when you want it. A push gets attention,
but every push interrupts whatever the person was doing, so well-made
software pushes only what can't wait and lets the rest be pulled. A good
museum works the same way: nobody wants a guide at their elbow pointing at
every painting, but everybody is glad of the desk by the door.
*Here:* the second try at Eden's list of what Adam can do (AB#187) put a gold
light over the next thing to do the moment the last was done, so Adam was
always being marched somewhere. Now the light comes only when a visitor taps
"Show me", and the garden pushes only a moment that will pass, like the eagle
landing beside him.

**A yes-or-no flag, or a count (why something missed the second time).** A
program can remember that something happened in two ways. A *flag* is a
yes-or-no: "has this ever happened?" A *count* is a number: "how many times?"
A flag can only change once, so it says nothing about the second time; a count
goes up every time. It is the difference between a "visited" stamp in a
passport, which can't tell you that you went back, and a tally of your trips.
*Here:* in Eden (AB#187), "Show me" puts a gold light over a thing to do, and
the light was meant to go out when Adam did it. But it asked "has he ever
watered the ground?", and for a visitor who had, the answer was already yes
before they began. Pouring the water again changed nothing, so the light
stayed up and went back to its first step, the water. It now asks "how many
times?", notes the number when "Show me" is tapped, and goes out the moment
the number goes up.

**Modes (the Caps Lock trap).** A *mode* is a setting that changes what
everything else does, the way Caps Lock changes every key on the keyboard.
Modes are handy when you choose them. When you slip into one without noticing,
everything you try seems broken: you type your password and it is "wrong",
because Caps Lock is on. Good software makes a mode hard to enter by accident
and easy to leave, and it leaves the mode by itself when you clearly want
something else.
*Here:* in Eden, water in Adam's hands was a mode. Wading the river filled
them, and with full hands he could not dance, lie back, or ride the eagle, so
a visitor who had just crossed the river found half the garden "not working".
Since v50 he takes up water only at the still pool behind where he begins,
standing at its edge on purpose. If he is asked for anything else, he lets the
water fall first.

**Trigger (what sets a thing off).** The one event that makes a piece of
software act: a tap, a time of day, a door opening. Choosing it matters as much
as choosing what happens next. A good trigger is something people do on purpose.
An automatic door that opens for everyone who walks along the pavement works
perfectly and is still wrong. A thing that can be started also needs a way to
stop that people would try without being told.
*Here:* Eden's flock (AB#201) followed Adam because he came near, and gave him
the lamb because he stood still, and visitors do both all the time without
meaning anything by it. Now only a tap starts it, and stopping always ends it.

**Port (a numbered door on a computer).** One computer can run many servers at
once, so each answers at its own number, like flats sharing one street address.
Two programs cannot have the same number at the same time: the second is turned
away, and anyone who knocks is answered by whoever was there first.
*Here:* each copy of the site being tested on the owner's Mac is served at its
own port. While the flock was being built (AB#201), a test run knocked at a
number another copy was already using and tested the wrong garden, so every run
now brings its own number and stops if it is taken.

**Collision shape (the outline things bump into).** A game cannot check every
leaf and pebble when it asks "is the way blocked?", so each solid thing gets a
simple outline to bump into, usually a circle. It is like the chalk line round
a goal: nobody measures the net, only the line. When the real thing is no
circle, the outline has to follow its real shape, or the game blocks too much
or too little.
*Here:* Eden's rocks are circles (`footing.js`). The still pool (v50) is
round-ish but wobbly, so it brings its own outline: a short table of how far
its water reaches in each direction, worked out once when the garden loads.
Adam, Eve, the flock and the wild animals all use the same outline, so all of
them walk round its edge and none of them walks into the water.

**Prototype (the cardboard model).** A rough version built quickly, to find
out whether an idea is any good before spending real care on it, the way a
kitchen is laid out in masking tape on the floor before any cupboard is
bought. It is meant to be thrown away, and that is what makes it cheap to be
wrong.
*Here:* the first page of what Adam can do (AB#187) was built properly and
turned out too crowded. Its replacement was tried as a prototype, filmed, and
approved before a line of the real one was written.

**Pinned controls (a bar that stays put).** A strip of buttons fixed to an
edge of the screen, so the page scrolls underneath it and the buttons never
move, like the control strip along the bottom of a car's dashboard. CSS
"sticky" pins something once you scroll past it; "fixed" pins it all the
time. Pinned bars should be few and slim, step aside for the keyboard, and
leave room at the end of the page so nothing hides behind them.
*Here:* Cantate's metronome sits in a bar at the foot of every tab, so it can
keep time while a song's video plays above it; the four tabs stay pinned at
the top once you scroll.

**Opt-in (off until you turn it on).** A feature that stays out of sight
until the person chooses it, usually with one switch. The opposite,
"opt-out", is on until someone finds the way to turn it off. Like a
notebook left on the table rather than pressed into your hands: whoever
wants it picks it up. Opt-in keeps a page simple for a newcomer, and asks
nothing of people who don't need the extra. The care is in the edge: someone
who was already using the feature must not find their things gone.
*Here:* on Cantate (AB#186), ticks, notes and the "Practiced" count appear
only after "Keep track of my practice" is switched on. A phone that already
has ticks or notes starts with it on, and switching it off hides them
without deleting them.

**Feedback (showing that you were heard).** When someone does something, the
software should answer where they can see it, at once. Like the click of a
light switch, or a lift button that lights up when pressed. Without it, a
rule working perfectly looks the same as a fault, and people press again or
give up.
*Here:* Adam used to take up water from the still pool with his back hiding
it, so the pool seemed broken. Now rings spread, drops fall from his hands,
and a light shows where to pour (AB#202).

**Point cloud (a picture made of dots of light).** Most 3D things are built
from triangles, like a tent from cloth panels. A point cloud has no panels,
only dots, each with its own place, colour and size, like stars, or the small
stones of a mosaic. Sent to the graphics chip all together, a hundred thousand
dots count as one thing to draw.
*Here:* the image of the King and Queen in heaven is 126,303 dots of light
(AB#205).

**Binary file (packed for the machine, not for reading).** A text file spells
everything out in letters a person can read. A binary file keeps only the bare
numbers, in an order agreed beforehand, like a parcel packed flat with no
labels because both ends know what goes where. It is smaller and quicker to
open, but means nothing without the agreement.
*Here:* each light of the image is ten bytes: where it lies, how it is turned,
its size, its colour, and how golden and how still it is.

**Graceful failure (carrying on without it).** Planning what happens when one
part doesn't arrive, so that the rest doesn't fall with it, like a feast that
goes on though one dish is late.
*Here:* if the image's files can't be fetched, heaven opens as it did before
there was an image. A test makes them fail on purpose to be sure.

**Code review (a second reading before it goes live).** Someone reads the whole
change again, looking only for what could go wrong, the way a second person
proofreads a letter before it is posted. Tests catch what you thought of. A
review catches what you didn't.
*Here:* a review of heaven's image found six things worth fixing that every
test had let through, and two new tests now watch for them (AB#205).

**Drawing order (who is painted on top).** Solid things sort themselves out: the
graphics chip remembers how far off each one is, and the nearer one wins. Smoke,
light and glass don't, because you have to see through them. So they are painted
one after another, far ones first, and the program has to say in what order.
*Here:* the image was painted after the smoke of his prayer, so the smoke went
missing in front of it. Now the image comes first and the smoke after.

**Independent check (nobody marks their own homework).** When a program checks
another's work, the checker must be out of reach of the one being checked, like
an exam paper marked by someone other than the pupil.
*Here:* Eden's weekly update is checked by the copy of the rules kept on `main`,
not by a copy that travels with the update itself. The rules have their own
small tests, run on every pull request (AB#211).

**Pipe (one program handing its words to the next).** Commands can be joined in
a line, each passing what it says to the next, like a bucket chain. By default
only the last one in the line says whether all went well, so a spill at the
start can go unnoticed.
*Here:* the step that updates the database hands its report to another command
that writes it down. Now the step fails if either of them does (AB#211).
