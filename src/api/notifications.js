import client from './client';

export const getNotifications = async () => (await client.get('/notifications')).data;

/**
 * One page of notifications, newest activity first. Pass the previous
 * page's `nextCursor` for the next one. → { notifications, nextCursor }
 */
export const getNotificationsPage = async ({ cursor, limit = 30 } = {}) =>
  (await client.get('/notifications', { params: { paged: 1, cursor: cursor || undefined, limit } }))
    .data;
export const getUnreadNotificationCount = async () =>
  (await client.get('/notifications/unread-count')).data.count;
export const markNotificationsRead = () => client.post('/notifications/read');
