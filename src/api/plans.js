import client from './client';
import { normalizeTrip } from './normalize';

/**
 * Group trip plans (server: modules/plans). Creating things sends an
 * Idempotency-Key so a retried request on a bad network never makes two.
 */
const key = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const idem = (k) => ({ headers: { 'Idempotency-Key': k || key() } });

const shapePlan = (p) => ({
  ...p,
  items: (p.items || []).map((i) => ({ ...i, trip: i.trip ? normalizeTrip(i.trip) : null })),
});

export const getMyPlans = async () => (await client.get('/plans')).data;
export const getPlan = async (id) => shapePlan((await client.get(`/plans/${id}`)).data);

/** @param {{title, region?, prefs?, tripId?}} body */
export const createPlan = async (body, idemKey) =>
  shapePlan((await client.post('/plans', body, idem(idemKey))).data);
export const archivePlan = (id) => client.delete(`/plans/${id}`);
export const leavePlan = (id) => client.post(`/plans/${id}/leave`);
export const removePlanMember = (id, userId) => client.delete(`/plans/${id}/members/${userId}`);

/** Shortlist a trip (with my vote on it). Safe to repeat. -> { item, created } */
export const addPlanItem = async (id, tripId) =>
  (await client.post(`/plans/${id}/items`, { tripId }, idem(`add-${id}-${tripId}`))).data;
export const removePlanItem = (id, itemId) => client.delete(`/plans/${id}/items/${itemId}`);
export const votePlanItem = async (id, itemId, up) =>
  (await client[up ? 'put' : 'delete'](`/plans/${id}/items/${itemId}/vote`)).data;
export const decidePlan = async (id, itemId) =>
  (await client.post(`/plans/${id}/decide`, { itemId })).data;
export const undecidePlan = (id) => client.delete(`/plans/${id}/decide`);

/** -> { token, appUrl, webUrl, expiresAt } */
export const createPlanInvite = async (id) => (await client.post(`/plans/${id}/invites`)).data;
export const previewPlanInvite = async (token) =>
  (await client.get(`/plans/invites/${encodeURIComponent(token)}`)).data;
export const joinPlan = async (token) =>
  (await client.post('/plans/join', { token }, idem(`join-${token.slice(0, 12)}`))).data;

// ── Group admin ──
/** Name, description (and prefs). Everyone, or admins only per settings.editInfo. */
export const updatePlanInfo = async (id, { title, description }) =>
  shapePlan((await client.patch(`/plans/${id}`, { title, description })).data);
export const makePlanAdmin = (id, userId) => client.put(`/plans/${id}/members/${userId}/admin`);
export const dismissPlanAdmin = (id, userId) =>
  client.delete(`/plans/${id}/members/${userId}/admin`);
/** Any of { editInfo, sendMessages, addMembers: 'all'|'admins', approveMembers: bool }. */
export const updatePlanSettings = async (id, settings) =>
  (await client.patch(`/plans/${id}/settings`, settings)).data;
export const resetPlanInvites = (id) => client.post(`/plans/${id}/invites/reset`);
export const approvePlanRequest = (id, userId) =>
  client.post(`/plans/${id}/requests/${userId}/approve`);
export const declinePlanRequest = (id, userId) => client.delete(`/plans/${id}/requests/${userId}`);

/** My plans inbox: { unreadTotal, livePoll, plans[], soloPlanId, nextCursor }. */
export const getPlansInbox = async (cursor) =>
  (await client.get('/plans/mine', { params: cursor ? { cursor } : undefined })).data;
/** Owner starts a vote between 2-4 shortlisted items. -> poll */
export const startPlanPoll = async (id, itemIds, hours = 24) =>
  (await client.post(`/plans/${id}/polls`, { itemIds, hours })).data;
/** -> poll with percentages and myVote */
export const votePlanPoll = async (id, pollId, optionId) =>
  (await client.post(`/plans/${id}/polls/${pollId}/vote`, { optionId })).data;
