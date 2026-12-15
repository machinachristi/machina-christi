#!/usr/bin/env node
// Checks every YouTube video choir practice links to, before a new sheet's songs
// go up, and prints what each one really is.
//
//   node scripts/check-choir-videos.mjs                  every video in choir/songs.json
//   node scripts/check-choir-videos.mjs ID [ID ...]      just these (IDs or full links)
//
// For each video it asks YouTube's public oEmbed address ("what is at this
// link?"), which answers with the video's title and channel without opening
// the page. A 404 or 401 means the video is gone, private, or can't be shown
// on other sites. Read the titles, not just the ticks: a link can work and
// still be the wrong song (the first Advent list's "Holy" played the Gloria).
//
// Exits with 1 if any video fails, so it can stand in front of a commit.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ID = /^[A-Za-z0-9_-]{11}$/;

// A pasted link becomes its 11-character ID: youtu.be/ID, watch?v=ID,
// embed/ID, shorts/ID; anything after it (&list=, &index=, ?si=) is dropped.
function idOf(text) {
  const s = String(text).trim();
  if (ID.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname.endsWith('youtu.be')) return u.pathname.slice(1, 12);
    if (u.searchParams.get('v')) return u.searchParams.get('v').slice(0, 11);
    const m = u.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
  } catch { /* not a link */ }
  return null;
}

function videosToCheck(args) {
  if (args.length) {
    return args.map(a => ({ song: '(given)', id: idOf(a), raw: a }));
  }
  const data = JSON.parse(readFileSync(join(ROOT, 'choir', 'songs.json'), 'utf8'));
  return data.songs.flatMap(s => s.videoIds.map(id => ({ song: s.id, id, raw: id, source: s.source })));
}

async function oembed(id) {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'site-link-check' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) return { ok: false, status: r.status };
      const j = await r.json();
      return { ok: true, status: r.status, title: j.title, channel: j.author_name };
    } catch (e) {
      if (attempt >= 3) return { ok: false, status: `no answer (${e.name})` };
      await new Promise(res => setTimeout(res, 1000 * attempt));
    }
  }
}

const list = videosToCheck(process.argv.slice(2));
let failed = 0;
const rows = [];
for (const v of list) {
  if (!v.id || !ID.test(v.id)) {
    failed++;
    rows.push([v.song, String(v.raw), '✗ not a video ID or link', '']);
    continue;
  }
  const a = await oembed(v.id);
  if (!a.ok) failed++;
  rows.push([
    v.source === 'found' ? `${v.song} (found)` : v.song,
    v.id,
    a.ok ? '✓' : `✗ ${a.status}`,
    a.ok ? `${a.title} — ${a.channel}` : '',
  ]);
}

const widths = [0, 1, 2].map(i => Math.max(...rows.map(r => String(r[i]).length), 4));
for (const r of rows) console.log(r.map((c, i) => (i < 3 ? String(c).padEnd(widths[i]) : c)).join('  '));
console.log(`\n${rows.length - failed} of ${rows.length} videos answer.${failed ? ' Fix or replace the ✗ ones.' : ''}`);
process.exit(failed ? 1 : 0);
