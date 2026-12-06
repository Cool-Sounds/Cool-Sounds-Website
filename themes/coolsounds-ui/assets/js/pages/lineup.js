/** Lineup grids with a genre filter: event page (current year) and year pages. */
import { qs } from '../lib/dom.js';
import { matchesGenres } from '../lib/genres.js';
import { setupGenreFilter } from '../ui/genre-filter.js';

export function setupEventLineup({ catalog, cards }) {
  const lineup = catalog.getLineup(catalog.current);
  const empty = qs('#event-lineup-empty');
  const defaultEmpty = empty?.innerHTML;
  const genres = setupGenreFilter('#lineup-genre-filter', () => lineup, draw);

  function draw() {
    const filtered = lineup.filter((b) => matchesGenres(b.genre, genres.selected));
    cards.drawCards(qs('#event-lineup-grid'), filtered);
    if (empty) {
      empty.hidden = filtered.length > 0;
      const noMatch = lineup.length && genres.selected.size && !filtered.length;
      empty.innerHTML = noMatch
        ? '<strong>NO MATCH.</strong><p>Keine Bands für diese Genre-Auswahl. Wähle andere Tags oder ALLE.</p>'
        : defaultEmpty;
    }
    genres.render();
  }
  draw();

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
