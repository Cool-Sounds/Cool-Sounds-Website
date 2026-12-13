/**
 * Festival time helpers. Times are minutes since midnight of the festival day;
 * values >= 1440 belong to the next calendar day.
 */
export const TIME_ZONE = 'Europe/Berlin';

const berlinFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
  hourCycle: 'h23',
});

/** "18:45" -> 1125; invalid input -> NaN. */
export const toMinute = (time) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(time || ''));
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
};

/** 1505 -> "01:05" (wraps around midnight). */
export const padTime = (minutes) => {
  const h = Math.floor((((minutes % 1440) + 1440) % 1440) / 60);
  const m = ((minutes % 60) + 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/** Current wall-clock time in Berlin: {date: "YYYY-MM-DD", h, m, s}. */
export function berlinNow(date = new Date()) {
  const parts = Object.fromEntries(
    berlinFormat.formatToParts(date).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, h: Number(parts.hour), m: Number(parts.minute), s: Number(parts.second) };
}

const pad2 = (n) => String(n).padStart(2, '0');

/** "HH:MM:SS" for a berlinNow() value. */
export const fmtClock = (now) => `${padTime(now.h * 60 + now.m)}:${pad2(now.s)}`;

/** ISO date-time for a <time datetime=""> attribute. */
export const isoDateTime = (now) => `${now.date}T${fmtClock(now)}`;

/** Remaining time label for a running set. */
export const countdown = (minutes) => (minutes < 1 ? 'WENIGER ALS 1 MIN' : `${Math.ceil(minutes)} MIN`);

/** Milliseconds since epoch for a "YYYY-MM-DD..." date at UTC midnight. */
export const dayStart = (date) => Date.parse(String(date || '').substring(0, 10) + 'T00:00:00Z');

export const DAY_MS = 86400000;

/**
 * Epoch milliseconds for a Berlin wall-clock time: `minute` minutes after
 * midnight of `date` ("YYYY-MM-DD"; values >= 1440 run into the next day).
 * Two correction passes settle the UTC offset, including DST switch days.
 */
export function berlinEpoch(date, minute) {
  const wanted = dayStart(date) + minute * 60000;
  let t = wanted;
  for (let i = 0; i < 2; i++) {
    const b = berlinNow(new Date(t));
    t += wanted - (dayStart(b.date) + ((b.h * 60 + b.m) * 60 + b.s) * 1000);
  }
  return t;
}

/** Calendar days from today (Berlin) until `date` ("YYYY-MM-DD"); 0 on the day itself, negative afterwards. */
export const daysUntil = (date, now = new Date()) => Math.round((dayStart(date) - dayStart(berlinNow(now).date)) / DAY_MS);
