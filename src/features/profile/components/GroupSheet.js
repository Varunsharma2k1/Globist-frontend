import React from 'react';
import { View, Text, Modal, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import Button from '../../../components/Button';
import { PersonAvatar } from './ticket/TravellerAvatars';
import { usePassGroup } from '../hooks/usePassGroup';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS, FONT_SIZE } from '../../../theme';

const ROW_AVATAR = SPACING.xl + SPACING.xs; // 36

/**
 * Bottom sheet: who's on a pass. The booker can share the join link and
 * remove people; a co-traveller can leave. `ticket` null hides it.
 */
export default function GroupSheet({ ticket, onClose, onChanged }) {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const group = usePassGroup({ onChanged });
  const myId = String(user?._id || '');
  const open = ticket ? Math.max(0, ticket.travellers - ticket.group.length) : 0;

  const done = (ok) => ok && onClose();
  const tag = (p, i) => {
    if (String(p._id) === myId) return 'You';
    return i === 0 ? 'Booked' : '';
  };

  return (
    <Modal visible={Boolean(ticket)} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface, paddingBottom: SPACING.lg + insets.bottom },
        ]}
      >
        <View style={[styles.grabber, { backgroundColor: colors.divider }]} />
        <Text style={typography.h3}>Travellers</Text>
        <Text style={[typography.caption, styles.sub]} numberOfLines={2}>
          {ticket
            ? `${ticket.group.length} of ${ticket.travellers} on ${ticket.companion ? `${ticket.ownerName}’s` : 'your'} ${ticket.title} pass`
            : ''}
        </Text>

        {(ticket?.group || []).map((p, i) => {
          const mine = String(p._id) === myId;
          const canRemove = !ticket.companion && i > 0;
          return (
            <View key={p._id || i} style={styles.row}>
              <PersonAvatar person={p} size={ROW_AVATAR} ring={colors.surface} />
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {p.name}
              </Text>
              {tag(p, i) ? <Text style={[typography.caption, styles.tag]}>{tag(p, i)}</Text> : null}
              {canRemove ? (
                group.busy === p._id ? (
                  <ActivityIndicator color={colors.textMuted} />
                ) : (
                  <Pressable
                    onPress={() => group.remove(ticket, p).then(done)}
                    hitSlop={SPACING.sm}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${p.name}`}
                  >
                    <X size={18} color={colors.textMuted} />
                  </Pressable>
                )
              ) : null}
              {ticket.companion && mine ? (
                <Pressable
                  onPress={() => group.leave(ticket, p).then(done)}
                  hitSlop={SPACING.sm}
                  accessibilityRole="button"
                >
                  <Text style={[styles.leave, { color: colors.error }]}>Leave</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}

        {open ? (
          <Text style={[typography.caption, styles.open]}>
            {open} {open === 1 ? 'seat' : 'seats'} not joined yet
          </Text>
        ) : null}

        {ticket?.canInvite ? (
          <Button
            title="Share with co-travellers"
            loading={group.busy === 'share'}
            onPress={() => group.share(ticket)}
            style={styles.cta}
          />
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  grabber: {
    alignSelf: 'center',
    width: SPACING.xl + SPACING.xs,
    height: 5,
    borderRadius: 3,
    marginBottom: SPACING.md,
  },
  sub: { marginTop: SPACING.xs, marginBottom: SPACING.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + SPACING.xs,
    paddingVertical: SPACING.sm,
  },
  name: { ...FONTS.semibold, fontSize: FONT_SIZE.body + 1, flex: 1 },
  tag: { marginRight: SPACING.xs },
  leave: { ...FONTS.semibold, fontSize: FONT_SIZE.body },
  open: { marginTop: SPACING.sm },
  cta: { marginTop: SPACING.lg },
});
