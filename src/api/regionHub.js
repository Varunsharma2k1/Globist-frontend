import client from './client';
import { normalizeTrip } from './normalize';
import { withMedia } from './reels';

/**
 * Region Hub API. The server sends one public, cached payload per region
 * (GET /regions/:key/hub); see server/src/modules/regionHub.
 *
 * Kept in a small in-memory cache so reopening a hub (or going back to it)
 * paints instantly while a fresh copy loads behind it.
 */
const memo = new Map(); // key -> { at, data }
const FRESH_MS = 60 * 1000;
const MAX_ENTRIES = 12;

const remember = (key, data) => {
  memo.delete(key);
  memo.set(key, { at: Date.now(), data });
  if (memo.size > MAX_ENTRIES) memo.delete(memo.keys().next().value); // oldest first
  return data;
};

const shapeHub = (h) => ({
  ...h,
  tapes: (h.tapes || []).map(withMedia),
  packages: (h.packages || []).map(normalizeTrip),
});

/** Cached copy (or null) for an instant first paint. */
export const peekRegionHub = (key) => memo.get(`hub:${key}`)?.data || null;
export const isRegionHubFresh = (key) => {
  const hit = memo.get(`hub:${key}`);
  return Boolean(hit && Date.now() - hit.at < FRESH_MS);
};

/** @param {string} key region key ("himachal-pradesh") or id */
export const getRegionHub = async (key) => {
  const { data } = await client.get(`/regions/${encodeURIComponent(key)}/hub`);
  return remember(`hub:${key}`, shapeHub(data));
};

/**
 * One "See all" page. tapes -> { items, nextCursor }; others -> { items, nextOffset, total }.
 */
export const getRegionSection = async (key, section, { before, offset, limit = 20 } = {}) => {
  const { data } = await client.get(
    `/regions/${encodeURIComponent(key)}/sections/${encodeURIComponent(section)}`,
    { params: { limit, ...(before ? { before } : {}), ...(offset ? { offset } : {}) } }
  );
  const map = { tapes: withMedia, packages: normalizeTrip };
  return { ...data, items: (data.items || []).map(map[section] || ((x) => x)) };
};

export const getRegionSpot = async (key, spotKey) => {
  const { data } = await client.get(
    `/regions/${encodeURIComponent(key)}/spots/${encodeURIComponent(spotKey)}`
  );
  return {
    ...data,
    tapes: (data.tapes || []).map(withMedia),
    packages: (data.packages || []).map(normalizeTrip),
  };
};

/**
 * Every state/UT with live flags and tape counts (GET /regions/directory).
 * Remembered for the session so Explore repaints instantly when revisited.
 */
let directoryMemo = null;
export const peekRegionDirectory = () => directoryMemo;
export const getRegionDirectory = async () => {
  const { data } = await client.get('/regions/directory');
  directoryMemo = data?.states || [];
  return directoryMemo;
};
