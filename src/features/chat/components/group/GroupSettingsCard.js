import React from 'react';
import { View, Text, Pressable, Switch, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../../theme';
import { WHO_LABEL } from './roles';

/**
 * "Group settings", admins only (WhatsApp's list): who can edit the group
 * info, send messages and add members, and whether new members need an
 * admin's approval.
 */
export default function GroupSettingsCard({ settings, onChoose, onToggleApproval, busy }) {
  const { colors } = useTheme();
  const row = (key, label) => (
    <Pressable
      key={key}
      onPress={() => onChoose(key)}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${WHO_LABEL[settings[key]]}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
    >
      <View style={styles.text}>
        <Text style={[styles.label, { color: colors.ink }]}>{label}</Text>
        <Text style={[styles.value, { color: colors.textMuted }]}>{WHO_LABEL[settings[key]]}</Text>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {row('editInfo', 'Edit group info')}
      {row('sendMessages', 'Send messages')}
      {row('addMembers', 'Add members')}
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={[styles.label, { color: colors.ink }]}>Approve new members</Text>
          <Text style={[styles.value, { color: colors.textMuted }]}>
            People with the invite link need an admin’s OK to join
          </Text>
        </View>
        <Switch
          value={Boolean(settings.approveMembers)}
          onValueChange={onToggleApproval}
          disabled={busy}
          accessibilityLabel="Approve new members"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    minHeight: 60,
  },
  text: { flex: 1 },
  label: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  value: { ...FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 1 },
});
