// Small everyday faults found by the January 2027 review (AB#213): the way
// home from a shared link, pages left open overnight, a weak signal, and keys
// that belong to the browser. Each check is the fault as a visitor met it.
const { test, expect } = require('@playwright/test');
const { LIVE, API, serveLiveCopy, apiJson } = require('./live-copy');

const back = page => page.locator('a[data-back]');
// What a phone does when a page is looked at again after a while.
const lookAgain = page => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test.describe('from a shared link, back leads up to the front door', () => {
  for (const [name, start, room] of [
    ['a prayer', '/pray/our-father.html', '**/pray.html'],
    ['Ordo', '/ordo.html', '**/pray.html'],
    ['a novena', '/novena.html?to=st-joseph', '**/novenas.html'],
    ['Logos', '/logos.html', '**/build.html'],
  ]) {
    test(`from ${name}`, async ({ page }) => {
      await page.goto(start);
      await back(page).click();
      await page.waitForURL(room);
      await page.reload(); // it still knows, after a reload
      for (let up = 0; up < 3 && !/\/(index\.html)?$/.test(new URL(page.url()).pathname); up++) {
        const at = page.url();
        await back(page).click();
        await page.waitForURL(u => u.href !== at);
      }
      expect(new URL(page.url()).pathname).toMatch(/^\/(index\.html)?$/);
    });
  }

  test('then down into another prayer and back: the prayers, and still on up from there', async ({ page }) => {
    await page.goto('/pray/our-father.html');
    await back(page).click();
    await page.waitForURL('**/pray.html');
    await page.locator('a.card[href="/pray/hail-mary.html"]').click();
    await page.waitForURL('**/hail-mary.html');
    await expect(back(page)).toHaveText('‹ prayers');
    await back(page).click();
    await page.waitForURL('**/pray.html');
    await expect(back(page)).not.toContainText('our father');
    await back(page).click();
    await page.waitForURL(/\/(index\.html)?$/);
  });
});

test.describe('a page left open overnight', () => {
  test('Ordo turns to the new today', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 19, 22));
    await page.goto('/ordo.html');
    await expect(page.locator('#date-label')).toContainText('November 19');
    await page.clock.setFixedTime(new Date(2026, 10, 20, 7));
    await lookAgain(page);
    await expect(page.locator('#date-label')).toContainText('November 20');
    expect(page.url()).toMatch(/ordo\.html$/);
  });

  test('Ordo on another day stays there, and "today" leads to the new one', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 19, 22));
    await page.goto('/ordo.html?date=2026-11-12');
    await expect(page.locator('#date-label')).toContainText('November 12');
    await page.clock.setFixedTime(new Date(2026, 10, 20, 7));
    await lookAgain(page);
    await expect(page.locator('#date-label')).toContainText('November 12');
    await page.getByRole('link', { name: /today/i }).first().click();
    await expect(page.locator('#date-label')).toContainText('November 20');
  });

  const masses = {
    songs: [{ id: 'a', title: 'First Song', credit: 'x', videoIds: [] }, { id: 'b', title: 'Second Song', credit: 'x', videoIds: [] }],
    masses: [
      { date: '2026-11-15', name: 'Sunday One', parts: [{ moment: 'Entrance', songIds: ['a'] }] },
      { date: '2026-11-22', name: 'Sunday Two', parts: [{ moment: 'Entrance', songIds: ['b'] }] },
    ],
    massParts: [],
  };
  test('Cantate moves on to the coming Mass, even with no signal', async ({ page }) => {
    let signal = true;
    await page.route('**/choir/songs.json', r => (signal ? r.fulfill({ json: masses }) : r.abort()));
    await page.clock.setFixedTime(new Date(2026, 10, 15, 20));
    await page.goto('/choir/index.html');
    await expect(page.locator('#sunday-name')).toHaveText('Sunday One');
    signal = false;
    await page.clock.setFixedTime(new Date(2026, 10, 20, 9));
    await lookAgain(page);
    await expect(page.locator('#sunday-name')).toHaveText('Sunday Two');
    await expect(page.locator('#sunday-date')).not.toContainText('today');
    await expect(page.locator('#board')).toContainText('Second Song');
  });

  test('Cantate leaves an open video alone', async ({ page }) => {
    await page.route('**/choir/songs.json', r => r.fulfill({ json: masses }));
    await page.clock.setFixedTime(new Date(2026, 10, 15, 20));
    await page.goto('/choir/index.html');
    await expect(page.locator('#sunday-name')).toHaveText('Sunday One');
    await page.evaluate(() => { const p = window.mcChoirPlayer; window.mcChoirPlayer = { current: { host: document.body }, close() {}, watchUrl: p.watchUrl }; });
    await page.clock.setFixedTime(new Date(2026, 10, 20, 9));
    await lookAgain(page);
    await page.waitForTimeout(400);
    await expect(page.locator('#sunday-name')).toHaveText('Sunday One');
  });
});

test.describe('a weak signal', () => {
  test('Ordo says the day could not be loaded, and the next tap tries again', async ({ page }) => {
    let signal = false;
    await page.route('**/ordo/{calendar,gospel}-*.json', r => (signal ? r.continue() : r.abort()));
    await page.goto('/ordo.html?date=2026-11-19');
    await expect(page.locator('.notice').first()).toContainText('be loaded just now');
    signal = true;
    await page.locator('#next').or(page.getByRole('link', { name: /next/i })).first().click();
    await expect(page.locator('.celebration').first()).toBeVisible();
    await expect(page.locator('.gospel-ref')).toBeVisible();
  });

  test('a year not added yet is still told apart from a lost signal', async ({ page }) => {
    await page.goto('/ordo.html?date=2044-03-01');
    await expect(page.locator('.notice').first()).toContainText('available yet');
  });

  for (const [at, script] of [
    ['/pray.html', 'pray-data'], ['/pray/our-father.html', 'pray-data'], ['/logos.html', 'logos'],
    ['/novenas.html', 'novenas'], ['/novena.html?to=st-joseph', 'novenas'],
  ]) {
    test(`${at} says so when its script does not arrive`, async ({ page }) => {
      await page.route(`**/assets/${script}.js*`, r => r.abort());
      await page.goto(at);
      await expect(page.locator('.notice').first()).toContainText('be loaded just now');
      await expect(page.locator('.notice').first()).toBeVisible();
    });
  }
});

test('the warning about a missing Thai voice goes once the recordings arrive', async ({ page }) => {
  await page.addInitScript(() => {
    const voices = [{ name: 'Samantha', lang: 'en-US', localService: true, default: true }];
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => voices, speak() {}, cancel() {}, addEventListener() {} } });
  });
  await serveLiveCopy(page);
  let answer;
  const held = new Promise(r => { answer = r; });
  const words = require('../pray/prayers.json').prayers.find(p => p.id === 'our-father');
  const voice = v => ({ voice: v, normal: { file: 'a.mp3', marks: [] }, slow: { file: 'b.mp3', marks: [] } });
  await page.route(`${API}/**`, async r => {
    if (!/\/prayers\//.test(r.request().url())) return r.abort();
    await held;
    return apiJson(r, { ...words, audio: { th: voice('th-TH-NiwatNeural'), en: voice('en-US-AvaNeural') } });
  });
  await page.goto(`${LIVE}/pray/our-father.html`);
  await expect(page.locator('#voice-note')).toContainText('Thai voice');
  answer();
  await expect(page.locator('#source')).toContainText('Recorded voices');
  await expect(page.locator('#voice-note')).toBeHidden();
});

test.describe("the browser's own keys are left to the browser", () => {
  const press = (page, mod) => page.evaluate(m => {
    const e = new KeyboardEvent('keydown', { key: 'ArrowLeft', [m]: true, bubbles: true, cancelable: true });
    document.body.dispatchEvent(e);
    return e.defaultPrevented;
  }, mod);
  for (const at of ['/index.html', '/game.html']) {
    test(`Alt or Cmd with an arrow, on ${at}`, async ({ page }) => {
      await page.goto(at);
      expect(await press(page, 'altKey')).toBe(false);
      expect(await press(page, 'metaKey')).toBe(false);
      expect(await press(page, 'none')).toBe(true); // a plain arrow is still the page's
    });
  }
});

test('the metronome lets go of the beats it slept through, and keeps the count', async ({ page }) => {
  await page.addInitScript(() => {
    const booked = window.__booked = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (t) { booked.push([t - this.context.currentTime, this.frequency.value]); return start.call(this, t); };
  });
  await page.goto('/choir/index.html');
  await page.getByRole('button', { name: 'Start metronome' }).click();
  // (Long enough that two seconds ago is a real moment on the sound engine's clock.)
  await expect.poll(() => page.evaluate(() => window.mcChoirTools.metronome._next)).toBeGreaterThan(2.6);
  const late = await page.evaluate(async () => {
    window.__booked.length = 0;
    window.mcChoirTools.metronome._next -= 2; // as after two seconds asleep
    await new Promise(r => setTimeout(r, 1500));
    return window.__booked.filter(([ahead]) => ahead < -0.01).length;
  });
  expect(late).toBe(0);
  expect(await page.evaluate(() => window.__booked.length)).toBeGreaterThan(0);
});
