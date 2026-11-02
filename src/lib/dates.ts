// All "today" logic uses India time, whatever the phone's time zone.
const IST = 'Asia/Kolkata';

/** YYYY-MM-DD for today in India. */
export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const fromIso = (isoDate: string) => new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);

export function dayNumber(isoDate: string): string {
  return String(fromIso(isoDate).getUTCDate());
}

export function monthShort(isoDate: string): string {
  return fromIso(isoDate).toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' });
}

/** "30 Oct" */
export function shortDate(isoDate: string): string {
  return `${dayNumber(isoDate)} ${monthShort(isoDate)}`;
}

/** "Today", "Tomorrow", or "Sat, 8 Nov" for an event date. */
export function relativeDay(isoDate: string, today = todayIST()): string {
  if (isoDate === today) return 'Today';
  if (isoDate === addDays(today, 1)) return 'Tomorrow';
  const weekday = fromIso(isoDate).toLocaleString('en-IN', { weekday: 'short', timeZone: 'UTC' });
  return `${weekday}, ${shortDate(isoDate)}`;
}

export function greeting(now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: IST, hour: 'numeric', hour12: false }).format(now));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
