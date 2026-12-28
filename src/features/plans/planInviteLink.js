import { createPlanInvite } from '../../api/plans';

// planId -> { promise, expiresAt }. A link is made once and reused while it's
// good, so "+" opens the share sheet at once instead of waiting on the server.
const links = new Map();
const HOUR = 3600 * 1000;

/** The plan's invite link (made now, or the one made earlier). */
export function getInviteLink(planId) {
  const id = String(planId);
  const have = links.get(id);
  if (have && (!have.expiresAt || have.expiresAt - Date.now() > HOUR)) return have.promise;
  const entry = { expiresAt: 0 };
  entry.promise = createPlanInvite(id).then(
    (inv) => {
      entry.expiresAt = inv.expiresAt ? new Date(inv.expiresAt).getTime() : Date.now() + 24 * HOUR;
      return inv.webUrl || inv.appUrl;
    },
    (e) => {
      links.delete(id); // try again next time
      throw e;
    }
  );
  links.set(id, entry);
  return entry.promise;
}

/** Make the link in the background (the plan screen opening), ignoring errors. */
export function warmInviteLink(planId) {
  getInviteLink(planId).catch(() => {});
}

/** The plan changed hands or closed: forget its link. */
export const forgetInviteLink = (planId) => links.delete(String(planId));
