import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../../config';

/**
 * What this person likes to watch, learned on the device: how long they spent
 * on tapes from each place and of each landscape type. Powers "Because you
 * watched …" on Home. The more they use the app, the better it gets.
 *
 * Kept on the phone (no tracking on the server yet). Scores decay slowly so
 * recent interest beats something watched months ago. Later this can sync to
 * the server for a personalised feed; callers won't change.
 */

const MAX_KEYS = 40;
const DECAY = 0.97; // applied each time something new is recorded
let state = null; // { places: {name: score}, types: {imageType: score} }
const listeners = new Set();
let saveTimer = null;

const placeOf = (location) =>
  String(location || '')
    .split(',')[0]
    .trim();

async function ensure() {
  if (state) return state;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.TASTE);
    state = raw ? JSON.parse(raw) : null;
  } catch {
    state = null;
  }
  state = { places: {}, types: {}, ...(state || {}) };
  return state;
}

function trim(map) {
  const entries = Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_KEYS);
  return Object.fromEntries(entries);
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    AsyncStorage.setItem(STORAGE_KEYS.TASTE, JSON.stringify(state)).catch(() => {});
    listeners.forEach((fn) => fn());
  }, 1500);
}

/**
 * Record interest in a tape. `weight`: ~1 for a real watch, more for a like.
 * Fire-and-forget; never throws.
 */
export async function recordTape(reel, weight = 1) {
  if (!reel) return;
  const s = await ensure();
  const place = placeOf(reel.location);
  for (const k of Object.keys(s.places)) s.places[k] *= DECAY;
  for (const k of Object.keys(s.types)) s.types[k] *= DECAY;
  if (place) s.places[place] = (s.places[place] || 0) + weight;
  if (reel.imageType) s.types[reel.imageType] = (s.types[reel.imageType] || 0) + weight;
  s.places = trim(s.places);
  s.types = trim(s.types);
  save();
}

/** Top place and landscape type, or nulls when there isn't enough signal yet. */
export async function topInterests() {
  const s = await ensure();
  const best = (map) => {
    const [k, v] = Object.entries(map).sort((a, b) => b[1] - a[1])[0] || [];
    return v >= 1.5 ? k : null; // at least a couple of real watches
  };
  return { place: best(s.places), type: best(s.types) };
}

export function subscribeTaste(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Forget everything (e.g. on sign-out or "clear cache"). */
export async function clearTaste() {
  state = { places: {}, types: {} };
  await AsyncStorage.removeItem(STORAGE_KEYS.TASTE).catch(() => {});
  listeners.forEach((fn) => fn());
}

/** Trips matching a place (by region / location text) or landscape type. */
export function tripsForInterest(trips, { place, type }, limit = 8) {
  const p = place?.toLowerCase();
  const byPlace = p
    ? trips.filter((t) =>
        [t.region?.name, t.location, t.title].some((v) =>
          String(v || '')
            .toLowerCase()
            .includes(p)
        )
      )
    : [];
  if (byPlace.length) return { reason: place, trips: byPlace.slice(0, limit) };
  const byType = type ? trips.filter((t) => t.imageType === type) : [];
  return byType.length
    ? { reason: type, trips: byType.slice(0, limit) }
    : { reason: null, trips: [] };
}
