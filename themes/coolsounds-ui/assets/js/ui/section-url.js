/**
 * Keeps the #section in the address bar in step with scrolling, so the URL
 * can be copied at any point. Every block with an id takes part; at the top
 * of the page the URL has no #. Uses replaceState: no extra history entries.
 */
import { qsa } from '../lib/dom.js';
import { activeSection } from '../lib/sections.js';

export function setupSectionUrl() {
  const sections = qsa('section[id], .faq-group[id], .news-more[id], .legal-downloads[id]');
  if (!sections.length) return;
  const root = document.documentElement;
  // After a jump the URL already names the right section, even if the page
  // is too short to bring it to the top. Leave it until the next scroll.
  let jumped = Boolean(location.hash);
  let timer;

  const update = () => {
    if (jumped) { jumped = false; return; }
    const id = activeSection(
      sections.filter((el) => el.offsetHeight).map((el) => ({ id: el.id, top: el.getBoundingClientRect().top })),
      {
        header: parseFloat(getComputedStyle(root).scrollPaddingTop) || 0,
        height: window.innerHeight,
        scrollY: window.scrollY,
        maxScroll: root.scrollHeight - window.innerHeight,
      },
    );
    const hash = id && `#${encodeURIComponent(id)}`;
    if (hash !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + hash);
  };
  // Wait until scrolling pauses: browsers limit how often the URL may change.
  const schedule = () => { clearTimeout(timer); timer = setTimeout(update, 150); };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('hashchange', () => { jumped = true; schedule(); });
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}
