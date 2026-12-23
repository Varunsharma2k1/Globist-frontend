import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Check, Clock, AlertTriangle } from 'lucide-react-native';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { inr } from '../utils/stayForm';
import { stepLabel, stepWhen, wasUnpaid } from '../utils/stayPolicy';

const when = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';

/**
 * "Cancellation & refund" on the booking screen.
 * - Upcoming: the policy as dated steps ("Cancel by Fri 2 Jan → Full refund")
 *   and the Cancel button (opens CancelStaySheet with the exact amount).
 * - Cancelled: the refund tracker, Cancelled → Refund started → Refunded.
 * Nothing once check-in day has come (cancelling has closed).
 */
export default function StayCancellationCard({ b, styles, onCancel }) {
  const { colors } = useTheme();
  const c = b.cancellation;

  if (b.status === 'cancelled') return <RefundTracker b={b} styles={styles} colors={colors} />;
  if (!c?.canCancel) return null;

  return (
    <View style={styles.sheet}>
      <Text style={styles.sectionLabel}>CANCELLATION POLICY</Text>
      <Text style={styles.strong}>{c.label}</Text>
      <Text style={styles.muted}>{c.summary}</Text>
      <View style={local.steps}>
        {c.schedule.map((s) => (
          <View key={s.until} style={local.step}>
            <Text style={[local.stepWhen, { color: colors.text }]}>{stepWhen(s.until)}</Text>
            <Text
              style={[
                local.stepWhat,
                {
                  color: s.percent
                    ? s.percent >= 100
                      ? colors.success
                      : colors.text
                    : colors.error,
                },
              ]}
            >
              {stepLabel(s.percent)}
            </Text>
          </View>
        ))}
      </View>
      <Button
        title="Cancel stay"
        variant="outline"
        onPress={onCancel}
        style={{ marginTop: SPACING.md }}
      />
    </View>
  );
}

function RefundTracker({ b, styles, colors }) {
  const r = b.refund;
  const byHost = b.cancelledBy === 'host';
  const who = byHost
    ? 'Cancelled by the host'
    : b.cancelledBy === 'system'
      ? 'Released: payment not completed'
      : 'You cancelled';
  const cancelled = `${who}${b.cancelledAt ? ` on ${when(b.cancelledAt)}` : ''}${
    b.cancelReason ? ` · ${b.cancelReason}` : ''
  }`;

  // Never paid online (hold expired / payment failed / given up): nothing to refund.
  if (wasUnpaid(b)) {
    return (
      <View style={styles.sheet}>
        <Text style={styles.sectionLabel}>CANCELLATION</Text>
        <Text style={styles.strong}>{who}</Text>
        <Text style={styles.muted}>Nothing was charged, so there’s nothing to refund.</Text>
      </View>
    );
  }

  // Cancelled before refunds were recorded: just say so.
  if (!r?.status) {
    return (
      <View style={styles.sheet}>
        <Text style={styles.sectionLabel}>CANCELLATION</Text>
        <Text style={styles.strong}>{who}</Text>
      </View>
    );
  }

  if (r.status === 'none') {
    return (
      <View style={styles.sheet}>
        <Text style={styles.sectionLabel}>REFUND</Text>
        <Text style={styles.strong}>No refund</Text>
        <Text style={styles.muted}>
          {`${cancelled}. Under this stay’s policy nothing was refundable at that point.`}
        </Text>
      </View>
    );
  }

  const done = r.status === 'refunded';
  const failed = r.status === 'failed';
  const steps = [
    { title: cancelled, done: true },
    {
      title: `Refund of ${inr(r.amount)} started`,
      sub: r.initiatedAt ? when(r.initiatedAt) : null,
      done: true,
    },
    failed
      ? {
          title: 'Refund delayed',
          sub: 'Our team is on it and will reach out. Nothing for you to do.',
          failed: true,
        }
      : {
          title: done ? 'Refunded to your original payment method' : 'On its way to you',
          sub: done
            ? [when(r.refundedAt), r.ref && `Ref ${r.ref}`].filter(Boolean).join(' · ')
            : `Usually within ${b.cancellation?.refundDays || '5–7 working days'}`,
          done,
        },
  ];

  return (
    <View style={styles.sheet}>
      <Text style={styles.sectionLabel}>REFUND</Text>
      <Text style={[local.amount, { color: colors.heading }]}>{inr(r.amount)}</Text>
      <Text style={styles.muted}>
        {byHost ? 'Full refund: the host cancelled.' : `${r.percent}% of what you paid`}
      </Text>
      <View style={local.track}>
        {steps.map((s, i) => {
          const Icon = s.failed ? AlertTriangle : s.done ? Check : Clock;
          const tone = s.failed ? colors.error : s.done ? colors.success : colors.textMuted;
          return (
            <View key={s.title} style={local.trackRow}>
              <View style={local.rail}>
                <View
                  style={[
                    local.dot,
                    { borderColor: tone, backgroundColor: s.done ? tone : 'transparent' },
                  ]}
                >
                  <Icon size={12} color={s.done ? colors.inkContrast : tone} strokeWidth={3} />
                </View>
                {i < steps.length - 1 ? (
                  <View
                    style={[
                      local.line,
                      { backgroundColor: steps[i + 1].done ? tone : colors.divider },
                    ]}
                  />
                ) : null}
              </View>
              <View style={local.trackCopy}>
                <Text style={[local.trackTitle, { color: colors.text }]}>{s.title}</Text>
                {s.sub ? <Text style={styles.muted}>{s.sub}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const DOT = 22;
const local = StyleSheet.create({
  steps: { marginTop: SPACING.sm },
  step: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  stepWhen: { ...FONTS.body, fontSize: 14 },
  stepWhat: { ...FONTS.semibold, fontSize: 14 },
  amount: { ...FONTS.display, fontSize: 26, lineHeight: 32 },
  track: { marginTop: SPACING.md },
  trackRow: { flexDirection: 'row' },
  rail: { width: DOT, alignItems: 'center' },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { width: 2, flex: 1, minHeight: 14, marginVertical: 2 },
  trackCopy: { flex: 1, marginLeft: SPACING.sm + 2, paddingBottom: SPACING.md },
  trackTitle: { ...FONTS.semibold, fontSize: 14, lineHeight: 19, marginTop: 1 },
});
