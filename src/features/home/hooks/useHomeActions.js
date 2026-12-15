import { useCallback, useMemo, useState } from 'react';
import { Alert, Linking, Share } from 'react-native';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { createPlan, createPlanInvite, getMyPlans } from '../../../api/plans';

/**
 * Every tap on Home. Things that need an account go through `requireAuth`,
 * which sends guests to sign in and then on to the same place. Only ids
 * travel in navigation params; each screen loads its own data.
 */
export function useHomeActions(navigation, home) {
  const { requireAuth } = useRequireAuth(navigation);
  const [sheet, setSheet] = useState(null); // null | 'start' | 'invite'
  const plan = home?.activePlan || null;

  const invite = useCallback(async (planId, title) => {
    const inv = await createPlanInvite(planId);
    const link = inv.webUrl || inv.appUrl;
    const message = `Plan “${title}” with me on TripTape: shortlist trips, vote and decide together.\n${link}`;
    const wa = `whatsapp://send?text=${encodeURIComponent(message)}`;
    if (await Linking.canOpenURL(wa).catch(() => false)) return Linking.openURL(wa);
    return Share.share({ message });
  }, []);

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
      operators: () =>
        navigation.navigate('RegionSection', {
          regionKey: 'himachal-pradesh',
          section: 'agencies',
          title: 'Verified operators',
        }),
      explore: () => navigation.navigate('ExploreTab'),
      happening: (item) =>
        navigation.navigate('RegionHub', { regionKey: item.regionKey, itemSlug: item.id }),
      // Question of the day: a place's tapes. No per-place tape list exists
      // yet, so this opens its state's tapes.
      regionTapes: (option) =>
        navigation.navigate('RegionSection', {
          regionKey: option.regionKey,
          section: 'tapes',
          title: `Tapes near ${option.name}`,
        }),
      happeningAll: () => navigation.navigate('HappeningList'),
      openTape: (tape) => navigation.navigate('ReelViewer', { reelId: tape.id }),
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
