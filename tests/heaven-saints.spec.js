// Every saint the site knows has a feast day to show in heaven (AB#140).
//
// Heaven reads this year's calendar and next year's (world-app/heaven/saints.js),
// so a saint whose day is taken by a Sunday this year still has one to show.
// That only works while next year's file is there, and while it calls each
// saint by the same name as ordo/saints.json does. These checks run heaven's
// own loader in a browser, without drawing the garden, so they are quick.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ORDO = path.join(__dirname, '..', 'ordo');
const json = f => JSON.parse(fs.readFileSync(path.join(ORDO, f), 'utf8'));
const YEARS = fs.readdirSync(ORDO).map(f => (f.match(/^calendar-(\d{4})\.json$/) || [])[1]).filter(Boolean).sort();
// The years a visitor can arrive in and find the next year's calendar too.
const READY = YEARS.filter(y => YEARS.includes(String(+y + 1)));

// Saints whose day is truly taken in both years, so no calendar names them.
// 5 June is the Immaculate Heart of Mary in 2027 and Mary, Mother of the
// Church in 2028. Add a name here only after checking both days.
const TAKEN_TWICE = { 2027: ['Saint Boniface, Bishop and Martyr'] };

test('every saint has a feast day in heaven, and no calendar is missing', async ({ page }) => {
  expect(READY).toContain('2027');
  const notFound = [];
  page.on('response', r => { if (r.status() >= 400) notFound.push(new URL(r.url()).pathname); });
  await page.goto('/robots.txt');
  for (const year of READY) {
    const { saints } = await page.evaluate(async day => {
      const { loadSaints } = await import('/world-app/heaven/saints.js');
      return loadSaints(day);
    }, `${year}-06-15`);
    // St Joseph has two records and is one man in heaven.
    expect(saints.length, year).toBe(Object.keys(json('saints.json')).length - 1);
    expect(saints.filter(s => !s.feasts.length).map(s => s.key), year).toEqual(TAKEN_TWICE[year] || []);
  }
  expect(notFound).toEqual([]);
});

// Checked against the US bishops' published calendar for 2028
// (usccb.org/resources/2028cal.pdf).
test('the moveable feasts of 2028 fall on their days', () => {
  const calendar = json('calendar-2028.json');
  expect(Object.keys(calendar).length).toBe(366);
  const on = Object.fromEntries(Object.entries(calendar).map(([date, day]) => [day.name, date]));
  expect(on).toMatchObject({
    'Ash Wednesday': '2028-03-01',
    'Saint Joseph Husband of the Blessed Virgin Mary': '2028-03-20', // the 19th is a Sunday of Lent
    'Easter Sunday': '2028-04-16',
    'Ascension': '2028-05-25',
    'Pentecost': '2028-06-04',
    'First Sunday of Advent': '2028-12-03',
  });
});

// Red is the colour "on celebrations of Martyr Saints" (General Instruction of
// the Roman Missal, 346). The calendar service lists white first for a martyr
// who was also a bishop or a virgin, and the site used to take that (AB#210).
test('every martyr\'s day is red, and days that are rightly white stay white', () => {
  for (const year of YEARS) {
    const days = Object.entries(json(`calendar-${year}.json`));
    const martyrs = days.filter(([, day]) => /\bmartyrs?\b/i.test(day.name));
    expect(martyrs.length, year).toBeGreaterThan(30);
    expect(martyrs.filter(([, day]) => day.color !== 'red').map(([date, day]) => `${date} ${day.name}`), year).toEqual([]);
  }
  const in2027 = json('calendar-2027.json');
  expect(in2027['2027-01-25'].color).toBe('white'); // the Conversion of Saint Paul
  expect(in2027['2027-02-22'].color).toBe('white'); // the Chair of Saint Peter
  expect(in2027['2027-12-27'].color).toBe('white'); // Saint John the Evangelist
});
