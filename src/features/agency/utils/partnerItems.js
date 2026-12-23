import { inr } from './portal';

/**
 * The partner profile's content, built from the same /agency/me data and
 * leading to the same screens as before: ledger rows, set-up steps, action
 * pills and the remaining links, by what the business runs (trips, stays).
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function passInfo(agency, payout) {
  const created = agency.createdAt ? new Date(agency.createdAt) : null;
  return {
    name: agency.name,
    subtitle: payout?.panName || agency.location || '',
    code: agency.code || '',
    since: created ? `${MONTHS[created.getMonth()]} ${created.getFullYear()}` : '',
    verified: Boolean(agency.isVerified),
  };
}

export function ledgerRows(kinds, stats, stays, go) {
  const s = stats || {};
  const rows = [];
  if (kinds.includes('stays') && stays) {
    rows.push(
      {
        label: 'Stays earned',
        value: inr(stays.totalRevenue),
        onPress: go('HostStayBookings'),
      },
      {
        label: 'Upcoming stays',
        value: String(stays.upcomingBookings || 0),
        onPress: go('HostStayBookings'),
      },
      {
        label: 'Guests coming',
        value: String(stays.upcomingGuests || 0),
        onPress: go('HostStayBookings'),
      },
      {
        label: 'Your property',
        live: stays.liveStays || 0,
        drafts: stays.draftStays || 0,
        onPress: go('HostStays'),
      }
    );
  }
  if (kinds.includes('trips')) {
    rows.push(
      {
        label: 'Trips earned',
        value: inr(s.totalRevenue),
        onPress: go('AgencyBookings'),
      },
      {
        label: 'Upcoming bookings',
        value: String(s.upcomingBookings || 0),
        onPress: go('AgencyBookings'),
      },
      {
        label: 'Travellers coming',
        value: String(s.upcomingTravellers || 0),
        onPress: go('AgencyBookings'),
      },
      {
        label: 'Trips',
        live: s.liveTrips || 0,
        drafts: s.draftTrips || 0,
        onPress: go('AgencyPackages'),
      },
      { label: 'Rating', value: s.reviewCount ? `${Number(s.rating).toFixed(1)} ★` : '—' }
    );
  }
  return rows;
}

/** The four set-up steps; `next` marks the first one the partner can act on. */
export function setupSteps(kinds, { agency, stats, stays, payout }, go) {
  const runsStays = kinds.includes('stays');
  const s = stats || {};
  const listed =
    (runsStays && (stays?.liveStays || 0) + (stays?.draftStays || 0) > 0) ||
    (kinds.includes('trips') && (s.liveTrips || 0) + (s.draftTrips || 0) > 0);
  const booked =
    (s.totalBookings || 0) > 0 ||
    (stays?.totalRevenue || 0) > 0 ||
    (stays?.upcomingBookings || 0) > 0;
  const steps = [
    {
      id: 'verify',
      label: 'Verify your business',
      done: Boolean(agency.isVerified),
      // We verify by hand once payout details are in; until then that's the way forward.
      action: payout ? null : 'Start',
      waiting: payout ? 'In review' : null,
      onPress: go('PayoutDetails'),
    },
    {
      id: 'list',
      label: runsStays ? 'List your property' : 'List your first trip',
      done: listed,
      action: 'Add',
      onPress: go(runsStays ? 'StayEditor' : 'AgencyTripEditor'),
    },
    {
      id: 'payout',
      label: 'Link a payout account',
      done: Boolean(payout),
      action: 'Add',
      onPress: go('PayoutDetails'),
    },
    {
      id: 'booking',
      label: 'Get your first booking',
      done: booked,
      action: 'Start',
      onPress: go(runsStays ? 'HostStays' : 'AgencyPackages'),
    },
  ];
  const next = steps.find((x) => !x.done && x.action);
  return {
    steps: steps.map((x) => ({ ...x, next: x === next })),
    done: steps.filter((x) => x.done).length,
  };
}

/**
 * Manage actions. Listings and bookings are reached from the Overview rows above.
 * A stays business has one property: "Add property" until it exists, then
 * "My property" (agencies add as many trips as they like).
 */
export function actionPills(kinds, go, stays) {
  const pills = [];
  if (kinds.includes('stays')) {
    const hasProperty = (stays?.liveStays || 0) + (stays?.draftStays || 0) > 0;
    pills.push(
      hasProperty
        ? { id: 'myStay', label: 'My property', filled: true, onPress: go('HostStays') }
        : { id: 'addStay', label: 'Add property', filled: true, onPress: go('StayEditor') }
    );
  }
  if (kinds.includes('trips')) {
    pills.push({ id: 'addTrip', label: 'Add trip', filled: true, onPress: go('AgencyTripEditor') });
  }
  pills.push({ id: 'payout', label: 'Payout', onPress: go('PayoutDetails') });
  return pills;
}
