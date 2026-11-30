// "Today" in Bangladesh time (UTC+6). new Date().toISOString() gives the UTC date, which is
// still "yesterday" between midnight and 6 am in Bangladesh — so attendance, homework deadlines
// and charts must use these instead.
const BD_OFFSET_MS = 6 * 3600 * 1000;

export function bdToday(): string {
  return new Date(Date.now() + BD_OFFSET_MS).toISOString().slice(0, 10);
}

export function bdDaysAgo(n: number): string {
  return new Date(Date.now() + BD_OFFSET_MS - n * 86400000).toISOString().slice(0, 10);
}
