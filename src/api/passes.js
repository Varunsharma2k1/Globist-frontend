import client from './client';
import { normalizeBooking } from './normalize';

/**
 * Shared passes (server: booking/passes.*): the booker shares a link, the
 * people on that booking join and get the pass in their own My Trips.
 */
const key = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** → { token, appUrl, webUrl, expiresAt, tripTitle, seatsLeft } */
export const createPassInvite = async (bookingId) =>
  (await client.post(`/passes/${bookingId}/invite`)).data;
export const previewPassInvite = async (token) =>
  (await client.get(`/passes/invites/${token}`)).data;
export const joinPass = async (token) =>
  (await client.post('/passes/join', { token }, { headers: { 'Idempotency-Key': key() } })).data;
export const removeFromPass = (bookingId, userId) =>
  client.delete(`/passes/${bookingId}/companions/${userId}`);

/** Passes others shared with me (no price), newest first. */
export const getSharedPasses = async (before) => {
  const { data } = await client.get('/passes/shared', {
    params: { limit: 20, ...(before ? { before } : {}) },
  });
  return { items: (data.items || []).map(normalizeBooking), nextCursor: data.nextCursor || null };
};
