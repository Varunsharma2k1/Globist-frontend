import client from './client';

/**
 * Question-of-the-day discussion (server: daily.discussion.js).
 *   GET    /questions/:id/comments?before&pick -> { items, nextCursor, total }
 *   POST   /questions/:id/comments { text, clientId, mentions: [userId] } -> comment
 *   DELETE /questions/comments/:commentId
 * comment = { id, text, createdAt, user { _id, name, avatar, handle }, pick { id, name } | null,
 *             mentions [{ _id, label }], mine }
 */
export async function getQuestionComments(questionId, { before, pick } = {}) {
  const { data } = await client.get(`/questions/${encodeURIComponent(questionId)}/comments`, {
    params: { ...(before ? { before } : {}), ...(pick ? { pick } : {}) },
  });
  return { items: data.items || [], nextCursor: data.nextCursor || null, total: data.total };
}

export async function postQuestionComment(questionId, text, clientId, mentions = []) {
  const { data } = await client.post(`/questions/${encodeURIComponent(questionId)}/comments`, {
    text,
    clientId,
    mentions,
  });
  return data;
}

export async function deleteQuestionComment(commentId) {
  await client.delete(`/questions/comments/${encodeURIComponent(commentId)}`);
}
