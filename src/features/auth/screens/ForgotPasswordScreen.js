import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff } from 'lucide-react-native';
import Header from '../../../components/Header';
import KeyboardAwareScrollView from '../../../components/KeyboardAwareScrollView';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { requestPasswordReset } from '../../../api/auth';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import FormNotice from '../components/FormNotice';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
// Wait this long before "send a new code" works again. The server allows 3
// codes per 15 minutes; without a wait, impatient taps used them all up.
const RESEND_AFTER_S = 60;
const STEP_FADE_MS = 220;

/**
 * Forgot password, two steps:
 *   1. email -> server emails a 6-digit code (valid 10 min, 5 tries)
 *   2. code + new password -> every other device is signed out and this one
 *      is signed in; going back lets AuthScreen continue to its redirect.
 * The steps cross-fade; "use a different email" goes back to step 1.
 */
export default function ForgotPasswordScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const { resetPassword } = useAuth();

  const [step, setStep] = useState('email');
  const [email, setEmail] = useState(route?.params?.email || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [wait, setWait] = useState(0); // seconds until a new code can be sent
  const codeRef = useRef(null);

  // Resend countdown, one tick a second while it's running.
  useEffect(() => {
    if (!wait) return undefined;
    const t = setTimeout(() => setWait((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // Step 2 appears in place (no screen slide), so focus the code box once
  // its fade has finished.
  useEffect(() => {
    if (step !== 'code') return undefined;
    const t = setTimeout(() => codeRef.current?.focus(), STEP_FADE_MS);
    return () => clearTimeout(t);
  }, [step]);

  const errorText = (err, action) => {
    if (err.response?.status === 429) {
      return action === 'send'
        ? 'Too many codes asked for. Wait a few minutes, then try again.'
        : 'Too many tries. Wait 15 minutes, then try again.';
    }
    return (
      err.response?.data?.message ||
      (err.response
        ? 'Something went wrong. Please try again.'
        : 'Could not reach the server. Check your connection.')
    );
  };

  const sendCode = async () => {
    const value = email.trim().toLowerCase();
    if (!EMAIL_RE.test(value)) {
      setNotice({ type: 'error', text: 'Please enter a valid email address' });
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      const { message } = await requestPasswordReset(value);
      setEmail(value);
      setCode('');
      setStep('code');
      setWait(RESEND_AFTER_S);
      setNotice({ type: 'info', text: message });
    } catch (err) {
      setNotice({ type: 'error', text: errorText(err, 'send') });
    } finally {
      setLoading(false);
    }
  };

  const changeEmail = () => {
    setStep('email');
    setCode('');
    setPassword('');
    setNotice(null);
  };

  const submitReset = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setNotice({ type: 'error', text: 'Enter the 6-digit code from the email' });
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setNotice({
        type: 'error',
        text: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      });
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      await resetPassword({ email, code: code.trim(), newPassword: password });
      // From Settings → Change password: skip the change form you came from.
      if (route?.params?.fromSettings && navigation.getState()?.index >= 2) navigation.pop(2);
      else navigation.goBack(); // AuthScreen sees the session and continues
    } catch (err) {
      setNotice({ type: 'error', text: errorText(err, 'reset') });
      setLoading(false);
    }
  };

  const isEmail = step === 'email';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Reset password" onBack={() => navigation.goBack()} />
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
      >
        {/* Keyed by step: each step fades in instead of swapping in one frame. */}
        <Animated.View key={step} entering={FadeIn.duration(STEP_FADE_MS)}>
          <Text style={typography.h2}>
            {isEmail ? 'Forgot your password?' : 'Check your email'}
          </Text>
          <Text style={[typography.body, styles.lead]}>
            {isEmail
              ? "Enter your account email and we'll send you a 6-digit code."
              : `Enter the code sent to ${email} and choose a new password. You'll be signed out on all other devices.`}
          </Text>

          <FormNotice notice={notice} />

          {isEmail ? (
            <>
              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={sendCode}
              />
              <Button title="Send code" onPress={sendCode} loading={loading} style={styles.cta} />
            </>
          ) : (
            <>
              <Input
                inputRef={codeRef}
                label="6-digit code"
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
              />
              <Input
                label="New password"
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={submitReset}
                rightIcon={
                  showPassword ? (
                    <EyeOff size={18} color={colors.textMuted} />
                  ) : (
                    <Eye size={18} color={colors.textMuted} />
                  )
                }
                onRightIconPress={() => setShowPassword((v) => !v)}
              />
              <Button
                title="Reset password"
                onPress={submitReset}
                loading={loading}
                style={styles.cta}
              />
              <TouchableOpacity
                style={styles.linkWrap}
                onPress={sendCode}
                disabled={loading || wait > 0}
                accessibilityRole="button"
                accessibilityState={{ disabled: loading || wait > 0 }}
              >
                <Text style={[styles.link, wait > 0 && styles.linkWaiting]}>
                  {wait > 0
                    ? `Send a new code in 0:${String(wait).padStart(2, '0')}`
                    : 'Didn’t get it? Send a new code'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.linkWrap}
                onPress={changeEmail}
                disabled={loading}
                accessibilityRole="button"
              >
                <Text style={[styles.link, styles.linkQuiet]}>Use a different email</Text>
              </TouchableOpacity>
            </>
          )}
        </Animated.View>
      </KeyboardAwareScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1 },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    lead: { marginTop: SPACING.xs, marginBottom: SPACING.lg },
    cta: { marginTop: SPACING.md },
    linkWrap: { marginTop: SPACING.lg, alignItems: 'center', minHeight: 24 },
    link: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.ink },
    linkWaiting: { color: colors.textMuted },
    linkQuiet: { ...FONTS.body, color: colors.textMuted },
  });
}
