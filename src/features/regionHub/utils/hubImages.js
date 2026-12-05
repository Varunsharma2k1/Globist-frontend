/**
 * Region Hub photos. Heroes: one real photo per state (stateHeroes.js,
 * remote, cached on device). Spots: small bundled photos (~60-140 KB) for
 * the curated spots; a server image (Spot.imageUrl) wins when set. Credits:
 * assets/spots and assets/home CREDITS.md (Wikimedia Commons, CC BY / BY-SA).
 */
import { STATE_HEROES } from './stateHeroes';
import { STATES } from '../../../data/indiaStates';

const SPOTS = {
  'spiti-valley': require('../../../../assets/home/spiti-snow.jpg'),
  kasol: require('../../../../assets/spots/kasol.jpg'),
  'bir-billing': require('../../../../assets/spots/bir-billing.jpg'),
  manali: require('../../../../assets/spots/manali.jpg'),
  jibhi: require('../../../../assets/spots/jibhi.jpg'),
  shimla: require('../../../../assets/spots/shimla.jpg'),
  kedarkantha: require('../../../../assets/home/kedarkantha-peak.jpg'),
  rishikesh: require('../../../../assets/home/rishikesh-ganges.jpg'),
  auli: require('../../../../assets/spots/auli.jpg'),
  'valley-of-flowers': require('../../../../assets/home/valley-of-flowers.jpg'),
  nainital: require('../../../../assets/spots/nainital.jpg'),
};

const CODE_BY_KEY = Object.fromEntries(STATES.map((s) => [s.key, s.code]));

/** { source, credit } for a hub hero: the state's photo, else the region's own image. */
export function heroImageFor(region) {
  const hero = STATE_HEROES[region?.stateCode || CODE_BY_KEY[region?.key]];
  if (hero) return { source: { uri: hero.uri }, credit: hero.credit };
  return region?.imageUrl ? { source: { uri: region.imageUrl }, credit: null } : null;
}

/** Image source for a spot tile: server image, then the bundled photo. */
export const spotImageFor = (spot) => spot?.imageUrl || SPOTS[spot?.key] || null;

/**
 * Photo for a happening / don't-miss item: the spot it's about (server photo,
 * then bundled), else the state's own hero photo, so every card has one.
 */
export function itemImageFor(item, regionKey) {
  if (item?.imageUrl) return item.imageUrl;
  if (item?.place && SPOTS[item.place]) return SPOTS[item.place];
  return heroImageFor({ key: regionKey })?.source || null;
}
