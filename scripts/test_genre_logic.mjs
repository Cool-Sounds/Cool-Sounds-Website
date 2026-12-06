// Genre chips: splitting the CMS field, compact chips, escaping, and the three display contexts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitGenres, genreTags } from '../themes/coolsounds-ui/assets/js/lib/genres.js';
import { createCatalog } from '../themes/coolsounds-ui/assets/js/lib/catalog.js';
import { createCards } from '../themes/coolsounds-ui/assets/js/ui/cards.js';
import { boardHtml } from '../themes/coolsounds-ui/assets/js/timetable/board.js';
import { normalizeSlots } from '../themes/coolsounds-ui/assets/js/lib/schedule.js';

const tags = (value) => splitGenres(value);
assert.deepEqual(tags('Pop · Rock · Jazz'), ['Pop', 'Rock', 'Jazz']);
assert.deepEqual(tags('Indie, Pop, Indie'), ['Indie', 'Pop']);
assert.deepEqual(tags('Hip-Hop / Rap'), ['Hip-Hop', 'Rap']);
assert.deepEqual(tags(''), []);
assert.equal(genreTags(''), '');

const html = genreTags('Indie, Pop, Jazz', 'timeline-genres', 2);
assert.match(html, /class="genre-tags timeline-genres"/);
assert.match(html, /Indie/);
assert.match(html, /Pop/);
assert.match(html, /\+1/);
assert.doesNotMatch(html, /class="genre-tag">Jazz/);
assert.match(genreTags('<svg/onload=alert(1)>'), /&lt;svg/);
assert.doesNotMatch(genreTags('<svg/onload=alert(1)>'), /<svg/);

// Display contexts: artist cards, timetable sets, NOW PLAYING.
const catalog = createCatalog({
  currentYear: 2026,
  bands: [{ slug: 'j31', name: 'J31', genre: 'Indie, Pop', url: '/bands/j31/' }],
  years: [{ year: 2026, date: '2026-02-14', lineup: ['j31'], stages: [{ name: 'A', slots: [{ band: 'j31', start: '19:00', end: '19:20' }] }] }],
});
assert.match(createCards(catalog).renderCard(catalog.bands[0], 0), /genre-tags artist-genre-tags/, 'artist cards must have tags');
const sets = normalizeSlots(catalog.years[0], catalog.bySlug);
const board = boardHtml(sets, catalog.years[0].stages, { stageFilter: 'all', saved: [], matches: () => true }).html;
assert.match(board, /genre-tags timeline-genres/, 'timetable must have tags');
const live = readFileSync(new URL('../themes/coolsounds-ui/assets/js/timetable/live.js', import.meta.url), 'utf8');
assert.ok(live.includes("genreTags(a.band?.genre, 'live-genre-tags', 2)"), 'now playing must have tags');

console.log('PASS: split genres, legacy delimiters, duplicate suppression, compact chips, escaping and three display contexts.');
