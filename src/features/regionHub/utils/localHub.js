import { STATES, LIVE_REGION_KEYS } from '../../../data/indiaStates';

const BY_KEY = Object.fromEntries(STATES.map((s) => [s.key, s]));

/**
 * A bare hub page built in the app for a known state, used when the server
 * doesn't have one (an older server, or a state with no Region row yet).
 * No made-up content: just the state, its photo, and empty sections, so the
 * page shows "share a tape" and "launching soon" instead of an error.
 */
export function localHub(regionKey) {
  const state = BY_KEY[regionKey];
  if (!state) return null;
  return {
    region: {
      key: state.key,
      name: state.name,
      stateCode: state.code,
      live: LIVE_REGION_KEYS.includes(state.key),
      tagline: '',
    },
    season: null,
    stats: {},
    news: { status: 'off' },
    happening: [],
    dontMiss: [],
    dontMissTotal: 0,
    trendingSpots: [],
    tapes: [],
    packages: [],
    packageCount: 0,
    communities: [],
    agencies: [],
    agencyCount: 0,
    local: true,
  };
}
