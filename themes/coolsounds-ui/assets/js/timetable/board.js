/**
 * Timetable markup: stage filter buttons and the time-scaled board.
 * Pure functions (no DOM access) so they can be unit-tested.
 *
 * Filters never remove stage lanes or sets; non-matching sets are only faded
 * (`is-filtered-out`) so the time axis and overlaps stay readable.
 */
import { escape } from '../lib/text.js';
import { padTime } from '../lib/time.js';
import { genreTags } from '../lib/genres.js';
import { stageColor } from '../lib/schedule.js';

/** Pixels per minute. A 20-minute set needs room for time, name and genre chips. */
export const SCALE = 5.1;
/** Sets shorter than this (in px) use the compact layout. */
const COMPACT_BELOW = 125;

export function stageFiltersHtml(stages, { archive }) {
  if (!stages.length) {
    return `<span class="kicker">${archive ? 'KEINE STAGES DOKUMENTIERT' : 'STAGES WERDEN NOCH BEKANNTGEGEBEN'}</span>`;
  }
  return '<button class="stage-filter" data-stage="all">ALLE STAGES</button>'
    + stages.map((s, i) =>
      `<button class="stage-filter" data-stage="${escape(s.name)}" style="--stage-color:${escape(stageColor(s, i))}"><span class="color-dot"></span>${escape(s.name)}</button>`,
    ).join('');
}

export const emptyBoardHtml = ({ archive }) => (archive
  ? '<b>KEIN TIMETABLE ✳</b><p>Für diese Ausgabe sind keine Spielzeiten dokumentiert. Das Line-up steht direkt darunter.</p>'
  : '<b>COMING SOON ✳</b><p>Hier wächst der Bühnenplan. Alle LIVE-Funktionen starten automatisch, wenn bestätigte Spielzeiten vorliegen.</p>');

function setHtml(a, { saved, matches, origin }) {
  const isSaved = saved.includes(a.id);
  const top = (a.start - origin) * SCALE;
  const height = Math.max(30, (a.end - a.start) * SCALE - 4);
  const classes = ['timeline-act', isSaved ? 'saved' : '', height < COMPACT_BELOW ? 'is-compact' : '', matches(a) ? '' : 'is-filtered-out'].join(' ');
  const name = a.band ? `<a href="${escape(a.band.url)}">${escape(a.artist)}</a>` : escape(a.artist);
  return `<article class="${classes}" data-act="${escape(a.id)}" style="--stage-color:${escape(a.color)};top:${top}px;height:${height}px">`
    + `<div class="timeline-act-top"><span>${escape(a.startLabel)} – ${escape(a.endLabel)}</span>`
    + `<button data-save="${escape(a.id)}" type="button" aria-label="${escape(a.artist)} ${isSaved ? 'entfernen' : 'merken'}" aria-pressed="${isSaved}">${isSaved ? '♥' : '♡'}</button></div>`
    + `<strong>${name}</strong>${genreTags(a.band?.genre, 'timeline-genres', 2)}</article>`;
}

/**
 * The board for `sets` on `stages`.
 * Returns the inner HTML plus the time range (in minutes) it covers.
 */
export function boardHtml(sets, stages, { stageFilter, saved, matches }) {
  // Pad by 15 minutes and round to the half hour.
  const origin = Math.floor((Math.min(...sets.map((a) => a.start)) - 15) / 30) * 30;
  const end = Math.ceil((Math.max(...sets.map((a) => a.end)) + 15) / 30) * 30;
  const ticks = [];
  for (let m = origin; m <= end; m += 30) ticks.push(m);
  const tickLabel = (m) => padTime(m) + (m >= 1440 ? ' +1' : '');
  const y = (m) => (m - origin) * SCALE;

  const header = '<div class="timeline-headers"><div class="timeline-corner">TIME ↓</div>'
    + stages.map((s, i) =>
      `<div class="timeline-stagehead ${stageFilter !== 'all' && s.name !== stageFilter ? 'is-filtered-out' : ''}" style="--stage-color:${escape(stageColor(s, i))}"><small>STAGE 0${i + 1}</small><strong>${escape(s.name)}</strong></div>`,
    ).join('')
    + '</div>';
  const ruler = '<div class="timeline-ruler">' + ticks.map((m) => `<span style="top:${y(m)}px">${escape(tickLabel(m))}</span>`).join('') + '</div>';
  const lines = '<div class="timeline-lines">' + ticks.map((m) => `<i style="top:${y(m)}px"></i>`).join('') + '</div>';
  const lanes = `<div class="timeline-lanes" style="grid-template-columns:repeat(${stages.length},minmax(0,1fr))">`
    + stages.map((s) => '<div class="timeline-lane">'
      + sets.filter((a) => a.stage === s.name).map((a) => setHtml(a, { saved, matches, origin })).join('')
      + '</div>').join('')
    + '</div>';
  const nowLine = `<div class="timeline-now" id="timeline-now" data-origin="${origin}" data-scale="${SCALE}" data-max="${end}" hidden><span>JETZT</span></div>`;

  return {
    html: `${header}<div class="timeline-body" style="height:${(end - origin) * SCALE}px">${ruler}${lines}${lanes}${nowLine}</div>`,
    origin,
    end,
  };
}
