import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import Reanimated, { FadeIn } from 'react-native-reanimated';
import { Search, ShieldCheck, BedDouble } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import DestinationChips from '../../../tripSearch/components/DestinationChips';
import { useTripCatalog } from '../../../tripSearch/hooks/useTripCatalog';
import { tripsByState } from '../../../tripSearch/utils/tripStates';
import { getStayStates } from '../../../../api/stays';
import { SHEET_CLOSE_MS } from '../../../../components/BottomSheet';
import StatePlacesSheet from '../sheets/StatePlacesSheet';
import SectionTitle from './SectionTitle';
import { PAD, T } from './layout';

const MODES = [
  { key: 'trips', label: 'Trips', icon: ShieldCheck, search: 'Where do you want to go?' },
  { key: 'stays', label: 'Hostels & stays', icon: BedDouble, search: 'Find a hostel or stay' },
];
const INNER = 4; // the switch's inner padding

/**
 * "Book your getaway", right under the carousel: the shortest way to a booking, for both
 * things the app sells. A switch picks Trips (verified operators) or
 * Hostels & stays; the search bar and place chips below follow it. Trips
 * open the trip search; stays open the stays search (StaySearch).
 *
 * Both show state cards: trips grouped on the phone from the catalogue
 * already there; stays from /stays/states (cached on the server), fetched once.
 */
export default function BookSection({ go }) {
  const { colors } = useTheme();
  const [mode, setMode] = useState('trips');
  const { trips } = useTripCatalog();
  const tripStates = useMemo(() => tripsByState(trips), [trips]);
  // Both modes go by STATE (Himachal Pradesh, Uttarakhand…): long town names
  // squeezed the chips, and states scale as more places get listed.
  // Tapping a state opens its places in a sheet.
  const [stayStates, setStayStates] = useState([]);
  const [openState, setOpenState] = useState(null);
  useEffect(() => {
    getStayStates()
      .then(setStayStates)
      .catch(() => {}); // cards are optional
  }, []);
  const pickState = (name) => {
    const list = mode === 'stays' ? stayStates : tripStates;
    const st = list.find((x) => x.name === name);
    if (st) setOpenState({ ...st, unit: mode === 'stays' ? 'stay' : 'trip' });
  };
  const pickPlace = (query) => {
    const open = openState?.unit === 'stay' ? go.staysIn : go.tripsTo;
    setOpenState(null);
    setTimeout(() => open(query), SHEET_CLOSE_MS); // after the sheet has glided shut
  };

  // The highlight glides under the picked side (native driver).
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const half = w ? (w - INNER * 2) / 2 : 0;
  useEffect(() => {
    Animated.spring(x, {
      toValue: mode === 'stays' ? half : 0,
      useNativeDriver: true,
      bounciness: 0,
      speed: 16,
    }).start();
  }, [mode, half, x]);

  const stays = mode === 'stays';
  const current = MODES.find((m) => m.key === mode);

  return (
    <View>
      <SectionTitle title="Book your getaway" />
      <View
        style={[styles.switch, { backgroundColor: colors.home.quiet }]}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        accessibilityRole="tablist"
      >
        {half ? (
          <Animated.View
            style={[
              styles.thumb,
              {
                width: half,
                backgroundColor: colors.background,
                transform: [{ translateX: x }],
              },
            ]}
          />
        ) : null}
        {MODES.map((m) => {
          const on = m.key === mode;
          const Icon = m.icon;
          return (
            <Pressable
              key={m.key}
              onPress={() => setMode(m.key)}
              style={styles.seg}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Icon size={16} color={on ? colors.heading : colors.textMuted} />
              <Text style={[styles.segText, { color: on ? colors.heading : colors.textMuted }]}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Reanimated.View key={mode} entering={FadeIn.duration(200)}>
        <PressableScale
          onPress={stays ? go.searchStays : go.searchTrips}
          scaleTo={0.98}
          style={[styles.search, { backgroundColor: colors.home.quiet }]}
          accessibilityRole="button"
          accessibilityLabel={stays ? 'Search hostels and stays' : 'Search trips by place'}
        >
          <Search size={18} color={colors.textMuted} />
          <Text
            style={[T.subtitle, styles.placeholder, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {current.search}
          </Text>
        </PressableScale>
        <DestinationChips
          destinations={stays ? stayStates : tripStates}
          onPick={pickState}
          unit={stays ? 'stay' : 'trip'}
          scroll
          perView={2}
          inset={PAD}
          style={styles.chips}
        />
      </Reanimated.View>
      <StatePlacesSheet state={openState} onClose={() => setOpenState(null)} onPick={pickPlace} />
    </View>
  );
}

const styles = StyleSheet.create({
  switch: {
    flexDirection: 'row',
    marginHorizontal: PAD,
    marginBottom: 12,
    padding: INNER,
    borderRadius: 16,
  },
  thumb: {
    position: 'absolute',
    top: INNER,
    bottom: INNER,
    left: INNER,
    borderRadius: 12,
    shadowColor: '#1B1030',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  seg: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
  },
  segText: { ...FONTS.semibold, fontSize: 14 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    marginHorizontal: PAD,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  placeholder: { flex: 1 },
  chips: { marginTop: 12 },
});
