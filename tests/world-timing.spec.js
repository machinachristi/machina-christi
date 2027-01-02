// The timing readout (AB#168): how long Eden took to open, step by step.
//
// It is the ruler for making the garden open faster, so these checks pin that
// it appears only when asked for (?timing=1), that its steps add up, and that
// a phone can read it. They never judge the numbers themselves: this machine
// draws the garden in software, so its times say nothing about a phone's.
//
// And one check of the first seconds after it has opened (AB#199): that what
// is got ready then never stops him in his tracks.
//
// Its own project in playwright.config.js, run after the feature checks, so
// it never draws a garden alongside theirs (their timed checks need the
// machine to themselves). On its own: add --no-deps.
const { test, expect } = require('@playwright/test');
const { gotoWorldReady, appFrame } = require('./world-helpers');

const STEPS = ['scripts', 'garden', 'warm', 'picture', 'ready'];

test.describe('the timing readout', () => {
  test('with ?timing=1 it shows each step of opening, adding up and readable', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('camino_sound', 'off'));
    // Straight in, as from the homepage's gate: the clock starts with the page.
    await page.goto('/world.html?timing=1#enter');
    await page.waitForSelector('body[data-world-state="ready"]', { timeout: 20000 });

    const readout = page.locator('.timing');
    await expect(readout).toBeVisible();
    const text = (await readout.innerText()).replace(/\s+/g, ' ');
    const m = text.match(/tap → garden (\d+\.\d) s page (\d+\.\d) · scripts (\d+\.\d) · build (\d+\.\d) · first picture (\d+\.\d)/);
    expect(m, `readout says: ${text}`).not.toBeNull();

    // The steps follow one another, so together they make the whole, give or
    // take rounding. (Every step being a number, never "?", also shows the
    // garden's marks were set on this page's clock: set wrongly, a step would
    // come out below zero and be left blank.)
    const [total, ...steps] = m.slice(1).map(Number);
    const sum = steps.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThan(0);
    // (Five numbers, each rounded to a tenth: at most 0.25 s apart.)
    expect(Math.abs(total - sum), `total ${total} vs steps ${steps.join(' + ')}`).toBeLessThan(0.26);
    // …and they agree with the garden's own stopwatch, read directly.
    const frameReady = await appFrame(page).evaluate(() =>
      performance.timeOrigin + performance.getEntriesByName('eden:ready')[0].startTime);
    const pageReady = await page.evaluate(() => performance.timeOrigin);
    const readySeconds = (frameReady - pageReady) / 1000;
    expect(readySeconds).toBeGreaterThan(0);
    expect(readySeconds).toBeLessThanOrEqual(total + 0.06);

    // Readable on a phone (never under 14px), inside the screen, and it takes
    // no touch: walking works through it.
    const look = await readout.evaluate(el => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        font: parseFloat(cs.fontSize),
        touch: cs.pointerEvents,
        inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
      };
    });
    expect(look.font).toBeGreaterThanOrEqual(14);
    expect(look.touch).toBe('none');
    expect(look.inside).toBe(true);

    // Pinch-to-zoom stays off, on both pages.
    expect(await page.getAttribute('meta[name="viewport"]', 'content')).toContain('user-scalable=no');
    expect(await appFrame(page).getAttribute('meta[name="viewport"]', 'content')).toContain('user-scalable=no');
  });

  test('without ?timing=1 there is no readout, though the steps are still marked', async ({ page }) => {
    await gotoWorldReady(page); // by the intro's button, as a visitor arriving from a search
    // The readout would be made in the same moment the garden is shown.
    await expect(page.locator('.timing')).toHaveCount(0);
    // …and not because the stopwatch was missing: every step was marked.
    const marked = await appFrame(page).evaluate(() =>
      performance.getEntriesByType('mark').map(m => m.name).filter(n => n.startsWith('eden:')));
    expect(marked).toEqual(STEPS.map(s => `eden:${s}`));
  });
});

// AB#199: some effects (the walls of the parted waters, the dance's petals,
// the great harp's strings) are got ready just after the garden opens. The
// graphics chip has to translate each one's little program (its shader)
// first, and using a shader before that is done stops the whole page until it
// is: for the first ten seconds Adam stumbled eleven times. So each must be
// asked for, left to finish in the background, and only then used.
//
// This checks the order, never the speed, so a slow machine cannot fail it:
// it listens to what the garden asks of the graphics chip. `linkProgram` asks
// for a shader; three.js reads `getProgramInfoLog` the first time it uses one.
// Asked for and used within one frame, the garden stood waiting for it.
test.describe('the first seconds after the garden opens', () => {
  test('nothing got ready then is asked for and used in one frame, which stops the garden', async ({ page }) => {
    test.setTimeout(150000);   // (a machine that draws in software takes its time over the opening shot)
    await page.addInitScript(() => {
      const heard = window.__shaders = { frame: 0, programs: [], drawn: false };
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = cb => raf.call(window, t => { heard.frame++; cb(t); });
      const at = new Map();
      const gl = WebGL2RenderingContext.prototype;
      const { linkProgram, getProgramInfoLog } = gl;
      gl.linkProgram = function (program) {
        const p = { opened: !!document.body.dataset.worldReady, drawn: heard.drawn, asked: heard.frame, used: null, unfinished: false };
        at.set(program, p);
        heard.programs.push(p);
        return linkProgram.call(this, program);
      };
      gl.getProgramInfoLog = function (program) {
        const p = at.get(program);
        if (p && p.used === null) {
          p.used = heard.frame;
          // Where the browser can say whether a shader is finished without
          // waiting for it (phones can; drawn in software, it cannot).
          const can = this.getExtension('KHR_parallel_shader_compile');
          if (can) p.unfinished = this.getProgramParameter(program, can.COMPLETION_STATUS_KHR) === false;
        }
        return getProgramInfoLog.call(this, program);
      };
      for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const draw = gl[name];
        gl[name] = function (...a) { heard.drawn = true; return draw.apply(this, a); };
      }
    });
    await gotoWorldReady(page);

    // AB#212: the opening's own shaders are all asked for before the first
    // thing is drawn, so the chip makes them together. Asked for one by one,
    // as each thing came to be drawn, they froze a first visit.
    const opening = (await appFrame(page).evaluate(() => window.__shaders.programs)).filter(p => !p.opened);
    const late = opening.filter(p => p.drawn).length;
    expect(opening.length, 'shaders the opening needs').toBeGreaterThan(30);
    // (The few that finish the picture, the light pass's own, come after.)
    expect(late, `of ${opening.length} shaders, asked for only once drawing had begun`).toBeLessThan(12);

    // He is left to stand where he is, so nothing but the garden itself calls
    // for these effects. Each takes its turn, unseen, until none is left.
    await expect.poll(() => appFrame(page).evaluate(() => window.__world.getState().later), { timeout: 120000 }).toBe(0);
    // (The last was taken from the list just before its frame was drawn.)
    const after = (await appFrame(page).evaluate(() => new Promise(done =>
      requestAnimationFrame(() => done(window.__shaders.programs))))).filter(p => p.opened);

    // A guard on the guard: with no effects left for later, the checks below
    // would pass by finding nothing.
    expect(after.length, 'shaders asked for after the garden opened').toBeGreaterThan(5);
    expect(after.filter(p => p.used === null), 'asked for but never used (made for the wrong picture, and so made again?)').toEqual([]);
    expect(after.filter(p => p.used === p.asked || p.unfinished), 'used before they were finished: each of these stops the garden').toEqual([]);
  });

  test('a phone that never says its shaders are finished still gets its garden (AB#212)', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('camino_sound', 'off');
      const gl = WebGL2RenderingContext.prototype;
      const { getExtension, getProgramParameter } = gl;
      gl.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : getExtension.call(this, n); };
      gl.getProgramParameter = function (p, what) { return what === 0x91B1 ? false : getProgramParameter.call(this, p, what); };
    });
    await page.goto('/world-app/index.html');
    await page.waitForSelector('[data-world-ready="1"]', { timeout: 30000 });
  });
});
