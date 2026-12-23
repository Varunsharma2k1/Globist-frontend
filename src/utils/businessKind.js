/**
 * What kind of TripTape partner a business is, from its `kinds`
 * (['trips'], ['stays'] or both). Old pages have no kinds: they run trips.
 * @param {string[]|undefined} kinds
 * @returns {string} "Trip agency" | "Hostel & stays" | "Trips & stays"
 */
export function businessKindLabel(kinds) {
  const list = Array.isArray(kinds) && kinds.length ? kinds : ['trips'];
  const trips = list.includes('trips');
  const stays = list.includes('stays');
  if (trips && stays) return 'Trips & stays';
  return stays ? 'Hostel & stays' : 'Trip agency';
}

/** "TripTape partner · Hostel & stays" for an approved business, else just the kind. */
export function partnerLine(business) {
  if (!business) return '';
  const kind = businessKindLabel(business.kinds);
  return business.isVerified ? `TripTape partner · ${kind}` : kind;
}
