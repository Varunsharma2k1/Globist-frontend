import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { relativeTime } from '../../../chat/utils/format';
import PlanAvatar from './PlanAvatar';
import MiniTrail from './MiniTrail';
import { STAGES, stageIndex, MAX_SCALE } from './stages';

/**
 * One crew: ringed photo, name · members, last activity, the last message
 * ("Riya: Manali?"), a live typing line or "Just you here so far", an unread
 * badge and the mini trip trail.
 */
export default function PlanRow({ plan, typing, onPress }) {
  const { colors } = useTheme();
  const p = colors.plans;
  const unread = plan.unread > 0;
  const solo = plan.memberCount <= 1;
  const lm = plan.lastMessage;

  let preview;
  let previewColor = colors.textMuted;
  if (typing) {
    preview = typeof typing === 'string' ? `${typing} is typing…` : 'typing…';
    previewColor = p.typing;
  } else if (lm) {
    preview = `${lm.isMe ? 'You' : lm.senderName}: ${lm.text}`;
    if (unread) previewColor = colors.text;
  } else {
    preview = solo ? 'Just you here so far' : 'Say hi to your crew';
  }

  const label = [
    plan.name,
    `${plan.memberCount} ${plan.memberCount === 1 ? 'member' : 'members'}`,
    `stage ${STAGES[stageIndex(plan.stage)].label}`,
    unread ? `${plan.unread} unread` : null,
    preview,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens the plan"
    >
      <PlanAvatar name={plan.name} coverUrl={plan.coverUrl} stage={plan.stage} />
      <View style={styles.body}>
        <View style={styles.line}>
          <Text style={styles.titleWrap} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE}>
            <Text style={[styles.name, { color: colors.heading }]}>{plan.name}</Text>
            <Text
              style={[styles.count, { color: colors.textMuted }]}
            >{`  ·  ${plan.memberCount}`}</Text>
          </Text>
          <Text
            style={[styles.time, { color: unread ? p.pillText : colors.textMuted }]}
            maxFontSizeMultiplier={MAX_SCALE}
          >
            {relativeTime(lm?.at || plan.lastActivityAt)}
          </Text>
        </View>
        <View style={[styles.line, styles.gap]}>
          <Text
            style={[
              unread ? styles.previewBold : styles.preview,
              styles.flex,
              { color: previewColor },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={MAX_SCALE}
          >
            {preview}
          </Text>
          {unread ? (
            <View style={[styles.badge, { backgroundColor: p.unreadBg }]}>
              <Text
                style={[styles.badgeText, { color: p.unreadText }]}
                maxFontSizeMultiplier={MAX_SCALE}
              >
                {plan.unread > 99 ? '99+' : plan.unread}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.trail}>
          <MiniTrail stage={plan.stage} />
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12 },
  body: { flex: 1, marginLeft: 14, paddingTop: 2 },
  line: { flexDirection: 'row', alignItems: 'center' },
  gap: { marginTop: 3 },
  flex: { flex: 1 },
  titleWrap: { flex: 1, marginRight: 8 },
  name: { ...FONTS.semibold, fontSize: 16, lineHeight: 21 },
  count: { ...FONTS.body, fontSize: 13 },
  time: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  preview: { ...FONTS.body, fontSize: 14, lineHeight: 19 },
  previewBold: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...FONTS.semibold, fontSize: 12, lineHeight: 15 },
  trail: { marginTop: 8 },
});
