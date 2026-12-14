/**
 * Lineup grids. Festival home page: one row of random acts from the current year,
 * no filter. Year pages: the full lineup with a genre filter.
 */
import { qs } from '../lib/dom.js';
import { matchesGenres } from '../lib/genres.js';
import { setupGenreFilter } from '../ui/genre-filter.js';

const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function setupEventLineup({ catalog, cards }) {
  const lineup = catalog.getLineup(catalog.current);
  const pool = shuffle(lineup);
  const grid = qs('#event-lineup-grid');
  const more = qs('#event-lineup-more');
  const empty = qs('#event-lineup-empty');
  if (empty) empty.hidden = lineup.length > 0;

  // One grid row: as many cards as the grid has columns at this width.
  let shownColumns = 0;
  const drawRow = () => {
    if (!grid) return;
    const columns = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length);
    if (columns === shownColumns) return;
    shownColumns = columns;
    cards.drawCards(grid, pool.slice(0, columns));
    if (more) more.hidden = lineup.length <= columns;
  };
  drawRow();
  addEventListener('resize', drawRow);

  if (lineup.length) {
    qs('#event-lineup-desc').textContent = `${lineup.length} Artists für ${catalog.currentYear} gelistet.`;
    qs('#lineup-status').textContent = `${lineup.length} angekündigte Artists`;
  }
}

export function setupYearLineup({ catalog, cards }) {
  const year = catalog.findYear(qs('main').dataset.year);
  const lineup = catalog.getLineup(year);
  const empty = qs('#year-empty');
  const defaultText = empty?.textContent;
  const genres = setupGenreFilter('#year-genre-filter', () => lineup, draw);

  function draw() {
    const filtered = lineup.filter((b) => matchesGenres(b.genre, genres.selected));
    cards.drawCards(qs('#year-grid'), filtered);
    if (empty) {
      empty.hidden = filtered.length > 0;
      empty.textContent = lineup.length && genres.selected.size
        ? 'Keine Bands mit diesen Genre-Tags. Filter zurücksetzen mit ALLE.'
        : defaultText;
    }
    genres.render();
  }
  draw();
}
