/**
 * Genre tags. The CMS keeps genres in one text field per band; several styles
 * are separated by commas or a middot, e.g. "Indie, Pop" or "Pop · Rock · Jazz".
 */
import { escape } from './text.js';

/** Split the genre field into unique, trimmed tags. */
export const splitGenres = (value) => {
  const raw = Array.isArray(value) ? value : String(value || '').split(/[·,|/]/);
  return [...new Set(raw.map((x) => String(x).trim()).filter(Boolean))];
};

/** HTML for a row of genre chips; shows at most `max` chips plus a "+N" chip. */
export const genreTags = (raw, kind = '', max = 3) => {
  const tags = splitGenres(raw);
  if (!tags.length) return '';
  const chips = tags.slice(0, max).map((t) => `<span class="genre-tag">${escape(t)}</span>`).join('');
  const hidden = tags.length - max;
  const more = hidden > 0
    ? `<span class="genre-tag genre-tag-more" aria-label="${hidden} weitere Musikrichtungen">+${hidden}</span>`
    : '';
  return `<div class="genre-tags${kind ? ' ' + kind : ''}" aria-label="Musikrichtungen: ${escape(tags.join(', '))}">${chips}${more}</div>`;
};

/** Case-insensitive key used to compare genres. */
export const genreKey = (value) => String(value).trim().toLocaleLowerCase('de');

/**
 * True if a band's genres contain at least one selected key (OR within the
 * genre group). An empty selection matches everything.
 */
export const matchesGenres = (raw, selected) =>
  !selected.size || splitGenres(raw).some((g) => selected.has(genreKey(g)));

/**
 * Filter options for a list of bands: [key, {label, count}] pairs,
 * most common first, equal counts alphabetically.
 */
export const genreChoices = (bands) => {
  const counts = new Map();
  bands.forEach((band) => splitGenres(band?.genre).forEach((g) => {
    const key = genreKey(g);
    if (!counts.has(key)) counts.set(key, { label: g, count: 0 });
    counts.get(key).count++;
  }));
  return [...counts].sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label, 'de'));
};

/** Text used by the free-text search: name, genres and short description. */
export const searchText = (band) =>
  `${band.name} ${splitGenres(band.genre).join(' ')} ${band.short}`.toLocaleLowerCase('de');
