import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { BedDouble, Map, CircleSlash } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import VerifiedBadge from '../../../components/VerifiedBadge';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';

const CARD_WIDTH = 240;
const PHOTO_HEIGHT = 150;
const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * A trip or a stay shared into the chat:
 *
 *   ┌──────────────────────┐
 *   │       photo          │
 *   │ TRIP · 7 days        │  ← what it is
 *   │ Spiti Circuit        │
 *   │ Kaza                 │
 *   │ ₹18,999 / person     │
 *   │ Peak Trips ✓         │  ← who runs it
 *   └──────────────────────┘
 *
 * Tap → the trip / stay page. `card` is null once it's no longer public
 * (paused, taken down): a small "no longer available" box shows instead.
 * @param {{ kind: 'trip'|'stay', card: object|null, onOpen: Function }} props
 */
export default function SharedListingCard({ kind, card, onOpen, onLongPress }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const isTrip = kind === 'trip';
  const Icon = isTrip ? Map : BedDouble;

  if (!card) {
    return (
      <Pressable onLongPress={onLongPress} delayLongPress={350} style={[styles.card, styles.gone]}>
        <CircleSlash size={18} color={colors.textMuted} />
        <Text style={styles.goneText}>
          {isTrip ? 'Trip no longer available' : 'Stay no longer available'}
        </Text>
      </Pressable>
    );
  }

  const photo = absoluteMediaUrl(card.photo);
  const business = isTrip ? card.agency : card.host;
  const title = isTrip ? card.title : card.name;
  const label = isTrip
    ? `Trip${card.days ? ` · ${card.days} ${card.days === 1 ? 'day' : 'days'}` : ''}`
    : `Stay${card.kind ? ` · ${card.kind}` : ''}`;
  const price = card.price
    ? isTrip
      ? `${rupees(card.price)} / person`
      : `from ${rupees(card.price)} / night`
    : null;

  return (
    <PressableScale
      onPress={() => onOpen(kind, card)}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`Open ${isTrip ? 'trip' : 'stay'} ${title}`}
    >
      <View style={styles.photo}>
        {photo ? (
          <Image
            source={photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <Icon size={28} color={colors.textMuted} />
        )}
      </View>
      <View style={styles.body}>
        <View style={styles.labelRow}>
          <Icon size={12} color={colors.textMuted} />
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {card.location ? (
          <Text style={styles.muted} numberOfLines={1}>
            {card.location}
          </Text>
        ) : null}
        {price ? <Text style={styles.price}>{price}</Text> : null}
        {business?.name ? (
          <View style={styles.businessRow}>
            <Text style={styles.muted} numberOfLines={1}>
              {business.name}
            </Text>
            {business.isVerified ? <VerifiedBadge size={13} /> : null}
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

function getStyles(colors) {
  const surface = colors.mode === 'dark' ? '#2C2C2E' : '#F2F2F7';
  return StyleSheet.create({
    card: { width: CARD_WIDTH, borderRadius: 16, overflow: 'hidden', backgroundColor: surface },
    photo: {
      width: CARD_WIDTH,
      height: PHOTO_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.mode === 'dark' ? '#3A3A3C' : '#E5E5EA',
    },
    body: { paddingHorizontal: SPACING.sm + 4, paddingVertical: SPACING.sm + 2, gap: 2 },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    label: {
      ...FONTS.semibold,
      fontSize: 11,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20, color: colors.ink },
    muted: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted, flexShrink: 1 },
    price: { ...FONTS.semibold, fontSize: 13, lineHeight: 18, color: colors.ink, marginTop: 2 },
    businessRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    gone: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md - 4 },
    goneText: { ...FONTS.body, fontSize: 14, color: colors.textMuted },
  });
}
