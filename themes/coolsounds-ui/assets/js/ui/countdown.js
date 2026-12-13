/**
 * Festival countdown in days ("NOCH 62 TAGE", "HEUTE", "JETZT LIVE"; see
 * countdownLabel). Fills the header button ([data-countdown] .nav-cta-label)
 * and every [data-countdown-days] badge, e.g. next to WANN on the event page.
 * Once the festival is over (and without JS) the header shows the CMS date
 * and the badges stay hidden.
 */
import { qs, qsa } from '../lib/dom.js';
import { countdownLabel } from '../lib/schedule.js';

export function setupCountdown(catalog) {
  const year = catalog?.current;
  const link = qs('[data-countdown]');
  const label = link && qs('.nav-cta-label', link);
  const badges = qsa('[data-countdown-days]');
  if (!year?.date || (!label && !badges.length)) return;

  const dateLabel = label?.textContent;
  if (link) {
    // The date leaves the visible label, so keep it as tooltip and accessible name.
    const name = `CoolSounds ${year.year}${year.dateLabel ? ` · ${year.dateLabel}` : ''}`;
    link.title = name;
    link.setAttribute('aria-label', name);
  }

  const tick = () => {
    const text = countdownLabel(year);
    const live = text === 'JETZT LIVE';
    if (label) label.textContent = text || dateLabel;
    link?.classList.toggle('is-live', live);
    for (const badge of badges) {
      badge.textContent = text;
      badge.hidden = !text;
      badge.classList.toggle('is-live', live);
    }
    if (text) setTimeout(tick, 60000); // catches midnight and the festival start within a minute
  };
  tick();
}
