import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ChevronLeft, Share2, MapPin } from 'lucide-react-native';
import GradientScrim from '../../../components/GradientScrim';
import { useTheme } from '../../../hooks/useTheme';
import { useTopInset } from '../../../hooks/useTopInset';
import { TYPE } from '../../../theme/typography';
import { PAD, T, TITLE_SCALE } from '../../home/components/sections/layout';
import { LiveDot } from '../../home/components/sections/motion';

const HERO_H = 360;

/**
 * Top of an item's page: full-bleed photo, kind + when ("EVENT · DEC – JAN"),
 * title and "Place, State", with back and share over the photo.
 */
export default function HappeningHero({ photo, tag, live, title, where, onBack, onShare }) {
  const { colors } = useTheme();
  const top = useTopInset();
  const f = colors.feature;
  return (
    <View style={[styles.hero, { backgroundColor: f.placeholder }]}>
      {photo ? (
        <Image
          source={photo}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={200}
        />
      ) : null}
      <GradientScrim
        stops={[
          [0, 'rgba(10, 6, 18, 0.35)'],
          [0.3, 'transparent'],
          [0.5, 'transparent'],
          [1, f.scrim],
        ]}
      />
      <View style={[styles.topBar, { top: top + 8 }]} pointerEvents="box-none">
        <Circle onPress={onBack} label="Back">
          <ChevronLeft size={22} color={f.text} strokeWidth={2.4} />
        </Circle>
        {onShare ? (
          <Circle onPress={onShare} label="Share">
            <Share2 size={18} color={f.text} strokeWidth={2.2} />
          </Circle>
        ) : null}
      </View>
      <View style={styles.text}>
        {tag ? (
          <View style={[styles.pill, { backgroundColor: f.onPhoto }]}>
            {live ? <LiveDot color={f.live} size={6} /> : null}
            <Text style={[T.tag, { color: f.text }]}>{tag}</Text>
          </View>
        ) : null}
        <Text
          style={[TYPE.section, styles.title, { color: f.text }]}
          maxFontSizeMultiplier={TITLE_SCALE}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {where ? (
          <View style={styles.placeRow}>
            <MapPin size={14} color={f.muted} />
            <Text style={[T.meta, { color: f.muted }]}>{where}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Circle({ children, onPress, label }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.circle}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { height: HERO_H, justifyContent: 'flex-end' },
  topBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(12, 10, 20, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { padding: PAD, paddingBottom: 22 },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 24,
    borderRadius: 12,
    marginBottom: 10,
  },
  title: { fontSize: 26, lineHeight: 31 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
});
