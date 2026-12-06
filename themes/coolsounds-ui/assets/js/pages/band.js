/** Band profile: list of festival years the band played. */
import { qs } from '../lib/dom.js';
import { escape, norm } from '../lib/text.js';

export function setupBand({ catalog }) {
  const list = qs('#band-years');
  if (!list) return;
  const years = catalog.getBandYears(norm(qs('main').dataset.band));
  list.innerHTML = years.length
    ? years.map((y) => `<a href="${escape(y.url)}">COOLSOUNDS ${escape(y.year)} <span>↗</span></a>`).join('')
    : '<p>Noch keinem veröffentlichten Festivaljahr zugeordnet.</p>';
}
