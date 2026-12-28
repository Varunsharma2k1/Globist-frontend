import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Avatar from '../../../components/Avatar';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';

// Soft hues for people without a photo: a tinted circle with their initials.
// [r, g, b] of the letters; the circle is the same hue, faint.
const HUES = [
  [205, 174, 119], // sand
  [127, 178, 255], // sky
  [91, 214, 160], // mint
  [232, 140, 160], // rose
  [176, 150, 255], // lilac
  [242, 184, 75], // amber
  [110, 200, 210], // teal
];

const hash = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

const initials = (name = '') => {
  const parts = name.replace(/^@/, '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const two = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 1);
  return two.toUpperCase();
};

/**
 * Inbox avatar: the photo when there is one, else initials on a soft tint.
 * The tint comes from `seed` (the person's id), so each person always gets
 * the same colour.
 */
export default function ChatAvatar({ uri, name, seed, size = 52 }) {
  const { colors } = useTheme();
  if (uri) return <Avatar uri={uri} size={size} />;
  const [r, g, b] = HUES[Math.abs(hash(String(seed || name))) % HUES.length];
  const dark = colors.mode === 'dark';
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: `rgba(${r}, ${g}, ${b}, ${dark ? 0.16 : 0.22})`,
          borderColor: `rgba(${r}, ${g}, ${b}, ${dark ? 0.28 : 0.35})`,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: size * 0.36,
            color: dark ? `rgb(${r}, ${g}, ${b})` : `rgb(${r * 0.55}, ${g * 0.55}, ${b * 0.55})`,
          },
        ]}
        maxFontSizeMultiplier={1}
      >
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  text: { ...FONTS.semibold, letterSpacing: 0.3 },
});
