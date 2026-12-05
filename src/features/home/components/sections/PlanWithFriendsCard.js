import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Plus, User } from 'lucide-react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { TypingDots } from './motion';
import { PAD, T, TITLE_SCALE } from './layout';

const AV = 38;

function Avatar({ member, index, ring, colors }) {
  const t = colors.tint[['amber', 'green', 'purple'][index % 3]];
  return (
    <View
      style={[
        styles.avatar,
        { backgroundColor: t.bg, borderColor: ring, marginLeft: index ? -10 : 0 },
      ]}
    >
      {member?.avatar ? (
        <Image source={{ uri: member.avatar }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : member?.name ? (
        <Text style={[T.button, { color: t.fg }]}>{member.name[0].toUpperCase()}</Text>
      ) : (
        <User size={18} color={t.fg} strokeWidth={2.2} />
      )}
    </View>
  );
}

/**
 * "Trip stuck in the group chat?": start a plan or invite friends. With an
 * active plan it becomes a shortcut back to it.
 */
export default function PlanWithFriendsCard({ plan, onStart, onInvite, onOpenPlan }) {
  const { colors } = useTheme();
  const f = colors.feature;
  const members = plan?.members?.length ? plan.members : [null, null];

  const button = (label, onPress, filled) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        filled ? { backgroundColor: f.button } : [styles.outline, { borderColor: f.line }],
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
    >
      <Text style={[T.button, { color: filled ? f.buttonText : f.text }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View style={[styles.card, { backgroundColor: f.card }]}>
      <View style={styles.people}>
        {members.map((m, i) => (
          <Avatar key={i} member={m} index={i} ring={f.card} colors={colors} />
        ))}
        <View
          style={[styles.avatar, styles.plus, { backgroundColor: f.button, borderColor: f.card }]}
        >
          <Plus size={18} color={f.buttonText} strokeWidth={2.6} />
        </View>
        <View style={[styles.bubble, { backgroundColor: f.onPhoto }]}>
          <TypingDots color={f.muted} />
        </View>
      </View>

      {plan ? (
        <>
          <Text
            style={[T.bigTitle, styles.title, { color: f.text }]}
            numberOfLines={2}
            maxFontSizeMultiplier={TITLE_SCALE}
          >
            Your {plan.title} plan · {plan.memberCount} going
          </Text>
          <View style={styles.buttons}>{button('Open plan', onOpenPlan, true)}</View>
        </>
      ) : (
        <>
          <Text
            style={[T.bigTitle, styles.title, { color: f.text }]}
            maxFontSizeMultiplier={TITLE_SCALE}
          >
            Trip stuck in the group chat?
          </Text>
          <Text style={[T.meta, { color: f.muted }]}>
            Make a plan, shortlist trips, let everyone vote. Decide in a day, not a month.
          </Text>
          <View style={styles.buttons}>
            {button('Start a plan', onStart, true)}
            {button('Invite on WhatsApp', onInvite, false)}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: PAD, borderRadius: 28, padding: 22, gap: 14 },
  people: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: AV,
    height: AV,
    borderRadius: AV / 2,
    borderWidth: 3,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: { marginLeft: -10 },
  bubble: {
    marginLeft: 10,
    paddingHorizontal: 12,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
  },
  title: { ...FONTS.display, fontSize: 20, lineHeight: 25 },
  buttons: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  btn: {
    height: 46,
    borderRadius: 23,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: { borderWidth: 1.5 },
  pressed: { opacity: 0.8 },
});
