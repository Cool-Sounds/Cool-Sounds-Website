/** Artist cards and year tiles, rendered from the catalog. */
import { escape, safeUrl } from '../lib/text.js';
import { genreTags } from '../lib/genres.js';

/** Placeholder tones for cards without a photo; the colours come from the section's colour set (CSS). */
const TONES = 3;

/** Longest word in a name, used to size the fallback lettering. */
const longestWord = (name) => Math.max(5, ...String(name).split(/\s+/).map((w) => w.length));

/**
 * Photo markup. The blurred backdrop is a second copy of the same <picture>:
 * the browser picks the same file (AVIF or JPEG) for both, so each photo is
 * downloaded once. Both copies load lazily.
 */
function photoMarkup(band) {
  if (!band.photo) return '';
  const src = escape(safeUrl(band.photo));
  const sources = band.photoAvif ? `<source type="image/avif" srcset="${escape(safeUrl(band.photoAvif))}">` : '';
  return `<picture>${sources}<img class="artist-photo-bg" src="${src}" alt="" aria-hidden="true" loading="lazy" decoding="async" onerror="this.remove()"></picture>`
    + `<picture>${sources}<img class="artist-photo" src="${src}" alt="Foto von ${escape(band.name)}" loading="lazy" decoding="async" onerror="this.closest('.artist-visual')?.querySelector('.artist-photo-bg')?.remove();this.style.display='none'"></picture>`;
}

export function createCards(catalog) {
  const { years, currentYear, getLineup, getBandYears } = catalog;

  const renderCard = (band, index) => {
    const url = escape(band.url);
    const name = escape(band.name);
    const playedIn = getBandYears(band.slug).map((y) => y.year).slice(0, 3).join(' · ') || 'COOLSOUNDS';
    return `<article class="artist-card">`
      + `<div class="artist-visual tone-${index % TONES}">`
      + `<a href="${url}" aria-label="${name} ansehen" style="position:absolute;inset:0;z-index:1"></a>`
      + `<div class="artist-fallback"><strong style="--len:${longestWord(band.name)}">${name}</strong><span>✳</span></div>`
      + photoMarkup(band)
      + `</div>`
      + `<div class="artist-info">`
      + `<h3><a href="${url}">${name}</a></h3>`
      + genreTags(band.genre, 'artist-genre-tags')
      + `<p>${escape(band.short || 'Ein Teil der CoolSounds-Familie.')}</p>`
      + `<div class="artist-card-bottom"><span>${playedIn}</span><a href="${url}">MEHR ↗</a></div>`
      + `</div></article>`;
  };

  const drawCards = (element, bands) => {
    if (element) element.innerHTML = bands.map(renderCard).join('');
  };

  const renderYears = (element) => {
    if (!element) return;
    element.innerHTML = years.map((y) => {
      const status = y.status === 'upcoming' ? 'UP NEXT' : `${getLineup(y).length} ARTISTS`;
      return `<a class="year-tile${Number(y.year) === currentYear ? ' is-current' : ''}" href="${escape(y.url)}" data-year="${escape(y.year)}">`
        + `<div class="year-top"><span>EDITION ${escape(y.year)}</span><span>↗</span></div>`
        + `<div class="year-number">${escape(y.year)}</div>`
        + `<div class="year-bottom">${escape(status)}</div></a>`;
    }).join('');
  };

  return { renderCard, drawCards, renderYears };
}
