/**
 * Which section is being read? The last one whose top has passed a reading
 * line just below the sticky header. Over the last screen of scrolling the
 * line moves down to the bottom edge, because short sections at the end of
 * the page can never reach the header.
 *
 * sections: [{ id, top }] in page order, top relative to the viewport.
 * Returns the id, or '' above the first section.
 */
export function activeSection(sections, { header, height, scrollY, maxScroll }) {
  const range = Math.min(height, maxScroll);
  const nearEnd = range > 0 ? Math.min(1, Math.max(0, 1 - (maxScroll - scrollY) / range)) : 0;
  const line = header + 2 + (height - header) * nearEnd;
  return sections.filter((s) => s.top <= line).at(-1)?.id ?? '';
}
