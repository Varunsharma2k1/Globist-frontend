import React from 'react';
import { View, Text, ScrollView, Pressable, Share, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ChevronLeft, Share2, Play, ArrowRight } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { useTopInset } from '../../../hooks/useTopInset';
import { FONTS } from '../../../theme';
import { PAD, T } from '../../home/components/sections/layout';
import FactCard from '../components/FactCard';
import FactHero from '../components/FactHero';

/**
 * The full story behind a "Did you know?" fact: photo, headline, quick
 * facts, the story, then the place's tapes, its state's hub and the rest of
 * today's facts. Params: { facts, index } (today's list and which one).
 */
export default function FactDetailScreen({ navigation, route }) {
  const { colors } = useTheme();
  const top = useTopInset();
  const facts = route.params?.facts ?? [];
  const index = route.params?.index ?? 0;
  const fact = facts[index];
  if (!fact) return null;
  const f = colors.feature;
  const others = facts.map((o, i) => ({ o, i })).filter(({ i }) => i !== index);

  const share = () =>
    Share.share({
      message: `Did you know? ${fact.title} (${fact.place}). Found on TripTape.`,
    }).catch(() => {});
  // No per-place tape list exists yet, so this opens the state's tapes.
  const openTapes = () =>
    navigation.navigate('RegionSection', {
      regionKey: fact.regionKey,
      section: 'tapes',
      title: `Tapes near ${fact.place}`,
    });
  const openRegion = () =>
    navigation.navigate('RegionHub', { regionKey: fact.regionKey, name: fact.where });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View>
          <FactHero fact={fact} index={index} total={facts.length} />
          <View style={[styles.topBar, { top: top + 8 }]} pointerEvents="box-none">
            <Circle onPress={() => navigation.goBack()} label="Back">
              <ChevronLeft size={22} color={f.text} strokeWidth={2.4} />
            </Circle>
            <Circle onPress={share} label="Share">
              <Share2 size={18} color={f.text} strokeWidth={2.2} />
            </Circle>
          </View>
        </View>

        <View style={styles.content}>
          {fact.quick?.length ? (
            <View style={[styles.quick, { backgroundColor: colors.surfaceMuted }]}>
              {fact.quick.map((q, i) => (
                <View
                  key={q.label}
                  style={[
                    styles.quickCell,
                    i > 0 && [styles.quickLine, { borderLeftColor: colors.divider }],
                  ]}
                >
                  <Text style={[styles.quickValue, { color: colors.heading }]}>{q.value}</Text>
                  <Text style={[T.tileSub, { color: colors.textMuted }]}>{q.label}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {(fact.story ?? []).map((p, i) => (
            <Text key={i} style={[styles.para, { color: colors.text }, i === 0 && styles.lead]}>
              {p}
            </Text>
          ))}

          <PressableScale
            onPress={openTapes}
            scaleTo={0.98}
            style={[styles.tapesCard, { backgroundColor: f.card }]}
            accessibilityRole="button"
            accessibilityLabel={`See ${fact.place} in tapes`}
          >
            <View style={[styles.tapesThumb, { backgroundColor: f.placeholder }]}>
              {fact.image ? (
                <Image source={fact.image} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : null}
            </View>
            <View style={styles.flex}>
              <Text style={[T.tileTitle, { color: f.text }]}>{`See ${fact.place} in tapes`}</Text>
              <Text style={[T.tileSub, { color: f.muted }]}>Short videos from travellers</Text>
            </View>
            <View style={[styles.play, { backgroundColor: f.button }]}>
              <Play size={16} color={f.buttonText} fill={f.buttonText} />
            </View>
          </PressableScale>

          <Pressable
            onPress={openRegion}
            style={[styles.secondary, { borderColor: colors.divider }]}
            accessibilityRole="button"
          >
            <Text style={[T.button, { color: colors.ink }]}>{`Explore ${fact.where}`}</Text>
            <ArrowRight size={16} color={colors.ink} />
          </Pressable>
        </View>

        {others.length ? (
          <View style={styles.more}>
            <Text style={[T.tag, styles.moreTitle, { color: colors.accent }]}>
              MORE FACTS TODAY
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.moreRow}
            >
              {others.map(({ o, i }) => (
                <FactCard
                  key={o.id}
                  fact={o}
                  index={i}
                  total={facts.length}
                  onPress={() => navigation.push('FactDetail', { facts, index: i })}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>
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
  flex: { flex: 1 },
  scroll: { paddingBottom: 40 },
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
  content: { paddingHorizontal: PAD, paddingTop: 20 },
  quick: { flexDirection: 'row', borderRadius: 16, paddingVertical: 12, marginBottom: 20 },
  quickCell: { flex: 1, alignItems: 'center', gap: 2 },
  quickLine: { borderLeftWidth: StyleSheet.hairlineWidth },
  quickValue: { ...FONTS.display, fontSize: 16, lineHeight: 21 },
  para: { ...FONTS.body, fontSize: 15.5, lineHeight: 24, marginBottom: 14 },
  lead: { ...FONTS.semibold, fontSize: 17, lineHeight: 25 },
  tapesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    padding: 10,
    marginTop: 8,
  },
  tapesThumb: { width: 56, height: 72, borderRadius: 12, overflow: 'hidden' },
  play: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  secondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 12,
  },
  more: { marginTop: 28 },
  moreTitle: { paddingHorizontal: PAD, marginBottom: 10 },
  moreRow: { paddingHorizontal: PAD, gap: 10, paddingBottom: 10 },
});
