/**
 * Home: "Meet the noise" shows exactly two grid rows of random bands.
 * Until 14 days after the current edition's date they come from that year's
 * lineup (topped up from the archive while it is short); afterwards from all years.
 */
import { qs } from '../lib/dom.js';
import { dayStart, DAY_MS } from '../lib/time.js';

const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function setupHome({ catalog, cards }) {
  const { years, bands, current, getLineup } = catalog;
  const eventDay = dayStart(current?.date);
  const archivePhase = Number.isFinite(eventDay) && Date.now() >= eventDay + 15 * DAY_MS;
  const archiveBands = [...new Map(years.flatMap(getLineup).map((b) => [b.slug, b])).values()];
  const currentBands = archivePhase ? [] : getLineup(current);
  const currentSlugs = new Set(currentBands.map((b) => b.slug));
  const others = (archiveBands.length ? archiveBands : bands).filter((b) => !currentSlugs.has(b.slug));
  const pool = [...shuffle(currentBands), ...shuffle(others)];

  const grid = qs('#featured-grid');
  let shownColumns = 0;
  const drawTwoRows = () => {
    if (!grid) return;
    const columns = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length);
    if (columns === shownColumns) return;
    shownColumns = columns;
    cards.drawCards(grid, pool.slice(0, columns * 2));
  };
  drawTwoRows();
  addEventListener('resize', drawTwoRows);

  cards.renderYears(qs('#year-strip'));
}
