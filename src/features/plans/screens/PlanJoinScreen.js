import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Users } from 'lucide-react-native';
import Header from '../../../components/Header';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { previewPlanInvite, joinPlan } from '../../../api/plans';

const TOKEN = /^[A-Za-z0-9_-]{32}$/;

/**
 * Opened from an invite link (triptape://plans/join/<token>). Shows the plan
 * name and who invited you; guests sign in first. Already a member -> open it.
 */
export default function PlanJoinScreen({ navigation, route }) {
  const token = String(route.params?.token || '');
  const { colors } = useTheme();
  const { user } = useAuth();
  const { requireAuth } = useRequireAuth(navigation);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(TOKEN.test(token) ? null : 'This invite link isn’t valid');
  const [joining, setJoining] = useState(false);
  const signedIn = Boolean(user && !user.isGuest);

  useEffect(() => {
    if (!TOKEN.test(token)) return;
    previewPlanInvite(token)
      .then(setInfo)
      .catch((e) => setError(e?.response?.data?.message || 'Couldn’t open this invite'));
  }, [token, signedIn]);

  const open = (planId) => navigation.replace('Plan', { planId });
  const join = async () => {
    if (!requireAuth({ name: 'PlanJoin', params: { token } })) return;
    setJoining(true);
    try {
      const res = await joinPlan(token);
      if (res.pending) {
        // The group needs an admin's OK first.
        setInfo((i) => ({ ...i, requested: true }));
        setJoining(false);
        return;
      }
      open(res.planId);
    } catch (e) {
      setError(e?.response?.data?.message || 'Couldn’t join. Please try again.');
      setJoining(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="" onBack={navigation.goBack} />
      <View style={styles.body}>
        {error ? (
          <Text style={[styles.error, { color: colors.textMuted }]}>{error}</Text>
        ) : !info ? (
          <ActivityIndicator color={colors.textMuted} />
        ) : (
          <>
            <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
              <Users size={28} color={colors.ink} />
            </View>
            <Text style={[styles.kicker, { color: colors.textMuted }]}>
              {info.ownerName} invited you to plan
            </Text>
            <Text style={[TYPE.hero, styles.title, { color: colors.heading }]}>{info.title}</Text>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              {[
                info.region?.name,
                `${info.memberCount} ${info.memberCount === 1 ? 'member' : 'members'}`,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </Text>
            <Pressable
              onPress={info.alreadyMember && info.planId ? () => open(info.planId) : join}
              disabled={
                joining ||
                (info.full && !info.alreadyMember) ||
                (info.requested && !info.alreadyMember)
              }
              style={({ pressed }) => [
                styles.cta,
                {
                  backgroundColor: colors.ink,
                  opacity: info.full && !info.alreadyMember ? 0.4 : pressed ? 0.85 : 1,
                },
              ]}
              accessibilityRole="button"
            >
              {joining ? (
                <ActivityIndicator color={colors.inkContrast} />
              ) : (
                <Text style={[styles.ctaText, { color: colors.inkContrast }]}>
                  {info.alreadyMember
                    ? 'Open plan'
                    : info.full
                      ? 'This group is full'
                      : info.requested
                        ? 'Request sent'
                        : !signedIn
                          ? 'Sign in to join'
                          : info.approval
                            ? 'Ask to join'
                            : 'Join plan'}
                </Text>
              )}
            </Pressable>
            {info.approval && !info.alreadyMember ? (
              <Text style={[styles.meta, styles.note, { color: colors.textMuted }]}>
                {info.requested
                  ? 'An admin will let you in. You’ll get a notification.'
                  : 'An admin of this group approves new members.'}
              </Text>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    paddingBottom: 120,
  },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  kicker: { ...FONTS.semibold, fontSize: 14, marginTop: SPACING.lg },
  title: { textAlign: 'center', marginTop: SPACING.sm },
  meta: { ...FONTS.body, fontSize: 14, marginTop: SPACING.sm },
  note: { textAlign: 'center', marginTop: SPACING.md },
  cta: {
    marginTop: SPACING.xl,
    height: 52,
    minWidth: 220,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { ...FONTS.semibold, fontSize: 16 },
  error: { ...FONTS.body, fontSize: 15, textAlign: 'center' },
});
