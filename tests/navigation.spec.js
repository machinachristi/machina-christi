// The way back (AB#176).
//
// Every back button leads to the page you came from, and says its name. If
// you didn't come from one of the site's pages (a shared link, a bookmark,
// a search engine), it leads to the room the page belongs to:
//   the prayers and Ordo → the Pray room;
//   the Workshop, Camino and Logos → Build;
//   the About pages → About; everything else → the front door.
// It goes back by the browser's own back step, so you return to the page as
// you left it, and the browser's own back button agrees with it.
//
// The helper is assets/back.js; Camino, which draws its buttons, uses its
// window.siteBack. These tests walk the site the way a visitor does.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const back = page => page.locator('a[data-back]');

// Tap the way back and wait to arrive.
async function goBack(page, to) {
  await back(page).click();
  await page.waitForURL(to);
}

test.describe('back leads to the page you came from, by name', () => {
  test('Build → Workshop → back is Build', async ({ page }) => {
    await page.goto('/build.html');
    await page.locator('.card[href="/workshop.html"]').click();
    await page.waitForURL('**/workshop.html');
    await expect(back(page)).toHaveText('‹ build');
    await goBack(page, '**/build.html');
  });

  test('Build → Logos → back is Build', async ({ page }) => {
    await page.goto('/build.html');
    await page.locator('.project[href="/logos.html"]').click();
    await page.waitForURL('**/logos.html');
    await expect(back(page)).toHaveText('‹ build');
    await goBack(page, '**/build.html');
  });

  test('Pray → Ordo → back is Pray', async ({ page }) => {
    await page.goto('/pray.html');
    await page.locator('.card--ordo').click();
    await page.waitForURL('**/ordo.html');
    await expect(back(page)).toHaveText('‹ prayers');
    await goBack(page, '**/pray.html');
  });

  test('Ordo → a prayer → back is Ordo, on the same day', async ({ page }) => {
    await page.goto('/ordo.html?date=2026-11-19');
    const card = page.locator('a.prayer-card');
    await expect(card).toBeVisible();
    await card.click();
    await page.waitForURL('**/pray/**');
    await expect(back(page)).toHaveText('‹ ordo');
    await goBack(page, '**/ordo.html?date=2026-11-19');
  });

  test('the front door\'s "Pray today" → back is the front door', async ({ page }) => {
    await page.goto('/index.html');
    await page.locator('[data-pray-today]').click();
    await page.waitForURL('**/pray/**');
    await expect(back(page)).toHaveText('‹ home');
    await goBack(page, '**/index.html');
  });

  test('Logos → About Logos → back is Logos', async ({ page }) => {
    await page.goto('/logos.html');
    await page.locator('a[href="about-logos.html"]').click();
    await page.waitForURL('**/about-logos.html');
    await expect(back(page)).toHaveText('‹ logos');
    await goBack(page, '**/logos.html');
  });

  // Cantate's story lives in its own folder, but reached from About, its way
  // back still names About (AB#188).
  test('About → About Cantate → back is About', async ({ page }) => {
    await page.goto('/about.html');
    await page.locator('.card[href="choir/about.html"]').click();
    await page.waitForURL('**/choir/about.html');
    await expect(back(page)).toHaveText('‹ about');
    await goBack(page, /\/\/[^/]+\/about\.html$/);       // the site's About, not Cantate's
  });

  test('a search unwinds: Pray → search → a prayer → back, back', async ({ page }) => {
    await page.goto('/pray.html');
    await page.locator('.find').click();
    await page.waitForURL('**/search.html');
    await expect(back(page)).toHaveText('‹ prayers');
    await page.locator('#q').fill('hail mary');
    const result = page.locator('.result[href="/pray/hail-mary.html"]');
    await expect(result).toBeVisible();
    await result.click();
    await page.waitForURL('**/pray/hail-mary.html');
    await expect(back(page)).toHaveText('‹ search');
    await goBack(page, /\/search\.html\?q=hail/);       // the search as it was left
    await expect(page.locator('#q')).toHaveValue('hail mary');
    await expect(back(page)).toHaveText('‹ prayers');
    await goBack(page, '**/pray.html');
  });

  test('the browser\'s own back button agrees with the page\'s', async ({ page }) => {
    await page.goto('/pray.html');
    await page.locator('.card--ordo').click();
    await page.waitForURL('**/ordo.html');
    await page.locator('#next-day').click();             // moves the day, not the page
    await page.goBack();
    await page.waitForURL('**/pray.html');
  });
});

test.describe('arriving from outside, back leads to the page\'s room', () => {
  const rooms = [
    ['/ordo.html', 'pray.html', '‹ prayers'],
    ['/pray/our-father.html', '/pray.html', '‹ prayers'],
    ['/workshop.html', 'build.html', '‹ build'],
    ['/logos.html', 'build.html', '‹ build'],
    ['/choir/', '/build.html', '‹ build'],
    ['/choir/about.html', '/choir/', '‹ cantate'],
    ['/search.html', 'index.html', '‹ home'],
    ['/about-logos.html', 'about.html', '‹ about'],
    ['/build.html', 'index.html', '‹ home'],
  ];
  for (const [at, room, words] of rooms) {
    test(`${at} → ${room}`, async ({ page }) => {
      await page.goto(at);
      await expect(back(page)).toHaveText(words);
      await expect(back(page)).toHaveAttribute('href', room);
      await goBack(page, `**/${room.replace(/^\//, '')}`);
    });
  }

  test('a page opened in a new tab from another still names it, and goes there', async ({ context, baseURL }) => {
    // A new tab has no step to go back to, so the link itself leads there.
    const tab = await context.newPage();
    await tab.goto('/pray/our-father.html', { referer: `${baseURL}/ordo.html` });
    await expect(back(tab)).toHaveText('‹ ordo');
    await goBack(tab, '**/ordo.html');
    await tab.close();
  });

  test('an old or unknown address is never a page to go back to', async ({ page, baseURL }) => {
    await page.goto('/index.html');
    await page.goto('/search.html', { referer: `${baseURL}/prayer.html?p=our-father` });
    await expect(back(page)).toHaveText('‹ home');
    await expect(back(page)).toHaveAttribute('href', 'index.html');
  });
});

test.describe('Camino\'s first screen has a way back', () => {
  const tapBack = async page => {
    const r = await page.evaluate(() => backButton);
    expect(r, 'the first screen draws a back button').toBeTruthy();
    await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2);
  };

  test('Build → Camino → back is Build', async ({ page }) => {
    await page.goto('/build.html');
    await page.locator('.project[href="/game.html"]').click();
    await page.waitForURL('**/game.html');
    await page.waitForFunction(() => typeof backLabel === 'function' && backButton);
    expect(await page.evaluate(() => backLabel())).toBe('‹ build');
    await tapBack(page);
    await page.waitForURL('**/build.html');
  });

  test('opened from a shared link, back is Build; Escape too', async ({ page }) => {
    await page.goto('/game.html');
    await page.waitForFunction(() => typeof backLabel === 'function' && backButton);
    expect(await page.evaluate(() => backLabel())).toBe('‹ build');
    await page.keyboard.press('Escape');
    await page.waitForURL('**/build.html');
  });

  test('the ending screen still says Return home', async ({ page }) => {
    await page.goto('/game.html');
    await page.waitForFunction(() => typeof startGame === 'function');
    expect(await page.evaluate(() => HOME_LABEL)).toBe('Return home');
  });
});

test.describe('The Mass: its list of parts keeps "back" meaning back', () => {
  test('jumping to parts adds no steps to the way back', async ({ page }) => {
    await page.goto('/pray.html');
    await page.locator('a.card[href="/pray/mass.html"]').click();
    await page.waitForURL('**/pray/mass.html');
    const parts = page.locator('.parts-nav a');
    await expect(parts.first()).toBeVisible();
    const before = await page.evaluate(() => history.length);
    await parts.nth(2).click();
    await parts.nth(4).click();
    expect(await page.evaluate(() => history.length)).toBe(before);
    expect(new URL(page.url()).hash).toMatch(/^#part-/);  // the address still names the part
    await expect(back(page)).toHaveText('‹ prayers');
    await goBack(page, '**/pray.html');
  });
});

test.describe('a missing page is not a dead end', () => {
  test('the site sends any missing address to its own page', () => {
    const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'staticwebapp.config.json'), 'utf8'));
    expect(config.responseOverrides && config.responseOverrides['404']).toEqual({ rewrite: '/404.html' });
  });

  test('which offers the way home and the three gates, from any depth', async ({ page }) => {
    await page.goto('/404.html');
    await expect(page.locator('h1')).toHaveText(/not here/i);
    await expect(back(page)).toHaveText('‹ home');
    for (const href of ['/index.html', '/pray.html', '/world.html', '/build.html', '/search.html']) {
      await expect(page.locator(`a[href="${href}"]`).first()).toBeVisible();
    }
    // It may open at /a/b/c.html, so every link and file must start with "/".
    const html = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
    const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map(m => m[1]).filter(u => !u.startsWith('data:'));
    for (const u of refs) expect(u, u).toMatch(/^(\/|https:\/\/)/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
