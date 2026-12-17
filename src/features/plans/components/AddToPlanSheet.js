import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Users, Plus, Check, X } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { getMyPlans, addPlanItem, createPlan } from '../../../api/plans';
import styles from './addToPlanStyles';
import { WRITING_INPUT } from '../../../components/writingInput';

const errText = (e) => e?.response?.data?.message || 'Please try again.';
const prefsFrom = (q = {}) => ({
  from: q.from,
  to: q.to,
  people: q.people,
  budgetMax: q.budgetMax,
  vibes: q.vibes ? String(q.vibes).split(',') : [],
});

/**
 * "+ Add to a plan": pick one of my open plans, or start a new one with this
 * trip already shortlisted. `context` = the planner query (kept as prefs).
 */
export default function AddToPlanSheet({ trip, context, region, onClose }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [plans, setPlans] = useState(null);
  const [busy, setBusy] = useState(null); // plan id or 'new'
  const [done, setDone] = useState(null); // plan id
  const [error, setError] = useState(null);
  const [title, setTitle] = useState(
    region?.name ? `${region.name} trip` : `${trip.title}`.slice(0, 60)
  );
  const newKey = useRef(`new-${Date.now()}`);

  useEffect(() => {
    getMyPlans()
      .then((list) => setPlans(list.filter((p) => p.status !== 'archived')))
      .catch(() => setPlans([]));
  }, []);

  const openPlan = (planId) => {
    onClose();
    navigation.push('Plan', { planId });
  };
  const addTo = async (plan) => {
    setBusy(plan._id);
    setError(null);
    try {
      await addPlanItem(plan._id, trip._id, `add-${plan._id}-${trip._id}`);
      setDone(plan._id);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(null);
    }
  };
  const startNew = async () => {
    if (!title.trim()) return;
    setBusy('new');
    setError(null);
    try {
      const p = await createPlan(
        {
          title: title.trim(),
          tripId: trip._id,
          prefs: prefsFrom(context),
          region: region ? { key: region.key, name: region.name } : undefined,
        },
        newKey.current
      );
      openPlan(p._id);
    } catch (e) {
      setError(errText(e));
      setBusy(null);
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, paddingBottom: insets.bottom + SPACING.md },
          ]}
        >
          <View style={styles.head}>
            <Text style={[styles.title, { color: colors.heading }]}>Add to a plan</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <X size={22} color={colors.textMuted} />
            </Pressable>
          </View>
          <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
            {trip.title}
          </Text>
          <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
            {plans === null ? (
              <ActivityIndicator color={colors.textMuted} style={styles.spin} />
            ) : null}
            {(plans || []).map((p) => (
              <Pressable
                key={p._id}
                onPress={() => (done === p._id ? openPlan(p._id) : addTo(p))}
                disabled={Boolean(busy)}
                style={({ pressed }) => [
                  styles.row,
                  { borderBottomColor: colors.divider },
                  pressed && { opacity: 0.6 },
                ]}
                accessibilityRole="button"
              >
                <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
                  <Users size={17} color={colors.ink} />
                </View>
                <View style={styles.copy}>
                  <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                    {p.title}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {p.memberCount} {p.memberCount === 1 ? 'member' : 'members'} · {p.itemCount}{' '}
                    shortlisted
                  </Text>
                </View>
                {busy === p._id ? (
                  <ActivityIndicator color={colors.textMuted} />
                ) : done === p._id ? (
                  <View style={styles.added}>
                    <Check size={16} color={colors.ink} strokeWidth={2.6} />
                    <Text style={[styles.addedText, { color: colors.ink }]}>Open</Text>
                  </View>
                ) : (
                  <Plus size={18} color={colors.ink} />
                )}
              </Pressable>
            ))}
          </ScrollView>
          <Text style={[styles.label, { color: colors.textMuted }]}>New plan with friends</Text>
          <View style={styles.newRow}>
            <TextInput
              {...WRITING_INPUT} // keyboard autocorrect (Gboard too)
              value={title}
              onChangeText={setTitle}
              maxLength={60}
              placeholder="Name your plan"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.surfaceMuted, color: colors.text }]}
              returnKeyType="done"
              onSubmitEditing={startNew}
            />
            <Pressable
              onPress={startNew}
              disabled={Boolean(busy) || !title.trim()}
              style={({ pressed }) => [
                styles.create,
                { backgroundColor: colors.ink, opacity: !title.trim() ? 0.4 : pressed ? 0.85 : 1 },
              ]}
              accessibilityRole="button"
            >
              {busy === 'new' ? (
                <ActivityIndicator color={colors.inkContrast} />
              ) : (
                <Text style={[styles.createText, { color: colors.inkContrast }]}>Create</Text>
              )}
            </Pressable>
          </View>
          {error ? (
            <Text style={[styles.error, { color: colors.error || '#E24B4A' }]}>{error}</Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
