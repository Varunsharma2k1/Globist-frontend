import { useMemo } from 'react';
import { Alert, Share } from 'react-native';
import * as api from '../../../api/plans';

const errText = (e) => e?.response?.data?.message || 'Please try again.';
const fail = (e) => Alert.alert('Something went wrong', errText(e));

/**
 * Plan actions with their confirmations. Every write is followed by a
 * reload; the socket also nudges other members' screens.
 */
export function usePlanActions(navigation, plan, reload) {
  return useMemo(() => {
    if (!plan) return {};
    const id = plan._id;
    return {
      invite: async () => {
        try {
          const inv = await api.createPlanInvite(id);
          const link = inv.webUrl || inv.appUrl;
          await Share.share({
            message: `Plan “${plan.title}” with me on TripTape: shortlist trips, vote and decide together.\n${link}`,
          });
        } catch (e) {
          if (e?.response) fail(e);
        }
      },
      chat: () =>
        navigation.push('ChatThread', {
          conversation: {
            _id: plan.conversation,
            kind: 'group',
            plan: id,
            members: plan.members.length,
            other: { name: plan.title, role: 'group' },
          },
          memberNames: Object.fromEntries(plan.members.map((m) => [String(m._id), m.name])),
        }),
      openTrip: (t) => navigation.push('TripDetail', { tripId: t._id, title: t.title }),
      itemMenu: (item) => {
        const options = [];
        if (plan.isOwner && plan.status !== 'decided') {
          options.push({
            text: 'Decide on this trip',
            onPress: () => api.decidePlan(id, item._id).then(reload, fail),
          });
        }
        options.push({
          text: 'Remove from shortlist',
          style: 'destructive',
          onPress: () => api.removePlanItem(id, item._id).then(reload, fail),
        });
        Alert.alert(item.trip?.title || 'Trip', undefined, [
          ...options,
          { text: 'Cancel', style: 'cancel' },
        ]);
      },
      undecide: () => api.undecidePlan(id).then(reload, fail),
      planMenu: () => {
        const opts = plan.isOwner
          ? [
              {
                text: 'Archive plan',
                style: 'destructive',
                onPress: () =>
                  Alert.alert(
                    'Archive this plan?',
                    'It disappears for everyone and invite links stop working.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Archive',
                        style: 'destructive',
                        onPress: () => api.archivePlan(id).then(() => navigation.goBack(), fail),
                      },
                    ]
                  ),
              },
            ]
          : [
              {
                text: 'Leave plan',
                style: 'destructive',
                onPress: () => api.leavePlan(id).then(() => navigation.goBack(), fail),
              },
            ];
        Alert.alert(plan.title, undefined, [...opts, { text: 'Cancel', style: 'cancel' }]);
      },
    };
  }, [navigation, plan, reload]);
}
