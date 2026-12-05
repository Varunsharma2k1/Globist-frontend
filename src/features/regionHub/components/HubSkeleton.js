import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/** Placeholder in the hub's real shape (hero, rows, grid, rail): nothing jumps on load. */
export default function HubSkeleton({ heroHeight }) {
  return (
    <View>
      <Skeleton width="100%" height={heroHeight} radius={0} />
      <View style={styles.pad}>
        <Skeleton width={170} height={24} radius={6} style={styles.title} />
        <Skeleton width="100%" height={150} />
        <Skeleton width={150} height={24} radius={6} style={styles.title} />
        <View style={styles.grid}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width="48.4%" height={132} />
          ))}
        </View>
        <Skeleton width={180} height={24} radius={6} style={styles.title} />
        <View style={styles.rail}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width={148} height={184} />
          ))}
        </View>
      </View>
    </View>
  );
}

/** Full-page error with a retry; only shown when there's nothing cached to show. */
export function HubError({ onRetry, topInset }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.error, { paddingTop: topInset + 80 }]}>
      <WifiOff size={30} color={colors.textMuted} />
      <Text style={[styles.errorTitle, { color: colors.heading }]}>Couldn’t load this region</Text>
      <Text style={[styles.errorText, { color: colors.textMuted }]}>
        Check your connection and try again.
      </Text>
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [
          styles.retry,
          { backgroundColor: colors.ink },
          pressed && { opacity: 0.85 },
        ]}
        accessibilityRole="button"
      >
        <Text style={[styles.retryText, { color: colors.inkContrast }]}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: SPACING.md + 4 },
  title: { marginTop: SPACING.xl, marginBottom: SPACING.md - 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  rail: { flexDirection: 'row', gap: 12, overflow: 'hidden' },
  error: { alignItems: 'center', paddingHorizontal: SPACING.xl },
  errorTitle: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.md },
  errorText: { ...FONTS.body, fontSize: 14, marginTop: 6, textAlign: 'center' },
  retry: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    height: 46,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
  },
  retryText: { ...FONTS.semibold, fontSize: 15 },
});
