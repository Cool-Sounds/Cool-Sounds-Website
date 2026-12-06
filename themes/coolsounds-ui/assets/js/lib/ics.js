/** Minimal iCalendar (.ics) export for saved sets. */
import { DAY_MS, dayStart } from './time.js';

const escapeICS = (s) =>
  String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

const stamp = (date, time) => date.replaceAll('-', '') + 'T' + time.replace(':', '') + '00';

/** Calendar text for `sets` on festival day `date` ("YYYY-MM-DD"); null if the date is invalid. */
export function buildCalendar(sets, { date, location, now = new Date() }) {
  const day = String(date || '').substring(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const shift = (days) => new Date(dayStart(day) + days * DAY_MS).toISOString().slice(0, 10);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CoolSounds//My Schedule//DE', 'CALSCALE:GREGORIAN'];
  sets.forEach((a) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeICS(a.id)}@coolsounds.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;TZID=Europe/Berlin:${stamp(shift(Math.floor(a.start / 1440)), a.startLabel)}`,
      `DTEND;TZID=Europe/Berlin:${stamp(shift(Math.floor(a.end / 1440)), a.endLabel)}`,
      `SUMMARY:${escapeICS(`${a.artist} · CoolSounds ${a.year}`)}`,
      `LOCATION:${escapeICS(`${a.stage} · ${location}`)}`,
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/** Trigger a download of `text` as a file. */
export function downloadText(text, filename, type = 'text/calendar;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
