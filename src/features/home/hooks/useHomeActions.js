import { useCallback, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { createPlan, getMyPlans } from '../../../api/plans';
import { sharePlanInvite } from '../../plans/sharePlanInvite';
import { openHappening } from '../../happening/utils/openHappening';

/**
 * Every tap on Home. Things that need an account go through `requireAuth`,
 * which sends guests to sign in and then on to the same place. Only ids
 * travel in navigation params; each screen loads its own data.
 */
export function useHomeActions(navigation, home) {
  const { requireAuth } = useRequireAuth(navigation);
  const [sheet, setSheet] = useState(null); // null | 'start' | 'invite'
  const plan = home?.activePlan || null;

  const invite = sharePlanInvite;

  const createThen = useCallback(
    async (title, idemKey) => {
      const created = await createPlan({ title }, idemKey);
      const mode = sheet;
      setSheet(null);
      if (mode === 'invite') await invite(created._id, created.title).catch(() => {});
      navigation.navigate('Plan', { planId: created._id });
    },
    [sheet, invite, navigation]
  );

  const go = useMemo(
    () => ({
      map: () => navigation.navigate('IndiaMap'),
      tapes: () => navigation.navigate('ReelsTab'),
      plans: async () => {
        if (!requireAuth({ name: 'MyPlans' })) return;
        const mine = await getMyPlans().catch(() => null);
        if (mine && !mine.length) setSheet('start');
        else navigation.navigate('MyPlans');
      },
      // "Book a trip": the search bar opens trip search with the keyboard
      // up; a place chip opens that place's trips straight away.
      searchTrips: () => navigation.navigate('TripSearch'),
      tripsTo: (place) => navigation.navigate('TripSearch', { query: place }),
      // "Book" on Stays: all hostels & stays (keyboard up), or one place's.
      searchStays: () => navigation.navigate('StaySearch', { focus: true }),
      staysIn: (place) => navigation.navigate('StaySearch', { query: place }),
      explore: () => navigation.navigate('ExploreTab'),
      // A Happening now card: its own page (dates, trips to book, tips).
      happening: (item) => openHappening(navigation, item),
      // Question of the day: a place's tapes. No per-place tape list exists
      // yet, so this opens its state's tapes.
      regionTapes: (option) =>
        navigation.navigate('RegionSection', {
          regionKey: option.regionKey,
          section: 'tapes',
          title: `Tapes near ${option.name}`,
        }),
      happeningAll: () => navigation.navigate('HappeningList'),
      // Tape of the day plays in the Tapes tab, pinned on top of the feed
      // (see usePinnedReel), so swiping on goes through the real reel feed.
      // `openKey`: tapping it again jumps back to it.
      openTape: (tape) =>
        navigation.navigate('MainTabs', {
          screen: 'ReelsTab',
          params: { openReelId: tape.id, thumb: tape.thumbnailUrl, openKey: Date.now() },
        }),
      bookTape: (tape) => navigation.navigate('TripDetail', { tripId: tape.tripId }),
      startPlan: () => {
        if (requireAuth({ name: 'MyPlans' })) setSheet('start');
      },
      invitePlan: async () => {
        if (!requireAuth({ name: 'MyPlans' })) return;
        if (!plan) {
          setSheet('invite');
          return;
        }
        try {
          await invite(plan.id, plan.title);
        } catch {
          Alert.alert('Couldn’t create an invite', 'Check your connection and try again.');
        }
      },
      openPlan: () => {
        if (plan && requireAuth({ name: 'Plan', params: { planId: plan.id } })) {
          navigation.navigate('Plan', { planId: plan.id });
        }
      },
    }),
    [navigation, requireAuth, plan, invite]
  );

  return { go, sheet, closeSheet: () => setSheet(null), createThen };
}
