import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { T } from '../../home/components/sections/layout';

export const FACT_CARD_W = 272;
const CARD_H = 84;

/** A small "Did you know?" card: photo, category · n/total, two-line hook, place. */
export default function FactCard({ fact, index, total, onPress }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      style={[styles.card, { backgroundColor: colors.surface }]}
      accessibilityRole="button"
      accessibilityLabel={`${fact.hook}. ${fact.place}. Open the full story`}
    >
      <View style={[styles.thumb, { backgroundColor: colors.feature.placeholder }]}>
        {fact.image ? (
          <Image
            source={fact.image}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
        ) : null}
      </View>
      <View style={styles.body}>
        <Text style={[styles.cat, { color: colors.accent }]} numberOfLines={1}>
          {fact.category?.toUpperCase()}
          {total ? (
            <Text style={{ color: colors.textMuted }}>{`  ·  ${index + 1}/${total}`}</Text>
          ) : null}
        </Text>
        <Text style={[styles.hook, { color: colors.heading }]} numberOfLines={2}>
          {fact.hook}
        </Text>
        <Text style={[T.tileSub, { color: colors.textMuted }]} numberOfLines={1}>
          {fact.place}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    width: FACT_CARD_W,
    height: CARD_H,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 10,
    shadowColor: '#1B1030',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  thumb: { width: CARD_H - 16, height: CARD_H - 16, borderRadius: 12, overflow: 'hidden' },
  body: { flex: 1, gap: 1 },
  cat: { ...T.tag, fontSize: 9.5, letterSpacing: 0.8 },
  hook: { ...T.tileTitle, fontSize: 14, lineHeight: 18 },
});
