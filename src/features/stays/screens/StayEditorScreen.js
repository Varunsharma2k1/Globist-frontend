import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import ChipRow from '../../agency/components/ChipRow';
import PolicyPicker from '../components/PolicyPicker';
import PhotosEditor from '../../agency/components/tripForm/PhotosEditor';
import LocationInput from '../../postReel/components/LocationInput';
import { getFormStyles } from '../../agency/components/tripForm/styles';
import RoomTypesEditor from '../components/RoomTypesEditor';
import { useTheme } from '../../../hooks/useTheme';
import { getMyStay, createMyStay, updateMyStay } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import { SPACING, LAYOUT } from '../../../theme';
import {
  STAY_KINDS,
  AMENITIES,
  GST_RATES,
  emptyStay,
  toForm,
  toBody,
  cap,
} from '../utils/stayForm';

/**
 * Add or edit a property (hostel, homestay, ...): basics, photos, amenities,
 * times, GST and room types. Saves as a draft, or publishes once the business
 * is verified (the server enforces it). Params: { stayId? }.
 */
export default function StayEditorScreen({ navigation, route }) {
  const stayId = route.params?.stayId;
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const f = getFormStyles(colors);
  const [form, setForm] = useState(emptyStay);
  const [status, setStatus] = useState('draft');
  const [loading, setLoading] = useState(Boolean(stayId));
  const [saving, setSaving] = useState(null); // 'draft' | 'live' | null
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!stayId) return;
    getMyStay(stayId)
      .then((s) => {
        setForm(toForm(s));
        setStatus(s.status);
      })
      .catch((e) =>
        Alert.alert('Could not load', apiMessage(e), [{ text: 'OK', onPress: navigation.goBack }])
      )
      .finally(() => setLoading(false));
  }, [stayId, navigation]);

  const set = (key) => (value) => setForm((x) => ({ ...x, [key]: value }));
  const setPhotos = (update) => setForm((x) => ({ ...x, photos: update(x.photos) }));

  const save = async (next) => {
    if (uploading)
      return Alert.alert('Photos uploading', 'Wait for the photos to finish uploading.');
    const { body, error } = toBody(form);
    if (error) return Alert.alert('Almost there', error);
    setSaving(next);
    try {
      const payload = { ...body, status: next };
      if (stayId) await updateMyStay(stayId, payload);
      else await createMyStay(payload);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save', apiMessage(e));
    } finally {
      setSaving(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title={stayId ? 'Edit property' : 'Add a property'}
        onBack={() => navigation.goBack()}
      />
      {loading ? (
        <ActivityIndicator style={{ marginTop: SPACING.xl }} color={colors.ink} />
      ) : (
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: SPACING.xl + insets.bottom }]}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={f.label}>Type of place</Text>
            <ChipRow options={STAY_KINDS} value={form.kind} onChange={set('kind')} format={cap} />
            <Input
              label="Property name *"
              value={form.name}
              onChangeText={set('name')}
              maxLength={80}
            />
            {/* Suggestions while typing, so the place is spelled the way the map
                and search know it (the server matches its state from this). */}
            <LocationInput
              label="Area and state *"
              value={form.location}
              onChangeText={(v) => set('location')(v.slice(0, 120))}
              placeholder="Search your area, e.g. Old Manali"
              showTapes={false}
            />
            <Input
              label="Address"
              value={form.address}
              onChangeText={set('address')}
              maxLength={240}
              multiline
            />
            <Input
              label="About"
              value={form.description}
              onChangeText={set('description')}
              placeholder="The vibe, the view, what's nearby"
              maxLength={1500}
              multiline
            />
            <PhotosEditor photos={form.photos} onChange={setPhotos} onBusy={setUploading} />
            <Text style={f.section}>Amenities</Text>
            <ChipRow options={AMENITIES} value={form.amenities} onChange={set('amenities')} multi />
            <View style={f.two}>
              <View style={f.half}>
                <Input
                  label="Check-in"
                  value={form.checkInTime}
                  onChangeText={set('checkInTime')}
                  placeholder="12:00"
                  maxLength={5}
                />
              </View>
              <View style={f.half}>
                <Input
                  label="Check-out"
                  value={form.checkOutTime}
                  onChangeText={set('checkOutTime')}
                  placeholder="10:00"
                  maxLength={5}
                />
              </View>
            </View>
            <Input
              label="House rules"
              value={form.houseRules}
              onChangeText={set('houseRules')}
              placeholder="Quiet hours 11 PM, ID needed at check-in…"
              maxLength={1000}
              multiline
            />
            <Text style={f.label}>GST on the room price</Text>
            <ChipRow
              options={GST_RATES}
              value={Number(form.gstPercent)}
              onChange={set('gstPercent')}
              format={(g) => `${g}%`}
            />
            <PolicyPicker value={form.cancellationPolicy} onChange={set('cancellationPolicy')} />
            <RoomTypesEditor rooms={form.rooms} onChange={set('rooms')} />
            <Button
              title={status === 'live' ? 'Save changes' : 'Publish'}
              loading={saving === 'live'}
              onPress={() => save('live')}
              style={styles.cta}
            />
            <Button
              title={status === 'live' ? 'Pause listing' : 'Save as draft'}
              variant="outline"
              loading={saving === 'draft' || saving === 'paused'}
              onPress={() => save(status === 'live' ? 'paused' : 'draft')}
              style={styles.cta2}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: {
    padding: SPACING.lg,
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
  },
  cta: { marginTop: SPACING.lg },
  cta2: { marginTop: SPACING.sm },
});
