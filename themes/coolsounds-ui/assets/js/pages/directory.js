/** Year strip (archive) and band directory (/bands/): text search + genre filter. */
import { qs } from '../lib/dom.js';
import { byName } from '../lib/text.js';
import { matchesGenres, searchText } from '../lib/genres.js';
import { setupGenreFilter } from '../ui/genre-filter.js';

export function setupDirectory({ catalog, cards }) {
  const { bands } = catalog;
  cards.renderYears(qs('#year-strip'));

  const grid = qs('#archive-grid');
  if (!grid) return;
  const field = qs('#artist-search');
  const empty = qs('#archive-empty');
  const count = qs('#artist-count');
  const genres = setupGenreFilter('#directory-genre-filter', () => bands, () => draw());

  function draw() {
    const text = (field?.value || '').toLocaleLowerCase('de');
    const list = bands
      .filter((b) => matchesGenres(b.genre, genres.selected) && searchText(b).includes(text))
      .sort(byName);
    cards.drawCards(grid, list);
    if (empty) empty.hidden = list.length > 0;
    if (count) count.textContent = `${list.length} ARTISTS`;
    genres.render();
  }

  field?.addEventListener('input', draw);
  draw();
}
