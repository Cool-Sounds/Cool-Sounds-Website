/**
 * Interactive stage timetable, driven entirely by the CMS year records.
 *
 * - Event and year pages show their own year; the archive page shows every
 *   past edition with bands and switches between them (no live clock there).
 * - Filters (stage, text, genre, favourites) fade non-matching sets.
 * - Favourites are kept in localStorage and can be exported as .ics.
 * - The stage map below (stage-map.js) follows the year and the stage filter.
 * - ?liveDemo=HH:MM simulates a time, only if live_demo is on in data/settings.yaml.
 */
import { qs, qsa } from '../lib/dom.js';
import { escape } from '../lib/text.js';
import { splitGenres, matchesGenres } from '../lib/genres.js';
import { berlinNow } from '../lib/time.js';
import { normalizeSlots, bandsWithSets } from '../lib/schedule.js';
import { buildCalendar, downloadText } from '../lib/ics.js';
import { setupGenreFilter } from '../ui/genre-filter.js';
import { stageFiltersHtml, emptyBoardHtml, boardHtml } from './board.js';
import { renderLive, tickClock } from './live.js';
import { createStageMap } from './stage-map.js';

const SAVED_KEY = 'coolsounds-saved-acts-v3';

const loadSaved = () => {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); } catch { return []; }
};
const storeSaved = (ids) => {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(ids)); } catch { /* storage unavailable */ }
};

/** Status texts above and below the board. */
function statusTexts({ archive, isTest, year, setCount }) {
  const y = year.year;
  return {
    status: archive
      ? `ARCHIV ${y} / ${setCount ? setCount + ' SETS' : 'LINE-UP'}`
      : setCount ? `PROGRAMM ${y} / ${setCount} LIVE SETS` : `PROGRAMM ${y} NOCH OFFEN`,
    note: archive
      ? (setCount
        ? `Bühnen und Spielzeiten der Ausgabe ${y}, wie veröffentlicht.`
        : `Für ${y} sind keine Bühnen und Spielzeiten dokumentiert. Die Bands stehen im Line-up darunter.`)
      : isTest ? 'TESTMODUS: Die angezeigte Uhrzeit ist simuliert, keine echten laufenden Auftritte.'
        : setCount ? 'Live-Status erscheint automatisch während des Festivals. Bühnen und Lieblingsacts filtern.'
          : 'Die Redaktion veröffentlicht Bühnen und Bands, sobald sie bestätigt sind.',
    disclaimer: archive
      ? `Archiv · Programmstand der Edition ${y}. Zeitangaben Europe/Berlin.`
      : isTest ? 'TESTMODUS · Die Zeit ist simuliert. Nur die reguläre Seite ohne ?liveDemo= zeigt den echten Live-Status.'
        : setCount ? `Programmstand: Edition ${y}. Zeitangaben Europe/Berlin, Änderungen vorbehalten. Die Live-Uhr basiert auf der Gerätezeit.`
          : 'Noch keine bestätigten Bands, Bühnen oder Uhrzeiten für diese Ausgabe.',
  };
}

export function setupTimetable({ catalog, cards, page }) {
  const board = qs('#schedule-grid');
  if (!board) return;
  const { years, bySlug, currentYear, getLineup } = catalog;
  const archive = page === 'archive';

  // Archive: every past edition with bands, newest first. Other pages: their own year.
  const pastYears = years.filter((y) => Number(y.year) < currentYear && getLineup(y).length > 0);
  if (archive && !pastYears.length) {
    qs('#timetable')?.remove();
    qs('#archive-edition')?.remove();
    return;
  }
  const pageYear = archive ? Number(pastYears[0].year) : (Number(qs('main').dataset.year) || currentYear);
  const baseYear = catalog.findYear(pageYear);
  const selectableYears = archive ? pastYears : [baseYear].filter(Boolean);
  const testClock = !archive && catalog.liveDemo ? new URLSearchParams(location.search).get('liveDemo') : null;
  const isTest = testClock !== null;

  const state = { year: baseYear, stage: 'all', query: '', onlySaved: false, saved: loadSaved() };
  const genreFilter = setupGenreFilter('#schedule-genre-filter', () => bandsWithSets(normalizeSlots(state.year, bySlug)), render);

  /** Does a set match all active filters? (stage AND genre AND text AND favourites) */
  const matches = (a) =>
    (state.stage === 'all' || a.stage === state.stage)
    && matchesGenres(a.band?.genre, genreFilter.selected)
    && (!state.query || `${a.artist} ${a.stage} ${splitGenres(a.band?.genre).join(' ')}`.toLocaleLowerCase('de').includes(state.query))
    && (!state.onlySaved || state.saved.includes(a.id));

  const live = () => { if (!archive) renderLive(state.year, { bySlug, testClock, matches }); };

  // ---- year switcher (archive only)
  const modes = qs('#schedule-modes');
  if (modes && selectableYears.length < 2) {
    modes.remove();
  } else if (modes) {
    modes.innerHTML = selectableYears.map((y) => `<button type="button" data-year="${y.year}">${y.year}</button>`).join('');
    modes.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-year]');
      if (button) selectYear(button.dataset.year);
    });
  }

  function selectYear(yearValue) {
    const year = selectableYears.find((y) => Number(y.year) === Number(yearValue));
    if (!year) return false;
    Object.assign(state, { year, stage: 'all', query: '', onlySaved: false });
    genreFilter.reset();
    qs('#schedule-search').value = '';
    render();
    return true;
  }

  // Archive: past-year tiles open that edition below instead of leaving the page.
  if (archive) {
    qs('#year-strip')?.addEventListener('click', (e) => {
      const tile = e.target.closest('a.year-tile[data-year]');
      if (tile && selectYear(tile.dataset.year)) {
        e.preventDefault();
        qs('#timetable')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // ---- archive: lineup of the selected edition
  function renderArchiveLineup() {
    if (!archive) return;
    const year = state.year;
    const list = getLineup(year).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    cards.drawCards(qs('#archive-edition-grid'), list);
    const title = qs('#archive-edition-title');
    if (title) title.innerHTML = `LINE-UP<br><em>${escape(year.year)}.</em>`;
    const desc = qs('#archive-edition-desc');
    if (desc) desc.textContent = `${list.length} ${list.length === 1 ? 'Band' : 'Bands'} bei CoolSounds ${year.year}.`;
    const link = qs('#archive-edition-link');
    if (link) link.href = year.url;
  }

  // ---- main render
  const stageFilters = qs('#stage-filters');
  const stageMap = createStageMap();

  function render() {
    const year = state.year;
    const sets = normalizeSlots(year, bySlug);
    const stages = year?.stages || [];
    const shown = sets.filter(matches);
    const savedCount = sets.filter((a) => state.saved.includes(a.id)).length;
    genreFilter.render();
    renderArchiveLineup();

    qsa('#schedule-modes button').forEach((b) => {
      const active = Number(b.dataset.year) === year?.year;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    const texts = statusTexts({ archive, isTest, year, setCount: sets.length });
    qs('#schedule-status').textContent = texts.status;
    qs('#schedule-note').textContent = texts.note;
    qs('#schedule-disclaimer').textContent = texts.disclaimer;
    qs('#schedule-date').textContent = `${year?.dateLabel || year?.year || pageYear}`.toUpperCase();
    qs('#schedule-count').textContent = shown.length === sets.length
      ? `${sets.length} AUFTRITTE`
      : `${shown.length} / ${sets.length} AUFTRITTE IM FOKUS`;

    const feedback = qs('#schedule-filter-feedback');
    if (feedback) {
      const filtering = state.stage !== 'all' || Boolean(state.query) || state.onlySaved || genreFilter.selected.size > 0;
      feedback.hidden = !filtering;
      feedback.textContent = shown.length
        ? `${shown.length} Treffer hervorgehoben. Die übrigen Acts bleiben ausgegraut an ihrem Platz.`
        : 'Keine Treffer. Alle Acts bleiben ausgegraut zur Orientierung sichtbar.';
    }

    qs('#favorites-count').textContent = String(savedCount);
    const favButton = qs('#only-favorites');
    favButton.classList.toggle('active', state.onlySaved);
    favButton.setAttribute('aria-pressed', String(state.onlySaved));

    stageFilters.innerHTML = stageFiltersHtml(stages, { archive });
    qsa('#stage-filters [data-stage]').forEach((b) => {
      const on = b.dataset.stage === state.stage;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    qs('#export-calendar').disabled = archive || savedCount === 0;
    stageMap?.update(year, state.stage);

    if (!sets.length) {
      board.className = 'schedule-empty';
      board.removeAttribute('style');
      board.innerHTML = emptyBoardHtml({ archive });
    } else {
      board.className = 'timeline-board' + (stages.length === 1 ? ' single' : '');
      board.style.setProperty('--stage-count', String(stages.length));
      board.innerHTML = boardHtml(sets, stages, { stageFilter: state.stage, saved: state.saved, matches }).html;
    }
    live();
  }

  // ---- controls
  stageFilters.addEventListener('click', (e) => {
    const button = e.target.closest('[data-stage]');
    if (!button) return;
    state.stage = button.dataset.stage;
    render();
  });

  board.addEventListener('click', (e) => {
    const button = e.target.closest('[data-save]');
    if (!button) return;
    const id = button.dataset.save;
    state.saved = state.saved.includes(id) ? state.saved.filter((s) => s !== id) : [...state.saved, id];
    storeSaved(state.saved);
    render();
  });

  // Clicking a NOW PLAYING card focuses its stage and scrolls to the JETZT line.
  qs('#live-acts')?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-jump-stage]');
    if (!card) return;
    state.stage = card.dataset.jumpStage;
    render();
    qs('#jump-now')?.click();
  });

  qs('#schedule-search')?.addEventListener('input', (e) => {
    state.query = e.target.value.trim().toLocaleLowerCase('de');
    render();
  });

  qs('#only-favorites')?.addEventListener('click', () => {
    state.onlySaved = !state.onlySaved;
    render();
  });

  qs('#jump-now')?.addEventListener('click', () => {
    const line = qs('#timeline-now');
    if (!line || line.hidden) return;
    const target = window.scrollY + line.getBoundingClientRect().top - window.innerHeight * 0.43;
    window.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
  });

  qs('#export-calendar')?.addEventListener('click', () => {
    const year = state.year;
    if (year?.year !== pageYear) return;
    const sets = normalizeSlots(year, bySlug).filter((a) => state.saved.includes(a.id));
    if (!sets.length) return;
    const text = buildCalendar(sets, { date: year.date, location: catalog.location });
    if (text) downloadText(text, `coolsounds-${year.year}-meine-acts.ics`);
  });

  render();

  // ---- clock: full live render once per minute, clock digits every second
  let lastMinute = '';
  setInterval(() => {
    const now = berlinNow();
    const minute = `${now.date}:${now.h}:${now.m}`;
    if (minute !== lastMinute) {
      lastMinute = minute;
      live();
    } else if (!isTest) {
      tickClock();
    }
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) live(); });
}
