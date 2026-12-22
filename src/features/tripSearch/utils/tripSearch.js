import { departureDates, toLocalDay } from '../../booking/utils/departures';

/**
 * Finding trips by place ("Manali", "Spiti", "Rishikesh") in the trip
 * catalogue the app already keeps on the phone (cache/catalog). Plain
 * functions with no React, so Home and the "Book a trip" screen count and
 * match trips the same way.
 */

// Places travellers ask for most. A chip only shows when at least one live
// trip matches it, so a place with no trips never leads to an empty page.
const POPULAR_PLACES = [
  'Manali',
  'Kasol',
  'Spiti',
  'Shimla',
  'Rishikesh',
  'Kedarkantha',
  'Auli',
  'Nainital',
  'Mussoorie',
  'Leh',
];

// Home shows this many destination chips.
const MAX_DESTINATIONS = 8;

/** "Leh-Ladakh  Moto" -> "leh ladakh moto": lowercase words split by single spaces. */
function clean(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * True when a word in `text` starts with the (cleaned) query, so "man"
 * finds "Manali" but not "Romantic".
 */
function hasWordStartingWith(text, cleanQuery) {
  const words = ` ${clean(text)} `;
  return words.includes(` ${cleanQuery}`);
}

/**
 * How well a trip matches a cleaned query: 3 = in the trip's name,
 * 2 = one of the places it visits, 1 = its state, 0 = no match.
 */
function matchScore(trip, cleanQuery) {
  if (hasWordStartingWith(trip.title, cleanQuery)) return 3;
  const places = trip.places || [];
  if (places.some((place) => hasWordStartingWith(place, cleanQuery))) return 2;
  if (hasWordStartingWith(trip.region?.name, cleanQuery)) return 1;
  return 0;
}

/**
 * Adds `nextDeparture: { start: Date }` (the first date the trip can be
 * booked on), or null when it has no upcoming dates. Package rows show it as
 * "Next 28 Dec".
 */
export function withNextDeparture(trip) {
  const dates = departureDates(trip);
  if (!dates.length) return { ...trip, nextDeparture: null };
  return { ...trip, nextDeparture: { start: toLocalDay(dates[0]) } };
}

/** Soonest departure first; trips with no upcoming date go last. */
function bySoonestDeparture(a, b) {
  const aStart = a.nextDeparture?.start;
  const bStart = b.nextDeparture?.start;
  if (aStart && bStart) return aStart.getTime() - bStart.getTime();
  if (aStart) return -1;
  if (bStart) return 1;
  return 0;
}

/**
 * Trips matching what the user typed: best match first (name, then places,
 * then state), and among equal matches the soonest departure first. With
 * nothing typed, the trips you can book now ("Departing soon"), soonest
 * first.
 *
 * @param {Array} trips - from withNextDeparture
 * @param {string} query - what the user typed
 */
export function searchTrips(trips, query) {
  const cleanQuery = clean(query);
  if (!cleanQuery) {
    const bookable = trips.filter((trip) => trip.nextDeparture);
    return bookable.sort(bySoonestDeparture);
  }

  const matches = [];
  for (const trip of trips) {
    const score = matchScore(trip, cleanQuery);
    if (score > 0) matches.push({ trip, score });
  }
  matches.sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;
    return bySoonestDeparture(a.trip, b.trip);
  });
  return matches.map((match) => match.trip);
}

/** How many trips match `query` (same rules as searchTrips). */
export function countTrips(trips, query) {
  const cleanQuery = clean(query);
  if (!cleanQuery) return 0;
  return trips.filter((trip) => matchScore(trip, cleanQuery) > 0).length;
}

/**
 * Destination chips: our popular places plus any place agencies list on two
 * or more trips, each with its number of trips. Places with no trips are
 * left out; the most trips come first.
 *
 * @returns {Array<{ name: string, count: number }>}
 */
export function popularDestinations(trips) {
  // Every candidate once, whatever its spelling ("manali" vs "Manali").
  const names = new Map(); // cleaned name -> name to show
  for (const name of POPULAR_PLACES) names.set(clean(name), name);

  const timesListed = new Map(); // cleaned place -> number of trips listing it
  for (const trip of trips) {
    for (const place of trip.places || []) {
      const key = clean(place);
      if (!key) continue;
      timesListed.set(key, (timesListed.get(key) || 0) + 1);
      if (!names.has(key) && timesListed.get(key) >= 2) names.set(key, place.trim());
    }
  }

  const destinations = [];
  let order = 0; // ties keep the order above (our list first)
  for (const name of names.values()) {
    const count = countTrips(trips, name);
    if (count > 0) destinations.push({ name, count, order });
    order += 1;
  }
  destinations.sort((a, b) => b.count - a.count || a.order - b.order);

  return destinations.slice(0, MAX_DESTINATIONS).map(({ name, count }) => ({ name, count }));
}
