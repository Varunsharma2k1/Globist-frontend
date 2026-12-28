import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ArrowLeft, TicketPlus } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { T } from './ticket/styles';

const TAP = SPACING.xl + SPACING.md - 4; // 44pt touch target

/** Back · "5 TRIPS" · join a pass someone shared (paste their link; hidden without onJoin). */
export default function MyTripsTopBar({ count, more, onBack, onJoin }) {
  const { colors } = useTheme();
  return (
    <View style={styles.bar}>
      <PressableScale
        onPress={onBack}
        scaleTo={0.9}
        style={styles.btn}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ArrowLeft size={22} color={colors.ink} />
      </PressableScale>
      <View style={styles.right}>
        {count ? (
          <Text style={[T.label, { color: colors.textMuted }]}>
            {count} {count === 1 ? 'TRIP' : 'TRIPS'}
            {more ? '+' : ''}
          </Text>
        ) : null}
        {onJoin ? (
          <PressableScale
            onPress={onJoin}
            scaleTo={0.9}
            style={styles.btn}
            accessibilityRole="button"
            accessibilityLabel="Join a pass a friend shared"
          >
            <TicketPlus size={22} color={colors.ink} />
          </PressableScale>
        ) : (
          <View style={styles.btn} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.sm,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  btn: { width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center' },
});
