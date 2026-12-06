// Genre multi-select and non-destructive timetable filtering.
import assert from 'node:assert/strict';
import { genreKey, matchesGenres, genreChoices } from '../themes/coolsounds-ui/assets/js/lib/genres.js';
import { normalizeSlots } from '../themes/coolsounds-ui/assets/js/lib/schedule.js';
import { boardHtml } from '../themes/coolsounds-ui/assets/js/timetable/board.js';

const choose = (...tags) => new Set(tags.map(genreKey));
assert.equal(matchesGenres('Indie, Jazz', choose()), true);
assert.equal(matchesGenres('Indie, Jazz', choose('Jazz')), true);
assert.equal(matchesGenres('Indie, Jazz', choose('Rock')), false);
assert.equal(matchesGenres('Indie, Jazz', choose('Jazz', 'Rock')), true);
assert.equal(matchesGenres('', choose('Rock')), false);
assert.equal(matchesGenres('Pop', choose('POP')), true);

const labels = (list) => genreChoices(list).map(([, v]) => [v.label, v.count]);
assert.deepEqual(labels([{ genre: 'Jazz, Pop' }, { genre: 'Jazz' }, { genre: 'Rock' }]), [['Jazz', 2], ['Pop', 1], ['Rock', 1]]);
assert.deepEqual(
  labels([{ genre: 'Akustik' }, { genre: 'Rock' }, { genre: 'Rock, Pop' }, { genre: 'Pop' }, { genre: 'Rock' }]),
  [['Rock', 3], ['Pop', 2], ['Akustik', 1]],
  'genres sorted by count, then name',
);

// Filters fade sets but never remove stages or sets.
const year = {
  year: 2099,
  stages: [
    { name: 'A', slots: [{ band: 'x', start: '18:00', end: '18:20' }, { band: 'y', start: '18:30', end: '18:50' }] },
    { name: 'B', slots: [{ band: 'z', start: '18:10', end: '18:30' }] },
  ],
};
const sets = normalizeSlots(year);
const html = boardHtml(sets, year.stages, { stageFilter: 'A', saved: [], matches: () => false }).html;
assert.equal((html.match(/class="timeline-stagehead/g) || []).length, 2, 'timetable must keep every stage');
assert.equal((html.match(/<article class="timeline-act/g) || []).length, 3, 'timetable must keep all original set blocks');
assert.equal((html.match(/timeline-act[^"]*is-filtered-out/g) || []).length, 3, 'timetable must fade nonmatches');
assert.match(html, /timeline-stagehead is-filtered-out/, 'other stages are faded when one stage is selected');

console.log('PASS: multi-select genre logic, counts, case folding and non-destructive timetable filtering.');
