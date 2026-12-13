// Live timetable: reads the catalog Hugo embeds in the built event page.
// Run `hugo --minify` first (PUBLIC_DIR overrides ./public).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCatalog } from '../themes/coolsounds-ui/assets/js/lib/catalog.js';
import { normalizeSlots, currentPosition, festivalWindow, countdownLabel, stagePoints } from '../themes/coolsounds-ui/assets/js/lib/schedule.js';
import { toMinute, padTime, berlinEpoch, daysUntil } from '../themes/coolsounds-ui/assets/js/lib/time.js';
import { buildCalendar } from '../themes/coolsounds-ui/assets/js/lib/ics.js';

const root = new URL('..', import.meta.url).pathname;
const pub = process.env.PUBLIC_DIR || root + 'public';
const html = readFileSync(pub + '/event/index.html', 'utf8');
const match = html.match(/<script[^>]*\bid="?catalog-data"?[^>]*>([\s\S]*?)<\/script>/);
assert.ok(match, 'Embedded catalog missing in built event page');
const catalog = createCatalog(JSON.parse(match[1]));

const archived = catalog.findYear(2026);
const upcoming = catalog.findYear(2027);
const slots = normalizeSlots(archived, catalog.bySlug);
assert.equal(slots.length, 40);
assert.equal(new Set(slots.map((s) => s.stage)).size, 5);

const at1935 = currentPosition(archived, catalog.bySlug, { testClock: '19:35' });
assert.equal(at1935, 19 * 60 + 35);
const active = slots.filter((a) => a.start <= at1935 && at1935 < a.end);
assert.ok(active.length >= 1, 'Demo should show at least one performing act at 19:35');
assert.equal(normalizeSlots(upcoming, catalog.bySlug).length, 0);

assert.equal(toMinute('18:45'), 1125);
assert.equal(padTime(25 * 60 + 5), '01:05');

const synthetic = { year: 2099, stages: [{ name: 'Stage A', slots: [{ band: 'j31', start: '23:40', end: '00:20' }, { band: 'j31', start: '00:30', end: '01:00' }] }] };
assert.deepEqual(normalizeSlots(synthetic).map((a) => [a.start, a.end]), [[1420, 1460], [1470, 1500]]);

// Header countdown: Berlin wall time -> epoch (CET, CEST, DST switch day), festival window, duration split.
assert.equal(berlinEpoch('2027-02-13', 18 * 60), Date.parse('2027-02-13T17:00:00Z'));
assert.equal(berlinEpoch('2026-07-01', 18 * 60), Date.parse('2026-07-01T16:00:00Z'));
assert.equal(berlinEpoch('2026-03-29', 12 * 60), Date.parse('2026-03-29T10:00:00Z'));
assert.equal(berlinEpoch('2099-02-14', 1470), Date.parse('2099-02-14T23:30:00Z'));
assert.deepEqual(festivalWindow(archived), { start: Date.parse('2026-02-21T17:00:00Z'), end: berlinEpoch('2026-02-21', Math.max(...slots.map((a) => a.end))) });
assert.equal(festivalWindow(upcoming).start, Date.parse('2027-02-13T17:00:00Z'), 'no sets yet: DEFAULT_START 18:00');
assert.equal(festivalWindow({ ...upcoming, startTime: '19:30' }).start, Date.parse('2027-02-13T18:30:00Z'), 'start_time wins');
assert.equal(festivalWindow({ year: 2099 }), null);
assert.equal(daysUntil('2027-02-13', new Date('2027-02-12T23:30:00Z')), 0, 'already the 13th in Berlin');
assert.equal(daysUntil('2027-02-13', new Date('2026-12-13T09:00:00Z')), 62);
assert.equal(countdownLabel(upcoming, new Date('2026-12-13T09:00:00Z')), 'NOCH 62 TAGE');
assert.equal(countdownLabel(upcoming, new Date('2027-02-12T09:00:00Z')), 'NOCH 1 TAG');
assert.equal(countdownLabel(upcoming, new Date('2027-02-13T09:00:00Z')), 'HEUTE');
assert.equal(countdownLabel(upcoming, new Date('2027-02-13T17:00:00Z')), 'JETZT LIVE');
assert.equal(countdownLabel(upcoming, new Date('2027-02-13T23:00:00Z')), '', 'over: header falls back to the date');
assert.equal(countdownLabel({ year: 2099 }), '');

// Stage map: stages with valid coordinates, numbered by stage position.
const points = stagePoints(archived);
assert.equal(points.length, 5, 'all 2026 stages have coordinates');
assert.deepEqual(points.map((p) => p.number), [1, 2, 3, 4, 5]);
assert.ok(points.every((p) => Math.abs(p.lat - 49.514) < 0.01 && Math.abs(p.lon - 8.153) < 0.01), '2026 stages lie in Weisenheim am Berg');
assert.deepEqual(stagePoints({ stages: [{ name: 'A', lat: '', lon: '' }, { name: 'B', lat: '91', lon: '8' }, { name: 'C', lat: '49.5', lon: '8.1', address: 'X' }] })
  .map((p) => [p.name, p.number, p.address]), [['C', 3, 'X']]);
assert.equal(stagePoints(upcoming).length, 0);

// Markup hooks the live panel needs.
const tpl = readFileSync(root + 'themes/coolsounds-ui/layouts/partials/timetable-section.html', 'utf8');
for (const id of ['live-dashboard', 'festival-clock', 'live-acts', 'jump-now', 'stage-map', 'stage-map-list', 'stage-map-canvas', 'stage-map-load']) assert.ok(tpl.includes(`id="${id}"`), `Missing ${id}`);

// .ics export: escaping, TZID, sets after midnight land on the next day.
const ics = buildCalendar(normalizeSlots(synthetic).map((a) => ({ ...a, artist: 'A; B, C' })), {
  date: '2099-02-14', location: 'Weisenheim', now: new Date('2099-01-01T12:00:00Z'),
});
assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
assert.match(ics, /DTSTART;TZID=Europe\/Berlin:20990214T234000\r\n/);
assert.match(ics, /DTEND;TZID=Europe\/Berlin:20990215T002000\r\n/);
assert.match(ics, /DTSTART;TZID=Europe\/Berlin:20990215T003000\r\n/);
assert.ok(ics.includes('SUMMARY:A\\; B\\, C · CoolSounds 2099\r\n'), 'commas and semicolons must be escaped');
assert.match(ics, /DTSTAMP:20990101T120000Z\r\n/);
assert.equal(buildCalendar([], { date: 'kein Datum' }), null);

console.log('PASS: 40 acts, five stages, live demo bands, Berlin clock helpers, midnight crossover, .ics export, header countdown, stage map and empty 2027.');
console.log(`SIMULATION 19:35: ${active.map((a) => a.artist + ' @ ' + a.stage).join('; ')}`);
