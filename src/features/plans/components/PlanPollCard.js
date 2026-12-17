import React, { useState } from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import { Vote, Check } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { startPlanPoll, votePlanPoll } from '../../../api/plans';
import { endsIn, MAX_SCALE } from './myPlans/stages';

const errText = (e) => e?.response?.data?.message || 'Please try again.';

/**
 * The plan's vote: open (tap to vote or change, % after you vote) or the
 * last closed one with its winner. Owners with 2+ shortlisted trips and no
 * vote running get "Start a vote" (top 4 trips by likes, 24 or 48 hours).
 */
export default function PlanPollCard({ plan, items, onChanged }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const poll = plan.poll;
  const open = poll?.status === 'open';
  const canStart = plan.isOwner && plan.status === 'planning' && !open && items.length >= 2;

  const start = () => {
    const pick = items.slice(0, 4);
    const go = (hours) => {
      setBusy(true);
      startPlanPoll(
        plan._id,
        pick.map((i) => i._id),
        hours
      )
        .then(onChanged, (e) => Alert.alert('Couldn’t start the vote', errText(e)))
        .finally(() => setBusy(false));
    };
    Alert.alert(
      'Start a vote?',
      `Your crew picks between: ${pick.map((i) => i.trip?.title).join(', ')}. The winner becomes the plan’s trip.`,
      [
        { text: '24 hours', onPress: () => go(24) },
        { text: '48 hours', onPress: () => go(48) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const vote = (optionId) => {
    if (busy || poll.myVote === optionId) return;
    setBusy(true);
    votePlanPoll(plan._id, poll.id, optionId)
      .then(onChanged, (e) => Alert.alert('Vote didn’t go through', errText(e)))
      .finally(() => setBusy(false));
  };

  if (!open && !canStart) return null;
  if (!open) {
    return (
      <PressableScale
        onPress={start}
        disabled={busy}
        scaleTo={0.97}
        style={[styles.start, { borderColor: colors.plans.bannerBorder }]}
        accessibilityRole="button"
        accessibilityLabel="Start a vote between your top shortlisted trips"
      >
        <Vote size={18} color={colors.accent} />
        <Text
          style={[styles.startText, { color: colors.heading }]}
          maxFontSizeMultiplier={MAX_SCALE}
        >
          Start a vote
        </Text>
      </PressableScale>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.plans.bannerBg, borderColor: colors.plans.bannerBorder },
      ]}
    >
      <Text
        style={[styles.kicker, { color: colors.plans.pillText }]}
        maxFontSizeMultiplier={MAX_SCALE}
      >
        {`Vote · ${endsIn(poll.endsAt)} · ${poll.voteCount}/${plan.members.length} voted`}
      </Text>
      <Text style={[styles.question, { color: colors.heading }]} maxFontSizeMultiplier={MAX_SCALE}>
        {poll.question}
      </Text>
      {poll.options.map((o) => {
        const mine = poll.myVote === o.id;
        return (
          <PressableScale
            key={o.id}
            onPress={() => vote(o.id)}
            scaleTo={0.98}
            style={[
              styles.option,
              {
                borderColor: mine ? colors.accent : colors.home.chipBorder,
                backgroundColor: mine ? colors.accentSoft : colors.home.chipBg,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: mine }}
            accessibilityLabel={
              o.pct != null
                ? `${o.label}, ${o.pct} percent${mine ? ', your vote' : ''}`
                : `Vote ${o.label}`
            }
          >
            {o.pct != null ? (
              <View
                style={[styles.bar, { width: `${o.pct}%`, backgroundColor: colors.accentFill }]}
              />
            ) : null}
            <Text
              style={[styles.optionText, { color: colors.heading }]}
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_SCALE}
            >
              {o.label}
            </Text>
            {mine ? <Check size={16} color={colors.accent} /> : null}
            {o.pct != null ? (
              <Text
                style={[styles.pct, { color: colors.textMuted }]}
                maxFontSizeMultiplier={MAX_SCALE}
              >
                {`${o.pct}%`}
              </Text>
            ) : null}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    minHeight: 46,
    marginTop: 16,
  },
  startText: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, marginTop: 16 },
  kicker: { ...FONTS.semibold, fontSize: 12, lineHeight: 16 },
  question: { ...FONTS.heading, fontSize: 17, lineHeight: 22, marginTop: 6, marginBottom: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 46,
    paddingHorizontal: 14,
    marginTop: 8,
    overflow: 'hidden',
  },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  optionText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, flex: 1 },
  pct: { ...FONTS.semibold, fontSize: 13 },
});
