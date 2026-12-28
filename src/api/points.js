import client from './client';

/**
 * Points (server: modules/points). Worked out on the server only; never money.
 * → { available, pending, nextUnlock, redeemEnabled, items, nextCursor }
 */
export const getPoints = async (before) =>
  (await client.get('/points', { params: before ? { before } : {} })).data;
