import { useMemo } from 'react';
import { Alert, Share } from 'react-native';
import * as api from '../../../api/plans';
import { useChat } from '../../../hooks/useChat';
import { getInviteLink, forgetInviteLink } from '../planInviteLink';

const errText = (e) => e?.response?.data?.message || 'Please try again.';
const fail = (e) => Alert.alert('Something went wrong', errText(e));

/**
 * Plan actions with their confirmations. Every write is followed by a
 * reload; the socket also nudges other members' screens.
 */
export function usePlanActions(navigation, plan, reload) {
  const { userId } = useChat();
  return useMemo(() => {
    if (!plan) return {};
    const id = plan._id;
    return {
      invite: async () => {
        try {
          const link = await getInviteLink(id); // usually ready already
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
        // Admins decide; whoever added a trip (or an admin) can take it off.
        if (plan.isAdmin && plan.status !== 'decided') {
          options.push({
            text: 'Decide on this trip',
            onPress: () => api.decidePlan(id, item._id).then(reload, fail),
          });
        }
        const mineToRemove = String(item.addedBy?._id || item.addedBy) === String(userId);
        if (plan.isAdmin || mineToRemove) {
          options.push({
            text: 'Remove from shortlist',
            style: 'destructive',
            onPress: () => api.removePlanItem(id, item._id).then(reload, fail),
          });
        }
        Alert.alert(item.trip?.title || 'Trip', undefined, [
          ...options,
          { text: 'Cancel', style: 'cancel' },
        ]);
      },
      undecide: () => api.undecidePlan(id).then(reload, fail),
      groupInfo: () =>
        navigation.push('GroupInfo', {
          planId: id,
          title: plan.title,
          memberCount: plan.members.length,
        }),
      planMenu: () => {
        const info = {
          text: plan.isAdmin ? 'Group info & admin settings' : 'Group info',
          onPress: () =>
            navigation.push('GroupInfo', {
              planId: id,
              title: plan.title,
              memberCount: plan.members.length,
            }),
        };
        const leave = {
          text: 'Exit group',
          style: 'destructive',
          onPress: () => api.leavePlan(id).then(() => navigation.goBack(), fail),
        };
        const opts = plan.isOwner
          ? [
              info,
              ...(plan.members.length > 1 ? [leave] : []),
              {
                text: 'Delete group',
                style: 'destructive',
                onPress: () =>
                  Alert.alert(
                    'Delete this group?',
                    'The group and its plan close for everyone, and invite links stop working.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () =>
                          api.archivePlan(id).then(() => {
                            forgetInviteLink(id);
                            navigation.goBack();
                          }, fail),
                      },
                    ]
                  ),
              },
            ]
          : [info, leave];
        Alert.alert(plan.title, undefined, [...opts, { text: 'Cancel', style: 'cancel' }]);
      },
    };
  }, [navigation, plan, reload, userId]);
}
