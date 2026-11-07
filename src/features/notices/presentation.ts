// Display-only helpers; preserve original notice content and dates in the database.
export function isHolidayNotice(title: string): boolean {
  return /^holiday\s*:/i.test(title.trim()) || /\b(?:gazetted|university|public) holiday\b/i.test(title);
}

export function noticeTitle(title: string): string {
  if (!/^holiday\s*:/i.test(title.trim())) return title;
  return `${title.trim().replace(/^holiday\s*:\s*/i, '').replace(/,?\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b.*$/i, '').trim()} holiday`;
}

/** Home already has a date line; omit a trailing, verified date range there. */
export function homeNoticeTitle(title: string, start: string | null): string {
  const display = noticeTitle(title);
  if (!noticeDateRange(title, start)) return display;
  const shorter = display.replace(/\s*[:,\-]?\s*\b\d{1,2}\s*(?:to|[-\u2013\u2014])\s*\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s*$/i, '').trim();
  return shorter || display;
}

/** Only show a range explicitly present in the title, matching the saved start date. */
export function noticeDateRange(title: string, start: string | null): string | null {
  if (!start) return null;
  const match = title.match(/\b(\d{1,2})\s*(?:to|[-\u2013\u2014])\s*(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\b/i);
  if (!match) return null;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const month = months.findIndex(m => m.toLowerCase() === match[3].toLowerCase()) + 1;
  const from = Number(match[1]), to = Number(match[2]);
  const [year, savedMonth, day] = start.slice(0, 10).split('-').map(Number);
  if (savedMonth !== month || day !== from || to <= from || to > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
  return `${from}–${to} ${months[month - 1]}`;
}
