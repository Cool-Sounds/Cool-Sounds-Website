/**
 * Live panel: festival clock, NOW PLAYING / up next, the JETZT line on the
 * board and the highlight of running sets.
 */
import { qs, qsa } from '../lib/dom.js';
import { escape } from '../lib/text.js';
import { genreTags } from '../lib/genres.js';
import { padTime, berlinNow, fmtClock, isoDateTime, countdown } from '../lib/time.js';
import { normalizeSlots, currentPosition } from '../lib/schedule.js';

const PLACEHOLDER = (text) => `<div class="live-placeholder">${text}</div>`;

const upNextHtml = (a, label) =>
  `<div class="live-upnext"><span>${escape(a.stage)}</span><strong>${escape(a.artist)}</strong>${genreTags(a.band?.genre, 'live-genre-tags', 2)}<small>${label} ${escape(a.startLabel)}</small></div>`;

const nowPlayingHtml = (a, position, matches) => {
  const progress = Math.min(100, Math.max(0, ((position - a.start) / (a.end - a.start)) * 100));
  return `<button type="button" class="live-act ${matches(a) ? '' : 'is-filtered-out'}" data-jump-stage="${escape(a.stage)}" style="--stage-color:${escape(a.color)}">`
    + `<span class="live-stage">${escape(a.stage)}</span><strong>${escape(a.artist)}</strong>`
    + genreTags(a.band?.genre, 'live-genre-tags', 2)
    + `<small>JETZT · BIS ${escape(a.endLabel)} · ${countdown(a.end - position)} ÜBRIG</small>`
    + `<span class="live-progress" style="--progress:${progress}%"></span></button>`;
};

/** Update the clock only (called every second between full renders). */
export function tickClock() {
  const clock = qs('#festival-clock');
  if (!clock) return;
  const now = berlinNow();
  clock.textContent = fmtClock(now);
  clock.dateTime = isoDateTime(now);
}

/**
 * Full live render for `year`.
 * @param {object} options  {bySlug, testClock (null = real time), matches(set)}
 */
export function renderLive(year, { bySlug, testClock, matches }) {
  const isTest = testClock !== null;
  const sets = normalizeSlots(year, bySlug);
  const position = currentPosition(year, bySlug, { testClock });
  const now = berlinNow();
  const el = {
    clock: qs('#festival-clock'), heading: qs('#clock-heading'), sub: qs('#clock-subtitle'),
    title: qs('#live-title'), mode: qs('#live-mode'), detail: qs('#live-status-detail'),
    items: qs('#live-acts'), dash: qs('#live-dashboard'),
  };

  const first = sets.length ? Math.min(...sets.map((a) => a.start)) : null;
  const last = sets.length ? Math.max(...sets.map((a) => a.end)) : null;
  const during = position !== null && first !== null && position >= first && position < last;
  const playing = sets.filter((a) => position !== null && a.start <= position && position < a.end);

  // Clock and mode
  el.clock.textContent = isTest && position !== null ? `${padTime(position)}:00` : fmtClock(now);
  el.clock.dateTime = isTest ? '' : isoDateTime(now);
  el.heading.textContent = isTest ? 'TESTMODUS / UHRZEIT' : 'LOKALZEIT / WEISENHEIM';
  el.sub.textContent = isTest ? 'SIMULIERT · KEINE ECHTZEIT' : 'EUROPE/BERLIN · AUTOMATISCH';
  el.dash.classList.toggle('is-happening', during);
  el.dash.classList.toggle('is-simulation', isTest);
  el.mode.textContent = isTest ? 'LIVE-DEMO · SIMULATION' : during ? '● LIVE JETZT' : 'FESTIVAL STATUS';

  // Status text and act list
  if (!sets.length) {
    el.title.textContent = 'COMING SOON.';
    el.detail.textContent = 'Für dieses Jahr gibt es noch keinen veröffentlichten Spielplan.';
    el.items.innerHTML = PLACEHOLDER('Sobald die Redaktion Acts und Auftrittszeiten einträgt, werden hier die aktuell spielenden Bands automatisch angezeigt.');
  } else if (during) {
    el.title.textContent = playing.length ? 'NOW PLAYING.' : 'ZWISCHEN DEN SETS.';
    el.detail.textContent = playing.length
      ? `${playing.length} ${playing.length === 1 ? 'ACT' : 'ACTS'} GERADE AUF DER BÜHNE`
      : 'Gerade kein Act auf den gewählten Bühnen.';
    if (playing.length) {
      el.items.innerHTML = playing.map((a) => nowPlayingHtml(a, position, matches)).join('');
    } else {
      const next = sets.filter((a) => a.start > position).sort((a, b) => a.start - b.start).slice(0, 3);
      el.items.innerHTML = next.length
        ? next.map((a) => upNextHtml(a, 'ALS NÄCHSTES')).join('')
        : PLACEHOLDER('Auf diesen Bühnen sind heute keine weiteren Auftritte geplant.');
    }
  } else {
    const inFuture = position === null || position < first;
    el.title.textContent = inFuture ? 'THE NEXT WAVE.' : 'THAT WAS LOUD.';
    el.detail.textContent = isTest
      ? 'Demo-Zeit liegt außerhalb der Auftritte.'
      : inFuture ? `Festivalprogramm ${year.year} · Start ${padTime(first)} Uhr` : `Programm ${year.year} ist beendet.`;
    const next = sets.slice().sort((a, b) => a.start - b.start).slice(0, 3);
    el.items.innerHTML = inFuture
      ? next.map((a) => upNextHtml(a, 'AB')).join('')
      : PLACEHOLDER('Danke für ein Festival voller Musik. Die Auftritte bleiben im Archiv sichtbar.');
  }

  // Highlight running sets on the board
  qsa('.timeline-act').forEach((node) => {
    const a = sets.find((s) => s.id === node.dataset.act);
    node.classList.toggle('is-playing', Boolean(during && a && a.start <= position && position < a.end));
  });

  // JETZT line
  const line = qs('#timeline-now');
  if (line) {
    const origin = Number(line.dataset.origin);
    const scale = Number(line.dataset.scale);
    const max = Number(line.dataset.max);
    const visible = during && Number.isFinite(origin) && position >= origin && position <= max;
    line.hidden = !visible;
    if (visible) {
      line.style.top = `${Math.round((position - origin) * scale)}px`;
      line.querySelector('span').textContent = padTime(position);
    }
  }
  const jump = qs('#jump-now');
  if (jump) jump.hidden = !during;
}
