import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, Animated, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { spring, useReducedMotion, useReducedTransparency } from '../theme/apple';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Compass, Clapperboard, MessageCircle, User } from 'lucide-react-native';
import { useTheme } from '../hooks/useTheme';
import { useInboxBadge } from '../hooks/useInboxBadge';
import { useAuth } from '../hooks/useAuth';
import Avatar from '../components/Avatar';

// Live blur only on iOS, where the system does it nearly for free. On
// Android, expo-blur's real-time blur re-blurs everything behind the bar on
// every frame (scrolls, reel videos), the bar's main cost there, and here it
// sat on a solid page colour anyway. Android gets an opaque surface instead,
// which also lets its elevation shadow draw cleanly (a shadow under a
// see-through view shows through as a grey smudge).
const IOS = Platform.OS === 'ios';
const Glass = IOS ? BlurView : View;

const ICONS = {
  HomeTab: Home,
  ExploreTab: Compass,
  ReelsTab: Clapperboard,
  InboxTab: MessageCircle,
  ProfileTab: User,
};

const PILL_HEIGHT = 60;
const AVATAR_SIZE = 24; // profile photo on the last tab (about the icons' size)
const HALO = 46; // selected circle
const SIDE = 16;
const TOP = 6;
const PAD = 6; // pill inner horizontal padding
const SLIDE_SLOP = 10; // px of sideways movement before a touch becomes a slide
// Flick projection uses iOS "fast" deceleration (0.99): a short control
// like this should carry a flick about one tab, not across the whole bar.
const DECELERATION = 0.99;
const MAX_FLICK_TABS = 1.5; // never project further than this from the finger

// Springs as Apple's (dampingRatio, response). Critically damped by default
// so the circle settles onto a tab without wobbling; a hard flick gets a
// touch of give (0.85) because it carried momentum.
const SETTLE = { ...spring(1.0, 0.36), useNativeDriver: true };
const SETTLE_FLICK = { ...spring(0.85, 0.36), useNativeDriver: true };
const MOVE = { ...spring(1.0, 0.28), useNativeDriver: true }; // tap-to-switch glide (quick)
const STRETCH_IN = { ...spring(1.0, 0.2), useNativeDriver: true };
const STRETCH_OUT = { ...spring(1.0, 0.3), useNativeDriver: true };
const FLICK_VELOCITY = 600; // px/s: above this a release counts as a flick
const GRAB_CATCH_UP = 0.75; // per-move decay of the touch→circle offset

// Where a flick would come to rest (px), from release velocity (px/s).
const project = (v) => ((v / 1000) * DECELERATION) / (1 - DECELERATION);
// Progressive resistance past the ends (iOS rubber-band), in tab units.
const rubberband = (over, dim = 1, c = 0.55) => (over * dim * c) / (dim + c * Math.abs(over));

/** Total height the bar takes at the bottom (screens that size to it use this). */
export const tabBarHeightFor = (insets) => PILL_HEIGHT + TOP + Math.max(insets.bottom, 12);

/**
 * Minimal floating "glass" tab bar (Apple-style): a frosted capsule with
 * icons only; the selected tab sits in a soft circle that springs in.
 * Over Reels it turns to dark glass so it reads on video.
 */
export default function GlassTabBar({
  state,
  descriptors,
  navigation,
  onVideo: overVideo = false,
}) {
  const insets = useSafeAreaInsets();
  const { colors, resolvedScheme } = useTheme();
  const inboxUnread = useInboxBadge();
  const { user } = useAuth();
  const [pillWidth, setPillWidth] = useState(0);
  const count = state.routes.length;
  const itemW = pillWidth ? (pillWidth - PAD * 2) / count : 0;
  const pos = useRef(new Animated.Value(state.index)).current;
  const stretch = useRef(new Animated.Value(1)).current;
  const lastIndex = useRef(state.index);
  const reduceMotion = useReducedMotion();
  const reduceTransparency = useReducedTransparency();
  // Tab under the finger while sliding (null when not sliding).
  const [hoverIndex, setHoverIndex] = useState(null);
  const hoverRef = useRef(null);
  const live = useRef({ index: state.index }).current;
  const grab = useRef({ offset: 0 }).current; // touch→circle offset, in tabs
  live.index = state.index;

  // One shared circle glides to the new tab (spring), stretching a touch
  // sideways mid-flight and settling back round — the iOS "liquid" feel.
  useEffect(() => {
    if (lastIndex.current === state.index) return;
    const jump = Math.abs(state.index - lastIndex.current);
    lastIndex.current = state.index;
    if (reduceMotion) {
      // No glide or stretch: the circle simply moves.
      pos.setValue(state.index);
      stretch.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.spring(pos, { ...MOVE, toValue: state.index }),
      Animated.sequence([
        Animated.timing(stretch, {
          toValue: 1 + Math.min(jump, 3) * 0.12,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.spring(stretch, { ...STRETCH_OUT, toValue: 1 }),
      ]),
    ]).start();
  }, [state.index, pos, stretch, reduceMotion]);
  // Same path as a tap: emit tabPress (so tab fade / scroll-to-top logic
  // still runs), then navigate unless something prevented it.
  const goTo = (index) => {
    const route = state.routes[index];
    // Slid back to the current tab: nothing to do (no scroll-to-top).
    if (!route || index === live.index) return;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!event.defaultPrevented) navigation.navigate(route.name, route.params);
  };

  // Slide across the bar: the circle follows the finger 1:1, icons light up
  // as it passes, and releasing (or flicking) lands on the nearest tab.
  // Taps still go to each button: the slide only starts after SLIDE_SLOP px.
  const slide = useMemo(() => {
    const toIndex = (x) => (x - PAD) / itemW - 0.5; // finger x → fractional tab
    const clampWithBand = (i) => {
      const max = count - 1;
      if (i < 0) return rubberband(i);
      if (i > max) return max + rubberband(i - max);
      return i;
    };
    const setHover = (i) => {
      const r = Math.max(0, Math.min(count - 1, Math.round(i)));
      if (hoverRef.current !== r) {
        hoverRef.current = r;
        setHoverIndex(r);
      }
    };
    return Gesture.Pan()
      .runOnJS(true)
      .enabled(itemW > 0)
      .activeOffsetX([-SLIDE_SLOP, SLIDE_SLOP])
      .failOffsetY([-24, 24])
      .onStart((e) => {
        // Interrupt any glide and start from where the circle IS on screen,
        // keeping the offset to the finger so nothing jumps; the offset then
        // eases out over the next few moves (see onUpdate).
        const finger = toIndex(e.x);
        grab.offset = 0;
        pos.stopAnimation((current) => {
          grab.offset = (current ?? finger) - finger;
        });
        stretch.stopAnimation();
        if (!reduceMotion) Animated.spring(stretch, { ...STRETCH_IN, toValue: 1.1 }).start();
        setHover(finger);
      })
      .onUpdate((e) => {
        grab.offset *= GRAB_CATCH_UP;
        if (Math.abs(grab.offset) < 0.005) grab.offset = 0;
        const i = clampWithBand(toIndex(e.x) + grab.offset);
        pos.setValue(i);
        setHover(i);
      })
      .onEnd((e) => {
        const here = toIndex(e.x) + grab.offset;
        const flickTabs = Math.max(
          -MAX_FLICK_TABS,
          Math.min(MAX_FLICK_TABS, project(e.velocityX) / itemW)
        );
        const target = Math.max(0, Math.min(count - 1, Math.round(here + flickTabs)));
        grab.offset = 0;
        lastIndex.current = target; // the effect below won't re-animate it
        if (reduceMotion) {
          pos.setValue(target);
          stretch.setValue(1);
        } else {
          Animated.parallel([
            // Hand the finger's exact velocity (tabs/s) to the spring so the
            // circle carries on smoothly instead of stopping and restarting.
            Animated.spring(pos, {
              ...(Math.abs(e.velocityX) > FLICK_VELOCITY ? SETTLE_FLICK : SETTLE),
              toValue: target,
              velocity: e.velocityX / itemW,
            }),
            Animated.spring(stretch, { ...STRETCH_OUT, toValue: 1 }),
          ]).start();
        }
        goTo(target);
      })
      .onFinalize(() => {
        hoverRef.current = null;
        setHoverIndex(null);
      });
    // goTo reads live state via refs; rebuild only when the geometry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemW, count, reduceMotion, pos, stretch]);

  // Dark glass over video: on the Reels tab, or when a page asks (a tape
  // opened on top of the tabs, see StackTabBar).
  const onVideo = overVideo || state.routes[state.index]?.name === 'ReelsTab';
  const dark = onVideo || resolvedScheme === 'dark';

  const palette = dark
    ? {
        page: onVideo ? '#000000' : colors.background,
        tint: 'rgba(20, 24, 22, 0.62)',
        solid: onVideo ? '#141816' : colors.surface,
        border: 'rgba(255, 255, 255, 0.10)',
        icon: 'rgba(255, 255, 255, 0.55)',
        iconActive: '#FFFFFF',
        halo: 'rgba(255, 255, 255, 0.14)',
        haloRing: 'rgba(255, 255, 255, 0.18)',
      }
    : {
        page: colors.background,
        tint: 'rgba(255, 255, 255, 0.72)',
        solid: colors.surface,
        border: 'rgba(0, 0, 0, 0.08)',
        icon: colors.textMuted,
        iconActive: colors.ink,
        halo: 'rgba(0, 0, 0, 0.07)',
        haloRing: 'rgba(0, 0, 0, 0.10)',
      };

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: palette.page, paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      <GestureDetector gesture={slide}>
        <View
          style={[
            styles.shadow,
            !dark && styles.shadowLight,
            !IOS && !dark && { backgroundColor: palette.solid },
          ]}
        >
          <Glass
            {...(IOS ? { intensity: 60, tint: dark ? 'dark' : 'light' } : null)}
            style={[styles.pill, { borderColor: palette.border }]}
            onLayout={(e) => setPillWidth(e.nativeEvent.layout.width)}
          >
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: reduceTransparency || !IOS ? palette.solid : palette.tint,
                },
              ]}
            />
            {itemW ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.halo,
                  {
                    left: PAD + (itemW - HALO) / 2,
                    backgroundColor: palette.halo,
                    borderColor: palette.haloRing,
                    transform: [
                      {
                        translateX: pos.interpolate({
                          inputRange: [0, Math.max(count - 1, 1)],
                          outputRange: [0, itemW * Math.max(count - 1, 1)],
                        }),
                      },
                      { scaleX: stretch },
                      {
                        scaleY: stretch.interpolate({
                          inputRange: [1, 1.5],
                          outputRange: [1, 0.88],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  },
                ]}
              />
            ) : null}
            {state.routes.map((route, index) => {
              const focused = state.index === index;
              // While sliding, the tab under the finger looks selected.
              const lit = hoverIndex == null ? focused : hoverIndex === index;
              const { options } = descriptors[route.key];
              const label = options.tabBarLabel ?? options.title ?? route.name;
              const onPress = () => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name, route.params);
                }
              };
              const onLongPress = () =>
                navigation.emit({ type: 'tabLongPress', target: route.key });
              return (
                <TabButton
                  key={route.key}
                  Icon={ICONS[route.name] || Home}
                  label={label}
                  focused={focused}
                  lit={lit}
                  badge={route.name === 'InboxTab' ? inboxUnread.count : 0}
                  dot={route.name === 'InboxTab' && inboxUnread.dot}
                  // Last tab shows your own photo (or the default silhouette), like Instagram.
                  avatar={route.name === 'ProfileTab' ? { uri: user?.avatar } : null}
                  palette={palette}
                  reduceMotion={reduceMotion}
                  onPress={onPress}
                  onLongPress={onLongPress}
                />
              );
            })}
          </Glass>
        </View>
      </GestureDetector>
    </View>
  );
}

/**
 * One tab: the icon (bold when lit — the active tab, or the one under the
 * finger while dragging), a small pop when it becomes active, a press-down
 * scale, and the red unread badge. Reduce Motion: no pop or scale.
 */
function TabButton({
  Icon,
  label,
  focused,
  lit,
  badge,
  dot, // small red dot with no number (used when only Activity is unread)
  avatar,
  palette,
  reduceMotion,
  onPress,
  onLongPress,
}) {
  const pop = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!focused || reduceMotion) return;
    pop.setValue(0.84);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, ...spring(0.6, 0.35) }).start();
  }, [focused, pop, reduceMotion]);

  const pressTo = (toValue) => {
    if (reduceMotion) return;
    Animated.spring(pop, { toValue, useNativeDriver: true, ...spring(1.0, 0.25) }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => pressTo(0.9)}
      onPressOut={() => pressTo(1)}
      style={styles.item}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={
        badge > 0 ? `${label}, ${badge} unread` : dot ? `${label}, new activity` : label
      }
      hitSlop={4}
    >
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        {avatar ? (
          // Profile tab: your photo in a circle; a ring around it when selected.
          <View
            style={[styles.avatarRing, { borderColor: lit ? palette.iconActive : 'transparent' }]}
          >
            <Avatar uri={avatar.uri} size={AVATAR_SIZE} />
          </View>
        ) : (
          <Icon
            size={22}
            color={lit ? palette.iconActive : palette.icon}
            strokeWidth={lit ? 2.2 : 1.8}
          />
        )}
      </Animated.View>
      {badge > 0 ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : dot ? (
        <View style={styles.dot} pointerEvents="none" />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SIDE, paddingTop: TOP },
  shadow: { borderRadius: PILL_HEIGHT / 2 },
  // Soft, float (light mode only; dark glass needs none).
  shadowLight: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
    backgroundColor: 'transparent',
  },
  pill: {
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PAD,
  },
  item: { flex: 1, height: PILL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  // iOS-style red badge on the icon's top-right corner.
  badge: {
    position: 'absolute',
    top: 11,
    left: '50%',
    marginLeft: 4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, lineHeight: 14, fontWeight: '700' },
  // Number-less version of the badge, same corner.
  dot: {
    position: 'absolute',
    top: 13,
    left: '50%',
    marginLeft: 7,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#FF3B30',
  },
  avatarRing: { padding: 1.5, borderWidth: 1.5, borderRadius: AVATAR_SIZE },
  halo: {
    position: 'absolute',
    top: (PILL_HEIGHT - HALO) / 2 - StyleSheet.hairlineWidth,
    width: HALO,
    height: HALO,
    borderRadius: HALO / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
