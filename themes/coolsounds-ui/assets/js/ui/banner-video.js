/**
 * Decorative banner video ([data-banner-video], event page under TURN IT UP).
 * The markup has no autoplay and preload="none": without JS, or with
 * prefers-reduced-motion, only the poster shows and nothing is downloaded.
 *
 * Loading is deferred so the video never competes with the page itself:
 * nothing is requested until the window `load` event has fired and the
 * browser is idle, and then only while the video is on (or near) screen.
 * Off screen it pauses. With Save-Data on, it stays a poster.
 */
import { qsa } from '../lib/dom.js';

export function setupBannerVideos() {
  const videos = qsa('[data-banner-video]');
  if (!videos.length) return;
  if (navigator.connection?.saveData) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let ready = false;

  const apply = () => {
    for (const video of videos) {
      if (ready && !reduce.matches && visible.has(video)) video.play().catch(() => {});
      else video.pause();
    }
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    apply();
  }, { rootMargin: '200px 0px' });
  for (const video of videos) observer.observe(video);

  const start = () => { ready = true; apply(); };
  const startWhenIdle = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 2000 });
    else setTimeout(start, 200);
  };
  if (document.readyState === 'complete') startWhenIdle();
  else window.addEventListener('load', startWhenIdle, { once: true });

  reduce.addEventListener('change', apply);
}
