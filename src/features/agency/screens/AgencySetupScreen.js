import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BadgeCheck } from 'lucide-react-native';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import ChipRow from '../components/ChipRow';
import { useTheme } from '../../../hooks/useTheme';
import {
  getMyAgency,
  saveMyAgency,
  sendPhoneOtp,
  verifyPhoneOtp,
  apiMessage,
} from '../../../api/agencyPortal';
import { CATEGORIES, IMAGE_TYPES, cap, pickStyles } from '../utils/portal';
import { SPACING, LAYOUT, FONTS } from '../../../theme';

// Last 10 digits of an Indian mobile ("+91 98765-43210" -> "9876543210").
const tenDigits = (p) =>
  String(p || '')
    .replace(/[^\d]/g, '')
    .slice(-10);
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const EMPTY = {
  name: '',
  location: '',
  phone: '',
  gstin: '',
  description: '',
  categories: [],
  imageTypes: ['mountain'],
};

/**
 * Create (first time) or edit the agency's business profile. The business
 * mobile is proven by SMS OTP and GSTIN is required (the server checks its
 * checksum). Both are private: only the agency and the TripTape team see them.
 */
export default function AgencySetupScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [form, setForm] = useState(EMPTY);
  const [isNew, setIsNew] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Phone OTP: the number proven by OTP (10 digits), where a code was sent, the code typed.
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [codeSentTo, setCodeSentTo] = useState('');
  const [code, setCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);

  useEffect(() => {
    getMyAgency()
      .then(({ agency }) => {
        if (!agency) return;
        setIsNew(false);
        if (agency.phoneVerified) setVerifiedPhone(tenDigits(agency.phone));
        setForm({
          ...EMPTY,
          ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, agency[k] ?? EMPTY[k]])),
          phone: tenDigits(agency.phone),
          imageTypes: pickStyles(agency),
        });
      })
      .catch((e) => Alert.alert('Could not load', apiMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const phone10 = tenDigits(form.phone);
  const phoneOk = /^[6-9]\d{9}$/.test(phone10);
  const phoneVerified = phoneOk && phone10 === verifiedPhone;
  const awaitingCode = phoneOk && codeSentTo === phone10 && !phoneVerified;

  const startCountdown = (sec) => {
    clearInterval(timer.current);
    setResendIn(sec);
    timer.current = setInterval(() => {
      setResendIn((n) => {
        if (n <= 1) clearInterval(timer.current);
        return Math.max(0, n - 1);
      });
    }, 1000);
  };

  const sendCode = async () => {
    if (!phoneOk)
      return Alert.alert('Mobile number', 'Enter a valid 10-digit Indian mobile number.');
    setOtpBusy(true);
    try {
      const res = await sendPhoneOtp(phone10);
      setCodeSentTo(phone10);
      setCode('');
      startCountdown(res.resendInSec || 60);
    } catch (e) {
      Alert.alert('Could not send code', apiMessage(e));
    } finally {
      setOtpBusy(false);
    }
  };

  const confirmCode = async () => {
    if (!/^\d{6}$/.test(code)) return Alert.alert('Code', 'Enter the 6-digit code we texted you.');
    setOtpBusy(true);
    try {
      await verifyPhoneOtp(codeSentTo, code);
      setVerifiedPhone(codeSentTo);
      setCodeSentTo('');
      setCode('');
    } catch (e) {
      Alert.alert('Not verified', apiMessage(e));
    } finally {
      setOtpBusy(false);
    }
  };

  const save = async () => {
    if (form.name.trim().length < 2) return Alert.alert('Agency name', 'Enter your agency’s name.');
    if (form.location.trim().length < 2)
      return Alert.alert('City', 'Enter the city you operate from.');
    if (!phoneVerified)
      return Alert.alert('Mobile number', 'Verify your business mobile with the OTP first.');
    if (!GSTIN_RE.test(form.gstin.trim()))
      return Alert.alert('GSTIN', 'Enter your 15-character GSTIN (e.g. 27AAPFU0939F1ZV).');
    setSaving(true);
    try {
      await saveMyAgency({ ...form, phone: phone10, gstin: form.gstin.trim() });
      if (isNew) {
        Alert.alert(
          'You’re in! 🎉',
          'We’ll verify your agency shortly. Meanwhile, start building your first trip as a draft.',
          [{ text: 'Add a trip', onPress: () => navigation.replace('AgencyTripEditor') }]
        );
      } else {
        navigation.goBack();
      }
    } catch (e) {
      Alert.alert('Could not save', apiMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title={isNew ? 'Set up agency' : 'Business profile'}
        onBack={() => navigation.goBack()}
      />
      {loading ? (
        <ActivityIndicator style={{ marginTop: SPACING.xl }} color={colors.ink} />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: SPACING.xl + insets.bottom }]}
            keyboardShouldPersistTaps="handled"
          >
            <Input
              label="Agency name *"
              value={form.name}
              onChangeText={set('name')}
              maxLength={80}
            />
            <Input
              label="City *"
              value={form.location}
              onChangeText={set('location')}
              placeholder="Manali, Himachal"
              maxLength={120}
            />
            <Input
              label="About"
              value={form.description}
              onChangeText={set('description')}
              placeholder="What makes your trips special?"
              multiline
              maxLength={1000}
            />
            <Text style={styles.label}>What do you run?</Text>
            <ChipRow
              options={CATEGORIES}
              value={form.categories}
              onChange={set('categories')}
              multi
            />
            <Text style={styles.label}>Landscapes (pick all that fit)</Text>
            <ChipRow
              options={IMAGE_TYPES}
              value={form.imageTypes}
              onChange={(v) => v.length && set('imageTypes')(v)}
              format={cap}
              multi
            />

            <Text style={styles.section}>Private (for verification)</Text>
            <Text style={styles.hint}>
              Only you and the TripTape team see these. Never shown to travellers.
            </Text>

            <Input
              label="Business mobile *"
              value={form.phone}
              onChangeText={(v) => set('phone')(v.replace(/[^\d+ -]/g, ''))}
              keyboardType="phone-pad"
              placeholder="98765 43210"
              maxLength={16}
              rightIcon={phoneVerified ? <BadgeCheck size={18} color={colors.success} /> : null}
            />
            {phoneVerified ? (
              <Text style={[styles.hint, styles.verified]}>Mobile verified</Text>
            ) : awaitingCode ? (
              <View style={styles.otpBox}>
                <Text style={styles.hint}>We texted a 6-digit code to +91 {phone10}.</Text>
                <Input
                  label="Code"
                  value={code}
                  onChangeText={(v) => setCode(v.replace(/[^\d]/g, ''))}
                  keyboardType="number-pad"
                  maxLength={6}
                  textContentType="oneTimeCode"
                  autoComplete="sms-otp"
                />
                <Button title="Verify" loading={otpBusy} onPress={confirmCode} />
                <Pressable
                  onPress={sendCode}
                  disabled={resendIn > 0 || otpBusy}
                  style={styles.resend}
                  accessibilityRole="button"
                >
                  <Text
                    style={[styles.hint, { color: resendIn > 0 ? colors.textMuted : colors.ink }]}
                  >
                    {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Button
                title="Send OTP"
                variant="outline"
                loading={otpBusy}
                onPress={sendCode}
                style={{ marginBottom: SPACING.md }}
              />
            )}

            <Input
              label="GSTIN *"
              value={form.gstin}
              onChangeText={(v) => set('gstin')(v.toUpperCase().replace(/[^0-9A-Z]/g, ''))}
              autoCapitalize="characters"
              placeholder="27AAPFU0939F1ZV"
              maxLength={15}
            />
            <Button
              title={isNew ? 'Create agency' : 'Save changes'}
              loading={saving}
              onPress={save}
              style={{ marginTop: SPACING.md }}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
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
    label: { ...FONTS.semibold, fontSize: 14, color: colors.text, marginBottom: SPACING.sm },
    section: { ...FONTS.heading, fontSize: 17, color: colors.text, marginTop: SPACING.md },
    hint: {
      ...FONTS.body,
      fontSize: 12,
      color: colors.textMuted,
      marginBottom: SPACING.md,
      marginTop: 2,
    },
    verified: { color: colors.success, marginTop: -SPACING.sm },
    otpBox: { marginBottom: SPACING.md },
    resend: { alignSelf: 'center', paddingVertical: SPACING.sm },
  });
}
