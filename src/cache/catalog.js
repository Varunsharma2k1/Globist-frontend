import AsyncStorage from '@react-native-async-storage/async-storage';
import { getExploreTrips, getRegions, getFeaturedRegions, getTapeStats } from '../api';
import { getPlaces } from '../api/places';
import { getCoverImage } from '../data/coverImages';
import { preloadImages } from '../launch/preloadImages';

/**
 * App-wide "stale-while-revalidate" cache for public data: the same for
 * every user, and cached the same way on the server (Redis).
 *
 * - The last snapshot is kept on disk, so a launch shows real data at once
 *   (and offline), while fresh data loads behind it.
 * - Photos in that data are downloaded into the image cache as soon as the
 *   data arrives, so cards paint with their photo instead of fading in.
 * - Screens read with `peek()` for the first render (no skeleton when warm),
 *   `load()` for fresh data, and `subscribe()` to hear about changes.
 *
 * Only public data lives here — nothing user-specific or secret — so plain
 * AsyncStorage is fine. To cache another public endpoint, add a SOURCE.
 */

const STORE_KEY = 'triptape.catalog.v2'; // v2: + places, tapeStats
const MAX_AGE_MS = 5 * 60 * 1000; // older than this: refetched in the background

const SOURCES = {
  trips: {
    fetch: () => getExploreTrips().then((d) => d.trips || []),
    images: (list) => list.map(getCoverImage),
  },
  featured: { fetch: getFeaturedRegions, images: (list) => list.map((r) => r.imageUrl) },
  regions: { fetch: getRegions, images: (list) => list.map((r) => r.imageUrl) },
  places: { fetch: getPlaces }, // live map pins
  tapeStats: { fetch: getTapeStats }, // live map "N spots · N tapes"
};

const mem = {}; // key -> { data, at }
const inflight = {};
const listeners = new Set();
let diskLoaded = null;

function loadDisk() {
  if (!diskLoaded) {
    diskLoaded = AsyncStorage.getItem(STORE_KEY)
      .then((raw) => {
        const saved = raw ? JSON.parse(raw) : {};
        for (const k of Object.keys(SOURCES)) if (saved[k] && !mem[k]) mem[k] = saved[k];
      })
      .catch(() => {});
  }
  return diskLoaded;
}

function persist() {
  AsyncStorage.setItem(STORE_KEY, JSON.stringify(mem)).catch(() => {});
}

/** Image URLs in a key's data; `limit` = only the first N items (what's on screen first). */
export function imagesOf(key, limit) {
  const data = mem[key]?.data;
  const pick = SOURCES[key]?.images;
  if (!pick || !Array.isArray(data)) return [];
  return pick(limit ? data.slice(0, limit) : data);
}

function fetchFresh(key) {
  if (!inflight[key]) {
    inflight[key] = SOURCES[key]
      .fetch()
      .then((data) => {
        mem[key] = { data, at: Date.now() };
        persist();
        preloadImages(imagesOf(key));
        listeners.forEach((fn) => fn(key));
        return data;
      })
      .finally(() => {
        delete inflight[key];
      });
  }
  return inflight[key];
}

/** Cached data right now (memory only), or undefined. */
export const peek = (key) => mem[key]?.data;

/** Cached data if fresh enough; otherwise fetches. Stale data is returned at once and refreshed behind it. */
export async function load(key, { force = false } = {}) {
  await loadDisk();
  const hit = mem[key];
  if (hit && !force) {
    if (Date.now() - hit.at > MAX_AGE_MS) fetchFresh(key).catch(() => {});
    return hit.data;
  }
  try {
    return await fetchFresh(key);
  } catch (e) {
    if (hit) return hit.data; // offline: keep showing the last good copy
    throw e;
  }
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Loads these keys: the disk snapshot first, then fresh from the API. Resolves
 * once each has fresh data, or has failed and kept its snapshot. Never
 * rejects. Used by the launch step (see launch/prepareHome).
 */
export async function warm(keys) {
  await loadDisk();
  await Promise.allSettled(keys.map(fetchFresh));
}
