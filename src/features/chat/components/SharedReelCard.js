import React from 'react';
import { View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Play, VideoOff } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { categoryKey } from '../../reels/components/ReelBackground';
import { prefetchReel } from '../../reels/reelPrefetch';

const CARD_WIDTH = 200;
const THUMB_HEIGHT = 270; // portrait, like the tape itself

/**
 * A tape someone shared into the chat, drawn as a preview card:
 *
 *   ┌───────────────┐
 *   │ (◯) Ravi      │  ← who made the tape
 *   │   thumbnail ▶ │
 *   │ Waterfall…    │  ← caption, then 📍 location
 *   └───────────────┘
 *
 * Tap → opens the tape. `card` is null when the tape was deleted since it
 * was shared: then a small "Tape unavailable" box shows instead.
 */
export default function SharedReelCard({ card, onOpen, onLongPress }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  if (!card) {
    return (
      <Pressable onLongPress={onLongPress} delayLongPress={350} style={[styles.card, styles.gone]}>
        <VideoOff size={20} color={colors.textMuted} />
        <Text style={styles.goneText}>Tape unavailable</Text>
      </Pressable>
    );
  }

  const tone = colors.reelTone[categoryKey(card.imageType)] || colors.reelTone.default;
  const thumb = absoluteMediaUrl(card.thumbnailUrl);

  return (
    <TouchableOpacity
      style={styles.card}
      // Finger down = start the video already (~100 ms before the tap
      // completes). Does nothing if it's already prefetched.
      onPressIn={() => prefetchReel(card)}
      onPress={() => onOpen(card)}
      onLongPress={onLongPress}
      delayLongPress={350}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Open tape${card.location ? ` from ${card.location}` : ''}`}
    >
      {card.creator ? (
        <View style={styles.creatorRow}>
          <Avatar uri={card.creator.avatar} size={24} />
          <Text style={styles.creatorName} numberOfLines={1}>
            {card.creator.name}
          </Text>
        </View>
      ) : null}

      <View style={[styles.thumb, { backgroundColor: tone }]}>
        {thumb ? (
          <Image
            transition={200}
            source={thumb}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : null}
        <View style={styles.playBadge}>
          <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
        </View>
      </View>

      {card.caption || card.location ? (
        <View style={styles.footer}>
          {card.caption ? (
            <Text style={styles.caption} numberOfLines={2}>
              {card.caption}
            </Text>
          ) : null}
          {card.location ? (
            <Text style={styles.location} numberOfLines={1}>
              📍 {card.location}
            </Text>
          ) : null}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    card: {
      width: CARD_WIDTH,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: colors.mode === 'dark' ? '#2C2C2E' : '#F2F2F7',
    },
    creatorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      paddingHorizontal: SPACING.sm + 2,
      paddingVertical: SPACING.sm,
    },
    creatorName: { flex: 1, ...FONTS.semibold, fontSize: 13, color: colors.ink },
    thumb: {
      width: CARD_WIDTH,
      height: THUMB_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    playBadge: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.45)',
    },
    footer: { paddingHorizontal: SPACING.sm + 2, paddingVertical: SPACING.sm, gap: 2 },
    caption: { ...FONTS.body, fontSize: 13, lineHeight: 18, color: colors.ink },
    location: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
    gone: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      padding: SPACING.md - 4,
    },
    goneText: { ...FONTS.body, fontSize: 14, color: colors.textMuted },
  });
}
