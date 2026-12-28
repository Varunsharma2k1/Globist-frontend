/** "Group admin" for the creator and admins; nothing for members. */
export const roleLabel = (role) => (role === 'owner' || role === 'admin' ? 'Group admin' : '');

export const isAdminRole = (role) => role === 'owner' || role === 'admin';

/** Group info order (WhatsApp): you, then admins, then everyone else, A–Z. */
export function sortMembers(members, myId) {
  const rank = (m) => {
    if (String(m._id) === String(myId)) return 0;
    return isAdminRole(m.role) ? 1 : 2;
  };
  return [...members].sort(
    (a, b) => rank(a) - rank(b) || (a.name || '').localeCompare(b.name || '')
  );
}

export const WHO_LABEL = { all: 'All members', admins: 'Only admins' };
