import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff } from 'lucide-react-native';
import Header from '../../../components/Header';
import KeyboardAwareScrollView from '../../../components/KeyboardAwareScrollView';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import { useAuthForm } from '../hooks/useAuthForm';
import AuthModeSwitch from '../components/AuthModeSwitch';
import FormNotice from '../components/FormNotice';

/**
 * AuthScreen Component
 *
 * User authentication screen supporting both Sign In and Sign Up modes.
 * Form state/submission lives in useAuthForm; each visual section is its
 * own component (see ../components) — this file is just the layout.
 *
 * There is no sign-in gate at launch: this opens as a sheet over the app
 * when a guest tries something that needs an account (see useRequireAuth).
 * A successful sign-in closes it and continues to `redirect` — e.g.
 * straight into the booking they started.
 */

// Why the sheet opened, keyed by the redirect's screen name.
const REASONS = {
  Booking: 'Sign in to book this trip. It only takes a moment.',
  PostReel: 'Sign in to post your tape and earn wallet rewards.',
};
export default function AuthScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const form = useAuthForm();
  const { user } = useAuth();
  const { redirect } = route?.params || {};
  const signedIn = Boolean(user && !user.isGuest);

  useEffect(() => {
    if (!signedIn) return;
    if (redirect?.name) navigation.replace(redirect.name, redirect.params);
    else navigation.goBack();
  }, [signedIn, redirect, navigation]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title={form.isLogin ? 'Sign In' : 'Create Account'}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.lg + insets.bottom }]}
      >
        <Text style={typography.h2}>{form.isLogin ? 'Welcome Back' : 'Create Your Account'}</Text>
        <Text style={[typography.body, { marginTop: SPACING.xs, marginBottom: SPACING.lg }]}>
          {REASONS[redirect?.name] ||
            (form.isLogin
              ? 'Sign in with your email to access your trips & tapes'
              : 'Sign up with your email to book trips & post tapes')}
        </Text>

        <FormNotice notice={form.notice} />

        {!form.isLogin && (
          <Input
            label="Full Name"
            value={form.name}
            onChangeText={form.setName}
            placeholder="e.g. Alex Rivera"
          />
        )}

        <Input
          label="Email"
          value={form.email}
          onChangeText={form.setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
        />

        <Input
          label="Password"
          value={form.password}
          onChangeText={form.setPassword}
          placeholder="••••••••"
          secureTextEntry={!form.showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={form.isLogin ? 'current-password' : 'new-password'}
          textContentType={form.isLogin ? 'password' : 'newPassword'}
          rightIcon={
            form.showPassword ? (
              <EyeOff size={18} color={colors.textMuted} />
            ) : (
              <Eye size={18} color={colors.textMuted} />
            )
          }
          onRightIconPress={() => form.setShowPassword((v) => !v)}
        />

        {form.isLogin && (
          <TouchableOpacity
            style={styles.forgot}
            onPress={() => navigation.navigate('ForgotPassword', { email: form.email.trim() })}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>
        )}

        <Button
          title={form.isLogin ? 'Sign In' : 'Create Account'}
          onPress={form.handleSubmit}
          loading={form.loading}
          style={{ marginTop: SPACING.md }}
        />

        <View style={styles.orRow}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>or</Text>
          <View style={styles.orLine} />
        </View>

        <Button
          title="Continue with Google"
          variant="outline"
          onPress={form.handleGoogle}
          loading={form.googleLoading}
        />

        <AuthModeSwitch isLogin={form.isLogin} onToggle={form.toggleMode} />
      </KeyboardAwareScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    orRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginVertical: SPACING.md,
    },
    orLine: { flex: 1, height: 1, backgroundColor: colors.divider },
    orText: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: colors.textMuted },
    forgot: { alignSelf: 'flex-end', paddingVertical: SPACING.xs },
    forgotText: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.ink },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
  });
}
