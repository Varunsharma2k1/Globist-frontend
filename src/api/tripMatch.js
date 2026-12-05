import client from './client';
import { normalizeTrip } from './normalize';

/**
 * Plan-a-trip matching: GET /trips/match. Returns exact matches, the closest
 * near-misses (each with `match.gaps`, e.g. "₹2,000 over budget") and a note.
 * @param {{region?, from, to, people, budgetMax?, days?, vibes?}} params
 */
export const matchTrips = async (params) => {
  const { data } = await client.get('/trips/match', { params });
  return {
    ...data,
    matches: (data.matches || []).map(normalizeTrip),
    closest: (data.closest || []).map(normalizeTrip),
  };
};
