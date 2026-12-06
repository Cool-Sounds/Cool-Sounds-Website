/** Burger menu for the main navigation (visible below 720px). */
import { qs, qsa } from '../lib/dom.js';

export function setupNav() {
  const toggle = qs('.nav-toggle');
  const nav = qs('#site-nav');
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  };

  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  // Close after choosing a link (relevant for in-page anchors like #timetable).
  qsa('.nav a').forEach((link) => link.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }));
}
