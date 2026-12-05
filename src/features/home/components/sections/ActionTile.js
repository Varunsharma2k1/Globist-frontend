import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { T, TITLE_SCALE } from './layout';

/** One 2×2 tile: tinted icon chip top-left, title and subtitle bottom-left. */
export default function ActionTile({ icon: Icon, tint, title, subtitle, onPress }) {
  const { colors } = useTheme();
  const t = colors.tint[tint];
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      style={[styles.tile, { backgroundColor: colors.surface }]}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
    >
      <View style={[styles.chip, { backgroundColor: t.bg }]}>
        <Icon size={21} color={t.fg} strokeWidth={2} />
      </View>
      <View>
        <Text
          style={[T.tileTitle, { color: colors.heading }]}
          numberOfLines={2}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {title}
        </Text>
        <Text style={[T.tileSub, styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, height: 150, borderRadius: 24, padding: 16, justifyContent: 'space-between' },
  chip: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sub: { marginTop: 3 },
});
