import { useMemo } from 'react';
import { Share } from 'react-native';
import { appLink } from '../../../config';
import { openHappening } from '../../happening/utils/openHappening';

/**
 * Every place a hub (or spot / see-all page) can lead, in one spot so all
 * three screens navigate the same way. Stable for a given region.
 */
export function useHubActions(navigation, region) {
  const key = region?.key;
  const name = region?.name;
  return useMemo(
    () => ({
      openTrip: (t) => navigation.push('TripDetail', { tripId: t._id, title: t.title }),
      openAgency: (a) => navigation.push('AgencyProfile', { agency: a }),
      openTapes: (reels, startIndex) => navigation.push('ReelViewer', { reels, startIndex }),
      openCommunity: (c) => navigation.push('CommunityDetail', { communityId: c.id }),
      openSpot: (spotKey) => navigation.push('RegionSpot', { regionKey: key, spotKey }),
      // A happening / don't-miss item: its own page (dates, trips, tips).
      openItem: (item) => openHappening(navigation, item, key),
      openSection: (section, title) =>
        navigation.push('RegionSection', { regionKey: key, section, title }),
      openAllOperators: () =>
        navigation.push('RegionSection', {
          regionKey: key,
          section: 'agencies',
          title: 'Verified operators',
        }),
      postTape: () => navigation.navigate('PostReel'),
      share: () =>
        Share.share({
          message: `${name} on TripTape: what's happening, trending spots and trips.\n${appLink(`regions/${key}`)}`,
        }).catch(() => {}),
    }),
    [navigation, key, name]
  );
}
