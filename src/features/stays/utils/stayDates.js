import { isoDay, addDays, prettyDay } from '../../../api/stays';

/** Same limit as the server (one booking covers at most 30 nights). */
export const MAX_NIGHTS = 30;
/** The calendar reaches this far ahead (the server's own cap is 120). */
export const CALENDAR_DAYS = 120;

const DAY = 86400000;
const utc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Nights between two YYYY-MM-DD days (check-out minus check-in). */
export const nightsBetween = (checkIn, checkOut) =>
  Math.round((utc(checkOut) - utc(checkIn)) / DAY);

/** The calendar's months, from this month to the one `days` ahead: [{ year, month }] (month 0-11). */
export function monthsAhead(days = CALENDAR_DAYS) {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const count = (end.getFullYear() - now.getFullYear()) * 12 + end.getMonth() - now.getMonth() + 1;
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
}

/** A month as calendar cells, Sunday first: null for the blanks before day 1. */
export function monthCells(year, month) {
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells = Array(first).fill(null);
  for (let d = 1; d <= count; d += 1) cells.push(isoDay(new Date(year, month, d)));
  return cells;
}

export const monthTitle = ({ year, month }) =>
  new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

/** First and last day you can tap (today … CALENDAR_DAYS ahead). */
export const calendarWindow = () => {
  const today = isoDay(new Date());
  return { first: today, last: addDays(today, CALENDAR_DAYS) };
};

/**
 * Tap a day: the first tap (or a tap on/before check-in) sets check-in, the
 * next later tap sets check-out. A sold-out night can't start a stay or sit
 * inside one (check-out day is fine: you don't sleep there). Returns the new
 * { checkIn, checkOut } or an { error } to show.
 */
export function pickDay({ checkIn, checkOut }, day, soldOut) {
  if (!checkIn || checkOut || day <= checkIn) {
    if (soldOut(day)) return { error: `Sold out on ${prettyDay(day)}. Pick another day.` };
    return { checkIn: day, checkOut: null };
  }
  const nights = nightsBetween(checkIn, day);
  if (nights > MAX_NIGHTS) return { error: `Book up to ${MAX_NIGHTS} nights at a time.` };
  for (let i = 0; i < nights; i += 1) {
    const night = addDays(checkIn, i);
    if (soldOut(night)) {
      return { error: `Sold out on ${prettyDay(night)}. Pick dates around it.` };
    }
  }
  return { checkIn, checkOut: day };
}
