import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Keyboard,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { MapPin, X } from 'lucide-react-native';
import Input from '../../../components/Input';
import { useTheme } from '../../../hooks/useTheme';
import { suggestPlaces } from '../../../api/places';
import { SPACING, RADIUS, FONTS } from '../../../theme';

// Wait this long after the last keystroke before asking the server, so typing
// "manali" sends one request, not six.
const DEBOUNCE_MS = 250;
// Rows shown under the box. The screen leaves this much room above the keyboard.
export const MAX_ROWS = 5;
export const ROW_HEIGHT = 52;

// Answers already fetched this session ("man" -> [...]): going back with
// backspace shows them instantly, with no new request.
const answers = new Map();

/**
 * "Destination / Location" box with suggestions while typing, like
 * Instagram's "Add location".
 *
 * - Tap the box: the most-tagged places show up straight away.
 * - Type: matching places appear under it (Manali, Himachal Pradesh · 12 tapes).
 * - Tap one: it fills the box with the same spelling everyone uses, so the
 *   tape lands on the right pin of the live map.
 * - Typing a place that isn't listed is still fine: suggestions only help.
 *
 * Suggestions come from GET /api/places/suggest (see api/places.js). If
 * the request fails (offline), the box simply works without suggestions.
 *
 * Also used by a community's "Join my trip" post: `label` and `placeholder`
 * change the words, and `onPick(place)` runs when a suggestion is tapped.
 */
export default function LocationInput({
  value,
  onChangeText,
  onFocus,
  onBlur,
  onPick,
  label = 'Destination / Location',
  placeholder = 'Search a place, e.g. Manali',
  showTapes = true,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  // True right after a suggestion is picked: hide the list until they type again.
  const [picked, setPicked] = useState(false);
  const request = useRef(null); // the request in flight, so it can be cancelled

  useEffect(() => {
    if (!focused || picked) return undefined;

    const query = value.trim().toLowerCase();
    if (answers.has(query)) {
      setSuggestions(answers.get(query));
      return undefined;
    }

    const timer = setTimeout(async () => {
      request.current?.abort(); // an older, slower answer must not overwrite this one
      const controller = new AbortController();
      request.current = controller;
      setLoading(true);
      try {
        const list = await suggestPlaces(query, { signal: controller.signal });
        answers.set(query, list);
        setSuggestions(list);
      } catch {
        // Cancelled or offline: keep whatever was showing.
      } finally {
        if (request.current === controller) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [value, focused, picked]);

  // Cancel any request still running when the screen closes.
  useEffect(() => () => request.current?.abort(), []);

  const handleChange = (text) => {
    setPicked(false);
    onChangeText(text);
  };

  const handlePick = (place) => {
    onChangeText(place.label);
    setPicked(true);
    setSuggestions([]);
    Keyboard.dismiss();
    onPick?.(place);
  };

  // Don't suggest exactly what's already in the box.
  const rows = suggestions
    .filter((s) => s.label.toLowerCase() !== value.trim().toLowerCase())
    .slice(0, MAX_ROWS);
  const showList = focused && !picked && rows.length > 0;

  return (
    <View style={styles.wrap}>
      <Input
        label={label}
        value={value}
        onChangeText={handleChange}
        placeholder={placeholder}
        // Place names: no autocorrect ("Manali" must not become "Manila").
        autoCorrect={false}
        autoCapitalize="words"
        returnKeyType="done"
        leftIcon={<MapPin size={18} color={colors.textMuted} strokeWidth={1.75} />}
        rightIcon={
          loading ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : value ? (
            <X size={18} color={colors.textMuted} strokeWidth={1.75} />
          ) : null
        }
        onRightIconPress={value && !loading ? () => handleChange('') : undefined}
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

      {showList ? (
        <View style={styles.list}>
          {rows.map((place, i) => (
            <TouchableOpacity
              key={place.label}
              style={[styles.row, i > 0 && styles.rowDivider]}
              onPress={() => handlePick(place)}
              accessibilityRole="button"
              accessibilityLabel={`Use ${place.label}`}
            >
              <MapPin size={16} color={colors.textMuted} strokeWidth={1.75} />
              <View style={styles.rowText}>
                <Text style={styles.name} numberOfLines={1}>
                  {place.name}
                </Text>
                {place.subtitle ? (
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {place.subtitle}
                  </Text>
                ) : null}
              </View>
              {showTapes && place.tapes > 0 ? (
                <Text style={styles.count}>
                  {place.tapes} {place.tapes === 1 ? 'tape' : 'tapes'}
                </Text>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: {
      marginBottom: SPACING.md,
    },
    input: {
      marginBottom: 0, // the wrapper holds the spacing below
    },
    list: {
      marginTop: SPACING.xs,
      backgroundColor: colors.surfaceMuted,
      borderRadius: RADIUS.md,
      overflow: 'hidden',
    },
    row: {
      height: ROW_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      paddingHorizontal: SPACING.md,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
    },
    rowText: {
      flex: 1,
    },
    name: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.text,
    },
    subtitle: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    count: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
  });
}
