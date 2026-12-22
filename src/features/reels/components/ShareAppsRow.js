import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { Link2, MessageCircle, Share2 } from 'lucide-react-native';
import {
  WhatsAppLogo,
  InstagramLogo,
  GmailLogo,
  TelegramLogo,
} from '../../../components/BrandIcons';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';

const CIRCLE = 58;
const LOGO = 30;

/** Instagram's orange → pink → purple, drawn behind its logo. */
function InstagramCircle() {
  return (
    <Svg width={CIRCLE} height={CIRCLE} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="ig" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#FEDA75" />
          <Stop offset="0.3" stopColor="#FA7E1E" />
          <Stop offset="0.55" stopColor="#D62976" />
          <Stop offset="0.8" stopColor="#962FBF" />
          <Stop offset="1" stopColor="#4F5BD5" />
        </LinearGradient>
      </Defs>
      <Circle cx={CIRCLE / 2} cy={CIRCLE / 2} r={CIRCLE / 2} fill="url(#ig)" />
    </Svg>
  );
}

/**
 * The apps a tape can go to outside TripTape, Instagram-style: a sideways
 * row of big round icons with the name underneath. `onPick(appKey)` gets
 * one of: whatsapp, instagram, copy, gmail, messages, telegram, more.
 */
export default function ShareAppsRow({ onPick }) {
  const { colors } = useTheme();
  const grey = colors.surfaceMuted;

  const apps = [
    { key: 'whatsapp', label: 'WhatsApp', bg: '#25D366', icon: <WhatsAppLogo size={LOGO} /> },
    {
      key: 'instagram',
      label: 'Instagram',
      under: <InstagramCircle />,
      icon: <InstagramLogo size={LOGO - 2} />,
    },
    { key: 'copy', label: 'Copy link', bg: grey, icon: <Link2 size={26} color={colors.ink} /> },
    {
      key: 'gmail',
      label: 'Gmail',
      bg: '#FFFFFF',
      icon: <GmailLogo size={LOGO - 4} color="#EA4335" />,
    },
    {
      key: 'messages',
      label: 'Messages',
      bg: '#34C759',
      icon: <MessageCircle size={28} color="#FFFFFF" fill="#FFFFFF" />,
    },
    // Telegram's logo is a blue circle with a cut-out plane: a white circle
    // under it makes the plane white.
    {
      key: 'telegram',
      label: 'Telegram',
      bg: '#FFFFFF',
      icon: <TelegramLogo size={CIRCLE} color="#2AABEE" />,
    },
    { key: 'more', label: 'Share', bg: grey, icon: <Share2 size={25} color={colors.ink} /> },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {apps.map((app) => (
        <TouchableOpacity
          key={app.key}
          style={styles.item}
          onPress={() => onPick(app.key)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={app.key === 'more' ? 'More sharing options' : `Share to ${app.label}`}
        >
          <View style={[styles.circle, app.bg && { backgroundColor: app.bg }]}>
            {app.under}
            {app.icon}
          </View>
          <Text style={[styles.label, { color: colors.text }]} numberOfLines={2}>
            {app.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: SPACING.md + 2, paddingHorizontal: SPACING.md },
  item: { width: 66, alignItems: 'center' },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  label: { marginTop: 6, textAlign: 'center', ...FONTS.body, fontSize: 12.5, lineHeight: 16 },
});
