import React, { memo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { BedDouble, Check, Video, ArrowRight } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, RADIUS, SPACING } from '../../../theme';
import { rewardLabel } from '../../wallet/utils/rewards';
import Stamp from '../../profile/components/ticket/Stamp';
import { ticketPalette } from '../../profile/components/ticket/styles';

const PHOTO = 64; // square thumbnail beside the name
const SCALE = 1.3; // cap on large-text growth for the big dates

/**
 * A hostel/stay booking as a hotel-style reservation card (trips keep the
 * boarding pass): square photo beside the name, host · place and status; check-in and
 * check-out blocks with times, then room + total and one action or stamp.
 * Same warm paper as the trip passes. Tapping opens the booking.
 */
function StayTicket({ ticket, onOpen, onPostTape }) {
  const { colors } = useTheme();
  const t = colors.ticket;
  const cancelled = ticket.kind === 'cancelled';
  // Upcoming: fresh paper; completed and cancelled: the greyer "used" paper.
  const pal = ticketPalette(ticket.kind === 'upcoming' ? 'upcoming' : 'used', colors);
  const pill = cancelled
    ? { bg: t.stampCancel, fg: '#FFFFFF' }
    : ticket.warn
      ? { bg: t.pillWarning, fg: t.ink }
      : { bg: t.pill, fg: t.pillText };

  return (
    <PressableScale
      scaleTo={0.98}
      onPress={() => onOpen(ticket)}
      accessibilityRole="button"
      accessibilityLabel={ticket.a11y}
    >
      <View
        style={[
          styles.card,
          pal.shadow,
          { backgroundColor: pal.bg, borderColor: pal.border, borderWidth: pal.borderWidth },
          cancelled && styles.dim,
        ]}
      >
        <View style={styles.body}>
          <View style={styles.head}>
            <View style={[styles.photo, { backgroundColor: t.edge }]}>
              {ticket.cover ? (
                <Image
                  source={{ uri: ticket.cover }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={200}
                  cachePolicy="memory-disk"
                  recyclingKey={ticket.key}
                />
              ) : (
                <BedDouble size={24} color={t.inkMuted} />
              )}
            </View>
            <View style={styles.flex}>
              <Text
                style={[styles.title, { color: pal.text }, cancelled && styles.strike]}
                numberOfLines={2}
                maxFontSizeMultiplier={SCALE}
              >
                {ticket.title}
              </Text>
              {ticket.where ? (
                <Text style={[styles.sub, { color: pal.muted }]} numberOfLines={1}>
                  {ticket.where}
                </Text>
              ) : null}
              <View style={[styles.pill, { backgroundColor: pill.bg }]}>
                <Text style={[styles.pillText, { color: pill.fg }]}>
                  {ticket.status.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.dates, { borderColor: pal.dash }]}>
            <DateBlock label="CHECK-IN" d={ticket.checkIn} pal={pal} />
            <View style={styles.mid}>
              <ArrowRight size={16} color={pal.muted} />
              {ticket.nights ? (
                <Text style={[styles.nights, { color: pal.muted }]}>{ticket.nights}</Text>
              ) : null}
            </View>
            <DateBlock label="CHECK-OUT" d={ticket.checkOut} pal={pal} end />
          </View>

          <View style={styles.foot}>
            <View style={styles.flex}>
              <Text style={[styles.room, { color: pal.text }]} numberOfLines={1}>
                {ticket.room}
              </Text>
              <Text style={[styles.sub, { color: pal.muted }]} numberOfLines={1}>
                {cancelled && ticket.refund ? ticket.refund : ticket.total}
              </Text>
            </View>
            <Action ticket={ticket} onPostTape={onPostTape} />
          </View>
        </View>
      </View>
    </PressableScale>
  );
}

function DateBlock({ label, d, pal, end }) {
  return (
    <View style={[styles.block, end && styles.blockEnd]}>
      <Text style={[styles.label, { color: pal.muted }]}>{label}</Text>
      <Text style={[styles.date, { color: pal.text }]} maxFontSizeMultiplier={SCALE}>
        {d.date}
      </Text>
      <Text style={[styles.time, { color: pal.muted }]} numberOfLines={1}>
        {[d.day, d.time].filter(Boolean).join(' · ')}
      </Text>
    </View>
  );
}

/** Right of the footer: countdown, tape button / posted, or a stamp. */
function Action({ ticket, onPostTape }) {
  const { colors } = useTheme();
  const t = colors.ticket;
  if (ticket.kind === 'cancelled')
    return (
      <Stamp label={ticket.status === 'Expired' ? 'EXPIRED' : 'CANCELLED'} color={t.stampCancel} />
    );
  if (ticket.kind === 'upcoming')
    return ticket.countdown ? (
      <View style={[styles.chip, { backgroundColor: t.pill }]}>
        <Text style={[styles.chipText, { color: t.pillText }]}>{ticket.countdown}</Text>
      </View>
    ) : null;
  if (ticket.canTape && onPostTape)
    return (
      <Pressable
        onPress={() => onPostTape(ticket)}
        hitSlop={SPACING.sm}
        accessibilityRole="button"
        accessibilityLabel={`Post a tape for ${ticket.title}`}
        style={[styles.chip, styles.row, { backgroundColor: t.pill }]}
      >
        <Video size={14} color={t.cream} />
        <Text style={[styles.chipText, { color: t.cream }]}>
          {`Post tape & earn ${rewardLabel(ticket.reward)}`}
        </Text>
      </Pressable>
    );
  if (ticket.tapePosted)
    return (
      <View style={styles.row}>
        <Check size={14} color={t.stampDone} strokeWidth={3} />
        <Text style={[styles.chipText, { color: t.stampDone }]}>Tape posted</Text>
      </View>
    );
  return <Stamp label="COMPLETED" color={t.stampDone} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, overflow: 'hidden' },
  dim: { opacity: 0.85 },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    alignSelf: 'flex-start',
    marginTop: SPACING.xs + 2,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  pillText: { ...FONTS.semibold, fontSize: 10, letterSpacing: 0.6 },
  body: { padding: SPACING.md - 2 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm + 4 },
  title: { ...FONTS.heading, fontSize: 17, lineHeight: 22 },
  strike: { textDecorationLine: 'line-through' },
  sub: { ...FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 1 },
  dates: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm + 2,
    paddingVertical: SPACING.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  block: { flex: 1 },
  blockEnd: { alignItems: 'flex-end' },
  label: { ...FONTS.semibold, fontSize: 10, letterSpacing: 0.8 },
  date: { ...FONTS.heading, fontSize: 20, lineHeight: 25, marginTop: 2 },
  time: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  mid: { alignItems: 'center', gap: 2, paddingHorizontal: SPACING.sm },
  nights: { ...FONTS.semibold, fontSize: 11 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.sm + 2 },
  flex: { flex: 1, minWidth: 0 },
  room: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
  chip: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.pill,
  },
  chipText: { ...FONTS.semibold, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs + 2 },
});

export default memo(StayTicket);
