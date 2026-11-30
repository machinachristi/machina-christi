// Logos: the Thai cards. These check the card data against the workbook's
// shape (44 consonants in three classes, 32 vowels, every sound present,
// and no tones: they were left off until they can be trusted), the page's
// three pages (Cards, Alphabet, Practice), Listen & pick, and how its
// sounds are made ready before a tap (AB#180). The browser's sound engine,
// its audio player and the device voice are swapped for stand-ins that
// record what would have been heard, so nothing plays during a test (one
// check uses the real engine, with only its last step, the sound itself,
// stood in for).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'logos', 'thai.json'), 'utf8'));
const ALPHABET = 'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ';
const shown = form => form.replace(/-(?=[ัำ-ฺ็-๎])/g, '');

function watchErrors(page) {
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  return errors;
}

// Every sound that would be heard is recorded: __played has its address,
// __heard says how (via the "engine", Web Audio, or the <audio> "player")
// and from where in it. The device voice records what it was asked to say.
//
// The engine is a stand-in too, unless { engine: false } takes it away (as
// in a browser without one). A recording's download is noted in __fetched
// and "unpacks" into a pretend sound that remembers its address, with 0.19 s
// of quiet before its voice, like the real ones. A test can hold every
// download back with window.__hold (a promise), and end the sound now
// playing with window.__end().
function stubSound(page, { engine = true } = {}) {
  return page.addInitScript(engine => {
    window.__played = [];
    window.__heard = [];
    window.__said = [];
    window.__fetched = [];
    window.__unpacked = 0;
    HTMLMediaElement.prototype.play = function () {
      const file = new URL(this.src).pathname;
      window.__played.push(file);
      window.__heard.push({ file, via: 'player' });
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {};
    const synth = { speaking: false, pending: false, getVoices: () => [{ name: 'Kanya', lang: 'th-TH' }], speak(u) { window.__said.push(u.text); }, cancel() {} };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    if (!engine) { delete window.AudioContext; delete window.webkitAudioContext; return; }

    const realFetch = window.fetch.bind(window);
    window.__hold = null;
    window.fetch = (input, init) => {
      const where = new URL(typeof input === 'string' ? input : input.url, location.href).pathname;
      if (!where.startsWith('/logos/audio/')) return realFetch(input, init);
      window.__fetched.push(where);
      const body = () => new Response(new TextEncoder().encode(where), { headers: { 'Content-Type': 'audio/mpeg' } });
      return window.__hold ? window.__hold.then(body) : Promise.resolve(body());
    };
    const RATE = 48000;
    class Sound {
      constructor(file) { this.file = file; this.sampleRate = RATE; this.length = RATE; this.duration = 1; this.numberOfChannels = 1; }
      getChannelData() { const d = new Float32Array(RATE); for (let i = Math.round(0.19 * RATE); i < RATE; i++) d[i] = 0.3 * Math.sin(i / 8); return d; }
    }
    window.__sources = [];
    class Source {
      constructor(context) { this.context = context; this.buffer = null; this.onended = null; this.stopped = false; window.__sources.push(this); }
      connect() {}
      start(when, offset) { window.__played.push(this.buffer.file); window.__heard.push({ file: this.buffer.file, via: 'engine', offset }); }
      stop() { this.stopped = true; }
    }
    window.__end = () => { const s = window.__sources.at(-1); if (s && s.onended) s.onended(); };
    window.AudioContext = class extends EventTarget {
      constructor() { super(); this.state = 'suspended'; this.destination = {}; this.sampleRate = RATE; window.__engines = (window.__engines || 0) + 1; }
      resume() { if (this.state !== 'running') { this.state = 'running'; this.dispatchEvent(new Event('statechange')); } return Promise.resolve(); }
      createBufferSource() { return new Source(this); }
      decodeAudioData(bytes) { window.__unpacked++; return Promise.resolve(new Sound(new TextDecoder().decode(bytes))); }
    };
  }, engine);
}

// Cards turn at once (no quarter turn) so a test needn't wait for it.
async function openLogos(page, hash = '', sound = {}) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await stubSound(page, sound);
  await page.goto(`/logos.html${hash}`);
  await expect(page.locator('#sec-middle')).toBeAttached();
}

const played = page => page.evaluate(() => window.__played);
const lastPlayed = async page => (await played(page)).at(-1);
const heard = page => page.evaluate(() => window.__heard);
const lastHeard = async page => (await heard(page)).at(-1);
const fetched = page => page.evaluate(() => window.__fetched);
const url = file => `/logos/audio/${file}`;
const consonant = id => DATA.consonants.find(c => c.id === id);
const vowel = id => DATA.vowels.find(v => v.id === id);

test.describe('logos data', () => {
  test('44 consonants in alphabet order, sorted into the workbook\'s three classes', () => {
    const C = DATA.consonants;
    expect(C.map(c => c.letter).join('')).toBe(ALPHABET);
    const letters = cls => C.filter(c => c.class === cls).map(c => c.letter).join('');
    expect(letters('middle')).toBe('กจฎฏดตบปอ');
    expect(letters('high')).toBe('ขฃฉฐถผฝศษสห');
    expect(letters('low')).toHaveLength(24);
    expect(new Set(C.map(c => c.id)).size).toBe(44);
    expect(C.filter(c => c.use === 'obsolete').map(c => c.letter).join('')).toBe('ฃฅ');
    expect(C.filter(c => c.use === 'seldom').map(c => c.letter).sort().join('')).toBe([...'ฎฏฐศษฌฑฬฮ'].sort().join(''));
  });

  test('every consonant is complete, spelled one consistent way (NFC), with a picture', () => {
    for (const c of DATA.consonants) {
      for (const k of ['id', 'letter', 'word', 'say', 'name_rom', 'word_rom', 'meaning', 'class', 'use']) expect(c[k], `${c.id}.${k}`).toBeTruthy();
      expect(['middle', 'high', 'low']).toContain(c.class);
      expect(['common', 'seldom', 'obsolete']).toContain(c.use);
      expect(c.id).toMatch(/^[a-z]+(-[a-z]+)+$/);
      // The name as spoken: the letter's own syllable (…อ), then the word.
      expect(c.say, c.id).toMatch(/^[ก-ฮ]อ [฀-๿]+$/);
      for (const s of [c.letter, c.word, c.say, c.name_rom, c.word_rom]) expect(s, c.id).toBe(s.normalize('NFC'));
      // The guide's spelling: tone marks and hyphens, no dots over short syllables.
      expect(c.name_rom + c.word_rom, c.id).not.toMatch(/̇/u);
      expect(Boolean(c.pic) !== Boolean(c.draw), `${c.id}: an emoji or a drawing`).toBe(true);
      if (c.draw) expect(fs.existsSync(path.join(ROOT, 'logos', 'pics', `${c.draw}.svg`)), c.draw).toBe(true);
    }
  });

  test('32 vowels: short and long partners, the special four, and a Thai school chart\'s order', () => {
    const V = DATA.vowels;
    expect(V).toHaveLength(32);
    expect(new Set(V.map(v => v.form)).size).toBe(32);
    expect(V.map(v => v.chart).sort((a, b) => a - b)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    expect(V.filter(v => v.length === 'special').map(v => v.form)).toEqual(['-ำ', 'ใ-', 'ไ-', 'เ-า']);
    for (const v of V) {
      expect(v.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(['short', 'long', 'special']).toContain(v.length);
      expect(['common', 'rare', 'obsolete']).toContain(v.use);
      for (const s of [v.form, v.say, v.word, v.word_rom].filter(Boolean)) expect(s, v.id).toBe(s.normalize('NFC'));
      if (v.length === 'special') { expect(v.partner).toBeUndefined(); continue; }
      const p = vowel(v.partner);
      expect(p.partner, v.id).toBe(v.id);
      expect(p.sound, v.id).toBe(v.sound);
      expect(p.length, v.id).not.toBe(v.length);
    }
    // Each vowel is said with อ where the consonant goes; the old vowel letters are respelled for the voice.
    const respelled = { 'eu-long': 'อือ', 'reu-short': 'รึ', 'reu-long': 'รือ', 'leu-short': 'ลึ', 'leu-long': 'ลือ' };
    for (const v of V) expect(v.say, v.id).toBe(respelled[v.id] || v.form.replace('-', 'อ'));
    expect(V.filter(v => v.use === 'obsolete').map(v => v.form)).toEqual(['ฦ', 'ฦๅ']);
  });

  // The whole project folder is published, so this covers the docs and the
  // tests too. The learner's lessons stay private: the site never mentions
  // whose workbook or voice it learned from. (This file is skipped: it has to
  // name what it looks for.)
  test('nothing published mentions whose lessons Logos learned from', () => {
    const MY = new RegExp(['my', 'teacher'].join('\\s+'), 'i');
    const THEIRS = new RegExp(`teacher(['’]s)?\\s+(workbook|recordings?|voice)`, 'i');
    const LOGOS = /teacher|อาจารย์|คุณครู/i;
    const logosFiles = new Set(['logos.html', 'about-logos.html', 'logos/thai.json', 'assets/logos.js', 'docs/explained/logos-thai-cards.md', 'docs/explained/logos-vowels-and-tones.md', 'docs/explained/logos-instant-sound.md', 'functions/scripts/record-logos.js']);
    const found = [];
    const walk = dir => {
      for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        const rel = path.join(dir, f.name);
        if (f.isDirectory()) { if (!['.git', 'node_modules', 'test-results', '.claude'].includes(f.name)) walk(rel); continue; }
        if (!/\.(html|js|json|md|xml|txt|svg)$/.test(f.name) || rel === path.join('tests', 'logos.spec.js')) continue;
        const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        if (MY.test(text) || THEIRS.test(text) || (logosFiles.has(rel) && LOGOS.test(text))) found.push(rel);
      }
    };
    walk('');
    expect(found).toEqual([]);
  });

  test('every sound is there, and no recording is left over', () => {
    const files = [
      ...DATA.consonants.map(c => c.audio),
      ...DATA.vowels.flatMap(v => [v.audio, ...(v.word ? [v.word_audio] : [])]),
    ];
    for (const f of files) {
      expect(f).toMatch(/^th\/[a-z0-9-]+-[0-9a-f]{10}\.mp3$/);
      expect(fs.existsSync(path.join(ROOT, 'logos', 'audio', f)), f).toBe(true);
    }
    const used = new Set(files);
    const onDisk = fs.readdirSync(path.join(ROOT, 'logos', 'audio', 'th')).map(f => `th/${f}`);
    expect(onDisk.filter(f => !used.has(f))).toEqual([]);
  });

  test('the old card trainer forwards to the Logos page', () => {
    const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'staticwebapp.config.json'), 'utf8'));
    expect(config.routes).toContainEqual({ route: '/cards.html', redirect: '/logos.html', statusCode: 301 });
    expect(fs.existsSync(path.join(ROOT, 'cards.html'))).toBe(false);
  });
});

test.describe('logos cards', () => {
  test('each class and the vowels, closed until opened (and no tones)', async ({ page }) => {
    const errors = watchErrors(page);
    await openLogos(page);
    await expect(page.locator('[role="tab"][aria-selected="true"]')).toHaveText('Cards');
    const folds = page.locator('#p-cards .fold');
    await expect(folds).toHaveCount(4);
    await expect(page.locator('#p-cards .fold[open]')).toHaveCount(0);
    await expect(folds.locator('.ftitle')).toHaveText(['Middle class9 letters', 'High class11 letters', 'Low class24 letters', 'Vowels32 vowels']);
    await expect(page.locator('#sec-middle .letters')).toHaveText('ก จ ฎ ฏ ด ต บ ป อ');

    // Open, the section's title bar is pinned to the top while its cards scroll.
    await page.locator('#sec-middle > summary').click();
    await expect(page.locator('#sec-middle')).toHaveAttribute('open', '');
    await expect(page.locator('#sec-middle .item')).toHaveCount(9);
    expect(await page.locator('#sec-middle > summary').evaluate(e => getComputedStyle(e).position)).toBe('sticky');
    expect(errors).toEqual([]);
  });

  test('a consonant turns over to its word, and its name plays', async ({ page }) => {
    const errors = watchErrors(page);
    await openLogos(page);
    const ko = consonant('ko-kai');
    await page.locator('#sec-middle > summary').click();
    const item = page.locator('#sec-middle .item').first();
    await expect(item.locator('.front .symbol')).toHaveText('ก');
    await expect(item.locator('.front .meta')).toContainText('1 / 9');
    await expect(item.locator('.extras')).toBeHidden();

    await item.locator('.card').click();
    const back = item.locator('.back');
    await expect(back).toBeVisible();
    for (const text of ['Middle class', 'gaw', 'ไก่', 'gài', 'chicken']) await expect(back).toContainText(text);
    await expect(item.locator('.card')).toHaveAttribute('aria-pressed', 'true');

    const extras = item.locator('.extras');
    await expect(extras).toBeVisible();
    await expect(extras.locator('.sayrow')).toContainText('ก ไก่');
    await extras.locator('.sayrow .play').click();
    await expect.poll(() => lastPlayed(page)).toBe(url(ko.audio));
    // Tones are left off until they can be trusted: one sound, the name.
    await expect(extras.locator('.play')).toHaveCount(1);
    await expect(extras).not.toContainText('Tones');

    await extras.locator('.back-link').click();
    await expect(item.locator('.front')).toBeVisible();
    await expect(extras).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('a vowel turns over to its sound, length, partner and word', async ({ page }) => {
    await openLogos(page);
    await page.locator('#sec-vowels > summary').click();
    const items = page.locator('#sec-vowels .item');
    await expect(items).toHaveCount(32);
    await expect(items.nth(0).locator('.front .symbol')).toHaveText('-ะ');
    // A mark that sits on the consonant is shown without the dash.
    await expect(items.nth(2).locator('.front .symbol')).toHaveText('ิ');

    const a = vowel('ah-short');
    await items.nth(0).locator('.card').click();
    const back = items.nth(0).locator('.back');
    for (const text of ['Short vowel', 'ah', 'short', '-า', 'จะ', 'jà', 'will']) await expect(back).toContainText(text);
    const rows = items.nth(0).locator('.extras .sayrow');
    await expect(rows).toHaveCount(2);
    await rows.nth(0).locator('.play').click();
    await expect.poll(() => lastPlayed(page)).toBe(url(a.audio));
    await rows.nth(1).locator('.play').click();
    await expect.poll(() => lastPlayed(page)).toBe(url(a.word_audio));

    const am = DATA.vowels.findIndex(v => v.id === 'am');
    await items.nth(am).locator('.card').click();
    await expect(items.nth(am).locator('.back')).toContainText('sounds short · counts as long');
  });

  test('without a recording, the device voice says the words', async ({ page }) => {
    await page.route('**/logos/thai.json', async route => {
      const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'logos', 'thai.json'), 'utf8'));
      for (const c of data.consonants) delete c.audio;
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) });
    });
    await openLogos(page);
    await page.locator('#sec-middle > summary').click();
    await page.locator('#sec-middle .card').first().click();
    await page.locator('#sec-middle .extras .sayrow .play').first().click();
    await expect.poll(() => page.evaluate(() => window.__said)).toEqual(['กอ ไก่']);
  });
});

test.describe('logos alphabet', () => {
  test('consonants in ก–ฮ order, vowels in chart order, no sounds', async ({ page }) => {
    await openLogos(page);
    await page.getByRole('tab', { name: 'Alphabet' }).click();
    await expect(page).toHaveURL(/#alphabet$/);
    const consonants = page.locator('#abc-c .front .symbol');
    await expect(consonants).toHaveCount(44);
    expect((await consonants.allTextContents()).join('')).toBe(ALPHABET);
    await expect(page.locator('#p-abc .play')).toHaveCount(0);

    await page.locator('[data-abc="v"]').click();
    await expect(page.locator('#abc-c')).toBeHidden();
    const vowels = page.locator('#abc-v .front .symbol');
    await expect(vowels).toHaveCount(32);
    const byChart = DATA.vowels.slice().sort((a, b) => a.chart - b.chart).map(v => shown(v.form));
    expect(await vowels.allTextContents()).toEqual(byChart);
    await page.locator('#abc-v .card').first().click();
    await expect(page.locator('#abc-v .back').first()).toContainText('ah');
  });
});

test.describe('logos practice', () => {
  test('Know it and Revisit, round by round, to the finish; marks are kept', async ({ page }) => {
    const errors = watchErrors(page);
    await openLogos(page, '#practice');
    await expect(page.locator('[data-mode="flip"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-deck="c"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-filter="middle"]').click();
    const stats = page.locator('.pstats');
    await expect(stats.locator('.pround')).toHaveText('Round 1 of 4');
    await expect(stats).toContainText('New9');

    // The first card is revisited; the other eight are known.
    const first = await page.locator('.pc').getAttribute('data-id');
    await page.locator('[data-mark="again"]').click();
    for (let i = 0; i < 8; i++) {
      await expect(page.locator('.pc')).not.toHaveAttribute('data-id', first);
      await page.locator('[data-mark="known"]').click();
    }
    await expect(stats.locator('.pround')).toHaveText('Round 2 of 4');
    await expect(page.locator('.pc')).toHaveAttribute('data-id', first);
    for (const round of [3, 4]) {
      await page.locator('[data-mark="again"]').click();
      await expect(stats.locator('.pround')).toHaveText(`Round ${round} of 4`);
    }
    await page.locator('[data-mark="again"]').click();
    await expect(stats.locator('.pround')).toHaveText('Finished');
    await expect(stats).toContainText('Known8');
    await expect(stats).toContainText('Revisit1');
    await expect(page.locator('.pdone')).toContainText('You’ve been through every card.');
    await expect(page.locator('.pdone .lc')).toHaveText(consonant(first).letter);

    // Kept on this device: still finished after a reload.
    await page.reload();
    await expect(page.locator('[data-filter="middle"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.pstats .pround')).toHaveText('Finished');
    await page.locator('[data-filter="all"]').click();
    await expect(page.locator('.pstats')).toContainText('New35');

    // The vowels keep their own marks.
    await page.locator('[data-deck="v"]').click();
    await expect(page.locator('#pfilters')).toBeHidden();
    await expect(page.locator('.pstats')).toContainText('New32');
    await page.locator('[data-mark="known"]').click();
    await page.locator('[data-deck="c"]').click();

    // Reset asks first, then clears this deck only.
    await page.locator('#resetq').click();
    await expect(page.locator('#confirm')).toContainText('Erase your marks?');
    await page.locator('#reset-no').click();
    await expect(page.locator('.pstats')).toContainText('New35');
    await page.locator('#resetq').click();
    await page.locator('#reset-yes').click();
    await expect(page.locator('.pstats')).toContainText('New44');
    await page.locator('[data-deck="v"]').click();
    await expect(page.locator('.pstats')).toContainText('New31');
    expect(errors).toEqual([]);
  });

  test('a turned practice card plays its sound', async ({ page }) => {
    await openLogos(page, '#practice');
    const id = await page.locator('.pc').getAttribute('data-id');
    await expect(page.locator('.pextra')).toBeHidden();
    await page.locator('.pin').click();
    await expect(page.locator('.pextra')).toBeVisible();
    await page.locator('.pextra .play').click();
    await expect.poll(() => lastPlayed(page)).toBe(url(consonant(id).audio));
  });

  test('Listen & pick: hear a sound, pick what says it; ten questions, then a score', async ({ page }) => {
    const errors = watchErrors(page);
    await openLogos(page, '#practice');
    await page.locator('[data-mode="pick"]').click();
    await expect(page.locator('#pstage .status')).toHaveText('10 questions');
    await page.locator('#pick-start').click();
    for (let q = 1; q <= 10; q++) {
      await expect(page.locator('#pick-said')).toHaveText(`Question ${q} of 10`);
      await expect(page.locator('.choice')).toHaveCount(4);
      await expect.poll(async () => (await played(page)).length).toBe(q);
      const heard = await lastPlayed(page);
      const answer = DATA.consonants.find(c => url(c.audio) === heard);
      expect(answer, `played ${heard}`).toBeTruthy();
      expect(answer.use).not.toBe('obsolete');
      await page.locator(`.choice[data-id="${answer.id}"]`).click();
      await expect(page.locator(`.choice[data-id="${answer.id}"]`)).toHaveClass(/right/);
      await expect(page.locator('#pick-said')).toContainText(answer.word);
      await page.locator('#pick-next').click();
    }
    await expect(page.locator('.pscore')).toHaveText('10 of 10 right');
    expect(errors).toEqual([]);
  });

  test('Listen & pick with vowels always offers the short or long partner', async ({ page }) => {
    await openLogos(page, '#practice');
    await page.locator('[data-mode="pick"]').click();
    await page.locator('[data-deck="v"]').click();
    await page.locator('#pick-start').click();
    for (let q = 1; q <= 3; q++) {
      await expect.poll(async () => (await played(page)).length).toBe(q);
      const heard = await lastPlayed(page);
      const answer = DATA.vowels.find(v => url(v.audio) === heard);
      expect(answer, `played ${heard}`).toBeTruthy();
      const ids = await page.locator('.choice').evaluateAll(els => els.map(e => e.dataset.id));
      if (answer.partner && vowel(answer.partner).use !== 'obsolete') expect(ids).toContain(answer.partner);
      await page.locator(`.choice[data-id="${answer.id}"]`).click();
      await page.locator('#pick-next').click();
    }
  });
});

// A play button speaks almost at once (AB#180): a card's sounds are fetched
// and unpacked for the browser's sound engine as the card turns, and a tap
// starts the sound just before its voice. Where the engine can't be used,
// the <audio> player plays as it did before.
test.describe('logos sounds, made ready before the tap', () => {
  const IPHONE_16_3 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.3 Mobile/15E148 Safari/604.1';
  const IPHONE_17 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const IPAD_AS_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.3 Safari/605.1.15';
  const vowelCard = page => page.locator('#sec-vowels .item').first();

  test('a turned card fetches its sounds once; a tap plays the ready sound from just before its voice', async ({ page }) => {
    const errors = watchErrors(page);
    await openLogos(page);
    const a = vowel('ah-short');
    await page.locator('#sec-vowels > summary').click();
    const item = vowelCard(page);
    expect(await fetched(page)).toEqual([]); // nothing before a card turns
    await item.locator('.card').click();
    // Both its sounds, the vowel and its word, are fetched and unpacked as it turns.
    await expect.poll(() => fetched(page)).toEqual([url(a.audio), url(a.word_audio)]);
    await expect.poll(() => page.evaluate(() => window.__unpacked)).toBe(2);

    const play = item.locator('.extras .play').first();
    await play.click();
    await expect.poll(() => lastHeard(page)).toMatchObject({ file: url(a.audio), via: 'engine' });
    // The pretend voice begins 0.19 s in: the sound starts a little before it.
    const { offset } = await lastHeard(page);
    expect(offset).toBeGreaterThan(0.15);
    expect(offset).toBeLessThan(0.19);
    await expect(play).toHaveClass(/is-playing/);
    await page.evaluate(() => window.__end());
    await expect(play).not.toHaveClass(/is-playing/);

    // Again, and the word: nothing more is fetched or unpacked.
    await play.click();
    await item.locator('.extras .play').nth(1).click();
    await expect.poll(() => lastHeard(page)).toMatchObject({ file: url(a.word_audio), via: 'engine' });
    expect(await fetched(page)).toHaveLength(2);
    expect(await page.evaluate(() => window.__unpacked)).toBe(2);
    // Turning the card back stops its sound; one engine served the whole page.
    await item.locator('.extras .back-link').click();
    expect(await page.evaluate(() => window.__sources.at(-1).stopped)).toBe(true);
    expect(await page.evaluate(() => window.__engines)).toBe(1);
    expect(errors).toEqual([]);
  });

  test('a tap while its sound is on its way plays it when it comes, unless a newer tap comes first', async ({ page }) => {
    await openLogos(page);
    const a = vowel('ah-short');
    await page.evaluate(() => { window.__hold = new Promise(go => { window.__release = go; }); });
    await page.locator('#sec-vowels > summary').click();
    const item = vowelCard(page);
    await item.locator('.card').click();
    const [vowelPlay, wordPlay] = [item.locator('.extras .play').nth(0), item.locator('.extras .play').nth(1)];
    await vowelPlay.click();
    await expect(vowelPlay).toHaveClass(/is-playing/); // the ring shows it is coming
    await wordPlay.click(); // a change of mind before it came
    await expect(vowelPlay).not.toHaveClass(/is-playing/);
    expect(await heard(page)).toEqual([]);
    await page.evaluate(() => window.__release());
    await expect.poll(async () => (await heard(page)).length).toBe(1);
    await page.evaluate(() => new Promise(r => setTimeout(r, 100)));
    expect(await heard(page)).toEqual([{ file: url(a.word_audio), via: 'engine', offset: expect.any(Number) }]);
    expect(await fetched(page)).toEqual([url(a.audio), url(a.word_audio)]); // once each, however often asked for
  });

  test('a sound the engine can\'t have (not downloaded, or not unpacked) goes to the <audio> player', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await stubSound(page);
    await page.addInitScript(() => { // after the stand-ins, so it changes theirs
      const unpack = window.AudioContext.prototype.decodeAudioData;
      window.AudioContext.prototype.decodeAudioData = function (bytes) {
        return /o-ang/.test(new TextDecoder().decode(bytes)) ? Promise.reject(new DOMException('not a sound', 'EncodingError')) : unpack.call(this, bytes);
      };
    });
    await page.goto('/logos.html');
    await expect(page.locator('#sec-middle')).toBeAttached();
    await page.locator('#sec-middle > summary').click();
    const item = id => page.locator(`#sec-middle .item[data-id="${id}"]`);
    // This one can't be unpacked: the player plays it.
    await item('o-ang').locator('.card').click();
    await item('o-ang').locator('.extras .play').click();
    await expect.poll(() => lastHeard(page)).toEqual({ file: url(consonant('o-ang').audio), via: 'player' });
    // This one can't be downloaded (offline, say): the player plays it.
    await page.evaluate(() => { const offline = Promise.reject(new TypeError('offline')); offline.catch(() => {}); window.__hold = offline; });
    await item('ko-kai').locator('.card').click();
    await item('ko-kai').locator('.extras .play').click();
    await expect.poll(() => lastHeard(page)).toEqual({ file: url(consonant('ko-kai').audio), via: 'player' });
    // Back online: the next tap fetches it again, and the engine plays it.
    await page.evaluate(() => { window.__hold = null; });
    await item('ko-kai').locator('.extras .play').click();
    await expect.poll(() => lastHeard(page)).toMatchObject({ file: url(consonant('ko-kai').audio), via: 'engine' });
  });

  test('without the engine, the <audio> player plays as before, fetching at the tap', async ({ page }) => {
    const audioRequests = [];
    page.on('request', r => { const p = new URL(r.url()).pathname; if (p.startsWith('/logos/audio/')) audioRequests.push(p); });
    await openLogos(page, '', { engine: false });
    await page.locator('#sec-middle > summary').click();
    const item = page.locator('#sec-middle .item').first();
    await item.locator('.card').click();
    await item.locator('.extras .play').click();
    await expect.poll(() => lastHeard(page)).toEqual({ file: url(consonant('ko-kai').audio), via: 'player' });
    expect(audioRequests).toEqual([]); // nothing fetched ahead
  });

  test('Listen & pick: each question\'s sound is fetched before its tap, and none comes twice in a row', async ({ page }) => {
    const errors = watchErrors(page);
    await openLogos(page, '#practice');
    await page.locator('[data-mode="pick"]').click();
    // The first question's sound is fetched while Start waits to be tapped.
    await expect.poll(async () => (await fetched(page)).length).toBe(1);
    let ready = await fetched(page);
    let last = null;
    for (let q = 1; q <= 11; q++) {
      if (q === 11) {
        await page.locator('#pick-next').click();
        await expect(page.locator('.pscore')).toBeVisible();
        ready = await fetched(page); // the next round's first, fetched with the score
      }
      await page.locator(q === 1 || q === 11 ? '#pick-start' : '#pick-next').click();
      await expect.poll(async () => (await heard(page)).length).toBe(q);
      const h = await lastHeard(page);
      expect(h.via, `question ${q}`).toBe('engine');
      expect(ready, `question ${q}'s sound was fetched before its tap`).toContain(h.file);
      expect(h.file, `question ${q} is not the one before`).not.toBe(last);
      last = h.file;
      await page.locator('.choice').first().click();
      ready = await fetched(page); // the next question's, fetched while this one is answered
    }
    expect(errors).toEqual([]);
  });

  test('only the 20 most recent sounds stay unpacked; an older one is unpacked again, not fetched again', async ({ page }) => {
    await openLogos(page);
    const low = DATA.consonants.filter(c => c.class === 'low');
    const files = [...new Set(low.map(c => url(c.audio)))];
    await page.locator('#sec-low > summary').click();
    const items = page.locator('#sec-low .item');
    await expect(items).toHaveCount(24);
    for (let i = 0; i < 24; i++) await items.nth(i).locator('.card').click();
    await expect.poll(() => page.evaluate(() => window.__unpacked)).toBe(files.length);
    // The first card's sound was unpacked longest ago, so it was let go.
    await items.first().locator('.extras .play').click();
    await expect.poll(() => lastHeard(page)).toMatchObject({ file: url(low[0].audio), via: 'engine' });
    expect(await page.evaluate(() => window.__unpacked)).toBe(files.length + 1);
    // The last card's is still kept.
    await items.last().locator('.extras .play').click();
    await expect.poll(() => lastHeard(page)).toMatchObject({ file: url(low.at(-1).audio), via: 'engine' });
    expect(await page.evaluate(() => window.__unpacked)).toBe(files.length + 1);
    expect([...new Set(await fetched(page))].sort()).toEqual(files.sort());
    expect(await fetched(page)).toHaveLength(files.length);
  });

  // The real engine and the real recording; only starting the sound is stood
  // in for, so nothing is heard.
  test('the real engine: a recording is fetched once as its card turns, and starts just before its voice', async ({ page }) => {
    const errors = watchErrors(page);
    const audioRequests = [];
    page.on('request', r => { const p = new URL(r.url()).pathname; if (p.startsWith('/logos/audio/')) audioRequests.push(p); });
    await page.addInitScript(() => {
      window.__starts = [];
      HTMLMediaElement.prototype.play = function () { window.__starts.push({ via: 'player' }); return Promise.resolve(); };
      const proto = Object.getOwnPropertyDescriptor(AudioBufferSourceNode.prototype, 'start') ? AudioBufferSourceNode.prototype : AudioScheduledSourceNode.prototype;
      proto.start = function (when, offset) { window.__starts.push({ via: 'engine', offset, duration: this.buffer.duration }); };
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/logos.html');
    const ko = consonant('ko-kai');
    await page.locator('#sec-middle > summary').click();
    const item = page.locator('#sec-middle .item').first();
    await item.locator('.card').click();
    await expect.poll(() => audioRequests).toEqual([url(ko.audio)]);
    await item.locator('.extras .play').click();
    await expect.poll(() => page.evaluate(() => window.__starts.length)).toBe(1);
    const [s] = await page.evaluate(() => window.__starts);
    expect(s.via).toBe('engine');
    // Its voice begins about 0.19 s in, after a faint click at 0.1 s: the
    // sound starts 20–30 ms before the voice, not at the click.
    expect(s.offset).toBeGreaterThan(0.14);
    expect(s.offset).toBeLessThan(0.19);
    expect(s.duration).toBeGreaterThan(1);
    await item.locator('.extras .play').click();
    await expect.poll(() => page.evaluate(() => window.__starts.length)).toBe(2);
    expect(audioRequests).toEqual([url(ko.audio)]);
    expect(errors).toEqual([]);
  });

  test.describe('on an iPhone before iOS 16.4', () => {
    test.use({ userAgent: IPHONE_16_3 });
    test('the silent switch would mute the engine, so the <audio> player plays', async ({ page }) => {
      await page.addInitScript(() => { delete Navigator.prototype.audioSession; });
      await openLogos(page);
      await page.locator('#sec-middle > summary').click();
      const item = page.locator('#sec-middle .item').first();
      await item.locator('.card').click();
      await item.locator('.extras .play').click();
      await expect.poll(() => lastHeard(page)).toEqual({ file: url(consonant('ko-kai').audio), via: 'player' });
      expect(await fetched(page)).toEqual([]);
      expect(await page.evaluate(() => window.__engines)).toBeUndefined();
    });
  });

  test.describe('on an iPad, which says it is a Mac', () => {
    test.use({ userAgent: IPAD_AS_MAC });
    test('its touch screen gives it away: without the setting, the <audio> player plays', async ({ page }) => {
      await page.addInitScript(() => {
        delete Navigator.prototype.audioSession;
        Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5, configurable: true });
      });
      await openLogos(page);
      await page.locator('#sec-middle > summary').click();
      const item = page.locator('#sec-middle .item').first();
      await item.locator('.card').click();
      await item.locator('.extras .play').click();
      await expect.poll(() => lastHeard(page)).toEqual({ file: url(consonant('ko-kai').audio), via: 'player' });
      expect(await page.evaluate(() => window.__engines)).toBeUndefined();
    });
  });

  test.describe('on an iPhone with iOS 16.4 or later', () => {
    test.use({ userAgent: IPHONE_17 });
    test('the page asks for "playback" sound before the first, which the silent switch leaves alone', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, 'audioSession', { value: { type: 'auto' }, configurable: true, writable: true });
      });
      await openLogos(page);
      expect(await page.evaluate(() => navigator.audioSession.type)).toBe('auto'); // nothing asked before a tap
      await page.locator('#sec-middle > summary').click();
      const item = page.locator('#sec-middle .item').first();
      await item.locator('.card').click();
      await expect.poll(() => page.evaluate(() => navigator.audioSession.type)).toBe('playback');
      await item.locator('.extras .play').click();
      await expect.poll(() => lastHeard(page)).toMatchObject({ file: url(consonant('ko-kai').audio), via: 'engine' });
    });
  });
});

test.describe('logos layout', () => {
  // Thai letters reach below the line (ฎ ฏ ฐ ญ) and words carry marks above
  // it (ผู้หญิง), further than an ordinary line of text allows for. The ink
  // each letter really covers, measured in the page's own font, must stay
  // inside its card and clear of the text under it, on both faces.
  test('no letter, vowel or word is drawn over the text beneath it', async ({ page }) => {
    await openLogos(page, '#alphabet');
    const clashes = await page.evaluate(() => {
      const ink = (el, below, card) => {
        const cs = getComputedStyle(el);
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const m = ctx.measureText(el.textContent);
        const box = el.getBoundingClientRect();
        const baseline = box.top + (parseFloat(cs.lineHeight) - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
        const top = baseline - m.actualBoundingBoxAscent, bottom = baseline + m.actualBoundingBoxDescent;
        const next = below.getBoundingClientRect().top, edge = card.getBoundingClientRect().top;
        return bottom > next || top < edge ? `${el.textContent}: ink ${top.toFixed(0)}–${bottom.toFixed(0)}, next at ${next.toFixed(0)}` : null;
      };
      const out = [];
      for (const item of document.querySelectorAll('#p-abc .item')) {
        const card = item.querySelector('.card');
        const front = item.querySelector('.front'), back = item.querySelector('.back');
        item.closest('ol').hidden = false;
        front.hidden = false; back.hidden = true;
        out.push(ink(front.querySelector('.symbol'), front.querySelector('.hint'), front));
        front.hidden = true; back.hidden = false;
        const word = back.querySelector('.th');
        if (word) out.push(ink(word, back.querySelector('.wr'), back));
        const form = back.querySelector('.vsym');
        if (form) out.push(ink(form, back.querySelector('.roman'), back));
        front.hidden = false; back.hidden = true;
        void card.offsetHeight;
      }
      return out.filter(Boolean);
    });
    expect(clashes).toEqual([]);
  });

  test('text stays readable on a phone (14px and up), and nothing spills sideways', async ({ page }) => {
    await openLogos(page);
    const small = () => page.evaluate(() => [...document.querySelectorAll('body *')]
      .filter(e => e.getClientRects().length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
      .filter(e => parseFloat(getComputedStyle(e).fontSize) < 14)
      .map(e => `${e.tagName}.${e.className}: ${getComputedStyle(e).fontSize}`));
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    for (const width of [320, 375, 390, 440]) {
      await page.setViewportSize({ width, height: 780 });
      await page.getByRole('tab', { name: 'Cards' }).click();
      for (const id of ['middle', 'vowels']) {
        const fold = page.locator(`#sec-${id}`);
        if (!(await fold.evaluate(d => d.open))) await fold.locator('> summary').click();
      }
      await page.locator('#sec-middle .card').first().click();
      await page.locator('#sec-vowels .card').nth(20).click();
      expect(await small(), `cards at ${width}`).toEqual([]);
      expect(await overflow(), `cards at ${width}`).toBeLessThanOrEqual(1);
      await page.getByRole('tab', { name: 'Practice' }).click();
      await page.locator('.pin').click();
      expect(await small(), `practice at ${width}`).toEqual([]);
      expect(await overflow(), `practice at ${width}`).toBeLessThanOrEqual(1);
      await page.locator('[data-mode="pick"]').click();
      await page.locator('#pick-start').click();
      expect(await overflow(), `listen & pick at ${width}`).toBeLessThanOrEqual(1);
      await page.locator('[data-mode="flip"]').click();
    }
    await page.goto('/about-logos.html');
    expect(await small(), 'about').toEqual([]);
  });
});
