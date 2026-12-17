import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { UserPlus } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { MAX_SCALE } from './stages';

/** For a plan that's only me: get the crew in (WhatsApp or the share sheet). */
export default function CrewNudgeCard({ planName, onInvite }) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const press = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onInvite();
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={[styles.card, { backgroundColor: colors.plans.nudgeBg }]}>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.heading }]} maxFontSizeMultiplier={MAX_SCALE}>
          Plans happen with friends
        </Text>
        <Text
          style={[styles.sub, { color: colors.textMuted }]}
          numberOfLines={2}
          maxFontSizeMultiplier={MAX_SCALE}
        >
          {`It’s just you in “${planName}”. Invite your crew to vote and decide.`}
        </Text>
      </View>
      <PressableScale
        onPress={press}
        scaleTo={0.96}
        style={[styles.btn, { backgroundColor: colors.ink }]}
        accessibilityRole="button"
        accessibilityLabel={`Invite friends to ${planName}`}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.inkContrast} />
        ) : (
          <>
            <UserPlus size={16} color={colors.inkContrast} />
            <Text
              style={[styles.btnText, { color: colors.inkContrast }]}
              maxFontSizeMultiplier={MAX_SCALE}
            >
              Invite
            </Text>
          </>
        )}
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, padding: 16 },
  copy: { flex: 1, marginRight: 12 },
  title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  sub: { ...FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 2 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 16,
    minHeight: 40,
    minWidth: 92,
    justifyContent: 'center',
  },
  btnText: { ...FONTS.semibold, fontSize: 14, lineHeight: 20 },
});
