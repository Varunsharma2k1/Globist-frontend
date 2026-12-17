import React, { memo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Check, Users } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';
import { useTheme } from '../../../hooks/useTheme';
import { AVATAR } from './shareSheetStyles';

/**
 * One face in the share sheet's grid: round photo (or a group icon for a
 * group-plan chat) and the name under it. Picked → a blue tick on the photo.
 *
 * Like Instagram, tapping doesn't flash anything: no fade on press, no
 * dimming when picked; only the tick appears. It's memoised, so picking one
 * person redraws only that cell, not every photo in the grid (which made
 * the photos blink).
 */
function ShareTargetCellBase({ target, picked, onToggle, styles }) {
  const { colors } = useTheme();
  return (
    <Pressable
      style={styles.cell}
      onPress={() => onToggle(target)}
      accessibilityRole="button"
      accessibilityLabel={`${picked ? 'Unselect' : 'Select'} ${target.name}`}
      accessibilityState={{ selected: picked }}
    >
      <View>
        {target.isGroup ? (
          <View style={styles.groupAvatar}>
            <Users size={26} color={colors.ink} />
          </View>
        ) : (
          <Avatar uri={target.avatar} size={AVATAR} />
        )}
        {picked && (
          <View style={styles.tick}>
            <Check size={13} color="#FFFFFF" strokeWidth={3} />
          </View>
        )}
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {target.name}
      </Text>
    </Pressable>
  );
}

export const ShareTargetCell = memo(ShareTargetCellBase);
