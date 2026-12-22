import client from './client';

/** { slug: { members, online } } — real counts from the server. */
export const getCommunityStats = async () => (await client.get('/communities/stats')).data;
export const getJoinedCommunities = async () => (await client.get('/communities/mine')).data;
export const joinCommunity = (slug) => client.put(`/communities/${slug}/join`);
export const leaveCommunity = (slug) => client.delete(`/communities/${slug}/join`);
export const getCommunityPosts = async (slug) =>
  (await client.get(`/communities/${slug}/posts`)).data;
/** One page of a community's posts, newest first. → { posts, nextCursor } */
/**
 * One page of a community's feed → { posts, nextCursor, pinned? }.
 *   sort  'trending' or 'new' (see FEED_SORTS). The next page needs the same sort.
 */
export const getCommunityPostsPage = async (slug, { sort = 'new', cursor, limit = 20 } = {}) =>
  (
    await client.get(`/communities/${slug}/posts`, {
      params: { paged: 1, sort, cursor: cursor || undefined, limit },
    })
  ).data;
export const createCommunityPost = async (slug, post) =>
  (await client.post(`/communities/${slug}/posts`, post)).data;
/** A post + its first 30 comments + commentsNextCursor (for the rest). */
export const getCommunityPost = async (id) =>
  (await client.get(`/communities/posts/${id}`, { params: { paged: 1 } })).data;
/** More of a post's comments, oldest first, after `after`. → { comments, nextCursor } */
export const getCommunityComments = async (id, { after, limit = 30 } = {}) =>
  (await client.get(`/communities/posts/${id}/comments`, { params: { after, limit } })).data;
export const addCommunityComment = async (id, text) =>
  (await client.post(`/communities/posts/${id}/comments`, { text })).data;
export const voteCommunityPost = async (id, value) =>
  (await client.put(`/communities/posts/${id}/vote`, { value })).data;

// Delete your own post / comment (the server keeps it as "removed").
export const deleteCommunityPost = (id) => client.delete(`/communities/posts/${id}`);
export const deleteCommunityComment = (id) => client.delete(`/communities/comments/${id}`);
/** reason: 'fake' | 'spam' | 'unsafe' | 'wrong-info' | 'other' (see REPORT_REASONS). */
export const reportCommunityPost = (id, reason) =>
  client.post(`/communities/posts/${id}/report`, { reason });
export const reportCommunityComment = (id, reason) =>
  client.post(`/communities/comments/${id}/report`, { reason });

/** Can I start a post here? → { canPost: true, postsLeftToday } or { canPost: false, code, reason } */
export const getCanPost = async (slug) => (await client.get(`/communities/${slug}/can-post`)).data;

/** Buddy post: ask to join. Opens a chat with the author → { conversation, requestCount } */
export const requestToJoinTrip = async (postId) =>
  (await client.post(`/communities/posts/${postId}/join-request`)).data;
/** Question post: the asker picks the best answer (commentId), or clears it (null). */
export const acceptCommunityAnswer = async (postId, commentId) =>
  (await client.put(`/communities/posts/${postId}/accept`, { commentId })).data;

/**
 * "Join my trip": the TripTape trips you can post for →
 *   { booked: [trip], trips: [trip] }   trip = { _id, name, place, duration,
 *   pricePerPerson, photo, dates: [{ date: 'YYYY-MM-DD', endDate, seatsLeft }] }
 * booked = your upcoming booked trips; trips = trips going to `place`.
 */
export const getJoinableTrips = async (slug, place = '', { signal } = {}) =>
  (await client.get(`/communities/${slug}/joinable-trips`, { params: { place }, signal })).data;

/**
 * What can prove a trip report here, latest first →
 *   { bookings: [{ _id, title, place, checkIn, checkOut }],
 *     tapes: [{ _id, location, thumbnailUrl, postedAt }], hasMore }
 * `limit`: only the latest few (hasMore says if there are others); leave it
 * out for all of them.
 */
export const getReportProofs = async (slug, { limit } = {}) =>
  (await client.get(`/communities/${slug}/report-proofs`, { params: { limit } })).data;

// ── Community info and moderation ──

/** { rules, joined, isModerator, banned } for the viewer (signed out: rules only) */
export const getCommunityInfo = async (slug) =>
  (await client.get(`/communities/${slug}/info`)).data;
/** Moderators: { posts, comments } hidden by reports or downvotes, each with `reasons` */
export const getModQueue = async (slug) =>
  (await client.get(`/communities/${slug}/mod-queue`)).data;
export const pinCommunityPost = async (postId, pinned) =>
  (await client.put(`/communities/posts/${postId}/pin`, { pinned })).data;
export const restoreCommunityPost = async (postId) =>
  (await client.put(`/communities/posts/${postId}/restore`)).data;
export const restoreCommunityComment = async (commentId) =>
  (await client.put(`/communities/comments/${commentId}/restore`)).data;
/** Ban (true) or unban (false) someone from posting and commenting in a community. */
export const setCommunityBan = async (slug, userId, banned, reason = '') =>
  (await client.put(`/communities/${slug}/bans/${userId}`, { banned, reason })).data;
