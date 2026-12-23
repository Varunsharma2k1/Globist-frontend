import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Clapperboard, BadgeCheck } from 'lucide-react-native';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { stayTapeParams } from '../../../api/stays';
import { rewardLabel } from '../../wallet/utils/rewards';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/**
 * "Post tape & earn" for a stay booking (Your stay screen), like a finished
 * trip's. Before checkout it says what's coming; after checkout it opens Post
 * Reel tied to this booking; once posted it says where the tape shows.
 * Nothing for a cancelled stay.
 */
export default function StayTapePrompt({ b, navigation }) {
  const { colors } = useTheme();
  const tape = b.tape;
  if (!tape || b.status === 'cancelled' || b.status === 'pending') return null;
  if (tape.used && !tape.posted) return null; // its tape was deleted: the reward was earned once
  const reward = rewardLabel(tape.reward);

  if (tape.posted) {
    return (
      <View style={[styles.card, { backgroundColor: colors.successBg }]}>
        <BadgeCheck size={20} color={colors.success} />
        <View style={styles.copy}>
          <Text style={[styles.title, { color: colors.ink }]}>Tape posted</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            It shows on this stay’s page and on the host’s profile.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles.column, { backgroundColor: colors.surfaceMuted }]}>
      <View style={styles.row}>
        <Clapperboard size={20} color={colors.ink} />
        <View style={styles.copy}>
          <Text style={[styles.title, { color: colors.ink }]}>
            {tape.open ? `Post a tape & earn ${reward}` : `After checkout, earn ${reward}`}
          </Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            {tape.open
              ? 'Share a short video from your stay. It shows on the stay’s page and the host’s profile.'
              : 'Post a tape from your stay once you check out, and the reward goes to your wallet.'}
          </Text>
        </View>
      </View>
      {tape.open ? (
        <Button
          title={`Post tape & earn ${reward}`}
          onPress={() => navigation.navigate('PostReel', stayTapeParams(b))}
          style={{ marginTop: SPACING.sm + 2 }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
  },
  column: { flexDirection: 'column', alignItems: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  copy: { flex: 1 },
  title: { ...FONTS.heading, fontSize: 15, lineHeight: 20 },
  sub: { ...FONTS.body, fontSize: 12, lineHeight: 17, marginTop: 2 },
});
