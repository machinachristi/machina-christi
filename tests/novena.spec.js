// Novenas (AB#203): nine days of prayer with a saint, one step at a time.
//
// The calendar on the wall is set by hand in these tests (page.clock), so each
// one stands on the day it is about.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const { novenas } = read('pray/novenas/list.json');
const JOSEPH = read('pray/novenas/st-joseph.json');
const CARLO = read('pray/novenas/st-carlo-acutis.json');
const NINE = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

// Far from London on purpose: a day is the visitor's own day.
test.use({ timezoneId: 'Asia/Bangkok' });

async function open(page, when, query = '', who = 'st-joseph') {
  await page.clock.setFixedTime(new Date(`${when}:00+07:00`));
  await page.goto(`/novena.html?to=${who}${query}`);
  await expect(page.locator('h1, h2').first()).toBeVisible();
}
const plain = s => s.replace(/_/g, '');

const kept = (page, who = 'st-joseph') => page.evaluate(k => localStorage.getItem(k), `novena.${who}`);

test.describe('the words', () => {
  for (const n of novenas) {
    test(`${n.name}: nine days, a prayer with a pause, and sources`, () => {
      expect(n.id).toMatch(/^[a-z0-9-]+$/);
      expect(['his', 'her', 'their']).toContain(n.whose);
      expect(n.symbol.length).toBeGreaterThan(0);
      const w = read(`pray/novenas/${n.id}.json`);
      expect(w.days).toHaveLength(9);
      for (const d of w.days) {
        expect(d.title).toBeTruthy();
        expect(d.text.join(' ').length).toBeGreaterThan(200);
      }
      for (const half of [w.before, w.after]) {
        expect(half.length).toBeGreaterThan(0);
        for (const p of half) { expect(p.heading).toBeTruthy(); expect(p.text.join(' ').length).toBeGreaterThan(40); }
      }
      // The life and the prayers each say where they come from.
      expect(w.life.sources.length).toBeGreaterThan(0);
      const named = [...w.before, ...w.after].filter(p => p.sources);
      expect(named.length).toBeGreaterThan(0);
      for (const s of [w.life, ...named, ...w.days].flatMap(x => x.sources || [])) {
        expect(s.name).toBeTruthy();
        expect(s.url).toMatch(/^https:\/\//);
      }
    });

    test(`${n.name}: the feasts are real days, in order`, () => {
      expect(n.feasts.length).toBeGreaterThan(0);
      expect([...new Set(n.feasts)].sort()).toEqual(n.feasts);
      for (const f of n.feasts) expect(new Date(`${f}T12:00:00Z`).toISOString().slice(0, 10)).toBe(f);
    });

    // A saint whose day isn't in Ordo's calendar yet has no `ordo` name.
    if (n.ordo) test(`${n.name}: the feast is on the day Ordo keeps it`, () => {
      const years = fs.readdirSync(path.join(ROOT, 'ordo')).map(f => (/^calendar-(\d{4})\.json$/.exec(f) || [])[1]).filter(Boolean);
      let checked = 0;
      for (const y of years) {
        const mine = n.feasts.find(f => f.startsWith(y));
        if (!mine) continue;                       // a year before the novenas began
        const day = Object.entries(read(`ordo/calendar-${y}.json`)).find(([, v]) => v.name === n.ordo);
        expect(day && day[0], y).toBe(mine);
        checked++;
      }
      expect(checked).toBeGreaterThan(0);
    });
  }
});

test.describe('the list', () => {
  test('Pray → Novenas → St Joseph, and back again', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-02T20:00:00+07:00'));
    await page.goto('/pray.html');
    await page.locator('#rooms .card[href="/novenas.html"]').click();
    await page.waitForURL('**/novenas.html');
    const cards = page.locator('#novenas .card');
    await expect(cards).toHaveCount(novenas.length);
    const joseph = cards.filter({ hasText: 'St Joseph' });
    await expect(joseph).toContainText('10 – 18 March');
    await joseph.click();
    await page.waitForURL('**/novena.html?to=st-joseph');
    await expect(page.locator('h1')).toHaveText('St Joseph');
    await expect(page.locator('a[data-back]')).toHaveText('‹ novenas');
    await page.locator('a[data-back]').click();
    await page.waitForURL('**/novenas.html');
    await expect(page.locator('a[data-back]')).toHaveText('‹ prayers');
  });

  test('the soonest comes first, and one under way says its day', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-03-12T20:00:00+07:00'));
    const other = { ...novenas[0], id: 'later', name: 'Later', feasts: ['2027-06-20'] };
    const ended = { ...novenas[0], id: 'ended', name: 'Ended', feasts: ['2020-06-20'] };
    await page.route('**/pray/novenas/list.json', r => r.fulfill({ json: { novenas: [ended, other, novenas[0]] } }));
    await page.goto('/novenas.html');
    await expect(page.locator('.card h2')).toHaveText(['St Joseph', 'Later', 'Ended']);
    await expect(page.locator('.card').first()).toContainText('now, until Thu 18 Mar');
  });

  test('the one you are praying stands first, and says your day', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-04T20:00:00+07:00'));
    await page.addInitScript(() => localStorage.setItem('novena.st-carlo-acutis', '2027-01-02'));
    await page.goto('/novenas.html');
    await expect(page.locator('.card').first()).toContainText('St Carlo Acutis');
    await expect(page.locator('.card').first()).toContainText('you are on day three');
    await expect(page.locator('.card').nth(1)).toContainText('10 – 18 March');
  });
});

test.describe('starting, and coming back', () => {
  test('begin today, and the site knows your day when you return', async ({ page }) => {
    await open(page, '2027-01-02T20:00');
    await expect(page.locator('.hint')).toHaveText('for his feast, begin on Wed 10 Mar');
    await page.locator('#page .go').click();
    await expect(page.locator('h1')).toHaveText('Day one');
    expect(await kept(page)).toBe('2027-01-02');
    for (const [d, n] of [['03', 'two'], ['06', 'five'], ['10', 'nine'], ['15', 'nine']]) {   // five days' grace after the ninth
      await open(page, `2027-01-${d}T07:00`);
      await expect(page.locator('h1')).toHaveText(`Day ${n}`);
    }
    await open(page, '2027-01-16T07:00');                     // long over: the first page again
    await expect(page.locator('h1')).toHaveText('St Joseph');
  });

  test('two novenas at once each keep their own day', async ({ page }) => {
    await open(page, '2027-01-02T20:00');
    await page.locator('#page .go').click();
    await open(page, '2027-01-04T20:00', '', 'st-carlo-acutis');
    await page.locator('#page .go').click();
    await open(page, '2027-01-05T20:00');
    await expect(page.locator('h1')).toHaveText('Day four');
    await open(page, '2027-01-05T20:00', '', 'st-carlo-acutis');
    await expect(page.locator('h1')).toHaveText('Day two');
  });

  test('in the days before the feast you can join, or begin at day one', async ({ page }) => {
    await open(page, '2027-03-12T09:00');
    await expect(page.locator('.light.is-lit')).toHaveCount(3);
    await expect(page.locator('.hint')).toHaveText('his feast is Fri 19 Mar');
    await expect(page.locator('#page .go')).toHaveText('Join at day three');
    await page.locator('#page .go').click();
    await expect(page.locator('h1')).toHaveText('Day three');
    expect(await kept(page)).toBe('2027-03-10');
    await page.evaluate(() => localStorage.clear());
    await open(page, '2027-03-12T09:00');
    await page.locator('.quiet[data-from]').click();
    await expect(page.locator('h1')).toHaveText('Day one');
    expect(await kept(page)).toBe('2027-03-12');
  });

  test('"start again" loses nothing until you do begin again', async ({ page }) => {
    await page.addInitScript(() => { if (!localStorage.length) localStorage.setItem('novena.st-joseph', '2027-01-02'); });
    await open(page, '2027-01-05T20:00', '&from=2027-01-02&day=2&step=3');
    await open(page, '2027-01-05T20:00');
    await page.locator('#again').click();
    await expect(page.locator('h1')).toHaveText('St Joseph');
    await page.reload();                                      // a stray tap: still on day four
    await expect(page.locator('h1')).toHaveText('Day four');
    await page.locator('#again').click();
    await page.locator('#page .go').click();
    await expect(page.locator('h1')).toHaveText('Day one');
    expect(await kept(page)).toBe('2027-01-05');
  });

  test('once the ninth day is prayed, the next time begins afresh', async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.length) { sessionStorage.setItem('set', 1); localStorage.setItem('novena.st-joseph', '2027-01-02'); } });
    await open(page, '2027-01-10T20:00', '&from=2027-01-02&step=8');
    await page.locator('#next').click();
    await expect(page.locator('h1')).toHaveText('Nine days prayed');
    expect(await kept(page)).toBe(null);
    await open(page, '2027-01-10T20:05');
    await expect(page.locator('h1')).toHaveText('St Joseph');
  });

  test('with storage switched off it still works, and the address counts the days', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
    await open(page, '2027-01-02T20:00');
    await page.locator('#page .go').click();
    await expect(page.locator('h1')).toHaveText('Day one');
    expect(page.url()).toContain('from=2027-01-02');
    await page.clock.setFixedTime(new Date('2027-01-03T20:00:00+07:00'));
    await page.reload();
    await expect(page.locator('h1')).toHaveText('Day two');
    await page.goto('/novenas.html');
    await expect(page.locator('.card')).toHaveCount(novenas.length);
    expect(errors.filter(e => !/blocked/.test(e))).toEqual([]);
  });
});

test.describe('praying', () => {
  test('a whole day, one step at a time, adding no steps to the way back', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await open(page, '2027-03-12T20:00', '&from=2027-03-10');
    await expect(page.locator('h1')).toHaveText('Day three');
    await expect(page.locator('.under')).toHaveText(JOSEPH.days[2].title);
    await expect(page.locator('.light.is-lit')).toHaveCount(3);
    const before = await page.evaluate(() => history.length);
    await page.locator('#begin').click();
    const seen = [];
    for (let i = 0; i < 8; i++) {
      seen.push(await page.locator('.step h2').textContent());
      if (i === 1) for (const p of JOSEPH.days[2].text) await expect(page.locator('.is-life')).toContainText(plain(p));
      await expect(page.locator('#listen')).toBeVisible({ visible: i !== 3 });   // silence at the intention
      await expect(page.locator('#next')).toHaveText(i === 7 ? 'Amen' : 'Continue');
      await page.locator('#next').click();
    }
    expect(seen).toEqual(['The Sign of the Cross', 'His life', 'The novena prayer', 'your intention', 'The novena prayer', 'The Our Father', 'The Hail Mary', 'Glory Be']);
    await expect(page.locator('h1')).toHaveText('Until tomorrow');
    await expect(page.locator('#bar')).toBeHidden();
    expect(await page.evaluate(() => history.length)).toBe(before);
    expect(errors).toEqual([]);
  });

  test('St Carlo: his own prayers, and no cuts marked in a life told whole', async ({ page }) => {
    await open(page, '2027-01-04T20:00', '&from=2027-01-02', 'st-carlo-acutis');
    await expect(page.locator('.under')).toHaveText(CARLO.days[2].title);
    await page.locator('#begin').click();
    const seen = [];
    for (let i = 0; i < 9; i++) {
      seen.push(await page.locator('.step h2').textContent());
      if (i === 1) {
        for (const p of CARLO.days[2].text) await expect(page.locator('.is-life')).toContainText(p);
        await expect(page.locator('.gap')).toHaveCount(0);
        await expect(page.locator('.credit')).toContainText('told from');
        await expect(page.locator('.credit a')).toHaveCount(CARLO.life.sources.length);
      }
      if (i === 8) await expect(page.locator('.invoke')).toHaveText('Saint Carlo Acutis, pray for us.');
      await page.locator('#next').click();
    }
    expect(seen).toEqual(['The Sign of the Cross', 'His life', 'A visit to Jesus', 'your intention', 'A spiritual communion', 'Soul of Christ', 'The Our Father', 'The Hail Mary', 'Glory Be']);
    await expect(page.locator('h1')).toHaveText('Until tomorrow');
  });

  test('every day opens on its own reading, at midnight and a minute before it', async ({ page }) => {
    for (let i = 0; i < 9; i++) {
      for (const at of ['00:00', '23:59']) {
        await open(page, `2027-03-${10 + i}T${at}`, '&from=2027-03-10');
        await expect(page.locator('h1')).toHaveText(`Day ${NINE[i]}`);
        await expect(page.locator('.under')).toHaveText(JOSEPH.days[i].title);
      }
    }
  });

  test.describe('where the clocks change', () => {
    test.use({ timezoneId: 'America/New_York' });
    test('nine days are still nine days', async ({ page }) => {
      for (const [d, n] of [['13', 'four'], ['14', 'five'], ['15', 'six']]) {   // the clocks go forward on the 14th
        await page.clock.setFixedTime(new Date(`2027-03-${d}T16:00:00Z`));
        await page.goto('/novena.html?to=st-joseph&from=2027-03-10');
        await expect(page.locator('h1')).toHaveText(`Day ${n}`);
      }
    });
  });

  test('a refresh keeps your place; back steps back', async ({ page }) => {
    await open(page, '2027-03-12T20:00', '&from=2027-03-10');
    await page.locator('#begin').click();
    await page.locator('#next').click();
    await page.reload();
    await expect(page.locator('.step h2')).toHaveText('His life');
    await page.locator('#prev').click();
    await expect(page.locator('.step h2')).toHaveText('The Sign of the Cross');
    await page.locator('#prev').click();
    await expect(page.locator('h1')).toHaveText('Day three');
  });

  test('a missed day can be prayed, and leads on to the next', async ({ page }) => {
    await open(page, '2027-03-12T20:00', '&from=2027-03-10');
    await page.locator('button[data-day="2"]').click();
    await expect(page.locator('h1')).toHaveText('Day two');
    await page.locator('#begin').click();
    for (let i = 0; i < 8; i++) await page.locator('#next').click();
    await expect(page.locator('h1')).toHaveText('Day two prayed');
    await page.locator('.go[data-day="3"]').click();
    await expect(page.locator('h1')).toHaveText('Day three');
    expect(page.url()).not.toContain('day=');                 // today's page again, and tomorrow it moves on
  });

  test('days to come stay closed; the ninth ends on the eve of the feast', async ({ page }) => {
    await open(page, '2027-03-12T20:00', '&from=2027-03-10');
    await expect(page.locator('button.light')).toHaveCount(2);
    await open(page, '2027-03-18T20:00', '&from=2027-03-10&step=8');
    await page.locator('#next').click();
    await expect(page.locator('h1')).toHaveText('Nine days prayed');
    await expect(page.locator('.under')).toHaveText('his feast is Fri 19 Mar');
    await open(page, '2027-07-09T20:00', '&from=2027-07-01&step=8');
    await page.locator('#next').click();
    await expect(page.locator('.under')).toHaveText('day nine of nine');
  });

  test('the Thai is one tap away, and stays on', async ({ page }) => {
    await open(page, '2027-03-12T20:00', '&from=2027-03-10&step=6');
    await expect(page.locator('.verse .th').first()).toBeHidden();
    await page.locator('[data-thai]').click();
    await expect(page.locator('.verse .th').first()).toBeVisible();
    await page.locator('#next').click();
    await expect(page.locator('.verse .th').first()).toBeVisible();
    await expect(page.locator('[data-thai]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('listening reads each step in turn, and waits at the intention', async ({ page }) => {
    await page.addInitScript(() => {
      window.said = [];
      const synth = { getVoices: () => [], cancel() {}, speak(u) { window.said.push(u.text); setTimeout(() => u.onend && u.onend(), 0); } };
      Object.defineProperty(window, 'speechSynthesis', { value: synth });
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    });
    await open(page, '2027-03-12T20:00', '&from=2027-03-10');
    await page.locator('#aloud').click();
    await expect(page.locator('.step h2')).toHaveText('your intention');
    await page.locator('#next').click();
    await expect(page.locator('h1')).toHaveText('Until tomorrow');
    const said = (await page.evaluate(() => window.said)).join(' ');
    expect(said).toContain('O powerful advocate of all Christians!');
    expect(said).toContain('the friendship of my Creator');
    expect(said).not.toMatch(/\bSt\.|_/);
  });

  test('an address that means nothing is not a dead end', async ({ page }) => {
    await page.goto('/novena.html');
    await page.waitForURL('**/novenas.html');
    await page.goto('/novena.html?to=nobody');
    await expect(page.locator('#page a[href="/novenas.html"]')).toBeVisible();
    await open(page, '2027-01-02T20:00', '&from=2027-02-31');  // no such day
    await expect(page.locator('h1')).toHaveText('St Joseph');
    await open(page, '2027-03-12T20:00', '&from=2027-03-10&day=40&step=99');
    await expect(page.locator('h1')).toHaveText('Day three');
  });
});

for (const size of [{ width: 390, height: 844 }, { width: 375, height: 667 }, { width: 320, height: 568 }]) {
  test.describe(`on a ${size.width}×${size.height} phone`, () => {
    test.use({ viewport: size });
    for (const n of novenas) test(`${n.name}: nothing runs off the side, and no words are tiny`, async ({ page }) => {
      await page.goto('/novenas.html');
      await expect(page.locator('.card').first()).toBeVisible();
      for (const q of ['', '&from=2027-03-10', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => `&from=2027-03-10&step=${s}`)]) {
        await open(page, '2027-03-12T20:00', q, n.id);
        const bad = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(el => {
          if (!el.getClientRects().length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false;
          const r = el.getBoundingClientRect();
          return parseFloat(getComputedStyle(el).fontSize) < 14 || r.right > innerWidth + 1 || r.left < -1;
        }).map(el => el.textContent.trim().slice(0, 40)));
        expect(bad, q).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), q).toBe(true);
      }
    });
  });
}
