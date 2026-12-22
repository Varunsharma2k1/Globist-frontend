import { KIND_LABEL } from '../../regionHub/utils/hubStyle';

/**
 * "EVENT · DEC – JAN": what kind of thing it is, then when (the server's
 * tag). Cards used to say only "THIS SEASON", which told you nothing.
 */
export function cardTag(item) {
  const kind = KIND_LABEL[item?.kind];
  if (kind && item.tag) return `${kind.toUpperCase()} · ${item.tag}`;
  if (item?.tag) return item.tag;
  return kind ? kind.toUpperCase() : '';
}

/** True for live news ("LIVE", "LIVE · TODAY"): cards show a pulsing dot. */
export const isLiveTag = (item) => Boolean(item?.tag?.startsWith('LIVE'));

/**
 * Opens an item's own page (HappeningDetail) from any list.
 *
 * Two shapes reach here: cards from Home and the "Happening now" list have
 * `id` and a place *name* (`place`) plus `placeKey`; Region Hub and Spot
 * items have `slug` and a place *key* (`place`). Whatever is known travels
 * as `preview`, so the page shows its photo and title at once while the
 * rest loads.
 *
 * @param {string} [regionKey] - the hub's region, for Region Hub items
 */
export function openHappening(navigation, item, regionKey) {
  const isCard = Boolean(item.id);
  const preview = {
    title: item.title,
    kind: item.kind,
    tag: item.tag || '',
    placeName: isCard ? item.place || '' : '',
    state: item.state || '',
    regionKey: item.regionKey || regionKey,
    coverUrl: isCard ? item.coverUrl : item.imageUrl,
    placeKey: isCard ? item.placeKey : item.place,
  };
  navigation.push('HappeningDetail', { slug: isCard ? item.id : item.slug, preview });
}
