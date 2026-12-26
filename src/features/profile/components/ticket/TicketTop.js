import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Star } from 'lucide-react-native';
import VerifiedBadge from '../../../../components/VerifiedBadge';
import { useTheme } from '../../../../hooks/useTheme';
import { SPACING, RADIUS } from '../../../../theme';
import { T, PHOTO, TITLE_SCALE } from './styles';

/** Photo, "OPERATOR · STATE", title, then a status pill or the user's rating. */
export default function TicketTop({ ticket, pal, onRate }) {
  const { colors } = useTheme();
  const t = colors.ticket;
  const where = [ticket.operator, ticket.state].filter(Boolean).join(' · ').toUpperCase();
  return (
    <View style={styles.row}>
      <Image
        transition={200}
        source={ticket.cover ? { uri: ticket.cover } : null}
        style={[styles.photo, { backgroundColor: t.edge }]}
        contentFit="cover"
        cachePolicy="memory-disk"
        recyclingKey={ticket.key}
      />
      <View style={styles.copy}>
        <View style={styles.opRow}>
          <Text style={[T.label, styles.op, { color: pal.muted }]} numberOfLines={1}>
            {where}
          </Text>
          {ticket.verified ? <VerifiedBadge size={12} /> : null}
        </View>
        <Text
          style={[T.title, { color: pal.text }]}
          numberOfLines={2}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {ticket.title}
        </Text>
        {ticket.kind === 'upcoming' ? (
          <View style={[styles.pill, { backgroundColor: t.pill }]}>
            <Text style={[T.pill, { color: ticket.paymentDue ? t.warning : t.pillText }]}>
              {ticket.companion
                ? `UPCOMING · WITH ${ticket.ownerName.toUpperCase()}`
                : ticket.paymentDue
                  ? 'UPCOMING · PAYMENT DUE'
                  : ticket.balanceDue
                    ? 'UPCOMING · BALANCE DUE'
                    : 'UPCOMING · PAID'}
            </Text>
          </View>
        ) : onRate || ticket.rating ? (
          <Pressable
            onPress={onRate}
            disabled={!onRate}
            hitSlop={SPACING.sm}
            style={styles.stars}
            accessibilityRole="button"
            accessibilityLabel={
              ticket.rating
                ? `You rated ${ticket.rating.stars} of 5. Edit rating`
                : 'Rate this trip'
            }
          >
            {ticket.rating
              ? [1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    size={12}
                    color={n <= ticket.rating.stars ? t.star : t.starEmpty}
                    fill={n <= ticket.rating.stars ? t.star : t.starEmpty}
                  />
                ))
              : null}
            <Text style={[T.link, styles.edit, { color: t.accent }]}>
              {ticket.rating ? 'Edit' : 'Rate this trip'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: SPACING.sm + SPACING.xs,
    padding: SPACING.md - 2,
    paddingBottom: SPACING.sm + SPACING.xs,
  },
  photo: { width: PHOTO, height: PHOTO, borderRadius: RADIUS.md },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  opRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  op: { flexShrink: 1 },
  pill: {
    alignSelf: 'flex-start',
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: SPACING.xs,
    alignSelf: 'flex-start',
  },
  edit: { marginLeft: SPACING.xs + 2 },
});
