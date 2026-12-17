import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Users, WifiOff } from 'lucide-react-native';
import Skeleton from '../../../../components/Skeleton';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { MAX_SCALE } from './stages';

/** Loading: rows shaped like PlanRow. */
export function PlanRowSkeletons({ count = 4 }) {
  return Array.from({ length: count }, (_, i) => (
    <View key={i} style={styles.skelRow}>
      <Skeleton width={56} height={56} radius={28} />
      <View style={styles.skelBody}>
        <Skeleton width="60%" height={16} radius={6} />
        <Skeleton width="85%" height={14} radius={6} style={styles.skelGap} />
        <Skeleton width={110} height={9} radius={5} style={styles.skelGap} />
      </View>
    </View>
  ));
}

/** No plans yet. */
export function EmptyPlans({ onStart }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceMuted }]}>
        <Users size={26} color={colors.ink} />
      </View>
      <Text
        style={[styles.emptyTitle, { color: colors.heading }]}
        maxFontSizeMultiplier={MAX_SCALE}
      >
        Plan a trip with friends
      </Text>
      <Text
        style={[styles.emptySub, { color: colors.textMuted }]}
        maxFontSizeMultiplier={MAX_SCALE}
      >
        Shortlist trips together, vote, and book when everyone’s in.
      </Text>
      <PressableScale
        onPress={onStart}
        scaleTo={0.96}
        style={[styles.emptyBtn, { backgroundColor: colors.ink }]}
        accessibilityRole="button"
        accessibilityLabel="Start a plan"
      >
        <Text
          style={[styles.emptyBtnText, { color: colors.inkContrast }]}
          maxFontSizeMultiplier={MAX_SCALE}
        >
          Start a plan
        </Text>
      </PressableScale>
    </View>
  );
}

/** Socket down: the list may be stale. */
export function OfflinePill() {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.offline, { backgroundColor: colors.plans.offlineBg }]}
      accessibilityLiveRegion="polite"
      accessible
      accessibilityLabel="Offline. Showing your last update"
    >
      <WifiOff size={13} color={colors.plans.offlineText} />
      <Text
        style={[styles.offlineText, { color: colors.plans.offlineText }]}
        maxFontSizeMultiplier={MAX_SCALE}
      >
        Offline · showing last update
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  skelRow: { flexDirection: 'row', paddingVertical: 12 },
  skelBody: { flex: 1, marginLeft: 14, paddingTop: 4 },
  skelGap: { marginTop: 8 },
  empty: { alignItems: 'center', paddingTop: 72, paddingHorizontal: 24 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...FONTS.display, fontSize: 18, lineHeight: 23, marginTop: 16 },
  emptySub: { ...FONTS.body, fontSize: 14, lineHeight: 20, marginTop: 6, textAlign: 'center' },
  emptyBtn: {
    borderRadius: 999,
    paddingHorizontal: 22,
    minHeight: 46,
    justifyContent: 'center',
    marginTop: 20,
  },
  emptyBtnText: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 8,
  },
  offlineText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
});
