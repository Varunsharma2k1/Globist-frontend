import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock } from 'lucide-react-native';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import PayoutSummary from '../components/PayoutSummary';
import { useTheme } from '../../../hooks/useTheme';
import { getMyPayout, saveMyPayout, apiMessage } from '../../../api/agencyPortal';
import { SPACING, LAYOUT, FONTS } from '../../../theme';

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_RE = /^[0-9]{9,18}$/;
const EMPTY = { pan: '', account: '', confirm: '', ifsc: '' };
const upper = (v) => v.toUpperCase().replace(/[^0-9A-Z]/g, '');
const digits = (v) => v.replace(/[^\d]/g, '');

/**
 * Where booking money is paid: the PAN and a bank account in the same name.
 * The server checks both with the tax department and the bank, then stores
 * only masked copies. Required before we verify the business.
 */
export default function PayoutDetailsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [payout, setPayout] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const set = (k, clean) => (v) => setForm((f) => ({ ...f, [k]: clean(v) }));

  useEffect(() => {
    getMyPayout()
      .then((p) => {
        setPayout(p);
        setEditing(!p);
      })
      .catch((e) => {
        Alert.alert('Could not load', apiMessage(e));
        navigation.goBack();
      });
  }, [navigation]);

  const save = async () => {
    if (!PAN_RE.test(form.pan))
      return Alert.alert('PAN', 'Enter your 10-character PAN, like ABCDE1234F.');
    if (!ACCOUNT_RE.test(form.account))
      return Alert.alert('Account number', 'Enter a bank account number (9 to 18 digits).');
    if (form.account !== form.confirm)
      return Alert.alert('Account number', 'The two account numbers don’t match.');
    if (!IFSC_RE.test(form.ifsc))
      return Alert.alert('IFSC', 'Enter the 11-character IFSC of your branch, like HDFC0001234.');
    setSaving(true);
    try {
      const saved = await saveMyPayout({
        pan: form.pan,
        accountNumber: form.account,
        ifsc: form.ifsc,
      });
      setPayout(saved);
      setEditing(false);
      setForm(EMPTY);
      if (saved?.status === 'verified') {
        Alert.alert(
          'Payout account verified ✓',
          `Booking money will be paid to ${saved.nameAtBank || 'this account'}.`
        );
      } else {
        Alert.alert(
          'Sent for review',
          'Our team will check these details and verify your business soon.'
        );
      }
    } catch (e) {
      Alert.alert('Could not verify', apiMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Payout account" onBack={() => navigation.goBack()} />
      {payout === undefined ? (
        <ActivityIndicator style={{ marginTop: SPACING.xl }} color={colors.ink} />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: SPACING.xl + insets.bottom }]}
            keyboardShouldPersistTaps="handled"
          >
            {payout ? <PayoutSummary payout={payout} /> : null}
            {editing ? (
              <>
                <Text style={styles.title}>
                  {payout ? 'Change bank account' : 'Where should we pay you?'}
                </Text>
                <Text style={styles.hint}>
                  Enter your PAN and a bank account in the same name. We check both with the tax
                  department and your bank. Booking money is paid to this account.
                  {payout ? ' Enter the same PAN as before.' : ''}
                </Text>
                <Input
                  label="PAN *"
                  value={form.pan}
                  onChangeText={set('pan', upper)}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="ABCDE1234F"
                  maxLength={10}
                />
                <Input
                  label="Bank account number *"
                  value={form.account}
                  onChangeText={set('account', digits)}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={18}
                />
                <Input
                  label="Re-enter account number *"
                  value={form.confirm}
                  onChangeText={set('confirm', digits)}
                  keyboardType="number-pad"
                  maxLength={18}
                />
                <Input
                  label="IFSC *"
                  value={form.ifsc}
                  onChangeText={set('ifsc', upper)}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="HDFC0001234"
                  maxLength={11}
                />
                <View style={styles.privacy}>
                  <Lock size={14} color={colors.textMuted} />
                  <Text style={styles.privacyText}>
                    We never store your full PAN or account number.
                  </Text>
                </View>
                <Button title="Verify and save" loading={saving} onPress={save} />
              </>
            ) : (
              <Button
                title="Change bank account"
                variant="outline"
                onPress={() => setEditing(true)}
              />
            )}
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
    title: { ...FONTS.heading, fontSize: 17, color: colors.text },
    hint: {
      ...FONTS.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
      marginTop: SPACING.xs,
      marginBottom: SPACING.md,
    },
    privacy: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.xs,
      marginBottom: SPACING.md,
    },
    privacyText: { ...FONTS.body, fontSize: 12, color: colors.textMuted },
  });
}
