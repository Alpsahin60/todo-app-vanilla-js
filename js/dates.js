// Fälligkeiten sind Kalendertage ohne Uhrzeit ("2026-12-23"). Gerechnet wird in
// UTC, damit die Zeitumstellung keinen Tag verschiebt.
const DAY = 24 * 60 * 60 * 1000;

const asUtc = (iso) => new Date(`${iso}T00:00:00Z`);

export function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = asUtc(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function daysUntil(iso, today) {
  return Math.round((asUtc(iso) - asUtc(today)) / DAY);
}

export function describeDistance(iso, today) {
  const days = daysUntil(iso, today);
  if (days === 0) return 'Heute';
  if (days === 1) return 'Morgen';
  if (days === -1) return '1 Tag überfällig';
  if (days < 0) return `${-days} Tage überfällig`;
  return `In ${days} Tagen`;
}

const format = (options) => new Intl.DateTimeFormat('de-CH', { ...options, timeZone: 'UTC' });
const longDate = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const weekday = format({ weekday: 'long' });
const month = format({ month: 'long' });

export function dateParts(iso, today) {
  const date = asUtc(iso);
  const year = iso.slice(0, 4);
  return {
    day: String(date.getUTCDate()),
    weekday: weekday.format(date),
    month: month.format(date) + (year === today.slice(0, 4) ? '' : ` ${year}`),
    full: longDate.format(date),
  };
}
