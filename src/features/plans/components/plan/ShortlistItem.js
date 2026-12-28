import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  interpolateColor,
  Easing,
  withTiming,
  FadeIn,
  LinearTransition,
} from 'react-native-reanimated';
import { ThumbsUp } from 'lucide-react-native';
import Avatar from '../../../../components/Avatar';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../../theme';
import { tapSelect } from '../../../../utils/haptics';
import PackageRow from '../../../regionHub/components/PackageRow';

const FACES = 4;
// One calm curve for everything here: quick start, soft landing.
const EASE = Easing.out(Easing.cubic);

/**
 * One shortlisted trip: the trip row, a vote button, the faces of who
 * voted, a bar of how much of the group is in, and a "Leading" tag on the one
 * in front. Glides into place when the order changes.
 */
export default function ShortlistItem({ item, members, leading, onVote, onOpen, onLongPress }) {
  const { colors } = useTheme();
  const total = Math.max(1, members.length);
  const voters = (item.voterIds || [])
    .map((id) => members.find((m) => String(m._id) === String(id)))
    .filter(Boolean);
  const share = Math.min(1, item.voteCount / total);

  const meter = useSharedValue(share);
  useEffect(() => {
    meter.value = withTiming(share, { duration: 320, easing: EASE });
  }, [share, meter]);
  const meterStyle = useAnimatedStyle(() => ({ width: `${meter.value * 100}%` }));

  return (
    <Animated.View
      layout={LinearTransition.duration(260).easing(EASE)}
      entering={FadeIn.duration(200)}
    >
      <Pressable onLongPress={onLongPress} delayLongPress={300}>
        <View style={styles.rowWrap}>
          {leading ? (
            <View style={[styles.lead, { backgroundColor: colors.plans.pillBg }]}>
              <Text style={[styles.leadText, { color: colors.plans.pillText }]}>Leading</Text>
            </View>
          ) : null}
          <PackageRow
            trip={item.trip}
            onPress={onOpen}
            right={<VoteButton item={item} onPress={onVote} />}
          />
        </View>
        <View style={styles.under}>
          <View style={styles.faces}>
            {voters.slice(0, FACES).map((m, i) => (
              <View
                key={m._id}
                style={[styles.face, { marginLeft: i ? -8 : 0, borderColor: colors.background }]}
              >
                <Avatar uri={m.avatar} size={18} />
              </View>
            ))}
          </View>
          <View style={[styles.meter, { backgroundColor: colors.plans.ringTrack }]}>
            <Animated.View
              style={[
                styles.meterFill,
                { backgroundColor: leading ? colors.plans.stageVote : colors.ink },
                meterStyle,
              ]}
            />
          </View>
          <Text style={[styles.count, { color: colors.textMuted }]}>
            {item.voteCount}/{members.length} in
          </Text>
        </View>
        {item.addedBy?.name ? (
          <Text style={[styles.addedBy, { color: colors.textMuted }]}>
            Added by {item.addedBy.name}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Vote pill. Pressing it gives a slight press-in (no bounce), and voting
 * fades it to filled (or back) over a fraction of a second, with a light
 * tick of haptics.
 */
function VoteButton({ item, onPress }) {
  const { colors } = useTheme();
  const on = Boolean(item.myVote);
  const press = useSharedValue(0); // 1 while the finger is down
  const fill = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    fill.value = withTiming(on ? 1 : 0, { duration: 180, easing: EASE });
  }, [on, fill]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.value * 0.04 }],
    backgroundColor: interpolateColor(fill.value, [0, 1], ['rgba(0,0,0,0)', colors.ink]),
    borderColor: interpolateColor(fill.value, [0, 1], [colors.divider, colors.ink]),
  }));

  const fg = on ? colors.inkContrast : colors.ink;
  return (
    <View style={styles.voteWrap}>
      <Pressable
        onPress={() => {
          tapSelect();
          onPress();
        }}
        onPressIn={() => {
          press.value = withTiming(1, { duration: 90, easing: EASE });
        }}
        onPressOut={() => {
          press.value = withTiming(0, { duration: 160, easing: EASE });
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${on ? 'Remove vote' : 'Vote'}, ${item.voteCount} votes`}
      >
        <Animated.View style={[styles.vote, pillStyle]}>
          <ThumbsUp size={15} color={fg} fill={on ? fg : 'transparent'} strokeWidth={2.2} />
          <Text style={[styles.voteText, { color: fg }]}>{item.voteCount}</Text>
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  rowWrap: {},
  lead: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    height: 22,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
    marginTop: SPACING.sm,
    marginBottom: -2,
  },
  leadText: { ...FONTS.semibold, fontSize: 12 },
  under: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginLeft: 88 + SPACING.md - 2,
    marginTop: -4,
  },
  faces: { flexDirection: 'row' },
  face: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, overflow: 'hidden' },
  meter: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  meterFill: { height: 4, borderRadius: 2 },
  count: { ...FONTS.semibold, fontSize: 12 },
  addedBy: {
    ...FONTS.body,
    fontSize: 12,
    marginLeft: 88 + SPACING.md - 2,
    marginTop: 2,
    marginBottom: 6,
  },
  voteWrap: { alignItems: 'center', justifyContent: 'center', marginLeft: SPACING.sm },
  vote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  voteText: { ...FONTS.semibold, fontSize: 14 },
});
