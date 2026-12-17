import { CONFIG } from '../config';

/**
 * Map pins: real tapes grouped by their tagged location (GET /api/places,
 * Redis-cached on the server). [{ id, name, state, lat, lng, count }]
 * Locations with no tapes aren't returned. Public data, no auth.
 */
export const PLACES_API_URL = `${CONFIG.API_BASE_URL}/places`;
const TIMEOUT_MS = 10000;

const isValidPlace = (p) =>
  p &&
  typeof p.id === 'string' &&
  typeof p.lat === 'number' &&
  typeof p.lng === 'number' &&
  typeof p.state === 'string';

export async function getPlaces() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(PLACES_API_URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`Places API ${res.status}`);
    const json = await res.json();
    const list = Array.isArray(json) ? json : json.places || json.data;
    if (!Array.isArray(list)) throw new Error('Places API: expected an array');
    return list.filter(isValidPlace);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Location suggestions while typing on Post Tape (GET /api/places/suggest).
 *   suggestPlaces('man') -> [{ label, name, subtitle, tapes }]
 *   label    = text to put in the box ("Manali, Himachal Pradesh")
 *   name     = bold line ("Manali"), subtitle = grey line ("Himachal Pradesh")
 *   tapes    = tapes already tagged there
 * An empty query gives the most-tagged places. Pass an AbortSignal so an
 * older request can be cancelled when the user keeps typing.
 */
export async function suggestPlaces(query, { signal } = {}) {
  const url = `${PLACES_API_URL}/suggest?q=${encodeURIComponent(query || '')}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Place suggestions ${res.status}`);
  const json = await res.json();
  return Array.isArray(json?.suggestions) ? json.suggestions : [];
}
