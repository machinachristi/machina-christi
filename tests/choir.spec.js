// Cantate (/choir/, AB#184; the "every singer" review, AB#186): an unlisted
// page for learning the songs of the coming Mass (AB#189: every Mass, Sundays
// and holy days).
//
// The promises checked here:
//  - the data file is well formed, so a weekly update can't quietly break it;
//  - the page opens on the coming Mass by the phone's own date (a Sunday, or
//    a holy day in the week), and shows its songs and Mass parts as one board,
//    in the order they're sung, each with its songbook number; new songs are
//    marked; the Mass's open
//    questions wait behind one "to confirm" button;
//  - four tabs (Mass · Songs · Voice · Guide) keep it short; the address
//    remembers the tab (old addresses still work), and a song opens in place;
//  - keeping track (ticks and notes) is a switch: off for a newcomer, on for
//    a phone that already keeps some; ticks and notes stay on the phone, the
//    page still works if storage is refused, and one line counts what's done
//    and names the next song;
//  - nothing is asked of YouTube until a video is tapped; then the player
//    gets speed, an A–B loop and restart, and gives way to "Open in YouTube"
//    when a video can't play here; a video put away with its tab or its song
//    stops;
//  - under the live site's own rules (its security policy, and Cloudflare's
//    "referrer only within the site"), the frame is allowed and tells YouTube
//    just "machinachristi.com", which its player needs (else: Error 153); and
//    the page wears the liturgical colour of the Sunday it shows;
//  - the metronome sits in a bar at the foot of every tab, so it can keep
//    time beside a playing video; its clicks are booked exactly on the beat;
//  - the warm-up and the held note work before a part is chosen; a part
//    moves them to its range, and is kept; they stop when you leave their tab;
//  - it is on Build's Projects card, with a way back there, has an About
//    page, and still asks search engines not to list it.
//
// YouTube is never reached: a stand-in player answers for it.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'choir', 'songs.json'), 'utf8'));
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'staticwebapp.config.json'), 'utf8'));
const LIVE = 'https://machinachristi.com';
const API = 'https://api.machinachristi.com';

// A Tuesday morning, two weeks into Advent 2026.
const TUESDAY = '2026-12-08T09:00:00';

// ── A stand-in for YouTube's player script (the IFrame API) ────────────────
const FAKE_YT = `
  window.__yt = [];
  window.YT = { Player: function (el, opts) {
    const p = this;
    p.el = el; p.opts = opts; p.t = 0; p.rate = 1; p.state = -1; p.seeks = []; p.destroyed = false;
    p.playVideo = () => { p.state = 1; };
    p.pauseVideo = () => { p.state = 2; };
    p.seekTo = t => { p.t = t; p.seeks.push(t); };
    p.getCurrentTime = () => p.t;
    p.setPlaybackRate = r => { p.rate = r; };
    p.getPlaybackRate = () => p.rate;
    p.getPlayerState = () => p.state;
    p.destroy = () => { p.destroyed = true; };
    p.fail = code => opts.events.onError({ data: code, target: p });
    window.__yt.push(p);
    setTimeout(() => opts.events.onReady({ target: p }), 0);
  } };
  window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;

// Answers for YouTube: the stand-in script, and an empty page for the frame.
// Every request to YouTube is noted, so a test can say when it happened.
async function standInYouTube(page) {
  const asked = [];
  await page.route(/^https:\/\/www\.youtube\.com\/iframe_api/, route => {
    asked.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_YT });
  });
  await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, route => {
    asked.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stand-in</title>' });
  });
  return asked;
}

async function openOn(page, when, { storage = null } = {}) {
  await page.clock.setFixedTime(new Date(when));
  if (storage) {
    await page.addInitScript(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, storage);
  }
  await page.goto('/choir/');
  await expect(page.locator('#board .item').first()).toBeVisible();
}

const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const TRACKING = { 'choir.track': true };

// A song on the Mass's board is one line: a tap opens it, in place, to its
// video (and, when you keep track, your notes).
async function openSong(page, id) {
  const song = page.locator(`#song-${id}`);
  const line = song.locator('.line');
  if ((await line.getAttribute('aria-expanded')) !== 'true') await line.click();
  await expect(line).toHaveAttribute('aria-expanded', 'true');
  return song;
}

// The board as it reads: number, title, the line under the title, and "New".
const boardRows = (page, sel = '#board') => page.locator(`${sel} > .item`).evaluateAll(items => items.map(li => ({
  id: li.dataset.song,
  no: li.querySelector('.num').firstChild.textContent.trim(),
  meta: li.querySelector('.meta').textContent.replace(/\s+/g, ' ').trim(),
  isNew: li.querySelector('.num .tag.new') !== null,
})));

// The headers Azure sends for a path (the first matching route's on top of
// the global ones), with the Referrer-Policy Cloudflare adds in front.
function headersFor(p) {
  const h = { ...CONFIG.globalHeaders };
  for (const r of CONFIG.routes) {
    if (!r.headers) continue;
    const re = new RegExp(`^${r.route.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`, 'i');
    if (re.test(p)) { Object.assign(h, r.headers); break; }
  }
  h['Referrer-Policy'] = 'same-origin';
  return h;
}

// Serve the repo as https://machinachristi.com, with the live site's headers.
// (Optionally with a different song list.)
async function serveLive(page, { data = null } = {}) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  await page.route(`${LIVE}/**`, route => {
    const p = new URL(route.request().url()).pathname;
    if (data && p === '/choir/songs.json') return route.fulfill({ status: 200, headers: { 'content-type': 'application/json', ...headersFor(p) }, body: JSON.stringify(data) });
    let rel = decodeURIComponent(p);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, headers: { 'content-type': types[path.extname(file)] || 'application/octet-stream', ...headersFor(p) }, body: fs.readFileSync(file) });
  });
}

// Words smaller than 14px, on what's showing.
const TINY = () => [...document.querySelectorAll('body *')]
  .filter(e => e.getClientRects().length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
  .filter(e => parseFloat(getComputedStyle(e).fontSize) < 14)
  .map(e => `${e.tagName}.${e.className}: ${getComputedStyle(e).fontSize}`);

// Words that stand out less than 4.5 to 1 from what's behind them.
const FAINT = () => {
  const rgb = s => (s.match(/rgba?\(([^)]+)\)/) || [, '0,0,0,0'])[1].split(',').map(Number);
  const lum = c => {
    const a = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  };
  // Each word over the nearest solid background behind it (cards are lighter than the page).
  const ground = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length < 4 || c[3] === 1) return c.slice(0, 3); } return rgb(getComputedStyle(document.body).backgroundColor); };
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const words = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim().length > 1);
    const r = el.getBoundingClientRect();
    if (!words.length || !r.width || !r.height) continue;
    const bg = ground(el);
    const c = rgb(cs.color), a = c.length > 3 ? c[3] : 1;
    const mixed = c.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
    const L1 = lum(mixed), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (ratio < 4.5) out.push(`${ratio.toFixed(1)}:1 "${words[0].textContent.trim().slice(0, 30)}"`);
  }
  return out;
};

// Buttons and links smaller than a 44px square, on what's showing.
const SMALL = sel => [...document.querySelectorAll(sel)]
  .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
  .map(el => { const r = el.getBoundingClientRect(); return { name: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30), w: r.width, h: r.height }; })
  .filter(b => b.h < 44 || b.w < 44)
  .map(b => `${b.name}: ${Math.round(b.w)}×${Math.round(b.h)}`);

// ── The data ───────────────────────────────────────────────────────────────
test.describe('the song data', () => {
  const songIds = new Set(DATA.songs.map(s => s.id));
  const isDate = k => /^\d{4}-\d{2}-\d{2}$/.test(k) && new Date(`${k}T12:00:00Z`).toISOString().slice(0, 10) === k;
  const used = new Set([
    ...DATA.masses.flatMap(s => s.parts.flatMap(p => p.songIds)),
    ...DATA.massParts.flatMap(m => m.parts.flatMap(p => p.songIds)),
  ]);

  test('every song is well formed, with video IDs only', () => {
    const KEYS = ['id', 'title', 'credit', 'songbookNo', 'videoIds', 'source', 'note'];
    expect(songIds.size).toBe(DATA.songs.length); // no id twice
    for (const s of DATA.songs) {
      expect(Object.keys(s).filter(k => !KEYS.includes(k)), `${s.id}: unknown fields`).toEqual([]);
      expect(s.id, 'ids are lower-case words joined by dashes').toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(s.title && s.credit, `${s.id}: needs a title and a credit`).toBeTruthy();
      if ('songbookNo' in s) expect(Number.isInteger(s.songbookNo) && s.songbookNo > 0, `${s.id}: songbook number`).toBe(true);
      expect(['director', 'found']).toContain(s.source);
      expect(Array.isArray(s.videoIds)).toBe(true);
      // An 11-character YouTube ID, never a whole link (no &list=, no spaces).
      for (const v of s.videoIds) expect(v, `${s.id}: video ID`).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(new Set(s.videoIds).size).toBe(s.videoIds.length);
      if (s.note) expect(s.note.length, `${s.id}: keep notes short`).toBeLessThanOrEqual(200);
    }
  });

  test('every Mass has a real date, in order, and names only songs that exist', () => {
    const KEYS = ['date', 'name', 'colourOf', 'parts', 'flags'];
    const dates = DATA.masses.map(s => s.date);
    expect([...dates].sort()).toEqual(dates);
    expect(new Set(dates).size).toBe(dates.length);
    for (const s of DATA.masses) {
      expect(Object.keys(s).filter(k => !KEYS.includes(k)), `${s.date}: unknown fields`).toEqual([]);
      expect(isDate(s.date), s.date).toBe(true);
      expect(s.name).toBeTruthy();
      // A holy day may fall on any day of the week, but a Mass named for a
      // Sunday must be on one (a mistyped date shows up here).
      if (/sunday/i.test(s.name)) expect(new Date(`${s.date}T12:00:00Z`).getUTCDay(), `${s.date} is not a Sunday`).toBe(0);
      // A Mass that wears another day's colour (Christmas night, said on the
      // 24th) names the very next day.
      if ('colourOf' in s) {
        expect(isDate(s.colourOf), `${s.date}: colourOf`).toBe(true);
        expect(new Date(`${s.colourOf}T12:00:00Z`) - new Date(`${s.date}T12:00:00Z`), `${s.date}: colourOf is the next day`).toBe(86400000);
      }
      for (const p of s.parts) {
        expect(p.moment).toBeTruthy();
        // Left out on purpose: the psalm, the Gospel acclamation, the Our Father.
        expect(p.moment).not.toMatch(/psalm|alleluia|gospel|our father/i);
        expect(p.songIds.length).toBeGreaterThan(0);
        for (const id of p.songIds) expect(songIds.has(id), `${s.date}: unknown song ${id}`).toBe(true);
        if (p.songIds.length > 1) expect(['and', 'or'], `${s.date} ${p.moment}: two songs need "and" or "or"`).toContain(p.join);
      }
      for (const f of s.flags || []) expect(typeof f).toBe('string');
    }
  });

  test('every season of Mass parts has dates and names only songs that exist', () => {
    for (const m of DATA.massParts) {
      expect(isDate(m.from) && isDate(m.to) && m.from <= m.to, `${m.season}: from/to`).toBe(true);
      expect(m.season && m.setting).toBeTruthy();
      for (const p of m.parts) for (const id of p.songIds) expect(songIds.has(id), `${m.season}: unknown song ${id}`).toBe(true);
    }
    // Seasons don't overlap, so a Mass has one set of Mass parts.
    const sorted = [...DATA.massParts].sort((a, b) => (a.from < b.from ? -1 : 1));
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].from > sorted[i - 1].to).toBe(true);
  });

  test('every song is used somewhere, and nothing but titles, credits and IDs is kept', () => {
    expect([...songIds].filter(id => !used.has(id)), 'songs no Mass or season uses').toEqual([]);
    const { _about, ...rest } = DATA;                         // (the file's own description says "no lyrics")
    const text = JSON.stringify(rest);
    expect(text).not.toMatch(/lyric|https?:\/\//i);           // no words of songs, no links (IDs only)
    // The words people wrote (not dates or IDs): no email addresses, no phone numbers.
    const words = [
      ...DATA.songs.flatMap(s => [s.title, s.credit, s.note]),
      ...DATA.massParts.flatMap(m => [m.season, m.setting, m.credit, m.note, ...m.parts.map(p => p.moment)]),
      ...DATA.masses.flatMap(s => [s.name, ...s.parts.map(p => p.moment), ...(s.flags || [])]),
    ].filter(Boolean).join('\n');
    expect(words).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(words).not.toMatch(/\+?\d[\d\s().-]{7,}\d/);
  });
});

// ── Which Sunday, and its board ────────────────────────────────────────────
test.describe('the coming Mass', () => {
  test('on a Tuesday, it opens on the coming Sunday; its questions wait behind one button', async ({ page }) => {
    await openOn(page, TUESDAY);
    await expect(page.locator('h1')).toHaveText('Cantate');
    await expect(page.locator('.subtitle')).toHaveText('Sing to the Lord');
    await expect(page).toHaveTitle('Cantate · Machina Christi');
    await expect(tab(page, 'Mass')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#sunday-name')).toHaveText('3rd Sunday of Advent');
    await expect(page.locator('#sunday-date')).toHaveText('Sunday, December 13');
    await expect(page.locator('#heads-up')).toBeHidden();

    const chip = page.locator('#confirm');
    await expect(chip).toHaveText('1 to confirm');
    await expect(chip).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#flags')).toBeHidden();
    // By the date, above the songs.
    const [c, b] = await page.evaluate(() => ['confirm', 'board'].map(id => document.getElementById(id).getBoundingClientRect().top));
    expect(c).toBeLessThan(b);
    await chip.click();
    await expect(chip).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#flags')).toBeVisible();
    await expect(page.locator('#flags b')).toHaveText('To confirm');
    await expect(page.locator('#flags li')).toHaveCount(1);
    await chip.click();
    await expect(page.locator('#flags')).toBeHidden();
  });

  test('a Sunday with nothing to confirm shows no button', async ({ page }) => {
    await openOn(page, '2026-12-01T09:00:00');
    await expect(page.locator('#sunday-name')).toHaveText('2nd Sunday of Advent');
    await expect(page.locator('#confirm')).toBeHidden();
  });

  test('on the Sunday itself it stays on that Sunday; on Monday it moves to the next', async ({ page }) => {
    await openOn(page, '2026-12-13T19:30:00');
    await expect(page.locator('#sunday-name')).toHaveText('3rd Sunday of Advent');
    await expect(page.locator('#sunday-date')).toContainText('today');
    await page.clock.setFixedTime(new Date('2026-12-14T07:00:00'));
    await page.reload();
    await expect(page.locator('#sunday-name')).toHaveText('4th Sunday of Advent');
  });

  test("when this week's songs aren't in yet, it says so and shows the next Sunday that has them", async ({ page }) => {
    const data = JSON.parse(JSON.stringify(DATA));
    data.masses = data.masses.filter(s => s.date !== '2026-12-13');
    await page.route('**/choir/songs.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(data) }));
    await openOn(page, TUESDAY);
    await expect(page.locator('#sunday-name')).toHaveText('4th Sunday of Advent');
    await expect(page.locator('#heads-up')).toHaveText(/songs for Sun, Dec 13 aren’t in yet/);
  });

  test('after the last Mass with songs, it says none are in yet, and shows the last', async ({ page }) => {
    await openOn(page, '2027-01-05T09:00:00');
    await expect(page.locator('#heads-up')).toHaveText(/songs for Sun, Jan 10 aren’t in yet/);
    await expect(page.locator('#sunday-name')).toHaveText('Mary, the Holy Mother of God');
  });

  test('a holy day in the week is a Mass of its own: Christmas, then the Sundays and feasts after it', async ({ page }) => {
    // Monday the 21st: the next Mass is Christmas night, on a Thursday.
    await openOn(page, '2026-12-21T09:00:00');
    await expect(page.locator('#sunday-name')).toHaveText('The Nativity of the Lord: Mass during the Night');
    await expect(page.locator('#sunday-date')).toHaveText('Thursday, December 24');
    await expect(page.locator('#heads-up')).toBeHidden();
    // Christmas Day is right behind it, as the next Mass.
    const next = page.locator('#others > details.sunday').first();
    await expect(next.locator('summary')).toContainText('The Nativity of the Lord: Mass during the Day');
    await expect(next.locator('summary small')).toHaveText('Next · Fri, Dec 25');
    // On the day itself, then the day after, then a Friday holy day.
    for (const [now, name] of [
      ['2026-12-25T08:00:00', 'The Nativity of the Lord: Mass during the Day'],
      ['2026-12-26T08:00:00', 'The Holy Family of Jesus, Mary and Joseph'],
      ['2026-12-28T08:00:00', 'Mary, the Holy Mother of God'],
    ]) {
      await page.clock.setFixedTime(new Date(now));
      await page.reload();
      await expect(page.locator('#sunday-name')).toHaveText(name);
    }
    await expect(page.locator('#sunday-date')).toHaveText('Friday, January 1');
  });

  test("Christmas night: a song before the entrance, the Gloria from either Mass or a carol, and the Christmas Mass parts", async ({ page }) => {
    await openOn(page, '2026-12-21T09:00:00');
    const rows = await boardRows(page);
    expect(rows.map(r => r.id)).toEqual([
      'wake-from-your-sleep',            // Pre-Entrance
      'silent-night',                    // Entrance
      'joyful-heart-kyrie',              // Kyrie…
      'heritage-kyrie',                  // …or the Heritage one
      'joyful-heart-gloria',             // Gloria…
      'heritage-gloria',                 // …or the Heritage one…
      'angels-we-have-heard-on-high',    // …or the carol
      'o-come-all-ye-faithful',          // Offertory
      'joyful-heart-holy',
      'joyful-heart-we-proclaim',
      'joyful-heart-amen',
      'joyful-heart-lamb-of-god',
      'it-came-upon-the-midnight-clear', // Communion…
      'o-little-town-of-bethlehem',      // …and this one
      'joy-to-the-world',                // Final
    ]);
    expect(rows.map(r => r.no)).toEqual(['65', '51', '453', '461', '454', '462', '53', '56', '456', '457', '459', '460', '60', '62', '59']);
    const meta = Object.fromEntries(rows.map(r => [r.id, r.meta]));
    expect(meta['wake-from-your-sleep']).toBe('Pre-Entrance · Dan Schutte');
    expect(meta['joyful-heart-kyrie']).toBe('Mass of a Joyful Heart');
    expect(meta['heritage-kyrie']).toBe('or Heritage Mass');
    expect(meta['heritage-gloria']).toBe('or Gloria · Heritage Mass');
    expect(meta['angels-we-have-heard-on-high']).toBe('or Gloria · Tune: Gloria');
    await expect(page.locator('#mass-note .board-note')).toContainText('Mass parts: Mass of a Joyful Heart (Steve Angrisano & Tom Tomaszek).');
    await expect(page.locator('#mass-note a.yt')).toHaveCount(0);   // no playlist for this one
  });

  test("one board: the Sunday's songs and the Mass parts, in the order they're sung, with their numbers", async ({ page }) => {
    await openOn(page, TUESDAY);
    const rows = await boardRows(page);
    expect(rows.map(r => r.id)).toEqual([
      'o-come-o-come-emmanuel',   // Entrance
      'heritage-kyrie',           // Kyrie (Advent: no Gloria)
      'jesus-come-to-us',         // Offertory
      'heritage-holy',            // Holy
      'heritage-when-we-eat',     // Memorial Acclamation…
      'heritage-we-proclaim',     // …or this one
      'heritage-amen',            // Amen
      'heritage-lamb-of-god',     // Lamb of God
      'our-blessing-cup',         // Communion…
      'o-word-of-god',            // …and this one
      'ready-the-way',            // Final
    ]);
    expect(rows.map(r => r.no)).toEqual(['30', '461', '34', '463', '465', '464', '467', '468', '173', '328', '42']);
    // "New": only the first Sunday a song is sung (Ready the Way was sung on Dec 6).
    expect(rows.filter(r => r.isNew).map(r => r.id)).toEqual(['o-come-o-come-emmanuel', 'jesus-come-to-us', 'our-blessing-cup', 'o-word-of-god']);
    // Under each title: when it's sung and who wrote it (for a Mass part, its
    // Mass; the moment only if the title doesn't already say it). A question
    // about a moment marks its song "To confirm".
    const meta = Object.fromEntries(rows.map(r => [r.id, r.meta]));
    expect(meta['o-come-o-come-emmanuel']).toBe('Entrance · Tune: Veni Emmanuel');
    expect(meta['heritage-kyrie']).toBe('Heritage Mass');
    expect(meta['heritage-when-we-eat']).toBe('Memorial Acclamation · Heritage Mass To confirm');
    expect(meta['heritage-we-proclaim']).toBe('or Memorial Acclamation · Heritage Mass');
    expect(meta['heritage-amen']).toBe('Heritage Mass');
    expect(meta['o-word-of-god']).toBe('and Communion · Ricky Manalo, CSP');
    expect(meta['ready-the-way']).toBe('Final · Bob Hurd');
    // The Mass they come from, under the board, with all of it on YouTube.
    await expect(page.locator('#mass-note .board-note')).toHaveText('Mass parts: Heritage Mass (Owen Alstott). Advent: no Gloria.');
    await expect(page.locator('#mass-note a.yt')).toHaveAttribute('href', /^https:\/\/www\.youtube\.com\/playlist\?list=/);
    // No "Found by Claude" tag: the list is a working list, fixed as needed.
    await page.locator('#song-heritage-holy .line').click();
    await expect(page.locator('#song-heritage-holy .inner')).toBeVisible();
    await expect(page.locator('#p-sunday')).not.toContainText('Found by Claude');
  });

  test("a list in other words still comes out in the order of the Mass", async ({ page }) => {
    const data = JSON.parse(JSON.stringify(DATA));
    const sunday = data.masses.find(s => s.date === '2026-12-13');
    sunday.flags = [];
    sunday.parts = [
      { moment: 'Recessional', songIds: ['ready-the-way'] },
      { moment: 'Gathering', songIds: ['o-come-o-come-emmanuel'] },
      { moment: 'Lighting the wreath', songIds: ['stay-awake'] },      // unknown: keeps its place after the one before
      { moment: 'Preparation of the Gifts', songIds: ['jesus-come-to-us'] },
      { moment: 'Communion', songIds: ['our-blessing-cup'] },
    ];
    await page.route('**/choir/songs.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(data) }));
    await openOn(page, TUESDAY);
    expect((await boardRows(page)).map(r => r.id)).toEqual([
      'o-come-o-come-emmanuel', 'stay-awake', 'heritage-kyrie', 'jesus-come-to-us', 'heritage-holy',
      'heritage-when-we-eat', 'heritage-we-proclaim', 'heritage-amen', 'heritage-lamb-of-god', 'our-blessing-cup', 'ready-the-way',
    ]);
    await expect(page.locator('#song-stay-awake .meta')).toHaveText('Lighting the wreath · Christopher Walker');
  });

  test("other Masses fold away: the next one, then the past ones, drawn when opened", async ({ page }) => {
    await openOn(page, TUESDAY);
    const next = page.locator('#others > details.sunday').first();
    await expect(next.locator('summary')).toContainText('4th Sunday of Advent');
    await expect(next.locator('summary small')).toHaveText('Next · Sun, Dec 20');
    await expect(next.locator('[data-board] > .item')).toHaveCount(0);
    await next.locator('summary').click();
    await expect(next.locator('[data-board] > .item').first()).toBeVisible();
    expect((await boardRows(page, '#others [data-board="2026-12-20"]')).map(r => r.id)[0]).toBe('come-thou-long-expected-jesus');
    await expect(next.locator('.flags li')).toHaveCount(1);

    const past = page.locator('#others > details.past');
    await expect(past.locator(':scope > summary small')).toHaveText('2 Masses');
    await past.locator(':scope > summary').click();
    await expect(past.locator('details.sunday > summary > span')).toContainText(['2nd Sunday of Advent', '1st Sunday of Advent']);
    // Only the Mass on show gives its songs an address (#song-…), so a link finds one.
    expect(await page.locator('[id^="song-ready-the-way"]').count()).toBe(1);
  });
});

// ── Tabs and folds ─────────────────────────────────────────────────────────
test.describe('tabs and folds', () => {
  test('four tabs; the address remembers the tab without crowding the Back button', async ({ page }) => {
    await openOn(page, TUESDAY);
    await expect(page.getByRole('tab')).toHaveText(['Mass', 'Songs', 'Voice', 'Guide']);
    await expect(page.locator('#p-songs')).toBeHidden();
    const steps = await page.evaluate(() => history.length);

    await tab(page, 'Songs').click();
    await expect(page).toHaveURL(/\/choir\/#songs$/);
    await expect(page.locator('#p-songs')).toBeVisible();
    await expect(page.locator('#p-sunday')).toBeHidden();
    // Arrow keys move along the tabs, as on Logos.
    await tab(page, 'Songs').press('ArrowRight');
    await expect(tab(page, 'Voice')).toBeFocused();
    await expect(tab(page, 'Voice')).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/#voice$/);
    expect(await page.evaluate(() => history.length)).toBe(steps);

    await page.reload();
    await expect(tab(page, 'Voice')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#p-voice')).toBeVisible();
    await tab(page, 'Mass').click();
    await expect(page).toHaveURL(/\/choir\/$/);
  });

  test('the addresses from before the tabs were renamed still open them', async ({ page }) => {
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto('/choir/#library');
    await expect(tab(page, 'Songs')).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/#songs$/);
    await page.goto('about:blank'); // (a fresh visit: only a new #… on the same page wouldn't reload it)
    await page.goto('/choir/#warm-up');
    await expect(tab(page, 'Voice')).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/#voice$/);
  });

  test('a song opens in place on a tap, and folds again', async ({ page }) => {
    await openOn(page, TUESDAY);
    await expect(page.locator('#board .line[aria-expanded="true"]')).toHaveCount(0);
    const song = page.locator('#song-o-come-o-come-emmanuel');
    await expect(song.locator('[data-play]')).toBeHidden();
    await song.locator('.line').click();
    await expect(song.locator('.line')).toHaveAttribute('aria-expanded', 'true');
    await expect(song).toHaveClass(/\bopen\b/);
    await expect(song.locator('[data-play]')).toBeVisible();
    await expect(song.locator('a.yt')).toBeVisible();
    await song.locator('.line').click();
    await expect(song.locator('[data-play]')).toBeHidden();
    expect(page.url()).not.toContain('#song-'); // a tap doesn't change the address
  });

  test('an address naming a song opens it', async ({ page }) => {
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto('/choir/#song-ready-the-way');
    await expect(page.locator('#song-ready-the-way .line')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#song-ready-the-way [data-play]')).toBeVisible();
  });

  test('"Finding your part" opens the Guide at that fold', async ({ page }) => {
    await openOn(page, TUESDAY);
    await tab(page, 'Voice').click();
    await page.getByRole('link', { name: 'Finding your part' }).click();
    await expect(tab(page, 'Guide')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#find-part')).toHaveAttribute('open', '');
  });

  test('Songs: every song, found by title, composer or number, with the Masses it is in', async ({ page }) => {
    await openOn(page, TUESDAY);
    await tab(page, 'Songs').click();
    const total = DATA.songs.length;
    const shown = page.locator('#library > .item:visible');
    await expect(page.locator('#lib-count')).toHaveText(`${total} songs`);
    await expect(shown).toHaveCount(total);
    const s = DATA.songs.find(x => x.songbookNo);
    await page.locator('#search').fill(`#${s.songbookNo}`);
    await expect(page.locator('#lib-count')).toHaveText(new RegExp(`^\\d+ of ${total} songs$`));
    await expect(shown.locator('.title')).toContainText([s.title]);
    await page.locator('#search').fill('zzz no such song');
    await expect(page.locator('#lib-count')).toHaveText(`0 of ${total} songs`);
    await page.locator('#search').fill('');
    await expect(shown).toHaveCount(total);
    await expect(page.locator('#library [data-song="behold-the-lamb"] .meta')).toHaveText('Martin Willett · Sung: Dec 6, Dec 20');
    await expect(page.locator('#library [data-song="heritage-amen"] .meta')).toHaveText('Owen Alstott (Heritage Mass) · Mass part in Advent');
    await expect(page.locator('#library [data-song="heritage-kyrie"] .meta')).toHaveText('Owen Alstott (Heritage Mass) · Mass part in Advent, Christmas');
  });

  test('gone: the weekly plan, the Today box, the questions for the director', async ({ page }) => {
    await openOn(page, TUESDAY);
    await expect(page.locator('#plan, #plan-section, #today, #h-ask')).toHaveCount(0);
    const words = await page.evaluate(() => document.body.textContent);
    expect(words).not.toMatch(/questions for the director|today’s new song|the week’s plan/i);
    // Written for any choir: whoever leads it, not "the director".
    expect(words).not.toMatch(/the director/i);
    expect(words).toContain('ask whoever leads your choir');
  });
});

// ── Keeping track: ticks and notes ─────────────────────────────────────────
test.describe('keeping track of your practice', () => {
  const sw = page => page.getByRole('switch', { name: /Keep track of my practice/ });

  test("off for a newcomer: just the songs; one tap on the switch turns it on, and it's kept", async ({ page }) => {
    await openOn(page, TUESDAY);
    await expect(sw(page)).not.toBeChecked();
    await expect(page.locator('#week')).toBeHidden();
    await expect(page.locator('#board [data-practiced]').first()).toBeHidden();
    const song = await openSong(page, 'ready-the-way');
    await expect(song.locator('[data-notes-open]')).toBeHidden();

    await page.getByText('Keep track of my practice').click(); // anywhere on its line
    await expect(sw(page)).toBeChecked();
    await expect(page.locator('#week')).toHaveText(/^Practiced\s*0 of 11 · next: O Come, O Come, Emmanuel$/);
    await expect(page.locator('#board [data-practiced]').first()).toBeVisible();
    await expect(song.locator('[data-notes-open]')).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('choir.track')))).toBe(true);
    await page.reload();
    await expect(sw(page)).toBeChecked();
  });

  test('a phone that already keeps ticks or notes starts with it on; switched off, they stay kept', async ({ page }) => {
    const kept = { practiced: false, on: null, notes: 'the low note in line 2' };
    await openOn(page, TUESDAY, { storage: { 'choir.song.ready-the-way': kept } });
    await expect(sw(page)).toBeChecked();
    await expect(page.locator('#week')).toBeVisible();
    await page.getByText('Keep track of my practice').click();
    await expect(sw(page)).not.toBeChecked();
    await expect(page.locator('#week')).toBeHidden();
    await page.reload();
    await expect(sw(page)).not.toBeChecked();       // the choice made wins
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('choir.song.ready-the-way')))).toEqual(kept);
  });

  test('a tick and a note are kept, and every copy of the song agrees', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: TRACKING });
    const song = await openSong(page, 'ready-the-way');
    const notes = song.locator('[data-notes]');
    await expect(notes).toBeHidden(); // "My notes" waits for a tap
    const ring = song.locator('[data-practiced]');
    await expect(ring).toHaveAccessibleName('Practiced: Ready the Way');
    await ring.click();
    await expect(ring).toHaveAttribute('aria-pressed', 'true');
    await song.getByRole('button', { name: 'My notes' }).click();
    await expect(notes).toBeFocused();
    await notes.fill('breathe before the last line');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('choir.song.ready-the-way')))).toEqual({
      practiced: true, on: '2026-12-08', notes: 'breathe before the last line',
    });
    const inSongs = page.locator('#library [data-song="ready-the-way"]');
    await expect(inSongs.locator('[data-practiced]')).toHaveAttribute('aria-pressed', 'true');
    await expect(inSongs.locator('[data-notes]')).toHaveValue('breathe before the last line');
    await page.reload();
    const again = await openSong(page, 'ready-the-way');
    await expect(again.locator('[data-practiced]')).toHaveAttribute('aria-pressed', 'true');
    await expect(again.locator('[data-notes]')).toBeVisible(); // a note shows at once
    await expect(again.locator('[data-notes]')).toHaveValue('breathe before the last line');
  });

  test('one line counts what is practiced and names the next: new songs first, then in the order sung', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: TRACKING });
    const week = page.locator('#week');
    const tick = id => page.locator(`#song-${id} [data-practiced]`).click();
    await expect(week).toHaveText(/0 of 11 · next: O Come, O Come, Emmanuel$/);
    await tick('o-come-o-come-emmanuel');
    await expect(week).toHaveText(/1 of 11 · next: Jesus, Come to Us$/);
    for (const id of ['jesus-come-to-us', 'our-blessing-cup', 'o-word-of-god']) await tick(id);
    await expect(week).toHaveText(/4 of 11 · next: Lord, Have Mercy \(Kyrie\)$/);
    await page.locator('#board [data-practiced][aria-pressed="false"]').evaluateAll(bs => bs.forEach(b => b.click()));
    await expect(week).toHaveText(/all 11$/);
    await expect(week.locator('a')).toHaveCount(0);
  });

  test("the next song's link opens it, just under the tabs", async ({ page }) => {
    await openOn(page, TUESDAY, { storage: TRACKING });
    await page.locator('#week a').click();
    await expect(page.locator('#song-o-come-o-come-emmanuel .line')).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => page.evaluate(() => {
      const top = document.getElementById('song-o-come-o-come-emmanuel').getBoundingClientRect().top;
      const under = document.querySelector('.tabs-wrap').getBoundingClientRect().bottom;
      return top >= under - 1 && top < under + 60;
    })).toBe(true);
    expect(page.url()).not.toContain('#song-');
  });

  test('if the phone refuses storage, the page still works, for the visit', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      const no = () => { throw new DOMException('refused', 'SecurityError'); };
      Object.defineProperty(window, 'localStorage', { get: no });
    });
    await openOn(page, TUESDAY);
    await expect(sw(page)).not.toBeChecked();
    await page.getByText('Keep track of my practice').click();
    const song = await openSong(page, 'ready-the-way');
    await song.locator('[data-practiced]').click();
    await expect(page.locator('#week')).toHaveText(/1 of 11/);
    expect(errors).toEqual([]);
  });
});

// ── Videos ─────────────────────────────────────────────────────────────────
test.describe('videos', () => {
  test('nothing is asked of YouTube until a video is tapped; then it plays inside the page', async ({ page }) => {
    const asked = await standInYouTube(page);
    await openOn(page, TUESDAY);
    await page.waitForTimeout(300);
    expect(asked).toEqual([]);
    await expect(page.locator('iframe')).toHaveCount(0);

    const song = await openSong(page, 'o-come-o-come-emmanuel');
    await page.waitForTimeout(200);
    expect(asked).toEqual([]); // opening the song isn't a tap on the video
    await expect(song.locator('a.yt')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=7xtpJ4Q_Q-4');
    await song.locator('[data-play]').click();
    const frame = song.locator('iframe');
    await expect(frame).toHaveCount(1);
    const src = new URL(await frame.getAttribute('src'));
    expect(src.origin).toBe('https://www.youtube-nocookie.com');
    expect(src.pathname).toBe('/embed/7xtpJ4Q_Q-4');
    expect(src.searchParams.get('playsinline')).toBe('1');
    expect(src.searchParams.get('enablejsapi')).toBe('1');
    await expect(frame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    await expect(song.locator('.pl-controls')).toBeVisible();
    await expect(song.locator('a.yt')).toBeVisible(); // "Open in YouTube" stays
  });

  test('the video starts loading at the tap, without waiting for YouTube’s player script (AB#190)', async ({ page }) => {
    const asked = await standInYouTube(page);
    // Hold YouTube's player script back until the test lets it go.
    let release;
    const held = new Promise(r => { release = r; });
    await page.route(/^https:\/\/www\.youtube\.com\/iframe_api/, async route => {
      await held;
      return route.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_YT });
    });
    await openOn(page, TUESDAY);
    const song = await openSong(page, 'o-come-o-come-emmanuel');
    await song.locator('[data-play]').click();
    // The frame is already on its way while the script is still held back.
    await expect(song.locator('iframe')).toHaveCount(1);
    await expect.poll(() => asked.some(u => u.startsWith('https://www.youtube-nocookie.com/embed/7xtpJ4Q_Q-4'))).toBe(true);
    await expect(song.locator('.pl-controls')).toBeHidden();
    // Once the script arrives, it takes hold of that same frame.
    release();
    await expect(song.locator('.pl-controls')).toBeVisible();
    await expect(song.locator('iframe')).toHaveCount(1);
    expect(await page.evaluate(() => window.__yt.length === 1 && window.__yt[0].el.tagName)).toBe('IFRAME');
  });

  test('speed, the A–B loop and restart drive the player', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    const song = await openSong(page, 'o-come-o-come-emmanuel');
    await song.locator('[data-play]').click();
    await expect(song.locator('.pl-controls')).toBeVisible();
    const yt = () => page.evaluate(() => { const p = window.__yt[window.__yt.length - 1]; return { t: p.t, rate: p.rate, seeks: p.seeks }; });

    await song.getByRole('button', { name: '0.5×' }).click();
    expect((await yt()).rate).toBe(0.5);
    await expect(song.getByRole('button', { name: '0.5×' })).toHaveAttribute('aria-pressed', 'true');

    await expect(song.getByRole('button', { name: 'Loop' })).toBeDisabled();
    await page.evaluate(() => { window.__yt[0].t = 12; });
    await song.getByRole('button', { name: 'Set A' }).click();
    await page.evaluate(() => { window.__yt[0].t = 19.5; });
    await song.getByRole('button', { name: 'Set B' }).click();
    await expect(song.locator('.pl-ab')).toHaveText('A 0:12 · B 0:19 · looping');
    // Playing on past B goes back to A.
    await page.evaluate(() => { window.__yt[0].t = 19.6; });
    await expect.poll(async () => (await yt()).t).toBe(12);

    await song.getByRole('button', { name: 'Loop' }).click(); // off
    await expect(song.getByRole('button', { name: 'Loop' })).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(() => { window.__yt[0].t = 40; });
    await song.getByRole('button', { name: 'Restart' }).click();
    expect((await yt()).t).toBe(0);
  });

  test('a video that can only play on YouTube gives way to "Open in YouTube"', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    const song = await openSong(page, 'o-come-o-come-emmanuel');
    await song.locator('[data-play]').click();
    await expect(song.locator('.pl-controls')).toBeVisible();
    await page.evaluate(() => window.__yt[0].fail(150));
    await expect(song.locator('.pl-fallback')).toContainText('This video can only be played on YouTube.');
    await expect(song.locator('.pl-fallback a')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=7xtpJ4Q_Q-4');
    await expect(song.locator('iframe')).toHaveCount(0);
  });

  test('one player at a time', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    const first = await openSong(page, 'o-come-o-come-emmanuel');
    await first.locator('[data-play]').click();
    await expect(first.locator('iframe')).toHaveCount(1);
    const second = await openSong(page, 'jesus-come-to-us');
    await second.locator('[data-play]').click();
    await expect(second.locator('iframe')).toHaveCount(1);
    await expect(page.locator('iframe')).toHaveCount(1);
    await expect(first.locator('[data-play]')).toBeVisible();
    expect(await page.evaluate(() => window.__yt[0].destroyed)).toBe(true);
  });

  test('a video put away, with its tab or by folding its song, stops', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    const song = await openSong(page, 'o-come-o-come-emmanuel');
    await song.locator('[data-play]').click();
    await expect(song.locator('.pl-controls')).toBeVisible();
    await tab(page, 'Songs').click();
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(await page.evaluate(() => window.__yt[0].destroyed)).toBe(true);

    await tab(page, 'Mass').click();
    await song.locator('[data-play]').click();
    await expect(song.locator('.pl-controls')).toBeVisible();
    await song.locator('.line').click(); // fold it
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(await page.evaluate(() => window.__yt[1].destroyed)).toBe(true);
  });

  test('a song with two versions offers both', async ({ page }) => {
    await openOn(page, TUESDAY);
    await tab(page, 'Songs').click();
    const song = page.locator('#library [data-song="stay-awake"]');
    await song.locator('.line').click();
    await expect(song.locator('[data-play]')).toHaveText(['Play the video (version 1)', 'Play the video (version 2)']);
    await expect(song.locator('a.yt')).toHaveCount(2);
  });
});

// ── Under the live site's own rules ────────────────────────────────────────
test.describe("under the live site's rules", () => {
  test('the choir rules add YouTube to the site-wide policy and nothing else; other pages keep it out', () => {
    const global = CONFIG.globalHeaders['Content-Security-Policy'];
    const choir = headersFor('/choir/')['Content-Security-Policy'];
    expect(global).not.toMatch(/youtube/);
    expect(headersFor('/ordo.html')['Content-Security-Policy']).toBe(global);
    const expected = global
      .replace(/(script-src [^;]*)/, '$1 https://www.youtube.com')
      .replace(/(frame-src [^;]*)/, '$1 https://www.youtube-nocookie.com https://www.youtube.com');
    expect(choir).toBe(expected);
    expect(headersFor('/choir')['Content-Security-Policy']).toBe(expected);       // no slash: Azure serves the page there too
    expect(headersFor('/choir/about.html')['X-Robots-Tag']).toBe('noindex');
    expect(headersFor('/choir/songs.json')['X-Robots-Tag']).toBe('noindex');
    expect(headersFor('/choir/songs.json')['Cache-Control']).toBe('no-cache');
  });

  test('a tapped video is allowed, and YouTube is told only "machinachristi.com"', async ({ page }) => {
    await serveLive(page);
    let referer = null;
    await page.route(/^https:\/\/www\.youtube\.com\/iframe_api/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_YT }));
    await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, r => {
      referer = r.request().headers().referer || null;
      return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stand-in</title>' });
    });
    await page.route(url => !/^https:\/\/(machinachristi\.com|www\.youtube\.com|www\.youtube-nocookie\.com)$/.test(url.origin) && /^https?:/.test(url.protocol), r => r.abort());
    await page.addInitScript(() => {
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', e => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto(`${LIVE}/choir/`);
    const song = await openSong(page, 'o-come-o-come-emmanuel');
    await song.locator('[data-play]').click();
    await expect(song.locator('.pl-controls')).toBeVisible();
    await expect.poll(() => referer).toBe(`${LIVE}/`);
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
  });
});

// ── The Mass's colour ──────────────────────────────────────────────────────
// Every page of the site wears the Church's season (assets/season.js asks the
// site's API, on the live site only). Cantate wears the colour of the Mass
// it prepares for: rose for Gaudete Sunday, violet the rest of Advent, white
// for Christmas night (said on the 24th, still Advent by the calendar).
test.describe("the Mass's colour", () => {
  const SEASON = {
    '2026-12-24': { date: '2026-12-24', season: { key: 'advent', name: 'Advent', week: 4 }, celebration: null, color: 'violet' },
    '2026-12-25': { date: '2026-12-25', season: { key: 'christmas', name: 'Christmas', week: null }, celebration: { name: 'The Nativity of the Lord', rank: 'SOLEMNITY', optional: false, color: 'white' }, color: 'white' },
    '2026-12-13': { date: '2026-12-13', season: { key: 'advent', name: 'Advent', week: 3 }, celebration: null, color: 'rose' },
    '2026-12-20': { date: '2026-12-20', season: { key: 'advent', name: 'Advent', week: 4 }, celebration: null, color: 'violet' },
  };
  async function live(page, opts) {
    await serveLive(page, opts);
    const asked = [];
    await page.route(`${API}/**`, route => {
      const url = new URL(route.request().url());
      const date = url.searchParams.get('date');
      asked.push(date);
      if (url.pathname !== '/api/season' || !SEASON[date]) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': LIVE }, body: JSON.stringify(SEASON[date]) });
    });
    await page.route(url => ![LIVE, API].includes(url.origin) && /^https?:/.test(url.protocol), r => r.abort());
    return asked;
  }

  test('it asks for the Sunday it shows, never the weekday, and wears its colour', async ({ page }) => {
    const asked = await live(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto(`${LIVE}/choir/`);
    await expect(page.locator('html')).toHaveAttribute('data-season-color', 'rose');
    await expect(page.locator('.subtitle')).toHaveCSS('color', 'rgb(226, 150, 178)');
    expect(asked).toEqual(['2026-12-13']);
    // On Monday the page moves on to the next Sunday, and so does its colour.
    await page.clock.setFixedTime(new Date('2026-12-14T08:00:00'));
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-season-color', 'violet');
    expect(asked.at(-1)).toBe('2026-12-20');
    // Christmas night is said on the 24th but wears Christmas white.
    await page.clock.setFixedTime(new Date('2026-12-21T08:00:00'));
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-season-color', 'white');
    expect(asked.at(-1)).toBe('2026-12-25');
    expect(asked).not.toContain('2026-12-24');
  });

  test("when this week's songs aren't in yet, the colour follows the Sunday on show", async ({ page }) => {
    const data = JSON.parse(JSON.stringify(DATA));
    data.masses = data.masses.filter(s => s.date !== '2026-12-13');
    const asked = await live(page, { data });
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto(`${LIVE}/choir/`);
    await expect(page.locator('#sunday-name')).toHaveText('4th Sunday of Advent');
    await expect(page.locator('html')).toHaveAttribute('data-season-color', 'violet');
    expect(asked.at(-1)).toBe('2026-12-20');
  });

  test('About Cantate wears the coming Sunday’s colour too', async ({ page }) => {
    const asked = await live(page);
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto(`${LIVE}/choir/about.html`);
    await expect(page.locator('html')).toHaveAttribute('data-season-color', 'rose');
    expect(asked).toEqual(['2026-12-13']);
  });

  for (const scheme of ['dark', 'light']) {
    test(`in every season's colour, "Sing to the Lord" stands out at least 4.5 to 1 (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openOn(page, TUESDAY);
      // The same colours season.js uses.
      const RGB = { green: '120, 178, 116', violet: '156, 118, 206', rose: '226, 150, 178', white: '238, 232, 214', red: '206, 74, 64' };
      const found = await page.evaluate(RGB => {
        const rgb = s => s.match(/rgba?\(([^)]+)\)/)[1].split(',').map(Number);
        const lum = c => {
          const a = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
          return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
        };
        const root = document.documentElement;
        return Object.entries(RGB).map(([name, value]) => {
          root.style.setProperty('--season', value);
          root.dataset.season = 'advent';
          root.dataset.seasonColor = name;
          const ink = rgb(getComputedStyle(document.querySelector('.subtitle')).color);
          // Behind it: the page, under the season's glow at its strongest.
          const bg = rgb(getComputedStyle(document.body).backgroundColor);
          const glow = rgb(getComputedStyle(root).getPropertyValue('--glow'));
          const under = bg.slice(0, 3).map((v, i) => v * (1 - glow[3]) + glow[i] * glow[3]);
          const L1 = lum(ink), L2 = lum(under);
          return { name, ink: ink.join(','), ratio: (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05) };
        });
      }, RGB);
      for (const f of found) expect(f.ratio, f.name).toBeGreaterThanOrEqual(4.5);
      expect(new Set(found.map(f => f.ink)).size, 'each season has its own shade').toBe(5);
    });
  }
});

// ── Practice tools ─────────────────────────────────────────────────────────
test.describe('practice tools', () => {
  // A stand-in sound engine that notes every sound it is asked to make, and
  // when, on a clock that runs with the page.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const log = (window.__sounds = []);
      const t0 = performance.now();
      class Param { constructor(v) { this.value = v; } setValueAtTime() {} exponentialRampToValueAtTime() {} linearRampToValueAtTime() {} cancelScheduledValues() {} setTargetAtTime(v) { this.value = v; } }
      class Node { connect(n) { return n; } disconnect() {} }
      class Osc extends Node { constructor() { super(); this.type = 'sine'; this.frequency = new Param(440); } start(t) { log.push({ type: this.type, f: this.frequency.value, t }); } stop() {} }
      class Gain extends Node { constructor() { super(); this.gain = new Param(1); } }
      class Filter extends Node { constructor() { super(); this.type = 'lowpass'; this.frequency = new Param(350); this.Q = new Param(1); } }
      window.AudioContext = class {
        constructor() { this.state = 'running'; this.destination = new Node(); }
        get currentTime() { return (performance.now() - t0) / 1000; }
        createOscillator() { return new Osc(); }
        createGain() { return new Gain(); }
        createBiquadFilter() { return new Filter(); }
        resume() { return Promise.resolve(); }
      };
    });
  });

  test('the metronome books its clicks exactly on the beat, beat 1 accented', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: { 'choir.tools': { bpm: 120, beats: 3 } } });
    await expect(page.locator('#bpm')).toContainText('120');
    await page.locator('[data-t="metro"]').click();
    await expect(page.locator('[data-t="metro"]')).toHaveText('Stop');
    await page.waitForTimeout(1700);
    await page.locator('[data-t="metro"]').click();
    await expect(page.locator('[data-t="metro"]')).toHaveText('Start metronome');
    const clicks = await page.evaluate(() => window.__sounds.filter(s => s.type === 'square'));
    expect(clicks.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < clicks.length; i++) expect(clicks[i].t - clicks[i - 1].t).toBeCloseTo(0.5, 6);
    expect(clicks.slice(0, 4).map(c => c.f)).toEqual([1760, 1100, 1100, 1760]);
  });

  test('the metronome keeps time beside a playing video, on every tab', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    const song = await openSong(page, 'o-come-o-come-emmanuel');
    await song.locator('[data-play]').click();
    await expect(song.locator('.pl-controls')).toBeVisible();
    const metro = page.locator('[data-t="metro"]');
    await metro.click();
    await expect(metro).toHaveText('Stop');
    await expect(page.locator('#metro')).toHaveClass(/running/);
    await expect(song.locator('iframe')).toHaveCount(1);   // the video plays on
    for (const name of ['Songs', 'Voice', 'Guide', 'Mass']) {
      await tab(page, name).click();
      await expect(metro, name).toBeVisible();
      await expect(metro, name).toHaveText('Stop');
    }
    await metro.click();
    await expect(metro).toHaveText('Start metronome');
  });

  test('a tap on the tempo opens the settings: − and +, a slider, beats in a bar', async ({ page }) => {
    await openOn(page, TUESDAY);
    const tempo = page.locator('.bar .tempo');
    const drawer = page.locator('#metro-more');
    await expect(drawer).toBeHidden();
    await tempo.click();
    await expect(drawer).toBeVisible();
    await expect(tempo).toHaveAttribute('aria-expanded', 'true');
    await drawer.locator('[data-t="bpm-up"]').click();
    await expect(page.locator('#bpm')).toHaveText('73');
    await drawer.locator('[data-beats="3"]').click();
    await expect(page.locator('#beat-dots i')).toHaveCount(3);
    await drawer.getByRole('button', { name: 'Done' }).click();
    await expect(drawer).toBeHidden();
    await tempo.click();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('choir.tools')))).toMatchObject({ bpm: 73, beats: 3 });
  });

  test('tap tempo sets the speed from the gaps between taps', async ({ page }) => {
    await page.addInitScript(() => { let t = 0; performance.now = () => t; window.__tick = ms => { t += ms; }; });
    await openOn(page, TUESDAY);
    for (let i = 0; i < 4; i++) {
      await page.locator('[data-t="tap"]').click();
      await page.evaluate(() => window.__tick(600));
    }
    await expect(page.locator('#bpm')).toContainText('100');
  });

  test('before a part is chosen, the warm-up and the held note work, from C3', async ({ page }) => {
    await openOn(page, TUESDAY);
    await tab(page, 'Voice').click();
    await expect(page.locator('[data-part][aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('#part-none')).toBeVisible();
    await expect(page.locator('#warm-range')).toHaveText(', from C3 up to F3');
    await expect(page.locator('#note')).toContainText('C3');
    await page.locator('[data-t="warm"]').click();
    await expect(page.locator('#warm-status')).toContainText('Round 1 of 11 · starts on C3');
    await page.locator('[data-t="warm"]').click();
    await page.locator('[data-t="drone"]').click();
    await expect(page.locator('[data-t="drone"]')).toHaveText('Stop');
    await page.locator('[data-t="drone"]').click();
    // Choosing a part just moves them to its range.
    await page.getByRole('button', { name: 'Soprano', exact: true }).click();
    await expect(page.locator('#part-none')).toBeHidden();
    await expect(page.locator('#warm-range')).toHaveText(', from C4 up to F4');
    await expect(page.locator('#note')).toContainText('C4');
  });

  test('each part warms up in its own range, and the choice is kept', async ({ page }) => {
    await openOn(page, TUESDAY);
    await tab(page, 'Voice').click();
    const rounds = () => page.evaluate(() => window.mcChoirTools.warmup.rounds.map(window.mcChoirTools.noteName));
    const want = {
      Soprano: ['C4', 'F4', 'C4'], Alto: ['G3', 'C4', 'G3'], Tenor: ['C3', 'F3', 'C3'], Bass: ['A2', 'D3', 'A2'],
    };
    for (const [name, [low, high]] of Object.entries(want)) {
      await page.getByRole('button', { name, exact: true }).click();
      await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
      const r = await rounds();
      expect([r[0], r[5], r[10]], name).toEqual([low, high, low]);
      await expect(page.locator('#warm-range')).toHaveText(`, from ${low} up to ${high}`);
      await expect(page.locator('#note')).toContainText(low);   // the held note starts on the part's first note
    }
    await page.getByRole('button', { name: 'Alto', exact: true }).click();
    await page.reload(); // (the address keeps the Voice tab)
    await expect(page.getByRole('button', { name: 'Alto', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#warm-range')).toHaveText(', from G3 up to C4');
    await expect(page.locator('#part-none')).toBeHidden();
  });

  test('the bass warm-up climbs a half step a round from A2 to D3 and comes back down', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: { 'choir.tools': { part: 'bass' } } });
    await tab(page, 'Voice').click();
    const plan = await page.evaluate(() => {
      const w = window.mcChoirTools.warmup;
      return { rounds: w.rounds.map(window.mcChoirTools.noteName), pattern: w.pattern };
    });
    expect(plan.rounds).toEqual(['A2', 'B♭2', 'B2', 'C3', 'C♯3', 'D3', 'C♯3', 'C3', 'B2', 'B♭2', 'A2']);
    expect(plan.pattern).toEqual([0, 2, 4, 5, 7, 5, 4, 2, 0]); // 1-2-3-4-5-4-3-2-1
    await page.locator('[data-t="warm"]').click();
    await expect(page.locator('#warm-status')).toContainText('Round 1 of 11 · starts on A2');
    await page.locator('[data-t="warm"]').click();
    const notes = await page.evaluate(() => window.__sounds.filter(s => s.type === 'sawtooth'));
    expect(notes[0].f).toBeCloseTo(110, 3); // A2
  });

  test('the held note plays the chosen note and moves by half steps', async ({ page }) => {
    await openOn(page, TUESDAY);
    await tab(page, 'Voice').click();
    await page.getByRole('button', { name: 'Bass', exact: true }).click();
    await expect(page.locator('#note')).toContainText('A2');
    await page.locator('[data-t="note-up"]').click();
    await page.locator('[data-t="note-up"]').click();
    await expect(page.locator('#note')).toContainText('B2');
    await page.locator('[data-t="drone"]').click();
    await expect(page.locator('[data-t="drone"]')).toHaveText('Stop');
    const f = await page.evaluate(() => window.__sounds.filter(s => s.type === 'sawtooth').pop().f);
    expect(f).toBeCloseTo(123.47, 1); // B2
    await page.locator('[data-t="drone"]').click();
    await expect(page.locator('[data-t="drone"]')).toHaveText('Play');
  });

  test('leaving the Voice tab stops the warm-up and the held note', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: { 'choir.tools': { part: 'bass' } } });
    const running = () => page.evaluate(() => [window.mcChoirTools.warmup.running, window.mcChoirTools.drone.running]);
    await tab(page, 'Voice').click();
    await page.locator('[data-t="warm"]').click();
    await expect(page.locator('[data-t="warm"]')).toHaveText('Stop');
    await tab(page, 'Guide').click();
    expect(await running()).toEqual([false, false]);
    await expect(page.locator('[data-t="warm"]')).toHaveText('Start');

    await tab(page, 'Voice').click();
    await page.locator('[data-t="drone"]').click();
    await expect(page.locator('[data-t="drone"]')).toHaveText('Stop');
    await tab(page, 'Mass').click();
    expect(await running()).toEqual([false, false]);
    await expect(page.locator('[data-t="drone"]')).toHaveText('Play');
  });
});

// ── About Cantate ──────────────────────────────────────────────────────────
test.describe('About Cantate', () => {
  test('reached from the foot of every tab; its way back leads to Cantate', async ({ page }) => {
    await openOn(page, TUESDAY);
    for (const name of ['Mass', 'Songs', 'Voice', 'Guide']) {
      await tab(page, name).click();
      await expect(page.locator('.about-link'), name).toBeVisible();
    }
    await page.locator('.about-link').click();
    await page.waitForURL('**/choir/about.html');
    await expect(page).toHaveTitle('Cantate · About · Machina Christi');
    const back = page.locator('a[data-back]');
    await expect(back).toHaveText('‹ cantate');
    await back.click();
    await page.waitForURL('**/choir/');
  });

  test('the name, singing as prayer, and how it is made, each with its source', async ({ page }) => {
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto('/choir/about.html');
    await expect(page.locator('h2')).toHaveText(['The name', 'Singing is prayer', 'How it is made']);
    await expect(page.locator('blockquote')).toHaveText([
      'Sing to the Lord a new song; sing to the Lord, all the earth.',
      'He who sings prays twice.',
    ]);
    await expect(page.locator('figcaption a')).toHaveText(['Psalm 96:1', 'Catechism of the Catholic Church, 1156']);
    await expect(page.locator('figcaption a').first()).toHaveAttribute('href', 'https://bible.usccb.org/bible/psalms/96');
    await expect(page.locator('figcaption a').last()).toHaveAttribute('href', /^https:\/\/www\.vatican\.va\/content\/catechism\/en\/part_two\/section_one\/chapter_two\/article_1\/ii_how_is_the_liturgy_celebrated\.html$/);
    const words = await page.locator('.wrap').textContent();
    expect(words).toContain('the psalm’s first word in Latin');
    expect(words).toContain('Claude, an AI');
    expect(words).toContain('“Found by Claude, confirm at rehearsal”');
    expect(words).toContain('never the words of a song');
    expect(words).toContain('nothing about them is sent anywhere');
    await expect(page.locator('a.enter')).toHaveAttribute('href', '/choir/');
  });

  for (const scheme of ['dark', 'light']) {
    test(`readable (${scheme}): 14px or more, 4.5 to 1 or more, every link a full thumb`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/choir/about.html');
      expect(await page.evaluate(TINY)).toEqual([]);
      expect(await page.evaluate(FAINT)).toEqual([]);
      expect(await page.evaluate(SMALL, 'a')).toEqual([]);
    });
  }
});

// ── On Build's Projects card, and ready for the home screen ───────────────
test.describe("on Build's Projects card, and ready for the home screen", () => {
  test('Build is the one page that links to it; search engines are still asked not to list it', () => {
    for (const f of ['index.html', 'about.html']) {
      expect(fs.readFileSync(path.join(ROOT, 'choir', f), 'utf8'), f).toContain('<meta name="robots" content="noindex" />');
    }
    expect(fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')).not.toMatch(/choir/i);
    expect(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8')).not.toMatch(/choir/i);
    const pages = [
      ...fs.readdirSync(ROOT).filter(f => f.endsWith('.html')),
      ...fs.readdirSync(path.join(ROOT, 'pray')).filter(f => f.endsWith('.html')).map(f => `pray/${f}`),
      ...fs.readdirSync(path.join(ROOT, 'assets')).filter(f => f.endsWith('.js')).map(f => `assets/${f}`),
      'workshop/glass.json',
    ];
    const linking = pages.filter(f => /href="\/choir\//.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
    expect(linking).toEqual(['build.html']);
  });

  test('opens from Build, and its way back leads there', async ({ page }) => {
    await page.clock.setFixedTime(new Date(TUESDAY));
    await page.goto('/build.html');
    await page.locator('#projects .project[href="/choir/"]').click();
    await page.waitForURL('**/choir/');
    const back = page.locator('a[data-back]');
    await expect(back).toHaveText('‹ build');
    await back.click();
    await page.waitForURL('**/build.html');
  });

  test('the home-screen settings and icons are in place, named Cantate', async ({ request, page }) => {
    const manifest = await (await request.get('/choir/manifest.webmanifest')).json();
    expect(manifest.name).toBe('Cantate');
    expect(manifest.short_name).toBe('Cantate');
    expect(manifest.start_url).toBe('/choir/');
    expect(manifest.display).toBe('standalone');
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
    const png = fs.readFileSync(path.join(ROOT, 'choir', 'icon-180.png'));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
    await page.goto('/choir/');
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/choir/icon-180.png');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/choir/manifest.webmanifest');
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Cantate');
  });

  // Each tab with everything open (other Sundays, every song, notes, the
  // questions to confirm), then the metronome's settings.
  async function everyView(page, look) {
    const found = [];
    for (const name of ['Mass', 'Songs', 'Voice', 'Guide']) {
      await tab(page, name).click();
      const panel = page.locator('[role="tabpanel"]:not([hidden])');
      await panel.locator('details').evaluateAll(ds => ds.forEach(d => { d.open = true; }));
      await expect.poll(() => panel.locator('[data-board]:empty').count(), `${name}: other Masses drawn`).toBe(0);
      await panel.locator('.confirm-chip[aria-expanded="false"]').evaluateAll(bs => bs.forEach(b => { if (!b.hidden) b.click(); }));
      await panel.locator('.line[aria-expanded="false"]').evaluateAll(bs => bs.forEach(b => b.click()));
      await panel.locator('[data-notes-open][aria-expanded="false"]').evaluateAll(bs => bs.forEach(b => b.click()));
      await page.evaluate(() => document.activeElement && document.activeElement.blur()); // (typing hides the bar)
      found.push(...(await look()).map(f => `${name}: ${f}`));
    }
    await page.locator('.bar .tempo').click();
    await expect(page.locator('#metro-more')).toBeVisible();
    found.push(...(await look()).map(f => `metronome settings: ${f}`));
    return [...new Set(found)];
  }
  const EVERYTHING = { 'choir.tools': { part: 'soprano' }, ...TRACKING };

  test('big thumbs: every button answers a tap anywhere in a 44px square, on every tab', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: EVERYTHING });
    const small = await everyView(page, () => page.evaluate(SMALL,
      'button, summary, a.yt, a.back, a.about-link, .week a, input[type="search"], label.track, [role="tab"]'));
    expect(small).toEqual([]);
  });

  test('readable on a phone: no words smaller than 14px, on every tab', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: EVERYTHING });
    expect(await everyView(page, () => page.evaluate(TINY))).toEqual([]);
  });

  for (const scheme of ['dark', 'light']) {
    test(`weak eyes (${scheme}): every word stands out at least 4.5 to 1`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openOn(page, TUESDAY, { storage: EVERYTHING });
      expect(await everyView(page, () => page.evaluate(FAINT))).toEqual([]);
    });
  }
});
