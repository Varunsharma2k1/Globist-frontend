import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { TYPE } from '../../../../theme/typography';
import { MAX_SCALE } from './stages';

/** Round back button, "My plans" in the Home section face, and a "{n} new" pill. */
export default function PlansHeader({ onBack, unreadTotal = 0 }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onBack}
        hitSlop={6}
        style={({ pressed }) => [
          styles.back,
          { backgroundColor: colors.surfaceMuted },
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ChevronLeft size={22} color={colors.ink} />
      </Pressable>
      <Text
        style={[TYPE.section, styles.title, { color: colors.heading }]}
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_SCALE}
        accessibilityRole="header"
      >
        My plans
      </Text>
      {unreadTotal > 0 ? (
        <View
          style={[styles.pill, { backgroundColor: colors.plans.pillBg }]}
          accessible
          accessibilityLabel={`${unreadTotal} new messages`}
        >
          <Text
            style={[styles.pillText, { color: colors.plans.pillText }]}
            maxFontSizeMultiplier={MAX_SCALE}
          >
            {`${unreadTotal > 99 ? '99+' : unreadTotal} new`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  title: { flex: 1, marginLeft: 12 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginLeft: 8 },
  pillText: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
});
