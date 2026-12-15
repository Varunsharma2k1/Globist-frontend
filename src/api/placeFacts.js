import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';
import { PLACE_FACTS } from '../features/facts/data/placeFacts';

/**
 * "Did you know?" facts on Home.
 *
 * ASSUMED backend contract (not live yet, nothing in the API serves it):
 *   GET /facts/today -> { facts: Fact[] }   (five a day)
 *   Fact = { id, category, hook, title, place, where, regionKey, imageUrl,
 *            story: string[], quick: [{ label, value }] }
 * Until it exists (404 or network error) the app shows five facts from the
 * bundled set in features/facts/data/placeFacts.js, rotating each local day.
 */
export const FACTS_PER_DAY = 5;

const dayNumber = (d = new Date()) =>
  Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

/** Today's five from the bundled set (shown at once, before the server answers). */
export function localFacts() {
  const start = (dayNumber() * FACTS_PER_DAY) % PLACE_FACTS.length;
  return Array.from(
    { length: Math.min(FACTS_PER_DAY, PLACE_FACTS.length) },
    (_, i) => PLACE_FACTS[(start + i) % PLACE_FACTS.length]
  );
}

const fromServer = (f) => ({
  ...f,
  story: f.story || [],
  quick: f.quick || [],
  image: f.imageUrl ? { uri: absoluteMediaUrl(f.imageUrl) } : null,
});

const isMissing = (e) => !e?.response || e.response.status === 404;

/** Today's facts (server first, bundled set as the fallback). */
export async function getTodaysFacts() {
  try {
    const { data } = await client.get('/facts/today');
    const facts = (data?.facts || []).map(fromServer);
    if (facts.length) return facts;
  } catch (e) {
    if (!isMissing(e)) throw e;
  }
  return localFacts();
}
