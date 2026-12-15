import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { MapPin } from 'lucide-react-native';
import GradientScrim from '../../../components/GradientScrim';
import { useTheme } from '../../../hooks/useTheme';
import { TYPE } from '../../../theme/typography';
import { PAD, T, TITLE_SCALE } from '../../home/components/sections/layout';

const HERO_H = 380;

/** Top of a fact's page: full-bleed photo, category and "fact n of 5", headline, place. */
export default function FactHero({ fact, index, total }) {
  const { colors } = useTheme();
  const f = colors.feature;
  return (
    <View style={[styles.hero, { backgroundColor: f.placeholder }]}>
      {fact.image ? (
        <Image
          source={fact.image}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
        />
      ) : null}
      <GradientScrim
        stops={[
          [0, 'rgba(10, 6, 18, 0.35)'],
          [0.3, 'transparent'],
          [0.55, 'transparent'],
          [1, f.scrim],
        ]}
      />
      <View style={styles.heroText}>
        <View style={styles.pills}>
          <View style={[styles.pill, { backgroundColor: colors.accent }]}>
            <Text style={[T.tag, { color: f.text }]}>{fact.category?.toUpperCase()}</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: f.onPhoto }]}>
            <Text style={[T.tag, { color: f.text }]}>{`FACT ${index + 1} OF ${total}`}</Text>
          </View>
        </View>
        <Text
          style={[TYPE.section, styles.title, { color: f.text }]}
          maxFontSizeMultiplier={TITLE_SCALE}
          accessibilityRole="header"
        >
          {fact.title}
        </Text>
        <View style={styles.placeRow}>
          <MapPin size={14} color={f.muted} />
          <Text style={[T.meta, { color: f.muted }]}>{`${fact.place}, ${fact.where}`}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: HERO_H, justifyContent: 'flex-end' },
  heroText: { padding: PAD, paddingBottom: 22 },
  pills: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  pill: { paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center' },
  title: { fontSize: 26, lineHeight: 31 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
});
