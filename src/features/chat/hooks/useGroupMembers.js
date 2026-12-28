import { useEffect, useState } from 'react';
import { getPlan } from '../../../api/plans';

// Name colours for group chats (readable on light and dark bubbles).
const NAME_COLORS = ['#2F80ED', '#D9480F', '#2B8A3E', '#AE3EC9', '#C2255C', '#0C8599', '#B7791F'];

/** A steady colour for a person: the same in every chat, every time. */
export function nameColor(id) {
  const s = String(id || '');
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return NAME_COLORS[h % NAME_COLORS.length];
}

/**
 * A group chat's members ({ id: { name, avatar } }) from its plan: names
 * show at once when the plan screen passed them, faces once the plan loads.
 * Also works out read receipts from each member's last-read time:
 *   seenBy(message)  → names of the others who've read it
 *   seenByAll(message) → everyone else has (blue ✓✓)
 */
export function useGroupMembers({
  isGroup,
  planId,
  initialNames,
  readAt,
  userId,
  watchPlan,
  subscribe,
}) {
  const [members, setMembers] = useState(() =>
    Object.fromEntries(Object.entries(initialNames || {}).map(([id, name]) => [id, { name }]))
  );
  // What I may do here (admins, "only admins can send messages"…).
  const [rights, setRights] = useState({ isAdmin: false, canSend: true });

  // Loaded once, then again whenever the group changes (roles, settings,
  // people), so a change made by an admin shows here at once.
  useEffect(() => {
    if (!isGroup || !planId) return undefined;
    let alive = true;
    let timer = null;
    const load = () =>
      getPlan(planId)
        .then((p) => {
          if (!alive) return;
          setMembers(
            Object.fromEntries(
              p.members.map((m) => [
                String(m._id),
                { name: m.name, avatar: m.avatar, role: m.role },
              ])
            )
          );
          setRights({ isAdmin: Boolean(p.isAdmin), canSend: p.can?.sendMessages !== false });
        })
        .catch(() => {});
    load();
    const unwatch = watchPlan ? watchPlan(planId) : () => {};
    const unsub = subscribe
      ? subscribe((evt) => {
          const mine = evt.type === 'plan' && evt.planId === String(planId);
          const notice = evt.type === 'message' && evt.message?.kind === 'system';
          if (mine || notice || evt.type === 'reconnect') {
            clearTimeout(timer);
            timer = setTimeout(load, 300);
          }
        })
      : () => {};
    return () => {
      alive = false;
      clearTimeout(timer);
      unwatch();
      unsub();
    };
  }, [isGroup, planId, watchPlan, subscribe]);

  const others = Object.keys(members).filter((id) => id !== String(userId));
  const readBy = (m) => {
    const at = new Date(m.createdAt).getTime();
    return others.filter((id) => readAt?.[id] && new Date(readAt[id]).getTime() >= at);
  };
  const seenBy = (m) => readBy(m).map((id) => members[id]?.name?.split(' ')[0] || 'Member');
  const seenByAll = (m) => others.length > 0 && readBy(m).length === others.length;
  const names = Object.fromEntries(Object.entries(members).map(([id, v]) => [id, v.name]));

  return { members, names, seenBy, seenByAll, ...rights };
}
