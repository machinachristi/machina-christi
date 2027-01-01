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
const NINE = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

// Far from London on purpose: a day is the visitor's own day.
test.use({ timezoneId: 'Asia/Bangkok' });

async function open(page, when, query = '') {
  await page.clock.setFixedTime(new Date(`${when}:00+07:00`));
  await page.goto(`/novena.html?to=st-joseph${query}`);
  await expect(page.locator('h1, h2').first()).toBeVisible();
}
const plain = s => s.replace(/_/g, '');

// What the calendar button hands over: the file, unfolded into lines.
async function calendarFile(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#add').click()]);
  expect(download.suggestedFilename()).toBe('novena-st-joseph.ics');
  return fs.readFileSync(await download.path(), 'utf8').split('\r\n');
}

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
      expect(w.prayer.before.length).toBeGreaterThan(0);
      expect(w.prayer.after.length).toBeGreaterThan(0);
      for (const s of [w.life.source, w.prayer.source]) {
        expect(s.name).toBeTruthy();
        expect(s.url).toMatch(/^https:\/\//);
      }
    });

    test(`${n.name}: the feast is on the day Ordo keeps it`, () => {
      expect([...n.feasts].sort()).toEqual(n.feasts);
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
    await expect(page.locator('.card').first()).toContainText('today is day three');
  });
});

test.describe('starting', () => {
  test('before the feast: a daily reminder, nine times, that opens the right day', async ({ page }) => {
    await open(page, '2027-01-02T20:00');
    await expect(page.locator('.ends')).toHaveText('Wed 10 MarThu 18 Mar');
    await page.locator('#time').fill('07:30');
    const file = await calendarFile(page);
    expect(file).toContain('DTSTART:20270310T073000');
    expect(file).toContain('DTEND:20270310T073500');
    expect(file).toContain('RRULE:FREQ=DAILY;COUNT=9');
    expect(file).toContain('TRIGGER:PT0S');
    const link = file.find(l => l.startsWith('URL:')).slice(4);
    expect(link).toMatch(/\/novena\.html\?to=st-joseph&from=2027-03-10$/);
    await expect(page.locator('#hint')).toBeVisible();

    await page.clock.setFixedTime(new Date('2027-03-14T07:30:00+07:00'));
    await page.goto(link);
    await expect(page.locator('h1')).toHaveText('Day five');
  });

  test('today: nine days from today', async ({ page }) => {
    await open(page, '2027-06-28T20:00');
    await expect(page.locator('.ends')).toHaveText('Sat 11 Mar 2028Sun 19 Mar 2028');
    await page.locator('[data-start="today"]').click();
    await expect(page.locator('.ends')).toHaveText('Mon 28 JunTue 6 Jul');
    const file = await calendarFile(page);
    expect(file).toContain('DTSTART:20270628T200000');
    expect(file).toContain('RRULE:FREQ=DAILY;COUNT=9');
    await page.locator('#open').click();
    await expect(page.locator('h1')).toHaveText('Day one');
  });

  test('arriving part-way, you can join: reminders for the days left', async ({ page }) => {
    await open(page, '2027-03-12T09:00');
    await expect(page.locator('.light.is-lit')).toHaveCount(3);
    const file = await calendarFile(page);
    expect(file).toContain('DTSTART:20270312T200000');
    expect(file).toContain('RRULE:FREQ=DAILY;COUNT=7');
    expect(file.find(l => l.startsWith('URL:'))).toContain('from=2027-03-10');
    await expect(page.locator('#open')).toHaveText('join at day three');
    await page.locator('#open').click();
    await expect(page.locator('h1')).toHaveText('Day three');
  });

  test.describe('on Android', () => {
    test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Mobile Safari/537.36' });
    test('the same entry goes to Google Calendar', async ({ page, context }) => {
      await context.route('https://calendar.google.com/**', r => r.fulfill({ contentType: 'text/html', body: 'calendar' }));
      await open(page, '2027-01-02T20:00');
      const [tab] = await Promise.all([context.waitForEvent('page'), page.locator('#add').click()]);
      const q = new URL(tab.url()).searchParams;
      expect(q.get('action')).toBe('TEMPLATE');
      expect(q.get('text')).toBe('Novena to St Joseph');
      expect(q.get('dates')).toBe('20270310T200000/20270310T200500');
      expect(q.get('recur')).toBe('RRULE:FREQ=DAILY;COUNT=9');
      expect(q.get('details')).toMatch(/novena\.html\?to=st-joseph&from=2027-03-10$/);
    });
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
    test('nothing runs off the side, and no words are tiny', async ({ page }) => {
      await page.goto('/novenas.html');
      await expect(page.locator('.card').first()).toBeVisible();
      for (const q of ['', '&from=2027-03-10', ...[1, 2, 3, 4, 5, 6, 7, 8].map(s => `&from=2027-03-10&step=${s}`)]) {
        await open(page, '2027-03-12T20:00', q);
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
