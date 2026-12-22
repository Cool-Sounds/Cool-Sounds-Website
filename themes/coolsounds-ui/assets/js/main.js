/**
 * CoolSounds front end. Bundled by Hugo (js.Build) into one script.
 *
 *   lib/        pure helpers (no DOM except dom.js), unit-tested in scripts/
 *   ui/         reusable widgets: navigation, cards, genre filter
 *   pages/      page-specific setup, chosen by <main data-page="…">
 *   timetable/  stage timetable with live status (event, year and archive pages)
 */
import { qs } from './lib/dom.js';
import { readCatalog } from './lib/catalog.js';
import { setupNav } from './ui/nav.js';
import { setupCountdown } from './ui/countdown.js';
import { setupMapMenus } from './ui/map-menu.js';
import { setupBannerVideos } from './ui/banner-video.js';
import { setupSectionUrl } from './ui/section-url.js';
import { createCards } from './ui/cards.js';
import { setupDirectory } from './pages/directory.js';
import { setupEventLineup, setupYearLineup } from './pages/lineup.js';
import { setupBand } from './pages/band.js';
import { setupTimetable } from './timetable/timetable.js';

const PAGES = {
  archive: setupDirectory,
  bands: setupDirectory,
  event: setupEventLineup,
  year: setupYearLineup,
  band: setupBand,
};

setupNav();
setupMapMenus();
setupBannerVideos();

const catalog = readCatalog(qs('#catalog-data'));
if (catalog) {
  setupCountdown(catalog);
  const page = qs('main')?.dataset.page;
  const context = { catalog, cards: createCards(catalog), page };
  PAGES[page]?.(context);
  setupTimetable(context);
}

// Last: the lists above change the height of the sections.
setupSectionUrl();
