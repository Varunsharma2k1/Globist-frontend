import {
  CloudSnow,
  CalendarDays,
  Route,
  Gem,
  UtensilsCrossed,
  Sparkles,
  BedDouble,
} from 'lucide-react-native';
import { TYPE } from '../../../theme/typography';
import { STATES, LIVE_REGION_KEYS } from '../../../data/indiaStates';

/** Section titles: the hero face, one step down from the page title. */
export const sectionTitle = { ...TYPE.hero, fontSize: 22, lineHeight: 28 };

/**
 * Soft tints per item kind (light / dark), used by the "Don't miss" cards,
 * the happening icons and the spot tiles. Calm, desaturated: the photos and
 * the content carry the colour, not the chrome.
 */
const TINTS = {
  weather: { light: ['#E6EEF8', '#2F4D6E'], dark: ['#1B2633', '#A9C3E3'] },
  event: { light: ['#F1E9F7', '#5B3E78'], dark: ['#271E30', '#CDB4E6'] },
  road: { light: ['#FBEDE2', '#8A4A26'], dark: ['#2E2119', '#EDBE9C'] },
  gem: { light: ['#E4F3EE', '#1F6B53'], dark: ['#16271F', '#9FD9C2'] },
  food: { light: ['#FBF0DC', '#7A5A1E'], dark: ['#2C2416', '#E9CD93'] },
  experience: { light: ['#ECEBFA', '#3F3C8F'], dark: ['#1E1D33', '#BDBBF0'] },
  stay: { light: ['#F5E8EA', '#7D3B47'], dark: ['#2E1C20', '#E8B3BC'] },
};
const ICONS = {
  weather: CloudSnow,
  event: CalendarDays,
  road: Route,
  gem: Gem,
  food: UtensilsCrossed,
  experience: Sparkles,
  stay: BedDouble,
};
export const KIND_LABEL = {
  weather: 'Weather',
  event: 'Event',
  road: 'Road',
  gem: 'Hidden gem',
  food: 'Food',
  experience: 'Experience',
  stay: 'Stay',
};

export const tintFor = (kind, mode) => {
  const t = (TINTS[kind] || TINTS.gem)[mode === 'dark' ? 'dark' : 'light'];
  return { bg: t[0], fg: t[1] };
};
export const iconFor = (kind) => ICONS[kind] || Sparkles;

// Spot tiles cycle through these so neighbours never share a colour.
const SPOT_KINDS = ['weather', 'gem', 'event', 'road', 'experience', 'food'];
export const spotTint = (index, mode) => tintFor(SPOT_KINDS[index % SPOT_KINDS.length], mode);

/** 18420 -> "18.4k". */
export const compact = (n = 0) => {
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k < 10 ? k.toFixed(1).replace(/\.0$/, '') : Math.round(k)}k`;
};

/** "12 Jan" for a departure date. */
export const shortDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';

export const rupees = (n) =>
  Number.isFinite(n) ? `₹${Math.round(n).toLocaleString('en-IN')}` : '';

/** Map state code -> region key. Every state and UT has a hub. */
export const HUB_BY_STATE = Object.fromEntries(STATES.map((st) => [st.code, st.key]));

/**
 * Trips and operators are live in this hub's region. The server says so
 * (region.live); older servers don't send it, so fall back to the app's list.
 */
export const isLiveHub = (hub) =>
  typeof hub?.region?.live === 'boolean'
    ? hub.region.live
    : LIVE_REGION_KEYS.includes(hub?.region?.key);
