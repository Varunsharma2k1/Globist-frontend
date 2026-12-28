import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ticket } from 'lucide-react-native';
import Header from '../../../components/Header';
import Button from '../../../components/Button';
import KeyboardAwareScrollView from '../../../components/KeyboardAwareScrollView';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import { previewPassInvite, joinPass } from '../../../api/passes';
import { fullDay } from '../utils/ticketModel';
import { SPACING, RADIUS, FONTS, FONT_SIZE } from '../../../theme';

const TOKEN = /^[A-Za-z0-9_-]{32}$/;
/** The token from a pasted link (…/p/<token> or triptape://passes/join/<token>). */
const tokenFrom = (text) => /(?:\/p\/|passes\/join\/)?([A-Za-z0-9_-]{32})\b/.exec(text || '')?.[1];

/**
 * Join a pass a friend shared: opened from their link, or paste the link
 * here. Shows only the trip, dates and who booked; joining puts the trip in
 * your My Trips. Guests sign in first.
 */
export default function PassJoinScreen({ navigation, route }) {
  const { colors, typography } = useTheme();
  const { user } = useAuth();
  const { requireAuth } = useRequireAuth(navigation);
  const [token, setToken] = useState(String(route.params?.token || ''));
  const [pasted, setPasted] = useState('');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [joining, setJoining] = useState(false);
  const signedIn = Boolean(user && !user.isGuest);
  const valid = TOKEN.test(token);

  useEffect(() => {
    if (!valid) return;
    setInfo(null);
    setError(null);
    previewPassInvite(token)
      .then(setInfo)
      .catch((e) => setError(e?.response?.data?.message || 'Couldn’t open this pass link'));
  }, [token, valid, signedIn]);

  const toTrips = () => navigation.replace('ProfileTrips', { kind: 'booked' });
  const join = async () => {
    if (!requireAuth({ name: 'PassJoin', params: { token } })) return;
    setJoining(true);
    try {
      await joinPass(token);
      toTrips();
    } catch (e) {
      setError(e?.response?.data?.message || 'Couldn’t join. Please try again.');
      setJoining(false);
    }
  };
  const applyPasted = () => {
    const t = tokenFrom(pasted);
    if (t) setToken(t);
    else setError('That doesn’t look like a TripTape pass link');
  };

  const cover = info?.coverUrl ? absoluteMediaUrl(info.coverUrl) : null;
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Header title="Join a pass" onBack={navigation.goBack} />
      <KeyboardAwareScrollView contentContainerStyle={styles.body}>
        {!valid ? (
          <>
            <Ticket size={32} color={colors.textMuted} strokeWidth={1.5} />
            <Text style={[typography.h3, styles.center]}>Got a link from a friend?</Text>
            <Text style={[typography.body, styles.center, { color: colors.textMuted }]}>
              Paste the pass link they shared and the trip shows up in your My bookings.
            </Text>
            <TextInput
              value={pasted}
              onChangeText={setPasted}
              placeholder="Paste link"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, { borderColor: colors.divider, color: colors.text }]}
            />
            {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
            <Button title="Continue" onPress={applyPasted} style={styles.cta} />
          </>
        ) : error ? (
          <Text style={[typography.body, styles.center, { color: colors.textMuted }]}>{error}</Text>
        ) : !info ? (
          <ActivityIndicator color={colors.textMuted} />
        ) : (
          <>
            {cover ? (
              <Image
                transition={200}
                source={{ uri: cover }}
                style={styles.cover}
                contentFit="cover"
              />
            ) : null}
            <Text style={[typography.caption, styles.center]}>
              {info.owner?.name || 'A friend'} added you to
            </Text>
            <Text style={[typography.h1, styles.center]}>{info.tripTitle}</Text>
            <Text style={[typography.body, styles.center, { color: colors.textMuted }]}>
              {[fullDay(new Date(info.startDate)), fullDay(new Date(info.endDate))].join(' – ')}
            </Text>
            <Button
              title={
                info.isOwner || info.alreadyIn
                  ? 'Open My bookings'
                  : !info.seatsLeft
                    ? 'Everyone has joined'
                    : signedIn
                      ? 'Add to My bookings'
                      : 'Sign in to join'
              }
              loading={joining}
              onPress={info.isOwner || info.alreadyIn ? toTrips : info.seatsLeft ? join : undefined}
              style={styles.cta}
            />
          </>
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.sm,
  },
  center: { textAlign: 'center' },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: RADIUS.lg, marginBottom: SPACING.md },
  input: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + SPACING.xs,
    marginTop: SPACING.md,
    ...FONTS.body,
    fontSize: FONT_SIZE.body,
  },
  error: { ...FONTS.body, fontSize: FONT_SIZE.caption },
  cta: { alignSelf: 'stretch', marginTop: SPACING.lg },
});
