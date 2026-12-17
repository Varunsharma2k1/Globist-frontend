import client from './client';

/** REST side of chat: history, inbox list, and a send fallback when the socket is down. */
export const getConversations = () =>
  client.get('/chat/conversations').then((r) => r.data.conversations);

export const startConversation = ({ userId, agencyId }) =>
  client.post('/chat/conversations', { userId, agencyId }).then((r) => r.data.conversation);

export const getMessages = (conversationId, { before, limit = 30 } = {}) =>
  client
    .get(`/chat/conversations/${conversationId}/messages`, { params: { before, limit } })
    .then((r) => r.data);

export const postMessage = (conversationId, { text, clientId }) =>
  client
    .post(`/chat/conversations/${conversationId}/messages`, { text, clientId })
    .then((r) => r.data.message);

export const markConversationRead = (conversationId) =>
  client.post(`/chat/conversations/${conversationId}/read`).then((r) => r.data);

/**
 * Who to show in the "send tape to" sheet: recent chats first, then people
 * you follow, then your followers. `q` filters by name (the search bar).
 * Each item: { key, conversationId, userId, name, avatar, isGroup }.
 */
export const getShareTargets = (q) =>
  client.get('/chat/share-targets', { params: { q: q || undefined } }).then((r) => r.data.targets);

/**
 * Sends a tape into several chats at once (up to 15).
 *   conversationIds → existing chats; userIds → people with no chat yet.
 *   text            → optional note sent with the tape.
 *   clientId        → makes a retry safe (no double posts).
 * Resolves to { sent, failed, shares }.
 */
export const shareReel = (reelId, { conversationIds, userIds, text, clientId }) =>
  client
    .post(`/reels/${reelId}/share`, { conversationIds, userIds, text, clientId })
    .then((r) => r.data);
