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

export const FEED_PAGE_SIZE = 10;

/**
 * One page of the reels feed (GET /feed, cached on the server).
 *
 * Paging: pass no cursor for the first page, then pass the `nextCursor` you
 * got back to get the page after it. `hasMore` is false on the last page.
 * Signed-in users get `likedByMe` on each reel.
 *
 * The server already sends only playable tapes; the mediaUrl filter stays as
 * a safety net so a broken row never renders an empty screen.
 * @param {string} [cursor]
 * @returns {Promise<{reels: Array, nextCursor: string|null, hasMore: boolean}>}
 */
export const getReelsPage = async (cursor) => {
  const { data } = await client.get('/feed', {
    params: { limit: FEED_PAGE_SIZE, ...(cursor ? { cursor } : {}) },
  });
  return {
    reels: (data.reels || []).filter((r) => Boolean(r.mediaUrl)).map(withMedia),
    nextCursor: data.nextCursor || null,
    hasMore: Boolean(data.hasMore),
  };
};

/** Like / unlike (both safe to repeat). @returns {Promise<{liked, likes}>} */
export const likeReel = async (reelId) => (await client.put(`/reels/${reelId}/like`)).data;
export const unlikeReel = async (reelId) => (await client.delete(`/reels/${reelId}/like`)).data;
/** Ids of tapes I liked. */
export const getLikedReelIds = async () => (await client.get('/reels/liked-ids')).data;

/**
 * Cursor for the next page of comments or replies: "<createdAt ISO>_<_id>"
 * of the last one you have (the id breaks ties in the same millisecond).
 */
export const commentCursor = (c) => (c ? `${new Date(c.createdAt).toISOString()}_${c._id}` : '');

/** A tape's top-level comments, newest first. `before`: commentCursor(last one shown). */
export const getReelComments = async (reelId, before) =>
  (await client.get(`/reels/${reelId}/comments`, { params: before ? { before } : {} })).data;

/** A comment's replies, oldest first. `after`: commentCursor(last reply shown). */
export const getCommentReplies = async (commentId, after) =>
  (await client.get(`/reels/comments/${commentId}/replies`, { params: after ? { after } : {} }))
    .data;

/**
 * Post a comment, or a reply (`parentId`). `clientId` is made once per
 * comment by the app: retrying with the same one returns the same comment,
 * never a duplicate.
 */
export const postReelComment = async (reelId, { text, parentId, clientId }) =>
  (await client.post(`/reels/${reelId}/comments`, { text, parentId, clientId })).data;

export const deleteReelComment = (commentId) => client.delete(`/reels/comments/${commentId}`);
/** Deletes my own tape everywhere (server: DB, feed, likes/comments, video files). 404 for anyone else's. */
export const deleteReel = async (reelId) => (await client.delete(`/reels/${reelId}`)).data;

/** Like / unlike a comment → { liked, likes }. Both are safe to repeat. */
export const likeComment = async (commentId) =>
  (await client.put(`/reels/comments/${commentId}/like`)).data;
export const unlikeComment = async (commentId) =>
  (await client.delete(`/reels/comments/${commentId}/like`)).data;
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

/**
 * A tape's share links: { webUrl, appUrl }. webUrl opens the tape from any
 * phone (or explains how); it's null when the server has no public address.
 */
export const getReelLink = (reelId) => client.get(`/reels/${reelId}/link`).then((r) => r.data);
