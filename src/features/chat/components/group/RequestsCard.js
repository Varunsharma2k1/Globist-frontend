import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Check, X } from 'lucide-react-native';
import Avatar from '../../../../components/Avatar';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../../theme';

/** People waiting to join (admins see this): approve or decline each. */
export default function RequestsCard({ requests, busyId, onApprove, onDecline, onOpen }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {requests.map((r) => {
        const busy = busyId === String(r._id);
        return (
          <View key={String(r._id)} style={styles.row}>
            <Pressable onPress={() => onOpen(r)} style={styles.who} accessibilityRole="button">
              <Avatar uri={r.avatar} size={40} />
              <Text style={[styles.name, { color: colors.ink }]} numberOfLines={1}>
                {r.name}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onDecline(r)}
              disabled={busy}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Decline ${r.name}`}
              style={[styles.btn, { borderColor: colors.divider, opacity: busy ? 0.5 : 1 }]}
            >
              <X size={18} color={colors.ink} />
            </Pressable>
            <Pressable
              onPress={() => onApprove(r)}
              disabled={busy}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Approve ${r.name}`}
              style={[
                styles.btn,
                styles.ok,
                { backgroundColor: colors.ink, opacity: busy ? 0.5 : 1 },
              ]}
            >
              <Check size={18} color={colors.inkContrast} strokeWidth={2.4} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  name: { ...FONTS.semibold, fontSize: 15, flex: 1 },
  btn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ok: { borderWidth: 0 },
});
