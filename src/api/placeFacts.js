import client from './client';
import { ENV } from '../config/env';
import { appLink } from '../config';
import { absoluteMediaUrl } from '../utils/mediaUrl';
import { PLACE_FACTS } from '../features/facts/data/placeFacts';
import { BUNDLED_PHOTOS } from '../features/home/data/bundledPhotos';

/**
 * "Did you know?" facts on Home.
 *
 * Backend (server src/modules/daily):
 *   GET /facts/today -> { day, facts: Fact[] }   (five a day, new set at 6 AM IST)
 *   Fact = { id, category, hook, title, place, where, regionKey, imageUrl,
 *            imageKey, story: string[], quick: [{ label, value }], sourceUrl }
 * The photo is imageUrl if set, else the bundled photo named by imageKey.
 * Offline or on an older server, the app shows five facts from the bundled
 * set in features/facts/data/placeFacts.js, rotating each local day.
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

export function photoFor(imageUrl, imageKey) {
  if (imageUrl) return { uri: absoluteMediaUrl(imageUrl) };
  return (imageKey && BUNDLED_PHOTOS[imageKey]) || null;
}

const fromServer = (f) => ({
  ...f,
  story: f.story || [],
  quick: f.quick || [],
  image: photoFor(f.imageUrl, f.imageKey) || PLACE_FACTS.find((p) => p.id === f.id)?.image || null,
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

/** One fact by id, for a shared link: the server first, then the bundled set. */
export async function getFact(id) {
  try {
    const { data } = await client.get(`/facts/item/${encodeURIComponent(id)}`);
    if (data?.fact) return fromServer(data.fact);
  } catch (e) {
    if (!isMissing(e)) throw e;
  }
  return PLACE_FACTS.find((f) => f.id === id) || null;
}

const PRIVATE_HOST =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|.*\.local$)/i;

/**
 * The link to share for a fact: the server's web page (opens the app if
 * installed, else shows the fact). On a local dev server, which other phones
 * can't reach, the app link instead.
 */
export function factShareUrl(id) {
  const appUrl = appLink(`facts/${encodeURIComponent(id)}`);
  const m = /^(https?:\/\/([^/:?#]+)(?::\d+)?)/i.exec(ENV.API_BASE_URL || '');
  if (!m || PRIVATE_HOST.test(m[2])) return appUrl;
  return `${m[1]}/f/${encodeURIComponent(id)}`;
}
