import React, { useEffect, useMemo, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Sparkles } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { topInterests } from '../../taste/taste';
import BudgetSlider from './BudgetSlider';
import { Choice, ChoiceRow, ChoiceWrap, Stepper, FieldLabel } from './PlannerControls';
import { VIBES, LENGTHS, whenOptions, vibesFromTaste, toQuery } from '../utils/plan';

/**
 * "Plan a <region> trip": when, who, budget, length and vibes -> matched
 * trips. Vibes start from what the person watches (taste.js), marked so they
 * know why. Gesture Handler needs its own root inside an RN Modal.
 *
 * onSubmit({ params, whenLabel }) gets GET /trips/match params.
 */
export default function PlannerSheet({ region, onClose, onSubmit }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const whens = useMemo(() => whenOptions(), []);
  const [when, setWhen] = useState(whens[0]);
  const [people, setPeople] = useState(2);
  const [budget, setBudget] = useState(0);
  const [length, setLength] = useState(LENGTHS[0]);
  const [vibes, setVibes] = useState([]);
  const [fromTaste, setFromTaste] = useState(false);

  useEffect(() => {
    let on = true;
    topInterests().then((t) => {
      const v = vibesFromTaste(t);
      if (on && v.length) {
        setVibes((cur) => (cur.length ? cur : v));
        setFromTaste(true);
      }
    });
    return () => {
      on = false;
    };
  }, []);

  const toggleVibe = (id) => {
    setFromTaste(false);
    setVibes((cur) => (cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id]));
  };
  const submit = () =>
    onSubmit({
      params: toQuery({ region: region?.key, when, people, budget, length, vibes }),
      whenLabel: when.label,
    });

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close planner" />
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={[styles.grabber, { backgroundColor: colors.divider }]} />
          <View style={styles.head}>
            <Text style={[TYPE.hero, styles.title, { color: colors.heading }]} numberOfLines={2}>
              {region ? `Plan a ${region.name} trip` : 'Plan a trip'}
            </Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <X size={22} color={colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <FieldLabel>When</FieldLabel>
            <ChoiceRow>
              {whens.map((w) => (
                <Choice
                  key={w.id}
                  label={w.label}
                  selected={w.id === when.id}
                  onPress={() => setWhen(w)}
                />
              ))}
            </ChoiceRow>
            <FieldLabel>How long</FieldLabel>
            <ChoiceRow>
              {LENGTHS.map((l) => (
                <Choice
                  key={l.id}
                  label={l.label}
                  selected={l.id === length.id}
                  onPress={() => setLength(l)}
                />
              ))}
            </ChoiceRow>
            <FieldLabel>Who’s going</FieldLabel>
            <Stepper value={people} onChange={setPeople} />
            <FieldLabel>Budget</FieldLabel>
            <BudgetSlider value={budget} onChange={setBudget} />
            <View style={styles.vibeHead}>
              <FieldLabel>Vibe</FieldLabel>
              {fromTaste ? (
                <View style={styles.tasteNote}>
                  <Sparkles size={12} color={colors.accent} />
                  <Text style={[styles.tasteText, { color: colors.accent }]}>
                    From tapes you watch
                  </Text>
                </View>
              ) : null}
            </View>
            <ChoiceWrap>
              {VIBES.map((v) => (
                <Choice
                  key={v.id}
                  label={v.label}
                  selected={vibes.includes(v.id)}
                  onPress={() => toggleVibe(v.id)}
                />
              ))}
            </ChoiceWrap>
          </ScrollView>
          <View
            style={[
              styles.footer,
              {
                paddingBottom: Math.max(insets.bottom, SPACING.md),
                borderTopColor: colors.divider,
              },
            ]}
          >
            <Pressable
              onPress={submit}
              style={({ pressed }) => [
                styles.cta,
                { backgroundColor: colors.ink },
                pressed && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.ctaText, { color: colors.inkContrast }]}>
                Show matching trips
              </Text>
            </Pressable>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, marginTop: SPACING.sm },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  title: { flex: 1, fontSize: 26, lineHeight: 32, paddingRight: SPACING.md },
  body: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg },
  vibeHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  tasteNote: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: SPACING.sm + 2 },
  tasteText: { ...FONTS.semibold, fontSize: 12 },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md - 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cta: { height: 52, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  ctaText: { ...FONTS.semibold, fontSize: 16 },
});
