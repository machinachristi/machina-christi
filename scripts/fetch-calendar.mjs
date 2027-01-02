#!/usr/bin/env node
// One-off / annual maintenance script: fetches the General Roman Calendar
// from the Liturgical Calendar API and writes a compact static JSON file
// (ordo/calendar-<year>.json) for the Ordo page to read at request time.
// The API (functions/, /api/season) carries a copy of the same files for the
// day's feast and colour; `season` is litcal's own season label, kept as the
// answer key the API's season formula is tested against.
// The site has no build step (see the CI workflow comment about avoiding
// Azure's Oryx auto-detection), so this is run locally by hand — re-run it
// each year to add the next year's file.
//
// Usage: node scripts/fetch-calendar.mjs 2026 2027

// NB: /api/v1/calendar returns an HTML documentation page unless called
// exactly the way its own front-end does; /api/dev/calendar is the endpoint
// that reliably returns raw JSON and is what's used here.
const API = 'https://litcal.johnromanodorazio.com/api/dev/calendar';

// Late in 2026 /api/dev changed the English wording of many names ("Saint
// Joseph Husband of…" became "Saint Joseph, Spouse of…"). The site matches
// feasts to saints (ordo/saints.json), Gospels (lectionary-gospels.json) and
// its tests by exact name, so the names must not drift from year to year.
// /api/v5 still has the wording the site uses, so names are read from there,
// matched by event_key. Everything else stays with /api/dev, which is right
// where the two differ (v5 has the Sacred Heart in red, and leaves out
// 30 November 2027). The Chrism Mass isn't in v5, so its name is kept here.
const NAMES_API = 'https://litcal.johnromanodorazio.com/api/v5/calendar';
const KEPT_NAMES = { 'The Chrism Mass': 'Chrism Mass' };

async function fetchEvents(api, year) {
  const res = await fetch(`${api}?year=${year}&locale=en`);
  if (!res.ok) throw new Error(`litcal ${year}: HTTP ${res.status} from ${api}`);
  return (await res.json()).litcal;
}

async function fetchYear(year) {
  const [events, named] = await Promise.all([fetchEvents(API, year), fetchEvents(NAMES_API, year)]);
  const names = new Map(named.map(e => [e.event_key, e.name]));
  return events.map(e => ({ ...e, name: names.get(e.event_key) ?? KEPT_NAMES[e.name] ?? e.name }));
}

// The celebration's liturgical colour: litcal lists the preferred one first
// (rose Sundays come as ['rose', 'purple']). It says "purple"; the Church's
// own word, and the one the API uses, is "violet".
//
// Martyrs are the exception: a bishop or virgin who was also martyred comes as
// ['white', 'red'], and the first would be wrong. Red is the colour "on
// celebrations of Martyr Saints" (General Instruction of the Roman Missal, 346).
function colorOf(e) {
  if (/\bmartyrs?\b/i.test(e.name) && e.color?.includes('red')) return 'red';
  const c = (e.color && e.color[0]) || null;
  return c === 'purple' ? 'violet' : c;
}

// One winning celebration per date: the highest-graded non-vigil entry.
// Vigil Masses (evening-of-the-day-before anticipations) aren't "today's"
// celebration for a daily-glance page, so they're excluded from consideration.
//
// weekday_name is kept only when the API itself returns a ferial weekday
// (grade 0) sibling alongside the winning celebration. That mirrors the
// Church's own model: on an *optional* memorial the weekday is still the
// day's default celebration (the memorial is a choice), so litcal returns
// both; on obligatory memorials, feasts, and solemnities the celebration
// replaces the weekday outright, litcal returns no ferial sibling, and no
// weekday name is invented here — the page shows the celebration itself.
function reduceToOnePerDate(events) {
  const byDate = new Map();
  for (const e of events) {
    if (e.is_vigil_mass) continue;
    const date = e.date.slice(0, 10);
    const prev = byDate.get(date) || {};
    if (e.grade === 0) {
      byDate.set(date, {
        name: prev.name ?? e.name,
        grade: prev.grade ?? e.grade,
        grade_lcl: prev.grade_lcl ?? e.grade_lcl,
        color: prev.color ?? colorOf(e),
        season: prev.season ?? e.liturgical_season,
        weekday_name: e.name,
      });
    } else if (prev.grade === undefined || e.grade > prev.grade) {
      byDate.set(date, {
        ...prev, name: e.name, grade: e.grade, grade_lcl: e.grade_lcl,
        color: colorOf(e), season: e.liturgical_season,
      });
    }
  }

  // Only keep weekday_name where it differs from the winning name — i.e.
  // where a memorial actually sits on top of a still-in-force ferial day.
  const out = new Map();
  for (const [date, entry] of byDate) {
    const { weekday_name, ...rest } = entry;
    out.set(date, weekday_name && weekday_name !== rest.name ? { ...rest, weekday_name } : rest);
  }
  return Object.fromEntries([...out.entries()].sort());
}

async function main() {
  const years = process.argv.slice(2).map(Number);
  if (!years.length) {
    console.error('Usage: node scripts/fetch-calendar.mjs <year> [year...]');
    process.exit(1);
  }
  const fs = await import('node:fs/promises');
  // litcal's "year" param is a liturgical year, not a Gregorian one: fetching
  // year=Y returns Advent(Y-1) through Christ the King(Y), so Advent/December
  // of a Gregorian year Y actually lives in the year=Y+1 response. Fetch both
  // and merge so each output file has full Jan 1–Dec 31 coverage.
  for (const year of years) {
    const [thisYear, nextYear] = await Promise.all([fetchYear(year), fetchYear(year + 1)]);
    const byDate = { ...reduceToOnePerDate(thisYear), ...reduceToOnePerDate(nextYear) };
    const filtered = Object.fromEntries(
      Object.entries(byDate).filter(([date]) => date.startsWith(String(year))).sort()
    );
    const out = `ordo/calendar-${year}.json`;
    await fs.writeFile(out, JSON.stringify(filtered, null, 0));
    console.log(`wrote ${out} (${Object.keys(filtered).length} dates)`);
  }
}

main().catch(err => { console.error(err); process.exit(1); });
