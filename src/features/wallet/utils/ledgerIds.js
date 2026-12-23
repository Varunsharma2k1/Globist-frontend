/** Ids and handles for on-device ledger records (bookings, reels, wallet entries). */
export const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

export const handleOf = (user) =>
  `@${(user?.name || 'explorer').toLowerCase().replace(/\s+/g, '_')}`;
