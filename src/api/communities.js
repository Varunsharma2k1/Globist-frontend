import client from './client';

/** { slug: { members, online } } — real counts from the server. */
export const getCommunityStats = async () => (await client.get('/communities/stats')).data;
export const getJoinedCommunities = async () => (await client.get('/communities/mine')).data;
export const joinCommunity = (slug) => client.put(`/communities/${slug}/join`);
export const leaveCommunity = (slug) => client.delete(`/communities/${slug}/join`);
export const getCommunityPosts = async (slug) =>
  (await client.get(`/communities/${slug}/posts`)).data;
/** One page of a community's posts, newest first. → { posts, nextCursor } */
export const getCommunityPostsPage = async (slug, { cursor, limit = 20 } = {}) =>
  (
    await client.get(`/communities/${slug}/posts`, {
      params: { paged: 1, cursor: cursor || undefined, limit },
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
