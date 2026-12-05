import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';

/**
 * In local development the server returns media as paths ("/uploads/…"),
 * never with a machine's address in them; they're made absolute here against
 * whichever server the app is talking to (see config/env).
 */
export const withMedia = (r) => ({
  ...r,
  mediaUrl: absoluteMediaUrl(r.mediaUrl),
  hlsUrl: absoluteMediaUrl(r.hlsUrl),
  thumbnailUrl: absoluteMediaUrl(r.thumbnailUrl),
  user:
    r.user && typeof r.user === 'object'
      ? { ...r.user, avatar: absoluteMediaUrl(r.user.avatar) }
      : r.user,
});

/**
 * Travel Reels API Service
 *
 * Provides methods to fetch community/creator travel reels and publish new video content.
 */

/**
 * Fetches feed of travel reels. Backend defaults to a small page size (5) meant
 * for cursor-based infinite scroll; since the app doesn't paginate yet, request
 * a larger page so the full seeded feed comes back in one call.
 *
 * For now, only reels with an actual video attached are shown — most seeded
 * reels have no mediaUrl yet and would just render the placeholder screen.
 * Remove this filter once every reel has real media.
 * @returns {Promise<Array>}
 */
export const getReels = async () => {
  const response = await client.get('/reels', { params: { limit: 30 } });
  const reels = response.data.reels || response.data || [];
  return reels.filter((r) => Boolean(r.mediaUrl)).map(withMedia);
};

/** Like / unlike (both safe to repeat). @returns {Promise<{liked, likes}>} */
export const likeReel = async (reelId) => (await client.put(`/reels/${reelId}/like`)).data;
export const unlikeReel = async (reelId) => (await client.delete(`/reels/${reelId}/like`)).data;
/** Ids of tapes I liked. */
export const getLikedReelIds = async () => (await client.get('/reels/liked-ids')).data;

/** Comments on a tape, newest first. */
export const getReelComments = async (reelId) =>
  (await client.get(`/reels/${reelId}/comments`)).data;
export const postReelComment = async (reelId, text) =>
  (await client.post(`/reels/${reelId}/comments`, { text })).data;
export const deleteReelComment = (commentId) => client.delete(`/reels/comments/${commentId}`);
/**
 * Tapes tagged to an agency (verified bookings only), newest first.
 * @param {string} agencyId - backend agency _id
 */
export const getAgencyReels = async (agencyId) => {
  const response = await client.get(`/reels/agency/${agencyId}`);
  return (response.data || []).map(withMedia);
};

/** Live map numbers from MongoDB: { tapes, spots } (spots = distinct tagged locations). */
export const getTapeStats = async () => (await client.get('/reels/stats')).data;

/** The signed-in user's own tapes, newest first (incl. still processing). */
export const getMyReels = async () => ((await client.get('/reels/mine')).data || []).map(withMedia);

/** Someone's public tapes, newest first (their profile grid). */
export const getUserReels = async (userId) =>
  ((await client.get(`/reels/user/${userId}`)).data || []).map(withMedia);
