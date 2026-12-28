import client from './client';

/** REST side of chat: history, inbox list, and a send fallback when the socket is down. */

/**
 * One page of the inbox's chat list, most recent first.
 * Pass the previous page's `nextCursor` for the next one.
 * Resolves to { conversations, nextCursor } (nextCursor null = the end).
 */
export const getConversationsPage = ({ cursor, limit = 30 } = {}) =>
  client
    .get('/chat/conversations', { params: { cursor: cursor || undefined, limit } })
    .then((r) => ({ conversations: r.data.conversations, nextCursor: r.data.nextCursor || null }));

/** The cursor that points at a message: "<createdAt>_<id>" (see the server's shared/cursor.js). */
export const messageCursor = (m) =>
  m?.createdAt && m?._id ? `${m.createdAt}_${m._id}` : undefined;

export const startConversation = ({ userId, agencyId }) =>
  client.post('/chat/conversations', { userId, agencyId }).then((r) => r.data.conversation);

/** A page of messages going back in time; `before` = messageCursor(oldest message you have). */
export const getMessages = (conversationId, { before, limit = 30 } = {}) =>
  client
    .get(`/chat/conversations/${conversationId}/messages`, { params: { before, limit } })
    .then((r) => r.data);

/** Delete a message: scope 'everyone' (your own only) or 'me'. */
export const deleteMessage = (conversationId, messageId, scope) =>
  client
    .delete(`/chat/conversations/${conversationId}/messages/${messageId}`, {
      params: { for: scope },
    })
    .then((r) => r.data);

export const postMessage = (conversationId, { text, clientId, image, replyTo }) =>
  client
    .post(`/chat/conversations/${conversationId}/messages`, { text, clientId, image, replyTo })
    .then((r) => r.data.message);

/** React to a message (one per person); `emoji` null takes mine off. → { messageId, reactions } */
export const reactToMessage = (conversationId, messageId, emoji) =>
  client
    .put(`/chat/conversations/${conversationId}/messages/${messageId}/reaction`, { emoji })
    .then((r) => r.data);

/** Change the words of my own text message (within 15 minutes). → { messageId, text, editedAt } */
export const editMessage = (conversationId, messageId, text) =>
  client
    .patch(`/chat/conversations/${conversationId}/messages/${messageId}`, { text })
    .then((r) => r.data);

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
/** Sends a trip or a stay into chats: kind 'trip' | 'stay'. → { sent, failed } */
export const shareItem = (kind, id, { conversationIds, userIds, text, clientId }) =>
  client
    .post('/chat/share', { kind, id, conversationIds, userIds, text, clientId })
    .then((r) => r.data);

export const shareReel = (reelId, { conversationIds, userIds, text, clientId }) =>
  client
    .post(`/reels/${reelId}/share`, { conversationIds, userIds, text, clientId })
    .then((r) => r.data);
