/**
 * The band/year catalog that Hugo embeds as JSON (partials/catalog.json).
 * All page modules work on this object instead of the raw JSON.
 */
import { norm } from './text.js';

export function createCatalog(data) {
  const years = (data.years || []).slice().sort((a, b) => b.year - a.year);
  const bands = (data.bands || []).filter((b) => b.slug);
  const bySlug = new Map(bands.map((b) => [norm(b.slug), b]));
  const currentYear = Number(data.currentYear);
  const current = years.find((y) => Number(y.year) === currentYear);

  /** Bands of a year: its lineup plus every band that has a timetable slot. */
  const getLineup = (year) => {
    if (!year) return [];
    const refs = [...(year.lineup || [])];
    (year.stages || []).forEach((stage) => (stage.slots || []).forEach((slot) => refs.push(slot.band)));
    return [...new Set(refs.map(norm))].map((id) => bySlug.get(id)).filter(Boolean);
  };

  /** Years a band played, newest first. */
  const getBandYears = (slug) => years.filter((y) => getLineup(y).some((b) => b.slug === slug));

  const findYear = (year) => years.find((y) => Number(y.year) === Number(year));

  return {
    years, bands, bySlug, currentYear, current,
    location: data.location,
    liveDemo: data.liveDemo === true,
    getLineup, getBandYears, findYear,
  };
}

/** Read and parse the embedded catalog; returns null if missing or invalid. */
export function readCatalog(element) {
  if (!element) return null;
  try {
    return createCatalog(JSON.parse(element.textContent));
  } catch (error) {
    console.error('Invalid catalog JSON', error);
    return null;
  }
}
