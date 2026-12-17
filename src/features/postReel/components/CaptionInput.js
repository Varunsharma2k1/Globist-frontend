import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Input from '../../../components/Input';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { CAPTION_MAX, suggestTags, insertTag } from '../utils/captionTags';

/**
 * Caption box for Post Tape, with typing help:
 * - spell-check and autocorrect from the keyboard (Input turns these on for
 *   multi-line boxes, see components/writingInput.js);
 * - type "#" and tags appear under the box: tap one to finish the word.
 *   Tags from the chosen location come first (#Manali, #HimachalPradesh);
 * - a "120 / 2200" counter, and the box stops at the limit.
 */
export default function CaptionInput({ value, onChangeText, location, onFocus, onBlur }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [focused, setFocused] = useState(false);

  const tags = focused ? suggestTags(value, location) : [];
  const nearLimit = value.length > CAPTION_MAX - 100;

  return (
    <View style={styles.wrap}>
      <Input
        label="Caption"
        value={value}
        onChangeText={onChangeText}
        placeholder="e.g. Sunset view from Triund Top #mountains"
        multiline
        maxLength={CAPTION_MAX}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        style={styles.input}
      />

      <View style={styles.footer}>
        <Text style={styles.hint} numberOfLines={1}>
          {focused && !tags.length ? 'Tip: type # to add tags' : ''}
        </Text>
        <Text style={[styles.counter, nearLimit && styles.counterWarn]}>
          {value.length} / {CAPTION_MAX}
        </Text>
      </View>

      {tags.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.tagRow}
        >
          {tags.map((tag) => (
            <TouchableOpacity
              key={tag}
              style={styles.tag}
              onPress={() => onChangeText(insertTag(value, tag))}
              accessibilityRole="button"
              accessibilityLabel={`Add hashtag ${tag}`}
            >
              <Text style={styles.tagText}>#{tag}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

// Height the tag row takes under the box: the screen keeps this much room above the keyboard.
export const TAG_ROW_HEIGHT = 44;

function getStyles(colors) {
  return StyleSheet.create({
    wrap: {
      marginBottom: SPACING.md,
    },
    input: {
      marginBottom: SPACING.xs,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: SPACING.sm,
    },
    hint: {
      ...FONTS.body,
      flex: 1,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    counter: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    counterWarn: {
      color: colors.error,
    },
    tagRow: {
      gap: SPACING.sm,
      paddingTop: SPACING.sm,
    },
    tag: {
      height: TAG_ROW_HEIGHT - SPACING.sm,
      paddingHorizontal: SPACING.md,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surfaceMuted,
      justifyContent: 'center',
    },
    tagText: {
      ...FONTS.semibold,
      fontSize: 13,
      lineHeight: 18,
      color: colors.ink,
    },
  });
}
