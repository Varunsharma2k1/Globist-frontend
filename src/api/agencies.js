import client from './client';
import { normalizeTrip } from './normalize';
import { absoluteMediaUrl } from '../utils/mediaUrl';

/**
 * Agencies API Service
 *
 * Used for the Post Reel "collaborate with an agency" picker.
 */

/**
 * Fetches a single agency along with the trips it runs. Reels link to an
 * agency (not a specific trip), so the reel "Book Trip" flow resolves the
 * bookable trip through this.
 * @param {string} agencyId
 * @returns {Promise<{agency: Object, trips: Array}>}
 */
export const getAgencyTrips = async (agencyId) => {
  const response = await client.get(`/agencies/${agencyId}`);
  return {
    agency: response.data.agency,
    trips: (response.data.trips || []).map(normalizeTrip),
    // A stays business's property (its photos lead the page's header).
    stays: (response.data.stays || []).map((st) => ({
      ...st,
      photo: st.photo ? absoluteMediaUrl(st.photo) : null,
      photos: (st.photos || []).map(absoluteMediaUrl),
    })),
  };
};
