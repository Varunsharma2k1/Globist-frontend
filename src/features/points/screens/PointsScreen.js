import React from 'react';
import { View, Text, FlatList, RefreshControl, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles, Film, Users, MapPin, RotateCw } from 'lucide-react-native';
import Header from '../../../components/Header';
import Card from '../../../components/Card';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, LAYOUT, RADIUS } from '../../../theme';
import { usePoints } from '../hooks/usePoints';

const pts = (n) => `${Number(n || 0).toLocaleString('en-IN')} pts`;
const day = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        timeZone: 'Asia/Kolkata',
      })
    : '';

const TITLES = {
  tape: 'Tape from your trip',
  referral: 'Someone travelled through your tape',
  redeem: 'Used on a booking',
  adjust: 'Added by TripTape',
};
const VOID_REASONS = {
  cap: 'monthly limit reached',
  booking_cancelled: 'booking cancelled',
  tape_deleted: 'tape deleted',
};

/** One history line: what it was, and where it stands. */
function statusLine(e) {
  if (e.status === 'available')
    return e.type === 'adjust' && e.reason === 'wallet_migration'
      ? 'Moved from your old wallet'
      : 'Unlocked';
  if (e.status === 'void')
    return `Doesn’t count · ${VOID_REASONS[e.reason] || e.reason || 'removed'}`;
  if (e.needsApproval) return 'Waiting for a quick check (no check-in on the trip)';
  return `Unlocks ${day(e.unlocksAt)}`;
}

/**
 * Points: balance, what's still pending, and history. Points are not money:
 * no ₹, no cash-out. Spending them is coming later.
 */
export default function PointsScreen({ navigation }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const p = usePoints();
  const d = p.data;

  const head = (
    <View style={styles.head}>
      <View style={styles.balanceCard}>
        <Sparkles size={22} color={colors.inkContrast} />
        <Text style={styles.balanceLabel}>Your points</Text>
        <Text style={styles.balance}>{d ? pts(d.available) : '—'}</Text>
        {d?.pending ? (
          <Text style={styles.pending}>
            + {pts(d.pending)} pending{d.nextUnlock ? ` · next unlocks ${day(d.nextUnlock)}` : ''}
          </Text>
        ) : null}
      </View>
      <Text style={styles.soon}>Redeem on a future trip: coming soon.</Text>

      <Card>
        <Text style={styles.cardTitle}>How you earn</Text>
        {[
          [MapPin, 'Check in on your trip day (My Trips) so your points unlock on their own.'],
          [Film, 'Post a tape after your trip, tagged to it. One per person on the booking.'],
          [Users, 'Someone books and completes a trip through your tape.'],
        ].map(([Icon, text]) => (
          <View key={text} style={styles.rule}>
            <Icon size={16} color={colors.textMuted} />
            <Text style={styles.ruleText}>{text}</Text>
          </View>
        ))}
        <Text style={styles.small}>Points unlock 7 days after the trip ends.</Text>
      </Card>
      <Text style={[typography.h3, styles.section]}>History</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Header title="Points" onBack={() => navigation.goBack()} />
      <FlatList
        data={p.items}
        keyExtractor={(e) => String(e._id)}
        ListHeaderComponent={head}
        renderItem={({ item: e }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{TITLES[e.type] || 'Points'}</Text>
              <Text style={styles.rowSub}>
                {day(e.createdAt)} · {statusLine(e)}
              </Text>
            </View>
            <Text
              style={[
                styles.amount,
                e.status === 'void' && styles.struck,
                { color: e.status === 'available' ? colors.success : colors.textMuted },
              ]}
            >
              {e.points > 0 ? '+' : ''}
              {pts(e.points)}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          p.error ? (
            <Pressable onPress={p.retry} style={styles.empty} accessibilityRole="button">
              <RotateCw size={18} color={colors.textMuted} />
              <Text style={styles.emptyText}>Couldn’t load your points. Tap to retry</Text>
            </Pressable>
          ) : d ? (
            <Text style={styles.emptyText}>Nothing yet. Your first trip’s tape starts it off.</Text>
          ) : null
        }
        onEndReached={p.loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={p.refreshing} onRefresh={p.refresh} />}
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
      />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    head: { gap: SPACING.md, marginBottom: SPACING.sm },
    balanceCard: {
      backgroundColor: colors.ink,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
      gap: 4,
    },
    balanceLabel: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.inkContrast,
      opacity: 0.8,
      marginTop: SPACING.xs,
    },
    balance: { ...FONTS.heading, fontSize: 30, lineHeight: 36, color: colors.inkContrast },
    pending: { ...FONTS.semibold, fontSize: 13, color: colors.inkContrast, opacity: 0.8 },
    soon: { ...FONTS.body, fontSize: 13, color: colors.textMuted, textAlign: 'center' },
    cardTitle: { ...FONTS.heading, fontSize: 15, color: colors.ink, marginBottom: SPACING.sm },
    rule: {
      flexDirection: 'row',
      gap: SPACING.sm,
      marginBottom: SPACING.sm,
      alignItems: 'flex-start',
    },
    ruleText: { flex: 1, ...FONTS.body, fontSize: 14, lineHeight: 20, color: colors.text },
    small: { ...FONTS.body, fontSize: 12, color: colors.textMuted },
    section: { marginTop: SPACING.sm },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      paddingVertical: SPACING.sm + 2,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    rowTitle: { ...FONTS.semibold, fontSize: 14, color: colors.ink },
    rowSub: { ...FONTS.body, fontSize: 12, color: colors.textMuted, marginTop: 2 },
    amount: { ...FONTS.bold, fontSize: 14 },
    struck: { textDecorationLine: 'line-through' },
    empty: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.xl },
    emptyText: {
      ...FONTS.body,
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: SPACING.lg,
    },
  });
}
