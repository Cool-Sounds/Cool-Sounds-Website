/**
 * Timetable data: turns a CMS year record into a flat list of sets with
 * absolute start/end minutes, and finds "now" on that scale.
 */
import { norm } from './text.js';
import { toMinute, berlinNow, berlinEpoch, daysUntil, dayStart, DAY_MS } from './time.js';

/** Default stage colours: CSS tokens from the active palette (tokens.css), used when a stage has no colour in the CMS. */
export const STAGE_COLORS = ['var(--stage-1)', 'var(--stage-2)', 'var(--stage-3)', 'var(--stage-4)', 'var(--stage-5)'];

export const stageColor = (stage, index) => stage.color || STAGE_COLORS[index % STAGE_COLORS.length];

/**
 * All sets of a year, sorted as in the CMS. A set ending at or before its start
 * runs past midnight. Sets starting before 06:00 belong to the next day, but
 * only if the edition also has afternoon/evening sets (a night festival).
 */
export function normalizeSlots(year, bySlug = new Map()) {
  const slots = (year?.stages || []).flatMap((stage, si) => (stage.slots || []).map((slot) => ({ stage, si, slot })));
  const nightly = slots.some(({ slot }) => toMinute(slot.start) >= 12 * 60);
  return slots.map(({ stage, si, slot }) => {
    const start0 = toMinute(slot.start);
    const end0 = toMinute(slot.end);
    const nextDay = nightly && start0 < 6 * 60 ? 1440 : 0;
    const start = start0 + nextDay;
    const end = end0 + (end0 <= start0 ? 1440 : 0) + nextDay;
    const band = bySlug.get(norm(slot.band));
    return {
      id: `${year.year}:${norm(slot.band)}:${stage.name}:${slot.start}`,
      band,
      artist: band?.name || norm(slot.band),
      stage: stage.name,
      color: stageColor(stage, si),
      startLabel: slot.start,
      endLabel: slot.end,
      start, end,
      year: year.year,
    };
  }).filter((a) => Number.isFinite(a.start) && Number.isFinite(a.end) && a.end > a.start);
}

/**
 * "Now" in minutes on the year's timetable scale, or null.
 * With `testClock` ("HH:MM", rehearsal mode) the time is simulated.
 */
export function currentPosition(year, bySlug, { testClock = null, now = new Date() } = {}) {
  if (!year?.date) return null;
  if (testClock !== null) {
    const sets = normalizeSlots(year, bySlug).sort((a, b) => a.start - b.start);
    if (!sets.length) return null;
    const custom = toMinute(testClock);
    const minute = Number.isFinite(custom) ? custom : sets[0].start + 10;
    return minute < 360 && sets.some((a) => a.start >= 720) ? minute + 1440 : minute;
  }
  const time = berlinNow(now);
  const day = Math.round((dayStart(time.date) - dayStart(year.date)) / DAY_MS);
  return Number.isFinite(day) ? day * 1440 + time.h * 60 + time.m + time.s / 60 : null;
}

/** Bands that have at least one set in the given list (unique, CMS order). */
export const bandsWithSets = (sets) => [...new Map(sets.filter((a) => a.band).map((a) => [a.band.slug, a.band])).values()];

/** Start used when an edition has neither a start_time nor timetable sets yet. */
export const DEFAULT_START = '18:00';

/**
 * Festival window as epoch ms {start, end}, or null without a date.
 * Start: the CMS start_time, else the first set, else DEFAULT_START.
 * End: the last set's end, else six hours after the start.
 */
export function festivalWindow(year) {
  if (!year?.date) return null;
  const sets = normalizeSlots(year);
  const custom = toMinute(year.startTime);
  const first = sets.length ? Math.min(...sets.map((a) => a.start)) : toMinute(DEFAULT_START);
  const start = Number.isFinite(custom) ? custom : first;
  const last = sets.length ? Math.max(...sets.map((a) => a.end)) : start + 6 * 60;
  return { start: berlinEpoch(year.date, start), end: berlinEpoch(year.date, Math.max(last, start + 60)) };
}

/** Countdown text at `now`: "NOCH 62 TAGE", "NOCH 1 TAG", "HEUTE", "JETZT LIVE", or '' once the festival is over. */
export function countdownLabel(year, now = new Date()) {
  const festival = festivalWindow(year);
  if (!festival || now.getTime() >= festival.end) return '';
  if (now.getTime() >= festival.start) return 'JETZT LIVE';
  const days = daysUntil(year.date, now);
  return days <= 0 ? 'HEUTE' : `NOCH ${days} ${days === 1 ? 'TAG' : 'TAGE'}`;
}

/**
 * Stages of a year that have coordinates, for the stage map:
 * [{ name, address, lat, lon, color, number }] (number = stage position, 1-based, as in the timetable).
 */
export function stagePoints(year) {
  const coord = (value, limit) => {
    const n = String(value ?? '').trim() === '' ? NaN : Number(value);
    return Number.isFinite(n) && Math.abs(n) <= limit ? n : NaN;
  };
  return (year?.stages || [])
    .map((stage, i) => ({
      name: stage.name,
      address: stage.address || '',
      lat: coord(stage.lat, 90),
      lon: coord(stage.lon, 180),
      color: stageColor(stage, i),
      number: i + 1,
    }))
    .filter((p) => p.name && Number.isFinite(p.lat) && Number.isFinite(p.lon));
}
