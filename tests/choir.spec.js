// Choir practice (/choir/, AB#184): an unlisted page for practising the
// coming Sunday's songs.
//
// The promises checked here:
//  - the data file is well formed, so a weekly update can't quietly break it;
//  - the page opens on the coming Sunday by the phone's own date, marks new
//    songs, and shares them out over the days left;
//  - ticks and notes stay on the phone, and the page still works if storage
//    is refused;
//  - nothing is asked of YouTube until a video is tapped; then the player
//    gets speed, an A–B loop and restart, and gives way to "Open in YouTube"
//    when a video can't play here;
//  - under the live site's own rules (its security policy, and Cloudflare's
//    "referrer only within the site"), the frame is allowed and tells YouTube
//    just "machinachristi.com", which its player needs (else: Error 153);
//  - the metronome's clicks are booked exactly on the beat;
//  - a voice part sets the warm-up's and held note's notes, and is kept;
//  - it is on Build's Projects card, with a way back there, and still asks
//    search engines not to list it.
//
// YouTube is never reached: a stand-in player answers for it.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'choir', 'songs.json'), 'utf8'));
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'staticwebapp.config.json'), 'utf8'));
const LIVE = 'https://machinachristi.com';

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
  await expect(page.locator('#songs .song').first()).toBeVisible();
}

const planRows = page => page.locator('#plan li').evaluateAll(lis => lis.map(li => li.innerText.replace(/\s+/g, ' ').trim()));

// ── The data ───────────────────────────────────────────────────────────────
test.describe('the song data', () => {
  const songIds = new Set(DATA.songs.map(s => s.id));
  const isDate = k => /^\d{4}-\d{2}-\d{2}$/.test(k) && new Date(`${k}T12:00:00Z`).toISOString().slice(0, 10) === k;
  const used = new Set([
    ...DATA.sundays.flatMap(s => s.parts.flatMap(p => p.songIds)),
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

  test('every Sunday is a real Sunday, in order, and names only songs that exist', () => {
    const KEYS = ['date', 'name', 'parts', 'flags'];
    const dates = DATA.sundays.map(s => s.date);
    expect([...dates].sort()).toEqual(dates);
    expect(new Set(dates).size).toBe(dates.length);
    for (const s of DATA.sundays) {
      expect(Object.keys(s).filter(k => !KEYS.includes(k)), `${s.date}: unknown fields`).toEqual([]);
      expect(isDate(s.date), s.date).toBe(true);
      expect(new Date(`${s.date}T12:00:00Z`).getUTCDay(), `${s.date} is not a Sunday`).toBe(0);
      expect(s.name).toBeTruthy();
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
    // Seasons don't overlap, so a Sunday has one set of Mass parts.
    const sorted = [...DATA.massParts].sort((a, b) => (a.from < b.from ? -1 : 1));
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].from > sorted[i - 1].to).toBe(true);
  });

  test('every song is used somewhere, and nothing but titles, credits and IDs is kept', () => {
    expect([...songIds].filter(id => !used.has(id)), 'songs no Sunday or season uses').toEqual([]);
    const { _about, ...rest } = DATA;                         // (the file's own description says "no lyrics")
    const text = JSON.stringify(rest);
    expect(text).not.toMatch(/lyric|https?:\/\//i);           // no words of songs, no links (IDs only)
    // The words people wrote (not dates or IDs): no email addresses, no phone numbers.
    const words = [
      ...DATA.songs.flatMap(s => [s.title, s.credit, s.note]),
      ...DATA.massParts.flatMap(m => [m.season, m.setting, m.credit, m.note, ...m.parts.map(p => p.moment)]),
      ...DATA.sundays.flatMap(s => [s.name, ...s.parts.map(p => p.moment), ...(s.flags || [])]),
    ].filter(Boolean).join('\n');
    expect(words).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(words).not.toMatch(/\+?\d[\d\s().-]{7,}\d/);
  });
});

// ── Which Sunday, what's new, and the week's plan ─────────────────────────
test.describe('the coming Sunday', () => {
  test('on a Tuesday, it opens on the coming Sunday, with its notes to confirm', async ({ page }) => {
    await openOn(page, TUESDAY);
    await expect(page.locator('#sunday-name')).toHaveText('3rd Sunday of Advent');
    await expect(page.locator('#sunday-date')).toHaveText('Sunday, December 13, 2026');
    await expect(page.locator('#heads-up')).toBeHidden();
    await expect(page.locator('#flags li')).toHaveCount(2);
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
    data.sundays = data.sundays.filter(s => s.date !== '2026-12-13');
    await page.route('**/choir/songs.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(data) }));
    await openOn(page, TUESDAY);
    await expect(page.locator('#sunday-name')).toHaveText('4th Sunday of Advent');
    await expect(page.locator('#heads-up')).toHaveText(/songs for Sun, Dec 13 aren’t in yet/);
  });

  test('after the last Sunday with songs, it says none are in yet', async ({ page }) => {
    await openOn(page, '2026-12-22T09:00:00');
    await expect(page.locator('#heads-up')).toHaveText(/songs for Sun, Dec 27 aren’t in yet/);
    await expect(page.locator('#plan-section')).toBeHidden();
    await expect(page.locator('#today')).toBeHidden();
  });

  test('a song is "New" only the first Sunday it is sung, and found links say so', async ({ page }) => {
    await openOn(page, TUESDAY);
    const tags = await page.locator('#songs .song').evaluateAll(cards => cards.map(c => [c.querySelector('h3').textContent, c.querySelector('.tag.new') !== null]));
    expect(tags).toEqual([
      ['O Come, O Come, Emmanuel', true],
      ['Jesus, Come to Us', true],
      ['Our Blessing Cup', true],
      ['O Word of God', true],
      ['Ready the Way', false],          // sung on Dec 6 too
    ]);
    await expect(page.locator('#song-heritage-holy .tag.found')).toHaveText('Found by Claude, confirm at rehearsal');
    await expect(page.locator('#song-heritage-amen .tag')).toHaveCount(0);
    await expect(page.locator('#songs .part').nth(2).locator('.joiner')).toHaveText('and');
  });

  test("the week's plan: one new song a day, a review each day, a run-through when they're done", async ({ page }) => {
    await openOn(page, TUESDAY);
    const rows = await planRows(page);
    expect(rows).toHaveLength(5); // Tuesday to Saturday
    expect(rows.map(r => r.match(/Learn: ([^R]+?)(?= Review|$)/)?.[1] || r.match(/Run through[^R]*/)[0].trim())).toEqual([
      'O Come, O Come, Emmanuel', 'Jesus, Come to Us', 'Our Blessing Cup', 'O Word of God', 'Run through this week’s new songs',
    ]);
    for (const r of rows) expect(r).toMatch(/Review: \S/);
    await expect(page.locator('#plan li.is-today')).toHaveCount(1);
    await expect(page.locator('#today')).toContainText('O Come, O Come, Emmanuel');
  });

  test('short of days, the plan doubles up; on the Sunday it is all of them at once', async ({ page }) => {
    await openOn(page, '2026-12-11T08:00:00'); // Friday
    expect(await planRows(page)).toEqual([
      expect.stringMatching(/^FRI, DEC 11.*Learn: O Come, O Come, Emmanuel, Jesus, Come to Us Review/i),
      expect.stringMatching(/^SAT, DEC 12.*Learn: Our Blessing Cup, O Word of God Review/i),
    ]);
    await page.clock.setFixedTime(new Date('2026-12-13T08:00:00'));
    await page.reload();
    const rows = await planRows(page);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatch(/Learn: O Come, O Come, Emmanuel, Jesus, Come to Us, Our Blessing Cup, O Word of God/);
  });

  test('a song ticked before today leaves the plan; one ticked today stays as today\'s', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: { 'choir.song.o-come-o-come-emmanuel': { practiced: true, on: '2026-12-07', notes: '' } } });
    expect((await planRows(page))[0]).toMatch(/Learn: Jesus, Come to Us/);
    await page.locator('#song-jesus-come-to-us [data-practiced]').check();
    const rows = await planRows(page);
    expect(rows[0]).toMatch(/Learn: Jesus, Come to Us ✓/);
    expect(rows[1]).toMatch(/Learn: Our Blessing Cup/);
  });
});

// ── Ticks and notes ────────────────────────────────────────────────────────
test.describe("this phone's notebook", () => {
  test('a tick and a note are kept, and every copy of the song agrees', async ({ page }) => {
    await openOn(page, TUESDAY);
    const card = page.locator('#song-ready-the-way');
    await card.locator('[data-practiced]').check();
    await card.locator('[data-notes]').fill('breathe before the last line');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('choir.song.ready-the-way')))).toEqual({
      practiced: true, on: '2026-12-08', notes: 'breathe before the last line',
    });
    const inLibrary = page.locator('#library [data-song="ready-the-way"]');
    await expect(inLibrary.locator('[data-practiced]')).toBeChecked();
    await expect(inLibrary.locator('[data-notes]')).toHaveValue('breathe before the last line');
    await page.reload();
    await expect(page.locator('#song-ready-the-way [data-practiced]')).toBeChecked();
    await expect(page.locator('#song-ready-the-way [data-notes]')).toHaveValue('breathe before the last line');
  });

  test('if the phone refuses storage, the page still works', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      const no = () => { throw new DOMException('refused', 'SecurityError'); };
      Object.defineProperty(window, 'localStorage', { get: no });
    });
    await openOn(page, TUESDAY);
    await page.locator('#song-ready-the-way [data-practiced]').check();
    await expect(page.locator('#plan li')).toHaveCount(5);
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

    const card = page.locator('#song-o-come-o-come-emmanuel');
    await expect(card.locator('a.yt')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=7xtpJ4Q_Q-4');
    await card.locator('[data-play]').click();
    const frame = card.locator('iframe');
    await expect(frame).toHaveCount(1);
    const src = new URL(await frame.getAttribute('src'));
    expect(src.origin).toBe('https://www.youtube-nocookie.com');
    expect(src.pathname).toBe('/embed/7xtpJ4Q_Q-4');
    expect(src.searchParams.get('playsinline')).toBe('1');
    expect(src.searchParams.get('enablejsapi')).toBe('1');
    await expect(frame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    await expect(card.locator('.pl-controls')).toBeVisible();
    await expect(card.locator('a.yt')).toBeVisible(); // "Open in YouTube" stays
  });

  test('speed, the A–B loop and restart drive the player', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    const card = page.locator('#song-o-come-o-come-emmanuel');
    await card.locator('[data-play]').click();
    await expect(card.locator('.pl-controls')).toBeVisible();
    const yt = () => page.evaluate(() => { const p = window.__yt[window.__yt.length - 1]; return { t: p.t, rate: p.rate, seeks: p.seeks }; });

    await card.getByRole('button', { name: '0.5×' }).click();
    expect((await yt()).rate).toBe(0.5);
    await expect(card.getByRole('button', { name: '0.5×' })).toHaveAttribute('aria-pressed', 'true');

    await expect(card.getByRole('button', { name: 'Loop' })).toBeDisabled();
    await page.evaluate(() => { window.__yt[0].t = 12; });
    await card.getByRole('button', { name: 'Set A' }).click();
    await page.evaluate(() => { window.__yt[0].t = 19.5; });
    await card.getByRole('button', { name: 'Set B' }).click();
    await expect(card.locator('.pl-ab')).toHaveText('A 0:12 · B 0:19 · looping');
    // Playing on past B goes back to A.
    await page.evaluate(() => { window.__yt[0].t = 19.6; });
    await expect.poll(async () => (await yt()).t).toBe(12);

    await card.getByRole('button', { name: 'Loop' }).click(); // off
    await expect(card.getByRole('button', { name: 'Loop' })).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(() => { window.__yt[0].t = 40; });
    await card.getByRole('button', { name: 'Restart' }).click();
    expect((await yt()).t).toBe(0);
  });

  test('a video that can only play on YouTube gives way to "Open in YouTube"', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    const card = page.locator('#song-o-come-o-come-emmanuel');
    await card.locator('[data-play]').click();
    await expect(card.locator('.pl-controls')).toBeVisible();
    await page.evaluate(() => window.__yt[0].fail(150));
    await expect(card.locator('.pl-fallback')).toContainText('This video can only be played on YouTube.');
    await expect(card.locator('.pl-fallback a')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=7xtpJ4Q_Q-4');
    await expect(card.locator('iframe')).toHaveCount(0);
  });

  test('one player at a time', async ({ page }) => {
    await standInYouTube(page);
    await openOn(page, TUESDAY);
    await page.locator('#song-o-come-o-come-emmanuel [data-play]').click();
    await expect(page.locator('#song-o-come-o-come-emmanuel iframe')).toHaveCount(1);
    await page.locator('#song-jesus-come-to-us [data-play]').click();
    await expect(page.locator('#song-jesus-come-to-us iframe')).toHaveCount(1);
    await expect(page.locator('iframe')).toHaveCount(1);
    await expect(page.locator('#song-o-come-o-come-emmanuel [data-play]')).toBeVisible();
    expect(await page.evaluate(() => window.__yt[0].destroyed)).toBe(true);
  });

  test('a song with two versions offers both', async ({ page }) => {
    await openOn(page, TUESDAY);
    const lib = page.locator('#library details.lib', { hasText: 'Stay Awake' });
    await lib.locator('summary').click();
    await expect(lib.locator('[data-play]')).toHaveText(['Play the video (version 1)', 'Play the video (version 2)']);
    await expect(lib.locator('a.yt')).toHaveCount(2);
  });
});

// ── Under the live site's own rules ────────────────────────────────────────
test.describe("under the live site's rules", () => {
  // Serve the repo as https://machinachristi.com with Azure's headers (the
  // first matching route's on top of the global ones) and the Referrer-Policy
  // Cloudflare adds in front of the site.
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
    expect(headersFor('/choir/songs.json')['X-Robots-Tag']).toBe('noindex');
    expect(headersFor('/choir/songs.json')['Cache-Control']).toBe('no-cache');
  });

  test('a tapped video is allowed, and YouTube is told only "machinachristi.com"', async ({ page }) => {
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
    await page.route(`${LIVE}/**`, route => {
      const p = new URL(route.request().url()).pathname;
      let rel = decodeURIComponent(p);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, headers: { 'content-type': types[path.extname(file)] || 'application/octet-stream', ...headersFor(p) }, body: fs.readFileSync(file) });
    });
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
    await page.locator('#song-o-come-o-come-emmanuel [data-play]').click();
    await expect(page.locator('#song-o-come-o-come-emmanuel .pl-controls')).toBeVisible();
    await expect.poll(() => referer).toBe(`${LIVE}/`);
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
  });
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
    const clicks = await page.evaluate(() => window.__sounds.filter(s => s.type === 'square'));
    expect(clicks.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < clicks.length; i++) expect(clicks[i].t - clicks[i - 1].t).toBeCloseTo(0.5, 6);
    expect(clicks.slice(0, 4).map(c => c.f)).toEqual([1760, 1100, 1100, 1760]);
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

  test('until a part is chosen, the warm-up and the held note ask for one', async ({ page }) => {
    await openOn(page, TUESDAY);
    await expect(page.locator('[data-part][aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('#warm [data-need-part]')).toBeVisible();
    await expect(page.locator('#hold [data-need-part]')).toBeVisible();
    await expect(page.locator('[data-t="warm"]')).toBeHidden();
    await expect(page.locator('[data-t="drone"]')).toBeHidden();
    await expect(page.locator('[data-t="metro"]')).toBeVisible(); // the metronome needs no part
  });

  test('each part warms up in its own range, and the choice is kept', async ({ page }) => {
    await openOn(page, TUESDAY);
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
    await page.reload();
    await expect(page.getByRole('button', { name: 'Alto', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#warm-range')).toHaveText(', from G3 up to C4');
    await expect(page.locator('[data-t="warm"]')).toBeVisible();
  });

  test('the bass warm-up climbs a half step a round from A2 to D3 and comes back down', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: { 'choir.tools': { part: 'bass' } } });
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
});

// ── On Build's Projects card, and ready for the home screen ───────────────
test.describe("on Build's Projects card, and ready for the home screen", () => {
  test('Build is the one page that links to it; search engines are still asked not to list it', () => {
    const html = fs.readFileSync(path.join(ROOT, 'choir', 'index.html'), 'utf8');
    expect(html).toContain('<meta name="robots" content="noindex" />');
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

  test('the home-screen settings and icons are in place', async ({ request, page }) => {
    const manifest = await (await request.get('/choir/manifest.webmanifest')).json();
    expect(manifest.start_url).toBe('/choir/');
    expect(manifest.display).toBe('standalone');
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
    const png = fs.readFileSync(path.join(ROOT, 'choir', 'icon-180.png'));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
    await page.goto('/choir/');
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/choir/icon-180.png');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/choir/manifest.webmanifest');
  });

  test('big thumbs: every button answers a tap anywhere in a 44px square', async ({ page }) => {
    await openOn(page, TUESDAY, { storage: { 'choir.tools': { part: 'soprano' } } });
    const small = await page.$$eval('button, summary, .practiced, a.yt, a.back, input[type="search"]', els => els
      .filter(el => el.offsetParent !== null)
      .map(el => { const r = el.getBoundingClientRect(); return { name: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30), w: r.width, h: r.height }; })
      .filter(b => b.h < 44 || b.w < 44)
      .map(b => `${b.name}: ${Math.round(b.w)}×${Math.round(b.h)}`));
    expect(small).toEqual([]);
  });

  for (const scheme of ['dark', 'light']) {
    test(`weak eyes (${scheme}): every word stands out at least 4.5 to 1`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openOn(page, TUESDAY, { storage: { 'choir.tools': { part: 'tenor' } } }); // every tool showing
      for (const d of await page.locator('details').all()) await d.evaluate(el => { el.open = true; });
      const faint = await page.evaluate(() => {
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
        return [...new Set(out)];
      });
      expect(faint).toEqual([]);
    });
  }
});
